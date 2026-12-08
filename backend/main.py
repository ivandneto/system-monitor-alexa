from __future__ import annotations

import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.audio_deck import execute_deck_action, get_audio_state, set_master_volume
from backend.config import (
    APP_VERSION,
    DATA_DIR,
    GITHUB_REPO_URL,
    RESOURCE_DIR,
    get_all_themes,
    load_config,
    load_custom_themes,
    save_config,
    save_custom_themes,
)
from backend.lhm_sensors import LhmReader
from backend.presentmon import PresentMonFps
from backend.sensors import HardwareCollector, get_local_ip

BASE_DIR = RESOURCE_DIR
FRONTEND_DIR = RESOURCE_DIR / "frontend"
BG_DIR = (DATA_DIR / "backgrounds") if getattr(os.sys, "frozen", False) else (FRONTEND_DIR / "assets" / "backgrounds")
BG_DIR.mkdir(parents=True, exist_ok=True)
BUILTIN_BG_DIR = FRONTEND_DIR / "assets" / "backgrounds"
VENDOR_DIR = RESOURCE_DIR / "vendor"
PORT = int(os.environ.get("MONITOR_PORT", "8080"))
log = logging.getLogger("system_monitor")


class _DropDeadSocketWrites(logging.Filter):
    """O asyncio avisa a cada envio para uma Echo Show que acabou de desconectar.
    A conexão sai da lista logo em seguida; o aviso só polui o log."""

    def filter(self, record: logging.LogRecord) -> bool:
        return record.getMessage() != "socket.send() raised exception."


logging.getLogger("asyncio").addFilter(_DropDeadSocketWrites())


class ConnectionManager:
    def __init__(self) -> None:
        self.active: set[WebSocket] = set()

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self.active.add(ws)

    def disconnect(self, ws: WebSocket) -> None:
        self.active.discard(ws)

    async def broadcast(self, payload: dict[str, Any]) -> None:
        if not self.active:
            return
        text = json.dumps(payload, ensure_ascii=False)
        dead: list[WebSocket] = []
        for ws in list(self.active):
            try:
                await ws.send_text(text)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.active.discard(ws)


manager = ConnectionManager()
current_config: dict[str, Any] = load_config()
embedded_sensors = LhmReader(VENDOR_DIR / "lhm") if os.name == "nt" else None
presentmon = PresentMonFps(VENDOR_DIR / "PresentMon.exe") if os.name == "nt" else None
collector = HardwareCollector(
    lhm_url=current_config.get("lhm_url", ""),
    embedded=embedded_sensors,
    presentmon=presentmon,
)
latest_metrics: dict[str, Any] = {}
last_client_viewport: dict[str, Any] | None = None
last_video_debug: dict[str, Any] | None = None
latest_media_thumb: bytes | None = None
latest_media_thumb_key: str = ""


def _is_admin() -> bool:
    if os.name != "nt":
        return False
    try:
        import ctypes

        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False


def _requested_custom_sensor_ids() -> list[str]:
    ids: list[str] = []
    block_lists = [current_config.get("studio_blocks") or []]
    for pg in current_config.get("studio_pages") or []:
        if isinstance(pg, dict) and isinstance(pg.get("blocks"), list):
            block_lists.append(pg["blocks"])
    for blocks in block_lists:
        for blk in blocks:
            if isinstance(blk, dict) and blk.get("type") == "hwinfo" and blk.get("sensor_id"):
                sid = str(blk["sensor_id"])
                if sid not in ids:
                    ids.append(sid)
    return ids


async def _read_now_playing() -> dict[str, Any]:
    """Reads currently playing media title, artist, timeline & album thumbnail from Windows SMTC."""
    global latest_media_thumb, latest_media_thumb_key
    empty = {
        "active": False,
        "title": "",
        "artist": "",
        "playing": False,
        "has_thumb": False,
        "thumb_key": "",
        "position_sec": 0,
        "duration_sec": 0,
    }
    try:
        from winrt.windows.media.control import (
            GlobalSystemMediaTransportControlsSessionManager as MediaManager,
        )
        from winrt.windows.storage.streams import Buffer, InputStreamOptions
    except Exception:
        return empty

    try:
        mgr = await MediaManager.request_async()
        sessions = list(mgr.get_sessions())
        # Prefer an actively playing session (status == 4), skipping our own Keep-Awake HUD tab
        best: tuple[int, dict[str, Any], Any] | None = None
        for sess in sessions:
            try:
                info = await sess.try_get_media_properties_async()
                title = (info.title or "").strip()
                artist = (info.artist or "").strip()
                if not title or title == "System Monitor HUD":
                    continue
                pb = sess.get_playback_info()
                is_playing = int(pb.playback_status) == 4  # Playing
                prio = 0 if is_playing else 1
                pos_sec = 0
                dur_sec = 0
                try:
                    tl = sess.get_timeline_properties()
                    if tl is not None:
                        pos_sec = max(0, int(tl.position.total_seconds()))
                        dur_sec = max(0, int(tl.end_time.total_seconds()))
                except Exception:
                    pass
                cand = {
                    "active": True,
                    "title": title,
                    "artist": artist,
                    "playing": is_playing,
                    "has_thumb": False,
                    "thumb_key": "",
                    "position_sec": pos_sec,
                    "duration_sec": dur_sec,
                }
                if best is None or prio < best[0]:
                    best = (prio, cand, info.thumbnail)
            except Exception:
                continue

        if not best:
            return empty

        _prio, cand, thumb_ref = best
        track_key = f"{cand['title']}|{cand['artist']}"
        if thumb_ref is not None:
            if track_key != latest_media_thumb_key or latest_media_thumb is None:
                try:
                    stream = await thumb_ref.open_read_async()
                    size = int(stream.size)
                    if 0 < size <= 5 * 1024 * 1024:
                        buf = Buffer(size)
                        await stream.read_async(buf, size, InputStreamOptions.READ_AHEAD)
                        latest_media_thumb = bytes(buf)
                        latest_media_thumb_key = track_key
                except Exception:
                    latest_media_thumb = None
                    latest_media_thumb_key = ""
            if latest_media_thumb:
                cand["has_thumb"] = True
                cand["thumb_key"] = str(abs(hash(latest_media_thumb_key)))
        else:
            latest_media_thumb = None
            latest_media_thumb_key = ""
        return cand
    except Exception:
        return empty


async def metrics_loop() -> None:
    global latest_metrics
    tick = 0
    last_error = ""
    cached_media: dict[str, Any] = {"active": False, "title": "", "artist": "", "playing": False}
    while True:
        try:
            data = await asyncio.to_thread(
                collector.collect,
                _requested_custom_sensor_ids(),
                bool(current_config.get("demo_fps", False)),
            )
            if tick % 2 == 0:
                cached_media = await _read_now_playing()
            audio_state = await asyncio.to_thread(get_audio_state)
            tick += 1
            data["media"] = {**cached_media, **audio_state}
            latest_metrics = data
            await manager.broadcast({"type": "metrics", "data": data})
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            # Registra cada erro diferente uma vez só, para não lotar o log a cada segundo.
            signature = f"{type(exc).__name__}: {exc}"
            if signature != last_error:
                log.exception("Falha ao coletar métricas")
                last_error = signature
        else:
            last_error = ""
        delay_s = max(0.25, min(5.0, float(current_config.get("refresh_ms", 1000)) / 1000.0))
        await asyncio.sleep(delay_s)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    loop = asyncio.get_running_loop()
    default_handler = loop.get_exception_handler()

    def quiet_connection_reset(lp: asyncio.AbstractEventLoop, context: dict[str, Any]) -> None:
        # No Windows, o Proactor loga um traceback inteiro toda vez que a Echo Show
        # fecha a conexão (WinError 10054). É inofensivo e só esconde erros reais.
        if isinstance(context.get("exception"), ConnectionResetError):
            return
        if default_handler:
            default_handler(lp, context)
        else:
            lp.default_exception_handler(context)

    loop.set_exception_handler(quiet_connection_reset)
    if presentmon:
        presentmon.start()
    task = asyncio.create_task(metrics_loop())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass
        if presentmon:
            await asyncio.to_thread(presentmon.stop)
        if embedded_sensors:
            await asyncio.to_thread(embedded_sensors.close)


app = FastAPI(title="System Monitor Alexa", lifespan=lifespan)


LOOPBACK_HOSTS = {"127.0.0.1", "::1", "localhost"}
# Rotas que a Echo Show (outro aparelho da LAN) precisa chamar. Todo o resto que
# altera estado só é aceito do próprio PC, onde roda o Painel de Controle.
LAN_WRITE_PREFIXES = ("/api/media/", "/api/deck/run")


def _is_loopback(request: Request) -> bool:
    return bool(request.client) and request.client.host in LOOPBACK_HOSTS


@app.middleware("http")
async def restrict_writes_to_localhost(request: Request, call_next):
    if request.method not in ("GET", "HEAD", "OPTIONS") and not _is_loopback(request):
        if not request.url.path.startswith(LAN_WRITE_PREFIXES):
            return JSONResponse(
                {"error": "Alterações só podem ser feitas pelo Painel de Controle no próprio PC."},
                status_code=403,
            )
    return await call_next(request)


@app.middleware("http")
async def disable_code_cache(request, call_next):
    response = await call_next(request)
    path = request.url.path
    if path in ("/", "/control") or path.startswith(("/css/", "/js/", "/api/")):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return response


app.mount("/css", StaticFiles(directory=FRONTEND_DIR / "css"), name="css")
app.mount("/js", StaticFiles(directory=FRONTEND_DIR / "js"), name="js")
app.mount("/user-backgrounds", StaticFiles(directory=BG_DIR), name="user-backgrounds")
app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")


@app.get("/")
async def index_page() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/control")
async def control_page() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "control.html")


@app.get("/api/info")
async def api_info() -> JSONResponse:
    ip = get_local_ip()
    return JSONResponse(
        {
            "version": APP_VERSION,
            "github_url": GITHUB_REPO_URL,
            "local_ip": ip,
            "port": PORT,
            "monitor_url": f"http://{ip}:{PORT}/",
            "control_url": f"http://127.0.0.1:{PORT}/control",
            "connected_clients": len(manager.active),
            "sources": latest_metrics.get("sources", {}),
            "is_admin": _is_admin(),
            "disks": latest_metrics.get("disks", []),
            "client_viewport": last_client_viewport,
            "video_debug": last_video_debug,
        }
    )


@app.get("/api/metrics")
async def api_metrics() -> JSONResponse:
    if not latest_metrics:
        data = await asyncio.to_thread(collector.collect, _requested_custom_sensor_ids())
        return JSONResponse(data)
    return JSONResponse(latest_metrics)


@app.get("/api/hwinfo/sensors")
async def api_hwinfo_sensors() -> JSONResponse:
    catalog = await asyncio.to_thread(collector.get_sensor_catalog)
    return JSONResponse(catalog)


@app.get("/api/media/thumbnail")
async def api_media_thumbnail():
    from fastapi.responses import Response

    if not latest_media_thumb:
        return Response(status_code=404)
    # Detect PNG vs JPEG magic bytes
    media_type = "image/png" if latest_media_thumb[:4] == b"\x89PNG" else "image/jpeg"
    return Response(content=latest_media_thumb, media_type=media_type)


@app.post("/api/media/volume/{level}")
async def api_media_set_volume(level: int) -> JSONResponse:
    state = await asyncio.to_thread(set_master_volume, level)
    return JSONResponse({"ok": True, **state})


@app.post("/api/deck/run")
async def api_deck_run(payload: dict[str, Any]) -> JSONResponse:
    action = str(payload.get("action", "")).strip()
    value = str(payload.get("value", "")).strip()
    # Só executa o que estiver cadastrado como botão: sem isso, qualquer aparelho
    # da rede poderia mandar {"action": "launch", "value": "<qualquer programa>"}.
    configured = {
        (str(b.get("action", "")).strip(), str(b.get("value", "")).strip())
        for b in current_config.get("deck_buttons") or []
        if isinstance(b, dict)
    }
    if (action, value) not in configured:
        return JSONResponse({"ok": False, "error": "button_not_configured"}, status_code=403)
    result = await asyncio.to_thread(execute_deck_action, action, value)
    return JSONResponse(result)


@app.post("/api/media/{action}")
async def api_media_control(action: str) -> JSONResponse:
    """Controls Windows volume (keybd_event) and active media player (WinRT SMTC)."""
    import ctypes
    import platform

    if action not in ("vol_up", "vol_down", "mute", "play_pause", "next", "prev"):
        return JSONResponse({"error": "Ação inválida"}, status_code=400)

    if platform.system() != "Windows":
        return JSONResponse({"ok": False, "error": "Disponível apenas no Windows"}, status_code=501)

    # Direct WinRT SMTC control for Play/Pause/Next/Prev (skips our own Keep-Awake HUD tab!)
    if action in ("play_pause", "next", "prev"):
        try:
            from winrt.windows.media.control import (
                GlobalSystemMediaTransportControlsSessionManager as MediaManager,
            )

            mgr = await MediaManager.request_async()
            sessions = list(mgr.get_sessions())
            target = None
            for sess in sessions:
                try:
                    info = await sess.try_get_media_properties_async()
                    title = (info.title or "").strip()
                    if not title or title == "System Monitor HUD":
                        continue
                    pb = sess.get_playback_info()
                    if int(pb.playback_status) == 4:
                        target = sess
                        break
                    if target is None:
                        target = sess
                except Exception:
                    continue

            if target is not None:
                if action == "play_pause":
                    await target.try_toggle_play_pause_async()
                elif action == "next":
                    await target.try_skip_next_async()
                elif action == "prev":
                    await target.try_skip_previous_async()
                return JSONResponse({"ok": True, "action": action, "via": "smtc"})
        except Exception:
            pass

    vk_map = {
        "vol_up": 0xAF,      # VK_VOLUME_UP
        "vol_down": 0xAE,    # VK_VOLUME_DOWN
        "mute": 0xAD,        # VK_VOLUME_MUTE
        "play_pause": 0xB3,  # VK_MEDIA_PLAY_PAUSE
        "next": 0xB0,        # VK_MEDIA_NEXT_TRACK
        "prev": 0xB1,        # VK_MEDIA_PREV_TRACK
    }
    vk = vk_map[action]
    user32 = ctypes.windll.user32
    repeats = 2 if action in ("vol_up", "vol_down") else 1
    for _ in range(repeats):
        user32.keybd_event(vk, 0, 0, 0)
        user32.keybd_event(vk, 0, 2, 0)  # KEYEVENTF_KEYUP
    return JSONResponse({"ok": True, "action": action, "via": "vk"})


@app.get("/api/config")
async def api_get_config() -> JSONResponse:
    return JSONResponse(current_config)


@app.post("/api/config")
async def api_update_config(payload: dict[str, Any]) -> JSONResponse:
    global current_config
    current_config = save_config(payload)
    collector.set_lhm_url(current_config.get("lhm_url", ""))
    await manager.broadcast({"type": "config", "data": current_config})
    return JSONResponse(current_config)


@app.get("/api/themes")
async def api_list_themes() -> JSONResponse:
    return JSONResponse(get_all_themes())


@app.post("/api/themes")
async def api_save_theme(payload: dict[str, Any]) -> JSONResponse:
    import re
    import time

    name = str(payload.get("name", "")).strip()
    if not name:
        return JSONResponse({"error": "Nome do tema é obrigatório."}, status_code=400)

    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "custom"
    theme_id = str(payload.get("id") or f"custom-{slug}-{int(time.time())}")
    new_theme = {
        "id": theme_id,
        "name": name,
        "category": str(payload.get("category") or "Meus Temas").strip() or "Meus Temas",
        "builtin": False,
        "theme": payload.get("theme", "cyberpunk"),
        "brand_title": str(payload.get("brand_title", name.upper())).strip(),
        "accent_color": payload.get("accent_color", "#00f0ff"),
        "secondary_color": payload.get("secondary_color", "#fcee0a"),
        "bg_color": payload.get("bg_color", "#050608"),
        "bg_image": str(payload.get("bg_image", "")),
        "bg_opacity": int(payload.get("bg_opacity", 65)),
    }

    custom = load_custom_themes()
    custom = [t for t in custom if t.get("id") != theme_id]
    custom.append(new_theme)
    save_custom_themes(custom)
    return JSONResponse(new_theme)


@app.delete("/api/themes/{theme_id}")
async def api_delete_theme(theme_id: str) -> JSONResponse:
    custom = load_custom_themes()
    filtered = [t for t in custom if t.get("id") != theme_id]
    save_custom_themes(filtered)
    return JSONResponse({"deleted": theme_id})


@app.get("/api/backgrounds")
async def api_list_backgrounds() -> JSONResponse:
    exts = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm"}
    items = []
    seen: set[str] = set()
    # Built-in backgrounds
    if BUILTIN_BG_DIR.exists():
        for path in sorted(BUILTIN_BG_DIR.iterdir()):
            if path.is_file() and path.suffix.lower() in exts and not path.name.startswith("icon-"):
                seen.add(path.name)
                items.append(
                    {
                        "name": path.stem.replace("-", " ").replace("_", " ").title(),
                        "filename": path.name,
                        "url": f"/assets/backgrounds/{path.name}",
                    }
                )
    # User-uploaded backgrounds (when running as frozen .exe)
    if BG_DIR != BUILTIN_BG_DIR and BG_DIR.exists():
        for path in sorted(BG_DIR.iterdir()):
            if path.is_file() and path.suffix.lower() in exts and not path.name.startswith("icon-") and path.name not in seen:
                items.append(
                    {
                        "name": path.stem.replace("-", " ").replace("_", " ").title(),
                        "filename": path.name,
                        "url": f"/user-backgrounds/{path.name}",
                    }
                )
    return JSONResponse(items)


@app.post("/api/backgrounds/upload")
async def api_upload_background(payload: dict[str, Any]) -> JSONResponse:
    import base64
    import re
    import time

    filename = str(payload.get("filename", "wallpaper.png"))
    data_url = str(payload.get("data", ""))
    if not data_url:
        return JSONResponse({"error": "Imagem vazia."}, status_code=400)

    if "," in data_url:
        _header, b64_data = data_url.split(",", 1)
    else:
        b64_data = data_url

    try:
        raw = base64.b64decode(b64_data)
    except Exception:
        return JSONResponse({"error": "Base64 inválido."}, status_code=400)

    if len(raw) > 50 * 1024 * 1024:
        return JSONResponse({"error": "Arquivo maior que 50 MB."}, status_code=400)

    ext = Path(filename).suffix.lower()
    if ext not in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".mp4", ".webm"}:
        ext = ".png"

    stem = re.sub(r"[^a-z0-9]+", "-", Path(filename).stem.lower()).strip("-") or "custom"
    out_name = f"{stem}-{int(time.time())}{ext}"
    out_path = BG_DIR / out_name
    out_path.write_bytes(raw)
    if ext == ".mp4":
        try:
            import shutil
            import subprocess
            ff = shutil.which("ffmpeg")
            if ff:
                tmp_mp4 = BG_DIR / f".opt-{out_name}"
                r = subprocess.run(
                    [ff, "-y", "-loglevel", "error", "-i", str(out_path), "-c:v", "copy", "-an", "-movflags", "+faststart", str(tmp_mp4)],
                    timeout=20,
                    creationflags=0x08000000 if os.name == "nt" else 0,
                )
                if r.returncode == 0 and tmp_mp4.exists():
                    os.replace(tmp_mp4, out_path)
        except Exception:
            pass
    url_prefix = "/user-backgrounds" if BG_DIR != BUILTIN_BG_DIR else "/assets/backgrounds"
    return JSONResponse({"filename": out_name, "url": f"{url_prefix}/{out_name}"})


def _detect_echo_model(phys_w: int, phys_h: int, ua: str) -> str:
    w, h = max(phys_w, phys_h), min(phys_w, phys_h)
    ua_l = (ua or "").lower()
    is_silk = "silk" in ua_l or "aft" in ua_l or "echo" in ua_l
    if is_silk:
        if 900 <= w <= 1024 and 440 <= h <= 540:
            return "Echo Show 5"
        if 1240 <= w <= 1340 and 760 <= h <= 840:
            return "Echo Show 8 / 10"
        if 1880 <= w <= 1980 and 1150 <= h <= 1250:
            return "Echo Show 11"
        if 1880 <= w <= 1980 and 1040 <= h <= 1120:
            return "Echo Show 15 / 21"
        return "Echo Show"
    if "ipad" in ua_l:
        return "iPad"
    if "android" in ua_l:
        return "Android / Tablet"
    return "Tela Conectada"


@app.websocket("/ws/metrics")
async def ws_metrics(ws: WebSocket) -> None:
    global last_client_viewport, last_video_debug
    await manager.connect(ws)
    try:
        # Send current config & latest metrics immediately on connect
        await ws.send_text(json.dumps({"type": "config", "data": current_config}, ensure_ascii=False))
        if latest_metrics:
            await ws.send_text(json.dumps({"type": "metrics", "data": latest_metrics}, ensure_ascii=False))
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
                if msg.get("type") == "video_debug":
                    last_video_debug = msg
                elif msg.get("type") == "viewport" and not msg.get("is_preview"):
                    w = int(msg.get("width", 0))
                    h = int(msg.get("height", 0))
                    dpr = float(msg.get("dpr", 1.0))
                    sw = int(msg.get("screen_w", w))
                    sh = int(msg.get("screen_h", h))
                    ua = str(msg.get("ua", ""))
                    if w >= 300 and h >= 200:
                        phys_w = int(round(sw * dpr))
                        phys_h = int(round(sh * dpr))
                        model = _detect_echo_model(phys_w, phys_h, ua)
                        last_client_viewport = {
                            "width": w,
                            "height": h,
                            "dpr": dpr,
                            "model": model,
                        }
            except Exception:
                pass
    except WebSocketDisconnect:
        manager.disconnect(ws)
    except Exception:
        manager.disconnect(ws)
