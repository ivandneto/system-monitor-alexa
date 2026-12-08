from __future__ import annotations

import io

from backend.sensors import fps, presentmon
from backend.sensors.collector import HardwareCollector, disk_temps
from backend.sensors.embedded import pick_storage_temp
from backend.sensors.ping import Pinger


class FakeEmbedded:
    available = True
    catalog: list = []
    values = {"lhm:/x": {"id": "lhm:/x", "value": 1.5, "unit": "V"}}

    def read(self):
        return {
            "cpu_temp": 61.0,
            "cpu_power": 44.2,
            "cpu_clock_mhz": 3730,
            "gpu": {"name": "RTX", "usage": 73.0, "temp": 66.0, "hotspot_temp": 75.7, "power_w": 156.7},
            "fans": [{"id": "gpu", "label": "GPU", "rpm": 1695}, {"id": "lhm:/fan/0", "label": "#1", "rpm": 900}],
            "storage": [
                {"name": "NVMe", "temp": 48.0, "drives": ["C:", "E:"]},
                {"name": "HDD", "temp": None, "drives": ["F:"]},
            ],
        }


def _collector(monkeypatch, embedded=None):
    c = HardwareCollector(embedded=embedded)
    disks = [{"id": "C:", "usage": 50}, {"id": "E:", "usage": 10}, {"id": "F:", "usage": 1}]
    monkeypatch.setattr(c.system, "disks", lambda: ({"read_mbs": 0, "write_mbs": 0}, [dict(d) for d in disks]))
    c._nvidia.available = False
    return c


def test_collect_merges_embedded_readings(monkeypatch):
    m = _collector(monkeypatch, FakeEmbedded()).collect(["lhm:/x", "lhm:/missing"])
    assert m["cpu"]["temp"] == 61.0
    assert m["cpu"]["power_w"] == 44.2
    assert m["cpu"]["freq_ghz"] == 3.73
    assert m["gpu"]["hotspot_temp"] == 75.7
    assert m["gpu"]["vram_total_mb"] == 0  # campo ausente mantém o padrão
    assert m["power_fans"]["total_w"] == 200.9
    assert [f["label"] for f in m["power_fans"]["fans"]] == ["GPU", "#1"]
    assert {d["id"]: d["temp"] for d in m["disks"]} == {"C:": 48.0, "E:": 48.0, "F:": None}
    assert m["custom_sensors"] == {"lhm:/x": FakeEmbedded.values["lhm:/x"]}
    assert m["sources"]["embedded_sensors"] is True


def test_collect_without_sensors(monkeypatch):
    m = _collector(monkeypatch).collect()
    assert m["cpu"]["power_w"] is None
    assert m["gpu"]["name"] == "GPU"
    assert m["power_fans"]["total_w"] is None
    assert m["net"]["ping_ms"] is None
    assert m["fps"]["active"] is False


def test_disk_temps_maps_letters():
    temps = disk_temps([{"temp": 40.0, "drives": ["c:", "D:"]}, {"temp": None, "drives": ["E:"]}])
    assert temps == {"C:": 40.0, "D:": 40.0}


def test_pick_storage_temp_prefers_composite():
    assert pick_storage_temp({"Temperature 2": 60.0, "Composite Temperature": 45.0}) == 45.0
    assert pick_storage_temp({"Temperature": 38.0}) == 38.0
    assert pick_storage_temp({"Sensor X": 51.0}) == 51.0
    assert pick_storage_temp({}) is None


def test_fps_tracker_resets_when_game_changes():
    t = fps.FpsTracker()
    snap = {"pid": 1, "app": "A", "fps": 100.0, "frametime_ms": 10.0, "low_1": 80.0, "low_01": 70.0}
    t.update(snap)
    out = t.update({**snap, "fps": 140.0})
    assert (out["min"], out["max"], out["avg"]) == (100, 140, 120)
    out = t.update({**snap, "pid": 2, "fps": 60.0})
    assert (out["min"], out["max"]) == (60, 60)
    assert t.update(None)["active"] is False


class _FakeProc:
    def __init__(self, text: str) -> None:
        self.stdout = io.StringIO(text)


def test_presentmon_csv_to_snapshot(monkeypatch):
    rows = ["Application,ProcessID,SwapChainAddress,msBetweenPresents"]
    rows += ["game.exe,42,0x1,10.0"] * 50  # 100 FPS
    rows += ["game.exe,42,0x1,20.0"]  # um engasgo
    rows += ["other.exe,7,0x2,5.0"] * 5
    pm = presentmon.PresentMonFps(presentmon.Path("PresentMon.exe"))
    pm._consume(_FakeProc("\n".join(rows) + "\n"))
    monkeypatch.setattr(presentmon, "_foreground_pid", lambda: 42)

    snap = pm.snapshot()
    assert snap["app"] == "game"
    assert snap["pid"] == 42
    assert round(snap["fps"]) == 98  # média de 50×10 ms + 1×20 ms
    assert snap["low_1"] == 50.0  # o pior frame (20 ms) define o 1% low


def test_presentmon_ignores_unknown_csv():
    pm = presentmon.PresentMonFps(presentmon.Path("PresentMon.exe"))
    pm._consume(_FakeProc("Foo,Bar\n1,2\n"))
    assert pm.running is False
    assert pm.snapshot() is None


def test_pinger_host_change_clears_reading():
    p = Pinger("1.1.1.1")
    p.latest_ms = 12
    p.set_host(" 1.1.1.1 ")
    assert p.latest_ms == 12
    p.set_host("8.8.8.8")
    assert p.latest_ms is None and p.host == "8.8.8.8"
