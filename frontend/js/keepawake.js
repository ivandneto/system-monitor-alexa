/**
 * Echo Show Amazon Silk Keep-Awake helper (v3).
 * Generates an in-memory WAV with a tiny sub-audible 18 Hz tone (non-zero PCM
 * amplitude so Chromium/Silk keeps the tab marked as actively playing media and
 * does NOT trigger its 10-minute Return-to-Home idle timeout).
 */
(function () {
  let wakeLock = null;
  let audioEl = null;
  let heartbeatTimer = null;
  let wantActive = false;
  let actuallyPlaying = false;
  const listeners = new Set();

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn(actuallyPlaying);
      } catch (_e) {}
    });
  }

  function createSubAudibleWavUrl(durationSec = 10, sampleRate = 8000) {
    const numSamples = durationSec * sampleRate;
    const buffer = new ArrayBuffer(44 + numSamples * 2); // 16-bit PCM
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true); // 16-bit
    writeStr(36, "data");
    view.setUint32(40, numSamples * 2, true);

    // Sub-audible 18 Hz sine wave at very low amplitude (non-zero PCM energy)
    const freq = 18;
    const amp = 42; // ~ -58 dBFS, inaudible on Echo Show speakers, keeps Silk audio active
    for (let i = 0; i < numSamples; i++) {
      const s = Math.round(Math.sin((2 * Math.PI * freq * i) / sampleRate) * amp);
      view.setInt16(44 + i * 2, s, true);
    }

    const blob = new Blob([buffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  }

  async function requestWakeLock() {
    if ("wakeLock" in navigator) {
      try {
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLock.addEventListener("release", () => {
          wakeLock = null;
        });
      } catch (_err) {}
    }
  }

  function ensureAudioElement() {
    if (audioEl) return audioEl;
    audioEl = document.createElement("audio");
    audioEl.src = createSubAudibleWavUrl(10, 8000);
    audioEl.loop = true;
    audioEl.preload = "auto";
    audioEl.volume = 0.05;
    audioEl.setAttribute("playsinline", "");
    // Keep element rendered (NOT display:none) so Chromium/Silk keeps media session alive
    audioEl.style.position = "fixed";
    audioEl.style.width = "1px";
    audioEl.style.height = "1px";
    audioEl.style.opacity = "0.01";
    audioEl.style.pointerEvents = "none";
    audioEl.style.left = "0";
    audioEl.style.bottom = "0";

    audioEl.addEventListener("playing", () => {
      actuallyPlaying = true;
      notify();
    });
    audioEl.addEventListener("pause", () => {
      actuallyPlaying = false;
      notify();
    });
    document.body.appendChild(audioEl);
    return audioEl;
  }

  async function startSilentMedia() {
    try {
      const el = ensureAudioElement();
      await el.play();
      actuallyPlaying = !el.paused;

      if ("mediaSession" in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: "System Monitor HUD",
            artist: "Echo Show Telemetry",
          });
          navigator.mediaSession.playbackState = "playing";
        } catch (_e) {}
      }
      notify();
      return actuallyPlaying;
    } catch (_err) {
      actuallyPlaying = false;
      notify();
      return false;
    }
  }

  function stopSilentMedia() {
    if (audioEl) {
      try {
        audioEl.pause();
      } catch (_e) {}
    }
    actuallyPlaying = false;
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    notify();
  }

  window.KeepAwake = {
    async enable() {
      wantActive = true;
      await requestWakeLock();
      const ok = await startSilentMedia();
      if (!heartbeatTimer) {
        heartbeatTimer = setInterval(() => {
          if (!wantActive) return;
          if (audioEl && audioEl.paused) {
            startSilentMedia();
          }
          if (!wakeLock) requestWakeLock();
        }, 15000);
      }
      return ok;
    },
    disable() {
      wantActive = false;
      if (wakeLock) {
        wakeLock.release().catch(() => {});
        wakeLock = null;
      }
      stopSilentMedia();
      return false;
    },
    isEnabled() {
      return actuallyPlaying;
    },
    onChange(fn) {
      listeners.add(fn);
    },
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && wantActive) {
      requestWakeLock();
      startSilentMedia();
    }
  });
})();
