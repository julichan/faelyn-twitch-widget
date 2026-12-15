(() => {
  "use strict";

  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  const params = new URLSearchParams(location.search);
  const DEMO = params.has("demo");
  // control.html?playground: inside the playground page, talking to its overlay through the page (no OBS),
  // without the command bar (the playground has its own).
  const PLAYGROUND = params.has("playground") && window.parent !== window;
  // Panel display language: ?lang=, else the one picked in the panel (🖥), else "auto" = the widget's first
  // language (remembered from the overlay). The 🌐 selector is something else: the widget's languages.
  const PANEL_LANGS = ["en", "fr"];
  let savedLang = "";
  let panelChoice = "auto";
  try {
    savedLang = localStorage.getItem("faelyn-panel-lang") || "";
    panelChoice = localStorage.getItem("faelyn-panel-ui-lang") || "auto";
  } catch (e) { /* not kept */ }
  if (!PANEL_LANGS.includes(panelChoice)) panelChoice = "auto";
  const first = params.get("lang") || (panelChoice !== "auto" ? panelChoice : "") || savedLang || (Array.isArray(cfg.languages) ? cfg.languages[0] : "en");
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
      connecting: "Connecting to OBS…", disabled: "Set obsWebSocket.enabled and password in config.connection.js",
      badPassword: "OBS refused the password (config.connection.js → obsWebSocket.password)", notConnected: "Not connected",
      demo: "Demo mode: buttons only show the command", idle: "Ready", done: "Session done", paused: "paused",
      noTitle: "(default: channel + clock)", openTasks: "{open} open · {done} done", thanks: "Thanks",
      chat: "Chat", layout: "Layout", inbox: "Inbox", history: "Chat history", presets: "Presets", thanksReset: "Reset attendance counts",
      cardSize: "Card size (OBS source)", apply: "Apply", find: "Find again", presetTall: "Tall 380×600", presetTallXl: "Tall XL 420×900",
      presetWide: "Wide strip 900×300", sourceNone: "overlay source not found: set obsWebSocket.sourceName in config.connection.js",
      sourceSearching: "looking for the overlay source…", sizeDone: "Card resized", sizeFailed: "OBS refused: {error}", thanksInfo: "Thanks: {present} subscriber(s) and {followers} follower(s) here this stream, {known} known · {live}{note}",
      followersNoScope: " · followers not counted: run setup.html again",
      langTitle: "Widget languages: what viewers see and the chat command words (the first one is the default)",
      panelLangTitle: "Control panel language (only this panel)", auto: "Auto",
      tabLive: "Live", tabDisplay: "Display", tabWindows: "Windows", mainCard: "Main card", newWindow: "New window",
      newWindowHint: "Letters, digits, - or _. With the OBS connection, its browser source is added to the current scene.",
      obsInScene: "✔ in the scene", obsHidden: "hidden in the scene", obsOtherScene: "not in this scene", obsMissing: "no OBS source",
      obsUnknown: "OBS not connected", showSrc: "Show", hideSrc: "Hide", addObs: "Add to OBS", titleOnOff: "Title", pomoLine: "Pomodoro line",
      you: "you", pomoNowhere: "Pomodoro hidden", pomoGraphicIn: "Graphic in {where}", pomoLineIn: "Line in {where}", mainWhere: "the main card",
      winWhere: "window {name}", noWindows: "No extra window yet.", resized: "Resized",
      live: "live", offline: "offline (not counting)", playground: "Playground: this panel drives the overlay on the left", admin: "Admin", extraWinNote: "Check main window setting for control",
      features: "Features", viewTitles: "Titles", pomoEnabled: "Pomodoro timer", inboxQuestions: "Inbox questions", on: "On", off: "Off",
      soundTrigger: "Sound trigger", soundPeople: "People needed", soundCooldown: "Pause between sounds (s)", reactShown: "Shown for (s)",
      bindsTitle: "Smileys → reactions", bindsHint: "In chat, these count as the reaction's command (sound included). Emoji, Twitch emotes or any word like xD.",
      bindPh: "smileys, space-separated", react_laugh: "Laugh", react_applause: "Applause", react_boo: "Boo",
      funOffCfg: "off in config.features.js (fun.enabled)",
      accessTitle: "Who can use", whoWidget: "The widget (tasks…)", whoReact: "Reactions", reqPerViewer: "Requests per viewer",
      whoEveryone: "Everyone", whoSubs: "Subscribers", whoVips: "VIPs", whoMods: "Moderators",
      accessHint: "The streamer, admins, mods and allowedUsers (config.features.js) can always use it.",
      queuesTitle: "Queues & timing", tHold: "A short view stays (s)", tSwitch: "Wait before the next view (s)",
      tPause: "Scroll pause, top and bottom (s)", tSpeed: "Scroll speed (px/s)", tLang: "Languages switch every (s)", tReset: "Back to config",
      scenePresets: "Presets by OBS scene", assign: "Assign",
      scenePresetsHint: "When a scene goes live, its preset loads (bold = the current scene). Scenes without one change nothing.",
      rights: "Rights", rightsBy: "Who can change admins and mods", rightsStreamer: "Streamer only", rightsAdmins: "Streamer and admins",
      admins: "Admins", mods: "Mods", adminsHint: "(streamer rights)", modsHint: "(mod commands without the Twitch badge)",
      loginPh: "Twitch login", fromCfg: "in config.features.js", removeX: "Remove {login}",
      layoutWait: "The window and layout controls appear once the panel is connected to the overlay (OBS open, overlay source loaded).",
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
      disabled: "Renseigne obsWebSocket.enabled et password dans config.connection.js",
      badPassword: "OBS a refusé le mot de passe (config.connection.js → obsWebSocket.password)", notConnected: "Non connecté",
      demo: "Mode démo : les boutons affichent seulement la commande", idle: "Prêt", done: "Session terminée",
      paused: "en pause", noTitle: "(par défaut : chaîne + horloge)", openTasks: "{open} en cours · {done} finies", thanks: "Merci",
      chat: "Chat", layout: "Disposition", inbox: "Boîte de réception", history: "Historique du chat", presets: "Profils", thanksReset: "Remettre les présences à zéro",
      cardSize: "Taille de la carte (source OBS)", apply: "Appliquer", find: "Rechercher", presetTall: "Haute 380×600",
      presetTallXl: "Haute XL 420×900", presetWide: "Bande large 900×300",
      sourceNone: "source de l'overlay introuvable : renseigne obsWebSocket.sourceName dans config.connection.js",
      sourceSearching: "recherche de la source de l'overlay…", sizeDone: "Carte redimensionnée", sizeFailed: "OBS a refusé : {error}", thanksInfo: "Merci : {present} abonné(s) et {followers} follower(s) présent(s), {known} connu(s) · {live}{note}",
      followersNoScope: " · followers non comptés : relance setup.html",
      langTitle: "Langues du widget : ce que voient les viewers et les mots des commandes (la première est celle par défaut)",
      panelLangTitle: "Langue du panneau de contrôle (ce panneau seulement)", auto: "Auto",
      tabLive: "Live", tabDisplay: "Affichage", tabWindows: "Fenêtres", mainCard: "Carte principale", newWindow: "Nouvelle fenêtre",
      newWindowHint: "Lettres, chiffres, - ou _. Avec la connexion OBS, sa source navigateur est ajoutée à la scène actuelle.",
      obsInScene: "✔ dans la scène", obsHidden: "masquée dans la scène", obsOtherScene: "pas dans cette scène", obsMissing: "pas de source OBS",
      obsUnknown: "OBS non connecté", showSrc: "Afficher", hideSrc: "Masquer", addObs: "Ajouter à OBS", titleOnOff: "Titre", pomoLine: "Ligne pomodoro",
      you: "toi", pomoNowhere: "Pomodoro masqué", pomoGraphicIn: "Graphique dans {where}", pomoLineIn: "Ligne dans {where}", mainWhere: "la carte principale",
      winWhere: "la fenêtre {name}", noWindows: "Pas encore de fenêtre en plus.", resized: "Redimensionnée",
      live: "en live", offline: "hors live (pas de comptage)", playground: "Playground : ce panneau pilote l'overlay à gauche", admin: "Admin",
      extraWinNote: "Voir les réglages de la fenêtre principale pour le contrôle",
      features: "Fonctions", viewTitles: "Titres", pomoEnabled: "Minuteur pomodoro", inboxQuestions: "Questions (boîte)", on: "Oui", off: "Non",
      soundTrigger: "Déclenchement des sons", soundPeople: "Personnes nécessaires", soundCooldown: "Pause entre deux sons (s)", reactShown: "Affichée (s)",
      bindsTitle: "Smileys → réactions", bindsHint: "Dans le chat, ils comptent comme la commande de la réaction (son compris). Emoji, emotes Twitch ou un mot comme xD.",
      bindPh: "smileys, séparés par des espaces", react_laugh: "Rire", react_applause: "Applaudissements", react_boo: "Bouh",
      funOffCfg: "désactivées dans config.features.js (fun.enabled)",
      accessTitle: "Qui peut l'utiliser", whoWidget: "Le widget (tâches…)", whoReact: "Les réactions", reqPerViewer: "Demandes par viewer",
      whoEveryone: "Tout le monde", whoSubs: "Abonnés", whoVips: "VIP", whoMods: "Modérateurs",
      accessHint: "Le streamer, les admins, les modos et allowedUsers (config.features.js) peuvent toujours l'utiliser.",
      queuesTitle: "Files et rythme", tHold: "Une vue courte reste (s)", tSwitch: "Attente avant la vue suivante (s)",
      tPause: "Pause du défilement, en haut et en bas (s)", tSpeed: "Vitesse de défilement (px/s)", tLang: "Changement de langue toutes les (s)", tReset: "Revenir à la config",
      scenePresets: "Profils par scène OBS", assign: "Associer",
      scenePresetsHint: "Quand une scène passe à l'antenne, son profil se charge (en gras = la scène actuelle). Les scènes sans profil ne changent rien.",
      rights: "Droits", rightsBy: "Qui peut changer admins et modos", rightsStreamer: "Le streamer seul", rightsAdmins: "Le streamer et les admins",
      admins: "Admins", mods: "Modos", adminsHint: "(droits du streamer)", modsHint: "(commandes modo sans le badge Twitch)",
      loginPh: "login Twitch", fromCfg: "dans config.features.js", removeX: "Retirer {login}",
      layoutWait: "Les réglages des fenêtres et de la disposition apparaissent une fois le panneau connecté à l'overlay (OBS ouvert, source de l'overlay chargée).",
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
  const layoutEditor = window.FaelynLayoutEditor
    ? window.FaelynLayoutEditor(document.getElementById("layoutBox"), { lang, send: (c) => send(c), windowInfo: (win) => windowInfo(win) })
    : null;
  // Windows mode, and in canvas mode the miniature of the OBS canvas; picking a box there picks that window below.
  const canvasEditor = window.FaelynCanvasEditor
    ? window.FaelynCanvasEditor(document.getElementById("canvasBox"), { lang, obs: !PLAYGROUND, send: (c) => send(c), onSelect: (n) => layoutEditor && layoutEditor.select(n) })
    : null;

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

  // Panel display language (this dock only): Auto follows the widget's first language.
  const panelLangSel = $("panelLangSel");
  panelLangSel.title = t("panelLangTitle");
  for (const l of ["auto", ...PANEL_LANGS]) {
    panelLangSel.append(Object.assign(document.createElement("option"), {
      value: l, textContent: "🖥 " + (l === "auto" ? t("auto") : l.toUpperCase()), title: l === "auto" ? t("auto") : LANG_NAMES[l] ? LANG_NAMES[l].name : l,
    }));
  }
  panelLangSel.value = panelChoice;
  panelLangSel.hidden = PLAYGROUND; // the playground's "Display language" sets it
  panelLangSel.onchange = () => {
    try { localStorage.setItem("faelyn-panel-ui-lang", panelLangSel.value); } catch (e) { /* not kept */ }
    location.reload();
  };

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
  if (PLAYGROUND) $("cmdbar").hidden = true;
  const guide = !PLAYGROUND && window.FaelynCommandGuide ? window.FaelynCommandGuide({
    container: $("cmdguide"), users: { streamer: { name: t("you"), badges: [], label: "" } }, badge: () => document.createElement("span"),
    examples: window.FAELYN_COMMAND_EXAMPLES, prefix: prefixOf, langs: () => (state && state.langs) || [lang],
    current: () => "streamer", setCurrent: () => {}, fixedUser: true, commandsOnly: true, uiLang: () => lang,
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


  function render() {
    $("layoutWait").hidden = !!(state && state.layout);
    $("layoutBox").hidden = !(state && state.layout);
    $("canvasBox").hidden = !(state && state.layout);
    if (!state) return;
    const s = state;
    const langs = (s.langs || []).join(" ");
    if (langs && document.activeElement !== langSel) {
      if (![...langSel.options].some((o) => o.value === langs)) langSel.append(Object.assign(document.createElement("option"), { value: langs, textContent: "🌐 " + langs.toUpperCase().replace(/ /g, "+") }));
      langSel.value = langs;
    }
    // The widget's first language changed: the panel follows it (reloads once in that language).
    const main = (s.langs || [])[0];
    if (main && main !== lang && PANEL_LANGS.includes(main) && panelChoice === "auto" && !params.get("lang") && !DEMO) {
      try { localStorage.setItem("faelyn-panel-lang", main); location.reload(); return; } catch (e) { /* stays as is */ }
    }

    renderScenePresets(s);
    if (presetUI && s.presets) {
      presetUI.update(s);
      $("presetCount").textContent = String(Object.keys(s.presets).length || "");
    }
    // Inbox and chat history: their tabs (and their work in the panel) only while switched on.
    showFeatureTab("inbox", !!s.inboxOn);
    showFeatureTab("history", !!s.historyOn);
    if (inboxUI && s.inbox && (s.inboxOn || s.historyOn)) {
      const unread = inboxUI.update(s);
      const n = s.inboxOn ? unread : 0;
      $("inboxCount").textContent = n ? `${n} ●` : "";
      $("inboxBadge").textContent = n ? String(n) : "";
    } else $("inboxBadge").textContent = "";
    if (canvasEditor && s.layout) canvasEditor.update(s);
    if (layoutEditor && s.layout) layoutEditor.update(s);
    $("taskCount").textContent = t("openTasks", { open: s.tasks.open, done: s.tasks.done });
    if (guide && !guideReady) { guideReady = true; guide.refresh(); }
    $("mCheck").classList.toggle("on", !!s.check);
    $("mStrike").classList.toggle("on", !!s.strike);
    renderReactions(s);
    renderRights(s.rights);
    renderAdmin(s);
  }

  // Admin: who can use (widget, reactions, requests per viewer) and the queue timings.
  function renderAdmin(s) {
    const setVal = (id, v) => { if (v != null && document.activeElement !== $(id)) $(id).value = v; };
    if (s.access) { setVal("aWidget", s.access.widget); setVal("aReact", s.access.reactions); }
    setVal("aReqMax", s.reqMax);
    if (s.timing) { setVal("tHold", s.timing.hold); setVal("tSwitch", s.timing.switch); setVal("tPause", s.timing.pause); setVal("tLang", s.timing.lang); }
    setVal("tSpeed", s.scrollSpeed);
  }
  $("aWidget").onchange = (e) => send(`settings-access ${e.target.value}`);
  $("aReact").onchange = (e) => send(`settings-access reactions ${e.target.value}`);
  $("aReqMax").onchange = (e) => send(`requests-config limit ${Math.min(20, Math.max(1, Math.round(Number(e.target.value) || 1)))}`);
  for (const [id, key] of [["tHold", "hold"], ["tSwitch", "switch"], ["tPause", "pause"], ["tLang", "languages"]]) {
    $(id).onchange = (e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0) send(`settings-timing ${key} ${n}`); };
  }
  $("tSpeed").onchange = (e) => send(`settings-scroll ${Math.max(1, Math.round(Number(e.target.value) || 25))}`);
  $("tReset").onclick = () => confirmClick($("tReset"), () => send("settings-timing reset"));

  function showFeatureTab(name, on) {
    const btn = document.querySelector(`#tabs button[data-tab="${name}"]`);
    if (btn.hidden === !on) return;
    btn.hidden = !on;
    if (!on && btn.classList.contains("on")) showTab("windows");
  }

  // Main window's features (besides its views): [label key, is on?, command (on|off), available?].
  const FEATURES = [
    ["pomoEnabled", (s) => !!(s.pomo || {}).enabled, (x) => `pomo-config ${x}`],
    ["inbox", (s) => !!s.inboxOn, (x) => `settings-inbox ${x}`],
    ["inboxQuestions", (s) => !!(s.inboxOptions || {}).questions, (x) => `settings-inbox questions ${x}`, (s) => !!s.inboxOn],
    ["history", (s) => !!s.historyOn, (x) => `settings-history ${x}`],
  ];

  // Reactions tab: switches, the sound trigger, and the smileys bound to each reaction.
  const REACTS = [["laugh", "😂"], ["applause", "👏"], ["boo", "👻"]];
  function toggle(btn, label, on, disabled) {
    btn.textContent = `${label}: ${t(on ? "on" : "off")}`;
    btn.classList.toggle("on", on);
    btn.disabled = disabled;
  }
  function renderReactions(s) {
    const off = !s.fun;
    $("rNote").textContent = off ? t("funOffCfg") : "";
    toggle($("rOn"), t("reactions"), !!s.funOn, off);
    toggle($("rSounds"), t("sounds"), !!s.funSound, off || !s.funOn);
    toggle($("rMentions"), t("mentions"), !!s.mentions, off || !s.funOn);
    for (const [id, v] of [["rPeople", s.soundMinUsers], ["rCooldown", s.soundCooldown], ["rShown", s.reactSeconds]]) {
      if (document.activeElement !== $(id) && v != null) $(id).value = v;
      $(id).disabled = off || !s.funOn;
    }
    if (document.activeElement !== $("mSmileys")) $("mSmileys").value = s.smileys || "only";
    $("mSmileys").disabled = off || !s.funOn;
    const box = $("rBinds");
    // Don't redraw under a field being typed in.
    if (box.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    box.replaceChildren();
    const binds = s.smileyBinds || {};
    for (const [name, emoji] of REACTS) {
      const line = document.createElement("div");
      line.className = "bind";
      const head = document.createElement("div");
      head.className = "row";
      head.append(Object.assign(document.createElement("b"), { textContent: `${emoji} ${t("react_" + name)}` }));
      const chips = document.createElement("div");
      chips.className = "chips";
      for (const sm of binds[name] || []) {
        const b = button(sm + " ✕", "", () => send(`reactions-config bind remove ${sm}`));
        b.title = t("removeX", { login: sm });
        chips.append(b);
      }
      if (!(binds[name] || []).length) chips.append(Object.assign(document.createElement("span"), { className: "muted", textContent: t("none") }));
      const add = document.createElement("div");
      add.className = "row";
      const input = Object.assign(document.createElement("input"), { type: "text", placeholder: t("bindPh"), maxLength: 120 });
      const go = button(t("add"), "", () => {
        const words = input.value.trim().split(/\s+/).filter(Boolean);
        if (words.length) send(`reactions-config bind ${name} ${words.join(" ")}`);
        input.value = "";
        input.blur();
      });
      input.onkeydown = (e) => { if (e.key === "Enter") go.click(); };
      add.append(input, go);
      line.append(head, chips, add);
      box.append(line);
    }
  }
  $("rOn").onclick = () => send(`reactions-config ${state && state.funOn ? "off" : "on"}`);
  $("rSounds").onclick = () => send(`reactions-config sounds ${state && state.funSound ? "off" : "on"}`);
  $("rMentions").onclick = () => send(`reactions-config mentions ${state && state.mentions ? "off" : "on"}`);
  $("rPeople").onchange = (e) => send(`reactions-config sounds threshold ${Math.max(1, Math.round(Number(e.target.value) || 1))}`);
  $("rCooldown").onchange = (e) => send(`reactions-config sounds cooldown ${Math.max(0, Math.round(Number(e.target.value) || 0))}`);
  $("rShown").onchange = (e) => send(`reactions-config duration ${Math.max(1, Math.round(Number(e.target.value) || 1))}`);

  // Rights: who manages them, then the admins and mods (config ones locked, live ones removable).
  function renderRights(r) {
    if (!r) return;
    if (document.activeElement !== $("mRightsBy")) $("mRightsBy").value = r.by;
    for (const [key, box, cfgList] of [["admins", "mAdmins", r.cfgAdmins], ["mods", "mMods", r.cfgMods]]) {
      const el = $(box);
      el.replaceChildren();
      for (const login of cfgList) el.append(Object.assign(document.createElement("span"), { className: "lock", textContent: "🔒 " + login, title: t("fromCfg") }));
      for (const login of r[key].filter((u) => !cfgList.includes(u))) {
        const b = button(login + " ✕", "", (btn) => confirmClick(btn, () => send(`settings-${key} remove ${login}`)));
        b.title = t("removeX", { login });
        el.append(b);
      }
      if (!el.children.length) el.append(Object.assign(document.createElement("span"), { className: "muted", textContent: t("none") }));
    }
  }
  $("mRightsBy").onchange = (e) => send(`settings-rights ${e.target.value}`);
  for (const [key, input, btn] of [["admins", "mAdminName", "mAdminAdd"], ["mods", "mModName", "mModAdd"]]) {
    $(input).placeholder = t("loginPh");
    $(btn).onclick = () => {
      const login = $(input).value.trim().toLowerCase().replace(/^@/, "");
      if (!/^[a-z0-9_]{1,25}$/.test(login)) return toast("?");
      send(`settings-${key} add ${login}`);
      $(input).value = "";
    };
    $(input).onkeydown = (e) => { if (e.key === "Enter") $(btn).click(); };
  }

  let guideReady = false;

  // ---- Windows tab: the layout editor (window picker, views, layout); the main window also shows its OBS source ----
  let obsInfo = null; // { scene, sources: { "" | window name: { name, width, height, inScene, enabled, itemId } } }

  async function refreshObs() {
    if (DEMO || PLAYGROUND || !bridge || !bridge.isReady()) { if (layoutEditor) layoutEditor.refresh(); return; }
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
      const scenes = ((await bridge.request("GetSceneList")).scenes || []).map((x) => x.sceneName).reverse();
      obsInfo = { scene, sources, scenes };
    } catch (e) { obsInfo = null; }
    $("sceneName").textContent = obsInfo ? `🎬 ${obsInfo.scene}` : "";
    if (layoutEditor) layoutEditor.refresh();
    if (state) renderScenePresets(state);
  }

  // Presets by OBS scene: the assignments (✕ removes), and a scene + preset pair to add.
  function renderScenePresets(s) {
    $("sceneBlock").hidden = PLAYGROUND; // no OBS scenes in the playground
    const map = s.scenePresets || {};
    const presets = Object.keys(s.presets || {});
    const box = $("sceneList");
    box.replaceChildren();
    for (const [scene, preset] of Object.entries(map)) {
      const row = document.createElement("div");
      row.className = "row";
      const missing = !presets.some((p) => p.toLowerCase() === preset.toLowerCase());
      row.append(Object.assign(document.createElement("span"), { textContent: `🎬 ${scene} → 💾 ${preset}${missing ? " (?)" : ""}` }),
        button("✕", "bad", () => send(`presets-scene ${scene} =`)));
      if (obsInfo && obsInfo.scene === scene) row.firstChild.style.fontWeight = "600";
      box.append(row);
    }
    if (!Object.keys(map).length) box.append(Object.assign(document.createElement("div"), { className: "muted", textContent: t("none") }));
    const fill = (sel, items) => {
      if (document.activeElement === sel) return;
      const cur = sel.value;
      sel.replaceChildren(...items.map((x) => Object.assign(document.createElement("option"), { value: x, textContent: x })));
      if (items.includes(cur)) sel.value = cur;
    };
    fill($("spScene"), (obsInfo && obsInfo.scenes) || []);
    fill($("spPreset"), presets);
    $("spAdd").disabled = !$("spScene").value || !$("spPreset").value;
  }
  $("spAdd").onclick = () => send(`presets-scene ${$("spScene").value} = ${$("spPreset").value}`);
  $("spScene").onchange = $("spPreset").onchange = () => { $("spAdd").disabled = !$("spScene").value || !$("spPreset").value; };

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

  // Lines under the window's views: the main window's features (switches, as its views) and OBS source
  // (status, Show / Hide); an extra window, a note.
  function windowInfo(win) {
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text !== undefined ? { textContent: text } : {});
    if (win) return el("div", "row muted", t("extraWinNote"));
    const box = el("div", "le");
    if (state) {
      const feats = el("div", "le-row");
      feats.append(el("span", "", t("features")));
      for (const [key, isOn, cmd, avail] of FEATURES) {
        const on = isOn(state);
        const ok = !avail || avail(state);
        const chip = el("span", "le-tog" + (on ? "" : " off"), t(key));
        chip.title = `${t(key)}: ${t(on ? "on" : "off")}`;
        if (ok) chip.onclick = () => send(cmd(on ? "off" : "on"));
        else chip.style.opacity = ".4";
        feats.append(chip);
      }
      box.append(feats);
      // Each view's vertical title (on by default).
      const titles = el("div", "le-row");
      titles.append(el("span", "", t("viewTitles")));
      for (const v of ["tasks", "challenges", "requests", "thanks", "chat", "notes", "pomo"]) {
        const on = (state.viewLabels || {})[v] !== false;
        const chip = el("span", "le-tog" + (on ? "" : " off"), t(v === "pomo" ? "pomodoro" : v));
        chip.title = `${t("viewTitles")}: ${t(v === "pomo" ? "pomodoro" : v)} · ${t(on ? "on" : "off")}`;
        chip.onclick = () => send(`${v}-config title ${on ? "off" : "on"}`);
        titles.append(chip);
      }
      box.append(titles);
    }
    if (PLAYGROUND) return box;
    const row = el("div", "row");
    const st = obsStatus("");
    row.append(el("span", "obs " + st.cls, st.text));
    const src = obsInfo && obsInfo.sources[""];
    if (src && src.inScene) row.append(button(src.enabled ? t("hideSrc") : t("showSrc"), "", () => setVisible("", !src.enabled)));
    box.append(row);
    return box;
  }

  $("mThanksReset").onclick = () => confirmClick($("mThanksReset"), () => send("thanks-clear"));
  $("mClean").onclick = () => send("tasks-clean all");
  $("mReset").onclick = () => confirmClick($("mReset"), () => send("tasks-reset"));
  $("mCheck").onclick = () => send(`tasks-config check ${state && state.check ? "off" : "on"}`);
  $("mStrike").onclick = () => send(`tasks-config strike ${state && state.strike ? "off" : "on"}`);
  $("mSmileys").onchange = (e) => send(`reactions-config smileys ${e.target.value}`);

  function savedTab() {
    let name = "";
    try { name = localStorage.getItem("faelyn-panel-tab") || ""; } catch (e) { /* not kept */ }
    return document.querySelector(`#tabs button[data-tab="${name}"]:not([hidden])`) ? name : "windows";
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
      windows: { right: { views: ["chat", "notes"], layout: { count: 1, direction: "rows", sizes: [100], assign: {} }, title: false, rect: { x: 75, y: 3, w: 23, h: 45 } },
        top: { views: ["pomo"], layout: { count: 1, direction: "rows", sizes: [100], assign: {} }, title: true, rect: { x: 40, y: 3, w: 20, h: 25 } } },
      pomoWin: "", winMode: params.has("canvas") ? "canvas" : "sources", mainRect: { x: 1.5, y: 3, w: 20, h: 55 }, canvas: { w: 1920, h: 1080 },
      rights: { by: "streamer", admins: ["julichan"], mods: [], cfgAdmins: ["mevdione"], cfgMods: [] },
      groupBy: "challenge", title: "Study with me", check: true, strike: true, fun: true, funOn: true, funSound: true, smileys: "only", mentions: true,
      smileyBinds: { laugh: ["LUL", "😂"], applause: ["SeemsGood"], boo: ["DansGame"] }, soundMinUsers: 3, soundCooldown: 10, reactSeconds: 5,
      scenePresets: { "Study": "Study session", "Just chatting": "Just chatting" },
      access: { widget: "everyone", reactions: "subs" }, reqMax: 1, scrollSpeed: 25, timing: { hold: 8, switch: 1, pause: 3, lang: 3 },
      pomo: { enabled: true, phase: "focus", cycle: 2, cycles: 4, focus: 25, brk: 5, auto: true, paused: false, endsAt: now + 1122000, remaining: 0 },
      tasks: { people: 4, open: 6, done: 5 }, thanks: { present: 3, followers: 2, known: 27, live: true, followersMode: "on" },
      requests: [{ n: 1, text: "Sing the ending theme!", name: "julichan" }, { n: 2, text: "Show us your cat 🐱", name: "Mevdione" }],
      challenges: [
        { n: 1, name: "Pushups", join: true, self: false, people: [{ login: "azalia958", name: "Azalia958", points: 42 }, { login: "julichan", name: "julichan", points: 35 }, { login: "kalli_gator", name: "Kalli_gAtor", points: 20 }] },
        { n: 2, name: "Pages read", join: true, self: true, people: [{ login: "mevdione", name: "Mevdione", points: 30 }] },
      ],
    };
    obsInfo = { scene: "Study", scenes: ["Starting soon", "Study", "Just chatting", "Break"], sources: { "": { name: "Faelyn widget", width: 380, height: 600, inScene: true, enabled: true, itemId: 1 },
      right: { name: "Faelyn window right", width: 380, height: 600, inScene: true, enabled: false, itemId: 2 } } };
    $("sceneName").textContent = "🎬 Study";
    render();
    showTab(savedTab());
    return;
  }

  // In the playground, the page relays: { fwPanel: message } up to it, { fwToPanel: message } back.
  const onOverlayMessage = (m) => {
    if (m.kind === "historyResult") { if (inboxUI) inboxUI.historyResult(m); return; }
    if (m.kind === "presetImported") { if (presetUI) presetUI.imported(m); return; }
    if (m.kind !== "state") return;
    state = m.state;
    conn("ok", PLAYGROUND ? "playground" : "connected");
    render();
  };
  if (PLAYGROUND) {
    bridge = { send: (m) => { window.parent.postMessage({ fwPanel: m }, "*"); return true; }, isReady: () => true };
    window.addEventListener("message", (ev) => { if (ev.source === window.parent && ev.data && ev.data.fwToPanel) onOverlayMessage(ev.data.fwToPanel); });
    conn("wait", "playground");
    render();
    bridge.send({ kind: "hello" });
    showTab(savedTab());
    return;
  }

  const o = cfg.obsWebSocket || {};
  render();
  if (!o.enabled || !window.FaelynObsBridge) { conn("", "disabled"); showTab(savedTab()); return; }
  bridge = window.FaelynObsBridge({
    url: o.url, password: o.password,
    onStatus: (st) => {
      if (st === "connected") { conn("wait", "waiting"); bridge && bridge.send({ kind: "hello" }); setTimeout(refreshObs, 500); }
      else if (st === "badPassword") conn("", "badPassword");
      else { state = null; conn("", "connecting"); render(); }
    },
    onReady: () => bridge && bridge.send({ kind: "hello" }),
    onMessage: onOverlayMessage,
  });
  setInterval(() => { if (bridge && bridge.isReady() && !state) bridge.send({ kind: "hello" }); }, 3000);
  setInterval(refreshObs, 8000);
  showTab(savedTab());
})();
