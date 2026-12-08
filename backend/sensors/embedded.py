"""Sensores embutidos via LibreHardwareMonitorLib (Windows).

Lê temperatura/consumo/clock da CPU, fans da placa-mãe, dados da GPU e a
temperatura dos SSDs/HDs sem nenhum programa externo aberto. Precisa do driver PawnIO instalado e do app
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
    "Throughput": "MB/s",  # o LHM entrega bytes/s; convertido na leitura
}


# Temperatura principal de cada disco, da mais para a menos representativa.
_STORAGE_TEMP_NAMES = ("Composite Temperature", "Temperature", "Temperature 1")


def _value(sensor: Any) -> float | None:
    v = sensor.Value
    return None if v is None else float(v)


def _drive_letters(hw: Any) -> list[str]:
    """Letras das partições de um disco físico (ex.: ["C:", "E:"])."""
    try:
        # O pythonnet entrega IHardware; a propriedade Storage só existe em StorageDevice.
        storage = hw.GetType().GetProperty("Storage").GetValue(hw)
        letters = []
        for part in storage.Partitions:
            letter = part.DriveLetter
            if letter:
                letters.append(f"{str(letter).upper()}:")
        return letters
    except Exception:
        return []


def pick_storage_temp(temps: dict[str, float]) -> float | None:
    """Escolhe a temperatura que representa o disco entre as que ele informa."""
    for name in _STORAGE_TEMP_NAMES:
        if temps.get(name):
            return temps[name]
    valid = [v for v in temps.values() if v > 0]
    return valid[0] if valid else None


class LhmReader:
    """Wrapper thread-safe em volta de LibreHardwareMonitor.Hardware.Computer."""

    def __init__(self, lib_dir: Path) -> None:
        self.lib_dir = lib_dir.resolve()
        self._computer: Any = None
        self._lock = threading.Lock()
        self._failed = False
        self.catalog: list[dict[str, Any]] = []
        self.values: dict[str, dict[str, Any]] = {}
        self._letters: dict[str, list[str]] = {}  # identificador do disco -> letras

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
            computer.IsStorageEnabled = True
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
            "storage": [],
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
        gpu_fans: list[float] = []

        def visit(hw: Any, group: str) -> None:
            hw.Update()
            hw_type = str(hw.HardwareType)
            storage_temps: dict[str, float] = {}
            for s in hw.Sensors:
                s_type = str(s.SensorType)
                name = str(s.Name)
                val = _value(s)
                key = f"lhm:{s.Identifier}"
                if s_type == "Throughput" and val is not None:
                    val = val / 1_000_000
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
                    elif s_type == "Temperature" and name == "GPU Hot Spot" and val > 0:
                        gpu["hotspot_temp"] = round(val, 1)
                    elif s_type == "Temperature" and name in ("GPU Memory Junction", "GPU Memory") and val > 0:
                        gpu["mem_temp"] = round(val, 1)
                    elif s_type == "Fan" and val > 0:
                        gpu_fans.append(val)
                    elif s_type == "Control" and name.startswith("GPU Fan"):
                        gpu["fan_pct"] = round(val)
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
                elif hw_type == "Storage":
                    if s_type == "Temperature" and val > 0:
                        storage_temps[name] = val
                elif s_type == "Fan" and val > 0:
                    # Fans da placa-mãe (Super I/O) e de controladoras (AIO etc.)
                    result["fans"].append({
                        "id": key,
                        "label": name.replace("Fan", "").strip() or name,
                        "rpm": round(val),
                    })

            if hw_type == "Storage":
                hw_id = str(hw.Identifier)
                if hw_id not in self._letters:
                    self._letters[hw_id] = _drive_letters(hw)
                temp = pick_storage_temp(storage_temps)
                result["storage"].append({
                    "name": str(hw.Name),
                    "temp": round(temp, 1) if temp is not None else None,
                    "drives": self._letters[hw_id],
                })

            for sub in hw.SubHardware:
                visit(sub, f"{group} / {sub.Name}")

        for hw in self._computer.Hardware:
            visit(hw, str(hw.Name))

        if cpu_temps:
            cpu_temps.sort(key=lambda item: item[0])
            result["cpu_temp"] = round(cpu_temps[0][1], 1)
        if gpu_fans:
            gpu["fan_rpm"] = round(sum(gpu_fans) / len(gpu_fans))
            result["fans"].insert(0, {"id": "gpu", "label": "GPU", "rpm": gpu["fan_rpm"]})
        if gpu:
            result["gpu"] = gpu
        self.catalog = catalog
        self.values = values
        return result
