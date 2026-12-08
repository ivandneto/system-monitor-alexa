"""Uma leitura completa por segundo, no formato que o HUD e o painel consomem."""
from __future__ import annotations

from datetime import datetime
from typing import Any

from backend.sensors import fps
from backend.sensors.embedded import LhmReader
from backend.sensors.nvidia import NvidiaSmi
from backend.sensors.presentmon import PresentMonFps
from backend.sensors.system import SystemStats

_NO_EMBEDDED: dict[str, Any] = {"cpu_temp": None, "cpu_power": None, "cpu_clock_mhz": None, "gpu": None, "fans": []}


def _empty_gpu() -> dict[str, Any]:
    return {
        "name": "GPU",
        "usage": 0.0,
        "temp": None,
        "vram_used_mb": 0,
        "vram_total_mb": 0,
        "clock_mhz": None,
        "power_w": None,
    }


class HardwareCollector:
    def __init__(self, embedded: LhmReader | None = None, presentmon: PresentMonFps | None = None) -> None:
        self.system = SystemStats()
        self._embedded = embedded
        self._presentmon = presentmon
        self._nvidia = NvidiaSmi()
        self._fps = fps.FpsTracker()

    def sensor_catalog(self) -> list[dict[str, Any]]:
        """Todos os sensores avulsos disponíveis para os blocos personalizados."""
        return self._embedded.catalog if self._embedded else []

    def _gpu(self, embedded_gpu: dict[str, Any] | None) -> dict[str, Any]:
        gpu = _empty_gpu()
        if embedded_gpu and embedded_gpu.get("usage") is not None:
            gpu.update(embedded_gpu)
        else:
            gpu.update(self._nvidia.read() or {})
        return gpu

    def _fps_block(self, demo_fps: bool) -> dict[str, Any]:
        if demo_fps:
            return fps.demo()
        return self._fps.update(self._presentmon.snapshot() if self._presentmon else None)

    def collect(self, custom_sensor_ids: list[str] | None = None, demo_fps: bool = False) -> dict[str, Any]:
        embedded = self._embedded.read() if self._embedded else _NO_EMBEDDED

        cpu = self.system.cpu()
        cpu["temp"] = embedded["cpu_temp"] if embedded["cpu_temp"] is not None else self.system.native_cpu_temp()
        if embedded["cpu_clock_mhz"]:
            cpu["freq_ghz"] = round(embedded["cpu_clock_mhz"] / 1000.0, 2)

        gpu = self._gpu(embedded["gpu"])
        cpu_w, gpu_w = embedded["cpu_power"], gpu.get("power_w")
        disk, disks = self.system.disks()
        values = self._embedded.values if self._embedded else {}
        now = datetime.now()

        return {
            "timestamp": now.isoformat(timespec="seconds"),
            "clock_hm": now.strftime("%H:%M"),
            "clock_hms": now.strftime("%H:%M:%S"),
            "date": now.strftime("%d/%m/%Y"),
            "custom_sensors": {sid: values[sid] for sid in custom_sensor_ids or [] if sid in values},
            "cpu": cpu,
            "gpu": gpu,
            "ram": self.system.ram(),
            "net": self.system.net(),
            "disk": disk,
            "disks": disks,
            "fps": self._fps_block(demo_fps),
            "uptime": self.system.uptime(),
            "top_processes": self.system.top_processes(),
            "power_fans": {
                "cpu_w": cpu_w,
                "gpu_w": gpu_w,
                "total_w": round((cpu_w or 0.0) + (gpu_w or 0.0), 1) if cpu_w is not None or gpu_w is not None else None,
                "fans": embedded["fans"][:6],
            },
            "sources": {
                "embedded_sensors": embedded["cpu_temp"] is not None,
                "embedded_loaded": bool(self._embedded and self._embedded.available),
                "presentmon": bool(self._presentmon and self._presentmon.running),
                "gpu": gpu["temp"] is not None,
            },
        }
