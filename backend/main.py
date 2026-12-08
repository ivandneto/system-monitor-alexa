"""Servidor HTTP/WebSocket: entrega o HUD, o Painel de Controle e as métricas ao vivo."""
from __future__ import annotations

import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Request, WebSocket
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from backend import backgrounds, media, themes
from backend.audio_deck import execute_deck_action, get_audio_state, set_master_volume
from backend.config import APP_VERSION, GITHUB_REPO_URL, RESOURCE_DIR, VENDOR_DIR, load_config, save_config
from backend.host import IS_WINDOWS, get_local_ip, is_admin, pawnio_installed
from backend.sensors.collector import HardwareCollector
from backend.sensors.embedded import LhmReader
from backend.sensors.ping import Pinger
from backend.sensors.presentmon import PresentMonFps

FRONTEND_DIR = RESOURCE_DIR / "frontend"
PORT = int(os.environ.get("MONITOR_PORT", "8080"))
MEDIA_EVERY_N_TICKS = 2  # SMTC é mais lento; a mídia não precisa de 1 Hz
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
        for ws in list(self.active):
            try:
                await ws.send_text(text)
            except Exception:
                self.active.discard(ws)


manager = ConnectionManager()
current_config: dict[str, Any] = load_config()
embedded_sensors = LhmReader(VENDOR_DIR / "lhm") if IS_WINDOWS else None
presentmon = PresentMonFps(VENDOR_DIR / "PresentMon.exe") if IS_WINDOWS else None
pinger = Pinger(str(current_config.get("ping_host", "")))
collector = HardwareCollector(embedded=embedded_sensors, presentmon=presentmon, pinger=pinger)
now_playing = media.NowPlaying()
latest_metrics: dict[str, Any] = {}
last_client_viewport: dict[str, Any] | None = None


def _custom_sensor_ids() -> list[str]:
    """IDs dos sensores avulsos usados em algum bloco, em qualquer página do Estúdio."""
    block_lists = [current_config.get("studio_blocks") or []]
    block_lists += [pg.get("blocks") or [] for pg in current_config.get("studio_pages") or [] if isinstance(pg, dict)]
    ids: list[str] = []
    for blocks in block_lists:
        for blk in blocks:
            if isinstance(blk, dict) and blk.get("type") == "hwinfo" and blk.get("sensor_id"):
                sid = str(blk["sensor_id"])
                if sid not in ids:
                    ids.append(sid)
    return ids


async def metrics_loop() -> None:
    global latest_metrics
    tick = 0
    last_error = ""
    media_state: dict[str, Any] = {}
    while True:
        try:
            data = await asyncio.to_thread(
                collector.collect, _custom_sensor_ids(), bool(current_config.get("demo_fps", False))
            )
            if tick % MEDIA_EVERY_N_TICKS == 0:
                media_state = await now_playing.read()
            tick += 1
            data["media"] = {**media_state, **await asyncio.to_thread(get_audio_state)}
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
    pinger.start()
    task = asyncio.create_task(metrics_loop())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass
        pinger.stop()
        if presentmon:
            await asyncio.to_thread(presentmon.stop)
        if embedded_sensors:
            await asyncio.to_thread(embedded_sensors.close)


app = FastAPI(title="System Monitor Alexa", lifespan=lifespan)

LOOPBACK_HOSTS = {"127.0.0.1", "::1", "localhost"}
# Rotas que a Echo Show (outro aparelho da LAN) precisa chamar. Todo o resto que
# altera estado só é aceito do próprio PC, onde roda o Painel de Controle.
LAN_WRITE_PREFIXES = ("/api/media/", "/api/deck/run")
NO_CACHE_PREFIXES = ("/css/", "/js/", "/api/")


@app.middleware("http")
async def restrict_writes_to_localhost(request: Request, call_next):
    is_local = bool(request.client) and request.client.host in LOOPBACK_HOSTS
    if request.method not in ("GET", "HEAD", "OPTIONS") and not is_local:
        if not request.url.path.startswith(LAN_WRITE_PREFIXES):
            return JSONResponse(
                {"error": "Alterações só podem ser feitas pelo Painel de Controle no próprio PC."},
                status_code=403,
            )
    return await call_next(request)


@app.middleware("http")
async def disable_code_cache(request: Request, call_next):
    # O Silk da Echo Show guarda JS/CSS com força; sem isto uma atualização não aparece.
    response = await call_next(request)
    path = request.url.path
    if path in ("/", "/control") or path.startswith(NO_CACHE_PREFIXES):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return response


app.mount("/css", StaticFiles(directory=FRONTEND_DIR / "css"), name="css")
app.mount("/js", StaticFiles(directory=FRONTEND_DIR / "js"), name="js")
backgrounds.USER_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/user-backgrounds", StaticFiles(directory=backgrounds.USER_DIR), name="user-backgrounds")
app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")


# --- Páginas ---------------------------------------------------------------

@app.get("/")
async def index_page() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/control")
async def control_page() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "control.html")


# --- Estado e métricas -----------------------------------------------------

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
            "is_admin": is_admin(),
            "pawnio_installed": pawnio_installed(),
            "fans": latest_metrics.get("power_fans", {}).get("fans", []),
            "disks": latest_metrics.get("disks", []),
            "client_viewport": last_client_viewport,
        }
    )


@app.get("/api/metrics")
async def api_metrics() -> JSONResponse:
    if latest_metrics:
        return JSONResponse(latest_metrics)
    return JSONResponse(await asyncio.to_thread(collector.collect, _custom_sensor_ids()))


@app.get("/api/sensors")
async def api_sensors() -> JSONResponse:
    return JSONResponse(collector.sensor_catalog())


# --- Mídia e Stream Deck (liberados para a Echo Show) ----------------------

@app.get("/api/media/thumbnail")
async def api_media_thumbnail() -> Response:
    if not now_playing.thumb:
        return Response(status_code=404)
    return Response(content=now_playing.thumb, media_type=now_playing.thumb_media_type)


@app.post("/api/media/volume/{level}")
async def api_media_set_volume(level: int) -> JSONResponse:
    state = await asyncio.to_thread(set_master_volume, level)
    return JSONResponse({"ok": True, **state})


@app.post("/api/media/{action}")
async def api_media_control(action: str) -> JSONResponse:
    if action not in media.TRANSPORT_ACTIONS + media.VOLUME_ACTIONS:
        return JSONResponse({"error": "Ação inválida"}, status_code=400)
    if not IS_WINDOWS:
        return JSONResponse({"ok": False, "error": "Disponível apenas no Windows"}, status_code=501)
    return JSONResponse(await media.control(action))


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
    return JSONResponse(await asyncio.to_thread(execute_deck_action, action, value))


# --- Configuração, temas e fundos (só pelo PC) -----------------------------

@app.get("/api/config")
async def api_get_config() -> JSONResponse:
    return JSONResponse(current_config)


@app.post("/api/config")
async def api_update_config(payload: dict[str, Any]) -> JSONResponse:
    global current_config
    current_config = save_config(payload)
    pinger.set_host(str(current_config.get("ping_host", "")))
    await manager.broadcast({"type": "config", "data": current_config})
    return JSONResponse(current_config)


@app.get("/api/themes")
async def api_list_themes() -> JSONResponse:
    return JSONResponse(themes.get_all_themes())


@app.post("/api/themes")
async def api_save_theme(payload: dict[str, Any]) -> JSONResponse:
    try:
        return JSONResponse(themes.upsert_custom_theme(payload))
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)


@app.delete("/api/themes/{theme_id}")
async def api_delete_theme(theme_id: str) -> JSONResponse:
    themes.delete_custom_theme(theme_id)
    return JSONResponse({"deleted": theme_id})


@app.get("/api/backgrounds")
async def api_list_backgrounds() -> JSONResponse:
    return JSONResponse(backgrounds.list_backgrounds())


@app.post("/api/backgrounds/upload")
async def api_upload_background(payload: dict[str, Any]) -> JSONResponse:
    try:
        return JSONResponse(await asyncio.to_thread(backgrounds.save_upload, payload))
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)


# --- WebSocket -------------------------------------------------------------

def _detect_echo_model(phys_w: int, phys_h: int, ua: str) -> str:
    w, h = max(phys_w, phys_h), min(phys_w, phys_h)
    ua_l = (ua or "").lower()
    if "silk" in ua_l or "aft" in ua_l or "echo" in ua_l:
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


def _handle_client_message(msg: dict[str, Any]) -> None:
    """A tela conectada informa o próprio tamanho; o painel usa isso no preview 1:1."""
    global last_client_viewport
    if msg.get("type") != "viewport" or msg.get("is_preview"):
        return
    w, h = int(msg.get("width", 0)), int(msg.get("height", 0))
    if w < 300 or h < 200:
        return
    dpr = float(msg.get("dpr", 1.0))
    phys_w = int(round(int(msg.get("screen_w", w)) * dpr))
    phys_h = int(round(int(msg.get("screen_h", h)) * dpr))
    last_client_viewport = {
        "width": w,
        "height": h,
        "dpr": dpr,
        "model": _detect_echo_model(phys_w, phys_h, str(msg.get("ua", ""))),
    }


@app.websocket("/ws/metrics")
async def ws_metrics(ws: WebSocket) -> None:
    await manager.connect(ws)
    try:
        await ws.send_text(json.dumps({"type": "config", "data": current_config}, ensure_ascii=False))
        if latest_metrics:
            await ws.send_text(json.dumps({"type": "metrics", "data": latest_metrics}, ensure_ascii=False))
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
            except ValueError:
                continue
            if isinstance(msg, dict):
                try:
                    _handle_client_message(msg)
                except (ValueError, TypeError):
                    pass
    except Exception:
        pass  # desconexão (normal ou abrupta) da tela
    finally:
        manager.disconnect(ws)
