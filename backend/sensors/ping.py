"""Latência até um servidor (ping), medida numa thread própria para não atrasar o HUD.

No Windows usa ICMP de verdade (IcmpSendEcho, sem precisar de administrador e sem
abrir processo). Fora dele, ou se o ICMP estiver bloqueado, mede o tempo de abrir
uma conexão TCP na porta 443, que fica próximo do ping.
"""
from __future__ import annotations

import ctypes
import logging
import socket
import threading
import time

from backend.host import IS_WINDOWS

log = logging.getLogger("system_monitor.ping")

INTERVAL_S = 2.0
TIMEOUT_S = 1.0
TCP_PORT = 443


class _IpOptionInformation(ctypes.Structure):
    _fields_ = [
        ("Ttl", ctypes.c_ubyte),
        ("Tos", ctypes.c_ubyte),
        ("Flags", ctypes.c_ubyte),
        ("OptionsSize", ctypes.c_ubyte),
        ("OptionsData", ctypes.c_void_p),
    ]


class _IcmpEchoReply(ctypes.Structure):
    _fields_ = [
        ("Address", ctypes.c_ulong),
        ("Status", ctypes.c_ulong),
        ("RoundTripTime", ctypes.c_ulong),
        ("DataSize", ctypes.c_ushort),
        ("Reserved", ctypes.c_ushort),
        ("Data", ctypes.c_void_p),
        ("Options", _IpOptionInformation),
    ]


def _icmp_ping(ip: str, timeout_s: float) -> float | None:
    iphlpapi = ctypes.windll.iphlpapi
    iphlpapi.IcmpCreateFile.restype = ctypes.c_void_p
    iphlpapi.IcmpCloseHandle.argtypes = [ctypes.c_void_p]
    iphlpapi.IcmpSendEcho.argtypes = [
        ctypes.c_void_p, ctypes.c_ulong, ctypes.c_void_p, ctypes.c_ushort,
        ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong, ctypes.c_ulong,
    ]
    handle = iphlpapi.IcmpCreateFile()
    if not handle or handle == ctypes.c_void_p(-1).value:
        return None
    try:
        payload = b"system-monitor"
        reply_size = ctypes.sizeof(_IcmpEchoReply) + len(payload) + 8
        reply = ctypes.create_string_buffer(reply_size)
        addr = int.from_bytes(socket.inet_aton(ip), "little")
        count = iphlpapi.IcmpSendEcho(
            handle, addr, payload, len(payload), None, reply, reply_size, int(timeout_s * 1000)
        )
        if count == 0:
            return None
        echo = _IcmpEchoReply.from_buffer_copy(reply)
        return float(echo.RoundTripTime) if echo.Status == 0 else None
    finally:
        iphlpapi.IcmpCloseHandle(handle)


def _tcp_ping(ip: str, timeout_s: float) -> float | None:
    start = time.perf_counter()
    try:
        with socket.create_connection((ip, TCP_PORT), timeout=timeout_s):
            pass
    except OSError:
        return None
    return (time.perf_counter() - start) * 1000.0


def measure(host: str, timeout_s: float = TIMEOUT_S) -> float | None:
    """Uma medição em ms, ou None se o servidor não respondeu."""
    try:
        ip = socket.gethostbyname(host)
    except OSError:
        return None
    if IS_WINDOWS:
        try:
            ms = _icmp_ping(ip, timeout_s)
            if ms is not None:
                return ms
        except Exception:
            log.debug("ICMP indisponível, usando TCP", exc_info=True)
    return _tcp_ping(ip, timeout_s)


class Pinger:
    """Mede a latência a cada INTERVAL_S em segundo plano; `latest_ms` guarda a última."""

    def __init__(self, host: str = "") -> None:
        self.host = host.strip()
        self.latest_ms: float | None = None
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def set_host(self, host: str) -> None:
        host = (host or "").strip()
        if host != self.host:
            self.host = host
            self.latest_ms = None

    def start(self) -> None:
        if self._thread and self._thread.is_alive():
            return
        self._stop.clear()
        self._thread = threading.Thread(target=self._run, name="ping", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()

    def _run(self) -> None:
        while not self._stop.is_set():
            host = self.host
            if host:
                ms = measure(host)
                if host == self.host:  # o destino pode ter mudado durante a medição
                    self.latest_ms = round(ms) if ms is not None else None
            self._stop.wait(INTERVAL_S)
