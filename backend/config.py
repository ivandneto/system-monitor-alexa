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

VENDOR_DIR = RESOURCE_DIR / "vendor"
APP_VERSION = "v2.2.0"
GITHUB_REPO_URL = "https://github.com/ivandneto/system-monitor-alexa"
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
    "alert_enabled": True,
    "alert_cpu_temp": 85,
    "alert_gpu_temp": 82,
    "alert_gpu_hotspot": 95,
    "alert_disk_temp": 70,
    "ping_host": "1.1.1.1",
    "fan_labels": {},
    "night_mode_enabled": False,
    "night_start": "23:00",
    "night_end": "07:00",
    "night_brightness": 35,
    "auto_profiles": [],
    "saved_layouts": [],
    "studio_pages": [],
    "active_page": 0,
    "deck_buttons": [
        {"id": "btn-mic", "label": "MIC", "icon": "mic", "action": "mic_mute", "value": ""},
        {"id": "btn-clip", "label": "CLIPE", "icon": "clip", "action": "save_clip", "value": "alt+f10"},
        {"id": "btn-print", "label": "PRINT", "icon": "camera", "action": "screenshot", "value": ""},
        {"id": "btn-audio", "label": "ÁUDIO", "icon": "audio", "action": "sound_settings", "value": ""},
        {"id": "btn-task", "label": "TASKS", "icon": "cpu", "action": "task_mgr", "value": ""},
        {"id": "btn-lock", "label": "LOCK", "icon": "lock", "action": "lock_pc", "value": ""},
    ],
}

# Chaves de versões antigas que não fazem mais nada; são removidas ao carregar.
OBSOLETE_KEYS = ("lhm_url",)


def load_config() -> dict[str, Any]:
    if not CONFIG_PATH.exists():
        save_config(DEFAULT_CONFIG)
        return dict(DEFAULT_CONFIG)
    try:
        raw = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        merged = dict(DEFAULT_CONFIG)
        if isinstance(raw, dict):
            merged.update(raw)
        for key in OBSOLETE_KEYS:
            merged.pop(key, None)
        return merged
    except Exception:
        return dict(DEFAULT_CONFIG)


def save_config(data: dict[str, Any]) -> dict[str, Any]:
    merged = dict(DEFAULT_CONFIG)
    merged.update(data)
    for key in OBSOLETE_KEYS:
        merged.pop(key, None)
    # Clamp numeric ranges safely
    merged["brightness"] = max(15, min(100, int(merged.get("brightness", 100))))
    merged["font_scale"] = max(70, min(160, int(merged.get("font_scale", 100))))
    merged["refresh_ms"] = max(250, min(5000, int(merged.get("refresh_ms", 1000))))
    if merged.get("rotation") not in (0, 90, 180, 270):
        merged["rotation"] = 0
    if merged.get("net_unit") not in ("MB/s", "Mbps"):
        merged["net_unit"] = "MB/s"
    merged["ping_host"] = str(merged.get("ping_host") or "").strip()[:253]
    labels = merged.get("fan_labels")
    merged["fan_labels"] = (
        {str(k): str(v).strip()[:24] for k, v in labels.items() if str(v).strip()} if isinstance(labels, dict) else {}
    )

    CONFIG_PATH.write_text(
        json.dumps(merged, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    return merged
