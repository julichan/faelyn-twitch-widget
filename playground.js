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

  const opts = { lang: "en,fr", opacity: "0.78", scene: "stripes", w: 380, h: 600 };
  try { Object.assign(opts, JSON.parse(sessionStorage.getItem("faelyn-playground-opts") || "{}")); } catch (e) { /* defaults */ }

  function frameUrl(win) {
    const q = new URLSearchParams({ playground: "", lang: opts.lang, opacity: opts.opacity });
    if (win) q.set("window", win);
    if (opts.scene === "stripes") { q.set("scene", ""); q.set("blur", "8"); }
    return "overlay.html?" + q.toString().replace(/=(&|$)/g, "$1");
  }

  // Extra windows (!f-windows-…): one more frame each, as they would be more OBS browser sources.
  const winFrames = {};
  function syncWindows(names) {
    for (const n of Object.keys(winFrames)) if (!names.includes(n)) { winFrames[n].remove(); delete winFrames[n]; }
    for (const n of names) {
      if (winFrames[n]) continue;
      const wrap = document.createElement("div");
      wrap.className = "winWrap";
      const cap = document.createElement("span");
      cap.className = "hint";
      cap.textContent = `${opts.lang.split(",").includes("en") ? "Window" : "Fenêtre"} “${n}” · overlay.html?window=${n}`;
      const box = document.createElement("div");
      box.className = "frameBox winBox";
      const f = document.createElement("iframe");
      f.src = frameUrl(n);
      box.append(f);
      wrap.append(cap, box);
      $("windowsBox").append(wrap);
      winFrames[n] = wrap;
    }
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
      prefix: () => prefix, langs: () => opts.lang.split(","),
      current: () => current, setCurrent: (k) => { current = k; },
      send: (text, key) => sendAs(key, text, true),
    })
    : null;

  // Right-hand menu: one control panel section at a time.
  function showTab(name) {
    opts.tab = name;
    for (const el of document.querySelectorAll("#tabs button, .tab")) el.classList.toggle("on", el.dataset.tab === name);
    saveOpts();
  }
  for (const b of document.querySelectorAll("#tabs button")) b.onclick = () => showTab(b.dataset.tab);

  window.addEventListener("message", (ev) => {
    const m = ev.data || {};
    if (m.fw === "ready") {
      prefix = m.prefix || prefix;
      if (guide) guide.refresh();
    } else if (m.fw === "state") {
      syncWindows(Object.keys(m.state.windows || {}));
      if (layoutEditor) layoutEditor.update(m.state);
      if (presetUI) presetUI.update(m.state);
      if (notesUI) notesUI.update(m.state);
      if (inboxUI) { const n = inboxUI.update(m.state); $("inboxCount").textContent = n ? n + " unread" : ""; }
    } else if (m.fw === "presetImported") {
      if (presetUI) presetUI.imported(m);
    } else if (m.fw === "historyResult") {
      if (inboxUI) inboxUI.historyResult(m);
    } else if (m.fw === "reply") {
      log("bot", { name: "Bot" }, (m.threaded ? "↳ " : "") + m.text);
    }
  });

  $("lang").value = opts.lang;
  $("opacity").value = opts.opacity;
  $("scene").value = opts.scene;
  $("lang").onchange = (e) => { opts.lang = e.target.value; loadFrame(); if (guide) guide.refresh(); log("sys", null, "Language changed (the overlay reloads, its content is kept)."); };
  $("opacity").onchange = (e) => { opts.opacity = e.target.value; loadFrame(); };
  $("scene").onchange = (e) => { opts.scene = e.target.value; loadFrame(); };
  function saveOpts() {
    try { sessionStorage.setItem("faelyn-playground-opts", JSON.stringify(opts)); } catch (e) { /* ignore */ }
  }
  function applySize(w, h) {
    opts.w = Math.max(160, Math.min(1920, Math.round(Number(w) || 380)));
    opts.h = Math.max(80, Math.min(1080, Math.round(Number(h) || 600)));
    const box = $("frameBox");
    box.style.width = opts.w + "px";
    box.style.height = opts.h + "px";
    if (document.activeElement !== $("cardW")) $("cardW").value = opts.w;
    if (document.activeElement !== $("cardH")) $("cardH").value = opts.h;
    orient();
    saveOpts();
  }
  function orient() {
    $("play").classList.toggle("wide", opts.w > opts.h);
    $("play").classList.toggle("tall", opts.w <= opts.h);
    $("play").style.setProperty("--frame-h", opts.h + "px");
  }
  $("cardW").onchange = () => applySize($("cardW").value, opts.h);
  $("cardH").onchange = () => applySize(opts.w, $("cardH").value);
  $("preset").onchange = (e) => {
    const [w, h] = e.target.value.split("x");
    if (w && h) applySize(w, h);
    e.target.value = "";
  };
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const box = $("frameBox");
      const w = Math.round(box.clientWidth);
      const h = Math.round(box.clientHeight);
      if (w && h && (w !== opts.w || h !== opts.h)) {
        opts.w = w;
        opts.h = h;
        if (document.activeElement !== $("cardW")) $("cardW").value = w;
        if (document.activeElement !== $("cardH")) $("cardH").value = h;
        orient();
        saveOpts();
      }
    }).observe($("frameBox"));
  }
  $("newStream").onclick = () => { $("overlay").contentWindow.postMessage({ fw: "newstream" }, "*"); log("sys", null, "A new stream starts: subscribers can be counted again for the Thanks view."); };
  $("reset").onclick = () => { $("overlay").contentWindow.postMessage({ fw: "reset" }, "*"); $("log").replaceChildren(); log("sys", null, "Everything reset."); };

  const inboxUI = window.FaelynInboxUI
    ? window.FaelynInboxUI({
      lang: opts.lang.split(",").includes("en") ? "en" : "fr", inboxEl: $("inboxBox"), historyEl: $("historyBox"),
      send: (m) => {
        if (m.kind === "cmd") { log("sys", null, `${prefix}${m.cmd}`); return $("overlay").contentWindow.postMessage({ fw: "panel", cmd: m.cmd }, "*"); }
        $("overlay").contentWindow.postMessage({ ...m, fw: m.kind }, "*");
      },
    })
    : null;
  const notesUI = window.FaelynNotesUI
    ? window.FaelynNotesUI({
      lang: opts.lang.split(",").includes("en") ? "en" : "fr", container: $("notesBox"),
      send: (m) => { log("sys", null, `Notes: ${m.action} “${m.name}”`); $("overlay").contentWindow.postMessage({ ...m, fw: "notes" }, "*"); },
    })
    : null;
  const presetUI = window.FaelynPresetUI
    ? window.FaelynPresetUI({
      lang: opts.lang.split(",").includes("en") ? "en" : "fr", container: $("presetBox"),
      send: (m) => {
        if (m.kind === "cmd") { log("sys", null, `Preset: ${prefix}${m.cmd}`); return $("overlay").contentWindow.postMessage({ fw: "panel", cmd: m.cmd }, "*"); }
        $("overlay").contentWindow.postMessage({ ...m, fw: m.kind }, "*");
      },
    })
    : null;
  const layoutEditor = window.FaelynLayoutEditor
    ? window.FaelynLayoutEditor($("layoutBox"), {
      lang: opts.lang.split(",").includes("en") ? "en" : "fr",
      send: (cmd) => {
        log("sys", null, `Layout: ${prefix}${cmd}`);
        $("overlay").contentWindow.postMessage({ fw: "panel", cmd }, "*");
      },
    })
    : null;
  showTab(opts.tab || "layout");
  if (guide) guide.refresh();
  if (window.FAELYN_WIDGET_VERSION) $("version").textContent = "v" + window.FAELYN_WIDGET_VERSION;
  loadFrame();
  log("sys", null, `Type in the bar at the bottom: a chat message, or ${prefix} for a command (hints show above it). Views start off: try ${prefix}tasks-config on first.`);
})();
