from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

if getattr(sys, "frozen", False):
    RESOURCE_DIR = Path(getattr(sys, "_MEIPASS", Path(sys.executable).resolve().parent))
    DATA_DIR = Path(sys.executable).resolve().parent
else:
    RESOURCE_DIR = Path(__file__).resolve().parent.parent
    DATA_DIR = RESOURCE_DIR

BASE_DIR = RESOURCE_DIR
CONFIG_PATH = DATA_DIR / "config.json"
THEMES_PATH = DATA_DIR / "custom_themes.json"

DEFAULT_CONFIG: dict[str, Any] = {
    "theme": "cyberpunk",
    "preset_id": "cyberpunk-2077",
    "brand_title": "CYBERPUNK 2077",
    "cpu_label": "Ryzen 7 - 5700X",
    "gpu_label": "RTX 4070 SUPER",
    "ram_label": "RAM",
    "accent_color": "#00f0ff",
    "secondary_color": "#fcee0a",
    "bg_color": "#050608",
    "bg_image": "/assets/backgrounds/cyberpunk-city.jpg",
    "bg_opacity": 75,
    "bg_blur": 0,
    "card_opacity": 35,
    "show_charts": True,
    "show_gauges": True,
    "show_disk": True,
    "show_fps": True,
    "fps_auto_hide": False,
    "demo_fps": False,
    "studio_mode": False,
    "studio_blocks": [
        {"id": "blk-header", "type": "clock", "x": 2, "y": 2, "w": 96, "h": 11},
        {"id": "blk-fps", "type": "fps", "x": 2, "y": 15, "w": 66, "h": 10},
        {"id": "blk-ft", "type": "frametime", "x": 70, "y": 15, "w": 28, "h": 10},
        {"id": "blk-cpu", "type": "cpu", "x": 2, "y": 27, "w": 31, "h": 54},
        {"id": "blk-gpu", "type": "gpu", "x": 34.5, "y": 27, "w": 31, "h": 54},
        {"id": "blk-ram", "type": "ram", "x": 67, "y": 27, "w": 31, "h": 54},
        {"id": "blk-disk", "type": "disk", "x": 2, "y": 83, "w": 58, "h": 14},
        {"id": "blk-net", "type": "net", "x": 62, "y": 83, "w": 36, "h": 14},
    ],
    "selected_disks": [],
    "brightness": 100,
    "font_scale": 100,
    "rotation": 0,
    "refresh_ms": 1000,
    "net_unit": "MB/s",
    "show_clock": True,
    "show_seconds": False,
    "keep_awake": True,
    "lhm_url": "http://127.0.0.1:8085/data.json",
}

BUILTIN_THEMES: list[dict[str, Any]] = [
    {
        "id": "cyberpunk-2077",
        "name": "Cyberpunk 2077 (V)",
        "category": "Cyberpunk",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "CYBERPUNK 2077",
        "accent_color": "#00f0ff",
        "secondary_color": "#fcee0a",
        "bg_color": "#050608",
        "bg_image": "/assets/backgrounds/cyberpunk-city.jpg",
        "bg_opacity": 65,
    },
    {
        "id": "cyberpunk-samurai",
        "name": "Johnny // Samurai",
        "category": "Cyberpunk",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "SAMURAI // SILVERHAND",
        "accent_color": "#ff2a55",
        "secondary_color": "#ff9f1c",
        "bg_color": "#080406",
        "bg_image": "/assets/backgrounds/cyberpunk-samurai.jpg",
        "bg_opacity": 68,
    },
    {
        "id": "cyberpunk-judy",
        "name": "Judy Alvarez",
        "category": "Cyberpunk",
        "builtin": True,
        "theme": "neon",
        "brand_title": "JUDY // MOX BD",
        "accent_color": "#00e5a0",
        "secondary_color": "#ff3b9a",
        "bg_color": "#08040e",
        "bg_image": "/assets/backgrounds/cyberpunk-judy.jpg",
        "bg_opacity": 72,
    },
    {
        "id": "cyberpunk-panam",
        "name": "Panam Palmer",
        "category": "Cyberpunk",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "PANAM // ALDECALDOS",
        "accent_color": "#ff7b29",
        "secondary_color": "#f5c542",
        "bg_color": "#0b0604",
        "bg_image": "/assets/backgrounds/cyberpunk-panam.jpg",
        "bg_opacity": 72,
    },
    {
        "id": "edgerunners-david",
        "name": "David Martinez",
        "category": "Edgerunners 1",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "DAVID // SANDEVISTAN",
        "accent_color": "#00ff9d",
        "secondary_color": "#fcee0a",
        "bg_color": "#050806",
        "bg_image": "/assets/backgrounds/edgerunners-david.png",
        "bg_opacity": 72,
    },
    {
        "id": "edgerunners-lucy",
        "name": "Lucy",
        "category": "Edgerunners 1",
        "builtin": True,
        "theme": "neon",
        "brand_title": "LUCY // NETRUNNER",
        "accent_color": "#38e8ff",
        "secondary_color": "#ff4fd8",
        "bg_color": "#070512",
        "bg_image": "/assets/backgrounds/edgerunners-lucy.jpg",
        "bg_opacity": 70,
    },
    {
        "id": "edgerunners-rebecca",
        "name": "Rebecca",
        "category": "Edgerunners 1",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "REBECCA // CHAOS",
        "accent_color": "#a3ff12",
        "secondary_color": "#ff2e97",
        "bg_color": "#0a0409",
        "bg_image": "/assets/backgrounds/edgerunners-rebecca.jpg",
        "bg_opacity": 68,
    },
    {
        "id": "edgerunners2-geral",
        "name": "Edgerunners 2 (Geral)",
        "category": "Edgerunners 2",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "EDGERUNNERS 2",
        "accent_color": "#00f0ff",
        "secondary_color": "#fcee0a",
        "bg_color": "#050608",
        "bg_image": "/assets/backgrounds/edgerunners2-geral.jpg",
        "bg_opacity": 72,
    },
    {
        "id": "edgerunners2-roman",
        "name": "Roman Carax",
        "category": "Edgerunners 2",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "ROMAN // BD CAM",
        "accent_color": "#38bdf8",
        "secondary_color": "#fcee0a",
        "bg_color": "#05070c",
        "bg_image": "/assets/backgrounds/edgerunners2-roman.jpg",
        "bg_opacity": 72,
    },
    {
        "id": "edgerunners2-weak",
        "name": "Weak Kingsley",
        "category": "Edgerunners 2",
        "builtin": True,
        "theme": "minimal",
        "brand_title": "WEAK // NO CHROME",
        "accent_color": "#f59e0b",
        "secondary_color": "#e2e8f0",
        "bg_color": "#080706",
        "bg_image": "/assets/backgrounds/edgerunners2-weak.png",
        "bg_opacity": 72,
    },
    {
        "id": "edgerunners2-d",
        "name": "D // Snake Nation",
        "category": "Edgerunners 2",
        "builtin": True,
        "theme": "matrix",
        "brand_title": "D // SNAKE NATION",
        "accent_color": "#22ff88",
        "secondary_color": "#00f0ff",
        "bg_color": "#030a06",
        "bg_image": "/assets/backgrounds/edgerunners2-d.png",
        "bg_opacity": 72,
    },
    {
        "id": "edgerunners2-talia",
        "name": "Talia Yang",
        "category": "Edgerunners 2",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "TALIA // MAELSTROM",
        "accent_color": "#ff1e42",
        "secondary_color": "#ff6b00",
        "bg_color": "#0a0405",
        "bg_image": "/assets/backgrounds/edgerunners2-talia.jpg",
        "bg_opacity": 72,
    },
    {
        "id": "rog-crimson",
        "name": "ROG Crimson",
        "category": "Padrão",
        "builtin": True,
        "theme": "cyberpunk",
        "brand_title": "ROG // OVERDRIVE",
        "accent_color": "#ff2a55",
        "secondary_color": "#ff9f1c",
        "bg_color": "#070407",
        "bg_image": "/assets/backgrounds/rog-crimson.jpg",
        "bg_opacity": 65,
    },
    {
        "id": "minimal-oled",
        "name": "Minimal OLED",
        "category": "Padrão",
        "builtin": True,
        "theme": "minimal",
        "brand_title": "SYSTEM MONITOR",
        "accent_color": "#38bdf8",
        "secondary_color": "#e2e8f0",
        "bg_color": "#000000",
        "bg_image": "",
        "bg_opacity": 0,
    },
    {
        "id": "neon-synth",
        "name": "Neon Synth",
        "category": "Padrão",
        "builtin": True,
        "theme": "neon",
        "brand_title": "NEON SYNTH",
        "accent_color": "#00f0ff",
        "secondary_color": "#c084fc",
        "bg_color": "#070614",
        "bg_image": "/assets/backgrounds/neon-synth.jpg",
        "bg_opacity": 65,
    },
    {
        "id": "terminal-matrix",
        "name": "Terminal Matrix",
        "category": "Padrão",
        "builtin": True,
        "theme": "matrix",
        "brand_title": "SYS_MONITOR.EXE",
        "accent_color": "#00ff88",
        "secondary_color": "#22d3ee",
        "bg_color": "#020a05",
        "bg_image": "",
        "bg_opacity": 0,
    },
    {
        "id": "arctic-frost",
        "name": "Arctic Frost",
        "category": "Padrão",
        "builtin": True,
        "theme": "minimal",
        "brand_title": "ARCTIC // TELEMETRY",
        "accent_color": "#7dd3fc",
        "secondary_color": "#ffffff",
        "bg_color": "#060d18",
        "bg_image": "",
        "bg_opacity": 0,
    },
]


def load_custom_themes() -> list[dict[str, Any]]:
    if not THEMES_PATH.exists():
        return []
    try:
        raw = json.loads(THEMES_PATH.read_text(encoding="utf-8"))
        return raw if isinstance(raw, list) else []
    except Exception:
        return []


def save_custom_themes(themes: list[dict[str, Any]]) -> list[dict[str, Any]]:
    THEMES_PATH.write_text(
        json.dumps(themes, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    return themes


def get_all_themes() -> list[dict[str, Any]]:
    return [*BUILTIN_THEMES, *load_custom_themes()]


def load_config() -> dict[str, Any]:
    if not CONFIG_PATH.exists():
        save_config(DEFAULT_CONFIG)
        return dict(DEFAULT_CONFIG)
    try:
        raw = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        merged = dict(DEFAULT_CONFIG)
        if isinstance(raw, dict):
            merged.update(raw)
        return merged
    except Exception:
        return dict(DEFAULT_CONFIG)


def save_config(data: dict[str, Any]) -> dict[str, Any]:
    merged = dict(DEFAULT_CONFIG)
    merged.update(data)
    # Clamp numeric ranges safely
    merged["brightness"] = max(15, min(100, int(merged.get("brightness", 100))))
    merged["font_scale"] = max(70, min(160, int(merged.get("font_scale", 100))))
    merged["refresh_ms"] = max(250, min(5000, int(merged.get("refresh_ms", 1000))))
    if merged.get("rotation") not in (0, 90, 180, 270):
        merged["rotation"] = 0
    if merged.get("net_unit") not in ("MB/s", "Mbps"):
        merged["net_unit"] = "MB/s"

    CONFIG_PATH.write_text(
        json.dumps(merged, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    return merged
