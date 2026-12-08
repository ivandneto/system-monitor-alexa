"""Métricas do sistema via psutil: CPU, RAM, rede, discos, uptime e processos.

Funciona igual em Windows, Linux e macOS e não precisa de administrador.
"""
from __future__ import annotations

import time
from typing import Any

import psutil

MB = 1024 * 1024
GB = 1024 ** 3
TOP_PROCESSES_EVERY_S = 2.5
IGNORED_PROCESSES = ("system idle process", "idle", "system")
LINUX_CPU_TEMP_DRIVERS = ("k10temp", "coretemp", "zenpower", "cpu_thermal", "acpitz")


class SystemStats:
    def __init__(self) -> None:
        now = time.monotonic()
        self._last_net = psutil.net_io_counters()
        self._last_net_time = now
        self._last_disk_io = psutil.disk_io_counters()
        self._last_disk_time = now
        self._boot_time = psutil.boot_time()
        self.cores = psutil.cpu_count(logical=False) or 0
        self.threads = psutil.cpu_count(logical=True) or 1
        self._last_proc_time = 0.0
        self._top_procs: dict[str, list[dict[str, Any]]] = {"by_cpu": [], "by_ram": []}
        psutil.cpu_percent(interval=None)  # a primeira chamada sempre devolve 0

    def cpu(self) -> dict[str, Any]:
        freq = psutil.cpu_freq()
        return {
            "usage": round(psutil.cpu_percent(interval=None), 1),
            # No Windows o psutil só conhece o clock base; o coletor troca pelo real quando há sensor.
            "freq_ghz": round(freq.current / 1000.0, 2) if freq and freq.current else None,
            "cores": self.cores,
            "threads": self.threads,
        }

    @staticmethod
    def native_cpu_temp() -> float | None:
        """Temperatura da CPU pelos drivers do Linux; None no Windows/macOS."""
        if not hasattr(psutil, "sensors_temperatures"):
            return None
        try:
            temps = psutil.sensors_temperatures() or {}
        except Exception:
            return None
        for key in LINUX_CPU_TEMP_DRIVERS:
            if temps.get(key):
                return round(float(temps[key][0].current), 1)
        return None

    @staticmethod
    def ram() -> dict[str, Any]:
        vm = psutil.virtual_memory()
        used_mb = int(round(vm.used / MB))
        total_mb = int(round(vm.total / MB))
        return {
            "usage": round(vm.percent, 1),
            "used_mb": used_mb,
            "total_mb": total_mb,
            "used_gb": round(used_mb / 1024.0, 1),
            "total_gb": round(total_mb / 1024.0, 1),
        }

    def net(self) -> dict[str, Any]:
        now = time.monotonic()
        net = psutil.net_io_counters()
        dt = max(now - self._last_net_time, 0.05)
        rx = max(0.0, (net.bytes_recv - self._last_net.bytes_recv) / dt)
        tx = max(0.0, (net.bytes_sent - self._last_net.bytes_sent) / dt)
        self._last_net, self._last_net_time = net, now
        return {
            "down_mbs": round(rx / MB, 2),
            "up_mbs": round(tx / MB, 2),
            "down_mbps": round(rx * 8 / 1_000_000, 1),
            "up_mbps": round(tx * 8 / 1_000_000, 1),
        }

    def disks(self) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        """(resumo do disco principal + leitura/escrita, lista de todos os discos)."""
        disks: list[dict[str, Any]] = []
        seen: set[str] = set()
        try:
            partitions = psutil.disk_partitions(all=False)
        except Exception:
            partitions = []
        for part in partitions:
            if "cdrom" in part.opts.lower() or not part.fstype or part.mountpoint in seen:
                continue
            seen.add(part.mountpoint)
            try:
                du = psutil.disk_usage(part.mountpoint)
            except Exception:
                continue
            disks.append(
                {
                    "id": part.mountpoint.rstrip("\\/") or "/",
                    "mount": part.mountpoint,
                    "usage": round(du.percent, 1),
                    "used_gb": round(du.used / GB, 1),
                    "total_gb": round(du.total / GB, 1),
                }
            )

        read_mbs = write_mbs = 0.0
        now = time.monotonic()
        try:
            dio = psutil.disk_io_counters()
            if dio and self._last_disk_io:
                dt = max(now - self._last_disk_time, 0.05)
                read_mbs = round(max(0.0, (dio.read_bytes - self._last_disk_io.read_bytes) / dt) / MB, 1)
                write_mbs = round(max(0.0, (dio.write_bytes - self._last_disk_io.write_bytes) / dt) / MB, 1)
            self._last_disk_io, self._last_disk_time = dio, now
        except Exception:
            pass

        primary = disks[0] if disks else {"usage": 0.0, "used_gb": 0.0, "total_gb": 0.0}
        summary = {
            "usage": primary["usage"],
            "used_gb": primary["used_gb"],
            "total_gb": primary["total_gb"],
            "read_mbs": read_mbs,
            "write_mbs": write_mbs,
        }
        return summary, disks

    def uptime(self) -> str:
        up_sec = max(0, int(time.time() - self._boot_time))
        hours, rem = divmod(up_sec, 3600)
        return f"{hours}h {rem // 60:02d}m"

    def top_processes(self) -> dict[str, list[dict[str, Any]]]:
        """Os 4 processos que mais usam CPU e RAM (atualizado a cada 2,5 s)."""
        now = time.monotonic()
        if now - self._last_proc_time < TOP_PROCESSES_EVERY_S and self._top_procs["by_ram"]:
            return self._top_procs
        self._last_proc_time = now

        rows: list[dict[str, Any]] = []
        for proc in psutil.process_iter(["pid", "name", "cpu_percent", "memory_info"]):
            info = proc.info
            name = (info.get("name") or "").strip()
            if not info.get("pid") or not name or name.lower() in IGNORED_PROCESSES:
                continue
            mem = info.get("memory_info")
            rows.append(
                {
                    "name": name[:-4] if name.lower().endswith(".exe") else name,
                    # psutil soma todos os núcleos (pode passar de 100%); o painel mostra % do total.
                    "cpu": round(min(100.0, (info.get("cpu_percent") or 0.0) / self.threads), 1),
                    "ram_mb": int(round(mem.rss / MB)) if mem else 0,
                }
            )
        self._top_procs = {
            "by_cpu": sorted(rows, key=lambda r: (r["cpu"], r["ram_mb"]), reverse=True)[:4],
            "by_ram": sorted(rows, key=lambda r: r["ram_mb"], reverse=True)[:4],
        }
        return self._top_procs
