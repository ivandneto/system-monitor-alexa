"""FPS e frametime do jogo em primeiro plano via PresentMon (Windows).

O PresentMon lê os eventos de apresentação de frames do próprio Windows (ETW):
não injeta nada no jogo, então não conflita com anti-cheat. Ele precisa de
administrador (ou do grupo "Performance Log Users"); sem isso fica desligado.

O processo roda em segundo plano escrevendo CSV no stdout; uma thread lê cada
frame e guarda o intervalo entre frames por processo. O "jogo" é o processo
da janela em primeiro plano que apresentou frames no último segundo.
"""
from __future__ import annotations

import csv
import ctypes
import logging
import subprocess
import sys
import threading
import time
from collections import deque
from pathlib import Path
from typing import Any

from backend.host import CREATE_NO_WINDOW

log = logging.getLogger("system_monitor.presentmon")

SESSION_NAME = "SystemMonitorAlexa"
WINDOW_S = 1.0        # janela do FPS "atual"
HISTORY_S = 60.0      # janela do 1% / 0.1% low
FORGET_PID_S = 10.0
# Um popup, notificação ou alt-tab rápido não deve "desligar" o jogo e zerar o histórico.
FOREGROUND_GRACE_S = 3.0
# Apps que apresentam frames mas não são jogos: ficam fora da captura.
EXCLUDED_EXES = (
    "dwm.exe", "explorer.exe", "chrome.exe", "msedge.exe", "msedgewebview2.exe",
    "firefox.exe", "opera.exe", "brave.exe", "Code.exe", "Discord.exe",
    "steamwebhelper.exe", "EpicGamesLauncher.exe", "Spotify.exe", "TextInputHost.exe",
    "SearchHost.exe", "StartMenuExperienceHost.exe", "ShellExperienceHost.exe",
    "ApplicationFrameHost.exe", "SystemMonitorAlexa.exe", "python.exe", "pythonw.exe",
)
FRAMETIME_COLUMNS = ("MsBetweenPresents", "msBetweenPresents", "FrameTime", "MsBetweenAppStart")


def _foreground_pid() -> int:
    user32 = ctypes.windll.user32
    hwnd = user32.GetForegroundWindow()
    if not hwnd:
        return 0
    pid = ctypes.c_ulong(0)
    user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    return int(pid.value)


class _KillOnCloseJob:
    """Job object do Windows: se o app morrer, o PresentMon morre junto."""

    def __init__(self) -> None:
        self.handle = None
        try:
            k32 = ctypes.windll.kernel32
            k32.CreateJobObjectW.restype = ctypes.c_void_p
            handle = k32.CreateJobObjectW(None, None)
            if not handle:
                return

            class _BasicLimits(ctypes.Structure):
                _fields_ = [
                    ("PerProcessUserTimeLimit", ctypes.c_int64),
                    ("PerJobUserTimeLimit", ctypes.c_int64),
                    ("LimitFlags", ctypes.c_uint32),
                    ("MinimumWorkingSetSize", ctypes.c_size_t),
                    ("MaximumWorkingSetSize", ctypes.c_size_t),
                    ("ActiveProcessLimit", ctypes.c_uint32),
                    ("Affinity", ctypes.c_size_t),
                    ("PriorityClass", ctypes.c_uint32),
                    ("SchedulingClass", ctypes.c_uint32),
                ]

            class _IoCounters(ctypes.Structure):
                _fields_ = [(n, ctypes.c_uint64) for n in (
                    "ReadOps", "WriteOps", "OtherOps", "ReadBytes", "WriteBytes", "OtherBytes")]

            class _ExtendedLimits(ctypes.Structure):
                _fields_ = [
                    ("BasicLimitInformation", _BasicLimits),
                    ("IoInfo", _IoCounters),
                    ("ProcessMemoryLimit", ctypes.c_size_t),
                    ("JobMemoryLimit", ctypes.c_size_t),
                    ("PeakProcessMemoryUsed", ctypes.c_size_t),
                    ("PeakJobMemoryUsed", ctypes.c_size_t),
                ]

            info = _ExtendedLimits()
            info.BasicLimitInformation.LimitFlags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
            k32.SetInformationJobObject.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p, ctypes.c_uint32]
            if k32.SetInformationJobObject(handle, 9, ctypes.byref(info), ctypes.sizeof(info)):
                self.handle = handle
        except Exception:
            self.handle = None

    def assign(self, proc: subprocess.Popen) -> None:
        if not self.handle:
            return
        k32 = ctypes.windll.kernel32
        k32.AssignProcessToJobObject.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
        k32.AssignProcessToJobObject(self.handle, ctypes.c_void_p(int(proc._handle)))  # type: ignore[attr-defined]


class PresentMonFps:
    def __init__(self, exe_path: Path) -> None:
        self.exe_path = exe_path
        self._lock = threading.Lock()
        self._frames: dict[int, deque[tuple[float, float]]] = {}
        self._names: dict[int, str] = {}
        self._last_seen: dict[int, float] = {}
        self._proc: subprocess.Popen | None = None
        self._thread: threading.Thread | None = None
        self._stop = threading.Event()
        self._job = _KillOnCloseJob() if sys.platform == "win32" else None
        self._target_pid = 0
        self._target_seen_at = 0.0
        self.running = False

    def start(self) -> None:
        if sys.platform != "win32" or self._thread is not None:
            return
        if not self.exe_path.exists():
            log.warning("PresentMon.exe não encontrado em %s (rode tools/fetch_vendor.py)", self.exe_path)
            return
        self._thread = threading.Thread(target=self._run, name="presentmon", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        proc = self._proc
        if proc and proc.poll() is None:
            proc.terminate()
        # Encerra a sessão ETW caso o processo tenha ficado para trás.
        try:
            subprocess.run(
                [str(self.exe_path), "--session_name", SESSION_NAME, "--terminate_existing_session"],
                capture_output=True, timeout=5, creationflags=CREATE_NO_WINDOW,
            )
        except Exception:
            pass

    def _command(self) -> list[str]:
        cmd = [
            str(self.exe_path),
            "--output_stdout", "--no_console_stats", "--v1_metrics",
            "--session_name", SESSION_NAME, "--stop_existing_session",
            "--no_track_display", "--no_track_gpu", "--no_track_input",
        ]
        for exe in EXCLUDED_EXES:
            cmd += ["--exclude", exe]
        return cmd

    def _run(self) -> None:
        quick_failures = 0
        while not self._stop.is_set():
            started = time.monotonic()
            try:
                self._proc = subprocess.Popen(
                    self._command(),
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                    bufsize=1,
                    creationflags=CREATE_NO_WINDOW,
                )
                if self._job:
                    self._job.assign(self._proc)
                self._consume(self._proc)
                code = self._proc.wait()
                err = (self._proc.stderr.read() if self._proc.stderr else "").strip()
            except Exception:
                log.exception("Falha ao executar o PresentMon")
                code, err = -1, ""
            self.running = False
            if self._stop.is_set():
                break
            if time.monotonic() - started < 10:
                quick_failures += 1
            else:
                quick_failures = 0
            if quick_failures >= 3:
                log.warning("PresentMon desativado (código %s): %s", code, err.splitlines()[-1] if err else "sem detalhes")
                break
            self._stop.wait(3.0)

    def _consume(self, proc: subprocess.Popen) -> None:
        assert proc.stdout is not None
        reader = csv.reader(proc.stdout)
        header = next(reader, None)
        if not header:
            return
        cols = {name: i for i, name in enumerate(header)}
        ft_idx = next((cols[c] for c in FRAMETIME_COLUMNS if c in cols), None)
        app_idx, pid_idx = cols.get("Application"), cols.get("ProcessID")
        if ft_idx is None or app_idx is None or pid_idx is None:
            log.warning("Formato de CSV do PresentMon não reconhecido: %s", header)
            return
        log.info("PresentMon ativo (coluna de frametime: %s)", header[ft_idx])
        self.running = True
        for row in reader:
            if self._stop.is_set():
                break
            try:
                pid = int(row[pid_idx])
                ft = float(row[ft_idx])
            except (ValueError, IndexError):
                continue
            if not (0.05 <= ft <= 1000.0):
                continue
            now = time.monotonic()
            with self._lock:
                frames = self._frames.get(pid)
                if frames is None:
                    frames = self._frames[pid] = deque()
                    self._names[pid] = row[app_idx]
                frames.append((now, ft))
                while frames and now - frames[0][0] > HISTORY_S:
                    frames.popleft()
                self._last_seen[pid] = now

    def snapshot(self) -> dict[str, Any] | None:
        """FPS do processo em primeiro plano, ou None se ele não estiver renderizando."""
        if not self.running:
            return None
        now = time.monotonic()
        fg = _foreground_pid()
        with self._lock:
            for pid in [p for p, t in self._last_seen.items() if now - t > FORGET_PID_S]:
                self._frames.pop(pid, None)
                self._names.pop(pid, None)
                self._last_seen.pop(pid, None)
            target = fg
            if not self._frames.get(fg) and now - self._target_seen_at <= FOREGROUND_GRACE_S:
                target = self._target_pid
            frames = self._frames.get(target)
            if not frames:
                return None
            recent = [ft for t, ft in frames if now - t <= WINDOW_S]
            history = sorted((ft for _t, ft in frames), reverse=True)
            name = self._names.get(target, "")
        if len(recent) < 2:
            return None
        if target == fg:
            self._target_pid = fg
            self._target_seen_at = now

        def low(pct: float) -> float:
            # 1% low = FPS equivalente ao frametime do percentil 99 (os 1% piores frames).
            idx = min(len(history) - 1, int(len(history) * pct))
            return 1000.0 / history[idx]

        mean_ft = sum(recent) / len(recent)
        app = name[:-4] if name.lower().endswith(".exe") else name
        return {
            "pid": target,
            "app": app,
            "fps": 1000.0 / mean_ft,
            "frametime_ms": mean_ft,
            "low_1": low(0.01),
            "low_01": low(0.001),
        }
