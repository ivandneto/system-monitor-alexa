from __future__ import annotations

import os
import sys
import time
import uuid
from typing import Any

if sys.platform == "win32":
    import ctypes
    from ctypes import POINTER, byref, c_float, c_int, c_long, c_ubyte, c_uint, c_void_p, wintypes

    class _GUID(ctypes.Structure):
        _fields_ = [
            ("Data1", wintypes.DWORD),
            ("Data2", wintypes.WORD),
            ("Data3", wintypes.WORD),
            ("Data4", c_ubyte * 8),
        ]

        def __init__(self, guid_str: str):
            u = uuid.UUID(guid_str)
            super().__init__(
                u.time_low,
                u.time_mid,
                u.time_hi_version,
                (c_ubyte * 8)(*u.bytes[8:]),
            )

    _CLSID_MMDeviceEnumerator = _GUID("{BCDE0395-E52F-467C-8E3D-C4579291692E}")
    _IID_IMMDeviceEnumerator = _GUID("{A95664D2-9614-4F35-A746-DE8DB63617E6}")
    _IID_IAudioEndpointVolume = _GUID("{5CDF2C82-841E-4546-9722-0CF74078229A}")

    def _vtable(ptr: c_void_p, idx: int, restype: Any, *argtypes: Any):
        vt = ctypes.cast(ptr, POINTER(POINTER(c_void_p))).contents
        fn = ctypes.WINFUNCTYPE(restype, c_void_p, *argtypes)(vt[idx])
        return lambda *args: fn(ptr, *args)

    def _release(ptr: c_void_p) -> None:
        if ptr and ptr.value:
            try:
                _vtable(ptr, 2, wintypes.ULONG)()
            except Exception:
                pass

    def _with_endpoint_volume(data_flow: int, fn):
        """
        data_flow: 0 = eRender (speakers/headset), 1 = eCapture (microphone)
        """
        ole32 = ctypes.windll.ole32
        ole32.CoInitializeEx(None, 0x0)
        enum_ptr = c_void_p()
        dev_ptr = c_void_p()
        vol_ptr = c_void_p()
        try:
            hr = ole32.CoCreateInstance(
                byref(_CLSID_MMDeviceEnumerator),
                None,
                23,
                byref(_IID_IMMDeviceEnumerator),
                byref(enum_ptr),
            )
            if hr != 0 or not enum_ptr.value:
                return None
            # IMMDeviceEnumerator::GetDefaultAudioEndpoint (index 4), role 0 = eConsole
            hr = _vtable(enum_ptr, 4, c_long, c_uint, c_uint, POINTER(c_void_p))(
                data_flow, 0, byref(dev_ptr)
            )
            if hr != 0 or not dev_ptr.value:
                return None
            # IMMDevice::Activate (index 3)
            hr = _vtable(
                dev_ptr, 3, c_long, POINTER(_GUID), wintypes.DWORD, c_void_p, POINTER(c_void_p)
            )(byref(_IID_IAudioEndpointVolume), 23, None, byref(vol_ptr))
            if hr != 0 or not vol_ptr.value:
                return None
            return fn(vol_ptr)
        except Exception:
            return None
        finally:
            _release(vol_ptr)
            _release(dev_ptr)
            _release(enum_ptr)

    def get_audio_state() -> dict[str, Any]:
        res: dict[str, Any] = {"volume": None, "muted": False, "mic_muted": False}

        def _read_render(vol_ptr: c_void_p):
            level = c_float()
            muted = c_int()
            _vtable(vol_ptr, 9, c_long, POINTER(c_float))(byref(level))
            _vtable(vol_ptr, 15, c_long, POINTER(c_int))(byref(muted))
            return round(max(0.0, min(1.0, level.value)) * 100), bool(muted.value)

        def _read_capture(vol_ptr: c_void_p):
            muted = c_int()
            _vtable(vol_ptr, 15, c_long, POINTER(c_int))(byref(muted))
            return bool(muted.value)

        render = _with_endpoint_volume(0, _read_render)
        if render is not None:
            res["volume"], res["muted"] = render
        cap = _with_endpoint_volume(1, _read_capture)
        if cap is not None:
            res["mic_muted"] = cap
        return res

    def set_master_volume(pct: int) -> dict[str, Any]:
        clamped = max(0, min(100, int(pct)))
        scalar = clamped / 100.0

        def _set(vol_ptr: c_void_p):
            # SetMasterVolumeLevelScalar = index 7, SetMute = index 14
            _vtable(vol_ptr, 7, c_long, c_float, c_void_p)(c_float(scalar), None)
            if clamped > 0:
                _vtable(vol_ptr, 14, c_long, c_int, c_void_p)(0, None)
            return True

        _with_endpoint_volume(0, _set)
        return get_audio_state()

    def toggle_mic_mute() -> dict[str, Any]:
        def _toggle(vol_ptr: c_void_p):
            muted = c_int()
            _vtable(vol_ptr, 15, c_long, POINTER(c_int))(byref(muted))
            new_state = 0 if muted.value else 1
            _vtable(vol_ptr, 14, c_long, c_int, c_void_p)(new_state, None)
            return bool(new_state)

        _with_endpoint_volume(1, _toggle)
        return get_audio_state()

    _VK_MAP: dict[str, int] = {
        "ctrl": 0x11,
        "control": 0x11,
        "shift": 0x10,
        "alt": 0x12,
        "win": 0x5B,
        "esc": 0x1B,
        "escape": 0x1B,
        "tab": 0x09,
        "enter": 0x0D,
        "space": 0x20,
        "printscreen": 0x2C,
        "prtsc": 0x2C,
        "f1": 0x70, "f2": 0x71, "f3": 0x72, "f4": 0x73,
        "f5": 0x74, "f6": 0x75, "f7": 0x76, "f8": 0x77,
        "f9": 0x78, "f10": 0x79, "f11": 0x7A, "f12": 0x7B,
        "f13": 0x7C, "f14": 0x7D, "f15": 0x7E, "f16": 0x7F,
    }

    def send_hotkey(combo: str) -> bool:
        keys = [k.strip().lower() for k in combo.split("+") if k.strip()]
        vks: list[int] = []
        for k in keys:
            if k in _VK_MAP:
                vks.append(_VK_MAP[k])
            elif len(k) == 1 and k.isalnum():
                vks.append(ord(k.upper()))
        if not vks:
            return False
        user32 = ctypes.windll.user32
        for vk in vks:
            user32.keybd_event(vk, 0, 0, 0)
            time.sleep(0.015)
        time.sleep(0.03)
        for vk in reversed(vks):
            user32.keybd_event(vk, 0, 0x0002, 0)
            time.sleep(0.015)
        return True

    def execute_deck_action(action: str, value: str = "") -> dict[str, Any]:
        if action == "mic_mute":
            state = toggle_mic_mute()
            return {"ok": True, "action": action, **state}
        if action == "save_clip":
            return {"ok": send_hotkey(value or "alt+f10"), "action": action}
        if action == "screenshot":
            return {"ok": send_hotkey("win+printscreen"), "action": action}
        if action == "lock_pc":
            ctypes.windll.user32.LockWorkStation()
            return {"ok": True, "action": action}
        if action == "task_mgr":
            return {"ok": send_hotkey("ctrl+shift+esc"), "action": action}
        if action == "show_desktop":
            return {"ok": send_hotkey("win+d"), "action": action}
        if action == "sound_settings":
            os.startfile("ms-settings:sound")
            return {"ok": True, "action": action}
        if action == "hotkey" and value:
            return {"ok": send_hotkey(value), "action": action}
        if action == "launch" and value:
            os.startfile(value)
            return {"ok": True, "action": action}
        return {"ok": False, "error": "unknown_action"}
else:
    def get_audio_state() -> dict[str, Any]:
        return {"volume": None, "muted": False, "mic_muted": False}

    def set_master_volume(pct: int) -> dict[str, Any]:
        return get_audio_state()

    def toggle_mic_mute() -> dict[str, Any]:
        return get_audio_state()

    def execute_deck_action(action: str, value: str = "") -> dict[str, Any]:
        return {"ok": False, "error": "windows_only"}
