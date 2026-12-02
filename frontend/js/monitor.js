(function () {
  const ARC_CIRCUMFERENCE = 2 * Math.PI * 48; // r=48 -> 301.59
  const HISTORY_LEN = 45;

  const history = {
    cpu: Array(HISTORY_LEN).fill(0),
    gpu: Array(HISTORY_LEN).fill(0),
    ram: Array(HISTORY_LEN).fill(0),
    frametime: Array(HISTORY_LEN).fill(0),
  };

  const el = {
    body: document.body,
    bgLayer: document.getElementById("bg-layer"),
    bgVideo: document.getElementById("bg-video"),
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
    cpuLoadTxt: document.getElementById("cpu-load-txt"),
    cpuCores: document.getElementById("cpu-cores"),
    cpuArc: document.getElementById("cpu-arc"),
    cpuBar: document.getElementById("cpu-bar"),
    cpuLabel: document.getElementById("cpu-label"),
    chartCpu: document.getElementById("chart-cpu"),

    gpuTemp: document.getElementById("gpu-temp"),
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
  };

  const IS_PREVIEW = new URLSearchParams(location.search).get("preview") === "1";
  let lastStudioSig = "";
  let isDraggingStudio = false;
  const customSensorValEls = new Map();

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
    [el.nowPlayingBox, el.playbackBox, el.volumeBox].forEach((node) => {
      if (node && node.parentElement !== document.body) {
        document.body.appendChild(node);
      }
    });
    el.studioCanvas.innerHTML = "";
    customSensorValEls.clear();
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

      if (BUILTIN_WIDGET_MAP[blk.type]) {
        const node = BUILTIN_WIDGET_MAP[blk.type]();
        if (node) wrap.appendChild(node);
      } else if (blk.type === "hwinfo") {
        const card = document.createElement("div");
        card.className = "metric-card custom-sensor-card";
        card.innerHTML = `
          <div>
            <div class="custom-sensor-group">${blk.group || "HWiNFO"}</div>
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
          vid.src = mediaUrl;
          vid.autoplay = true;
          vid.loop = true;
          vid.muted = true;
          vid.playsInline = true;
          vid.setAttribute("playsinline", "");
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
        const del = document.createElement("button");
        del.className = "studio-del-btn";
        del.title = "Remover bloco";
        del.textContent = "×";
        del.addEventListener("pointerdown", (e) => e.stopPropagation());
        del.addEventListener("click", (e) => {
          e.stopPropagation();
          const next = (config.studio_blocks || []).filter((b) => b.id !== blk.id);
          config.studio_blocks = next;
          lastStudioSig = "";
          renderStudioLayout(next);
          window.parent.postMessage({ type: "studio_blocks_changed", blocks: next }, "*");
        });
        wrap.appendChild(del);

        const handle = document.createElement("div");
        handle.className = "studio-resize-handle";
        wrap.appendChild(handle);

        // Drag to move or resize
        wrap.addEventListener("pointerdown", (e) => {
          if (e.target === del) return;
          e.preventDefault();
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
            const updated = (config.studio_blocks || []).map((b) =>
              b.id === blk.id ? Object.assign({}, b, { x: blk.x, y: blk.y, w: blk.w, h: blk.h }) : b
            );
            config.studio_blocks = updated;
            lastStudioSig = JSON.stringify(updated);
            window.parent.postMessage({ type: "studio_blocks_changed", blocks: updated }, "*");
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

  function applyTempClass(node, temp) {
    node.classList.remove("hot", "critical");
    if (typeof temp !== "number") return;
    if (temp >= 85) node.classList.add("critical");
    else if (temp >= 72) node.classList.add("hot");
  }

  function drawSparkline(canvas, data, accentColor, maxVal = 100) {
    if (!canvas || canvas.offsetWidth === 0 || canvas.offsetHeight === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
  }

  function applyConfig(nextCfg) {
    config = Object.assign({}, config, nextCfg || {});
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
    const bgOp = String(Math.max(0, Math.min(100, Number(config.bg_opacity ?? 55))) / 100);
    const bgBlur = `blur(${Math.max(0, Math.min(16, Number(config.bg_blur ?? 0)))}px)`;
    if (bgUrl && /\.(mp4|webm)(\?.*)?$/i.test(bgUrl)) {
      el.bgLayer.style.backgroundImage = "none";
      el.bgLayer.style.opacity = "0";
      if (el.bgVideo) {
        if (el.bgVideo.getAttribute("src") !== bgUrl) {
          el.bgVideo.setAttribute("src", bgUrl);
        }
        el.bgVideo.style.display = "block";
        el.bgVideo.style.opacity = bgOp;
        el.bgVideo.style.filter = bgBlur;
        el.bgVideo.play().catch(() => { });
      }
    } else if (bgUrl) {
      if (el.bgVideo) {
        el.bgVideo.pause();
        el.bgVideo.style.display = "none";
      }
      el.bgLayer.style.backgroundImage = `url("${bgUrl}")`;
      el.bgLayer.style.opacity = bgOp;
      el.bgLayer.style.filter = bgBlur;
    } else {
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

    if (config.studio_mode) {
      renderStudioLayout(config.studio_blocks);
    } else if (el.body.classList.contains("studio-mode")) {
      restoreClassicLayout();
    }

    const titleInfo = THEME_TITLES[baseStyle] || THEME_TITLES.cyberpunk;
    el.brandTitle.textContent = (config.brand_title && config.brand_title.trim()) || titleInfo.title;
    el.brandSub.textContent = titleInfo.sub;

    el.cpuLabel.textContent = config.cpu_label || "CPU";
    el.gpuLabel.textContent = config.gpu_label || "GPU";
    el.ramLabel.textContent = config.ram_label || "RAM";

    const brightness = Math.max(15, Math.min(100, Number(config.brightness ?? 100)));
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

  function renderMetrics(m) {
    if (!m) return;

    // Clock & uptime
    el.clockTime.textContent = config.show_seconds ? (m.clock_hms || "--:--:--") : (m.clock_hm || "--:--");
    el.clockDate.textContent = m.date || "";
    if (m.uptime) el.uptime.textContent = m.uptime;

    // CPU
    const cpu = m.cpu || {};
    const cpuPct = Math.round(cpu.usage ?? 0);
    el.cpuUsage.textContent = cpuPct;
    el.cpuLoadTxt.textContent = `${cpuPct}%`;
    el.cpuBar.style.width = `${Math.min(100, Math.max(0, cpuPct))}%`;
    setArc(el.cpuArc, cpuPct);
    el.cpuTemp.textContent = typeof cpu.temp === "number" ? `${Math.round(cpu.temp)}°C` : "--°C";
    applyTempClass(el.cpuTemp, cpu.temp);
    el.cpuFreq.textContent = typeof cpu.freq_ghz === "number" ? `${cpu.freq_ghz.toFixed(1)} GHz` : "-- GHz";
    if (cpu.cores || cpu.threads) {
      el.cpuCores.textContent = `${cpu.cores}C / ${cpu.threads}T`;
    }

    // GPU
    const gpu = m.gpu || {};
    const gpuPct = Math.round(gpu.usage ?? 0);
    el.gpuUsage.textContent = gpuPct;
    el.gpuBar.style.width = `${Math.min(100, Math.max(0, gpuPct))}%`;
    setArc(el.gpuArc, gpuPct);
    el.gpuTemp.textContent = typeof gpu.temp === "number" ? `${Math.round(gpu.temp)}°C` : "--°C";
    applyTempClass(el.gpuTemp, gpu.temp);
    el.gpuVram.textContent = gpu.vram_used_mb ? `${gpu.vram_used_mb}M` : "-- M";
    el.gpuClock.textContent = gpu.clock_mhz ? `${gpu.clock_mhz} MHz` : "-- MHz";
    el.gpuPower.textContent = typeof gpu.power_w === "number" ? `${Math.round(gpu.power_w)} W` : "-- W";

    // RAM
    const ram = m.ram || {};
    const ramPct = Math.round(ram.usage ?? 0);
    el.ramUsage.textContent = ramPct;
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

    el.diskList.innerHTML = renderList
      .map((d) => {
        const pct = Math.min(100, Math.max(0, Math.round(d.usage ?? 0)));
        const usedG = Math.round(d.used_gb ?? 0);
        const totalG = Math.round(d.total_gb ?? 0);
        return `
          <div class="disk-entry">
            <div class="disk-entry-top">
              <span class="disk-entry-id">${d.id}</span>
              <span class="disk-entry-gb">${usedG}/${totalG}G</span>
              <span class="disk-entry-pct">${pct}%</span>
            </div>
            <div class="mini-bar-track">
              <div class="mini-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    // FPS & Frametime (RTSS / HWiNFO)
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

    // Custom HWiNFO sensors in Studio Mode
    if (m.custom_sensors && customSensorValEls.size > 0) {
      customSensorValEls.forEach((info) => {
        const reading = m.custom_sensors[info.sensorId];
        if (reading && info.numEl) {
          info.numEl.textContent = reading.value;
          if (reading.unit && info.unitEl) info.unitEl.textContent = reading.unit;
        }
      });
    }

    // Now Playing (Windows SMTC + Album Art Thumbnail)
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
      } else {
        if (el.mediaStatus) el.mediaStatus.textContent = "♫ ÁUDIO // MÍDIA";
        el.mediaTrack.textContent = "Nada reproduzindo";
        if (el.mediaArtist) el.mediaArtist.textContent = "";
        if (el.mediaThumb) {
          lastThumbKey = "";
          el.mediaThumb.style.display = "none";
        }
      }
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

    // Update rolling sparklines
    history.cpu.push(cpuPct);
    if (history.cpu.length > HISTORY_LEN) history.cpu.shift();
    history.gpu.push(gpuPct);
    if (history.gpu.length > HISTORY_LEN) history.gpu.shift();
    history.ram.push(ramPct);
    if (history.ram.length > HISTORY_LEN) history.ram.shift();
    history.frametime.push(fpsActive ? Number(fps.frametime_ms ?? 0) : 0);
    if (history.frametime.length > HISTORY_LEN) history.frametime.shift();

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

  // Keep trying to arm KeepAwake on any tap until Silk confirms media playback
  ["pointerdown", "touchstart", "click"].forEach((ev) => {
    document.addEventListener(ev, async () => {
      if (config.keep_awake && window.KeepAwake && !window.KeepAwake.isEnabled()) {
        await window.KeepAwake.enable();
        updateKeepAwakeBtn();
      }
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

  if (IS_PREVIEW) {
    document.querySelector(".touch-actions").style.display = "none";
  }

  connectWS();
})();
