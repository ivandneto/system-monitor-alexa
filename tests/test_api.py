from __future__ import annotations

import time

import backend.main as main


def test_pages_are_served(local_client):
    assert local_client.get("/").status_code == 200
    assert local_client.get("/control").status_code == 200


def test_info_reports_sources_and_driver(local_client):
    info = local_client.get("/api/info").json()
    for key in ("version", "monitor_url", "is_admin", "pawnio_installed", "fans", "disks", "sources"):
        assert key in info


def test_metrics_schema(local_client):
    m = local_client.get("/api/metrics").json()
    for key in ("cpu", "gpu", "ram", "net", "disk", "disks", "fps", "power_fans", "sources", "uptime"):
        assert key in m
    assert "power_w" in m["cpu"]
    for key in ("hotspot_temp", "mem_temp", "fan_rpm"):
        assert key in m["gpu"]
    assert "ping_ms" in m["net"]
    assert all("temp" in d for d in m["disks"])
    assert set(m["sources"]) == {"embedded_sensors", "embedded_loaded", "presentmon", "gpu"}


def test_sensor_catalog_is_a_list(local_client):
    assert local_client.get("/api/sensors").json() == []


def test_lan_cannot_change_settings(lan_client):
    for path in ("/api/config", "/api/themes", "/api/backgrounds/upload"):
        assert lan_client.post(path, json={}).status_code == 403
    assert lan_client.delete("/api/themes/x").status_code == 403


def test_lan_can_reach_media_routes(lan_client):
    # Passa pelo filtro de rede e só então é recusada por ser uma ação desconhecida.
    assert lan_client.post("/api/media/format_c").status_code == 400


def test_deck_runs_only_configured_buttons(lan_client, monkeypatch):
    calls = []
    monkeypatch.setattr(main, "execute_deck_action", lambda a, v: calls.append((a, v)) or {"ok": True})
    main.current_config["deck_buttons"] = [{"action": "launch", "value": "steam"}]

    denied = lan_client.post("/api/deck/run", json={"action": "launch", "value": "cmd.exe"})
    assert denied.status_code == 403
    allowed = lan_client.post("/api/deck/run", json={"action": "launch", "value": "steam"})
    assert allowed.status_code == 200
    assert calls == [("launch", "steam")]


def test_config_save_sanitizes(local_client):
    saved = local_client.post(
        "/api/config",
        json={
            "lhm_url": "http://old",
            "ping_host": "  8.8.8.8  ",
            "fan_labels": {"lhm:/fan/0": "  Frontal ", "lhm:/fan/1": "   "},
            "refresh_ms": 10,
        },
    ).json()
    assert "lhm_url" not in saved
    assert saved["ping_host"] == "8.8.8.8"
    assert saved["fan_labels"] == {"lhm:/fan/0": "Frontal"}
    assert saved["refresh_ms"] == 250
    assert main.pinger.host == "8.8.8.8"
    assert local_client.get("/api/config").json()["ping_host"] == "8.8.8.8"


def test_themes_crud(local_client):
    assert local_client.post("/api/themes", json={"name": ""}).status_code == 400
    theme = local_client.post("/api/themes", json={"name": "Meu Tema", "accent_color": "#ff0000"}).json()
    ids = [t["id"] for t in local_client.get("/api/themes").json()]
    assert theme["id"] in ids
    local_client.delete(f"/api/themes/{theme['id']}")
    assert theme["id"] not in [t["id"] for t in local_client.get("/api/themes").json()]


def test_websocket_sends_config_and_survives_bad_messages(local_client):
    with local_client.websocket_connect("/ws/metrics") as ws:
        assert ws.receive_json()["type"] == "config"
        ws.send_text("not json")
        ws.send_text("[1, 2, 3]")
        ws.send_json({
            "type": "viewport", "width": 1280, "height": 800, "dpr": 1,
            "screen_w": 1280, "screen_h": 800, "ua": "Mozilla/5.0 Silk/AFTxx",
        })
        deadline = time.monotonic() + 2
        while main.last_client_viewport is None and time.monotonic() < deadline:
            time.sleep(0.02)
    assert main.last_client_viewport["model"] == "Echo Show 8 / 10"
