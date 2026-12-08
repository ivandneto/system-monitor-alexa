"""GPU NVIDIA via nvidia-smi.

No Windows a GPU vem dos sensores embutidos; isto fica para Linux (e para o
Windows sem os sensores embutidos), porque cada leitura abre um processo novo.
"""
from __future__ import annotations

import subprocess
from typing import Any

from backend.host import CREATE_NO_WINDOW

QUERY = "name,utilization.gpu,temperature.gpu,memory.used,memory.total,clocks.gr,power.draw"


def _num(text: str) -> float | None:
    try:
        return float(text.strip())
    except ValueError:
        return None  # "[N/A]" em GPUs que não informam o campo


class NvidiaSmi:
    def __init__(self) -> None:
        self.available: bool | None = None  # None = ainda não testado

    def read(self) -> dict[str, Any] | None:
        if self.available is False:
            return None
        try:
            proc = subprocess.run(
                ["nvidia-smi", f"--query-gpu={QUERY}", "--format=csv,noheader,nounits"],
                capture_output=True,
                text=True,
                timeout=1.0,
                creationflags=CREATE_NO_WINDOW,
            )
        except FileNotFoundError:
            self.available = False
            return None
        except Exception:
            return None
        if proc.returncode != 0 or not proc.stdout.strip():
            self.available = False
            return None
        self.available = True
        parts = [p.strip() for p in proc.stdout.strip().splitlines()[0].split(",")]
        if len(parts) < 7:
            return None
        usage, temp, used, total, clock, power = (_num(p) for p in parts[1:7])
        return {
            "name": parts[0],
            "usage": round(usage or 0.0, 1),
            "temp": round(temp, 1) if temp is not None else None,
            "vram_used_mb": int(round(used or 0.0)),
            "vram_total_mb": int(round(total or 0.0)),
            "clock_mhz": int(round(clock)) if clock is not None else None,
            "power_w": round(power, 1) if power is not None else None,
        }
