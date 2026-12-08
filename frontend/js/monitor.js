(function () {
  const ARC_CIRCUMFERENCE = 2 * Math.PI * 48; // r=48 -> 301.59
  const HISTORY_LEN = 45;

  const history = {
    cpu: Array(HISTORY_LEN).fill(0),
    gpu: Array(HISTORY_LEN).fill(0),
    ram: Array(HISTORY_LEN).fill(0),
    cpu_temp: Array(HISTORY_LEN).fill(0),
    gpu_temp: Array(HISTORY_LEN).fill(0),
    frametime: Array(HISTORY_LEN).fill(0),
    cpu_power: Array(HISTORY_LEN).fill(0),
    gpu_power: Array(HISTORY_LEN).fill(0),
    gpu_hotspot: Array(HISTORY_LEN).fill(0),
    total_power: Array(HISTORY_LEN).fill(0),
    ping: Array(HISTORY_LEN).fill(0),
  };

  const el = {
    body: document.body,
    bgLayer: document.getElementById("bg-layer"),
    bgVideo: document.getElementById("bg-video"),
    bgVignette: document.getElementById("bg-vignette"),
    stage: document.getElementById("stage"),
    brightnessMask: document.getElementById("brightness-mask"),
    brandTitle: document.getElementById("brand-title"),
    brandSub: document.getElementById("brand-sub"),
    uptime: document.getElementById("sys-uptime"),
    clockBlock: document.getElementById("clock-block"),
    clockTime: document.getElementById("clock-time"),
    clockDate: document.getElementById("clock-date"),
    wsStatus: document.getElementById("ws-status"),
    wsText: document.querySelector("#ws-status .status-text"),

    cpuTemp: document.getElementById("cpu-temp"),
    cpuFreq: document.getElementById("cpu-freq"),
    cpuUsage: document.getElementById("cpu-usage"),
    cpuPower: document.getElementById("cpu-power"),
    cpuCores: document.getElementById("cpu-cores"),
    cpuArc: document.getElementById("cpu-arc"),
    cpuBar: document.getElementById("cpu-bar"),
    cpuLabel: document.getElementById("cpu-label"),
    chartCpu: document.getElementById("chart-cpu"),

    gpuTemp: document.getElementById("gpu-temp"),
    gpuTempSub: document.getElementById("gpu-temp-sub"),
    gpuVram: document.getElementById("gpu-vram"),
    gpuClock: document.getElementById("gpu-clock"),
    gpuPower: document.getElementById("gpu-power"),
    gpuUsage: document.getElementById("gpu-usage"),
    gpuArc: document.getElementById("gpu-arc"),
    gpuBar: document.getElementById("gpu-bar"),
    gpuLabel: document.getElementById("gpu-label"),
    chartGpu: document.getElementById("chart-gpu"),

    ramUsed: document.getElementById("ram-used"),
    ramUsedGb: document.getElementById("ram-used-gb"),
    ramFreeGb: document.getElementById("ram-free-gb"),
    ramTotal: document.getElementById("ram-total"),
    ramUsage: document.getElementById("ram-usage"),
    ramArc: document.getElementById("ram-arc"),
    ramBar: document.getElementById("ram-bar"),
    ramLabel: document.getElementById("ram-label"),
    chartRam: document.getElementById("chart-ram"),

    diskList: document.getElementById("disk-list"),
    diskIo: document.getElementById("disk-io"),

    fpsRow: document.getElementById("fps-row"),
    fpsStrip: document.getElementById("fps-strip"),
    frametimeCard: document.getElementById("frametime-card"),
    fpsGame: document.getElementById("fps-game"),
    fpsCur: document.getElementById("fps-cur"),
    fpsMsLeft: document.getElementById("fps-ms-left"),
    fpsMs: document.getElementById("fps-ms"),
    ftMin: document.getElementById("ft-min"),
    ftMax: document.getElementById("ft-max"),
    fpsMin: document.getElementById("fps-min"),
    fpsAvg: document.getElementById("fps-avg"),
    fpsMax: document.getElementById("fps-max"),
    fps1Low: document.getElementById("fps-1low"),
    fps01Low: document.getElementById("fps-01low"),
    chartFrametime: document.getElementById("chart-frametime"),

    netDown: document.getElementById("net-down"),
    netUp: document.getElementById("net-up"),
    netPing: document.getElementById("net-ping"),
    netBox: document.querySelector(".net-box"),
    netUnitDown: document.getElementById("net-unit-down"),
    netUnitUp: document.getElementById("net-unit-up"),

    btnKeepAwake: document.getElementById("btn-keepawake"),
    keepAwakeText: document.getElementById("keepawake-text"),
    btnFullscreen: document.getElementById("btn-fullscreen"),

    studioCanvas: document.getElementById("studio-canvas"),
    frameShell: document.querySelector(".frame-shell"),
    hudHeader: document.querySelector(".hud-header"),
    metricsGrid: document.querySelector(".metrics-grid"),
    hudFooter: document.querySelector(".hud-footer"),
    cardCpu: document.getElementById("card-cpu"),
    cardGpu: document.getElementById("card-gpu"),
    cardRam: document.getElementById("card-ram"),
    diskBox: document.getElementById("disk-box"),
    netBox: document.querySelector(".net-box"),
    nowPlayingBox: document.getElementById("nowplaying-box"),
    playbackBox: document.getElementById("playback-box"),
    volumeBox: document.getElementById("volume-box"),
    mediaThumb: document.getElementById("media-thumb"),
    mediaStatus: document.getElementById("media-status"),
    mediaTrack: document.getElementById("media-track"),
    mediaArtist: document.getElementById("media-artist"),
    mediaProgressWrap: document.getElementById("media-progress-wrap"),
    mediaProgressFill: document.getElementById("media-progress-fill"),
    mediaTimeCur: document.getElementById("media-time-cur"),
    mediaTimeDur: document.getElementById("media-time-dur"),
    volSlider: document.getElementById("vol-slider"),
    volPct: document.getElementById("vol-pct"),
    btnVolMute: document.getElementById("btn-vol-mute"),
    deckBox: document.getElementById("deck-box"),
    deckGrid: document.getElementById("deck-grid"),
    procsBox: document.getElementById("procs-box"),
    procsList: document.getElementById("procs-list"),
    btnProcsMode: document.getElementById("btn-procs-mode"),
    powerfansBox: document.getElementById("powerfans-box"),
    pfTotal: document.getElementById("pf-total"),
    pfCpuW: document.getElementById("pf-cpu-w"),
    pfGpuW: document.getElementById("pf-gpu-w"),
    pfFansList: document.getElementById("pf-fans-list"),
    thermalAlert: document.getElementById("thermal-alert"),
    autoProfilePill: document.getElementById("autoprofile-pill"),
    pageSwitcher: document.getElementById("page-switcher"),
  };

  const IS_PREVIEW = new URLSearchParams(location.search).get("preview") === "1";
  // /?demo abre um tema de teste com todos os indicadores. Ele existe só nesta aba:
  // o config do usuário não é lido para o layout nem gravado.
  const DEMO_MODE = !IS_PREVIEW && new URLSearchParams(location.search).has("demo");
  let demoCatalog = [];
  let lastStudioSig = "";
  let isDraggingStudio = false;
  let isDraggingVol = false;
  let procsMode = "cpu";
  let localPageIdx = 0;
  let allThemesCache = [];
  let baseConfigSnapshot = null;
  let activeAutoProfileId = null;
  let lastDeckSig = "";
  let selectedStudioBlockId = null;
  const customSensorValEls = new Map();
  const miniWidgetEls = new Map();

  const MINI_METRIC_META = {
    cpu_usage: { label: "CPU", unit: "%", max: 100, hist: "cpu" },
    cpu_temp: { label: "CPU TEMP", unit: "°C", max: 100, hist: "cpu_temp" },
    cpu_freq: { label: "CPU CLOCK", unit: "GHz", max: 6, hist: null },
    gpu_usage: { label: "GPU", unit: "%", max: 100, hist: "gpu" },
    gpu_temp: { label: "GPU TEMP", unit: "°C", max: 100, hist: "gpu_temp" },
    gpu_vram: { label: "GPU VRAM", unit: "GB", max: 100, hist: null },
    gpu_clock: { label: "GPU CLOCK", unit: "MHz", max: 3000, hist: null },
    gpu_power: { label: "GPU WATTS", unit: "W", max: 450, hist: "gpu_power" },
    cpu_power: { label: "CPU WATTS", unit: "W", max: 200, hist: "cpu_power" },
    gpu_hotspot: { label: "GPU HOT SPOT", unit: "°C", max: 110, hist: "gpu_hotspot" },
    gpu_mem_temp: { label: "GPU MEMÓRIA", unit: "°C", max: 110, hist: null },
    gpu_fan: { label: "FAN GPU", unit: "RPM", max: 100, hist: null },
    total_power: { label: "PC TOTAL", unit: "W", max: 650, hist: "total_power" },
    ping: { label: "PING", unit: "ms", max: 150, hist: "ping" },
    ram_usage: { label: "RAM", unit: "%", max: 100, hist: "ram" },
    ram_gb: { label: "RAM USO", unit: "GB", max: 100, hist: "ram" },
  };

  function applyBlockProps(wrap, blk) {
    const p = (blk && blk.props) || {};
    if (p.accent) wrap.style.setProperty("--accent", p.accent);
    if (p.secondary) wrap.style.setProperty("--secondary", p.secondary);
    if (p.bg_opacity !== undefined && p.bg_opacity !== "" && p.bg_opacity !== null) {
      wrap.style.setProperty("--card-alpha", (Math.max(0, Math.min(95, Number(p.bg_opacity))) / 100).toFixed(2));
    }
    if (p.font_scale) {
      wrap.style.setProperty("--font-scale", (Math.max(70, Math.min(160, Number(p.font_scale))) / 100).toFixed(2));
    }
    wrap.classList.toggle("blk-no-border", Boolean(p.no_border));
    wrap.classList.toggle("blk-hide-head", Boolean(p.hide_head));
    wrap.classList.toggle("blk-hide-gauge", Boolean(p.hide_gauge));
    wrap.classList.toggle("blk-hide-hero", Boolean(p.hide_hero));
    wrap.classList.toggle("blk-hide-mini", Boolean(p.hide_mini));
    wrap.classList.toggle("blk-hide-chart", Boolean(p.hide_chart));
    wrap.classList.toggle("blk-hide-bar", Boolean(p.hide_bar));
  }

  const BUILTIN_WIDGET_MAP = {
    clock: () => el.hudHeader,
    fps: () => el.fpsStrip,
    frametime: () => el.frametimeCard,
    cpu: () => el.cardCpu,
    gpu: () => el.cardGpu,
    ram: () => el.cardRam,
    disk: () => el.diskBox,
    net: () => el.netBox,
    media: () => el.nowPlayingBox,
    nowplaying: () => el.nowPlayingBox,
    playback: () => el.playbackBox,
    volume: () => el.volumeBox,
    deck: () => el.deckBox,
    procs: () => el.procsBox,
    powerfans: () => el.powerfansBox,
  };

  function restoreClassicLayout() {
    el.body.classList.remove("studio-mode", "studio-edit");
    if (el.hudHeader.parentElement !== el.frameShell) {
      el.frameShell.insertBefore(el.hudHeader, el.frameShell.firstChild);
    }
    if (el.fpsRow.parentElement !== el.frameShell) {
      el.frameShell.insertBefore(el.fpsRow, el.metricsGrid);
    }
    if (el.fpsStrip.parentElement !== el.fpsRow) {
      el.fpsRow.appendChild(el.fpsStrip);
    }
    if (el.frametimeCard.parentElement !== el.fpsRow) {
      el.fpsRow.appendChild(el.frametimeCard);
    }
    [el.cardCpu, el.cardGpu, el.cardRam].forEach((card) => {
      if (card.parentElement !== el.metricsGrid) el.metricsGrid.appendChild(card);
    });
    if (el.diskBox.parentElement !== el.hudFooter) {
      el.hudFooter.appendChild(el.diskBox);
    }
    if (el.netBox.parentElement !== el.hudFooter) {
      el.hudFooter.appendChild(el.netBox);
    }
    [el.nowPlayingBox, el.playbackBox, el.volumeBox, el.deckBox, el.procsBox, el.powerfansBox].forEach((node) => {
      if (node && node.parentElement !== document.body) {
        document.body.appendChild(node);
      }
    });
    el.studioCanvas.innerHTML = "";
    customSensorValEls.clear();
    miniWidgetEls.clear();
    lastStudioSig = "";
  }

  function renderStudioLayout(blocks) {
    if (isDraggingStudio) return;
    const list = Array.isArray(blocks) ? blocks : [];
    const sig = JSON.stringify(list);
    if (sig === lastStudioSig && el.body.classList.contains("studio-mode")) return;
    lastStudioSig = sig;

    // First restore built-in widgets so they don't get wiped when clearing canvas
    restoreClassicLayout();
    lastStudioSig = sig;
    el.body.classList.add("studio-mode");
    el.body.classList.toggle("studio-edit", IS_PREVIEW);

    list.forEach((blk) => {
      const wrap = document.createElement("div");
      wrap.className = "studio-block";
      wrap.dataset.blockId = blk.id;
      wrap.style.left = `${blk.x}%`;
      wrap.style.top = `${blk.y}%`;
      wrap.style.width = `${blk.w}%`;
      wrap.style.height = `${blk.h}%`;
      applyBlockProps(wrap, blk);
      if (IS_PREVIEW && blk.id === selectedStudioBlockId) {
        wrap.classList.add("studio-selected");
      }

      if (BUILTIN_WIDGET_MAP[blk.type]) {
        const node = BUILTIN_WIDGET_MAP[blk.type]();
        if (node) wrap.appendChild(node);
      } else if (blk.type === "widget") {
        const meta = MINI_METRIC_META[blk.metric] || MINI_METRIC_META.cpu_usage;
        const style = blk.style || "value";
        const label = ((blk.props && blk.props.title) || blk.label || meta.label).trim();
        const card = document.createElement("div");
        card.className = `metric-card mini-widget mw-${style}`;
        if (style === "gauge") {
          card.innerHTML = `
            <div class="mw-ring-wrap">
              <svg class="gauge-svg" viewBox="0 0 120 120">
                <circle class="gauge-bg" cx="60" cy="60" r="48" />
                <circle class="gauge-arc mw-arc" cx="60" cy="60" r="48" />
              </svg>
              <div class="mw-ring-center">
                <span class="mw-ring-val mw-val">--</span>
                <span class="mw-ring-sub">${label}</span>
              </div>
            </div>
          `;
        } else if (style === "chart") {
          card.innerHTML = `
            <div class="mw-chart-head">
              <span class="mw-label">${label}</span>
              <span class="mw-chart-val mw-val">--</span>
            </div>
            <div class="mw-chart-canvas-wrap">
              <canvas class="spark-canvas mw-canvas"></canvas>
            </div>
          `;
        } else if (style === "bar") {
          card.innerHTML = `
            <div class="mw-bar-head">
              <span class="mw-label">${label}</span>
              <span class="mw-bar-val mw-val">--</span>
            </div>
            <div class="mw-bar-track">
              <div class="mw-bar-fill mw-fill"></div>
            </div>
          `;
        } else {
          card.innerHTML = `
            <span class="mw-label">${label}</span>
            <div class="mw-hero-num"><span class="mw-val">--</span><span class="mw-hero-unit mw-unit">${meta.unit}</span></div>
          `;
        }
        miniWidgetEls.set(blk.id, {
          blk,
          meta,
          style,
          valEl: card.querySelector(".mw-val"),
          unitEl: card.querySelector(".mw-unit"),
          arcEl: card.querySelector(".mw-arc"),
          fillEl: card.querySelector(".mw-fill"),
          canvasEl: card.querySelector(".mw-canvas"),
        });
        wrap.appendChild(card);
      } else if (blk.type === "hwinfo") {
        const card = document.createElement("div");
        card.className = "metric-card custom-sensor-card";
        card.innerHTML = `
          <div>
            <div class="custom-sensor-group">${blk.group || "Sensor"}</div>
            <div class="custom-sensor-label">${blk.label || "Sensor"}</div>
          </div>
          <div class="custom-sensor-val">
            <span class="cs-num">--</span><span class="custom-sensor-unit">${blk.unit || ""}</span>
          </div>
        `;
        customSensorValEls.set(blk.id, {
          sensorId: blk.sensor_id,
          numEl: card.querySelector(".cs-num"),
          unitEl: card.querySelector(".custom-sensor-unit"),
        });
        wrap.appendChild(card);
      } else if (blk.type === "avatar") {
        const inner = document.createElement("div");
        inner.className = "avatar-block-inner" + (blk.framed ? " framed" : "") + (blk.cover ? " cover" : "");
        const mediaUrl = blk.image_url || "";
        if (/\.(mp4|webm)(\?.*)?$/i.test(mediaUrl)) {
          const vid = document.createElement("video");
          vid.autoplay = true;
          vid.loop = true;
          vid.muted = true;
          vid.defaultMuted = true;
          vid.playsInline = true;
          vid.setAttribute("muted", "");
          vid.setAttribute("playsinline", "");
          vid.oncanplay = () => {
            vid.muted = true;
            vid.play().catch(() => { });
          };
          vid.src = mediaUrl;
          inner.appendChild(vid);
          vid.play().catch(() => { });
        } else {
          const img = document.createElement("img");
          img.src = mediaUrl;
          img.alt = "Avatar";
          inner.appendChild(img);
        }
        wrap.appendChild(inner);
      }

      if (IS_PREVIEW) {
        const commitStudioBlocks = (nextBlocks) => {
          const pages = Array.isArray(config.studio_pages) ? config.studio_pages : [];
          if (pages.length > 0) {
            const idx = Math.max(0, Math.min(pages.length - 1, Number(config.active_page || 0)));
            const nextPages = pages.map((p, i) => (i === idx ? Object.assign({}, p, { blocks: nextBlocks }) : p));
            config.studio_pages = nextPages;
            config.studio_blocks = nextBlocks;
            lastStudioSig = JSON.stringify(nextBlocks);
            window.parent.postMessage({ type: "studio_blocks_changed", blocks: nextBlocks, pages: nextPages }, "*");
          } else {
            config.studio_blocks = nextBlocks;
            lastStudioSig = JSON.stringify(nextBlocks);
            window.parent.postMessage({ type: "studio_blocks_changed", blocks: nextBlocks }, "*");
          }
        };

        const del = document.createElement("button");
        del.className = "studio-del-btn";
        del.title = "Remover bloco";
        del.textContent = "×";
        del.addEventListener("pointerdown", (e) => e.stopPropagation());
        del.addEventListener("click", (e) => {
          e.stopPropagation();
          const curList = getActiveStudioBlocks(config);
          const next = curList.filter((b) => b.id !== blk.id);
          commitStudioBlocks(next);
          lastStudioSig = "";
          renderStudioLayout(next);
        });
        wrap.appendChild(del);

        const handle = document.createElement("div");
        handle.className = "studio-resize-handle";
        wrap.appendChild(handle);

        // Drag to move or resize (+ select for Inspector)
        wrap.addEventListener("pointerdown", (e) => {
          if (e.target === del) return;
          e.preventDefault();
          selectedStudioBlockId = blk.id;
          el.studioCanvas.querySelectorAll(".studio-block.studio-selected").forEach((n) => n.classList.remove("studio-selected"));
          wrap.classList.add("studio-selected");
          window.parent.postMessage({ type: "studio_block_selected", blockId: blk.id }, "*");
          const isResize = e.target === handle;
          const canvasRect = el.studioCanvas.getBoundingClientRect();
          const startX = e.clientX;
          const startY = e.clientY;
          const origX = Number(blk.x);
          const origY = Number(blk.y);
          const origW = Number(blk.w);
          const origH = Number(blk.h);
          isDraggingStudio = true;
          wrap.setPointerCapture(e.pointerId);

          const onMove = (ev) => {
            const dxPct = ((ev.clientX - startX) / canvasRect.width) * 100;
            const dyPct = ((ev.clientY - startY) / canvasRect.height) * 100;
            if (isResize) {
              blk.w = Math.round(Math.max(8, Math.min(100 - origX, origW + dxPct)) * 2) / 2;
              blk.h = Math.round(Math.max(6, Math.min(100 - origY, origH + dyPct)) * 2) / 2;
              wrap.style.width = `${blk.w}%`;
              wrap.style.height = `${blk.h}%`;
            } else {
              blk.x = Math.round(Math.max(0, Math.min(100 - origW, origX + dxPct)) * 2) / 2;
              blk.y = Math.round(Math.max(0, Math.min(100 - origH, origY + dyPct)) * 2) / 2;
              wrap.style.left = `${blk.x}%`;
              wrap.style.top = `${blk.y}%`;
            }
            requestAnimationFrame(redrawAllCharts);
          };

          const onUp = () => {
            if (!isDraggingStudio) return;
            isDraggingStudio = false;
            wrap.removeEventListener("pointermove", onMove);
            wrap.removeEventListener("pointerup", onUp);
            wrap.removeEventListener("pointercancel", onUp);
            wrap.removeEventListener("lostpointercapture", onUp);
            const curList = getActiveStudioBlocks(config);
            const updated = curList.map((b) =>
              b.id === blk.id ? Object.assign({}, b, { x: blk.x, y: blk.y, w: blk.w, h: blk.h }) : b
            );
            commitStudioBlocks(updated);
          };

          wrap.addEventListener("pointermove", onMove);
          wrap.addEventListener("pointerup", onUp);
          wrap.addEventListener("pointercancel", onUp);
          wrap.addEventListener("lostpointercapture", onUp);
        });
      }

      el.studioCanvas.appendChild(wrap);
    });

    requestAnimationFrame(redrawAllCharts);
  }

  const THEME_TITLES = {
    cyberpunk: { title: "CYBERPUNK 2077", sub: "NIGHT CITY TELEMETRY // LIVE STREAM" },
    tarkov: { title: "ESCAPE FROM TARKOV", sub: "NORVINSK REGION // TACTICAL TELEMETRY" },
    minimal: { title: "SYSTEM MONITOR", sub: "REALTIME HARDWARE TELEMETRY" },
    neon: { title: "NEON SYNTH // HUD", sub: "SYNTHWAVE HARDWARE STREAM" },
    matrix: { title: "SYS_MONITOR.EXE", sub: "ROOT@LOCALHOST // LIVE FEED" },
  };

  let config = {
    theme: "cyberpunk",
    brand_title: "CYBERPUNK 2077",
    cpu_label: "Ryzen 7 - 5700X",
    gpu_label: "RTX 4070 SUPER",
    ram_label: "RAM",
    accent_color: "#00f0ff",
    secondary_color: "#fcee0a",
    bg_color: "#050608",
    bg_image: "/assets/backgrounds/cyberpunk-city.jpg",
    bg_opacity: 55,
    bg_blur: 2,
    show_charts: true,
    show_gauges: true,
    show_disk: true,
    brightness: 100,
    rotation: 0,
    net_unit: "MB/s",
    show_clock: true,
    show_seconds: false,
    keep_awake: true,
  };

  function setArc(circleEl, pct) {
    const clamped = Math.min(100, Math.max(0, Number(pct) || 0));
    const offset = ARC_CIRCUMFERENCE * (1 - clamped / 100);
    circleEl.style.strokeDashoffset = offset.toFixed(2);
  }

  // Mesmos limites do Alerta Térmico do painel: vermelho no limite, amarelo 10 °C antes.
  function tempLevel(temp, limit) {
    if (typeof temp !== "number") return "";
    if (temp >= limit) return "critical";
    if (temp >= limit - 10) return "hot";
    return "";
  }

  function applyTempClass(node, temp, limit) {
    node.classList.remove("hot", "critical");
    const level = tempLevel(temp, limit);
    if (level) node.classList.add(level);
  }

  function escapeHtml(text) {
    return String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  function alertLimits() {
    return {
      cpu: Number(config.alert_cpu_temp ?? 85),
      gpu: Number(config.alert_gpu_temp ?? 82),
      hotspot: Number(config.alert_gpu_hotspot ?? 95),
      disk: Number(config.alert_disk_temp ?? 70),
    };
  }

  function drawSparkline(canvas, data, accentColor, maxVal = 100) {
    if (!canvas || canvas.offsetWidth === 0 || canvas.offsetHeight === 0) return;
    const dpr = el.body.classList.contains("has-bg-video")
      ? 1
      : Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.offsetWidth * dpr);
    const h = Math.floor(canvas.offsetHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    // Subtle horizontal grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 1;
    for (let g = 1; g <= 3; g++) {
      const gy = Math.round((h * g) / 4);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    const padY = 4 * dpr;
    const plotH = Math.max(4, h - padY * 2);
    const stepX = w / (data.length - 1);
    const topScale = Math.max(1, maxVal);

    // Area fill
    ctx.beginPath();
    data.forEach((v, idx) => {
      const x = idx * stepX;
      const y = h - padY - (Math.min(topScale, Math.max(0, v)) / topScale) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, accentColor + "55");
    grad.addColorStop(1, accentColor + "05");
    ctx.fillStyle = grad;
    ctx.fill();

    // Glowing line
    ctx.beginPath();
    data.forEach((v, idx) => {
      const x = idx * stepX;
      const y = h - padY - (Math.min(topScale, Math.max(0, v)) / topScale) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();
  }

  function redrawAllCharts() {
    const accent = config.accent_color || "#00f0ff";
    const secondary = config.secondary_color || "#fcee0a";
    drawSparkline(el.chartCpu, history.cpu, accent, 100);
    drawSparkline(el.chartGpu, history.gpu, accent, 100);
    drawSparkline(el.chartRam, history.ram, accent, 100);
    const maxFt = Math.max(25, ...history.frametime) * 1.15;
    drawSparkline(el.chartFrametime, history.frametime, secondary, maxFt);
    miniWidgetEls.forEach((info) => {
      if (info.style === "chart" && info.canvasEl) {
        const hKey = info.meta.hist || "cpu";
        const series = history[hKey] || history.cpu;
        const clr = (info.blk.props && info.blk.props.accent) || accent;
        drawSparkline(info.canvasEl, series, clr, info.meta.max || 100);
      }
    });
  }

  const DECK_ICONS = {
    mic: '<svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg>',
    clip: '<svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg>',
    audio: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1c0-3.87 3.13-7 7-7s7 3.13 7 7v1h-4v8h4c1.1 0 2-.9 2-2v-7a9 9 0 0 0-9-9z"/></svg>',
    cpu: '<svg viewBox="0 0 24 24"><path d="M9 3v2H7c-1.1 0-2 .9-2 2v2H3v2h2v2H3v2h2v2c0 1.1.9 2 2 2h2v2h2v-2h2v2h2v-2h2c1.1 0 2-.9 2-2v-2h2v-2h-2v-2h2V9h-2V7c0-1.1-.9-2-2-2h-2V3h-2v2h-2V3H9zm0 6h6v6H9V9z"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg>',
    discord: '<svg viewBox="0 0 24 24"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.3 18.3 0 0 0-5.6 0L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a20 20 0 0 0 6 3l1.3-2.1a13 13 0 0 1-2-.9l.5-.4a14.2 14.2 0 0 0 12 0l.5.4a13 13 0 0 1-2 .9l1.3 2.1a20 20 0 0 0 6-3c.5-5.2-.8-9.7-3.5-13.8zM8.5 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
    spotify: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.8.8 0 0 1-1.1.3c-3-1.8-6.7-2.2-11.1-1.2a.8.8 0 1 1-.3-1.5c4.8-1.1 9-.6 12.2 1.4.4.2.5.7.3 1zm1.2-2.7a1 1 0 0 1-1.3.3c-3.4-2.1-8.5-2.7-12.5-1.5a1 1 0 1 1-.6-1.9c4.6-1.4 10.3-.7 14.1 1.7.5.3.6.9.3 1.4zm.1-2.8C13.9 8.5 7.3 8.3 3.5 9.4a1.2 1.2 0 1 1-.7-2.2c4.4-1.3 11.7-1.1 16.3 1.6a1.2 1.2 0 0 1-1.2 2.1z"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm4-3a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
    target: '<svg viewBox="0 0 24 24"><path d="M12 2v2.07A8.01 8.01 0 0 1 19.93 11H22v2h-2.07A8.01 8.01 0 0 1 13 19.93V22h-2v-2.07A8.01 8.01 0 0 1 4.07 13H2v-2h2.07A8.01 8.01 0 0 1 11 4.07V2h1zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
    browser: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.9 9h-3.1a15.3 15.3 0 0 0-1.4-5 8 8 0 0 1 4.5 5zM12 4c.8 1.2 1.5 3 1.9 5h-3.8c.4-2 1.1-3.8 1.9-5zM4.1 13h3.1c.2 1.8.7 3.6 1.4 5a8 8 0 0 1-4.5-5zm3.1-2H4.1a8 8 0 0 1 4.5-5c-.7 1.4-1.2 3.2-1.4 5zM12 20c-.8-1.2-1.5-3-1.9-5h3.8c-.4 2-1.1 3.8-1.9 5zm2.2-7H9.8a13.3 13.3 0 0 1 0-2h4.4a13.3 13.3 0 0 1 0 2zm1.2 5c.7-1.4 1.2-3.2 1.4-5h3.1a8 8 0 0 1-4.5 5z"/></svg>',
    rec: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>',
    terminal: '<svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-12.6 11.4L6 14l2.6-2.6L6 8.8l1.4-1.4 4 4-4 4zm10.6.6h-6v-2h6v2z"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M13 3h-2v10h2V3zm4.8 2.2l-1.4 1.4A6.96 6.96 0 0 1 19 12c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-2.16.98-4.09 2.52-5.37L6.1 5.2A8.96 8.96 0 0 0 3 12a9 9 0 1 0 18 0c0-2.74-1.23-5.18-3.2-6.8z"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
  };

  function renderDeckButtons(buttons) {
    if (!el.deckGrid) return;
    const list = Array.isArray(buttons) && buttons.length ? buttons : [];
    const sig = JSON.stringify(list);
    if (sig === lastDeckSig) return;
    lastDeckSig = sig;
    el.deckGrid.innerHTML = "";
    list.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "deck-btn";
      btn.dataset.deckAction = b.action || "";
      btn.dataset.deckValue = b.value || "";
      btn.dataset.deckLabel = b.label || "AÇÃO";
      const iconHtml = b.custom_icon
        ? `<span class="deck-custom-icon" style="-webkit-mask-image:url('${b.custom_icon}');mask-image:url('${b.custom_icon}');"></span>`
        : (DECK_ICONS[b.icon] || DECK_ICONS.bolt);
      btn.innerHTML = `${iconHtml}<span>${b.label || "AÇÃO"}</span>`;
      btn.addEventListener("pointerdown", (e) => {
        if (!IS_PREVIEW) e.stopPropagation();
      });
      btn.addEventListener("click", (e) => {
        if (IS_PREVIEW) return;
        e.stopPropagation();
        fetch("/api/deck/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: b.action, value: b.value || "" }),
        }).catch(() => { });
      });
      el.deckGrid.appendChild(btn);
    });
  }

  function isNightTime(startStr, endStr) {
    const parseMin = (s, def) => {
      const m = String(s || "").match(/^(\d{1,2}):(\d{2})$/);
      return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : def;
    };
    const start = parseMin(startStr, 23 * 60);
    const end = parseMin(endStr, 7 * 60);
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    return start <= end ? (cur >= start && cur < end) : (cur >= start || cur < end);
  }

  // --- Tema demo (/?demo) ---------------------------------------------------
  const DEMO_SENSORS_PER_PAGE = 20; // grade 5 x 4

  function demoBlock(type, x, y, w, h, extra) {
    return Object.assign({ id: `demo-${type}-${x}-${y}`, type, x, y, w, h }, extra || {});
  }

  function demoSensorGroup(entry) {
    const kind = String(entry.id || "").split("/")[1] || "";
    if (kind.includes("cpu")) return "CPU";
    if (kind.startsWith("gpu")) return "GPU";
    if (kind === "lpc") return "PLACA-MÃE";
    return entry.group || "Sensor"; // discos: o modelo identifica qual é
  }

  function buildDemoPages(catalog) {
    const header = () => demoBlock("clock", 1, 1, 98, 7.5);
    const pages = [
      {
        id: "demo-hw", name: "Hardware", blocks: [
          header(),
          demoBlock("fps", 1, 9.5, 98, 10),
          demoBlock("cpu", 1, 21, 32.3, 38),
          demoBlock("gpu", 33.85, 21, 32.3, 38),
          demoBlock("ram", 66.7, 21, 32.3, 38),
          demoBlock("disk", 1, 60.5, 60, 18),
          demoBlock("net", 62, 60.5, 37, 18),
          demoBlock("frametime", 1, 80, 32, 15.5),
          demoBlock("procs", 34, 80, 32, 15.5),
          demoBlock("powerfans", 67, 80, 32, 15.5),
        ],
      },
    ];

    // Todos os mini-blocos, alternando os quatro estilos.
    const styles = ["gauge", "value", "chart", "bar"];
    const minis = Object.keys(MINI_METRIC_META).map((metric, i) => {
      const row = Math.floor(i / 4), col = i % 4;
      return demoBlock("widget", +(1 + col * 24.6).toFixed(2), +(9.5 + row * 21.6).toFixed(2), 23.9, 20.6, {
        metric, style: styles[(i + row) % 4], label: MINI_METRIC_META[metric].label, props: {},
      });
    });
    pages.push({ id: "demo-mini", name: "Mini-blocos", blocks: [header(), ...minis] });

    pages.push({
      id: "demo-media", name: "Mídia & Deck", blocks: [
        header(),
        demoBlock("nowplaying", 1, 9.5, 49, 45),
        demoBlock("playback", 50.5, 9.5, 48.5, 21),
        demoBlock("volume", 50.5, 32, 48.5, 22.5),
        demoBlock("deck", 1, 56, 98, 39),
      ],
    });

    // Cada sensor que o PC expõe, 20 por tela, agrupados por peça.
    const rank = (e) => ["CPU", "GPU", "PLACA-MÃE"].indexOf(demoSensorGroup(e)) + 1 || 4;
    catalog = catalog.map((e, i) => [e, i])
      .sort((a, b) => rank(a[0]) - rank(b[0]) || String(a[0].group).localeCompare(String(b[0].group)) || a[1] - b[1])
      .map(([e]) => e);
    const total = Math.ceil(catalog.length / DEMO_SENSORS_PER_PAGE);
    for (let pg = 0; pg < total; pg++) {
      const chunk = catalog.slice(pg * DEMO_SENSORS_PER_PAGE, (pg + 1) * DEMO_SENSORS_PER_PAGE);
      const blocks = [header()];
      chunk.forEach((entry, i) => {
        const row = Math.floor(i / 5), col = i % 5;
        blocks.push(Object.assign(
          demoBlock("hwinfo", +(1 + col * 19.75).toFixed(2), +(9.5 + row * 21.6).toFixed(2), 19, 20.6),
          { id: `demo-s-${pg}-${i}`, sensor_id: entry.id, group: demoSensorGroup(entry), label: entry.label, unit: entry.unit || "" },
        ));
      });
      pages.push({ id: `demo-s${pg + 1}`, name: `S${pg + 1}`, blocks });
    }
    return pages;
  }

  function applyDemoOverrides(cfg) {
    cfg.studio_mode = true;
    cfg.studio_pages = buildDemoPages(demoCatalog);
    cfg.active_page = 0;
    cfg.show_charts = cfg.show_gauges = cfg.show_disk = cfg.show_fps = true;
    cfg.fps_auto_hide = false;
    cfg.auto_profiles = [];
  }

  function updateDemoSensorValues() {
    const byId = new Map(demoCatalog.map((e) => [e.id, e]));
    customSensorValEls.forEach((info) => {
      const entry = byId.get(info.sensorId);
      if (entry && info.numEl) info.numEl.textContent = entry.value == null ? "--" : fmtSensorValue(entry.value);
    });
  }

  async function refreshDemoCatalog() {
    try {
      const res = await fetch("/api/sensors", { cache: "no-store" });
      if (!res.ok) return;
      const list = await res.json();
      if (!Array.isArray(list)) return;
      const firstLoad = demoCatalog.length !== list.length;
      demoCatalog = list;
      if (firstLoad) applyConfig({});
      updateDemoSensorValues();
    } catch (_) { /* o app pode estar reiniciando: tenta de novo no próximo ciclo */ }
  }

  if (DEMO_MODE) {
    document.body.classList.add("demo-mode");
    refreshDemoCatalog();
    setInterval(refreshDemoCatalog, 2000);
  }

  // Casas decimais conforme a grandeza: 10501.98 MHz vira 10502, 64.75 °C vira 64.8.
  function fmtSensorValue(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return v;
    const abs = Math.abs(n);
    const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
    return String(Number(n.toFixed(digits)));
  }

  function getActiveStudioBlocks(cfg) {
    const pages = Array.isArray(cfg.studio_pages) ? cfg.studio_pages : [];
    if (pages.length > 0) {
      const idx = IS_PREVIEW
        ? Math.max(0, Math.min(pages.length - 1, Number(cfg.active_page || 0)))
        : Math.max(0, Math.min(pages.length - 1, localPageIdx));
      return pages[idx].blocks || [];
    }
    return cfg.studio_blocks || [];
  }

  function renderPageSwitcher(cfg) {
    if (!el.pageSwitcher) return;
    const pages = Array.isArray(cfg.studio_pages) ? cfg.studio_pages : [];
    if (!cfg.studio_mode || pages.length <= 1 || IS_PREVIEW) {
      el.pageSwitcher.style.display = "none";
      return;
    }
    localPageIdx = Math.max(0, Math.min(pages.length - 1, localPageIdx));
    el.pageSwitcher.style.display = "flex";
    el.pageSwitcher.innerHTML = "";
    pages.forEach((pg, i) => {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "page-pill" + (i === localPageIdx ? " active" : "");
      pill.textContent = pg.name || `Tela ${i + 1}`;
      pill.addEventListener("click", (e) => {
        e.stopPropagation();
        localPageIdx = i;
        lastStudioSig = "";
        renderStudioLayout(getActiveStudioBlocks(config));
        renderPageSwitcher(config);
      });
      el.pageSwitcher.appendChild(pill);
    });
  }

  function applyConfig(nextCfg, fromAutoProfile = false) {
    if (!fromAutoProfile) {
      baseConfigSnapshot = Object.assign({}, baseConfigSnapshot || {}, nextCfg || {});
      if (activeAutoProfileId) return; // keep auto-profile overlay active while in game
    }
    config = Object.assign({}, config, nextCfg || {});
    if (DEMO_MODE) applyDemoOverrides(config);
    const baseStyle = config.theme || "cyberpunk";
    el.body.setAttribute("data-theme", baseStyle);

    const root = document.documentElement.style;
    root.setProperty("--accent", config.accent_color || "#00f0ff");
    root.setProperty("--secondary", config.secondary_color || "#fcee0a");
    root.setProperty("--bg", config.bg_color || "#050608");
    const fontScale = Math.max(70, Math.min(160, Number(config.font_scale ?? 100))) / 100;
    root.setProperty("--font-scale", fontScale.toFixed(2));
    const cardAlpha = Math.max(0, Math.min(95, Number(config.card_opacity ?? 35))) / 100;
    root.setProperty("--card-alpha", cardAlpha.toFixed(2));

    // Background image or looping video + opacity + blur
    const bgUrl = config.bg_image || "";
    const bgOpNum = Math.max(0, Math.min(100, Number(config.bg_opacity ?? 55))) / 100;
    const bgOp = String(bgOpNum);
    const blurPx = Math.max(0, Math.min(16, Number(config.bg_blur ?? 0)));
    const bgBlur = blurPx > 0 ? `blur(${blurPx}px)` : "none";
    if (bgUrl && /\.(mp4|webm)(\?.*)?$/i.test(bgUrl)) {
      el.body.classList.add("has-bg-video");
      el.bgLayer.style.backgroundImage = "none";
      el.bgLayer.style.opacity = "0";
      if (el.bgVignette) {
        const dim = Math.max(0, Math.min(0.95, 1 - bgOpNum));
        el.bgVignette.style.background = `rgba(4, 6, 12, ${dim.toFixed(2)})`;
      }
      if (el.bgVideo) {
        el.bgVideo.muted = true;
        el.bgVideo.defaultMuted = true;
        el.bgVideo.loop = true;
        el.bgVideo.playsInline = true;
        el.bgVideo.style.display = "block";
        el.bgVideo.style.opacity = "1";
        el.bgVideo.style.filter = "none";
        const tryPlayBg = () => {
          el.bgVideo.muted = true;
          const p = el.bgVideo.play();
          if (p && p.then) {
            p.catch(() => {
              if (!IS_PREVIEW && el.autoProfilePill) {
                el.autoProfilePill.textContent = "▶ TOQUE PARA RODAR VÍDEO";
                el.autoProfilePill.style.display = "block";
                el.autoProfilePill.style.pointerEvents = "auto";
                el.autoProfilePill.style.cursor = "pointer";
                el.autoProfilePill.onclick = () => {
                  el.bgVideo.muted = true;
                  el.bgVideo.play().then(() => {
                    el.autoProfilePill.style.display = "none";
                  }).catch(() => { });
                };
              }
            });
          }
        };
        if (el.bgVideo.getAttribute("src") !== bgUrl) {
          el.bgVideo.setAttribute("src", bgUrl);
          el.bgVideo.oncanplay = tryPlayBg;
          el.bgVideo.onplaying = () => {
            if (!activeAutoProfileId && el.autoProfilePill) {
              el.autoProfilePill.style.display = "none";
            }
          };
          el.bgVideo.load();
        }
        tryPlayBg();
      }
    } else if (bgUrl) {
      el.body.classList.remove("has-bg-video");
      if (el.bgVignette) el.bgVignette.style.background = "";
      if (el.bgVideo) {
        el.bgVideo.pause();
        el.bgVideo.style.display = "none";
      }
      el.bgLayer.style.backgroundImage = `url("${bgUrl}")`;
      el.bgLayer.style.opacity = bgOp;
      el.bgLayer.style.filter = bgBlur;
    } else {
      el.body.classList.remove("has-bg-video");
      if (el.bgVignette) el.bgVignette.style.background = "";
      if (el.bgVideo) {
        el.bgVideo.pause();
        el.bgVideo.style.display = "none";
      }
      el.bgLayer.style.backgroundImage = "none";
      el.bgLayer.style.opacity = "0";
    }

    el.body.classList.toggle("hide-charts", config.show_charts === false);
    el.body.classList.toggle("hide-gauges", config.show_gauges === false);
    el.body.classList.toggle("hide-disk", config.show_disk === false);
    el.body.classList.toggle("hide-fps", config.show_fps === false);

    renderDeckButtons(config.deck_buttons);

    if (config.studio_mode) {
      renderStudioLayout(getActiveStudioBlocks(config));
    } else if (el.body.classList.contains("studio-mode")) {
      restoreClassicLayout();
    }
    renderPageSwitcher(config);

    const titleInfo = THEME_TITLES[baseStyle] || THEME_TITLES.cyberpunk;
    el.brandTitle.textContent = (config.brand_title && config.brand_title.trim()) || titleInfo.title;
    el.brandSub.textContent = titleInfo.sub;

    el.cpuLabel.textContent = config.cpu_label || "CPU";
    el.gpuLabel.textContent = config.gpu_label || "GPU";
    el.ramLabel.textContent = config.ram_label || "RAM";

    let brightness = Math.max(15, Math.min(100, Number(config.brightness ?? 100)));
    if (config.night_mode_enabled && isNightTime(config.night_start, config.night_end)) {
      brightness = Math.max(15, Math.min(100, Number(config.night_brightness ?? 35)));
    }
    el.brightnessMask.style.opacity = ((100 - brightness) / 100).toFixed(2);

    const rot = Number(config.rotation || 0);
    if (rot === 90 || rot === 270) {
      el.stage.style.position = "fixed";
      el.stage.style.top = "50%";
      el.stage.style.left = "50%";
      el.stage.style.width = "100vh";
      el.stage.style.height = "100vw";
      el.stage.style.transform = `translate(-50%, -50%) rotate(${rot}deg)`;
    } else {
      el.stage.style.position = "relative";
      el.stage.style.top = "";
      el.stage.style.left = "";
      el.stage.style.width = "100vw";
      el.stage.style.height = "100vh";
      el.stage.style.transform = rot ? `rotate(${rot}deg)` : "";
    }

    el.clockBlock.style.display = config.show_clock === false ? "none" : "flex";

    const unit = config.net_unit === "Mbps" ? "Mbps" : "MB/s";
    el.netUnitDown.textContent = unit;
    el.netUnitUp.textContent = unit;

    requestAnimationFrame(redrawAllCharts);
  }

  function setGaugeText(numEl, pct) {
    const text = String(pct);
    numEl.textContent = text;
    const center = numEl.parentElement;
    if (center) {
      center.dataset.digits = String(text.length);
    }
  }

  function renderMetrics(m) {
    if (!m) return;

    // Clock & uptime
    el.clockTime.textContent = config.show_seconds ? (m.clock_hms || "--:--:--") : (m.clock_hm || "--:--");
    el.clockDate.textContent = m.date || "";
    if (m.uptime) el.uptime.textContent = m.uptime;

    const lim = alertLimits();
    const fmtW = (w) => (typeof w === "number" ? `${Math.round(w)} W` : "-- W");

    // CPU
    const cpu = m.cpu || {};
    const cpuPct = Math.round(cpu.usage ?? 0);
    setGaugeText(el.cpuUsage, cpuPct);
    if (el.cpuPower) el.cpuPower.textContent = fmtW(cpu.power_w);
    el.cpuBar.style.width = `${Math.min(100, Math.max(0, cpuPct))}%`;
    setArc(el.cpuArc, cpuPct);
    el.cpuTemp.textContent = typeof cpu.temp === "number" ? `${Math.round(cpu.temp)}°C` : "--°C";
    applyTempClass(el.cpuTemp, cpu.temp, lim.cpu);
    el.cpuFreq.textContent = typeof cpu.freq_ghz === "number" ? `${cpu.freq_ghz.toFixed(1)} GHz` : "-- GHz";
    if (cpu.cores || cpu.threads) {
      el.cpuCores.textContent = `${cpu.cores}C/${cpu.threads}T`;
    }

    // GPU
    const gpu = m.gpu || {};
    const gpuPct = Math.round(gpu.usage ?? 0);
    setGaugeText(el.gpuUsage, gpuPct);
    el.gpuBar.style.width = `${Math.min(100, Math.max(0, gpuPct))}%`;
    setArc(el.gpuArc, gpuPct);
    el.gpuTemp.textContent = typeof gpu.temp === "number" ? `${Math.round(gpu.temp)}°C` : "--°C";
    applyTempClass(el.gpuTemp, gpu.temp, lim.gpu);
    if (el.gpuTempSub) {
      // Hot spot = ponto mais quente do chip; é ele que faz a GPU reduzir o clock.
      const parts = [];
      if (typeof gpu.hotspot_temp === "number") parts.push(`HS ${Math.round(gpu.hotspot_temp)}°`);
      if (typeof gpu.mem_temp === "number") parts.push(`MEM ${Math.round(gpu.mem_temp)}°`);
      el.gpuTempSub.textContent = parts.join(" · ");
      applyTempClass(el.gpuTempSub, gpu.hotspot_temp, lim.hotspot);
    }
    el.gpuVram.textContent = gpu.vram_used_mb ? `${gpu.vram_used_mb}M` : "-- M";
    el.gpuClock.textContent = gpu.clock_mhz ? `${gpu.clock_mhz} MHz` : "-- MHz";
    el.gpuPower.textContent = fmtW(gpu.power_w);

    // RAM
    const ram = m.ram || {};
    const ramPct = Math.round(ram.usage ?? 0);
    setGaugeText(el.ramUsage, ramPct);
    el.ramBar.style.width = `${Math.min(100, Math.max(0, ramPct))}%`;
    setArc(el.ramArc, ramPct);
    el.ramUsed.textContent = ram.used_mb ? `${ram.used_mb}M` : "-- M";
    el.ramUsedGb.textContent = typeof ram.used_gb === "number" ? `${ram.used_gb.toFixed(1)} GB` : "-- GB";
    el.ramTotal.textContent = typeof ram.total_gb === "number" ? `${ram.total_gb.toFixed(1)} GB` : "-- GB";
    if (typeof ram.total_gb === "number" && typeof ram.used_gb === "number") {
      el.ramFreeGb.textContent = `${Math.max(0, ram.total_gb - ram.used_gb).toFixed(1)} GB`;
    }

    // Disks (multi-drive selection)
    const disk = m.disk || {};
    el.diskIo.textContent = `R ${disk.read_mbs ?? 0} • W ${disk.write_mbs ?? 0} MB/s`;

    const allDisks = Array.isArray(m.disks) ? m.disks : [];
    const selected = Array.isArray(config.selected_disks) && config.selected_disks.length > 0
      ? config.selected_disks
      : (allDisks.length > 0 ? [allDisks[0].id] : []);
    const visibleDisks = allDisks.filter((d) => selected.includes(d.id));
    const renderList = visibleDisks.length > 0 ? visibleDisks : allDisks.slice(0, 1);

    const diskHtml = renderList
      .map((d) => {
        const pct = Math.min(100, Math.max(0, Math.round(d.usage ?? 0)));
        const usedG = Math.round(d.used_gb ?? 0);
        const totalG = Math.round(d.total_gb ?? 0);
        const temp = typeof d.temp === "number"
          ? `<span class="disk-entry-temp ${tempLevel(d.temp, lim.disk)}">${Math.round(d.temp)}°C</span>`
          : `<span class="disk-entry-temp"></span>`;
        return `
          <div class="disk-entry">
            <div class="disk-entry-top">
              <span class="disk-entry-id">${d.id}</span>
              <span class="disk-entry-gb">${usedG}/${totalG}G</span>
              ${temp}
              <span class="disk-entry-pct">${pct}%</span>
            </div>
            <div class="mini-bar-track">
              <div class="mini-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");
    if (el.diskList._lastHtml !== diskHtml) {
      el.diskList._lastHtml = diskHtml;
      el.diskList.innerHTML = diskHtml;
    }

    // FPS & Frametime (PresentMon)
    const fps = m.fps || {};
    const fpsActive = Boolean(fps.active);
    el.fpsStrip.classList.toggle("active", fpsActive);
    if (config.show_fps !== false) {
      const autoHidden = Boolean(config.fps_auto_hide) && !fpsActive && !IS_PREVIEW;
      el.body.classList.toggle("hide-fps", autoHidden);
    }
    const msText = fpsActive ? Number(fps.frametime_ms ?? 0).toFixed(1) : "--";
    el.fpsCur.textContent = fpsActive ? fps.current : "--";
    el.fpsMs.textContent = msText;
    if (el.fpsMsLeft) el.fpsMsLeft.textContent = msText;
    el.fpsMin.textContent = fpsActive ? fps.min : "--";
    el.fpsAvg.textContent = fpsActive ? fps.avg : "--";
    el.fpsMax.textContent = fpsActive ? fps.max : "--";
    el.fps1Low.textContent = fpsActive ? fps.low_1 : "--";
    el.fps01Low.textContent = fpsActive ? fps.low_01 : "--";
    if (el.fpsGame) {
      const gameName = fpsActive && fps.app ? String(fps.app).trim() : "";
      if (gameName) {
        el.fpsGame.textContent = `▶ ${gameName.toUpperCase()}`;
        el.fpsGame.style.display = "inline-block";
      } else {
        el.fpsGame.style.display = "none";
      }
    }

    // Sensores avulsos do Modo Estúdio
    if (!DEMO_MODE && m.custom_sensors && customSensorValEls.size > 0) {
      customSensorValEls.forEach((info) => {
        const reading = m.custom_sensors[info.sensorId];
        if (reading && info.numEl) {
          info.numEl.textContent = fmtSensorValue(reading.value);
          if (reading.unit && info.unitEl) info.unitEl.textContent = reading.unit;
        }
      });
    }

    // Now Playing (Windows SMTC + Album Art Thumbnail + Timeline + Volume %)
    const fmtSec = (s) => {
      const n = Math.max(0, Math.floor(Number(s) || 0));
      const mm = Math.floor(n / 60);
      const ss = n % 60;
      return `${mm}:${ss < 10 ? "0" : ""}${ss}`;
    };

    if (m.media && el.mediaTrack) {
      if (m.media.active) {
        if (el.mediaStatus) {
          el.mediaStatus.textContent = m.media.playing ? "♫ TOCANDO AGORA" : "❚❚ PAUSADO";
        }
        el.mediaTrack.textContent = m.media.title || "";
        if (el.mediaArtist) el.mediaArtist.textContent = m.media.artist || "";
        if (el.mediaThumb) {
          if (m.media.has_thumb && m.media.thumb_key) {
            if (m.media.thumb_key !== lastThumbKey) {
              lastThumbKey = m.media.thumb_key;
              el.mediaThumb.src = `/api/media/thumbnail?k=${encodeURIComponent(lastThumbKey)}`;
            }
            el.mediaThumb.style.display = "block";
          } else {
            lastThumbKey = "";
            el.mediaThumb.style.display = "none";
          }
        }
        if (el.mediaProgressWrap) {
          const dur = Number(m.media.duration_sec || 0);
          const pos = Number(m.media.position_sec || 0);
          if (dur > 0) {
            el.mediaProgressWrap.style.display = "flex";
            el.mediaTimeCur.textContent = fmtSec(pos);
            el.mediaTimeDur.textContent = fmtSec(dur);
            el.mediaProgressFill.style.width = `${Math.min(100, Math.max(0, (pos / dur) * 100)).toFixed(1)}%`;
          } else {
            el.mediaProgressWrap.style.display = "none";
          }
        }
      } else {
        if (el.mediaStatus) el.mediaStatus.textContent = "♫ ÁUDIO // MÍDIA";
        el.mediaTrack.textContent = "Nada reproduzindo";
        if (el.mediaArtist) el.mediaArtist.textContent = "";
        if (el.mediaThumb) {
          lastThumbKey = "";
          el.mediaThumb.style.display = "none";
        }
        if (el.mediaProgressWrap) el.mediaProgressWrap.style.display = "none";
      }

      // Live Windows Master Volume % + Mute + Mic Mute status
      if (typeof m.media.volume === "number") {
        if (el.volPct) el.volPct.textContent = m.media.muted ? "MUTE" : `${m.media.volume}%`;
        if (el.volSlider && !isDraggingVol) el.volSlider.value = String(m.media.volume);
      }
      if (el.btnVolMute) {
        el.btnVolMute.classList.toggle("muted-active", Boolean(m.media.muted));
      }
      if (el.deckGrid) {
        const micMuted = Boolean(m.media.mic_muted);
        el.deckGrid.querySelectorAll('[data-deck-action="mic_mute"]').forEach((btn) => {
          btn.classList.toggle("deck-alert", micMuted);
          const lbl = btn.querySelector("span");
          if (lbl) lbl.textContent = micMuted ? "MIC OFF" : (btn.dataset.deckLabel || "MIC");
        });
      }
    }

    // Top Processes (CPU / RAM)
    if (m.top_processes && el.procsList) {
      const rows = procsMode === "ram" ? (m.top_processes.by_ram || []) : (m.top_processes.by_cpu || []);
      el.procsList.innerHTML = rows
        .slice(0, 4)
        .map((p) => {
          const val = procsMode === "ram"
            ? (p.ram_mb >= 1024 ? `${(p.ram_mb / 1024).toFixed(1)} GB` : `${p.ram_mb} MB`)
            : `${Number(p.cpu || 0).toFixed(1)}%`;
          return `<div class="proc-row"><span class="proc-name">${p.name}</span><span class="proc-val">${val}</span></div>`;
        })
        .join("");
    }

    // Power (Watts) & Fans (RPM)
    if (m.power_fans && el.pfTotal) {
      const pf = m.power_fans;
      el.pfTotal.textContent = fmtW(pf.total_w);
      if (el.pfCpuW) el.pfCpuW.textContent = fmtW(pf.cpu_w);
      if (el.pfGpuW) el.pfGpuW.textContent = fmtW(pf.gpu_w);
      if (el.pfFansList) {
        const fans = Array.isArray(pf.fans) ? pf.fans : [];
        const names = config.fan_labels || {};
        el.pfFansList.innerHTML = fans.length
          ? fans.map((f) => `<span class="pf-fan-item">${escapeHtml(names[f.id] || f.label)}<strong>${f.rpm} RPM</strong></span>`).join("")
          : `<span class="pf-fan-item">Sem leitura de fans (abra como administrador)</span>`;
      }
    }

    // Thermal Overheat Visual Alert
    if (config.alert_enabled !== false) {
      const alerts = [];
      if (typeof cpu.temp === "number" && cpu.temp >= lim.cpu) alerts.push(`CPU ${Math.round(cpu.temp)}°C`);
      if (typeof gpu.temp === "number" && gpu.temp >= lim.gpu) alerts.push(`GPU ${Math.round(gpu.temp)}°C`);
      if (typeof gpu.hotspot_temp === "number" && gpu.hotspot_temp >= lim.hotspot) {
        alerts.push(`GPU HOT SPOT ${Math.round(gpu.hotspot_temp)}°C`);
      }
      allDisks.forEach((d) => {
        if (typeof d.temp === "number" && d.temp >= lim.disk) alerts.push(`${d.id} ${Math.round(d.temp)}°C`);
      });
      const isHot = alerts.length > 0;
      el.body.classList.toggle("thermal-overheat", isHot);
      if (el.thermalAlert) {
        el.thermalAlert.style.display = isHot ? "block" : "none";
        if (isHot) el.thermalAlert.textContent = `⚠ ALERTA TÉRMICO: ${alerts.join(" • ")}`;
      }
    } else {
      el.body.classList.remove("thermal-overheat");
      if (el.thermalAlert) el.thermalAlert.style.display = "none";
    }

    // Auto-Profile by running game (non-destructive overlay on Echo Show)
    if (!IS_PREVIEW && Array.isArray(config.auto_profiles) && config.auto_profiles.length > 0 && baseConfigSnapshot) {
      const curApp = fpsActive && fps.app ? String(fps.app).trim().toLowerCase() : "";
      const matched = curApp
        ? config.auto_profiles.find((r) => r.app && curApp.includes(String(r.app).trim().toLowerCase()))
        : null;
      if (matched) {
        const ruleKey = `${matched.app}|${matched.preset_id}|${matched.layout_id || ""}`;
        if (activeAutoProfileId !== ruleKey) {
          activeAutoProfileId = ruleKey;
          const overlay = Object.assign({}, baseConfigSnapshot);
          const themePreset = allThemesCache.find((t) => t.id === matched.preset_id);
          if (themePreset) {
            overlay.theme = themePreset.theme;
            overlay.brand_title = themePreset.brand_title;
            overlay.accent_color = themePreset.accent_color;
            overlay.secondary_color = themePreset.secondary_color;
            overlay.bg_color = themePreset.bg_color;
            overlay.bg_image = themePreset.bg_image;
            overlay.bg_opacity = themePreset.bg_opacity;
          }
          if (matched.layout_id && Array.isArray(baseConfigSnapshot.saved_layouts)) {
            const lay = baseConfigSnapshot.saved_layouts.find((l) => l.id === matched.layout_id);
            if (lay && Array.isArray(lay.blocks)) {
              overlay.studio_mode = true;
              overlay.studio_blocks = lay.blocks;
            }
          }
          applyConfig(overlay, true);
          if (el.autoProfilePill) {
            el.autoProfilePill.textContent = `🎮 AUTO: ${fps.app}`;
            el.autoProfilePill.style.display = "block";
          }
        }
      } else if (activeAutoProfileId) {
        activeAutoProfileId = null;
        if (el.autoProfilePill) el.autoProfilePill.style.display = "none";
        applyConfig(baseConfigSnapshot, true);
      }
    }

    // Night Mode Auto-Dim check
    if (config.night_mode_enabled) {
      const b = isNightTime(config.night_start, config.night_end)
        ? Math.max(15, Math.min(100, Number(config.night_brightness ?? 35)))
        : Math.max(15, Math.min(100, Number(config.brightness ?? 100)));
      el.brightnessMask.style.opacity = ((100 - b) / 100).toFixed(2);
    }

    // Network
    const net = m.net || {};
    if (config.net_unit === "Mbps") {
      el.netDown.textContent = Number(net.down_mbps ?? 0).toFixed(1);
      el.netUp.textContent = Number(net.up_mbps ?? 0).toFixed(1);
    } else {
      el.netDown.textContent = Number(net.down_mbs ?? 0).toFixed(1);
      el.netUp.textContent = Number(net.up_mbs ?? 0).toFixed(1);
    }
    if (el.netBox && el.netPing) {
      const pingOn = Boolean(String(config.ping_host || "").trim());
      el.netBox.classList.toggle("has-ping", pingOn);
      const ms = net.ping_ms;
      el.netPing.textContent = typeof ms === "number" ? String(ms) : "--";
      // Até 60 ms é bom para jogar; acima de 120 ms já se sente o atraso.
      el.netPing.classList.toggle("hot", typeof ms === "number" && ms > 60 && ms <= 120);
      el.netPing.classList.toggle("critical", typeof ms !== "number" || ms > 120);
    }

    // Update rolling sparklines
    history.cpu.push(cpuPct);
    if (history.cpu.length > HISTORY_LEN) history.cpu.shift();
    history.gpu.push(gpuPct);
    if (history.gpu.length > HISTORY_LEN) history.gpu.shift();
    history.ram.push(ramPct);
    if (history.ram.length > HISTORY_LEN) history.ram.shift();
    history.cpu_temp.push(typeof cpu.temp === "number" ? cpu.temp : 0);
    if (history.cpu_temp.length > HISTORY_LEN) history.cpu_temp.shift();
    history.gpu_temp.push(typeof gpu.temp === "number" ? gpu.temp : 0);
    if (history.gpu_temp.length > HISTORY_LEN) history.gpu_temp.shift();
    history.frametime.push(fpsActive ? Number(fps.frametime_ms ?? 0) : 0);
    if (history.frametime.length > HISTORY_LEN) history.frametime.shift();
    const pfm = m.power_fans || {};
    const pushHist = (key, v) => {
      history[key].push(typeof v === "number" ? v : 0);
      if (history[key].length > HISTORY_LEN) history[key].shift();
    };
    pushHist("cpu_power", cpu.power_w);
    pushHist("gpu_power", gpu.power_w);
    pushHist("gpu_hotspot", gpu.hotspot_temp);
    pushHist("total_power", pfm.total_w);
    pushHist("ping", (m.net || {}).ping_ms);

    // Update Modular Mini-Widgets (CPU / GPU / RAM individual pieces)
    if (miniWidgetEls.size > 0) {
      const vramUsedGb = gpu.vram_used_mb ? (gpu.vram_used_mb / 1024) : 0;
      const vramTotGb = gpu.vram_total_mb ? (gpu.vram_total_mb / 1024) : 0;
      const vramPct = vramTotGb > 0 ? Math.round((vramUsedGb / vramTotGb) * 100) : 0;
      const numMetric = (v, unit, max) => ({
        disp: typeof v === "number" ? `${Math.round(v)}` : "--",
        unit,
        pct: typeof v === "number" ? Math.min(100, (v / max) * 100) : 0,
      });
      const metricMap = {
        cpu_usage: { disp: `${cpuPct}`, unit: "%", pct: cpuPct },
        cpu_temp: { disp: typeof cpu.temp === "number" ? `${Math.round(cpu.temp)}` : "--", unit: "°C", pct: typeof cpu.temp === "number" ? Math.min(100, cpu.temp) : 0 },
        cpu_freq: { disp: typeof cpu.freq_ghz === "number" ? cpu.freq_ghz.toFixed(1) : "--", unit: "GHz", pct: typeof cpu.freq_ghz === "number" ? Math.min(100, (cpu.freq_ghz / 5.5) * 100) : 0 },
        gpu_usage: { disp: `${gpuPct}`, unit: "%", pct: gpuPct },
        gpu_temp: { disp: typeof gpu.temp === "number" ? `${Math.round(gpu.temp)}` : "--", unit: "°C", pct: typeof gpu.temp === "number" ? Math.min(100, gpu.temp) : 0 },
        gpu_vram: { disp: vramUsedGb ? vramUsedGb.toFixed(1) : "--", unit: "GB", pct: vramPct },
        gpu_clock: { disp: gpu.clock_mhz ? `${gpu.clock_mhz}` : "--", unit: "MHz", pct: gpu.clock_mhz ? Math.min(100, (gpu.clock_mhz / 2800) * 100) : 0 },
        gpu_power: { disp: typeof gpu.power_w === "number" ? `${Math.round(gpu.power_w)}` : "--", unit: "W", pct: typeof gpu.power_w === "number" ? Math.min(100, (gpu.power_w / 300) * 100) : 0 },
        ram_usage: { disp: `${ramPct}`, unit: "%", pct: ramPct },
        ram_gb: { disp: typeof ram.used_gb === "number" ? ram.used_gb.toFixed(1) : "--", unit: "GB", pct: ramPct },
        cpu_power: numMetric(cpu.power_w, "W", 200),
        gpu_hotspot: numMetric(gpu.hotspot_temp, "°C", 110),
        gpu_mem_temp: numMetric(gpu.mem_temp, "°C", 110),
        gpu_fan: {
          disp: typeof gpu.fan_rpm === "number" ? `${gpu.fan_rpm}` : "--",
          unit: "RPM",
          pct: typeof gpu.fan_pct === "number" ? gpu.fan_pct : 0,
        },
        total_power: numMetric(pfm.total_w, "W", 650),
        ping: numMetric((m.net || {}).ping_ms, "ms", 150),
      };

      miniWidgetEls.forEach((info) => {
        const mv = metricMap[info.blk.metric] || metricMap.cpu_usage;
        if (info.style === "gauge") {
          if (info.valEl) info.valEl.textContent = `${mv.disp}${mv.unit}`;
          if (info.arcEl) setArc(info.arcEl, mv.pct);
        } else if (info.style === "bar") {
          if (info.valEl) info.valEl.textContent = `${mv.disp}${mv.unit}`;
          if (info.fillEl) {
            const p = Math.min(100, Math.max(0, Math.round(mv.pct)));
            info.fillEl.style.width = `${p}%`;
            info.fillEl.style.setProperty("--bar-pct", `${p}%`);
          }
        } else if (info.style === "chart") {
          if (info.valEl) info.valEl.textContent = `${mv.disp}${mv.unit}`;
        } else {
          if (info.valEl) info.valEl.textContent = mv.disp;
          if (info.unitEl) info.unitEl.textContent = mv.unit;
        }
      });
    }

    if (el.ftMin && el.ftMax) {
      const validFt = history.frametime.filter((v) => v > 0);
      if (fpsActive && validFt.length > 0) {
        el.ftMin.textContent = Math.min(...validFt).toFixed(1);
        el.ftMax.textContent = Math.max(...validFt).toFixed(1);
      } else {
        el.ftMin.textContent = "--";
        el.ftMax.textContent = "--";
      }
    }
    redrawAllCharts();
  }

  function setOnline(online) {
    el.wsStatus.classList.toggle("offline", !online);
    el.wsText.textContent = online ? "LIVE" : "OFFLINE";
  }

  function updateKeepAwakeBtn() {
    const on = window.KeepAwake && window.KeepAwake.isEnabled();
    el.btnKeepAwake.classList.toggle("active", Boolean(on));
    el.keepAwakeText.textContent = on ? "AWAKE ON" : "TOQUE AWAKE";
  }

  if (window.KeepAwake && window.KeepAwake.onChange) {
    window.KeepAwake.onChange(updateKeepAwakeBtn);
  }

  el.btnKeepAwake.addEventListener("click", async () => {
    if (!window.KeepAwake) return;
    if (window.KeepAwake.isEnabled()) window.KeepAwake.disable();
    else await window.KeepAwake.enable();
    updateKeepAwakeBtn();
  });

  el.btnFullscreen.addEventListener("click", () => {
    const docEl = document.documentElement;
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => { });
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => { });
    }
  });

  // Keep trying to arm KeepAwake & resume muted background videos on any tap in Silk
  ["pointerdown", "touchstart", "click"].forEach((ev) => {
    document.addEventListener(ev, async () => {
      if (config.keep_awake && window.KeepAwake && !window.KeepAwake.isEnabled()) {
        await window.KeepAwake.enable();
        updateKeepAwakeBtn();
      }
      if (el.bgVideo && el.bgVideo.style.display !== "none" && el.bgVideo.paused) {
        el.bgVideo.muted = true;
        el.bgVideo.play().catch(() => { });
      }
      document.querySelectorAll(".avatar-block-inner video").forEach((v) => {
        if (v.paused) {
          v.muted = true;
          v.play().catch(() => { });
        }
      });
    });
  });

  let activeWs = null;
  function sendViewport() {
    if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;
    try {
      activeWs.send(
        JSON.stringify({
          type: "viewport",
          is_preview: IS_PREVIEW,
          width: window.innerWidth,
          height: window.innerHeight,
          screen_w: window.screen ? window.screen.width : window.innerWidth,
          screen_h: window.screen ? window.screen.height : window.innerHeight,
          dpr: window.devicePixelRatio || 1,
          ua: navigator.userAgent || "",
        })
      );
    } catch (_e) { }
  }

  window.addEventListener("resize", () => {
    redrawAllCharts();
    sendViewport();
  });

  let reconnectMs = 1000;
  function connectWS() {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws/metrics`);
    activeWs = ws;

    ws.onopen = () => {
      reconnectMs = 1000;
      setOnline(true);
      sendViewport();
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === "config") applyConfig(msg.data);
        else if (msg.type === "metrics") renderMetrics(msg.data);
      } catch (_err) { }
    };

    ws.onclose = () => {
      setOnline(false);
      setTimeout(connectWS, reconnectMs);
      reconnectMs = Math.min(reconnectMs * 1.5, 6000);
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch (_e) { }
    };
  }

  let lastThumbKey = "";

  // Bind touch media & volume controls across both Playback & Volume blocks
  document.querySelectorAll("[data-media]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      if (!IS_PREVIEW) e.stopPropagation();
    });
    btn.addEventListener("click", (e) => {
      if (IS_PREVIEW) return;
      e.stopPropagation();
      const act = btn.dataset.media;
      fetch(`/api/media/${encodeURIComponent(act)}`, { method: "POST" }).catch(() => { });
    });
  });

  // Touch Volume Slider
  if (el.volSlider) {
    let volTimer = null;
    el.volSlider.addEventListener("pointerdown", (e) => {
      if (!IS_PREVIEW) {
        isDraggingVol = true;
        e.stopPropagation();
      }
    });
    el.volSlider.addEventListener("input", (e) => {
      if (IS_PREVIEW) return;
      e.stopPropagation();
      const val = Number(el.volSlider.value);
      if (el.volPct) el.volPct.textContent = `${val}%`;
      clearTimeout(volTimer);
      volTimer = setTimeout(() => {
        fetch(`/api/media/volume/${val}`, { method: "POST" }).catch(() => { });
      }, 60);
    });
    ["pointerup", "pointercancel", "change"].forEach((ev) => {
      el.volSlider.addEventListener(ev, () => {
        setTimeout(() => { isDraggingVol = false; }, 250);
      });
    });
  }

  // Top Processes CPU <-> RAM toggle
  if (el.btnProcsMode) {
    el.btnProcsMode.addEventListener("pointerdown", (e) => {
      if (!IS_PREVIEW) e.stopPropagation();
    });
    el.btnProcsMode.addEventListener("click", (e) => {
      if (IS_PREVIEW) return;
      e.stopPropagation();
      procsMode = procsMode === "cpu" ? "ram" : "cpu";
      el.btnProcsMode.textContent = procsMode.toUpperCase();
    });
  }

  // Horizontal Swipe Gesture for Multi-Page Studio Mode on Echo Show
  if (!IS_PREVIEW) {
    let touchStartX = 0;
    let touchStartY = 0;
    document.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    document.addEventListener("touchend", (e) => {
      const pages = Array.isArray(config.studio_pages) ? config.studio_pages : [];
      if (!config.studio_mode || pages.length <= 1 || !e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        localPageIdx = dx < 0
          ? (localPageIdx + 1) % pages.length
          : (localPageIdx - 1 + pages.length) % pages.length;
        lastStudioSig = "";
        renderStudioLayout(getActiveStudioBlocks(config));
        renderPageSwitcher(config);
      }
    }, { passive: true });
  }

  // Load theme catalog once for Auto-Profile by Game
  fetch("/api/themes", { cache: "no-store" })
    .then((r) => r.json())
    .then((list) => { if (Array.isArray(list)) allThemesCache = list; })
    .catch(() => { });

  if (IS_PREVIEW) {
    el.body.classList.add("is-preview");
    document.querySelector(".touch-actions").style.display = "none";
  }

  connectWS();
})();
