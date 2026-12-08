"""Fixtures: a API roda sem sensores reais e sem tocar no config.json do usuário."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

import backend.config as config
import backend.main as main
import backend.themes as themes
from backend.sensors.collector import HardwareCollector


@pytest.fixture(autouse=True)
def isolated_app(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "CONFIG_PATH", tmp_path / "config.json")
    monkeypatch.setattr(themes, "THEMES_PATH", tmp_path / "custom_themes.json")
    monkeypatch.setattr(main, "current_config", dict(config.DEFAULT_CONFIG))
    monkeypatch.setattr(main, "collector", HardwareCollector())
    monkeypatch.setattr(main, "latest_metrics", {})
    monkeypatch.setattr(main, "last_client_viewport", None)
    yield


@pytest.fixture
def local_client():
    """Requisições do próprio PC (onde fica o Painel de Controle).

    Sem `with`, o TestClient não roda o lifespan: nada de PresentMon nem loop de métricas.
    """
    return TestClient(main.app, client=("127.0.0.1", 50000))


@pytest.fixture
def lan_client():
    """Requisições de outro aparelho da rede (a Echo Show)."""
    return TestClient(main.app, client=("192.168.0.50", 50000))
