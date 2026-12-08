from __future__ import annotations

import ctypes
import os
import subprocess
import sys
import threading
import time
import traceback
import webbrowser
from pathlib import Path

ROOT_DIR = Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

# pythonw.exe sets stdout/stderr to None; redirect to a log file so uvicorn/logging never crash
LOG_PATH = ROOT_DIR / "tray_app.log"
LOG_MAX_BYTES = 1024 * 1024
if sys.stdout is None or sys.stderr is None:
    # Mantém só a sessão anterior: o log nunca cresce sem limite.
    try:
        if LOG_PATH.exists() and LOG_PATH.stat().st_size > LOG_MAX_BYTES:
            LOG_PATH.replace(LOG_PATH.with_suffix(".log.1"))
    except OSError:
        pass
    _log_file = open(LOG_PATH, "a", encoding="utf-8", buffering=1)
    if sys.stdout is None:
        sys.stdout = _log_file
    if sys.stderr is None:
        sys.stderr = _log_file

import logging  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    stream=sys.stderr,
)

import pystray  # noqa: E402
import uvicorn  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

try:
    import winreg
except ImportError:
    winreg = None  # type: ignore

from backend.config import APP_VERSION, GITHUB_REPO_URL
from backend.main import PORT, app, manager  # noqa: E402
from backend.sensors import get_local_ip  # noqa: E402

RUN_REG_PATH = r"Software\Microsoft\Windows\CurrentVersion\Run"
RUN_REG_NAME = "SystemMonitorAlexa"


def _startup_command() -> str:
    if getattr(sys, "frozen", False):
        return f'"{sys.executable}" --silent'
    pyw = ROOT_DIR / ".venv" / "Scripts" / "pythonw.exe"
    exe = str(pyw) if pyw.exists() else sys.executable
    return f'"{exe}" "{ROOT_DIR / "tray_app.py"}" --silent'


def is_startup_enabled() -> bool:
    if winreg is None:
        return False
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_REG_PATH, 0, winreg.KEY_READ) as key:
            val, _ = winreg.QueryValueEx(key, RUN_REG_NAME)
            return bool(val)
    except OSError:
        return False


def set_startup_enabled(enable: bool) -> bool:
    if winreg is None:
        return False
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_REG_PATH, 0, winreg.KEY_SET_VALUE) as key:
            if enable:
                winreg.SetValueEx(key, RUN_REG_NAME, 0, winreg.REG_SZ, _startup_command())
            else:
                try:
                    winreg.DeleteValue(key, RUN_REG_NAME)
                except FileNotFoundError:
                    pass
        return is_startup_enabled()
    except OSError:
        return is_startup_enabled()


def make_tray_icon(state: str = "online") -> Image.Image:
    """Draws a crisp 64x64 Cyberpunk-styled status icon for the Windows taskbar tray."""
    size = 64
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Outer dark chamfered badge
    draw.rounded_rectangle([2, 2, size - 3, size - 3], radius=14, fill=(8, 12, 20, 255), outline=(252, 238, 10, 255), width=3)

    # Mini monitor bars inside
    bar_color = (0, 240, 255, 255)
    draw.rectangle([14, 16, 40, 22], fill=bar_color)
    draw.rectangle([14, 27, 50, 33], fill=bar_color)
    draw.rectangle([14, 38, 32, 44], fill=(252, 238, 10, 255))

    # Status LED dot (bottom-right)
    led_colors = {
        "online": (34, 197, 94, 255),      # Green
        "restarting": (245, 158, 11, 255), # Amber
        "stopped": (239, 68, 68, 255),     # Red
    }
    led = led_colors.get(state, led_colors["online"])
    draw.ellipse([42, 42, 58, 58], fill=led, outline=(8, 12, 20, 255), width=2)
    return img


class ServerController:
    def __init__(self, host: str = "0.0.0.0", port: int = PORT) -> None:
        self.host = host
        self.port = port
        self.state = "stopped"
        self._server: uvicorn.Server | None = None
        self._thread: threading.Thread | None = None
        self._lock = threading.Lock()

    def start(self) -> None:
        with self._lock:
            if self._thread and self._thread.is_alive():
                return
            config = uvicorn.Config(
                app,
                host=self.host,
                port=self.port,
                log_config=None,
                access_log=False,
            )
            self._server = uvicorn.Server(config)
            self._server.install_signal_handlers = lambda: None  # Managed by tray app
            self.state = "online"
            self._thread = threading.Thread(target=self._run, daemon=True)
            self._thread.start()

    def _run(self) -> None:
        try:
            if self._server:
                self._server.run()
        finally:
            if self.state != "restarting":
                self.state = "stopped"

    def stop(self) -> None:
        with self._lock:
            if self._server:
                self._server.should_exit = True
            t = self._thread
        if t and t.is_alive():
            t.join(timeout=4.0)
        self.state = "stopped"

    def restart(self, icon: pystray.Icon | None = None) -> None:
        self.state = "restarting"
        if icon:
            icon.icon = make_tray_icon("restarting")
            icon.title = "System Monitor Alexa — Reiniciando..."
            icon.update_menu()
        self.stop()
        time.sleep(0.4)
        self.start()
        if icon:
            icon.icon = make_tray_icon("online")
            icon.title = f"System Monitor Alexa — Online ({self.monitor_url})"
            icon.update_menu()

    @property
    def monitor_url(self) -> str:
        return f"http://{get_local_ip()}:{self.port}/"

    @property
    def control_url(self) -> str:
        return f"http://127.0.0.1:{self.port}/control"


def copy_to_clipboard(text: str) -> None:
    try:
        subprocess.run(
            ["clip"],
            input=text.encode("utf-8"),
            check=False,
            creationflags=0x08000000 if os.name == "nt" else 0,
        )
    except Exception:
        pass


def main() -> None:
    controller = ServerController()
    controller.start()

    def status_label(_item) -> str:
        if controller.state == "online":
            return f"● Online — {controller.monitor_url}"
        if controller.state == "restarting":
            return "● Reiniciando servidor..."
        return "● Parado"

    def clients_label(_item) -> str:
        count = len(manager.active)
        return f"Telas conectadas: {count}"

    def on_open_control(icon, _item) -> None:
        webbrowser.open(controller.control_url)

    def on_open_monitor(icon, _item) -> None:
        webbrowser.open(f"http://127.0.0.1:{controller.port}/")

    def on_copy_url(icon, _item) -> None:
        copy_to_clipboard(controller.monitor_url)

    def on_restart(icon, _item) -> None:
        def _do_restart() -> None:
            icon.icon = make_tray_icon("restarting")
            icon.title = "System Monitor Alexa — Reiniciando..."
            controller.stop()
            # Relaunch a fresh Python process so any code/config edits are picked up
            cmd = [sys.executable, "--silent"] if getattr(sys, "frozen", False) else [sys.executable, str(ROOT_DIR / "tray_app.py"), "--silent"]
            subprocess.Popen(
                cmd,
                cwd=str(ROOT_DIR),
                creationflags=0x08000000 if os.name == "nt" else 0,
            )
            icon.stop()

        threading.Thread(target=_do_restart, daemon=True).start()

    def on_toggle_startup(icon, _item) -> None:
        set_startup_enabled(not is_startup_enabled())
        icon.update_menu()

    def on_open_github(icon, _item) -> None:
        webbrowser.open(GITHUB_REPO_URL)

    def on_quit(icon, _item) -> None:
        controller.stop()
        icon.stop()

    menu = pystray.Menu(
        pystray.MenuItem(status_label, None, enabled=False),
        pystray.MenuItem(clients_label, None, enabled=False),
        pystray.Menu.SEPARATOR,
        pystray.MenuItem("Abrir Painel de Controle", on_open_control, default=True),
        pystray.MenuItem("Abrir Tela do Monitor", on_open_monitor),
        pystray.MenuItem("Copiar URL da Echo Show", on_copy_url),
        pystray.MenuItem(f"GitHub ({APP_VERSION})", on_open_github),
        pystray.Menu.SEPARATOR,
        pystray.MenuItem(
            "Iniciar com o Windows",
            on_toggle_startup,
            checked=lambda _item: is_startup_enabled(),
        ),
        pystray.MenuItem("Reiniciar Servidor", on_restart),
        pystray.MenuItem("Fechar", on_quit),
    )

    icon = pystray.Icon(
        "SystemMonitorAlexa",
        make_tray_icon("online"),
        f"System Monitor Alexa {APP_VERSION} — Online ({controller.monitor_url})",
        menu,
    )

    # Open Control Panel automatically on first launch unless --silent is passed
    if "--silent" not in sys.argv:
        threading.Timer(1.2, lambda: webbrowser.open(controller.control_url)).start()

    icon.run()


if __name__ == "__main__":
    try:
        main()
    except Exception:
        err_text = traceback.format_exc()
        try:
            with open(LOG_PATH, "a", encoding="utf-8") as fh:
                fh.write(err_text)
        except Exception:
            pass
        if os.name == "nt":
            ctypes.windll.user32.MessageBoxW(
                0,
                f"Erro ao iniciar System Monitor Alexa.\nDetalhes salvos em tray_app.log:\n\n{err_text[:500]}",
                "System Monitor Alexa",
                0x10,
            )
