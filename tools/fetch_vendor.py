"""Baixa os componentes de sensores que o app embute (só Windows).

    python tools/fetch_vendor.py

Cada arquivo tem versão e SHA-256 fixos: se o download não bater, nada é gravado.
Resultado em vendor/ (fora do git):

    vendor/lhm/*.dll           LibreHardwareMonitorLib 0.9.6 (MPL-2.0)
    vendor/PresentMon.exe      PresentMon 2.6.1 (MIT)
    vendor/PawnIO_setup.exe    PawnIO 2.2.0 (GPL-2.0; o instalador permite redistribuição)
"""
from __future__ import annotations

import hashlib
import io
import sys
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / "vendor"

LHM_ZIP = (
    "https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases/download/v0.9.6/LibreHardwareMonitor.zip",
    "086d9f1b5a99e643edc2cfaaac16051685b551e4c5ac0b32a57c58c0e529c001",
)
FILES = {
    "PresentMon.exe": (
        "https://github.com/GameTechDev/PresentMon/releases/download/v2.6.1/PresentMon-2.6.1-x64.exe",
        "809c339627136cb618b1c702a330045614d90bed42a9a4c74f0d817d8142845a",
    ),
    "PawnIO_setup.exe": (
        "https://github.com/namazso/PawnIO.Setup/releases/download/2.2.0/PawnIO_setup.exe",
        "1f519a22e47187f70a1379a48ca604981c4fcf694f4e65b734aaa74a9fba3032",
    ),
}
# DLLs da interface gráfica do LibreHardwareMonitor: a biblioteca não precisa delas.
LHM_SKIP = {"aga.controls.dll", "oxyplot.dll", "oxyplot.windowsforms.dll", "microsoft.win32.taskscheduler.dll"}


def _download(url: str, sha256: str) -> bytes:
    print(f"  baixando {url.rsplit('/', 1)[-1]}...")
    with urllib.request.urlopen(url, timeout=120) as resp:
        data = resp.read()
    digest = hashlib.sha256(data).hexdigest()
    if digest != sha256:
        raise SystemExit(f"SHA-256 não confere para {url}\n  esperado {sha256}\n  recebido {digest}")
    return data


def main() -> None:
    if sys.platform != "win32":
        print("Sensores embutidos só existem no Windows; nada a baixar.")
        return

    VENDOR.mkdir(exist_ok=True)
    lhm_dir = VENDOR / "lhm"
    if not (lhm_dir / "LibreHardwareMonitorLib.dll").exists():
        data = _download(*LHM_ZIP)
        lhm_dir.mkdir(exist_ok=True)
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            for name in zf.namelist():
                # Só as DLLs da raiz do zip (as pastas de idioma são da interface).
                if "/" in name or not name.lower().endswith(".dll") or name.lower() in LHM_SKIP:
                    continue
                (lhm_dir / name).write_bytes(zf.read(name))

    for filename, (url, sha256) in FILES.items():
        target = VENDOR / filename
        if not target.exists():
            target.write_bytes(_download(url, sha256))

    print(f"Componentes prontos em {VENDOR}")


if __name__ == "__main__":
    main()
