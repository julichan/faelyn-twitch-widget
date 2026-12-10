(() => {
  "use strict";

  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  const params = new URLSearchParams(location.search);
  const DEMO = params.has("demo");
  const first = params.get("lang") || (Array.isArray(cfg.languages) ? cfg.languages[0] : "en");
  const lang = first === "fr" ? "fr" : "en";

  const TEXT = {
    en: {
      title: "Title", set: "Set", remove: "Remove", titleDefault: "Default (channel + clock)", fromConfig: "From config", views: "Views", tasks: "Tasks",
      challenges: "Challenges", requests: "Requests", notes: "Notes", pomoView: "Pomodoro graphic", groupBy: "Group challenges by", byChallenge: "challenge",
      byUser: "user", pomoStyle: "Graphic style", styleRing: "Ring", styleTomato: "Tomato", styleHourglass: "Hourglass", styleBar: "Bar",
      styleAstral: "Astral (moon)", styleTech: "Tech (HUD)", styleNature: "Nature (plant)", styleWriting: "Writing (quill)", styleReading: "Reading (book)",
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
      live: "live", offline: "offline (not counting)",
    },
    fr: {
      title: "Titre", set: "Valider", remove: "Retirer", titleDefault: "Par défaut (chaîne + horloge)", fromConfig: "Celui de config", views: "Vues", tasks: "Tâches",
      challenges: "Défis", requests: "Demandes", notes: "Notes", pomoView: "Pomodoro graphique", groupBy: "Grouper les défis par", byChallenge: "défi",
      byUser: "utilisateur", pomoStyle: "Style graphique", styleRing: "Anneau", styleTomato: "Tomate", styleHourglass: "Sablier", styleBar: "Jauge",
      styleAstral: "Astral (lune)", styleTech: "Tech (HUD)", styleNature: "Nature (plante)", styleWriting: "Écriture (plume)", styleReading: "Lecture (livre)",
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
      live: "en live", offline: "hors live (pas de comptage)",
    },
  }[lang];

  const $ = (id) => document.getElementById(id);
  const t = (k, vars) => (TEXT[k] || k).replace(/\{(\w+)\}/g, (_, x) => (vars && x in vars ? vars[x] : ""));
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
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

  function fmt(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const sec = String(s % 60).padStart(2, "0");
    return h ? `${h}:${m}:${sec}` : `${m}:${sec}`;
  }

  let clockSkew = 0;

  function pomoLine() {
    const p = state.pomo;
    if (p.phase === "done") return `✅ ${t("done")} · ${p.cycles}/${p.cycles}`;
    if (p.phase === "idle") return `🍅 ${t("idle")} ${fmt(p.focus * 60000)} · 0/${p.cycles}`;
    const left = p.paused ? p.remaining : p.endsAt - (Date.now() + clockSkew);
    const icon = p.phase === "break" ? `☕ ${t("break")}` : `🍅 ${t("focus")}`;
    return `${icon} ${fmt(left)}${p.paused ? " ⏸ " + t("paused") : ""} · ${p.cycle}/${p.cycles}`;
  }

  function render() {
    if (!state) return;
    const s = state;
    $("titleNow").textContent = s.title || t("noTitle");
    setInput("titleInput", s.title || "");

    $("vTasks").classList.toggle("on", !!s.views.tasks);
    $("vChallenges").classList.toggle("on", !!s.views.challenges);
    $("vRequests").classList.toggle("on", !!s.views.requests);
    $("vThanks").classList.toggle("on", !!s.views.thanks);
    $("vChat").classList.toggle("on", !!s.views.chat);
    $("vNotes").classList.toggle("on", !!s.views.notes);
    $("vPomoView").classList.toggle("on", !!s.views.pomo);
    if (s.pomoStyle && document.activeElement !== $("pStyle")) $("pStyle").value = s.pomoStyle;
    setInput("chatCount", s.chatCount || 8);
    const th = s.thanks || { present: 0, known: 0, live: false };
    $("thanksInfo").textContent = t("thanksInfo", { present: th.present, followers: th.followers || 0, known: th.known, live: t(th.live ? "live" : "offline"),
      note: th.followersMode === "noScope" ? t("followersNoScope") : "" });
    $("groupBy").value = s.groupBy === "user" ? "users" : "challenges";

    const p = s.pomo;
    setInput("pFocus", p.focus);
    setInput("pBreak", p.brk);
    setInput("pCycles", p.cycles);
    const running = p.phase === "focus" || p.phase === "break";
    $("pPause").textContent = running && p.paused ? t("resume") : t("pause");
    $("pPause").disabled = !running;
    $("pSkip").disabled = !running;
    $("pAuto").classList.toggle("on", !!p.auto);
    $("pShow").classList.toggle("on", !!p.enabled);
    renderPomoClock();

    $("reqCount").textContent = String(s.requests.length);
    const rl = $("reqList");
    rl.replaceChildren();
    if (!s.requests.length) rl.append(Object.assign(document.createElement("div"), { className: "muted", textContent: t("none") }));
    for (const r of s.requests) {
      const it = document.createElement("div");
      it.className = "item";
      const txt = document.createElement("div");
      txt.className = "txt";
      txt.textContent = `${r.n}. ${r.text}`;
      const by = document.createElement("div");
      by.className = "by";
      by.textContent = r.name;
      txt.append(by);
      it.append(txt, button("✅", "ok", () => send(`requests-done ${r.n}`)), button("❌", "bad", () => send(`requests-refuse ${r.n}`)));
      rl.append(it);
    }

    $("chCount").textContent = String(s.challenges.length);
    const cl = $("chList");
    cl.replaceChildren();
    const sel = $("gpCh");
    const keep = sel.value;
    sel.replaceChildren();
    for (const c of s.challenges) {
      sel.append(Object.assign(document.createElement("option"), { value: String(c.n), textContent: `${c.n}. ${c.name}` }));
      const box = document.createElement("div");
      box.className = "ch";
      const h = document.createElement("h4");
      const name = document.createElement("span");
      name.textContent = `${c.n}. ${c.name}`;
      const tools = document.createElement("span");
      tools.className = "row";
      tools.append(
        button(t("join"), c.join ? "on" : "", () => send(`challenges-open ${c.n} ${c.join ? "off" : "on"}`)),
        button(t("self"), c.self ? "on" : "", () => send(`challenges-selfpoints ${c.n} ${c.self ? "off" : "on"}`)),
        button("🗑", "bad", (b) => confirmClick(b, () => send(`challenges-remove ${c.n}`))),
      );
      h.append(name, tools);
      box.append(h);
      if (!c.people.length) box.append(Object.assign(document.createElement("div"), { className: "muted", textContent: t("nobody") }));
      for (const person of c.people) {
        const row = document.createElement("div");
        row.className = "person";
        row.append(
          Object.assign(document.createElement("span"), { className: "n", textContent: person.name }),
          Object.assign(document.createElement("span"), { className: "p", textContent: String(person.points) }),
          button("−1", "", () => send(`challenges-points @${person.login} ${c.n} -1`)),
          button("+1", "", () => send(`challenges-points @${person.login} ${c.n} +1`)),
          button("+5", "", () => send(`challenges-points @${person.login} ${c.n} +5`)),
          button("✕", "bad", (b) => confirmClick(b, () => send(`challenges-leave ${c.n} @${person.login}`))),
        );
        box.append(row);
      }
      cl.append(box);
    }
    if ([...sel.options].some((o) => o.value === keep)) sel.value = keep;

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
    }
    if (layoutEditor && s.layout) {
      layoutEditor.update(s);
      $("layoutSmall").textContent = `${s.layout.count} · ${s.layout.sizes.map(Math.round).join("/")}`;
    }
    $("taskCount").textContent = t("openTasks", { open: s.tasks.open, done: s.tasks.done });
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

  function renderPomoClock() {
    if (!state) return;
    const line = pomoLine();
    $("pomoStatus").textContent = line;
    $("pomoSmall").textContent = state.pomo.enabled ? line : "";
  }

  $("titleSet").onclick = () => { const v = $("titleInput").value.trim(); if (v) send(`settings-title ${v}`); };
  $("titleInput").onkeydown = (e) => { if (e.key === "Enter") $("titleSet").click(); };
  $("titleOff").onclick = () => send("settings-title off");
  $("titleReset").onclick = () => send("settings-title reset");
  $("vTasks").onclick = () => send(`tasks-config ${state && state.views.tasks ? "off" : "on"}`);
  $("vChallenges").onclick = () => send(`challenges-config ${state && state.views.challenges ? "off" : "on"}`);
  $("vRequests").onclick = () => send(`requests-config ${state && state.views.requests ? "off" : "on"}`);
  $("vNotes").onclick = () => send(`notes-config ${state && state.views.notes ? "off" : "on"}`);
  $("vPomoView").onclick = () => send(`pomo-config graphic ${state && state.views.pomo ? "off" : "on"}`);
  $("vChat").onclick = () => send(`chat-config ${state && state.views.chat ? "off" : "on"}`);
  $("chatCount").onchange = (e) => { const n = parseInt(e.target.value, 10); if (n > 0) send(`chat-config ${n}`); };
  $("vThanks").onclick = () => send(`thanks-config ${state && state.views.thanks ? "off" : "on"}`);
  $("mThanksReset").onclick = () => confirmClick($("mThanksReset"), () => send("thanks-clear"));
  $("groupBy").onchange = (e) => send(`challenges-config group ${e.target.value}`);
  $("pStart").onclick = () => send(`pomo-start ${$("pFocus").value || 25} ${$("pBreak").value || 5} ${$("pCycles").value || 4}`);
  $("pPause").onclick = () => send(state && state.pomo.paused ? "pomo-resume" : "pomo-pause");
  $("pSkip").onclick = () => send("pomo-skip");
  $("pStyle").onchange = (e) => send(`pomo-config style ${e.target.value}`);
  $("pStop").onclick = (b) => confirmClick($("pStop"), () => send("pomo-stop"));
  $("pAuto").onclick = () => send(`pomo-config auto ${state && state.pomo.auto ? "off" : "on"}`);
  $("pShow").onclick = () => send(`pomo-config ${state && state.pomo.enabled ? "off" : "on"}`);
  $("reqClear").onclick = () => confirmClick($("reqClear"), () => send("requests-clear"));
  $("chAdd").onclick = () => { const v = $("chName").value.trim(); if (v) { send(`challenges-add ${v}`); $("chName").value = ""; } };
  $("chName").onkeydown = (e) => { if (e.key === "Enter") $("chAdd").click(); };
  $("gpGo").onclick = () => {
    const login = $("gpLogin").value.trim().replace(/^@/, "").toLowerCase();
    const pts = $("gpPts").value.trim();
    if (!login || !/^[+-]?\d{1,6}$/.test(pts) || !$("gpCh").value) return toast("?");
    send(`challenges-points @${login} ${$("gpCh").value} ${pts}`);
  };
  $("mClean").onclick = () => send("tasks-clean all");
  $("mReset").onclick = () => confirmClick($("mReset"), () => send("tasks-reset"));
  $("mCheck").onclick = () => send(`tasks-config check ${state && state.check ? "off" : "on"}`);
  $("mStrike").onclick = () => send(`tasks-config strike ${state && state.strike ? "off" : "on"}`);
  $("mReactions").onclick = () => send(`reactions-config ${state && state.funOn ? "off" : "on"}`);
  $("mMentions").onclick = () => send(`reactions-config mentions ${state && state.mentions ? "off" : "on"}`);
  $("mSmileys").onchange = (e) => send(`reactions-config smileys ${e.target.value}`);
  $("mSounds").onclick = () => send(`reactions-config sounds ${state && state.funSound ? "off" : "on"}`);

  setInterval(renderPomoClock, 500);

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
      groupBy: "challenge", title: "Study with me", check: true, strike: true, fun: true, funOn: true, funSound: true, smileys: "only", mentions: true,
      pomo: { enabled: true, phase: "focus", cycle: 2, cycles: 4, focus: 25, brk: 5, auto: true, paused: false, endsAt: now + 1122000, remaining: 0 },
      tasks: { people: 4, open: 6, done: 5 }, thanks: { present: 3, followers: 2, known: 27, live: true, followersMode: "on" },
      requests: [{ n: 1, text: "Sing the ending theme!", name: "julichan" }, { n: 2, text: "Show us your cat 🐱", name: "Mevdione" }],
      challenges: [
        { n: 1, name: "Pushups", join: true, self: false, people: [{ login: "azalia958", name: "Azalia958", points: 42 }, { login: "julichan", name: "julichan", points: 35 }, { login: "kalli_gator", name: "Kalli_gAtor", points: 20 }] },
        { n: 2, name: "Pages read", join: true, self: true, people: [{ login: "mevdione", name: "Mevdione", points: 30 }] },
      ],
    };
    render();
    overlaySource = { name: "Faelyn widget", width: 380, height: 600 };
    showSource();
    return;
  }

  const o = cfg.obsWebSocket || {};
  if (!o.enabled || !window.FaelynObsBridge) { conn("", "disabled"); return; }
  bridge = window.FaelynObsBridge({
    url: o.url, password: o.password,
    onStatus: (st) => {
      if (st === "connected") { conn("wait", "waiting"); bridge && bridge.send({ kind: "hello" }); setTimeout(findSource, 300); }
      else if (st === "badPassword") conn("", "badPassword");
      else { state = null; conn("", "connecting"); }
    },
    onReady: () => bridge && bridge.send({ kind: "hello" }),
    onMessage: (m) => {
      if (m.kind === "historyResult") { if (inboxUI) inboxUI.historyResult(m); return; }
      if (m.kind === "presetImported") { if (presetUI) presetUI.imported(m); return; }
      if (m.kind !== "state") return;
      state = m.state;
      clockSkew = (state.pomo.now || Date.now()) - Date.now();
      conn("ok", "connected");
      render();
    },
  });
  setInterval(() => { if (bridge && bridge.isReady() && !state) bridge.send({ kind: "hello" }); }, 3000);
})();
