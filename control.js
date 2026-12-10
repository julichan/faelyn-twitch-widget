(() => {
  "use strict";

  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  const params = new URLSearchParams(location.search);
  const DEMO = params.has("demo");
  // The panel speaks the widget's first language (remembered from the overlay), unless ?lang= says otherwise.
  let savedLang = "";
  try { savedLang = localStorage.getItem("faelyn-panel-lang") || ""; } catch (e) { /* not kept */ }
  const first = params.get("lang") || savedLang || (Array.isArray(cfg.languages) ? cfg.languages[0] : "en");
  const lang = first === "fr" ? "fr" : "en";

  const TEXT = {
    en: {
      title: "Title", set: "Set", remove: "Remove", titleDefault: "Default (channel + clock)", fromConfig: "From config", views: "Views", tasks: "Tasks",
      challenges: "Challenges", requests: "Requests", notes: "Notes", pomoView: "Pomodoro graphic", groupBy: "Group challenges by", byChallenge: "challenge",
      byUser: "user", pomoStyle: "Graphic style", styleRing: "Ring", styleTomato: "Tomato", styleHourglass: "Hourglass", styleBar: "Bar",
      styleAstral: "Astral (orbit)", styleTech: "Tech (HUD)", styleNature: "Nature (plant)", styleWriting: "Writing (quill)", styleReading: "Reading (book)",
      pomodoro: "Pomodoro", focus: "Focus", break: "Break", cycles: "Cycles", start: "Start",
      pause: "Pause", resume: "Resume", skip: "Skip", stop: "Stop", auto: "Auto", show: "Show", clearAll: "Clear all",
      add: "Add", givePoints: "Give points (challenge, login, +5 / -5 / 10)", ok: "OK", moderation: "Moderation",
      cleanDone: "Clear finished tasks", resetTasks: "Reset all tasks", checkmark: "Checkmark", strike: "Strikethrough",
      sounds: "Reaction sounds", reactions: "Reactions", smileys: "Smileys in chat", mentions: "Streamer mentions", smOnly: "only-smiley messages",
      smAny: "any message with one", smOff: "off", sure: "Sure?", join: "Join", self: "Own pts", none: "None", nobody: "Nobody yet",
      connected: "Connected to the overlay", waiting: "Connected to OBS, waiting for the overlay…",
      connecting: "Connecting to OBS…", disabled: "Set obsWebSocket.enabled and password in connection.js",
      badPassword: "OBS refused the password (connection.js → obsWebSocket.password)", notConnected: "Not connected",
      demo: "Demo mode: buttons only show the command", idle: "Ready", done: "Session done", paused: "paused",
      noTitle: "(default: channel + clock)", openTasks: "{open} open · {done} done", thanks: "Thanks",
      chat: "Chat", layout: "Layout", inbox: "Inbox", history: "Chat history", presets: "Presets", thanksReset: "Reset attendance counts",
      cardSize: "Card size (OBS source)", apply: "Apply", find: "Find again", presetTall: "Tall 380×600", presetTallXl: "Tall XL 420×900",
      presetWide: "Wide strip 900×300", sourceNone: "overlay source not found: set obsWebSocket.sourceName in connection.js",
      sourceSearching: "looking for the overlay source…", sizeDone: "Card resized", sizeFailed: "OBS refused: {error}", thanksInfo: "Thanks: {present} subscriber(s) and {followers} follower(s) here this stream, {known} known · {live}{note}",
      followersNoScope: " · followers not counted: run setup.html again",
      langTitle: "Widget languages (the first one is the default)",
      tabLive: "Live", tabDisplay: "Display", tabWindows: "Windows", mainCard: "Main card", newWindow: "New window",
      newWindowHint: "Letters, digits, - or _. With the OBS connection, its browser source is added to the current scene.",
      obsInScene: "✔ in the scene", obsHidden: "hidden in the scene", obsOtherScene: "not in this scene", obsMissing: "no OBS source",
      obsUnknown: "OBS not connected", showSrc: "Show", hideSrc: "Hide", addObs: "Add to OBS", titleOnOff: "Title", pomoLine: "Pomodoro line",
      you: "you", pomoNowhere: "Pomodoro hidden", pomoGraphicIn: "Graphic in {where}", pomoLineIn: "Line in {where}", mainWhere: "the main card",
      winWhere: "window {name}", noWindows: "No extra window yet.", resized: "Resized",
      live: "live", offline: "offline (not counting)",
    },
    fr: {
      title: "Titre", set: "Valider", remove: "Retirer", titleDefault: "Par défaut (chaîne + horloge)", fromConfig: "Celui de config", views: "Vues", tasks: "Tâches",
      challenges: "Défis", requests: "Demandes", notes: "Notes", pomoView: "Pomodoro graphique", groupBy: "Grouper les défis par", byChallenge: "défi",
      byUser: "utilisateur", pomoStyle: "Style graphique", styleRing: "Anneau", styleTomato: "Tomate", styleHourglass: "Sablier", styleBar: "Jauge",
      styleAstral: "Astral (orbite)", styleTech: "Tech (HUD)", styleNature: "Nature (plante)", styleWriting: "Écriture (plume)", styleReading: "Lecture (livre)",
      pomodoro: "Pomodoro", focus: "Concentration", break: "Pause", cycles: "Cycles",
      start: "Démarrer", pause: "Pause", resume: "Reprendre", skip: "Passer", stop: "Arrêter", auto: "Auto",
      show: "Afficher", clearAll: "Tout retirer", add: "Ajouter", givePoints: "Donner des points (défi, login, +5 / -5 / 10)",
      ok: "OK", moderation: "Modération", cleanDone: "Retirer les tâches finies", resetTasks: "Vider toutes les tâches",
      checkmark: "Coche", strike: "Barré", sounds: "Sons des réactions", reactions: "Réactions", smileys: "Smileys du chat", mentions: "Mentions du streamer",
      smOnly: "messages de smileys seuls", smAny: "tout message avec un smiley", smOff: "désactivés", sure: "Sûr ?", join: "Inscription",
      self: "Auto-pts", none: "Aucune", nobody: "Personne", connected: "Connecté à l'overlay",
      waiting: "Connecté à OBS, en attente de l'overlay…", connecting: "Connexion à OBS…",
      disabled: "Renseigne obsWebSocket.enabled et password dans connection.js",
      badPassword: "OBS a refusé le mot de passe (connection.js → obsWebSocket.password)", notConnected: "Non connecté",
      demo: "Mode démo : les boutons affichent seulement la commande", idle: "Prêt", done: "Session terminée",
      paused: "en pause", noTitle: "(par défaut : chaîne + horloge)", openTasks: "{open} en cours · {done} finies", thanks: "Merci",
      chat: "Chat", layout: "Disposition", inbox: "Boîte de réception", history: "Historique du chat", presets: "Profils", thanksReset: "Remettre les présences à zéro",
      cardSize: "Taille de la carte (source OBS)", apply: "Appliquer", find: "Rechercher", presetTall: "Haute 380×600",
      presetTallXl: "Haute XL 420×900", presetWide: "Bande large 900×300",
      sourceNone: "source de l'overlay introuvable : renseigne obsWebSocket.sourceName dans connection.js",
      sourceSearching: "recherche de la source de l'overlay…", sizeDone: "Carte redimensionnée", sizeFailed: "OBS a refusé : {error}", thanksInfo: "Merci : {present} abonné(s) et {followers} follower(s) présent(s), {known} connu(s) · {live}{note}",
      followersNoScope: " · followers non comptés : relance setup.html",
      langTitle: "Langues du widget (la première est celle par défaut)",
      tabLive: "Live", tabDisplay: "Affichage", tabWindows: "Fenêtres", mainCard: "Carte principale", newWindow: "Nouvelle fenêtre",
      newWindowHint: "Lettres, chiffres, - ou _. Avec la connexion OBS, sa source navigateur est ajoutée à la scène actuelle.",
      obsInScene: "✔ dans la scène", obsHidden: "masquée dans la scène", obsOtherScene: "pas dans cette scène", obsMissing: "pas de source OBS",
      obsUnknown: "OBS non connecté", showSrc: "Afficher", hideSrc: "Masquer", addObs: "Ajouter à OBS", titleOnOff: "Titre", pomoLine: "Ligne pomodoro",
      you: "toi", pomoNowhere: "Pomodoro masqué", pomoGraphicIn: "Graphique dans {where}", pomoLineIn: "Ligne dans {where}", mainWhere: "la carte principale",
      winWhere: "la fenêtre {name}", noWindows: "Pas encore de fenêtre en plus.", resized: "Redimensionnée",
      live: "en live", offline: "hors live (pas de comptage)",
    },
  }[lang];

  const $ = (id) => document.getElementById(id);
  const t = (k, vars) => (TEXT[k] || k).replace(/\{(\w+)\}/g, (_, x) => (vars && x in vars ? vars[x] : ""));
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  if (window.FAELYN_WIDGET_VERSION) $("conn").title = "Faelyn Twitch Widget v" + window.FAELYN_WIDGET_VERSION;
  document.documentElement.lang = lang;

  let state = null;
  let bridge = null;
  const inboxUI = window.FaelynInboxUI ? window.FaelynInboxUI({
    lang, inboxEl: document.getElementById("inboxBox"), historyEl: document.getElementById("historyBox"),
    send: (m) => {
      if (m.kind === "cmd") return send(m.cmd);
      if (DEMO) return m.kind === "history" ? inboxUI.historyResult({ reqId: m.reqId, items: demoHistory(m) }) : toast("→ " + m.kind + " " + (m.action || ""));
      if (!bridge || !bridge.send(m)) toast(t("notConnected"));
    },
  }) : null;
  const presetUI = window.FaelynPresetUI ? window.FaelynPresetUI({
    lang, container: document.getElementById("presetBox"),
    send: (m) => {
      if (m.kind === "cmd") return send(m.cmd);
      if (DEMO) return presetUI.imported({ reqId: m.reqId, result: 1 });
      if (!bridge || !bridge.send(m)) toast(t("notConnected"));
    },
  }) : null;
  const notesUI = window.FaelynNotesUI ? window.FaelynNotesUI({
    lang, container: document.getElementById("notesBox"),
    send: (m) => {
      if (DEMO) return toast("→ notes " + m.action + " " + (m.name || ""));
      if (!bridge || !bridge.send(m)) toast(t("notConnected"));
    },
  }) : null;
  const layoutEditor = window.FaelynLayoutEditor ? window.FaelynLayoutEditor(document.getElementById("layoutBox"), { lang, send: (c) => send(c) }) : null;

  // Widget languages: each one alone, and each order of two (the first is the default). Same as !f-lang.
  const LANG_NAMES = window.FAELYN_WIDGET_LANG || { en: { name: "English" }, fr: { name: "Français" } };
  const langCodes = Object.keys(LANG_NAMES);
  const langSel = $("langSel");
  langSel.title = t("langTitle");
  const langOpts = [...langCodes.map((l) => [l]), ...langCodes.flatMap((a) => langCodes.filter((b) => b !== a).map((b) => [a, b]))];
  for (const set of langOpts) {
    langSel.append(Object.assign(document.createElement("option"), {
      value: set.join(" "), textContent: "🌐 " + set.map((l) => l.toUpperCase()).join("+"), title: set.map((l) => LANG_NAMES[l].name).join(" + "),
    }));
  }
  langSel.onchange = () => send(`lang ${langSel.value}`);

  // Tabs: one section at a time (the last one is remembered).
  function showTab(name) {
    for (const el of document.querySelectorAll("#tabs button, .tab")) el.classList.toggle("on", el.dataset.tab === name);
    try { localStorage.setItem("faelyn-panel-tab", name); } catch (e) { /* not kept */ }
    if (name === "windows") refreshObs();
  }
  for (const b of document.querySelectorAll("#tabs button")) {
    b.title = b.querySelector(".lb").textContent;
    b.onclick = () => showTab(b.dataset.tab);
  }

  // Command bar at the bottom, with guidance above it (as in the playground); always sent as the streamer.
  const prefixOf = () => (state && state.prefix) || "!f-";
  const guide = window.FaelynCommandGuide ? window.FaelynCommandGuide({
    container: $("cmdguide"), users: { streamer: { name: t("you"), badges: [], label: "" } }, badge: () => document.createElement("span"),
    examples: window.FAELYN_COMMAND_EXAMPLES, prefix: prefixOf, langs: () => (state && state.langs) || [lang],
    current: () => "streamer", setCurrent: () => {}, fixedUser: true, commandsOnly: true,
    send: (text) => {
      const p = prefixOf();
      send(text.toLowerCase().startsWith(p) ? text.slice(p.length) : text.replace(/^!/, ""));
      if (/^(!?\S*-)?(windows|win|fenetres|fenêtres)/i.test(text)) setTimeout(refreshObs, 1200);
    },
  }) : null;
  let toastTimer = 0;

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = "none"; }, 2500);
  }

  function send(cmd) {
    if (DEMO) return toast("→ " + (state ? state.prefix : "!f-") + cmd);
    if (!bridge || !bridge.send({ kind: "cmd", cmd })) toast(t("notConnected"));
  }

  function conn(cls, key) {
    $("conn").className = cls;
    $("connText").textContent = t(key);
  }

  function confirmClick(btn, fn) {
    if (btn.classList.contains("confirm")) {
      btn.classList.remove("confirm");
      btn.textContent = btn.dataset.label;
      return fn();
    }
    btn.dataset.label = btn.textContent;
    btn.classList.add("confirm");
    btn.textContent = t("sure");
    setTimeout(() => {
      if (btn.classList.contains("confirm")) { btn.classList.remove("confirm"); btn.textContent = btn.dataset.label; }
    }, 3000);
  }

  function button(label, cls, onClick) {
    const b = document.createElement("button");
    b.textContent = label;
    if (cls) b.className = cls;
    b.onclick = () => onClick(b);
    return b;
  }

  function setInput(id, value) {
    const el = $(id);
    if (document.activeElement !== el) el.value = value;
  }


  function render() {
    if (!state) return;
    const s = state;
    const langs = (s.langs || []).join(" ");
    if (langs && document.activeElement !== langSel) {
      if (![...langSel.options].some((o) => o.value === langs)) langSel.append(Object.assign(document.createElement("option"), { value: langs, textContent: "🌐 " + langs.toUpperCase().replace(/ /g, "+") }));
      langSel.value = langs;
    }
    // The widget's first language changed: the panel follows it (reloads once in that language).
    const main = (s.langs || [])[0];
    if (main && main !== lang && (main === "en" || main === "fr") && !params.get("lang") && !DEMO) {
      try { localStorage.setItem("faelyn-panel-lang", main); location.reload(); return; } catch (e) { /* stays as is */ }
    }

    if (notesUI && s.notes) {
      notesUI.update(s);
      $("notesSmall").textContent = s.notes.current || "";
    }
    if (presetUI && s.presets) {
      presetUI.update(s);
      $("presetCount").textContent = String(Object.keys(s.presets).length || "");
    }
    if (inboxUI && s.inbox) {
      const n = inboxUI.update(s);
      $("inboxCount").textContent = n ? `${n} ●` : "";
      $("inboxBadge").textContent = n ? String(n) : "";
    }
    if (layoutEditor && s.layout) {
      layoutEditor.update(s);
      $("layoutSmall").textContent = `${s.layout.count} · ${s.layout.sizes.map(Math.round).join("/")}`;
    }
    $("taskCount").textContent = t("openTasks", { open: s.tasks.open, done: s.tasks.done });
    renderWindows();
    if (guide && !guideReady) { guideReady = true; guide.refresh(); }
    $("mCheck").classList.toggle("on", !!s.check);
    $("mStrike").classList.toggle("on", !!s.strike);
    $("mReactions").classList.toggle("on", !!s.funOn);
    $("mReactions").disabled = !s.fun;
    $("mSounds").classList.toggle("on", !!s.funSound);
    $("mSounds").disabled = !s.fun || !s.funOn;
    if (document.activeElement !== $("mSmileys")) $("mSmileys").value = s.smileys || "only";
    $("mSmileys").disabled = !s.fun || !s.funOn;
    $("mMentions").classList.toggle("on", !!s.mentions);
    $("mMentions").disabled = !s.fun || !s.funOn;
  }

  let guideReady = false;

  // ---- Windows tab: each window's views, title, pomodoro line, and its OBS source (scene status, size) ----
  let obsInfo = null; // { scene, sources: { "" | window name: { name, width, height, inScene, enabled, itemId } } }
  const VIEWS = ["tasks", "challenges", "requests", "thanks", "chat", "notes", "pomo"];
  const viewLabel = (v) => (v === "pomo" ? t("pomodoro") : t(v));

  async function refreshObs() {
    if (DEMO || !bridge || !bridge.isReady()) { renderWindows(); return; }
    try {
      const sc = await bridge.request("GetCurrentProgramScene");
      const scene = sc.currentProgramSceneName || sc.sceneName;
      const items = (await bridge.request("GetSceneItemList", { sceneName: scene })).sceneItems || [];
      const sources = {};
      for (const x of await bridge.overlaySources()) {
        if (x.win in sources) continue;
        const it = items.find((i) => i.sourceName === x.name);
        sources[x.win] = { name: x.name, width: x.width, height: x.height, inScene: !!it, enabled: !!(it && it.sceneItemEnabled), itemId: it ? it.sceneItemId : null };
      }
      obsInfo = { scene, sources };
    } catch (e) { obsInfo = null; }
    $("sceneName").textContent = obsInfo ? `🎬 ${obsInfo.scene}` : "";
    renderWindows();
  }

  function obsStatus(win) {
    if (!obsInfo) return { cls: "", text: t("obsUnknown") };
    const src = obsInfo.sources[win];
    if (!src) return { cls: "bad", text: t("obsMissing") };
    if (!src.inScene) return { cls: "warn", text: `${t("obsOtherScene")} · ${src.width}×${src.height}` };
    return src.enabled ? { cls: "ok", text: `${t("obsInScene")} · ${src.width}×${src.height}` } : { cls: "warn", text: `${t("obsHidden")} · ${src.width}×${src.height}` };
  }

  async function setVisible(win, on) {
    const src = obsInfo && obsInfo.sources[win];
    if (DEMO) return toast(`→ ${on ? t("showSrc") : t("hideSrc")} ${win || t("mainCard")}`);
    if (!src || src.itemId === null) return;
    try { await bridge.request("SetSceneItemEnabled", { sceneName: obsInfo.scene, sceneItemId: src.itemId, sceneItemEnabled: on }); }
    catch (e) { toast(t("sizeFailed", { error: e.message })); }
    refreshObs();
  }

  async function resizeWindow(win, w, h) {
    w = Math.round(Number(w));
    h = Math.round(Number(h));
    if (!(w >= 100 && h >= 60)) return toast("?");
    if (DEMO) return toast(`→ ${win} ${w}×${h}`);
    const src = obsInfo && obsInfo.sources[win];
    if (!src) return toast(t("obsMissing"));
    try { await bridge.setSourceSize(src.name, w, h); toast(t("resized")); } catch (e) { toast(t("sizeFailed", { error: e.message })); }
    refreshObs();
  }

  function renderWindows() {
    if (!state) return;
    const box = $("winList");
    // Don't rebuild under the cursor (a size being typed).
    if (box.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text !== undefined ? { textContent: text } : {});
    const main = obsStatus("");
    const mo = $("mainObs");
    mo.replaceChildren(el("span", "obs " + main.cls, main.text));
    const ms = obsInfo && obsInfo.sources[""];
    if (ms && ms.inScene) mo.append(button(ms.enabled ? t("hideSrc") : t("showSrc"), "", () => setVisible("", !ms.enabled)));
    const wins = state.windows || {};
    const names = Object.keys(wins);
    box.replaceChildren();
    let missing = 0;
    if (!names.length) box.append(el("div", "block muted", t("noWindows")));
    for (const name of names) {
      const w = wins[name];
      const st = obsStatus(name);
      if (st.cls === "bad") missing++;
      const b = el("div", "block win");
      const h = el("h3");
      h.append(el("span", "", `🪟 ${name}`), el("small", "obs " + st.cls, st.text));
      const chips = el("div", "chips");
      for (const v of VIEWS) {
        const on = (w.views || []).includes(v);
        chips.append(button(viewLabel(v), on ? "on" : "", () => { send(`windows-views ${name} ${on ? "-" : "+"}${v}`); }));
      }
      const row = el("div", "row");
      row.append(
        button(`${t("titleOnOff")}`, w.title ? "on" : "", () => send(`windows-title ${name} ${w.title ? "off" : "on"}`)),
        button(`${t("pomoLine")}`, state.pomoWin === name ? "on" : "", () => send(`windows-pomo ${name} ${state.pomoWin === name ? "off" : "on"}`)),
      );
      const obsRow = el("div", "row");
      const src = obsInfo && obsInfo.sources[name];
      if (src && src.inScene) obsRow.append(button(src.enabled ? t("hideSrc") : t("showSrc"), "", () => setVisible(name, !src.enabled)));
      if (obsInfo && !src) obsRow.append(button(t("addObs"), "", () => { send(`windows-obs ${name}`); setTimeout(refreshObs, 1500); }));
      if (src || DEMO) {
        const wi = el("input");
        wi.type = "number";
        wi.value = src ? src.width : 380;
        const hi = el("input");
        hi.type = "number";
        hi.value = src ? src.height : 600;
        obsRow.append(wi, el("span", "muted", "×"), hi, button(t("apply"), "", () => resizeWindow(name, wi.value, hi.value)));
      }
      obsRow.append(button("🗑", "bad", (btn) => confirmClick(btn, () => { send(`windows-remove ${name}`); setTimeout(refreshObs, 1500); })));
      b.append(h, chips, row, obsRow, el("div", "muted", `overlay.html?window=${name}`));
      box.append(b);
    }
    $("winBadge").textContent = missing ? String(missing) : "";
  }

  $("mThanksReset").onclick = () => confirmClick($("mThanksReset"), () => send("thanks-clear"));
  $("mClean").onclick = () => send("tasks-clean all");
  $("mReset").onclick = () => confirmClick($("mReset"), () => send("tasks-reset"));
  $("mCheck").onclick = () => send(`tasks-config check ${state && state.check ? "off" : "on"}`);
  $("mStrike").onclick = () => send(`tasks-config strike ${state && state.strike ? "off" : "on"}`);
  $("mReactions").onclick = () => send(`reactions-config ${state && state.funOn ? "off" : "on"}`);
  $("mMentions").onclick = () => send(`reactions-config mentions ${state && state.mentions ? "off" : "on"}`);
  $("mSmileys").onchange = (e) => send(`reactions-config smileys ${e.target.value}`);
  $("mSounds").onclick = () => send(`reactions-config sounds ${state && state.funSound ? "off" : "on"}`);

  function savedTab() {
    let name = "";
    try { name = localStorage.getItem("faelyn-panel-tab") || ""; } catch (e) { /* not kept */ }
    return document.querySelector(`#tabs button[data-tab="${name}"]`) ? name : "layout";
  }

  function demoHistory(q) {
    const all = [
      { at: Date.now() - 300000, login: "julichan", name: "julichan", color: "#9146FF", text: "the pomodoro is a nice touch" },
      { at: Date.now() - 200000, login: "mevdione", name: "Mevdione", color: "#FF7F50", text: "anyone else studying chemistry?" },
      { at: Date.now() - 100000, login: "julichan", name: "julichan", color: "#9146FF", text: "chemistry here too!" },
    ];
    const w = String(q.text || "").toLowerCase();
    const u = String(q.user || "").toLowerCase();
    return all.filter((m) => (!w || m.text.includes(w)) && (!u || m.login.includes(u)));
  }

  let overlaySource = null;
  async function findSource() {
    if (!bridge || !bridge.isReady()) return;
    $("sizeSource").textContent = t("sourceSearching");
    try { overlaySource = await bridge.findOverlaySource(((cfg.obsWebSocket || {}).sourceName || "").trim()); }
    catch (e) { overlaySource = null; }
    showSource();
  }
  function showSource() {
    if (!overlaySource) { $("sizeSource").textContent = t("sourceNone"); return; }
    $("sizeSource").textContent = `${overlaySource.name} · ${overlaySource.width}×${overlaySource.height}`;
    setInput("cardW", overlaySource.width);
    setInput("cardH", overlaySource.height);
  }
  async function applySize(w, h) {
    w = Math.round(Number(w));
    h = Math.round(Number(h));
    if (DEMO) return toast(`→ ${w}×${h}`);
    if (!(w >= 100 && h >= 60)) return toast("?");
    if (!overlaySource) await findSource();
    if (!overlaySource) return toast(t("sourceNone"));
    try {
      await bridge.setSourceSize(overlaySource.name, w, h);
      Object.assign(overlaySource, { width: w, height: h });
      $("cardW").value = w;
      $("cardH").value = h;
      showSource();
      toast(t("sizeDone"));
    } catch (e) { toast(t("sizeFailed", { error: e.message })); }
  }
  $("winAdd").onclick = () => {
    const n = $("winName").value.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_-]{0,19}$/.test(n) || /^\d+$/.test(n)) return toast("?");
    send(`windows-views ${n} none`);
    $("winName").value = "";
    setTimeout(refreshObs, 1500);
  };
  $("winName").onkeydown = (e) => { if (e.key === "Enter") $("winAdd").click(); };
  $("sizeApply").onclick = () => applySize($("cardW").value, $("cardH").value);
  $("sizeFind").onclick = () => findSource();
  for (const b of document.querySelectorAll("#sizeBox .preset")) b.onclick = () => applySize(b.dataset.w, b.dataset.h);

  if (DEMO) {
    conn("wait", "demo");
    const now = Date.now();
    state = {
      prefix: "!f-", langs: ["en", "fr"], views: { tasks: true, challenges: true, requests: true, thanks: false, chat: true }, chatCount: 8,
      layout: { count: 2, direction: "rows", sizes: [60, 40], assign: { chat: 2 } },
      groups: [["tasks", "requests"], ["challenges", "chat"]],
      inbox: [
        { id: "d1", at: now - 600000, login: "mevdione", name: "Mevdione", color: "#FF7F50", text: "@Kalli_gAtor which book is that?", why: ["mention"], read: true },
        { id: "d2", at: now - 240000, login: "newbie42", name: "Newbie42", color: "#2ECC71", text: "hi everyone, first time here!", why: ["new"], read: false },
        { id: "d3", at: now - 60000, login: "azalia958", name: "Azalia958", color: "#1E90FF", text: "@Kalli_gAtor do you take breaks every hour?", why: ["mention"], read: false },
      ],
      inboxOptions: { questions: false, newChatters: true, ping: true }, inboxOn: true, historyOn: true,
      notes: { current: "rules", pages: [{ name: "rules", text: "# Chat rules\n- Be **kind**\n- No spoilers" }, { name: "schedule", text: "# This week\n- Mon: study" }] },
      presets: { "Study session": { saved: now - 86400000, settings: {} }, "Just chatting": { saved: now - 3600000, settings: {} } },
      windows: { right: { views: ["chat", "notes"], layout: { count: 1, direction: "rows", sizes: [100], assign: {} }, title: false },
        top: { views: ["pomo"], layout: { count: 1, direction: "rows", sizes: [100], assign: {} }, title: true } },
      pomoWin: "",
      groupBy: "challenge", title: "Study with me", check: true, strike: true, fun: true, funOn: true, funSound: true, smileys: "only", mentions: true,
      pomo: { enabled: true, phase: "focus", cycle: 2, cycles: 4, focus: 25, brk: 5, auto: true, paused: false, endsAt: now + 1122000, remaining: 0 },
      tasks: { people: 4, open: 6, done: 5 }, thanks: { present: 3, followers: 2, known: 27, live: true, followersMode: "on" },
      requests: [{ n: 1, text: "Sing the ending theme!", name: "julichan" }, { n: 2, text: "Show us your cat 🐱", name: "Mevdione" }],
      challenges: [
        { n: 1, name: "Pushups", join: true, self: false, people: [{ login: "azalia958", name: "Azalia958", points: 42 }, { login: "julichan", name: "julichan", points: 35 }, { login: "kalli_gator", name: "Kalli_gAtor", points: 20 }] },
        { n: 2, name: "Pages read", join: true, self: true, people: [{ login: "mevdione", name: "Mevdione", points: 30 }] },
      ],
    };
    obsInfo = { scene: "Study", sources: { "": { name: "Faelyn widget", width: 380, height: 600, inScene: true, enabled: true, itemId: 1 },
      right: { name: "Faelyn window right", width: 380, height: 600, inScene: true, enabled: false, itemId: 2 } } };
    $("sceneName").textContent = "🎬 Study";
    render();
    overlaySource = { name: "Faelyn widget", width: 380, height: 600 };
    showSource();
    showTab(savedTab());
    return;
  }

  const o = cfg.obsWebSocket || {};
  if (!o.enabled || !window.FaelynObsBridge) { conn("", "disabled"); showTab(savedTab()); return; }
  bridge = window.FaelynObsBridge({
    url: o.url, password: o.password,
    onStatus: (st) => {
      if (st === "connected") { conn("wait", "waiting"); bridge && bridge.send({ kind: "hello" }); setTimeout(findSource, 300); setTimeout(refreshObs, 500); }
      else if (st === "badPassword") conn("", "badPassword");
      else { state = null; conn("", "connecting"); }
    },
    onReady: () => bridge && bridge.send({ kind: "hello" }),
    onMessage: (m) => {
      if (m.kind === "historyResult") { if (inboxUI) inboxUI.historyResult(m); return; }
      if (m.kind === "presetImported") { if (presetUI) presetUI.imported(m); return; }
      if (m.kind !== "state") return;
      state = m.state;
      conn("ok", "connected");
      render();
    },
  });
  setInterval(() => { if (bridge && bridge.isReady() && !state) bridge.send({ kind: "hello" }); }, 3000);
  setInterval(refreshObs, 8000);
  showTab(savedTab());
})();
