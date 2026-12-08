from __future__ import annotations

import ctypes
import json
import platform
import re
import socket
import struct
import subprocess
import time
import urllib.request
from datetime import datetime
from typing import TYPE_CHECKING, Any

import psutil

if TYPE_CHECKING:
    from backend.lhm_sensors import LhmReader
    from backend.presentmon import PresentMonFps

CREATE_NO_WINDOW = 0x08000000 if platform.system() == "Windows" else 0
FILE_MAP_READ = 0x0004
HWINFO_HEADER_FMT = "<4sIIqIIIIII"
HWINFO_HEADER_SIZE = struct.calcsize(HWINFO_HEADER_FMT)
HWINFO_READING_FMT = "<III128s128s16sdddd"
HWINFO_READING_SIZE = struct.calcsize(HWINFO_READING_FMT)


def _parse_float(value: Any) -> float | None:
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    match = re.search(r"-?\d+(?:[.,]\d+)?", str(value))
    if not match:
        return None
    try:
        return float(match.group(0).replace(",", "."))
    except ValueError:
        return None


def get_local_ip() -> str:
    """Best-effort detection of the PC's LAN IPv4 address."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except Exception:
        pass
    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127."):
                return ip
    except Exception:
        pass
    return "127.0.0.1"


class HardwareCollector:
    """Collects CPU, GPU, RAM, Network and Clock metrics with minimal overhead."""

    def __init__(
        self,
        lhm_url: str = "http://127.0.0.1:8085/data.json",
        embedded: LhmReader | None = None,
        presentmon: PresentMonFps | None = None,
    ) -> None:
        self.lhm_url = lhm_url
        self._embedded = embedded
        self._presentmon = presentmon
        self._fps_source_key: object = None
        self._last_net = psutil.net_io_counters()
        self._last_net_time = time.monotonic()
        self._last_disk = psutil.disk_io_counters()
        self._last_disk_time = time.monotonic()
        self._boot_time = psutil.boot_time()
        self._lhm_last_fail: float = 0.0
        self._lhm_connected: bool = False
        self._hwinfo_connected: bool = False
        self._hwinfo_catalog: list[dict[str, Any]] = []
        self._hwinfo_values: dict[str, dict[str, Any]] = {}
        self._rtss_connected: bool = False
        self._rtss_last_pid: int | None = None
        self._fps_samples: list[float] = []
        self._nvidia_available: bool | None = None
        self._last_proc_time: float = 0.0
        self._cached_top_procs: dict[str, list[dict[str, Any]]] = {"by_cpu": [], "by_ram": []}
        self._cpu_count_logical: int = psutil.cpu_count(logical=True) or 1
        # Prime psutil cpu_percent
        psutil.cpu_percent(interval=None)

    def _read_rtss(self) -> dict[str, Any]:
        """Reads live FPS & frametime from RivaTuner Statistics Server (RTSSSharedMemoryV2)."""
        empty = {
            "active": False,
            "current": 0,
            "frametime_ms": 0.0,
            "min": 0,
            "avg": 0,
            "max": 0,
            "low_1": 0,
            "low_01": 0,
            "app": "",
        }
        if platform.system() != "Windows":
            self._rtss_connected = False
            return empty

        kernel32 = ctypes.windll.kernel32
        kernel32.OpenFileMappingW.argtypes = [ctypes.c_uint32, ctypes.c_int, ctypes.c_wchar_p]
        kernel32.OpenFileMappingW.restype = ctypes.c_void_p
        kernel32.MapViewOfFile.argtypes = [
            ctypes.c_void_p,
            ctypes.c_uint32,
            ctypes.c_uint32,
            ctypes.c_uint32,
            ctypes.c_size_t,
        ]
        kernel32.MapViewOfFile.restype = ctypes.c_void_p
        kernel32.UnmapViewOfFile.argtypes = [ctypes.c_void_p]
        kernel32.CloseHandle.argtypes = [ctypes.c_void_p]
        kernel32.GetTickCount.restype = ctypes.c_uint32

        handle = kernel32.OpenFileMappingW(FILE_MAP_READ, 0, "RTSSSharedMemoryV2")
        if not handle:
            self._rtss_connected = False
            self._rtss_last_pid = None
            return empty

        view = None
        try:
            view = kernel32.MapViewOfFile(handle, FILE_MAP_READ, 0, 0, 0)
            if not view:
                self._rtss_connected = False
                return empty

            header = struct.unpack("<4sIIIIIIII", ctypes.string_at(view, 36))
            sig, _ver, app_entry_size, app_arr_offset, app_arr_size = header[:5]
            if sig not in (b"SSTR", b"RTSS") or app_entry_size < 284 or app_arr_size <= 0 or app_arr_size > 256:
                self._rtss_connected = False
                return empty

            self._rtss_connected = True
            now_tick = int(kernel32.GetTickCount())
            total_size = app_arr_offset + app_entry_size * app_arr_size
            buf = ctypes.string_at(view, total_size)

            best_entry: tuple[int, str, float, float] | None = None
            best_tick_diff = 999999

            for i in range(app_arr_size):
                off = app_arr_offset + i * app_entry_size
                pid = struct.unpack_from("<I", buf, off)[0]
                if pid == 0:
                    continue
                raw_name = buf[off + 4 : off + 264].split(b"\x00", 1)[0].decode("latin-1", errors="ignore")
                dw_time0, dw_time1, dw_frames, dw_frametime = struct.unpack_from("<IIII", buf, off + 268)
                dt_ms = (dw_time1 - dw_time0) & 0xFFFFFFFF
                age_ms = (now_tick - dw_time1) & 0xFFFFFFFF
                if dt_ms == 0 or dw_frames == 0 or age_ms > 3500:
                    continue

                fps = (dw_frames * 1000.0) / dt_ms
                ft_ms = (dw_frametime / 1000.0) if dw_frametime > 0 else (1000.0 / fps if fps > 0 else 0.0)
                if 1.0 <= fps <= 2000.0 and age_ms < best_tick_diff:
                    best_tick_diff = age_ms
                    app_name = raw_name.rsplit("\\", 1)[-1]
                    if app_name.lower().endswith(".exe"):
                        app_name = app_name[:-4]
                    best_entry = (pid, app_name, fps, ft_ms)

            if not best_entry:
                if self._rtss_last_pid is not None:
                    self._fps_samples.clear()
                    self._rtss_last_pid = None
                return empty

            pid, app_name, fps, ft_ms = best_entry
            if pid != self._rtss_last_pid or self._fps_source_key != "rtss":
                self._rtss_last_pid = pid
                self._fps_source_key = "rtss"
                self._fps_samples.clear()

            self._fps_samples.append(fps)
            if len(self._fps_samples) > 300:
                self._fps_samples.pop(0)

            sorted_s = sorted(self._fps_samples)
            n = len(sorted_s)
            low1_idx = max(0, int(n * 0.01) - 1) if n >= 5 else 0
            low01_idx = max(0, int(n * 0.001) - 1) if n >= 10 else 0

            return {
                "active": True,
                "current": int(round(fps)),
                "frametime_ms": round(ft_ms, 1),
                "min": int(round(sorted_s[0])),
                "avg": int(round(sum(sorted_s) / n)),
                "max": int(round(sorted_s[-1])),
                "low_1": int(round(sorted_s[low1_idx])),
                "low_01": int(round(sorted_s[low01_idx])),
                "app": app_name,
            }
        except Exception:
            self._rtss_connected = False
            return empty
        finally:
            if view:
                kernel32.UnmapViewOfFile(view)
            kernel32.CloseHandle(handle)

    def _read_hwinfo(self) -> dict[str, float | None]:
        """Reads CPU/GPU temps from HWiNFO Shared Memory (Global\\HWiNFO_SENS_SM2) on Windows."""
        result: dict[str, float | None] = {
            "cpu_temp": None,
            "gpu_temp": None,
            "gpu_usage": None,
            "fps": None,
            "frametime_ms": None,
            "low_1": None,
            "low_01": None,
        }
        if platform.system() != "Windows":
            self._hwinfo_connected = False
            return result

        kernel32 = ctypes.windll.kernel32
        kernel32.OpenFileMappingW.argtypes = [ctypes.c_uint32, ctypes.c_int, ctypes.c_wchar_p]
        kernel32.OpenFileMappingW.restype = ctypes.c_void_p
        kernel32.MapViewOfFile.argtypes = [
            ctypes.c_void_p,
            ctypes.c_uint32,
            ctypes.c_uint32,
            ctypes.c_uint32,
            ctypes.c_size_t,
        ]
        kernel32.MapViewOfFile.restype = ctypes.c_void_p
        kernel32.UnmapViewOfFile.argtypes = [ctypes.c_void_p]
        kernel32.CloseHandle.argtypes = [ctypes.c_void_p]

        handle = kernel32.OpenFileMappingW(FILE_MAP_READ, 0, "Global\\HWiNFO_SENS_SM2")
        if not handle:
            self._hwinfo_connected = False
            return result

        view = None
        try:
            view = kernel32.MapViewOfFile(handle, FILE_MAP_READ, 0, 0, 0)
            if not view:
                self._hwinfo_connected = False
                return result

            header_bytes = ctypes.string_at(view, HWINFO_HEADER_SIZE)
            (
                sig,
                _ver,
                _rev,
                _poll_time,
                off_sensor,
                sz_sensor,
                num_sensor,
                off_reading,
                sz_reading,
                num_reading,
            ) = struct.unpack(HWINFO_HEADER_FMT, header_bytes)

            if sig != b"HWiS" or sz_reading < HWINFO_READING_SIZE or num_reading <= 0 or num_reading > 10000:
                self._hwinfo_connected = False
                return result

            self._hwinfo_connected = True
            total_bytes = off_reading + sz_reading * num_reading
            buf = ctypes.string_at(view, total_bytes)

            sensor_names: list[str] = []
            for s_idx in range(min(num_sensor, 512)):
                s_off = off_sensor + s_idx * sz_sensor
                if s_off + 136 <= len(buf):
                    s_name = buf[s_off + 8 : s_off + 136].split(b"\x00", 1)[0].decode("latin-1", errors="ignore").strip()
                    sensor_names.append(s_name)

            cpu_temps: list[tuple[int, float]] = []
            gpu_temps: list[tuple[int, float]] = []
            gpu_loads: list[float] = []
            fps_candidates: list[tuple[int, float]] = []
            ft_candidates: list[tuple[int, float]] = []
            low1_candidates: list[tuple[int, float]] = []
            low01_candidates: list[tuple[int, float]] = []
            catalog: list[dict[str, Any]] = []
            values_map: dict[str, dict[str, Any]] = {}

            for i in range(num_reading):
                offset = off_reading + i * sz_reading
                rec = struct.unpack_from(HWINFO_READING_FMT, buf, offset)
                reading_type = rec[0]  # 1 = TEMP, 7 = USAGE
                sensor_idx = rec[1]
                reading_id = rec[2]
                orig_raw = rec[3].split(b"\x00", 1)[0].decode("latin-1", errors="ignore").strip()
                user_raw = rec[4].split(b"\x00", 1)[0].decode("latin-1", errors="ignore").strip()
                unit_raw = rec[5].split(b"\x00", 1)[0].decode("latin-1", errors="ignore").strip()
                label_orig = orig_raw.lower()
                label_user = user_raw.lower()
                unit = unit_raw.lower()
                label = f"{label_orig} {label_user}"
                val = float(rec[6])

                sensor_group = sensor_names[sensor_idx] if sensor_idx < len(sensor_names) else f"Sensor {sensor_idx}"
                key = f"{sensor_idx}:{reading_id}"
                display_label = user_raw or orig_raw
                entry = {
                    "id": key,
                    "group": sensor_group,
                    "label": display_label,
                    "unit": unit_raw,
                    "value": round(val, 2),
                }
                catalog.append(entry)
                values_map[key] = entry

                if reading_type == 1 and 5.0 <= val <= 125.0:
                    if "cpu" in label or "tctl" in label or "tdie" in label or "ccd1" in label:
                        if "gpu" not in label:
                            prio = 3
                            if "tctl/tdie" in label or "package" in label:
                                prio = 0
                            elif "tctl" in label or "tdie" in label:
                                prio = 1
                            elif "core" in label or "ccd" in label:
                                prio = 2
                            cpu_temps.append((prio, val))
                    elif "gpu temperature" in label or "gpu core" in label or "gpu thermal" in label:
                        prio = 0 if "gpu temperature" in label else 1
                        gpu_temps.append((prio, val))
                elif reading_type == 7 and 0.0 <= val <= 100.0:
                    if "gpu core load" in label or "gpu d3d usage" in label:
                        gpu_loads.append(val)

                # PresentMon / RTSS FPS, Frametime, 1% Low & 0.1% Low mirrored in HWiNFO
                if unit == "fps" or "framerate" in label:
                    if 1.0 <= val <= 2000.0:
                        if "0.1% low" in label:
                            prio = 0 if "presented" in label else 1
                            low01_candidates.append((prio, val))
                        elif "1% low" in label:
                            prio = 0 if "presented" in label else 1
                            low1_candidates.append((prio, val))
                        elif "framerate presented (avg)" in label_orig:
                            fps_candidates.append((0, val))
                        elif "framerate displayed (avg)" in label_orig:
                            fps_candidates.append((1, val))
                        elif not any(k in label for k in ("low", "99%", "1%", "0.1%", "min", "max", "limit", "refresh", "target", "cap")):
                            prio = 2 if "presented" in label else 3
                            fps_candidates.append((prio, val))
                elif unit == "ms" and ("frame time" in label or "frametime" in label):
                    if 0.1 <= val <= 500.0:
                        if "frame time presented (avg)" in label_orig:
                            ft_candidates.append((0, val))
                        elif "frame time displayed (avg)" in label_orig:
                            ft_candidates.append((1, val))
                        elif not any(k in label for k in ("99%", "1%", "0.1%", "high", "low", "min", "max")):
                            ft_candidates.append((2, val))

            if cpu_temps:
                cpu_temps.sort(key=lambda item: item[0])
                result["cpu_temp"] = round(cpu_temps[0][1], 1)
            if gpu_temps:
                gpu_temps.sort(key=lambda item: item[0])
                result["gpu_temp"] = round(gpu_temps[0][1], 1)
            if gpu_loads:
                result["gpu_usage"] = round(gpu_loads[0], 1)
            if fps_candidates:
                fps_candidates.sort(key=lambda item: item[0])
                result["fps"] = fps_candidates[0][1]
            if ft_candidates:
                ft_candidates.sort(key=lambda item: item[0])
                result["frametime_ms"] = ft_candidates[0][1]
            if low1_candidates:
                low1_candidates.sort(key=lambda item: item[0])
                result["low_1"] = low1_candidates[0][1]
            if low01_candidates:
                low01_candidates.sort(key=lambda item: item[0])
                result["low_01"] = low01_candidates[0][1]

            self._hwinfo_catalog = catalog
            self._hwinfo_values = values_map
            return result
        except Exception:
            self._hwinfo_connected = False
            return result
        finally:
            if view:
                kernel32.UnmapViewOfFile(view)
            kernel32.CloseHandle(handle)

    def set_lhm_url(self, url: str) -> None:
        if url != self.lhm_url:
            self.lhm_url = url
            self._lhm_last_fail = 0.0

    def _read_lhm(self) -> dict[str, float | None]:
        """Reads CPU/GPU temperatures from LibreHardwareMonitor Remote Web Server if available."""
        result: dict[str, float | None] = {
            "cpu_temp": None,
            "gpu_temp": None,
            "gpu_usage": None,
            "fps": None,
            "frametime_ms": None,
            "low_1": None,
            "low_01": None,
        }
        if not self.lhm_url:
            self._lhm_connected = False
            return result

        now = time.monotonic()
        # Backoff 10s after a failed attempt so we don't stall the 1Hz loop
        if not self._lhm_connected and (now - self._lhm_last_fail) < 10.0:
            return result

        try:
            req = urllib.request.Request(self.lhm_url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=0.35) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="ignore"))
            self._lhm_connected = True
        except Exception:
            self._lhm_connected = False
            self._lhm_last_fail = now
            return result

        # Walk LibreHardwareMonitor tree
        cpu_temp_candidates: list[tuple[int, float]] = []
        gpu_temp_candidates: list[tuple[int, float]] = []
        gpu_load_candidates: list[float] = []

        def walk(node: dict[str, Any], hardware_kind: str = "", section: str = "") -> None:
            text = str(node.get("Text", ""))
            lower = text.lower()
            img = str(node.get("ImageURL", "")).lower()

            cur_hw = hardware_kind
            if "cpu" in img or "ryzen" in lower or "intel core" in lower or "amd " in lower:
                if "nvidia" not in lower and "radeon" not in lower and "geforce" not in lower:
                    cur_hw = "cpu"
            if (
                "nvidia" in img
                or "ati" in img
                or "gpu" in img
                or "geforce" in lower
                or "radeon" in lower
                or "rtx" in lower
                or "gtx" in lower
            ):
                cur_hw = "gpu"

            cur_sec = section
            if lower in ("temperatures", "temperature"):
                cur_sec = "temp"
            elif lower in ("load", "loads"):
                cur_sec = "load"

            val_str = node.get("Value")
            if val_str and cur_sec == "temp":
                val = _parse_float(val_str)
                if val is not None and 5.0 <= val <= 125.0:
                    if cur_hw == "cpu":
                        # Prioritize Tctl/Tdie or Package temperature
                        prio = 3
                        if "tctl" in lower or "tdie" in lower or "package" in lower:
                            prio = 0
                        elif "core (tctl" in lower or "average" in lower:
                            prio = 1
                        elif "core" in lower:
                            prio = 2
                        cpu_temp_candidates.append((prio, val))
                    elif cur_hw == "gpu":
                        prio = 0 if "core" in lower else 1
                        gpu_temp_candidates.append((prio, val))
            elif val_str and cur_sec == "load" and cur_hw == "gpu":
                if "core" in lower or "d3d 3d" in lower:
                    val = _parse_float(val_str)
                    if val is not None and 0.0 <= val <= 100.0:
                        gpu_load_candidates.append(val)

            for child in node.get("Children", []) or []:
                if isinstance(child, dict):
                    walk(child, cur_hw, cur_sec)

        if isinstance(data, dict):
            walk(data)

        if cpu_temp_candidates:
            cpu_temp_candidates.sort(key=lambda item: item[0])
            result["cpu_temp"] = round(cpu_temp_candidates[0][1], 1)
        if gpu_temp_candidates:
            gpu_temp_candidates.sort(key=lambda item: item[0])
            result["gpu_temp"] = round(gpu_temp_candidates[0][1], 1)
        if gpu_load_candidates:
            result["gpu_usage"] = round(gpu_load_candidates[0], 1)

        return result

    def _read_nvidia(self) -> dict[str, Any] | None:
        if self._nvidia_available is False:
            return None
        try:
            proc = subprocess.run(
                [
                    "nvidia-smi",
                    "--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,clocks.gr,power.draw",
                    "--format=csv,noheader,nounits",
                ],
                capture_output=True,
                text=True,
                timeout=1.0,
                creationflags=CREATE_NO_WINDOW,
            )
            if proc.returncode != 0 or not proc.stdout.strip():
                self._nvidia_available = False
                return None
            self._nvidia_available = True
            line = proc.stdout.strip().splitlines()[0]
            parts = [p.strip() for p in line.split(",")]
            if len(parts) < 5:
                return None
            return {
                "name": parts[0],
                "usage": round(_parse_float(parts[1]) or 0.0, 1),
                "temp": round(_parse_float(parts[2]), 1) if _parse_float(parts[2]) is not None else None,
                "vram_used_mb": int(round(_parse_float(parts[3]) or 0.0)),
                "vram_total_mb": int(round(_parse_float(parts[4]) or 0.0)),
                "clock_mhz": int(round(_parse_float(parts[5]) or 0.0)) if len(parts) > 5 else None,
                "power_w": round(_parse_float(parts[6]), 1) if len(parts) > 6 and _parse_float(parts[6]) is not None else None,
            }
        except FileNotFoundError:
            self._nvidia_available = False
            return None
        except Exception:
            return None

    def get_sensor_catalog(self) -> list[dict[str, Any]]:
        """Sensores avulsos para os blocos personalizados: embutidos + HWiNFO (se aberto)."""
        if not self._hwinfo_catalog:
            self._read_hwinfo()
        embedded = self._embedded.catalog if self._embedded else []
        return [*embedded, *self._hwinfo_catalog]

    def _fps_from_stream(
        self,
        source_key: object,
        fps_val: float,
        ft_val: float,
        low1: float | None,
        low01: float | None,
        app: str,
    ) -> dict[str, Any]:
        """Monta o bloco de FPS a partir de uma leitura por segundo (PresentMon ou HWiNFO)."""
        if source_key != self._fps_source_key:
            self._fps_source_key = source_key
            self._fps_samples.clear()
        self._fps_samples.append(fps_val)
        if len(self._fps_samples) > 300:
            self._fps_samples.pop(0)
        sorted_s = sorted(self._fps_samples)
        n = len(sorted_s)
        if low1 is None:
            low1 = sorted_s[max(0, int(n * 0.01)) if n >= 5 else 0]
        if low01 is None:
            low01 = sorted_s[max(0, int(n * 0.001)) if n >= 10 else 0]
        return {
            "active": True,
            "current": int(round(fps_val)),
            "frametime_ms": round(ft_val, 1),
            "min": int(round(sorted_s[0])),
            "avg": int(round(sum(sorted_s) / n)),
            "max": int(round(sorted_s[-1])),
            "low_1": int(round(float(low1))),
            "low_01": int(round(float(low01))),
            "app": app,
        }

    def _read_top_processes(self) -> dict[str, list[dict[str, Any]]]:
        now = time.monotonic()
        if (now - self._last_proc_time) < 2.5 and self._cached_top_procs["by_ram"]:
            return self._cached_top_procs
        self._last_proc_time = now

        rows: list[dict[str, Any]] = []
        n_cpus = max(1, self._cpu_count_logical)
        try:
            for proc in psutil.process_iter(["pid", "name", "cpu_percent", "memory_info"]):
                info = proc.info
                pid = info.get("pid") or 0
                name = (info.get("name") or "").strip()
                if pid == 0 or not name or name.lower() in ("system idle process", "idle", "system"):
                    continue
                mem = info.get("memory_info")
                ram_mb = round((mem.rss / (1024 * 1024)), 0) if mem else 0
                raw_cpu = info.get("cpu_percent") or 0.0
                cpu_pct = round(min(100.0, raw_cpu / n_cpus), 1)
                clean_name = name[:-4] if name.lower().endswith(".exe") else name
                rows.append({"name": clean_name, "cpu": cpu_pct, "ram_mb": int(ram_mb)})
        except Exception:
            pass

        by_cpu = sorted(rows, key=lambda r: (r["cpu"], r["ram_mb"]), reverse=True)[:4]
        by_ram = sorted(rows, key=lambda r: r["ram_mb"], reverse=True)[:4]
        self._cached_top_procs = {"by_cpu": by_cpu, "by_ram": by_ram}
        return self._cached_top_procs

    def _extract_power_fans(self, gpu: dict[str, Any], embedded: dict[str, Any]) -> dict[str, Any]:
        if embedded.get("cpu_power") is not None or embedded.get("fans"):
            cpu_w = embedded.get("cpu_power")
            gpu_w = gpu.get("power_w")
            total_w = None
            if cpu_w is not None or gpu_w is not None:
                total_w = round((cpu_w or 0.0) + (gpu_w or 0.0), 1)
            return {"cpu_w": cpu_w, "gpu_w": gpu_w, "total_w": total_w, "fans": embedded["fans"][:6]}

        cpu_w: float | None = None
        gpu_w: float | None = gpu.get("power_w")
        fans: list[dict[str, Any]] = []

        cpu_w_candidates: list[tuple[int, float]] = []
        gpu_w_candidates: list[float] = []

        for item in self._hwinfo_catalog:
            sid = item.get("id", "")
            val_obj = self._hwinfo_values.get(sid)
            if not val_obj:
                continue
            val = val_obj.get("value")
            if not isinstance(val, (int, float)):
                continue
            unit = str(item.get("unit", "")).strip().upper()
            label = str(item.get("label", ""))
            low = label.lower()
            grp = str(item.get("group", "")).lower()

            if unit == "W" and val >= 0:
                if "cpu" in grp or "ryzen" in grp or "intel" in grp or "cpu" in low:
                    if "package power" in low or "cpu ppt" in low:
                        cpu_w_candidates.append((0, float(val)))
                    elif "core power" in low or "total power" in low:
                        cpu_w_candidates.append((1, float(val)))
                if gpu_w is None and ("gpu" in grp or "nvidia" in grp or "radeon" in grp) and "power" in low:
                    gpu_w_candidates.append(float(val))
            elif unit == "RPM" and val > 0:
                short_lbl = label.replace("Fan", "").strip() or label
                if len(short_lbl) > 16:
                    short_lbl = short_lbl[:16]
                fans.append({"label": short_lbl, "rpm": int(round(val))})

        if cpu_w_candidates:
            cpu_w_candidates.sort(key=lambda x: x[0])
            cpu_w = round(cpu_w_candidates[0][1], 1)
        if gpu_w is None and gpu_w_candidates:
            gpu_w = round(gpu_w_candidates[0], 1)

        total_w = None
        if cpu_w is not None or gpu_w is not None:
            total_w = round((cpu_w or 0.0) + (gpu_w or 0.0), 1)

        return {
            "cpu_w": cpu_w,
            "gpu_w": gpu_w,
            "total_w": total_w,
            "fans": fans[:6],
        }

    def collect(self, custom_sensor_ids: list[str] | None = None, demo_fps: bool = False) -> dict[str, Any]:
        # CPU
        cpu_usage = round(psutil.cpu_percent(interval=None), 1)
        freq = psutil.cpu_freq()
        cpu_ghz = round((freq.current / 1000.0), 2) if freq and freq.current else None

        # RAM
        vm = psutil.virtual_memory()
        ram_used_mb = int(round(vm.used / (1024 * 1024)))
        ram_total_mb = int(round(vm.total / (1024 * 1024)))
        ram_usage = round(vm.percent, 1)

        # Network delta
        now = time.monotonic()
        net = psutil.net_io_counters()
        dt = max(now - self._last_net_time, 0.05)
        rx_bps = max(0.0, (net.bytes_recv - self._last_net.bytes_recv) / dt)
        tx_bps = max(0.0, (net.bytes_sent - self._last_net.bytes_sent) / dt)
        self._last_net = net
        self._last_net_time = now

        # Disk usage (all mounted drives) & I/O delta
        disks_list: list[dict[str, Any]] = []
        seen_mounts: set[str] = set()
        try:
            for part in psutil.disk_partitions(all=False):
                if "cdrom" in part.opts.lower() or not part.fstype:
                    continue
                mp = part.mountpoint
                if mp in seen_mounts:
                    continue
                seen_mounts.add(mp)
                try:
                    du = psutil.disk_usage(mp)
                    drive_id = mp.rstrip("\\/") or "/"
                    disks_list.append(
                        {
                            "id": drive_id,
                            "mount": mp,
                            "usage": round(du.percent, 1),
                            "used_gb": round(du.used / (1024 ** 3), 1),
                            "total_gb": round(du.total / (1024 ** 3), 1),
                        }
                    )
                except Exception:
                    continue
        except Exception:
            pass

        if disks_list:
            primary_disk = disks_list[0]
            disk_usage_pct = primary_disk["usage"]
            disk_used_gb = primary_disk["used_gb"]
            disk_total_gb = primary_disk["total_gb"]
        else:
            disk_usage_pct, disk_used_gb, disk_total_gb = 0.0, 0.0, 0.0

        disk_read_mbs, disk_write_mbs = 0.0, 0.0
        try:
            dio = psutil.disk_io_counters()
            if dio and self._last_disk:
                ddt = max(now - self._last_disk_time, 0.05)
                disk_read_mbs = round(max(0.0, (dio.read_bytes - self._last_disk.read_bytes) / ddt) / (1024 * 1024), 1)
                disk_write_mbs = round(max(0.0, (dio.write_bytes - self._last_disk.write_bytes) / ddt) / (1024 * 1024), 1)
                self._last_disk = dio
                self._last_disk_time = now
        except Exception:
            pass

        # Uptime
        up_sec = max(0, int(time.time() - self._boot_time))
        up_h, rem = divmod(up_sec, 3600)
        up_m, _ = divmod(rem, 60)
        uptime_str = f"{up_h}h {up_m:02d}m"

        # HWiNFO Shared Memory (primary for CPU temp) + RTSS + LibreHardwareMonitor fallback
        hwinfo = self._read_hwinfo()
        rtss = self._read_rtss()
        if demo_fps:
            import random
            demo_cur = random.randint(122, 148)
            demo_ft = round(1000.0 / demo_cur + random.uniform(-0.3, 0.8), 1)
            rtss = {
                "active": True,
                "current": demo_cur,
                "frametime_ms": demo_ft,
                "min": 89,
                "avg": 136,
                "max": 154,
                "low_1": 108,
                "low_01": 94,
                "app": "Cyberpunk2077",
            }
        elif not rtss["active"] and (pm := self._presentmon.snapshot() if self._presentmon else None):
            rtss = self._fps_from_stream(
                ("presentmon", pm["pid"]), pm["fps"], pm["frametime_ms"], pm["low_1"], pm["low_01"], pm["app"]
            )
        elif not rtss["active"] and (hwinfo.get("fps") or hwinfo.get("frametime_ms")):
            fps_raw = hwinfo.get("fps")
            ft_raw = hwinfo.get("frametime_ms")
            if fps_raw and float(fps_raw) > 0:
                fps_val = float(fps_raw)
                ft_val = float(ft_raw) if (ft_raw and float(ft_raw) > 0) else (1000.0 / fps_val)
            else:
                ft_val = float(ft_raw)
                fps_val = 1000.0 / ft_val if ft_val > 0 else 0.0
            rtss = self._fps_from_stream("hwinfo", fps_val, ft_val, hwinfo.get("low_1"), hwinfo.get("low_01"), "")
        elif not rtss["active"]:
            self._fps_samples.clear()
            self._fps_source_key = None
        embedded = self._embedded.read() if self._embedded else {"cpu_temp": None, "cpu_power": None, "cpu_clock_mhz": None, "gpu": None, "fans": []}
        if embedded["cpu_clock_mhz"]:
            cpu_ghz = round(embedded["cpu_clock_mhz"] / 1000.0, 2)

        need_external = embedded["cpu_temp"] is None and hwinfo["cpu_temp"] is None
        lhm = self._read_lhm() if need_external else {"cpu_temp": None, "gpu_temp": None, "gpu_usage": None}
        cpu_temp = next(
            (t for t in (embedded["cpu_temp"], hwinfo["cpu_temp"], lhm["cpu_temp"]) if t is not None),
            None,
        )

        # Native Linux CPU temperature fallback via psutil
        if cpu_temp is None and hasattr(psutil, "sensors_temperatures"):
            try:
                temps = psutil.sensors_temperatures() or {}
                for key in ("k10temp", "coretemp", "zenpower", "cpu_thermal", "acpitz"):
                    if key in temps and temps[key]:
                        cpu_temp = round(float(temps[key][0].current), 1)
                        break
            except Exception:
                pass

        # GPU
        nv = self._read_nvidia()
        emb_gpu = embedded["gpu"] or {}
        if nv:
            gpu = nv
            if gpu["temp"] is None:
                gpu["temp"] = next((t for t in (emb_gpu.get("temp"), hwinfo["gpu_temp"], lhm["gpu_temp"]) if t is not None), None)
        elif emb_gpu:
            gpu = {
                "name": emb_gpu.get("name", "GPU"),
                "usage": emb_gpu.get("usage", 0.0),
                "temp": emb_gpu.get("temp"),
                "vram_used_mb": emb_gpu.get("vram_used_mb", 0),
                "vram_total_mb": emb_gpu.get("vram_total_mb", 0),
                "clock_mhz": emb_gpu.get("clock_mhz"),
                "power_w": emb_gpu.get("power_w"),
            }
        else:
            fallback_gpu_temp = hwinfo["gpu_temp"] if hwinfo["gpu_temp"] is not None else lhm["gpu_temp"]
            fallback_gpu_usage = hwinfo["gpu_usage"] if hwinfo["gpu_usage"] is not None else lhm["gpu_usage"]
            gpu = {
                "name": "GPU",
                "usage": fallback_gpu_usage if fallback_gpu_usage is not None else 0.0,
                "temp": fallback_gpu_temp,
                "vram_used_mb": 0,
                "vram_total_mb": 0,
                "clock_mhz": None,
                "power_w": None,
            }

        custom_sensors: dict[str, Any] = {}
        if custom_sensor_ids:
            embedded_values = self._embedded.values if self._embedded else {}
            for sid in custom_sensor_ids:
                if sid in embedded_values:
                    custom_sensors[sid] = embedded_values[sid]
                elif sid in self._hwinfo_values:
                    custom_sensors[sid] = self._hwinfo_values[sid]

        now_dt = datetime.now()

        return {
            "timestamp": now_dt.isoformat(timespec="seconds"),
            "clock_hm": now_dt.strftime("%H:%M"),
            "clock_hms": now_dt.strftime("%H:%M:%S"),
            "date": now_dt.strftime("%d/%m/%Y"),
            "custom_sensors": custom_sensors,
            "cpu": {
                "usage": cpu_usage,
                "temp": cpu_temp,
                "freq_ghz": cpu_ghz,
                "cores": psutil.cpu_count(logical=False) or 0,
                "threads": psutil.cpu_count(logical=True) or 0,
            },
            "gpu": gpu,
            "ram": {
                "usage": ram_usage,
                "used_mb": ram_used_mb,
                "total_mb": ram_total_mb,
                "used_gb": round(ram_used_mb / 1024.0, 1),
                "total_gb": round(ram_total_mb / 1024.0, 1),
            },
            "net": {
                "down_mbs": round(rx_bps / (1024 * 1024), 2),
                "up_mbs": round(tx_bps / (1024 * 1024), 2),
                "down_mbps": round((rx_bps * 8) / (1000 * 1000), 1),
                "up_mbps": round((tx_bps * 8) / (1000 * 1000), 1),
            },
            "disk": {
                "usage": disk_usage_pct,
                "used_gb": disk_used_gb,
                "total_gb": disk_total_gb,
                "read_mbs": disk_read_mbs,
                "write_mbs": disk_write_mbs,
            },
            "disks": disks_list,
            "fps": rtss,
            "uptime": uptime_str,
            "top_processes": self._read_top_processes(),
            "power_fans": self._extract_power_fans(gpu, embedded),
            "sources": {
                "embedded_sensors": embedded["cpu_temp"] is not None,
                "embedded_loaded": bool(self._embedded and self._embedded.available),
                "presentmon": bool(self._presentmon and self._presentmon.running),
                "nvidia_smi": bool(self._nvidia_available),
                "hwinfo_connected": self._hwinfo_connected,
                "lhm_connected": self._lhm_connected,
                "rtss_connected": self._rtss_connected,
            },
        }
