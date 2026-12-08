from __future__ import annotations

import base64

import pytest

from backend import backgrounds


@pytest.fixture
def user_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(backgrounds, "USER_DIR", tmp_path)
    monkeypatch.setattr(backgrounds, "USER_URL_PREFIX", "/user-backgrounds")
    return tmp_path


def test_upload_writes_file_with_safe_name(user_dir):
    data = "data:image/png;base64," + base64.b64encode(b"\x89PNG fake").decode()
    out = backgrounds.save_upload({"filename": "../../Meu Fundo!.png", "data": data})
    assert out["filename"].startswith("meu-fundo-") and out["filename"].endswith(".png")
    assert (user_dir / out["filename"]).read_bytes() == b"\x89PNG fake"
    assert out["url"] == f"/user-backgrounds/{out['filename']}"


def test_upload_unknown_extension_becomes_png(user_dir):
    out = backgrounds.save_upload({"filename": "x.exe", "data": base64.b64encode(b"x").decode()})
    assert out["filename"].endswith(".png")


@pytest.mark.parametrize("payload", [{"data": ""}, {"data": "data:image/png;base64,@@@"}])
def test_upload_rejects_bad_data(user_dir, payload):
    with pytest.raises(ValueError):
        backgrounds.save_upload({"filename": "a.png", **payload})
