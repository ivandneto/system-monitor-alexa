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

log = logging.getLogger("system_monitor.tray")


def is_admin() -> bool:
    if os.name != "nt":
        return False
    try:
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False


def _relaunch_elevated() -> bool:
    """Reabre o app como administrador (aviso UAC). True se a nova instância foi iniciada."""
    if getattr(sys, "frozen", False):
        exe, args = sys.executable, sys.argv[1:]
    else:
        exe, args = sys.executable, [str(ROOT_DIR / "tray_app.py"), *sys.argv[1:]]
    params = " ".join(f'"{a}"' for a in args)
    rc = ctypes.windll.shell32.ShellExecuteW(None, "runas", exe, params, str(ROOT_DIR), 1)
    return int(rc) > 32


# Temperatura/consumo da CPU, fans e FPS exigem administrador. Se o usuário
# recusar o UAC, o app segue sem esses dados em vez de não abrir.
if os.name == "nt" and __name__ == "__main__" and not is_admin() and "--no-elevate" not in sys.argv:
    if _relaunch_elevated():
        sys.exit(0)
    log.warning("Elevação recusada: CPU (temperatura/watts), fans e FPS ficarão indisponíveis")

import pystray  # noqa: E402
import uvicorn  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

try:
    import winreg
except ImportError:
    winreg = None  # type: ignore

from backend.config import APP_VERSION, GITHUB_REPO_URL
from backend.main import PORT, VENDOR_DIR, app, manager  # noqa: E402
from backend.sensors import get_local_ip  # noqa: E402

RUN_REG_PATH = r"Software\Microsoft\Windows\CurrentVersion\Run"
RUN_REG_NAME = "SystemMonitorAlexa"
TASK_NAME = "SystemMonitorAlexa"
CREATE_NO_WINDOW = 0x08000000


def _startup_exec() -> tuple[str, str]:
    if getattr(sys, "frozen", False):
        return sys.executable, "--silent"
    pyw = ROOT_DIR / ".venv" / "Scripts" / "pythonw.exe"
    exe = str(pyw) if pyw.exists() else sys.executable
    return exe, f'"{ROOT_DIR / "tray_app.py"}" --silent'


def _schtasks(*args: str) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["schtasks", *args],
        capture_output=True,
        text=True,
        creationflags=CREATE_NO_WINDOW,
    )


def _task_exists() -> bool:
    if os.name != "nt":
        return False
    return _schtasks("/Query", "/TN", TASK_NAME).returncode == 0


def _run_key_exists() -> bool:
    if winreg is None:
        return False
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_REG_PATH, 0, winreg.KEY_READ) as key:
            val, _ = winreg.QueryValueEx(key, RUN_REG_NAME)
            return bool(val)
    except OSError:
        return False


def _delete_run_key() -> None:
    if winreg is None:
        return
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_REG_PATH, 0, winreg.KEY_SET_VALUE) as key:
            winreg.DeleteValue(key, RUN_REG_NAME)
    except OSError:
        pass


def _create_task() -> bool:
    """Tarefa agendada no logon com privilégio máximo: inicia já elevado, sem UAC."""
    from xml.sax.saxutils import escape

    exe, args = _startup_exec()
    user = f"{os.environ.get('USERDOMAIN', '')}\\{os.environ.get('USERNAME', '')}"
    xml = f"""<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo><Description>System Monitor Alexa</Description></RegistrationInfo>
  <Triggers>
    <LogonTrigger><Enabled>true</Enabled><UserId>{escape(user)}</UserId><Delay>PT10S</Delay></LogonTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <UserId>{escape(user)}</UserId>
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>HighestAvailable</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
    <Priority>7</Priority>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>{escape(exe)}</Command>
      <Arguments>{escape(args)}</Arguments>
      <WorkingDirectory>{escape(str(ROOT_DIR))}</WorkingDirectory>
    </Exec>
  </Actions>
</Task>
"""
    import tempfile

    fd, path = tempfile.mkstemp(suffix=".xml")
    try:
        with os.fdopen(fd, "w", encoding="utf-16") as fh:
            fh.write(xml)
        result = _schtasks("/Create", "/TN", TASK_NAME, "/XML", path, "/F")
    finally:
        os.unlink(path)
    if result.returncode != 0:
        log.error("Falha ao criar a tarefa de inicialização: %s", result.stderr.strip())
    return result.returncode == 0


def is_startup_enabled() -> bool:
    return _task_exists() or _run_key_exists()


def set_startup_enabled(enable: bool) -> bool:
    if os.name != "nt":
        return False
    if enable:
        if is_admin() and _create_task():
            _delete_run_key()  # a tarefa substitui a chave antiga do registro
        elif winreg is not None:
            # Sem admin não dá para criar a tarefa elevada: usa a chave Run
            # (o app pedirá UAC ao iniciar).
            exe, args = _startup_exec()
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_REG_PATH, 0, winreg.KEY_SET_VALUE) as key:
                winreg.SetValueEx(key, RUN_REG_NAME, 0, winreg.REG_SZ, f'"{exe}" {args}')
    else:
        if _task_exists():
            _schtasks("/Delete", "/TN", TASK_NAME, "/F")
        _delete_run_key()
    return is_startup_enabled()


def ensure_pawnio_driver() -> None:
    """Instala o driver PawnIO (necessário para ler a CPU e a placa-mãe) na primeira execução."""
    if os.name != "nt" or not is_admin():
        return
    if subprocess.run(["sc", "query", "PawnIO"], capture_output=True, creationflags=CREATE_NO_WINDOW).returncode == 0:
        return
    setup = VENDOR_DIR / "PawnIO_setup.exe"
    if not setup.exists():
        log.warning("Driver PawnIO ausente e instalador não encontrado em %s", setup)
        return
    log.info("Instalando o driver PawnIO...")
    try:
        r = subprocess.run([str(setup), "-install", "-silent"], timeout=180, creationflags=CREATE_NO_WINDOW)
        log.info("Instalação do PawnIO terminou com código %s", r.returncode)
    except Exception:
        log.exception("Falha ao instalar o driver PawnIO")


def migrate_startup_entry() -> None:
    """Quem ativou "Iniciar com o Windows" na versão antiga tem a chave Run; troca pela tarefa."""
    if os.name == "nt" and is_admin() and _run_key_exists() and not _task_exists():
        if _create_task():
            _delete_run_key()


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
    ensure_pawnio_driver()
    migrate_startup_entry()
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
