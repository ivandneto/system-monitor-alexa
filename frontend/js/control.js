(function () {
  const els = {
    echoUrl: document.getElementById("echo-url"),
    btnCopyUrl: document.getElementById("btn-copy-url"),
    badgeClients: document.getElementById("badge-clients"),
    badgeNvidia: document.getElementById("badge-nvidia"),
    badgeHwinfo: document.getElementById("badge-hwinfo"),
    badgeRtss: document.getElementById("badge-rtss"),
    badgeLhm: document.getElementById("badge-lhm"),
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
    hwinfoSearch: document.getElementById("hwinfo-search"),
    hwinfoSelect: document.getElementById("hwinfo-sensor-select"),
    btnAddHwinfo: document.getElementById("btn-add-hwinfo"),
    btnRefreshHwinfo: document.getElementById("btn-refresh-hwinfo"),
    btnResetStudio: document.getElementById("btn-reset-studio"),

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
  let hwinfoCatalog = [];
  let lastDiskKey = "";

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
      item.style.backgroundImage = `url("${bg.url}")`;
      item.innerHTML = `<span>${bg.name}</span>`;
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
      els.badgeClients.textContent = `Telas: ${info.connected_clients}`;
      els.badgeClients.classList.toggle("ok", info.connected_clients > 0);

      const src = info.sources || {};
      els.badgeNvidia.textContent = `NVIDIA: ${src.nvidia_smi ? "OK" : "OFF"}`;
      els.badgeNvidia.classList.toggle("ok", Boolean(src.nvidia_smi));

      els.badgeHwinfo.textContent = `HWiNFO: ${src.hwinfo_connected ? "OK" : "OFF"}`;
      els.badgeHwinfo.classList.toggle("ok", Boolean(src.hwinfo_connected));

      if (els.badgeRtss) {
        els.badgeRtss.textContent = `RTSS: ${src.rtss_connected ? "OK" : "OFF"}`;
        els.badgeRtss.classList.toggle("ok", Boolean(src.rtss_connected));
      }

      els.badgeLhm.textContent = `LHM: ${src.lhm_connected ? "OK" : "OFF"}`;
      els.badgeLhm.classList.toggle("ok", Boolean(src.lhm_connected));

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
        volume: { w: 26, h: 12 },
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

  function renderHwinfoSelect() {
    const q = (els.hwinfoSearch.value || "").trim().toLowerCase();
    const filtered = q
      ? hwinfoCatalog.filter((s) => `${s.group} ${s.label} ${s.unit}`.toLowerCase().includes(q))
      : hwinfoCatalog;
    els.hwinfoSelect.innerHTML = "";
    if (filtered.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = hwinfoCatalog.length === 0 ? "HWiNFO offline ou sem sensores" : "Nenhum sensor encontrado";
      els.hwinfoSelect.appendChild(opt);
      return;
    }
    filtered.slice(0, 150).forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `[${s.group}] ${s.label} (${s.value} ${s.unit})`;
      els.hwinfoSelect.appendChild(opt);
    });
  }

  async function loadHwinfoCatalog() {
    try {
      const res = await fetch("/api/hwinfo/sensors");
      hwinfoCatalog = await res.json();
      renderHwinfoSelect();
    } catch (_e) {}
  }

  els.hwinfoSearch.addEventListener("input", renderHwinfoSelect);
  els.btnRefreshHwinfo.addEventListener("click", async () => {
    await loadHwinfoCatalog();
    showToast(`${hwinfoCatalog.length} sensores carregados!`);
  });

  els.btnAddHwinfo.addEventListener("click", () => {
    const sid = els.hwinfoSelect.value;
    const item = hwinfoCatalog.find((s) => s.id === sid);
    if (!item) {
      showToast("Selecione um sensor do HWiNFO primeiro!");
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
    showToast(`Sensor "${item.label}" adicionado!`);
  });

  els.btnResetStudio.addEventListener("click", () => {
    currentConfig.studio_blocks = DEFAULT_STUDIO_BLOCKS.map((b) => Object.assign({}, b));
    pushConfigDebounced(true);
    showToast("Layout do Estúdio resetado!");
  });

  // Sync drag/resize edits coming from the live preview iframe
  window.addEventListener("message", (evt) => {
    if (evt.data && evt.data.type === "studio_blocks_changed" && Array.isArray(evt.data.blocks)) {
      currentConfig.studio_blocks = evt.data.blocks;
      pushConfigDebounced(true);
      showToast("Layout salvo!");
    }
  });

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
    const cfgRes = await fetch("/api/config", { cache: "no-store" });
    const cfg = await cfgRes.json();
    syncFormFromConfig(cfg);
    await Promise.all([loadThemes(), loadBackgrounds(), loadHwinfoCatalog(), refreshInfo()]);
    resizePreview();
    setInterval(refreshInfo, 3000);
  })();
})();
