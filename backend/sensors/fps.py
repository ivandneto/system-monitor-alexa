"""Estatísticas do bloco de FPS: atual, mín/méd/máx da sessão e lows."""
from __future__ import annotations

import random
from typing import Any

MAX_SAMPLES = 300  # ~5 min com uma leitura por segundo


def inactive() -> dict[str, Any]:
    return {
        "active": False,
        "current": 0,
        "frametime_ms": 0.0,
        "min": 0,
        "avg": 0,
        "max": 0,
        "low_1": 0,
        "low_01": 0,
        "app": "",
    }


def demo() -> dict[str, Any]:
    """Valores de mentira para testar o layout sem abrir um jogo."""
    current = random.randint(122, 148)
    return {
        "active": True,
        "current": current,
        "frametime_ms": round(1000.0 / current + random.uniform(-0.3, 0.8), 1),
        "min": 89,
        "avg": 136,
        "max": 154,
        "low_1": 108,
        "low_01": 94,
        "app": "Cyberpunk2077",
    }


class FpsTracker:
    """Junta as leituras por segundo do mesmo jogo; reinicia ao trocar de jogo."""

    def __init__(self) -> None:
        self._samples: list[float] = []
        self._pid: int | None = None

    def update(self, snapshot: dict[str, Any] | None) -> dict[str, Any]:
        if not snapshot:
            self._samples.clear()
            self._pid = None
            return inactive()
        if snapshot["pid"] != self._pid:
            self._pid = snapshot["pid"]
            self._samples.clear()
        self._samples.append(snapshot["fps"])
        del self._samples[:-MAX_SAMPLES]
        return {
            "active": True,
            "current": int(round(snapshot["fps"])),
            "frametime_ms": round(snapshot["frametime_ms"], 1),
            "min": int(round(min(self._samples))),
            "avg": int(round(sum(self._samples) / len(self._samples))),
            "max": int(round(max(self._samples))),
            "low_1": int(round(snapshot["low_1"])),
            "low_01": int(round(snapshot["low_01"])),
            "app": snapshot["app"],
        }
