"""Sensores embutidos via LibreHardwareMonitorLib (Windows).

Lê temperatura/consumo/clock da CPU, fans da placa-mãe e dados da GPU sem
nenhum programa externo aberto. Precisa do driver PawnIO instalado e do app
rodando como administrador; sem isso a CPU e a placa-mãe vêm zeradas, e esses
zeros são tratados como "sem leitura" (None), nunca como valor real.
"""
from __future__ import annotations

import logging
import sys
import threading
from pathlib import Path
from typing import Any

log = logging.getLogger("system_monitor.lhm")

_UNITS = {
    "Temperature": "°C",
    "Power": "W",
    "Fan": "RPM",
    "Clock": "MHz",
    "Load": "%",
    "Voltage": "V",
    "Control": "%",
    "Data": "GB",
    "SmallData": "MB",
}


def _value(sensor: Any) -> float | None:
    v = sensor.Value
    return None if v is None else float(v)


class LhmReader:
    """Wrapper thread-safe em volta de LibreHardwareMonitor.Hardware.Computer."""

    def __init__(self, lib_dir: Path) -> None:
        self.lib_dir = lib_dir.resolve()
        self._computer: Any = None
        self._lock = threading.Lock()
        self._failed = False
        self.catalog: list[dict[str, Any]] = []
        self.values: dict[str, dict[str, Any]] = {}

    @property
    def available(self) -> bool:
        return self._computer is not None

    def _open(self) -> bool:
        if self._computer is not None:
            return True
        if self._failed or sys.platform != "win32":
            return False
        dll = self.lib_dir / "LibreHardwareMonitorLib.dll"
        if not dll.exists():
            log.warning("LibreHardwareMonitorLib.dll não encontrada em %s (rode tools/fetch_vendor.py)", self.lib_dir)
            self._failed = True
            return False
        try:
            import clr  # pythonnet

            if str(self.lib_dir) not in sys.path:
                sys.path.append(str(self.lib_dir))
            clr.AddReference(str(dll))
            from LibreHardwareMonitor.Hardware import Computer  # type: ignore

            computer = Computer()
            computer.IsCpuEnabled = True
            computer.IsGpuEnabled = True
            computer.IsMotherboardEnabled = True
            computer.IsControllerEnabled = True
            computer.Open()
            self._computer = computer
            log.info("Sensores embutidos (LibreHardwareMonitor) ativos")
            return True
        except Exception:
            log.exception("Não foi possível carregar os sensores embutidos")
            self._failed = True
            return False

    def close(self) -> None:
        with self._lock:
            if self._computer is not None:
                try:
                    self._computer.Close()
                except Exception:
                    pass
                self._computer = None

    def read(self) -> dict[str, Any]:
        """Atualiza todos os sensores e devolve os valores que o painel usa."""
        result: dict[str, Any] = {
            "cpu_temp": None,
            "cpu_power": None,
            "cpu_clock_mhz": None,
            "gpu": None,
            "fans": [],
        }
        with self._lock:
            if not self._open():
                return result
            try:
                return self._read_locked(result)
            except Exception:
                log.exception("Falha ao ler os sensores embutidos")
                return result

    def _read_locked(self, result: dict[str, Any]) -> dict[str, Any]:
        catalog: list[dict[str, Any]] = []
        values: dict[str, dict[str, Any]] = {}
        cpu_temps: list[tuple[int, float]] = []
        gpu: dict[str, Any] = {}

        def visit(hw: Any, group: str) -> None:
            hw.Update()
            hw_type = str(hw.HardwareType)
            for s in hw.Sensors:
                s_type = str(s.SensorType)
                name = str(s.Name)
                val = _value(s)
                key = f"lhm:{s.Identifier}"
                entry = {
                    "id": key,
                    "group": group,
                    "label": name,
                    "unit": _UNITS.get(s_type, ""),
                    "value": round(val, 2) if val is not None else None,
                }
                catalog.append(entry)
                values[key] = entry
                if val is None:
                    continue

                if hw_type == "Cpu":
                    if s_type == "Temperature" and val > 0:
                        low = name.lower()
                        if "tctl/tdie" in low or low == "cpu package":
                            cpu_temps.append((0, val))
                        elif "tdie" in low or "ccd" in low:
                            cpu_temps.append((1, val))
                        elif "average" in low:
                            cpu_temps.append((2, val))
                    elif s_type == "Power" and name in ("Package", "CPU Package") and val > 0:
                        result["cpu_power"] = round(val, 1)
                    elif s_type == "Clock" and name == "Cores (Average)" and val > 0:
                        result["cpu_clock_mhz"] = round(val)
                elif hw_type.startswith("Gpu"):
                    if s_type == "Temperature" and name == "GPU Core":
                        gpu["temp"] = round(val, 1)
                    elif s_type == "Load" and name == "GPU Core":
                        gpu["usage"] = round(val, 1)
                    elif s_type == "Power" and name in ("GPU Package", "GPU Power"):
                        gpu["power_w"] = round(val, 1)
                    elif s_type == "Clock" and name == "GPU Core":
                        gpu["clock_mhz"] = round(val)
                    elif s_type == "SmallData" and name == "GPU Memory Used":
                        gpu["vram_used_mb"] = round(val)
                    elif s_type == "SmallData" and name == "GPU Memory Total":
                        gpu["vram_total_mb"] = round(val)
                    gpu.setdefault("name", str(hw.Name))
                elif s_type == "Fan" and val > 0:
                    # Fans da placa-mãe (Super I/O) e de controladoras (AIO etc.)
                    result["fans"].append({"label": name.replace("Fan", "").strip() or name, "rpm": round(val)})

            for sub in hw.SubHardware:
                visit(sub, f"{group} / {sub.Name}")

        for hw in self._computer.Hardware:
            visit(hw, str(hw.Name))

        if cpu_temps:
            cpu_temps.sort(key=lambda item: item[0])
            result["cpu_temp"] = round(cpu_temps[0][1], 1)
        if gpu:
            result["gpu"] = gpu
        self.catalog = catalog
        self.values = values
        return result
