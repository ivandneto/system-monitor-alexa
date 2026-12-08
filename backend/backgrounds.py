"""Papéis de parede: os que vêm com o app e os enviados pelo usuário."""
from __future__ import annotations

import base64
import binascii
import os
import re
import shutil
import sys
import subprocess
import time
from pathlib import Path
from typing import Any

from backend.config import DATA_DIR, RESOURCE_DIR
from backend.host import CREATE_NO_WINDOW

BUILTIN_DIR = RESOURCE_DIR / "frontend" / "assets" / "backgrounds"
# No .exe os arquivos do app ficam numa pasta temporária: uploads vão ao lado do executável.
FROZEN = bool(getattr(sys, "frozen", False))
USER_DIR = DATA_DIR / "backgrounds" if FROZEN else BUILTIN_DIR
USER_URL_PREFIX = "/user-backgrounds" if FROZEN else "/assets/backgrounds"

LISTED_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm"}
UPLOAD_EXTS = LISTED_EXTS | {".svg"}
MAX_UPLOAD_BYTES = 50 * 1024 * 1024


def _entries(folder: Path, url_prefix: str, skip: set[str]) -> list[dict[str, str]]:
    if not folder.exists():
        return []
    return [
        {
            "name": path.stem.replace("-", " ").replace("_", " ").title(),
            "filename": path.name,
            "url": f"{url_prefix}/{path.name}",
        }
        for path in sorted(folder.iterdir())
        # icon-* são ícones do Stream Deck, não papéis de parede
        if path.is_file() and path.suffix.lower() in LISTED_EXTS and not path.name.startswith("icon-") and path.name not in skip
    ]


def list_backgrounds() -> list[dict[str, str]]:
    builtin = _entries(BUILTIN_DIR, "/assets/backgrounds", set())
    if USER_DIR == BUILTIN_DIR:
        return builtin
    return builtin + _entries(USER_DIR, USER_URL_PREFIX, {b["filename"] for b in builtin})


def _optimize_mp4(path: Path) -> None:
    """Move o índice do MP4 para o início (faststart) e tira o áudio: o Silk da Echo Show toca liso."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return
    tmp = path.with_name(f".opt-{path.name}")
    try:
        r = subprocess.run(
            [ffmpeg, "-y", "-loglevel", "error", "-i", str(path), "-c:v", "copy", "-an", "-movflags", "+faststart", str(tmp)],
            timeout=20,
            creationflags=CREATE_NO_WINDOW,
        )
        if r.returncode == 0 and tmp.exists():
            os.replace(tmp, path)
    except Exception:
        tmp.unlink(missing_ok=True)


def save_upload(payload: dict[str, Any]) -> dict[str, Any]:
    """Grava um arquivo enviado como data URL. Levanta ValueError com a mensagem para o usuário."""
    filename = str(payload.get("filename", "wallpaper.png"))
    data_url = str(payload.get("data", ""))
    if not data_url:
        raise ValueError("Imagem vazia.")
    b64 = data_url.split(",", 1)[1] if "," in data_url else data_url
    try:
        # validate=True: sem isso, caracteres inválidos são descartados em silêncio
        # e um upload corrompido vira um arquivo vazio.
        raw = base64.b64decode(b64, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError("Base64 inválido.") from None
    if not raw:
        raise ValueError("Imagem vazia.")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise ValueError("Arquivo maior que 50 MB.")

    ext = Path(filename).suffix.lower()
    if ext not in UPLOAD_EXTS:
        ext = ".png"
    stem = re.sub(r"[^a-z0-9]+", "-", Path(filename).stem.lower()).strip("-") or "custom"
    out_name = f"{stem}-{int(time.time())}{ext}"
    USER_DIR.mkdir(parents=True, exist_ok=True)
    out_path = USER_DIR / out_name
    out_path.write_bytes(raw)
    if ext == ".mp4":
        _optimize_mp4(out_path)
    return {"filename": out_name, "url": f"{USER_URL_PREFIX}/{out_name}"}
