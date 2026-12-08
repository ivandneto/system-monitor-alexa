"""Mídia tocando no Windows (SMTC): título, artista, progresso, capa e controle.

Usa a sessão de mídia do sistema, então funciona com Spotify, YouTube Music,
navegador etc. A aba do próprio HUD (Keep Awake toca um vídeo mudo para a tela
não apagar) é ignorada pelo título.
"""
from __future__ import annotations

import ctypes
import logging
from typing import Any

from backend.host import IS_WINDOWS

log = logging.getLogger("system_monitor.media")

OWN_SESSION_TITLE = "System Monitor HUD"
PLAYBACK_PLAYING = 4
MAX_THUMB_BYTES = 5 * 1024 * 1024
TRANSPORT_ACTIONS = ("play_pause", "next", "prev")
VOLUME_ACTIONS = ("vol_up", "vol_down", "mute")
_VK = {
    "vol_up": 0xAF,
    "vol_down": 0xAE,
    "mute": 0xAD,
    "play_pause": 0xB3,
    "next": 0xB0,
    "prev": 0xB1,
}


def _empty_state() -> dict[str, Any]:
    return {
        "active": False,
        "title": "",
        "artist": "",
        "playing": False,
        "has_thumb": False,
        "thumb_key": "",
        "position_sec": 0,
        "duration_sec": 0,
    }


async def _sessions() -> list[tuple[Any, Any]]:
    """Sessões de mídia com título, tocando primeiro: [(sessão, propriedades)]."""
    from winrt.windows.media.control import (  # type: ignore
        GlobalSystemMediaTransportControlsSessionManager as MediaManager,
    )

    mgr = await MediaManager.request_async()
    playing, paused = [], []
    for sess in list(mgr.get_sessions()):
        try:
            info = await sess.try_get_media_properties_async()
            title = (info.title or "").strip()
            if not title or title == OWN_SESSION_TITLE:
                continue
            is_playing = int(sess.get_playback_info().playback_status) == PLAYBACK_PLAYING
            (playing if is_playing else paused).append((sess, info))
        except Exception:
            continue
    return playing + paused


class NowPlaying:
    """Lê a mídia atual e guarda a capa do álbum da faixa em cache."""

    def __init__(self) -> None:
        self.thumb: bytes | None = None
        self._thumb_key = ""

    @property
    def thumb_media_type(self) -> str:
        return "image/png" if self.thumb and self.thumb[:4] == b"\x89PNG" else "image/jpeg"

    async def read(self) -> dict[str, Any]:
        state = _empty_state()
        if not IS_WINDOWS:
            return state
        try:
            sessions = await _sessions()
        except Exception:
            return state
        if not sessions:
            return state

        sess, info = sessions[0]
        state.update(
            active=True,
            title=(info.title or "").strip(),
            artist=(info.artist or "").strip(),
            playing=int(sess.get_playback_info().playback_status) == PLAYBACK_PLAYING,
        )
        try:
            tl = sess.get_timeline_properties()
            if tl is not None:
                state["position_sec"] = max(0, int(tl.position.total_seconds()))
                state["duration_sec"] = max(0, int(tl.end_time.total_seconds()))
        except Exception:
            pass

        await self._update_thumb(info.thumbnail, f"{state['title']}|{state['artist']}")
        if self.thumb:
            state["has_thumb"] = True
            state["thumb_key"] = str(abs(hash(self._thumb_key)))
        return state

    async def _update_thumb(self, thumb_ref: Any, track_key: str) -> None:
        if thumb_ref is None:
            self.thumb, self._thumb_key = None, ""
            return
        if track_key == self._thumb_key and self.thumb is not None:
            return
        try:
            from winrt.windows.storage.streams import Buffer, InputStreamOptions  # type: ignore

            stream = await thumb_ref.open_read_async()
            size = int(stream.size)
            if 0 < size <= MAX_THUMB_BYTES:
                buf = Buffer(size)
                await stream.read_async(buf, size, InputStreamOptions.READ_AHEAD)
                self.thumb, self._thumb_key = bytes(buf), track_key
        except Exception:
            self.thumb, self._thumb_key = None, ""


async def control(action: str) -> dict[str, Any]:
    """Executa ⏯ ⏭ ⏮ direto no player (SMTC); volume e falhas caem nas teclas de mídia."""
    if action in TRANSPORT_ACTIONS:
        try:
            sessions = await _sessions()
            if sessions:
                target = sessions[0][0]
                if action == "play_pause":
                    await target.try_toggle_play_pause_async()
                elif action == "next":
                    await target.try_skip_next_async()
                else:
                    await target.try_skip_previous_async()
                return {"ok": True, "action": action, "via": "smtc"}
        except Exception:
            log.debug("SMTC indisponível para %s; usando tecla de mídia", action, exc_info=True)

    user32 = ctypes.windll.user32
    repeats = 2 if action in ("vol_up", "vol_down") else 1
    for _ in range(repeats):
        user32.keybd_event(_VK[action], 0, 0, 0)
        user32.keybd_event(_VK[action], 0, 2, 0)  # KEYEVENTF_KEYUP
    return {"ok": True, "action": action, "via": "vk"}
