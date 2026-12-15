(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  let prefix = "!f-";

  const USERS = {
    streamer: { id: "1", login: "kalli_gator", name: "Kalli_gAtor", color: "#2ECC71", badges: ["broadcaster"], label: "Streamer" },
    mod: { id: "2", login: "julichan", name: "julichan", color: "#9146FF", badges: ["moderator"], label: "Moderator" },
    sub: { id: "3", login: "mevdione", name: "Mevdione", color: "#FF7F50", badges: ["subscriber"], label: "Subscriber" },
    vip: { id: "4", login: "azalia958", name: "Azalia958", color: "#1E90FF", badges: ["vip"], label: "VIP · follower", follower: true },
    viewer: { id: "5", login: "lurky_lou", name: "Lurky_Lou", color: "#F1C40F", badges: [], label: "Viewer" },
  };
  let current = "viewer";

  const QUICK = window.FAELYN_COMMAND_EXAMPLES || { en: [], fr: [] };

  // The playground's own texts (display language: the "Display language" switch; the widget's languages are separate).
  const TEXT = {
    en: {
      uiLang: "Display language", widgetLangs: "Widget languages", opacity: "Background opacity", behind: "Behind", stripes: "test stripes",
      nothing: "nothing", newStream: "New stream", newStreamTitle: "Thanks view: start counting a new stream", reset: "Reset everything",
      resizeHint: "Drag a title bar to move a source, its bottom-right corner to resize it (like the OBS source's Width × Height).", chat: "Chat",
      mainOverlay: "Overlay", canvasOverlay: "Overlay: one OBS source covering the canvas (windows inside)",
      chatHint: "Nothing is sent to Twitch and your real list isn't touched. The state is kept while this tab is open. Pomodoro durations can be as short as 0.1 min here to watch phases switch.",
      panel: "Control panel", panelSmall: "(as docked in OBS)", window: "Window", panelCmd: "Panel: {cmd}",
      langChanged: "Language changed (the overlay reloads, its content is kept).",
      newStreamLog: "A new stream starts: subscribers can be counted again for the Thanks view.", resetLog: "Everything reset.",
      intro: "Type in the bar at the bottom: a chat message, or {p} for a command (hints show above it). Views start off: try {p}tasks-config on first.",
    },
    fr: {
      uiLang: "Langue d'affichage", widgetLangs: "Langues du widget", opacity: "Opacité du fond", behind: "Derrière", stripes: "rayures de test",
      nothing: "rien", newStream: "Nouveau live", newStreamTitle: "Vue Merci : recommencer le comptage pour un nouveau live", reset: "Tout réinitialiser",
      resizeHint: "Tire une barre de titre pour déplacer une source, son coin en bas à droite pour la redimensionner (comme la largeur × hauteur de la source OBS).", chat: "Chat",
      mainOverlay: "Overlay", canvasOverlay: "Overlay : une seule source OBS qui couvre le canevas (fenêtres dedans)",
      chatHint: "Rien n'est envoyé à Twitch et ta vraie liste n'est pas touchée. L'état est gardé tant que cet onglet est ouvert. Ici, les durées du pomodoro peuvent descendre à 0,1 min pour voir les phases changer.",
      panel: "Panneau de contrôle", panelSmall: "(comme dans OBS)", window: "Fenêtre", panelCmd: "Panneau : {cmd}",
      langChanged: "Langue changée (l'overlay se recharge, son contenu est gardé).",
      newStreamLog: "Un nouveau live commence : les abonnés peuvent de nouveau être comptés pour la vue Merci.", resetLog: "Tout est réinitialisé.",
      intro: "Écris dans la barre en bas : un message de chat, ou {p} pour une commande (l'aide s'affiche au-dessus). Les vues sont éteintes au départ : essaie d'abord {p}taches-config oui.",
    },
  };
  const t = (k, v) => String((TEXT[opts.ui] || TEXT.en)[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && x in v ? v[x] : ""));
  function applyTexts() {
    document.documentElement.lang = opts.ui;
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
    if (opts.canvas) $("mainObj").querySelector(".cap b").textContent = t("canvasOverlay");
    $("newStream").title = t("newStreamTitle");
    for (const [n, obj] of Object.entries(winFrames)) obj.querySelector(".name").textContent = `${t("window")} “${n}”`;
  }

  const opts = { lang: "en,fr", opacity: "0.78", scene: "stripes", w: 380, h: 600, ui: "" };
  try { Object.assign(opts, JSON.parse(sessionStorage.getItem("faelyn-playground-opts") || "{}")); } catch (e) { /* defaults */ }
  if (opts.ui !== "en" && opts.ui !== "fr") opts.ui = /^fr\b/i.test(navigator.language || "") ? "fr" : "en";

  function frameUrl(win) {
    const q = new URLSearchParams({ playground: "", lang: opts.lang, opacity: opts.opacity });
    if (win) q.set("window", win);
    if (opts.scene === "stripes") { q.set("scene", ""); q.set("blur", "8"); }
    return "overlay.html?" + q.toString().replace(/=(&|$)/g, "$1");
  }

  // Extra windows (!f-windows-…): one more frame each, as they would be more OBS browser sources.
  // Testing space: each frame (main overlay "" or a window) is an .obj moved by its title bar; positions and
  // window sizes are kept in opts (this tab only).
  opts.pos ||= {};
  let topZ = 1;
  opts.sizes ||= {};
  function place(obj, key, i) {
    const p = opts.pos[key] || { x: 16 + i * 420, y: 16 };
    obj.style.left = p.x + "px";
    obj.style.top = p.y + "px";
    const cap = obj.querySelector(".cap");
    cap.onpointerdown = (ev) => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      obj.style.zIndex = String(++topZ); // the grabbed source comes to the front
      const sx = ev.clientX - obj.offsetLeft;
      const sy = ev.clientY - obj.offsetTop;
      $("stage").classList.add("dragging");
      obj.classList.add("drag");
      const move = (e) => {
        obj.style.left = Math.max(0, e.clientX - sx) + "px";
        obj.style.top = Math.max(0, e.clientY - sy) + "px";
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        $("stage").classList.remove("dragging");
        obj.classList.remove("drag");
        opts.pos[key] = { x: obj.offsetLeft, y: obj.offsetTop };
        saveOpts();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
  }
  // Size labels (and the sizes kept) follow every frame's resizing.
  const sizeWatch = typeof ResizeObserver !== "undefined" ? new ResizeObserver((entries) => {
    for (const en of entries) {
      const box = en.target;
      const w = Math.round(box.clientWidth);
      const h = Math.round(box.clientHeight);
      if (!w || !h) continue;
      box.parentElement.querySelector(".size").textContent = `${w} × ${h}`;
      const key = box.dataset.win || "";
      if (key) opts.sizes[key] = { w, h };
      else { opts.w = w; opts.h = h; }
      saveOpts();
    }
  }) : null;

  const winFrames = {};
  function syncWindows(names) {
    for (const n of Object.keys(winFrames)) if (!names.includes(n)) { if (sizeWatch) sizeWatch.unobserve(winFrames[n].querySelector(".frameBox")); winFrames[n].remove(); delete winFrames[n]; }
    names.forEach((n, i) => {
      if (winFrames[n]) return;
      const obj = document.createElement("div");
      obj.className = "obj";
      const cap = document.createElement("div");
      cap.className = "cap";
      cap.append(Object.assign(document.createElement("b"), { className: "name" }), Object.assign(document.createElement("span"), { className: "size" }));
      cap.querySelector(".name").textContent = `${t("window")} “${n}”`;
      cap.title = `overlay.html?window=${n}`;
      const box = document.createElement("div");
      box.className = "frameBox winBox";
      box.dataset.win = n;
      const sz = opts.sizes[n];
      if (sz) { box.style.width = sz.w + "px"; box.style.height = sz.h + "px"; }
      const f = document.createElement("iframe");
      f.src = frameUrl(n);
      box.append(f);
      obj.append(cap, box);
      $("stage").append(obj);
      place(obj, n, i + 1);
      if (sizeWatch) sizeWatch.observe(box);
      winFrames[n] = obj;
    });
  }

  function loadFrame() {
    $("overlay").src = frameUrl();
    for (const [n, wrap] of Object.entries(winFrames)) wrap.querySelector("iframe").src = frameUrl(n);
    applySize(opts.w, opts.h);
    try { sessionStorage.setItem("faelyn-playground-opts", JSON.stringify(opts)); } catch (e) { /* ignore */ }
  }

  function badge(b) {
    const s = document.createElement("span");
    s.className = "badge b-" + b;
    s.textContent = { broadcaster: "LIVE", moderator: "MOD", vip: "VIP", subscriber: "SUB" }[b] || b;
    return s;
  }

  function log(kind, who, text, color) {
    const line = document.createElement("div");
    line.className = "line " + kind;
    if (who) {
      if (who.badges) who.badges.forEach((b) => line.append(badge(b)));
      const w = document.createElement("span");
      w.className = "who";
      w.textContent = (who.name || who) + ": ";
      if (color) w.style.color = color;
      line.append(w);
    }
    line.append(document.createTextNode(text));
    const box = $("log");
    box.append(line);
    box.scrollTop = box.scrollHeight;
  }

  function sendAs(key, text, typed) {
    const u = USERS[key];
    const t = typed ? text : text.replace(/^!/, prefix);
    log("user", u, t, u.color);
    $("overlay").contentWindow.postMessage({ fw: "chat", user: u, text: t }, "*");
  }

  // Command bar: guidance while typing (commandguide.js); the examples come from QUICK.
  const guide = window.FaelynCommandGuide
    ? window.FaelynCommandGuide({
      container: $("cmdguide"), users: USERS, badge, examples: QUICK,
      prefix: () => prefix, langs: () => opts.lang.split(","), uiLang: () => opts.ui,
      current: () => current, setCurrent: (k) => { current = k; },
      send: (text, key) => sendAs(key, text, true),
    })
    : null;

  // The embedded control panel (control.html?playground): its messages go to the overlay, the overlay's back to it.
  let lastState = null;
  const toPanel = (m) => { const f = $("panel").contentWindow; if (f) f.postMessage({ fwToPanel: m }, "*"); };
  function fromPanel(m) {
    if (m.kind === "hello") return lastState ? toPanel({ kind: "state", state: lastState }) : $("overlay").contentWindow.postMessage({ fw: "hello" }, "*");
    if (m.kind === "cmd") { log("sys", null, t("panelCmd", { cmd: prefix + m.cmd })); return $("overlay").contentWindow.postMessage({ fw: "panel", cmd: m.cmd }, "*"); }
    $("overlay").contentWindow.postMessage({ ...m, fw: m.kind }, "*");
  }

  window.addEventListener("message", (ev) => {
    const m = ev.data || {};
    if (ev.source === $("panel").contentWindow) { if (m.fwPanel) fromPanel(m.fwPanel); return; }
    // The main overlay's saves, passed on to the window frames (they don't share its session storage).
    if (m.fw === "follow") {
      if (ev.source === $("overlay").contentWindow) for (const obj of Object.values(winFrames)) obj.querySelector("iframe").contentWindow.postMessage(m, "*");
      return;
    }
    if (m.fw === "ready") {
      prefix = m.prefix || prefix;
      $("overlay").contentWindow.postMessage({ fw: "hello" }, "*"); // fresh state for the panel
      if (guide) guide.refresh();
    } else if (m.fw === "state") {
      // Canvas mode: the windows are inside the overlay itself, which becomes a 16:9 "OBS canvas".
      const canvas = m.state.winMode === "canvas";
      syncWindows(canvas ? [] : Object.keys(m.state.windows || {}));
      setCanvas(canvas);
      lastState = m.state;
      toPanel({ kind: "state", state: m.state });
    } else if (m.fw === "presetImported" || m.fw === "historyResult") {
      toPanel({ ...m, kind: m.fw });
    } else if (m.fw === "reply") {
      log("bot", { name: "Bot" }, (m.threaded ? "↳ " : "") + m.text);
    }
  });

  $("lang").value = opts.lang;
  $("opacity").value = opts.opacity;
  $("scene").value = opts.scene;
  $("lang").onchange = (e) => { opts.lang = e.target.value; loadFrame(); lastState = null; loadPanel(); if (guide) guide.refresh(); log("sys", null, t("langChanged")); };
  $("uiLang").value = opts.ui;
  $("uiLang").onchange = (e) => { opts.ui = e.target.value; saveOpts(); applyTexts(); loadPanel(); if (guide) guide.refresh(); };
  $("opacity").onchange = (e) => { opts.opacity = e.target.value; loadFrame(); };
  $("scene").onchange = (e) => { opts.scene = e.target.value; loadFrame(); };
  function saveOpts() {
    try { sessionStorage.setItem("faelyn-playground-opts", JSON.stringify(opts)); } catch (e) { /* ignore */ }
  }
  // Into canvas mode: the overlay takes a 16:9 size (its card size before is kept to come back to it).
  function setCanvas(on) {
    if (!!opts.canvas === on) return;
    opts.canvas = on;
    if (on) {
      opts.cardSize = { w: opts.w, h: opts.h };
      const room = Math.max(480, Math.min(1280, $("stage").clientWidth - 40));
      applySize(room, Math.round((room * 9) / 16));
    } else if (opts.cardSize) applySize(opts.cardSize.w, opts.cardSize.h);
    $("mainObj").querySelector(".cap b").textContent = t(on ? "canvasOverlay" : "mainOverlay");
    saveOpts();
  }

  function applySize(w, h) {
    opts.w = Math.max(160, Math.min(1920, Math.round(Number(w) || 380)));
    opts.h = Math.max(80, Math.min(1080, Math.round(Number(h) || 600)));
    const box = $("frameBox");
    box.style.width = opts.w + "px";
    box.style.height = opts.h + "px";
    saveOpts();
  }
  place($("mainObj"), "", 0);
  if (sizeWatch) sizeWatch.observe($("frameBox"));
  $("newStream").onclick = () => { $("overlay").contentWindow.postMessage({ fw: "newstream" }, "*"); log("sys", null, t("newStreamLog")); };
  $("reset").onclick = () => { $("overlay").contentWindow.postMessage({ fw: "reset" }, "*"); $("log").replaceChildren(); log("sys", null, t("resetLog")); };

  // The panel speaks the playground's first language.
  function loadPanel() { lastState = null; $("panel").src = `control.html?playground&lang=${opts.ui}`; }
  loadPanel();
  if (guide) guide.refresh();
  if (window.FAELYN_WIDGET_VERSION) $("version").textContent = "v" + window.FAELYN_WIDGET_VERSION;
  loadFrame();
  applyTexts();
  log("sys", null, t("intro", { p: prefix }));
})();
