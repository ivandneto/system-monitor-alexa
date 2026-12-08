"""Informações do PC onde o app roda."""
from __future__ import annotations

import os
import socket

IS_WINDOWS = os.name == "nt"
# Flag do subprocess para não piscar uma janela de console no Windows.
CREATE_NO_WINDOW = 0x08000000 if IS_WINDOWS else 0


def is_admin() -> bool:
    if not IS_WINDOWS:
        return False
    try:
        import ctypes

        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False


def pawnio_installed() -> bool:
    """O driver PawnIO (necessário para ler CPU e placa-mãe) está registrado como serviço?"""
    if not IS_WINDOWS:
        return False
    try:
        import winreg

        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Services\PawnIO"):
            return True
    except OSError:
        return False


def get_local_ip() -> str:
    """IPv4 do PC na rede local (o endereço que a Echo Show acessa)."""
    try:
        # UDP não envia nada: só pergunta ao sistema qual interface sairia para a internet.
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127."):
                return ip
    except OSError:
        pass
    return "127.0.0.1"
