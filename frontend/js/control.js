(function () {
  const els = {
    echoUrl: document.getElementById("echo-url"),
    btnCopyUrl: document.getElementById("btn-copy-url"),
    badgeClients: document.getElementById("badge-clients"),
    badgeGpu: document.getElementById("badge-gpu"),
    badgeCpu: document.getElementById("badge-cpu"),
    badgeFps: document.getElementById("badge-fps"),
    badgeAdmin: document.getElementById("badge-admin"),
    themeGrid: document.getElementById("theme-grid"),
    themeCatTabs: document.getElementById("theme-cat-tabs"),
    themeCount: document.getElementById("theme-count"),

    bgGrid: document.getElementById("bg-grid"),
    bgUploadInput: document.getElementById("bg-upload-input"),
    cfgBgOpacity: document.getElementById("cfg-bg-opacity"),
    bgOpacityVal: document.getElementById("bg-opacity-val"),
    cfgBgBlur: document.getElementById("cfg-bg-blur"),
    bgBlurVal: document.getElementById("bg-blur-val"),
    cfgCardOpacity: document.getElementById("cfg-card-opacity"),
    cardOpacityVal: document.getElementById("card-opacity-val"),

    cfgTheme: document.getElementById("cfg-theme"),
    cfgBrandTitle: document.getElementById("cfg-brand-title"),
    cfgAccent: document.getElementById("cfg-accent"),
    cfgSecondary: document.getElementById("cfg-secondary"),
    cfgBg: document.getElementById("cfg-bg"),
    newThemeCategory: document.getElementById("new-theme-category"),
    newThemeName: document.getElementById("new-theme-name"),
    btnSaveTheme: document.getElementById("btn-save-theme"),
    btnAutoColors: document.getElementById("btn-auto-colors"),

    cfgCpuLabel: document.getElementById("cfg-cpu-label"),
    cfgGpuLabel: document.getElementById("cfg-gpu-label"),
    cfgRotation: document.getElementById("cfg-rotation"),
    cfgRefresh: document.getElementById("cfg-refresh"),
    cfgNetUnit: document.getElementById("cfg-net-unit"),
    cfgBrightness: document.getElementById("cfg-brightness"),
    brightnessVal: document.getElementById("brightness-val"),
    cfgFontScale: document.getElementById("cfg-font-scale"),
    fontScaleVal: document.getElementById("font-scale-val"),
    cfgShowGauges: document.getElementById("cfg-show-gauges"),
    cfgShowCharts: document.getElementById("cfg-show-charts"),
    cfgShowDisk: document.getElementById("cfg-show-disk"),
    cfgShowFps: document.getElementById("cfg-show-fps"),
    cfgFpsAutoHide: document.getElementById("cfg-fps-auto-hide"),
    cfgDemoFps: document.getElementById("cfg-demo-fps"),
    diskSelector: document.getElementById("disk-selector"),
    cfgShowClock: document.getElementById("cfg-show-clock"),
    cfgShowSeconds: document.getElementById("cfg-show-seconds"),
    cfgKeepAwake: document.getElementById("cfg-keep-awake"),

    cfgStudioMode: document.getElementById("cfg-studio-mode"),
    studioTools: document.getElementById("studio-tools"),
    studioAddStd: document.getElementById("studio-add-std"),
    studioAvatarInput: document.getElementById("studio-avatar-input"),
    studioAvatarFramed: document.getElementById("studio-avatar-framed"),
    sensorSearch: document.getElementById("sensor-search"),
    sensorSelect: document.getElementById("sensor-select"),
    btnAddSensor: document.getElementById("btn-add-sensor"),
    btnRefreshSensors: document.getElementById("btn-refresh-sensors"),
    btnResetStudio: document.getElementById("btn-reset-studio"),

    studioPageTabs: document.getElementById("studio-page-tabs"),
    newPageName: document.getElementById("new-page-name"),
    btnAddPage: document.getElementById("btn-add-page"),
    btnDelPage: document.getElementById("btn-del-page"),
    layoutNameInput: document.getElementById("layout-name-input"),
    btnSaveLayout: document.getElementById("btn-save-layout"),
    savedLayoutsList: document.getElementById("saved-layouts-list"),

    cfgAlertEnabled: document.getElementById("cfg-alert-enabled"),
    cfgAlertCpu: document.getElementById("cfg-alert-cpu"),
    cfgAlertGpu: document.getElementById("cfg-alert-gpu"),
    cfgAlertHotspot: document.getElementById("cfg-alert-hotspot"),
    cfgAlertDisk: document.getElementById("cfg-alert-disk"),
    cfgPingHost: document.getElementById("cfg-ping-host"),
    fanNames: document.getElementById("fan-names"),
    cfgNightEnabled: document.getElementById("cfg-night-enabled"),
    cfgNightStart: document.getElementById("cfg-night-start"),
    cfgNightEnd: document.getElementById("cfg-night-end"),
    cfgNightBrightness: document.getElementById("cfg-night-brightness"),
    nightBrightnessVal: document.getElementById("night-brightness-val"),

    apAppInput: document.getElementById("ap-app-input"),
    apThemeSelect: document.getElementById("ap-theme-select"),
    apLayoutSelect: document.getElementById("ap-layout-select"),
    btnAddAp: document.getElementById("btn-add-ap"),
    apRulesList: document.getElementById("ap-rules-list"),

    deckBtnList: document.getElementById("deck-btn-list"),
    deckNewLabel: document.getElementById("deck-new-label"),
    deckNewAction: document.getElementById("deck-new-action"),
    deckNewValue: document.getElementById("deck-new-value"),
    deckIconPicker: document.getElementById("deck-icon-picker"),
    deckIconUpload: document.getElementById("deck-icon-upload"),
    deckCustomIconLabel: document.getElementById("deck-custom-icon-label"),
    btnAddDeck: document.getElementById("btn-add-deck"),

    btnCafe: document.getElementById("btn-cafe"),
    cafeModal: document.getElementById("cafe-modal"),
    cafeClose: document.getElementById("cafe-close"),
    cafePixInput: document.getElementById("cafe-pix-input"),
    cafeCopyBtn: document.getElementById("cafe-copy-btn"),

    mwMetricSelect: document.getElementById("mw-metric-select"),
    mwStyleSelect: document.getElementById("mw-style-select"),
    btnAddMiniWidget: document.getElementById("btn-add-miniwidget"),

    inspBlkName: document.getElementById("insp-blk-name"),
    inspEmptyHint: document.getElementById("insp-empty-hint"),
    inspControls: document.getElementById("insp-controls"),
    inspUseAccent: document.getElementById("insp-use-accent"),
    inspAccent: document.getElementById("insp-accent"),
    inspUseSecondary: document.getElementById("insp-use-secondary"),
    inspSecondary: document.getElementById("insp-secondary"),
    inspOpacity: document.getElementById("insp-opacity"),
    inspOpacityVal: document.getElementById("insp-opacity-val"),
    inspFont: document.getElementById("insp-font"),
    inspFontVal: document.getElementById("insp-font-val"),
    inspTitleWrap: document.getElementById("insp-title-wrap"),
    inspTitle: document.getElementById("insp-title"),
    inspNoBorder: document.getElementById("insp-no-border"),
    inspCardParts: document.getElementById("insp-card-parts"),
    inspShowHead: document.getElementById("insp-show-head"),
    inspShowGauge: document.getElementById("insp-show-gauge"),
    inspShowHero: document.getElementById("insp-show-hero"),
    inspShowMini: document.getElementById("insp-show-mini"),
    inspShowChart: document.getElementById("insp-show-chart"),
    inspShowBar: document.getElementById("insp-show-bar"),
    btnInspReset: document.getElementById("btn-insp-reset"),

    deviceSwitcher: document.getElementById("device-switcher"),
    btnEchoReal: document.getElementById("btn-echo-real"),
    previewStage: document.getElementById("preview-stage"),
    echoBezel: document.getElementById("echo-bezel"),
    previewFrame: document.getElementById("preview-frame"),
    toast: document.getElementById("toast"),
  };

  let currentConfig = {};
  let themes = [];
  let activeCategory = "Todos";
  let backgrounds = [];
  let availableDisks = [];
  let sensorCatalog = [];
  let lastDiskKey = "";
  let lastFanKey = "";

  const DEFAULT_STUDIO_BLOCKS = [
    { id: "blk-header", type: "clock", x: 2, y: 2, w: 96, h: 11 },
    { id: "blk-fps", type: "fps", x: 2, y: 15, w: 66, h: 10 },
    { id: "blk-ft", type: "frametime", x: 70, y: 15, w: 28, h: 10 },
    { id: "blk-cpu", type: "cpu", x: 2, y: 27, w: 31, h: 54 },
    { id: "blk-gpu", type: "gpu", x: 34.5, y: 27, w: 31, h: 54 },
    { id: "blk-ram", type: "ram", x: 67, y: 27, w: 31, h: 54 },
    { id: "blk-disk", type: "disk", x: 2, y: 83, w: 58, h: 14 },
    { id: "blk-net", type: "net", x: 62, y: 83, w: 36, h: 14 },
  ];
  let previewTargetW = 960;
  let previewTargetH = 600;
  let saveTimer = null;

  // --- Abas do painel (a aba aberta fica guardada neste navegador) ---
  const TAB_KEY = "control.activeTab";
  const tabButtons = Array.from(document.querySelectorAll(".panel-tab"));
  const tabPanes = Array.from(document.querySelectorAll(".tab-pane"));
  let activeTab = "sensors";

  function showTab(name, loadLive = true) {
    if (!tabPanes.some((pane) => pane.dataset.pane === name)) name = "sensors";
    activeTab = name;
    tabButtons.forEach((btn) => {
      const on = btn.dataset.tab === name;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    tabPanes.forEach((pane) => {
      pane.hidden = pane.dataset.pane !== name;
    });
    try {
      localStorage.setItem(TAB_KEY, name);
    } catch (_err) {}
    if (loadLive && name === "sensors") refreshSensorLive();
  }

  tabButtons.forEach((btn) => btn.addEventListener("click", () => showTab(btn.dataset.tab)));

  function escapeHtml(text) {
    return String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  // --- Leituras ao vivo na aba Sensores: mostra o que está chegando e o que falta ---
  function liveRow(label, value, state) {
    return `<div class="live-row ${state}"><span class="live-label">${label}</span><span class="live-val">${value}</span></div>`;
  }

  function liveChips(items) {
    return `<div class="live-chips">${items
      .map((it) => `<span class="live-chip ${it.ok ? "" : "missing"}">${it.text}</span>`)
      .join("")}</div>`;
  }

  function renderSensorLive(m) {
    const box = document.getElementById("sensor-live");
    if (!box || !m) return;
    const num = (v) => typeof v === "number";
    const r = (v) => Math.round(v);
    const join = (parts) => parts.filter(Boolean).join(" · ");
    const rows = [];

    const cpu = m.cpu || {};
    rows.push(liveRow(
      "CPU",
      num(cpu.temp)
        ? join([`${r(cpu.temp)}°C`, num(cpu.power_w) && `${r(cpu.power_w)} W`, num(cpu.freq_ghz) && `${cpu.freq_ghz.toFixed(2)} GHz`])
        : "sem temperatura nem watts",
      num(cpu.temp) ? "ok" : "missing",
    ));

    const gpu = m.gpu || {};
    rows.push(liveRow(
      "GPU",
      num(gpu.temp)
        ? join([
          `${r(gpu.temp)}°C`,
          num(gpu.hotspot_temp) && `HS ${r(gpu.hotspot_temp)}°`,
          num(gpu.mem_temp) && `MEM ${r(gpu.mem_temp)}°`,
          num(gpu.power_w) && `${r(gpu.power_w)} W`,
        ])
        : "sem leitura",
      num(gpu.temp) ? "ok" : "missing",
    ));

    const fps = m.fps || {};
    const pmOn = Boolean((m.sources || {}).presentmon);
    rows.push(liveRow(
      "FPS",
      fps.active ? `${escapeHtml(fps.app)} · ${fps.current} FPS` : (pmOn ? "aguardando um jogo em primeiro plano" : "desligado (precisa de administrador)"),
      fps.active || pmOn ? "ok" : "missing",
    ));

    const pingHost = String(currentConfig.ping_host || "").trim();
    const ping = (m.net || {}).ping_ms;
    rows.push(liveRow(
      "Ping",
      !pingHost ? "desligado" : (num(ping) ? `${ping} ms (${escapeHtml(pingHost)})` : `sem resposta de ${escapeHtml(pingHost)}`),
      !pingHost ? "off" : (num(ping) ? "ok" : "missing"),
    ));

    const disks = Array.isArray(m.disks) ? m.disks : [];
    let html = rows.join("");
    if (disks.length) {
      html += `<div class="live-group">SSDs / HDs</div>` + liveChips(disks.map((d) => ({
        text: `${escapeHtml(d.id)} ${num(d.temp) ? `${r(d.temp)}°C` : "sem temp."}`,
        ok: num(d.temp),
      })));
    }
    const fans = ((m.power_fans || {}).fans) || [];
    const names = currentConfig.fan_labels || {};
    html += `<div class="live-group">Fans</div>` + (fans.length
      ? liveChips(fans.map((f) => ({ text: `${escapeHtml(names[f.id] || f.label)} ${f.rpm} RPM`, ok: true })))
      : liveChips([{ text: "nenhum fan lido", ok: false }]));
    box.innerHTML = html;
  }

  async function refreshSensorLive() {
    if (activeTab !== "sensors") return;
    try {
      const res = await fetch("/api/metrics");
      renderSensorLive(await res.json());
    } catch (_err) {}
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(els.toast._t);
    els.toast._t = setTimeout(() => els.toast.classList.remove("show"), 2200);
  }

  function resizePreview() {
    const stageRect = els.previewStage.getBoundingClientRect();
    const availW = Math.max(200, stageRect.width - 72);
    const availH = Math.max(200, stageRect.height - 72);
    const scale = Math.min(availW / previewTargetW, availH / previewTargetH, 1);

    const renderedW = Math.round(previewTargetW * scale);
    const renderedH = Math.round(previewTargetH * scale);

    els.echoBezel.style.width = `${renderedW + 28}px`;
    els.echoBezel.style.height = `${renderedH + 28}px`;
    els.previewFrame.style.width = `${previewTargetW}px`;
    els.previewFrame.style.height = `${previewTargetH}px`;
    els.previewFrame.style.transform = `scale(${scale})`;
  }

  function syncFormFromConfig(cfg) {
    currentConfig = Object.assign({}, cfg);
    els.cfgTheme.value = cfg.theme || "cyberpunk";
    els.cfgBrandTitle.value = cfg.brand_title || "";
    els.cfgAccent.value = cfg.accent_color || "#00f0ff";
    els.cfgSecondary.value = cfg.secondary_color || "#fcee0a";
    els.cfgBg.value = cfg.bg_color || "#050608";
    els.cfgBgOpacity.value = String(cfg.bg_opacity ?? 55);
    els.bgOpacityVal.textContent = `${cfg.bg_opacity ?? 55}%`;
    els.cfgBgBlur.value = String(cfg.bg_blur ?? 0);
    els.bgBlurVal.textContent = `${cfg.bg_blur ?? 0}px`;
    els.cfgCardOpacity.value = String(cfg.card_opacity ?? 35);
    els.cardOpacityVal.textContent = `${cfg.card_opacity ?? 35}%`;

    els.cfgCpuLabel.value = cfg.cpu_label || "CPU";
    els.cfgGpuLabel.value = cfg.gpu_label || "GPU";
    els.cfgRotation.value = String(cfg.rotation || 0);
    els.cfgRefresh.value = String(cfg.refresh_ms || 1000);
    els.cfgNetUnit.value = cfg.net_unit || "MB/s";
    els.cfgBrightness.value = String(cfg.brightness ?? 100);
    els.brightnessVal.textContent = `${cfg.brightness ?? 100}%`;
    els.cfgFontScale.value = String(cfg.font_scale ?? 100);
    els.fontScaleVal.textContent = `${cfg.font_scale ?? 100}%`;

    els.cfgShowGauges.checked = cfg.show_gauges !== false;
    els.cfgShowCharts.checked = cfg.show_charts !== false;
    els.cfgShowDisk.checked = cfg.show_disk !== false;
    els.cfgShowFps.checked = cfg.show_fps !== false;
    els.cfgFpsAutoHide.checked = Boolean(cfg.fps_auto_hide);
    els.cfgDemoFps.checked = Boolean(cfg.demo_fps);
    els.cfgShowClock.checked = cfg.show_clock !== false;
    els.cfgShowSeconds.checked = Boolean(cfg.show_seconds);
    els.cfgKeepAwake.checked = cfg.keep_awake !== false;
    els.cfgStudioMode.checked = Boolean(cfg.studio_mode);
    els.studioTools.classList.toggle("disabled", !els.cfgStudioMode.checked);

    if (els.cfgAlertEnabled) els.cfgAlertEnabled.checked = cfg.alert_enabled !== false;
    if (els.cfgAlertCpu) els.cfgAlertCpu.value = String(cfg.alert_cpu_temp ?? 85);
    if (els.cfgAlertGpu) els.cfgAlertGpu.value = String(cfg.alert_gpu_temp ?? 82);
    if (els.cfgAlertHotspot) els.cfgAlertHotspot.value = String(cfg.alert_gpu_hotspot ?? 95);
    if (els.cfgAlertDisk) els.cfgAlertDisk.value = String(cfg.alert_disk_temp ?? 70);
    if (els.cfgPingHost) els.cfgPingHost.value = cfg.ping_host ?? "";
    if (els.cfgNightEnabled) els.cfgNightEnabled.checked = Boolean(cfg.night_mode_enabled);
    if (els.cfgNightStart) els.cfgNightStart.value = cfg.night_start || "23:00";
    if (els.cfgNightEnd) els.cfgNightEnd.value = cfg.night_end || "07:00";
    if (els.cfgNightBrightness) {
      els.cfgNightBrightness.value = String(cfg.night_brightness ?? 35);
      els.nightBrightnessVal.textContent = `${cfg.night_brightness ?? 35}%`;
    }
    renderStudioPages();
    renderSavedLayouts();
    renderAutoProfiles();
    renderDeckEditor();
  }

  function readConfigFromForm() {
    return Object.assign({}, currentConfig, {
      theme: els.cfgTheme.value,
      brand_title: els.cfgBrandTitle.value,
      accent_color: els.cfgAccent.value,
      secondary_color: els.cfgSecondary.value,
      bg_color: els.cfgBg.value,
      bg_opacity: Number(els.cfgBgOpacity.value),
      bg_blur: Number(els.cfgBgBlur.value),
      card_opacity: Number(els.cfgCardOpacity.value),
      cpu_label: els.cfgCpuLabel.value,
      gpu_label: els.cfgGpuLabel.value,
      rotation: Number(els.cfgRotation.value),
      refresh_ms: Number(els.cfgRefresh.value),
      net_unit: els.cfgNetUnit.value,
      brightness: Number(els.cfgBrightness.value),
      font_scale: Number(els.cfgFontScale.value),
      show_gauges: els.cfgShowGauges.checked,
      show_charts: els.cfgShowCharts.checked,
      show_disk: els.cfgShowDisk.checked,
      show_fps: els.cfgShowFps.checked,
      fps_auto_hide: els.cfgFpsAutoHide.checked,
      demo_fps: els.cfgDemoFps.checked,
      show_clock: els.cfgShowClock.checked,
      show_seconds: els.cfgShowSeconds.checked,
      keep_awake: els.cfgKeepAwake.checked,
      studio_mode: els.cfgStudioMode.checked,
      studio_blocks: Array.isArray(currentConfig.studio_blocks) && currentConfig.studio_blocks.length > 0
        ? currentConfig.studio_blocks
        : DEFAULT_STUDIO_BLOCKS.map((b) => Object.assign({}, b)),
      alert_enabled: els.cfgAlertEnabled ? els.cfgAlertEnabled.checked : true,
      alert_cpu_temp: els.cfgAlertCpu ? Number(els.cfgAlertCpu.value || 85) : 85,
      alert_gpu_temp: els.cfgAlertGpu ? Number(els.cfgAlertGpu.value || 82) : 82,
      alert_gpu_hotspot: els.cfgAlertHotspot ? Number(els.cfgAlertHotspot.value || 95) : 95,
      alert_disk_temp: els.cfgAlertDisk ? Number(els.cfgAlertDisk.value || 70) : 70,
      ping_host: els.cfgPingHost ? els.cfgPingHost.value.trim() : "1.1.1.1",
      night_mode_enabled: els.cfgNightEnabled ? els.cfgNightEnabled.checked : false,
      night_start: els.cfgNightStart ? els.cfgNightStart.value : "23:00",
      night_end: els.cfgNightEnd ? els.cfgNightEnd.value : "07:00",
      night_brightness: els.cfgNightBrightness ? Number(els.cfgNightBrightness.value || 35) : 35,
    });
  }

  function pushConfigDebounced(immediate = false) {
    clearTimeout(saveTimer);
    const send = async () => {
      const payload = readConfigFromForm();
      currentConfig = payload;
      try {
        await fetch("/api/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch (_err) {}
    };
    if (immediate) send();
    else saveTimer = setTimeout(send, 120);
  }

  function renderBackgrounds() {
    els.bgGrid.innerHTML = "";

    // Option: No Background
    const noneEl = document.createElement("div");
    noneEl.className = "bg-thumb" + (!currentConfig.bg_image ? " active" : "");
    noneEl.innerHTML = `<span>Sem Fundo (Cor Sólida)</span>`;
    noneEl.addEventListener("click", () => {
      currentConfig.bg_image = "";
      renderBackgrounds();
      pushConfigDebounced(true);
    });
    els.bgGrid.appendChild(noneEl);

    backgrounds.forEach((bg) => {
      const item = document.createElement("div");
      item.className = "bg-thumb" + (currentConfig.bg_image === bg.url ? " active" : "");
      if (/\.(mp4|webm)(\?.*)?$/i.test(bg.url)) {
        item.innerHTML = `<video src="${bg.url}#t=1" muted playsinline preload="metadata" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;"></video><span>▶ ${bg.name}</span>`;
      } else {
        item.style.backgroundImage = `url("${bg.url}")`;
        item.innerHTML = `<span>${bg.name}</span>`;
      }
      item.addEventListener("click", () => {
        currentConfig.bg_image = bg.url;
        if (Number(els.cfgBgOpacity.value) < 15) {
          els.cfgBgOpacity.value = "55";
          els.bgOpacityVal.textContent = "55%";
        }
        renderBackgrounds();
        pushConfigDebounced(true);
      });
      els.bgGrid.appendChild(item);
    });
  }

  function renderThemes() {
    els.themeCount.textContent = `${themes.length} temas`;

    // Build ordered category list
    const categories = [];
    themes.forEach((t) => {
      const cat = t.category || (t.builtin ? "Padrão" : "Meus Temas");
      if (!categories.includes(cat)) categories.push(cat);
    });
    if (activeCategory !== "Todos" && !categories.includes(activeCategory)) {
      activeCategory = "Todos";
    }

    // Category filter tabs
    if (els.themeCatTabs) {
      els.themeCatTabs.innerHTML = "";
      ["Todos", ...categories].forEach((cat) => {
        const tab = document.createElement("button");
        tab.className = "cat-tab" + (activeCategory === cat ? " active" : "");
        tab.textContent = cat;
        tab.addEventListener("click", () => {
          activeCategory = cat;
          renderThemes();
        });
        els.themeCatTabs.appendChild(tab);
      });
    }

    // Render grouped sections
    els.themeGrid.innerHTML = "";
    const visibleCats = activeCategory === "Todos" ? categories : [activeCategory];

    visibleCats.forEach((cat) => {
      const groupItems = themes.filter((t) => (t.category || (t.builtin ? "Padrão" : "Meus Temas")) === cat);
      if (groupItems.length === 0) return;

      const section = document.createElement("div");
      section.innerHTML = `
        <div class="theme-group-title">
          <span>${cat}</span>
          <span>${groupItems.length}</span>
        </div>
      `;
      const grid = document.createElement("div");
      grid.className = "theme-grid";

      groupItems.forEach((t) => {
        const btn = document.createElement("div");
        btn.className = "theme-item" + (currentConfig.preset_id === t.id ? " active" : "");
        btn.innerHTML = `
          <div class="theme-swatches">
            <span class="swatch" style="background:${t.bg_color}"></span>
            <span class="swatch" style="background:${t.accent_color}"></span>
            <span class="swatch" style="background:${t.secondary_color}"></span>
          </div>
          <span class="theme-name">${t.name}</span>
        `;
        btn.addEventListener("click", () => {
          currentConfig.preset_id = t.id;
          syncFormFromConfig(
            Object.assign({}, currentConfig, {
              preset_id: t.id,
              theme: t.theme,
              brand_title: t.brand_title,
              accent_color: t.accent_color,
              secondary_color: t.secondary_color,
              bg_color: t.bg_color,
              bg_image: t.bg_image !== undefined ? t.bg_image : currentConfig.bg_image,
              bg_opacity: t.bg_opacity !== undefined ? t.bg_opacity : currentConfig.bg_opacity,
            })
          );
          renderThemes();
          renderBackgrounds();
          pushConfigDebounced(true);
          showToast(`Tema "${t.name}" aplicado!`);
        });

        if (!t.builtin) {
          const del = document.createElement("button");
          del.className = "theme-del";
          del.title = "Excluir tema";
          del.textContent = "×";
          del.addEventListener("click", async (e) => {
            e.stopPropagation();
            await fetch(`/api/themes/${encodeURIComponent(t.id)}`, { method: "DELETE" });
            await loadThemes();
            showToast(`Tema "${t.name}" removido`);
          });
          btn.appendChild(del);
        }

        grid.appendChild(btn);
      });

      section.appendChild(grid);
      els.themeGrid.appendChild(section);
    });
  }

  async function loadThemes() {
    const res = await fetch("/api/themes");
    themes = await res.json();
    renderThemes();
    populateAutoProfileThemes();
    renderAutoProfiles();
  }

  async function loadBackgrounds() {
    const res = await fetch("/api/backgrounds");
    backgrounds = await res.json();
    renderBackgrounds();
  }

  async function refreshInfo() {
    try {
      const res = await fetch("/api/info");
      const info = await res.json();
      els.echoUrl.textContent = info.monitor_url;
      const demoEl = document.getElementById("demo-url");
      if (demoEl && info.monitor_url) demoEl.textContent = `${info.monitor_url.replace(/\/$/, "")}/?demo`;
      const verEl = document.getElementById("app-version");
      if (verEl && info.version) verEl.textContent = info.version;
      const ghEl = document.getElementById("github-link");
      if (ghEl && info.github_url) ghEl.href = info.github_url;
      els.badgeClients.textContent = `Telas: ${info.connected_clients}`;
      els.badgeClients.classList.toggle("ok", info.connected_clients > 0);

      const src = info.sources || {};
      const badge = (el, label, ok, okText = "OK", offText = "OFF") => {
        el.textContent = `${label}: ${ok ? okText : offText}`;
        el.classList.toggle("ok", Boolean(ok));
      };
      badge(els.badgeGpu, "GPU", src.gpu, "OK", "SEM LEITURA");
      const noDriver = info.is_admin && info.pawnio_installed === false;
      badge(els.badgeCpu, "CPU", src.embedded_sensors, "OK", noDriver ? "SEM DRIVER" : "SEM LEITURA");
      badge(els.badgeFps, "FPS", src.presentmon, "ATIVO");
      badge(els.badgeAdmin, "Admin", info.is_admin, "SIM", "NÃO");

      const hint = document.getElementById("sensor-hint");
      if (hint) {
        if (!info.is_admin) {
          hint.textContent = "Abra o app como administrador (aceite o aviso do Windows ao iniciar) para ver temperatura e watts da CPU, fans, SSDs e FPS.";
        } else if (noDriver) {
          hint.textContent = "O driver PawnIO não está instalado, então a CPU e os fans ficam sem leitura. Feche o app pela bandeja e abra de novo: ele instala o driver sozinho.";
        } else {
          hint.textContent = "Os sensores são lidos pelo próprio app: nenhum programa extra precisa ficar aberto.";
        }
      }

      if (Array.isArray(info.fans)) {
        const key = info.fans.map((f) => f.id).join(",");
        if (key !== lastFanKey) {
          lastFanKey = key;
          renderFanNames(info.fans);
        }
      }

      if (Array.isArray(info.disks) && info.disks.length > 0) {
        const key = info.disks.map((d) => d.id).join(",");
        if (key !== lastDiskKey) {
          lastDiskKey = key;
          availableDisks = info.disks;
          renderDiskSelector();
        }
      }
      if (info.client_viewport && els.btnEchoReal) {
        const vw = info.client_viewport.width;
        const vh = info.client_viewport.height;
        const model = info.client_viewport.model || "Minha Echo";
        els.btnEchoReal.textContent = `● ${model} (${vw}×${vh})`;
        if (previewTargetW !== vw || previewTargetH !== vh) {
          previewTargetW = vw;
          previewTargetH = vh;
          resizePreview();
        }
      }
    } catch (_err) {}
  }

  function renderFanNames(fans) {
    if (!els.fanNames || fans.length === 0) return;
    const labels = currentConfig.fan_labels || {};
    els.fanNames.innerHTML = "";
    fans.forEach((f) => {
      const row = document.createElement("label");
      row.className = "fan-name-row";
      const tag = document.createElement("span");
      tag.textContent = `${f.label} · ${f.rpm} RPM`;
      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 24;
      input.placeholder = f.label;
      input.value = labels[f.id] || "";
      input.addEventListener("change", () => {
        const next = Object.assign({}, currentConfig.fan_labels || {});
        const name = input.value.trim();
        if (name) next[f.id] = name;
        else delete next[f.id];
        currentConfig.fan_labels = next;
        pushConfigDebounced(true);
      });
      row.appendChild(tag);
      row.appendChild(input);
      els.fanNames.appendChild(row);
    });
  }

  function renderDiskSelector() {
    if (!els.diskSelector) return;
    const selected = Array.isArray(currentConfig.selected_disks) && currentConfig.selected_disks.length > 0
      ? currentConfig.selected_disks
      : (availableDisks.length > 0 ? [availableDisks[0].id] : []);

    els.diskSelector.innerHTML = "";
    availableDisks.forEach((d) => {
      const label = document.createElement("label");
      label.className = "check-item";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = d.id;
      cb.checked = selected.includes(d.id);
      cb.addEventListener("change", () => {
        const checkedIds = Array.from(els.diskSelector.querySelectorAll("input:checked")).map((i) => i.value);
        currentConfig.selected_disks = checkedIds;
        pushConfigDebounced(true);
      });
      const span = document.createElement("span");
      span.textContent = `${d.id} (${Math.round(d.total_gb)} GB)`;
      label.appendChild(cb);
      label.appendChild(span);
      els.diskSelector.appendChild(label);
    });
  }

  // Upload custom wallpaper / GIF
  els.bgUploadInput.addEventListener("change", () => {
    const file = els.bgUploadInput.files && els.bgUploadInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch("/api/backgrounds/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, data: reader.result }),
      });
      if (res.ok) {
        const uploaded = await res.json();
        currentConfig.bg_image = uploaded.url;
        if (Number(els.cfgBgOpacity.value) < 15) {
          els.cfgBgOpacity.value = "55";
          els.bgOpacityVal.textContent = "55%";
        }
        await loadBackgrounds();
        pushConfigDebounced(true);
        showToast("Fundo enviado e aplicado!");
      } else {
        showToast("Erro ao enviar imagem (máx 12MB).");
      }
      els.bgUploadInput.value = "";
    };
    reader.readAsDataURL(file);
  });

  // Bind live form inputs
  [
    els.cfgTheme,
    els.cfgBrandTitle,
    els.cfgAccent,
    els.cfgSecondary,
    els.cfgBg,
    els.cfgCpuLabel,
    els.cfgGpuLabel,
    els.cfgRotation,
    els.cfgRefresh,
    els.cfgNetUnit,
    els.cfgShowGauges,
    els.cfgShowCharts,
    els.cfgShowDisk,
    els.cfgShowFps,
    els.cfgFpsAutoHide,
    els.cfgDemoFps,
    els.cfgShowClock,
    els.cfgShowSeconds,
    els.cfgKeepAwake,
  ].forEach((input) => {
    input.addEventListener("input", () => pushConfigDebounced(false));
    input.addEventListener("change", () => pushConfigDebounced(true));
  });

  // Studio Mode controls
  els.cfgStudioMode.addEventListener("change", () => {
    els.studioTools.classList.toggle("disabled", !els.cfgStudioMode.checked);
    pushConfigDebounced(true);
    showToast(els.cfgStudioMode.checked ? "Modo Estúdio ativado! Arraste os blocos no Preview." : "Voltando ao layout clássico.");
  });

  function ensureStudioBlocks() {
    const pages = Array.isArray(currentConfig.studio_pages) ? currentConfig.studio_pages : [];
    if (pages.length > 0) {
      const idx = Math.max(0, Math.min(pages.length - 1, Number(currentConfig.active_page || 0)));
      if (!Array.isArray(pages[idx].blocks)) pages[idx].blocks = [];
      currentConfig.studio_blocks = pages[idx].blocks;
      return pages[idx].blocks;
    }
    if (!Array.isArray(currentConfig.studio_blocks)) {
      currentConfig.studio_blocks = DEFAULT_STUDIO_BLOCKS.map((b) => Object.assign({}, b));
    }
    return currentConfig.studio_blocks;
  }

  els.studioAddStd.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.add;
      const blocks = ensureStudioBlocks();
      if (blocks.some((b) => b.type === type)) {
        showToast("Esse bloco já está na tela!");
        return;
      }
      const defaults = {
        cpu: { w: 30, h: 48 },
        gpu: { w: 30, h: 48 },
        ram: { w: 30, h: 48 },
        fps: { w: 66, h: 10 },
        frametime: { w: 28, h: 10 },
        disk: { w: 55, h: 15 },
        net: { w: 35, h: 14 },
        nowplaying: { w: 36, h: 20 },
        playback: { w: 26, h: 12 },
        volume: { w: 28, h: 16 },
        deck: { w: 42, h: 20 },
        procs: { w: 32, h: 24 },
        powerfans: { w: 32, h: 22 },
        clock: { w: 94, h: 11 },
      };
      const sz = defaults[type] || { w: 30, h: 30 };
      blocks.push({ id: `blk-${type}-${Date.now()}`, type, x: 4, y: 4, w: sz.w, h: sz.h });
      pushConfigDebounced(true);
      showToast(`Bloco ${type.toUpperCase()} adicionado!`);
    });
  });

  els.studioAvatarInput.addEventListener("change", () => {
    const file = els.studioAvatarInput.files && els.studioAvatarInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch("/api/backgrounds/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: `avatar-${file.name}`, data: reader.result }),
      });
      if (res.ok) {
        const up = await res.json();
        const blocks = ensureStudioBlocks();
        blocks.push({
          id: `blk-avatar-${Date.now()}`,
          type: "avatar",
          image_url: up.url,
          framed: Boolean(els.studioAvatarFramed.checked),
          x: 72,
          y: 18,
          w: 24,
          h: 46,
        });
        pushConfigDebounced(true);
        showToast("Avatar adicionado! Arraste e redimensione no Preview.");
      }
      els.studioAvatarInput.value = "";
    };
    reader.readAsDataURL(file);
  });

  function renderSensorSelect() {
    const q = (els.sensorSearch.value || "").trim().toLowerCase();
    const filtered = q
      ? sensorCatalog.filter((s) => `${s.group} ${s.label} ${s.unit}`.toLowerCase().includes(q))
      : sensorCatalog;
    els.sensorSelect.innerHTML = "";
    if (filtered.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = sensorCatalog.length === 0 ? "Nenhum sensor disponível" : "Nenhum sensor encontrado";
      els.sensorSelect.appendChild(opt);
      return;
    }
    filtered.slice(0, 150).forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `[${s.group}] ${s.label} (${s.value} ${s.unit})`;
      els.sensorSelect.appendChild(opt);
    });
  }

  async function loadSensorCatalog() {
    try {
      const res = await fetch("/api/sensors");
      sensorCatalog = await res.json();
      renderSensorSelect();
    } catch (_e) {}
  }

  els.sensorSearch.addEventListener("input", renderSensorSelect);
  els.btnRefreshSensors.addEventListener("click", async () => {
    await loadSensorCatalog();
    showToast(`${sensorCatalog.length} sensores carregados!`);
  });

  els.btnAddSensor.addEventListener("click", () => {
    const sid = els.sensorSelect.value;
    const item = sensorCatalog.find((s) => s.id === sid);
    if (!item) {
      showToast("Selecione um sensor primeiro!");
      return;
    }
    const blocks = ensureStudioBlocks();
    blocks.push({
      id: `blk-hw-${Date.now()}`,
      type: "hwinfo",
      sensor_id: item.id,
      group: item.group,
      label: item.label,
      unit: item.unit,
      x: 5,
      y: 5,
      w: 22,
      h: 16,
    });
    pushConfigDebounced(true);
    showToast(currentConfig.studio_mode
      ? `Sensor "${item.label}" adicionado!`
      : `Sensor "${item.label}" adicionado. Ative o Modo Estúdio (aba Layout) para vê-lo no HUD.`);
  });

  els.btnResetStudio.addEventListener("click", () => {
    currentConfig.studio_blocks = DEFAULT_STUDIO_BLOCKS.map((b) => Object.assign({}, b));
    pushConfigDebounced(true);
    showToast("Layout do Estúdio resetado!");
  });

  // Sync drag/resize & selection edits coming from the live preview iframe
  let selectedBlockId = null;

  function findSelectedBlock() {
    if (!selectedBlockId) return null;
    const blocks = ensureStudioBlocks();
    return blocks.find((b) => b.id === selectedBlockId) || null;
  }

  function renderBlockInspector() {
    if (!els.inspControls) return;
    const blk = findSelectedBlock();
    if (!blk) {
      if (els.inspBlkName) els.inspBlkName.textContent = "Nenhum selecionado";
      if (els.inspEmptyHint) els.inspEmptyHint.style.display = "block";
      els.inspControls.style.display = "none";
      return;
    }
    const p = blk.props || {};
    const labelMap = {
      cpu: "Card CPU", gpu: "Card GPU", ram: "Card RAM",
      fps: "Barra FPS", frametime: "Frametime", disk: "Discos", net: "Rede",
      clock: "Topo / Relógio", nowplaying: "Tocando Agora", media: "Tocando Agora",
      playback: "Reprodução", volume: "Volume", deck: "Stream Deck",
      procs: "Top Processos", powerfans: "Energia & Fans",
      widget: `Mini: ${blk.label || blk.metric || "Widget"}`,
      hwinfo: `Sensor: ${blk.label || "Sensor"}`,
      avatar: "Avatar / Vídeo",
    };
    if (els.inspBlkName) els.inspBlkName.textContent = labelMap[blk.type] || blk.type;
    if (els.inspEmptyHint) els.inspEmptyHint.style.display = "none";
    els.inspControls.style.display = "flex";

    els.inspUseAccent.checked = Boolean(p.accent);
    els.inspAccent.value = p.accent || currentConfig.accent_color || "#00f0ff";
    els.inspUseSecondary.checked = Boolean(p.secondary);
    els.inspSecondary.value = p.secondary || currentConfig.secondary_color || "#fcee0a";

    const hasOp = p.bg_opacity !== undefined && p.bg_opacity !== "" && p.bg_opacity !== null;
    els.inspOpacity.value = String(hasOp ? p.bg_opacity : (currentConfig.card_opacity ?? 35));
    els.inspOpacityVal.textContent = hasOp ? `${p.bg_opacity}%` : "Tema";

    const hasFont = Boolean(p.font_scale);
    els.inspFont.value = String(hasFont ? p.font_scale : (currentConfig.font_scale ?? 100));
    els.inspFontVal.textContent = hasFont ? `${p.font_scale}%` : "Tema";

    els.inspNoBorder.checked = Boolean(p.no_border);

    const isMini = blk.type === "widget";
    els.inspTitleWrap.style.display = isMini ? "flex" : "none";
    if (isMini) els.inspTitle.value = p.title || blk.label || "";

    const isHwCard = blk.type === "cpu" || blk.type === "gpu" || blk.type === "ram";
    els.inspCardParts.style.display = isHwCard ? "flex" : "none";
    if (isHwCard) {
      els.inspShowHead.checked = !p.hide_head;
      els.inspShowGauge.checked = !p.hide_gauge;
      els.inspShowHero.checked = !p.hide_hero;
      els.inspShowMini.checked = !p.hide_mini;
      els.inspShowChart.checked = !p.hide_chart;
      els.inspShowBar.checked = !p.hide_bar;
    }
  }

  function patchSelectedBlockProps(updater, immediate = true) {
    const blk = findSelectedBlock();
    if (!blk) return;
    if (!blk.props) blk.props = {};
    updater(blk.props);
    renderBlockInspector();
    pushConfigDebounced(immediate);
  }

  if (els.btnAddMiniWidget) {
    els.btnAddMiniWidget.addEventListener("click", () => {
      const metric = els.mwMetricSelect ? els.mwMetricSelect.value : "cpu_usage";
      const style = els.mwStyleSelect ? els.mwStyleSelect.value : "gauge";
      const labels = {
        cpu_usage: "CPU", cpu_temp: "CPU TEMP", cpu_freq: "CPU CLOCK",
        gpu_usage: "GPU", gpu_temp: "GPU TEMP", gpu_vram: "GPU VRAM",
        gpu_clock: "GPU CLOCK", gpu_power: "GPU WATTS",
        ram_usage: "RAM", ram_gb: "RAM USO",
        cpu_power: "CPU WATTS", gpu_hotspot: "GPU HOT SPOT", gpu_mem_temp: "GPU MEMÓRIA",
        gpu_fan: "FAN GPU", total_power: "PC TOTAL", ping: "PING",
      };
      const sizes = {
        gauge: { w: 18, h: 30 },
        value: { w: 20, h: 16 },
        chart: { w: 34, h: 18 },
        bar: { w: 28, h: 12 },
      };
      const sz = sizes[style] || { w: 20, h: 18 };
      const blocks = ensureStudioBlocks();
      const newBlk = {
        id: `blk-mw-${metric}-${Date.now()}`,
        type: "widget",
        metric,
        style,
        label: labels[metric] || metric.toUpperCase(),
        x: 6,
        y: 6,
        w: sz.w,
        h: sz.h,
        props: {},
      };
      blocks.push(newBlk);
      selectedBlockId = newBlk.id;
      renderBlockInspector();
      pushConfigDebounced(true);
      showToast(`Mini-bloco "${newBlk.label}" adicionado!`);
    });
  }

  if (els.inspUseAccent) {
    els.inspUseAccent.addEventListener("change", () => {
      patchSelectedBlockProps((p) => { p.accent = els.inspUseAccent.checked ? els.inspAccent.value : ""; });
    });
    els.inspAccent.addEventListener("input", () => {
      els.inspUseAccent.checked = true;
      patchSelectedBlockProps((p) => { p.accent = els.inspAccent.value; }, false);
    });
  }
  if (els.inspUseSecondary) {
    els.inspUseSecondary.addEventListener("change", () => {
      patchSelectedBlockProps((p) => { p.secondary = els.inspUseSecondary.checked ? els.inspSecondary.value : ""; });
    });
    els.inspSecondary.addEventListener("input", () => {
      els.inspUseSecondary.checked = true;
      patchSelectedBlockProps((p) => { p.secondary = els.inspSecondary.value; }, false);
    });
  }
  if (els.inspOpacity) {
    els.inspOpacity.addEventListener("input", () => {
      patchSelectedBlockProps((p) => { p.bg_opacity = Number(els.inspOpacity.value); }, false);
    });
  }
  if (els.inspFont) {
    els.inspFont.addEventListener("input", () => {
      patchSelectedBlockProps((p) => { p.font_scale = Number(els.inspFont.value); }, false);
    });
  }
  if (els.inspTitle) {
    els.inspTitle.addEventListener("input", () => {
      patchSelectedBlockProps((p) => { p.title = els.inspTitle.value; }, false);
    });
  }
  if (els.inspNoBorder) {
    els.inspNoBorder.addEventListener("change", () => {
      patchSelectedBlockProps((p) => { p.no_border = els.inspNoBorder.checked; });
    });
  }
  [
    [els.inspShowHead, "hide_head"],
    [els.inspShowGauge, "hide_gauge"],
    [els.inspShowHero, "hide_hero"],
    [els.inspShowMini, "hide_mini"],
    [els.inspShowChart, "hide_chart"],
    [els.inspShowBar, "hide_bar"],
  ].forEach(([chk, key]) => {
    if (chk) {
      chk.addEventListener("change", () => {
        patchSelectedBlockProps((p) => { p[key] = !chk.checked; });
      });
    }
  });
  if (els.btnInspReset) {
    els.btnInspReset.addEventListener("click", () => {
      const blk = findSelectedBlock();
      if (!blk) return;
      blk.props = {};
      renderBlockInspector();
      pushConfigDebounced(true);
      showToast("Estilo do bloco resetado para o padrão do tema!");
    });
  }

  window.addEventListener("message", (evt) => {
    if (evt.data && evt.data.type === "studio_block_selected") {
      selectedBlockId = evt.data.blockId;
      renderBlockInspector();
    } else if (evt.data && evt.data.type === "studio_blocks_changed" && Array.isArray(evt.data.blocks)) {
      currentConfig.studio_blocks = evt.data.blocks;
      if (Array.isArray(evt.data.pages)) {
        currentConfig.studio_pages = evt.data.pages;
      }
      renderBlockInspector();
      pushConfigDebounced(true);
      showToast("Layout salvo!");
    }
  });

  // --- Multi-Page Studio Mode ---
  function renderStudioPages() {
    if (!els.studioPageTabs) return;
    const pages = Array.isArray(currentConfig.studio_pages) ? currentConfig.studio_pages : [];
    els.studioPageTabs.innerHTML = "";
    if (pages.length === 0) {
      const span = document.createElement("span");
      span.className = "hint";
      span.textContent = "Tela única ativa. Clique em + Nova Tela para criar páginas com swipe!";
      els.studioPageTabs.appendChild(span);
      return;
    }
    const activeIdx = Math.max(0, Math.min(pages.length - 1, Number(currentConfig.active_page || 0)));
    pages.forEach((pg, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-sm" + (idx === activeIdx ? " btn-accent" : "");
      b.textContent = pg.name || `Tela ${idx + 1}`;
      b.addEventListener("click", () => {
        currentConfig.active_page = idx;
        currentConfig.studio_blocks = pg.blocks || [];
        renderStudioPages();
        pushConfigDebounced(true);
      });
      els.studioPageTabs.appendChild(b);
    });
  }

  if (els.btnAddPage) {
    els.btnAddPage.addEventListener("click", () => {
      const name = (els.newPageName.value || "").trim() || `Tela ${(currentConfig.studio_pages || []).length + 1}`;
      if (!Array.isArray(currentConfig.studio_pages) || currentConfig.studio_pages.length === 0) {
        currentConfig.studio_pages = [
          { id: "pg-1", name: "Principal", blocks: ensureStudioBlocks().map((b) => Object.assign({}, b)) },
        ];
      }
      currentConfig.studio_pages.push({
        id: `pg-${Date.now()}`,
        name,
        blocks: [{ id: `blk-clock-${Date.now()}`, type: "clock", x: 2, y: 2, w: 96, h: 11 }],
      });
      currentConfig.active_page = currentConfig.studio_pages.length - 1;
      currentConfig.studio_blocks = currentConfig.studio_pages[currentConfig.active_page].blocks;
      els.newPageName.value = "";
      renderStudioPages();
      pushConfigDebounced(true);
      showToast(`Tela "${name}" criada!`);
    });
  }

  if (els.btnDelPage) {
    els.btnDelPage.addEventListener("click", () => {
      const pages = Array.isArray(currentConfig.studio_pages) ? currentConfig.studio_pages : [];
      if (pages.length <= 1) {
        currentConfig.studio_pages = [];
        currentConfig.active_page = 0;
        renderStudioPages();
        pushConfigDebounced(true);
        showToast("Modo tela única restaurado!");
        return;
      }
      const idx = Math.max(0, Math.min(pages.length - 1, Number(currentConfig.active_page || 0)));
      pages.splice(idx, 1);
      currentConfig.active_page = Math.max(0, idx - 1);
      currentConfig.studio_blocks = pages[currentConfig.active_page].blocks || [];
      renderStudioPages();
      pushConfigDebounced(true);
      showToast("Tela removida!");
    });
  }

  // --- Saved Studio Layout Presets ---
  function renderSavedLayouts() {
    if (!els.savedLayoutsList) return;
    const list = Array.isArray(currentConfig.saved_layouts) ? currentConfig.saved_layouts : [];
    els.savedLayoutsList.innerHTML = "";
    if (els.apLayoutSelect) {
      els.apLayoutSelect.innerHTML = '<option value="">Manter atual</option>';
      list.forEach((l) => {
        const opt = document.createElement("option");
        opt.value = l.id;
        opt.textContent = l.name;
        els.apLayoutSelect.appendChild(opt);
      });
    }
    list.forEach((lay) => {
      const wrap = document.createElement("div");
      wrap.style.cssText = "display:inline-flex;align-items:center;gap:4px;";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-sm";
      btn.textContent = lay.name;
      btn.addEventListener("click", () => {
        const cloned = (lay.blocks || []).map((b) => Object.assign({}, b));
        currentConfig.studio_mode = true;
        els.cfgStudioMode.checked = true;
        els.studioTools.classList.remove("disabled");
        if (Array.isArray(currentConfig.studio_pages) && currentConfig.studio_pages.length > 0) {
          const idx = Math.max(0, Math.min(currentConfig.studio_pages.length - 1, Number(currentConfig.active_page || 0)));
          currentConfig.studio_pages[idx].blocks = cloned;
        }
        currentConfig.studio_blocks = cloned;
        pushConfigDebounced(true);
        showToast(`Layout "${lay.name}" aplicado!`);
      });
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-ghost btn-sm";
      del.textContent = "×";
      del.addEventListener("click", () => {
        currentConfig.saved_layouts = list.filter((x) => x.id !== lay.id);
        renderSavedLayouts();
        pushConfigDebounced(true);
      });
      wrap.appendChild(btn);
      wrap.appendChild(del);
      els.savedLayoutsList.appendChild(wrap);
    });
  }

  if (els.btnSaveLayout) {
    els.btnSaveLayout.addEventListener("click", () => {
      const name = (els.layoutNameInput.value || "").trim();
      if (!name) {
        showToast("Digite um nome para o layout!");
        return;
      }
      if (!Array.isArray(currentConfig.saved_layouts)) currentConfig.saved_layouts = [];
      currentConfig.saved_layouts.push({
        id: `lay-${Date.now()}`,
        name,
        blocks: ensureStudioBlocks().map((b) => Object.assign({}, b)),
      });
      els.layoutNameInput.value = "";
      renderSavedLayouts();
      pushConfigDebounced(true);
      showToast(`Layout "${name}" salvo!`);
    });
  }

  // --- Thermal Alerts & Night Mode ---
  [
    els.cfgAlertEnabled, els.cfgAlertCpu, els.cfgAlertGpu, els.cfgAlertHotspot, els.cfgAlertDisk,
    els.cfgPingHost, els.cfgNightEnabled, els.cfgNightStart, els.cfgNightEnd,
  ].forEach((inp) => {
    if (inp) inp.addEventListener("change", () => pushConfigDebounced(true));
  });
  if (els.cfgNightBrightness) {
    els.cfgNightBrightness.addEventListener("input", () => {
      els.nightBrightnessVal.textContent = `${els.cfgNightBrightness.value}%`;
      pushConfigDebounced(false);
    });
  }

  // --- Auto-Profile by Game ---
  function populateAutoProfileThemes() {
    if (!els.apThemeSelect) return;
    els.apThemeSelect.innerHTML = "";
    themes.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = `[${t.category || "Tema"}] ${t.name}`;
      els.apThemeSelect.appendChild(opt);
    });
  }

  function renderAutoProfiles() {
    if (!els.apRulesList) return;
    const rules = Array.isArray(currentConfig.auto_profiles) ? currentConfig.auto_profiles : [];
    els.apRulesList.innerHTML = "";
    rules.forEach((r, idx) => {
      const themeObj = themes.find((t) => t.id === r.preset_id);
      const row = document.createElement("div");
      row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;font-size:12px;";
      row.innerHTML = `<span><strong>${r.app}</strong> → ${themeObj ? themeObj.name : r.preset_id}</span>`;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-ghost btn-sm";
      del.textContent = "×";
      del.addEventListener("click", () => {
        currentConfig.auto_profiles = rules.filter((_, i) => i !== idx);
        renderAutoProfiles();
        pushConfigDebounced(true);
      });
      row.appendChild(del);
      els.apRulesList.appendChild(row);
    });
  }

  if (els.btnAddAp) {
    els.btnAddAp.addEventListener("click", () => {
      const app = (els.apAppInput.value || "").trim();
      const preset_id = els.apThemeSelect.value;
      const layout_id = els.apLayoutSelect ? els.apLayoutSelect.value : "";
      if (!app || !preset_id) {
        showToast("Digite o nome do jogo e escolha um tema!");
        return;
      }
      if (!Array.isArray(currentConfig.auto_profiles)) currentConfig.auto_profiles = [];
      currentConfig.auto_profiles.push({ app, preset_id, layout_id });
      els.apAppInput.value = "";
      renderAutoProfiles();
      pushConfigDebounced(true);
      showToast(`Auto-Profile para "${app}" salvo!`);
    });
  }

  // --- Stream Deck Button Customizer (20 HUD Icons + Custom PNG/SVG Upload) ---
  const DECK_ICON_SVGS = {
    bolt: '<svg viewBox="0 0 24 24"><path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg>',
    discord: '<svg viewBox="0 0 24 24"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.3 18.3 0 0 0-5.6 0L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a20 20 0 0 0 6 3l1.3-2.1a13 13 0 0 1-2-.9l.5-.4a14.2 14.2 0 0 0 12 0l.5.4a13 13 0 0 1-2 .9l1.3 2.1a20 20 0 0 0 6-3c.5-5.2-.8-9.7-3.5-13.8zM8.5 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
    spotify: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.8.8 0 0 1-1.1.3c-3-1.8-6.7-2.2-11.1-1.2a.8.8 0 1 1-.3-1.5c4.8-1.1 9-.6 12.2 1.4.4.2.5.7.3 1zm1.2-2.7a1 1 0 0 1-1.3.3c-3.4-2.1-8.5-2.7-12.5-1.5a1 1 0 1 1-.6-1.9c4.6-1.4 10.3-.7 14.1 1.7.5.3.6.9.3 1.4zm.1-2.8C13.9 8.5 7.3 8.3 3.5 9.4a1.2 1.2 0 1 1-.7-2.2c4.4-1.3 11.7-1.1 16.3 1.6a1.2 1.2 0 0 1-1.2 2.1z"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm4-3a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
    target: '<svg viewBox="0 0 24 24"><path d="M12 2v2.07A8.01 8.01 0 0 1 19.93 11H22v2h-2.07A8.01 8.01 0 0 1 13 19.93V22h-2v-2.07A8.01 8.01 0 0 1 4.07 13H2v-2h2.07A8.01 8.01 0 0 1 11 4.07V2h1zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
    clip: '<svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg>',
    audio: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1c0-3.87 3.13-7 7-7s7 3.13 7 7v1h-4v8h4c1.1 0 2-.9 2-2v-7a9 9 0 0 0-9-9z"/></svg>',
    browser: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.9 9h-3.1a15.3 15.3 0 0 0-1.4-5 8 8 0 0 1 4.5 5zM12 4c.8 1.2 1.5 3 1.9 5h-3.8c.4-2 1.1-3.8 1.9-5zM4.1 13h3.1c.2 1.8.7 3.6 1.4 5a8 8 0 0 1-4.5-5zm3.1-2H4.1a8 8 0 0 1 4.5-5c-.7 1.4-1.2 3.2-1.4 5zM12 20c-.8-1.2-1.5-3-1.9-5h3.8c-.4 2-1.1 3.8-1.9 5zm2.2-7H9.8a13.3 13.3 0 0 1 0-2h4.4a13.3 13.3 0 0 1 0 2zm1.2 5c.7-1.4 1.2-3.2 1.4-5h3.1a8 8 0 0 1-4.5 5z"/></svg>',
    rec: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>',
    terminal: '<svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-12.6 11.4L6 14l2.6-2.6L6 8.8l1.4-1.4 4 4-4 4zm10.6.6h-6v-2h6v2z"/></svg>',
    cpu: '<svg viewBox="0 0 24 24"><path d="M9 3v2H7c-1.1 0-2 .9-2 2v2H3v2h2v2H3v2h2v2c0 1.1.9 2 2 2h2v2h2v-2h2v2h2v-2h2c1.1 0 2-.9 2-2v-2h2v-2h-2v-2h2V9h-2V7c0-1.1-.9-2-2-2h-2V3h-2v2h-2V3H9zm0 6h6v6H9V9z"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M13 3h-2v10h2V3zm4.8 2.2l-1.4 1.4A6.96 6.96 0 0 1 19 12c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-2.16.98-4.09 2.52-5.37L6.1 5.2A8.96 8.96 0 0 0 3 12a9 9 0 1 0 18 0c0-2.74-1.23-5.18-3.2-6.8z"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
  };

  let selectedDeckIcon = "bolt";
  let uploadedDeckIconUrl = "";

  if (els.deckIconPicker) {
    Object.entries(DECK_ICON_SVGS).forEach(([key, svg]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "deck-ico-opt" + (key === selectedDeckIcon ? " active" : "");
      b.title = key;
      b.innerHTML = svg;
      b.addEventListener("click", () => {
        selectedDeckIcon = key;
        uploadedDeckIconUrl = "";
        if (els.deckCustomIconLabel) els.deckCustomIconLabel.textContent = "";
        els.deckIconPicker.querySelectorAll(".deck-ico-opt").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
      });
      els.deckIconPicker.appendChild(b);
    });
  }

  if (els.deckIconUpload) {
    els.deckIconUpload.addEventListener("change", () => {
      const file = els.deckIconUpload.files && els.deckIconUpload.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const res = await fetch("/api/backgrounds/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: `icon-${file.name}`, data: reader.result }),
        });
        if (res.ok) {
          const up = await res.json();
          uploadedDeckIconUrl = up.url;
          if (els.deckCustomIconLabel) els.deckCustomIconLabel.textContent = `✓ ${file.name}`;
          if (els.deckIconPicker) {
            els.deckIconPicker.querySelectorAll(".deck-ico-opt").forEach((x) => x.classList.remove("active"));
          }
          showToast("Ícone enviado! Ele vai usar a cor do tema automaticamente.");
        }
        els.deckIconUpload.value = "";
      };
      reader.readAsDataURL(file);
    });
  }

  function renderDeckEditor() {
    if (!els.deckBtnList) return;
    const list = Array.isArray(currentConfig.deck_buttons) ? currentConfig.deck_buttons : [];
    els.deckBtnList.innerHTML = "";
    list.forEach((b, idx) => {
      const chip = document.createElement("div");
      chip.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:4px 8px;background:rgba(0,240,255,0.08);border:1px solid rgba(0,240,255,0.3);border-radius:6px;font-size:12px;";
      chip.innerHTML = `<span>${b.label}</span>`;
      const del = document.createElement("button");
      del.type = "button";
      del.style.cssText = "background:none;border:none;color:#ff4d6d;cursor:pointer;font-weight:900;";
      del.textContent = "×";
      del.addEventListener("click", () => {
        currentConfig.deck_buttons = list.filter((_, i) => i !== idx);
        renderDeckEditor();
        pushConfigDebounced(true);
      });
      chip.appendChild(del);
      els.deckBtnList.appendChild(chip);
    });
  }

  if (els.btnAddDeck) {
    els.btnAddDeck.addEventListener("click", () => {
      const label = (els.deckNewLabel.value || "").trim().toUpperCase();
      const action = els.deckNewAction.value;
      const value = (els.deckNewValue.value || "").trim();
      if (!label) {
        showToast("Digite um rótulo para o botão!");
        return;
      }
      if (!Array.isArray(currentConfig.deck_buttons)) currentConfig.deck_buttons = [];
      currentConfig.deck_buttons.push({
        id: `btn-${Date.now()}`,
        label,
        icon: selectedDeckIcon || "bolt",
        custom_icon: uploadedDeckIconUrl || "",
        action,
        value,
      });
      els.deckNewLabel.value = "";
      els.deckNewValue.value = "";
      uploadedDeckIconUrl = "";
      if (els.deckCustomIconLabel) els.deckCustomIconLabel.textContent = "";
      renderDeckEditor();
      pushConfigDebounced(true);
      showToast(`Botão "${label}" adicionado ao Stream Deck!`);
    });
  }

  // --- Modal: Me paga um café (Pix) ---
  if (els.btnCafe && els.cafeModal) {
    els.btnCafe.addEventListener("click", () => {
      els.cafeModal.style.display = "flex";
    });
    if (els.cafeClose) {
      els.cafeClose.addEventListener("click", () => {
        els.cafeModal.style.display = "none";
      });
    }
    els.cafeModal.addEventListener("click", (e) => {
      if (e.target === els.cafeModal) els.cafeModal.style.display = "none";
    });
    if (els.cafeCopyBtn && els.cafePixInput) {
      els.cafeCopyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(els.cafePixInput.value);
        } catch (_e) {
          els.cafePixInput.select();
          document.execCommand("copy");
        }
        showToast('Pix copiado! Cole no app do banco em "Pix copia e cola" ☕');
      });
    }
  }

  els.cfgBrightness.addEventListener("input", () => {
    els.brightnessVal.textContent = `${els.cfgBrightness.value}%`;
    pushConfigDebounced(false);
  });

  els.cfgFontScale.addEventListener("input", () => {
    els.fontScaleVal.textContent = `${els.cfgFontScale.value}%`;
    pushConfigDebounced(false);
  });

  els.cfgBgOpacity.addEventListener("input", () => {
    els.bgOpacityVal.textContent = `${els.cfgBgOpacity.value}%`;
    pushConfigDebounced(false);
  });

  els.cfgBgBlur.addEventListener("input", () => {
    els.bgBlurVal.textContent = `${els.cfgBgBlur.value}px`;
    pushConfigDebounced(false);
  });

  els.cfgCardOpacity.addEventListener("input", () => {
    els.cardOpacityVal.textContent = `${els.cfgCardOpacity.value}%`;
    pushConfigDebounced(false);
  });

  // --- Auto-Extract Theme Palette from Current Background Image / Video ---
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [h * 360, s * 100, l * 100];
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function extractPaletteFromCanvas(canvas) {
    const ctx = canvas.getContext("2d");
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    // 24 hue buckets (15 deg each)
    const buckets = Array.from({ length: 24 }, () => ({ weight: 0, hSum: 0, sSum: 0, lSum: 0, count: 0 }));
    let totalR = 0, totalG = 0, totalB = 0, totalPx = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      totalR += r; totalG += g; totalB += b; totalPx++;
      const [h, s, l] = rgbToHsl(r, g, b);
      if (l < 8 || l > 94 || s < 12) continue;
      const idx = Math.floor(h / 15) % 24;
      const vibrancy = (s / 100) * (1 - Math.abs(l - 55) / 55);
      buckets[idx].weight += vibrancy;
      buckets[idx].hSum += h * vibrancy;
      buckets[idx].sSum += s * vibrancy;
      buckets[idx].lSum += l * vibrancy;
      buckets[idx].count++;
    }

    const sorted = buckets
      .filter((b) => b.weight > 0)
      .sort((a, b) => b.weight - a.weight);

    let accentHex = "#00f0ff";
    let secondaryHex = "#fcee0a";
    let primaryHue = 190;

    if (sorted.length > 0) {
      const top = sorted[0];
      primaryHue = top.hSum / top.weight;
      const topSat = Math.max(68, Math.min(96, (top.sSum / top.weight) * 1.15));
      accentHex = hslToHex(primaryHue, topSat, 62);

      // Pick a distinct secondary hue (>= 38 deg away) for crisp contrast
      const sec = sorted.find((b) => {
        const bh = b.hSum / b.weight;
        const diff = Math.abs(bh - primaryHue);
        return Math.min(diff, 360 - diff) >= 38;
      });
      if (sec) {
        const sh = sec.hSum / sec.weight;
        const ss = Math.max(62, Math.min(95, (sec.sSum / sec.weight) * 1.1));
        secondaryHex = hslToHex(sh, ss, 66);
      } else {
        secondaryHex = hslToHex(primaryHue + 42, 85, 68);
      }
    }

    const [avgH, avgS] = rgbToHsl(totalR / Math.max(1, totalPx), totalG / Math.max(1, totalPx), totalB / Math.max(1, totalPx));
    const bgHex = hslToHex(avgH, Math.min(35, avgS), 5);
    return { accentHex, secondaryHex, bgHex };
  }

  async function sampleMediaToCanvas(url) {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");

    if (/\.(mp4|webm)(\?.*)?$/i.test(url)) {
      const vid = document.createElement("video");
      vid.crossOrigin = "anonymous";
      vid.muted = true;
      vid.playsInline = true;
      vid.src = url;
      await new Promise((resolve, reject) => {
        vid.onloadedmetadata = () => {
          vid.currentTime = Math.min(3, Math.max(0.5, (vid.duration || 4) * 0.15));
        };
        vid.onseeked = resolve;
        vid.onerror = reject;
      });
      ctx.drawImage(vid, 0, 0, 64, 64);
      return canvas;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    ctx.drawImage(img, 0, 0, 64, 64);
    return canvas;
  }

  if (els.btnAutoColors) {
    els.btnAutoColors.addEventListener("click", async () => {
      const url = currentConfig.bg_image;
      if (!url) {
        showToast("Escolha ou envie uma imagem/vídeo de fundo primeiro!");
        return;
      }
      els.btnAutoColors.disabled = true;
      const origTxt = els.btnAutoColors.textContent;
      els.btnAutoColors.textContent = "⏳ Analisando cores...";
      try {
        const canvas = await sampleMediaToCanvas(url);
        const { accentHex, secondaryHex, bgHex } = extractPaletteFromCanvas(canvas);
        els.cfgAccent.value = accentHex;
        els.cfgSecondary.value = secondaryHex;
        els.cfgBg.value = bgHex;
        if (!els.newThemeName.value.trim()) {
          const base = url.split("/").pop().replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
          els.newThemeName.value = base.slice(0, 26);
        }
        pushConfigDebounced(true);
        showToast(`Cores geradas: ${accentHex} / ${secondaryHex}!`);
      } catch (_e) {
        showToast("Não foi possível ler as cores dessa mídia.");
      } finally {
        els.btnAutoColors.disabled = false;
        els.btnAutoColors.textContent = origTxt;
      }
    });
  }

  // Save custom theme
  els.btnSaveTheme.addEventListener("click", async () => {
    const name = els.newThemeName.value.trim();
    if (!name) {
      showToast("Digite um nome para o tema!");
      els.newThemeName.focus();
      return;
    }
    const payload = {
      name,
      category: (els.newThemeCategory && els.newThemeCategory.value.trim()) || "Meus Temas",
      theme: els.cfgTheme.value,
      brand_title: els.cfgBrandTitle.value.trim() || name.toUpperCase(),
      accent_color: els.cfgAccent.value,
      secondary_color: els.cfgSecondary.value,
      bg_color: els.cfgBg.value,
      bg_image: currentConfig.bg_image || "",
      bg_opacity: Number(els.cfgBgOpacity.value),
    };
    const res = await fetch("/api/themes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const saved = await res.json();
      currentConfig.preset_id = saved.id;
      els.newThemeName.value = "";
      await loadThemes();
      pushConfigDebounced(true);
      showToast(`Tema "${saved.name}" salvo!`);
    }
  });

  // Copy Echo Show URL
  els.btnCopyUrl.addEventListener("click", async () => {
    const url = els.echoUrl.textContent;
    try {
      await navigator.clipboard.writeText(url);
      showToast("URL copiada!");
    } catch (_e) {
      showToast(url);
    }
  });

  // Device preview switcher
  els.deviceSwitcher.querySelectorAll(".dev-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      els.deviceSwitcher.querySelectorAll(".dev-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      previewTargetW = Number(btn.dataset.w);
      previewTargetH = Number(btn.dataset.h);
      resizePreview();
    });
  });

  window.addEventListener("resize", resizePreview);

  // Init
  (async function init() {
    let savedTab = "sensors";
    try {
      savedTab = localStorage.getItem(TAB_KEY) || "sensors";
    } catch (_err) {}
    showTab(savedTab, false);
    const cfgRes = await fetch("/api/config", { cache: "no-store" });
    const cfg = await cfgRes.json();
    syncFormFromConfig(cfg);
    refreshSensorLive();
    await Promise.all([loadThemes(), loadBackgrounds(), loadSensorCatalog(), refreshInfo()]);
    resizePreview();
    setInterval(refreshInfo, 3000);
    setInterval(refreshSensorLive, 2000);
  })();
})();
