(() => {
  "use strict";

  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  const channel = String(cfg.channel || "").toLowerCase().replace(/^#/, "").trim();
  const PREFIX = "!f-";
  const STORE_KEY = "faelyn-widget:" + channel;
  const AUTH_KEY = "faelyn-widget-auth:" + channel;
  const params = new URLSearchParams(location.search);
  const PLAYGROUND = params.has("playground");
  const DEMO = params.has("demo") || PLAYGROUND;
  const PLAY_KEY = "faelyn-widget:playground";
  // overlay.html?window=<name>: an extra window. It only displays: the main overlay (no ?window) talks to
  // Twitch, runs the commands and saves; this copy follows its saved state and shares its chat lines.
  const WINDOW = (() => {
    const w = String(params.get("window") || "").toLowerCase().trim();
    return w === "main" ? "" : w;
  })();
  const FOLLOWER = !!WINDOW && (PLAYGROUND || !DEMO);
  // overlay.html?window=<name>&embed: a window drawn inside the main source (canvas mode). The main overlay
  // hands it its saves directly, so it needs no shared storage.
  const EMBED = FOLLOWER && params.has("embed") && window.parent !== window;
  const STATE_KEY = PLAYGROUND ? PLAY_KEY : STORE_KEY;
  const LIVE_KEY = PLAYGROUND ? PLAY_KEY + ":live" : "faelyn-widget-live:" + channel;
  const memStore = { data: {}, getItem(k) { return k in this.data ? this.data[k] : null; }, setItem(k, v) { this.data[k] = String(v); }, removeItem(k) { delete this.data[k]; } };
  const store = () => (EMBED ? memStore : PLAYGROUND ? sessionStorage : localStorage);
  // Canvas mode: window name → its frame inside this (main) overlay.
  const canvasFrames = {};
  // Twitch EventSub registrations that follow features (see syncSubs): type → subscription id.
  const MOD_TYPES = ["channel.chat.message_delete", "channel.chat.clear_user_messages", "channel.chat.clear"];
  const subs = new Map();
  const subFailed = new Set();
  let subSession = "";
  let subBusy = Promise.resolve();
  // An extra window that finds nothing saved can't see the main overlay's storage (other address).
  let noData = false;
  try { noData = FOLLOWER && !EMBED && !store().getItem(STATE_KEY); } catch (e) { noData = FOLLOWER && !EMBED; }
  const MIN_MINUTES = PLAYGROUND ? 0.1 : 1;
  const EVENTSUB_URL = "wss://eventsub.wss.twitch.tv/ws?keepalive_timeout_seconds=30";

  const LANGS = window.FAELYN_WIDGET_LANG || {};
  const P = (lang) => LANGS[lang] || LANGS.en;

  function validLangs(list) {
    const arr = Array.isArray(list) ? list : String(list || "").split(/[\s,]+/);
    const out = [...new Set(arr.map((l) => String(l).toLowerCase().trim()))].filter((l) => LANGS[l]);
    return out.length ? out : ["en"];
  }

  const cfgLangs = validLangs(cfg.languages ?? cfg.language);
  const cv = cfg.views || {};
  const cfgViews = { tasks: !!cv.tasks, challenges: !!cv.challenges, requests: !!cv.requests, thanks: !!cv.thanks, chat: !!cv.chat, notes: !!cv.notes,
    ...(cv.pomodoro ? { pomo: true } : {}) };
  const cfgGroup = cv.groupChallengesBy === "user" ? "user" : "challenge";
  const cfgSig = JSON.stringify([cfgLangs, cfg.checkmark !== false, !!cfg.strikethrough, cfgViews, cfgGroup]);
  let state = load();
  if (state.cfgSig !== cfgSig || !Array.isArray(state.langs)) {
    state.langs = cfgLangs;
    state.check = cfg.checkmark !== false;
    state.strike = !!cfg.strikethrough;
    state.views = { ...cfgViews };
    state.groupBy = cfgGroup;
    state.cfgSig = cfgSig;
  }
  state.langs = validLangs(state.langs);
  state.views ||= { ...cfgViews };
  state.requests ||= [];
  state.inbox ||= [];
  state.seenUsers ||= [];
  state.presets ||= {};
  // OBS scene name → preset name, loaded when that scene goes live (!f-presets-scene, or the panel).
  if (!state.scenePresets || typeof state.scenePresets !== "object") state.scenePresets = {};
  const liveSig = JSON.stringify([cfg.whoCanUse, (cfg.fun || {}).whoCanUse, (cfg.fun || {}).displaySeconds, (cfg.fun || {}).soundMinUsers,
    (cfg.fun || {}).smileyList, (cfg.inbox || {}).questions, (cfg.colors || {}).background, (cfg.colors || {}).backgroundOpacity, (cfg.scroll || {}).speed, (cfg.requests || {}).maxPerUser, cfg.viewLabels || null, (cfg.fun || {}).smileyBinds || null, (cfg.fun || {}).cooldownSeconds ?? null,
    cfg.viewHoldSeconds ?? null, cfg.viewSwitchDelaySeconds ?? null, (cfg.scroll || {}).pauseSeconds ?? null, cfg.languageSwitchSeconds ?? null]);
  if (state.liveSig !== liveSig) {
    for (const k of ["whoCanUse", "funWho", "reactSeconds", "soundMinUsers", "smileyList", "inboxQuestions", "bgColor", "bgOpacity", "scrollSpeed", "reqMaxPerUser", "viewLabels", "smileyBinds", "soundCooldown", "timing"]) delete state[k];
    state.liveSig = liveSig;
  }
  const WHO = ["everyone", "subs", "vips", "mods"];
  const whoArg = (v) => (v === "all" ? "everyone" : WHO.includes(v) ? v : null);
  state.groupBy ||= cfgGroup;
  state.challenges ||= [];
  const notes = window.FaelynWidgetNotes({ getState: () => state, changed: () => changed() });
  const notesSig = JSON.stringify(cfg.notes || {});
  if (state.notesCfg !== notesSig) {
    notes.loadConfig(cfg.notes);
    state.notesCfg = notesSig;
  }
  if (state.titleCfg !== (cfg.title || "")) {
    state.title = null;
    state.titleCfg = cfg.title || "";
  }

  const TASK_CMDS = new Set(["task", "done", "undo", "edit", "remove", "mytasks", "cleanup"]);
  const VIEWER_CHALLENGE_CMDS = new Set(["challenges", "join", "leave", "points"]);
  const userSort = (a, b) => (cfg.userOrder === "alpha" ? a.name.localeCompare(b.name) : a.order - b.order);
  const challenges = window.FaelynWidgetChallenges({
    getState: () => state,
    changed: () => changed(),
    P: (l) => P(l),
    normArg: (w) => normArg(w),
    ui: (k, v) => ui(k, v),
    userByLogin: (l) => userByLogin(l),
    chatCount: () => chatCount(),
    userSort,
    fixedNameColor: () => !!(cfg.colors && cfg.colors.userName),
  });
  const thanksCfg = cfg.thanks || {};
  const followersOn = () => thanksCfg.followers !== false;
  const thanks = window.FaelynWidgetThanks({
    getState: () => state,
    changed: () => changed(),
    normArg: (w) => normArg(w),
    ui: (k, v) => ui(k, v),
    followersOn,
    fixedNameColor: () => !!(cfg.colors && cfg.colors.userName),
    // The streamer (and the bot account) are never thanked, even if counted before.
    isHost: (id, login) => !!id && (id === auth.broadcasterId || (!!auth.userId && id === auth.userId)) || (!!login && login === channel),
  });

  // Thanks: subscribers are known from their chat badge; anyone else who chats during the live is
  // asked to Twitch once per stream (needs the moderator:read:followers scope, bot = streamer or mod).
  const followChecked = new Map();
  const followerScope = () => PLAYGROUND || auth.scopes.includes("moderator:read:followers");

  async function isFollower(msg) {
    if (PLAYGROUND) return !!msg.follower;
    try {
      const res = await helix("GET", `channels/followers?broadcaster_id=${auth.broadcasterId}&user_id=${encodeURIComponent(msg.userId)}`);
      return !!(res && res.data && res.data.length);
    } catch (e) {
      console.warn("faelyn-widget: follower check failed (is the bot the streamer or a moderator?)", e);
      return false;
    }
  }

  function thanksInput(msg) {
    // Thanks off everywhere (main card and shown windows): no counting, no follower checks.
    if (!viewOn("thanks") || msg.panel || !msg.badges || !liveStreamId) return;
    if (msg.badges.has("broadcaster") || msg.userId === auth.broadcasterId || (auth.userId && msg.userId === auth.userId)) return;
    if (thanks.markPresent(msg, liveStreamId)) return changed();
    if (!followersOn() || !followerScope() || thanks.isPresent(msg.userId)) return;
    const key = liveStreamId + ":" + msg.userId;
    if (followChecked.has(key)) return;
    if (followChecked.size > 5000) followChecked.clear();
    followChecked.set(key, true);
    const stream = liveStreamId;
    isFollower(msg).then((yes) => { if (yes && thanks.markPresent(msg, stream, "follower")) changed(); });
  }
  const chatCfg = cfg.chatView || {};
  const CHAT_IGNORE = new Set((chatCfg.ignoreUsers ?? ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot"])
    .map((x) => String(x).toLowerCase().replace(/^@/, "")));
  const chatCount = () => Math.round(state.chatCount || clampNum(chatCfg.count, 1, 30, 8));
  const chatView = window.FaelynWidgetChat({ count: chatCount, fixedNameColor: () => !!(cfg.colors && cfg.colors.userName) });
  const pomoView = window.FaelynWidgetPomoView({
    pomo: () => state.pomo, remaining: (now) => pomoRemaining(now), fmtTime: (ms) => fmtTime(ms), ui: (k) => ui(k),
    style: () => pomoStyle(),
  });
  // Pomodoro graphic style: !f-pomo-config style …, else config.appearance.js pomodoroStyle.
  const pomoStyle = () => {
    const s = state.pomoStyle || cfg.pomodoroStyle;
    return pomoView.STYLES.includes(s) ? s : "ring";
  };
  // A style word in any enabled language (lang.js pomoStyles) → its key.
  const styleArg = (w) => {
    const lw = String(w || "").toLowerCase();
    for (const l of langPool()) for (const [k, words] of Object.entries(P(l).pomoStyles || {})) if (words.includes(lw)) return k;
    return pomoView.STYLES.includes(lw) ? lw : null;
  };
  const sentIds = new Set();

  function chatInput(msg, text) {
    if (!chatLinesOn()) return;
    if (msg.panel || !text || text.startsWith("!") || sentIds.has(msg.id) || CHAT_IGNORE.has(msg.login)) return;
    if (auth.userId && msg.userId === auth.userId && auth.userId !== auth.broadcasterId) return;
    chatView.add({ ...msg, text });
    publishLive();
    if (viewShown("chat")) render();
  }

  let liveStreamId = null;
  let liveStartedAt = null;

  async function pollStream() {
    if (!auth.broadcasterId) return;
    try {
      const res = await helix("GET", "streams?user_id=" + auth.broadcasterId);
      const live = res.data && res.data[0];
      liveStreamId = (live && live.id) || null;
      liveStartedAt = live && live.started_at ? Date.parse(live.started_at) : null;
      if (thanks.setStream(liveStreamId)) changed();
      publishLive();
    } catch (e) {
      console.warn("faelyn-widget: cannot read stream status", e);
    }
  }

  const reqCfg = cfg.requests || {};
  const requests = window.FaelynWidgetRequests({
    getState: () => state,
    maxPerUser: () => Math.round(state.reqMaxPerUser || clampNum(reqCfg.maxPerUser, 1, 20, 1)),
    setMaxPerUser: (n) => { state.reqMaxPerUser = n; },
    changed: () => changed(),
    normArg: (w) => normArg(w),
    ui: (k, v) => ui(k, v),
    fixedNameColor: () => !!(cfg.colors && cfg.colors.userName),
  });

  const pc = cfg.pomodoro || {};
  const clampNum = (v, lo, hi, dflt) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.min(hi, Math.max(lo, n)) : dflt;
  };
  function defaultPomo() {
    return {
      enabled: !!pc.enabled,
      phase: "idle",
      cycle: 0,
      cycles: Math.round(clampNum(pc.cycles, 1, 20, 4)),
      focus: clampNum(pc.focusMinutes, 1, 180, 25),
      brk: clampNum(pc.breakMinutes, 1, 60, 5),
      auto: !!pc.autoContinue,
      paused: false,
      endsAt: 0,
      remaining: 0,
      lang: state.langs[0],
    };
  }
  const VIEW_ORDER = ["tasks", "challenges", "requests", "thanks", "chat", "notes", "pomo"];
  const VIEW_LABELS = { tasks: "viewTasks", challenges: "viewChallenges", requests: "viewRequests", thanks: "viewThanks", chat: "viewChat", notes: "viewNotes", pomo: "viewPomo" };
  const VIEW_EMPTY = { tasks: "emptyList", challenges: "noChallenges", requests: "noRequests", thanks: "noThanks", chat: "noChat", notes: "noNotes", pomo: "viewPomo" };
  const VIEW_ARGS = { tasksView: "tasks", challengesView: "challenges", requestsView: "requests", thanksView: "thanks", chatView: "chat", notesView: "notes", pomoView: "pomo" };
  const MAX_AREAS = 6;
  const lc = cfg.layout || {};

  function normSizes(sizes, n) {
    const arr = Array.from({ length: n }, (_, i) => (Number(sizes && sizes[i]) > 0 ? Number(sizes[i]) : 1));
    const total = arr.reduce((a, b) => a + b, 0);
    return arr.map((x) => Math.round((x / total) * 1000) / 10);
  }

  function cfgLayout() {
    const count = Math.round(clampNum(lc.areas, 1, MAX_AREAS, 1));
    const assign = {};
    for (const [v, k] of Object.entries(lc.assign || {})) {
      if (VIEW_ORDER.includes(v) && Number.isInteger(Number(k)) && k >= 1 && k <= count) assign[v] = Number(k);
    }
    return { count, direction: lc.direction === "columns" ? "columns" : "rows", sizes: normSizes(lc.sizes, count), assign };
  }

  const layoutSig = JSON.stringify(lc);
  if (state.layoutSig !== layoutSig || !state.layout) {
    state.layout = cfgLayout();
    state.layoutSig = layoutSig;
  }

  // A saved layout { count, direction, sizes, assign }, checked.
  function normLayout(l) {
    const count = Math.round(clampNum(l && l.count, 1, MAX_AREAS, 1));
    const assign = {};
    for (const [v, k] of Object.entries((l && l.assign) || {})) {
      if (VIEW_ORDER.includes(v) && Number.isInteger(Number(k)) && k >= 1 && k <= count) assign[v] = Number(k);
    }
    return { count, direction: l && l.direction === "columns" ? "columns" : "rows", sizes: normSizes(l && l.sizes, count), assign };
  }

  // Extra windows (config.appearance.js windows, or !f-windows-…): { name: { views: [..], layout, title, pomo } }.
  const MAX_WINDOWS = 6;
  const WIN_NAME = /^[a-z0-9][a-z0-9_-]{0,19}$/;
  function cfgWindows() {
    const out = {};
    for (const [n, c] of Object.entries(cfg.windows || {})) {
      const name = String(n).toLowerCase().trim();
      if (!WIN_NAME.test(name) || /^\d+$/.test(name) || name === "main" || !c || Object.keys(out).length >= MAX_WINDOWS) continue;
      out[name] = {
        views: VIEW_ORDER.filter((v) => Array.isArray(c.views) && (c.views.includes(v) || (v === "pomo" && c.views.includes("pomodoro")))),
        layout: normLayout({ count: c.areas, direction: c.direction, sizes: c.sizes, assign: c.assign }),
        title: !!c.title,
        // enabled: false = kept (and its OBS source too) but shows nothing.
        enabled: c.enabled !== false,
        // background: false = fully transparent card (text only).
        background: c.background !== false,
        // title: "Some text" = shown, with its own text (else the main title).
        titleText: typeof c.title === "string" ? c.title.trim().slice(0, 60) : "",
        // place: [x, y, width, height] in % of the canvas (canvas mode only).
        ...(c.place ? { rect: normRect(c.place) } : {}),
      };
    }
    return out;
  }

  // Canvas mode: a box { x, y, w, h } in % of the main source, kept inside it.
  function normRect(r, dflt) {
    const a = Array.isArray(r) ? r : r && typeof r === "object" ? [r.x, r.y, r.w, r.h] : [];
    const d = dflt || { x: 0, y: 0, w: 20, h: 50 };
    const num = (v, f) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : f);
    const r1 = (v) => Math.round(v * 10) / 10;
    const w = r1(Math.min(100, Math.max(3, num(a[2], d.w))));
    const h = r1(Math.min(100, Math.max(3, num(a[3], d.h))));
    return { x: r1(Math.min(100 - w, Math.max(0, num(a[0], d.x)))), y: r1(Math.min(100 - h, Math.max(0, num(a[1], d.y)))), w, h };
  }
  const MAIN_RECT = { x: 1.5, y: 3, w: 20, h: 55 };
  // Where a window without a place of its own goes: in a row right of the main card, then a second row.
  function defaultRect(i) {
    const col = (i + 1) % 4;
    return { x: 1.5 + col * 24.5, y: (i + 1) >= 4 ? 45 : 3, w: 20, h: (i + 1) >= 4 ? 50 : 40 };
  }
  const winRect = (n) => {
    const names = Object.keys(state.windows || {});
    const w = (state.windows || {})[n];
    return w && w.rect ? normRect(w.rect) : defaultRect(Math.max(0, names.indexOf(n)));
  };
  const mainRect = () => normRect(state.mainRect, MAIN_RECT);
  const windowsSig = JSON.stringify(cfg.windows || {});
  // The pomodoro bar shows in one window only: "" = the main one, else an extra window's name.
  function cfgPomoWin() {
    const ws = cfgWindows();
    for (const [n, c] of Object.entries(cfg.windows || {})) {
      const k = String(n).toLowerCase().trim();
      if (ws[k] && c && c.pomodoro) return k;
    }
    return "";
  }
  if (state.windowsSig !== windowsSig || !state.windows || typeof state.windows !== "object") {
    state.windows = cfgWindows();
    state.pomoWin = cfgPomoWin();
    state.windowsSig = windowsSig;
  }
  if (typeof state.pomoWin !== "string" || (state.pomoWin && !state.windows[state.pomoWin])) {
    state.pomoWin = Object.keys(state.windows).find((n) => state.windows[n].pomo) || "";
  }
  for (const w of Object.values(state.windows)) delete w.pomo;
  // How windows reach OBS: "sources" (one browser source each) | "canvas" (drawn inside the main source).
  const cfgWinMode = cfg.windowMode === "canvas" ? "canvas" : "sources";
  const canvasSig = JSON.stringify([cfgWinMode, cfg.mainPlace || null]);
  if (state.canvasSig !== canvasSig) {
    state.winMode = cfgWinMode;
    state.mainRect = cfg.mainPlace ? normRect(cfg.mainPlace, MAIN_RECT) : null;
    state.canvasSig = canvasSig;
  }
  if (state.winMode !== "canvas") state.winMode = "sources";

  const pomoSig = JSON.stringify(pc);
  if (state.pomoSig !== pomoSig || !state.pomo) {
    state.pomo = defaultPomo();
    state.pomoSig = pomoSig;
  }

  let shown = 0;
  const displayLang = () => state.langs[shown % state.langs.length];
  const ui = (key, vars) => fill(P(displayLang()).ui[key] || key, vars);

  let panelActive = false;
  const langPool = () => (panelActive ? [...new Set([...state.langs, ...Object.keys(LANGS)])] : state.langs);
  // Languages whose command words are understood: the enabled ones, plus English always.
  const wordPool = () => [...new Set([...langPool(), ...(LANGS.en ? ["en"] : [])])];

  const CMDS = window.FAELYN_WIDGET_COMMANDS || {};
  const CATS = Object.keys(CMDS);
  const shortcuts = cfg.shortcuts || {};
  const CAT_SHORT = {};
  for (const [k, v] of Object.entries(shortcuts.categories || {})) if (CMDS[v] || v === "help") CAT_SHORT[String(k).toLowerCase()] = v;
  const ACT_SHORT = {};
  for (const [k, v] of Object.entries(shortcuts.actions || {})) ACT_SHORT[String(k).toLowerCase()] = [].concat(v).map(String);
  const hasWord = (map, key, w) => ((map || {})[key] || []).some((x) => x.toLowerCase() === w);
  const catActions = (cat) => (CMDS[cat] ? { ...CMDS[cat].actions, ...(CMDS[cat].config ? { config: CMDS[cat].config } : {}), help: {} } : {});
  const actShortcut = (cat, aw) => (ACT_SHORT[aw] || []).find((k) => k in catActions(cat)) || null;

  function categoryOf(cw) {
    for (const l of wordPool()) for (const k of [...CATS, "help"]) if (hasWord(P(l).categories, k, cw)) return k;
    return CAT_SHORT[cw] || null;
  }

  // "tasks-add" (or a shortcut such as "t-a") → { cat, action, lang, unique }. action "" = the category
  // alone, null = an unknown action. lang: the language of the words used (or the user's last one).
  function parseCommand(word, userId) {
    const parts = word.split("-");
    if (parts.length > 2 || !parts[0]) return null;
    const [cw, aw = ""] = parts;
    const pool = wordPool();
    const cat = categoryOf(cw);
    if (!cat) return null;
    let langs = pool.filter((l) => hasWord(P(l).categories, cat, cw));
    if (!langs.length) langs = pool;
    let action = "";
    if (aw && cat === "help") action = aw;
    else if (aw) {
      const acts = Object.keys(catActions(cat)).filter(Boolean);
      action = acts.find((k) => pool.some((l) => hasWord(P(l).actions, k, aw))) || actShortcut(cat, aw);
      const actLangs = action ? pool.filter((l) => hasWord(P(l).actions, action, aw)) : [];
      const both = langs.filter((l) => actLangs.includes(l));
      if (both.length) langs = both;
    }
    const last = state.users[userId] && state.users[userId].lang;
    langs = langs.filter((l) => langPool().includes(l));
    if (!langs.length) langs = state.langs;
    const unique = langs.length === 1;
    return { cat, action, lang: unique ? langs[0] : langs.includes(last) ? last : langs[0], unique };
  }

  function normArg(w) {
    const lw = String(w || "").toLowerCase();
    for (const lang of wordPool()) {
      for (const [arg, words] of Object.entries(P(lang).args)) {
        if (words.some((x) => x.toLowerCase() === lw)) return arg;
      }
    }
    return lw;
  }
  let aboutAt = 0;
  const COPYRIGHT = window.FAELYN_WIDGET_COPYRIGHT || "© julichan 2026 for Kalli_gAtor";
  const auth = { accessToken: "", refreshToken: "", userId: "", login: "", scopes: [], broadcasterId: "" };
  const sendQueue = [];

  function load() {
    try {
      const raw = store().getItem(STATE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { console.warn("faelyn-widget: cannot read storage", e); }
    return { seq: 0, users: {} };
  }

  function save() {
    if (FOLLOWER || (DEMO && !PLAYGROUND)) return;
    try {
      const text = JSON.stringify(state);
      if (PLAYGROUND) {
        sessionStorage.setItem(PLAY_KEY, text);
        // The playground's window frames don't share this frame's session storage: the page passes it on.
        window.parent.postMessage({ fw: "follow", key: PLAY_KEY, text }, "*");
      } else localStorage.setItem(STORE_KEY, text);
      feedCanvas(STATE_KEY, text);
    }
    catch (e) { console.warn("faelyn-widget: cannot write storage", e); }
  }

  function fill(t, vars) {
    return t.replace(/\{(\w+)\}/g, (_, k) => (k === "p" ? PREFIX : vars && k in vars ? String(vars[k]) : ""));
  }

  // Rights: admins and mods from config.features.js (fixed) plus those added live (state.rights, kept in OBS).
  const loginList = (list) => [...new Set((Array.isArray(list) ? list : []).map((u) => String(u).toLowerCase().replace(/^@/, "").trim()).filter(Boolean))];
  const adminUsers = new Set(loginList(cfg.whoCanAdmin));
  const cfgModUsers = new Set(loginList(cfg.whoCanMod));
  const LOGIN = /^[a-z0-9_]{1,25}$/;
  state.rights = { admins: loginList((state.rights || {}).admins), mods: loginList((state.rights || {}).mods), by: (state.rights || {}).by || null };
  const rightsBy = () => (state.rights.by || cfg.whoSetsRights) === "admins" ? "admins" : "streamer";
  const isAdminLogin = (login) => adminUsers.has(login) || state.rights.admins.includes(login);
  const isModLogin = (login) => cfgModUsers.has(login) || state.rights.mods.includes(login);

  function roleOf(msg) {
    const b = msg.badges;
    const broadcaster = b.has("broadcaster") || (auth.broadcasterId && msg.userId === auth.broadcasterId);
    const admin = !!broadcaster || isAdminLogin(msg.login);
    const mod = admin || b.has("moderator") || isModLogin(msg.login);
    const vip = mod || b.has("vip");
    const sub = mod || b.has("subscriber") || b.has("founder");
    return { broadcaster: !!broadcaster, admin, mod, vip, sub };
  }

  const allowedUsers = new Set((cfg.allowedUsers || []).map((u) => String(u).toLowerCase().replace(/^@/, "").trim()).filter(Boolean));

  // !f-settings-admins / -mods [add|remove <login>], !f-settings-rights [streamer|admins].
  function rightsCommand(arg, role, lang, reply) {
    if (!role.admin) return;
    const toks = arg.split(/\s+/).filter(Boolean);
    const kind = normArg(toks[0] || "");
    const ui = P(lang).ui;
    const show = (key) => {
      const cfgSet = key === "admins" ? adminUsers : cfgModUsers;
      const all = [...cfgSet, ...state.rights[key].filter((u) => !cfgSet.has(u))];
      return reply(key === "admins" ? "adminsList" : "modsList", { list: all.join(", ") || ui.rightsNone });
    };
    if (kind === "rightsArg") {
      const v = normArg(toks[1] || "");
      if (v === "streamerArg" || v === "adminsArg") {
        if (!role.broadcaster) return reply("rightsDenied", { who: ui.rights_streamer });
        state.rights.by = v === "adminsArg" ? "admins" : "streamer";
        changed();
      }
      return reply("rightsByState", { who: ui["rights_" + rightsBy()] });
    }
    const key = kind === "adminsArg" ? "admins" : "mods";
    const op = normArg(toks[1] || "");
    const login = String(toks[2] || "").toLowerCase().replace(/^@/, "");
    if (op !== "add" && op !== "remove") return show(key);
    if (!(role.broadcaster || (rightsBy() === "admins" && role.admin))) return reply("rightsDenied", { who: ui["rights_" + rightsBy()] });
    if (!LOGIN.test(login)) return show(key);
    const list = state.rights[key];
    if (op === "add") { if (!list.includes(login)) list.push(login); }
    else {
      if ((key === "admins" ? adminUsers : cfgModUsers).has(login)) return reply("rightsFromConfig", { login });
      state.rights[key] = list.filter((u) => u !== login);
    }
    changed();
    return show(key);
  }

  function canUse(role, login) {
    if (role.mod || allowedUsers.has(login)) return true;
    switch (state.whoCanUse || cfg.whoCanUse) {
      case "mods": return role.mod;
      case "vips": return role.vip;
      case "subs": return role.sub;
      default: return true;
    }
  }

  function userByLogin(login) {
    const found = Object.values(state.users).find((x) => x.login === login);
    if (found) return found;
    const id = "login:" + login;
    return (state.users[id] = { id, login, name: login, color: "", tasks: [], order: ++state.seq });
  }

  function touchUser(msg, role) {
    let u = state.users[msg.userId];
    const placeholder = state.users["login:" + msg.login];
    if (!u && placeholder) {
      delete state.users[placeholder.id];
      challenges.rekey(placeholder.id, msg.userId);
      placeholder.id = msg.userId;
      u = state.users[msg.userId] = placeholder;
    }
    if (!u) u = state.users[msg.userId] = { id: msg.userId, tasks: [], order: ++state.seq };
    u.login = msg.login;
    u.name = msg.name || msg.login;
    u.color = msg.color || u.color || "";
    u.lastSeen = Date.now();
    return u;
  }

  function parseNumbers(arg, u) {
    const a = arg.trim().toLowerCase();
    if (normArg(a) === "all") return u.tasks.map((_, i) => i);
    if (!a) return null;
    const out = [];
    for (const p of a.split(/[\s,]+/)) {
      const n = parseInt(p, 10);
      if (!Number.isInteger(n) || n < 1 || n > u.tasks.length) return [];
      if (!out.includes(n - 1)) out.push(n - 1);
    }
    return out;
  }

  function listText(u, idxs) {
    return idxs.map((i) => `${i + 1}. ${u.tasks[i].text}`).join(" | ");
  }

  async function handle(msg) {
    const text = (msg.text || "").trim();
    thanksInput(msg);
    chatInput(msg, text);
    if (msg.badges) { mentionInput(msg, text); smileyInput(msg, text); trackMessage(msg, text); }
    if (!text.toLowerCase().startsWith(PREFIX)) {
      const u = state.users[msg.userId];
      if (u) u.lastSeen = Date.now();
      return;
    }
    const body = text.slice(PREFIX.length);
    const sp = body.indexOf(" ");
    const word = (sp < 0 ? body : body.slice(0, sp)).toLowerCase();
    let arg = sp < 0 ? "" : body.slice(sp + 1).trim();
    if (!word) return;
    const found = parseCommand(word, msg.userId);
    if (!found) return;
    if (msg.panel && !state.langs.includes(found.lang)) found.lang = state.langs[0];
    if (cfg.replyInFirstLanguage) found.lang = state.langs[0];
    const { cat, lang } = found;

    const role = roleOf(msg);
    const reply = msg.panel ? () => {} : (key, vars) => queueReply(msg.id, fill(P(lang).messages[key] || key, vars));
    reply.inLang = msg.panel ? () => {} : (l, key, vars) => queueReply(msg.id, fill(P(l).messages[key] || key, vars));
    if (cat === "help") return sendHelp(msg, role, lang, categoryOf(String(found.action || arg.split(/\s+/)[0]).toLowerCase()));
    const def = CMDS[cat];
    const action = found.action === "" ? def.default : found.action;
    if (action === null || action === "help") return sendHelp(msg, role, lang, cat);
    let spec = def.actions[action];
    if (action === "config") {
      const c = def.config;
      const toks = arg.split(/\s+/).filter(Boolean);
      const opt = normArg(toks[0] || "");
      if (!toks.length) {
        if (![c.toggle, ...Object.values(c.options || {})].some((x) => allows(role, x.who))) return;
        return reply("configState", { name: P(lang).categoryLabels[cat], state: P(lang).args[configOn(cat) ? "on" : "off"][0] });
      }
      if (c.options && c.options[opt]) { spec = c.options[opt]; arg = toks.slice(1).join(" "); }
      else if (opt === "on" || opt === "off" || (c.toggle.number && /^\d+$/.test(toks[0]))) spec = c.toggle;
      else return sendHelp(msg, role, lang, cat);
      if (spec === c.toggle && spec.cmd === "mode" && !spec.number && (opt === "on" || opt === "off")) {
        if (!allows(role, spec.who)) return;
        state.views[cat] = opt === "on";
        changed();
        return reply("configState", { name: P(lang).categoryLabels[cat], state: P(lang).args[opt][0] });
      }
    }
    if (!spec || !allows(role, spec.who)) return;
    if (spec.pre) arg = (P(lang).args[spec.pre][0] + " " + arg).trim();
    const cmd = spec.cmd;
    if (cmd.startsWith("req:")) {
      const ru = touchUser(msg, role);
      if (found.unique) ru.lang = lang;
      const announce = (key, vars) => queueReply(null, fill(P(lang).messages[key] || key, vars));
      return requests.run(cmd.slice(4), { arg, role, u: ru, reply, announce });
    }
    if (cmd.startsWith("notes:")) return notes.run(cmd.slice(6), { arg, reply });
    if (cmd.startsWith("win:")) return role.admin ? windowsCommand(cmd.slice(4), arg, lang, reply) : undefined;
    if (cmd === "layout") return role.admin ? layoutCommand(arg, lang, reply) : undefined;
    if (cmd === "pomoview") {
      if (!role.admin) return;
      const opt = normArg(arg.split(/\s+/)[0] || "");
      if (opt === "on") { placePomoView(""); changed(); }
      else if (opt === "off") { state.views.pomo = false; changed(); }
      return reply("pomoGraphic", { state: P(lang).args[state.views.pomo ? "on" : "off"][0] });
    }
    if (cmd === "pomostyle") {
      if (!role.admin) return;
      const st = styleArg(arg.split(/\s+/)[0]);
      if (st) { state.pomoStyle = st; changed(); }
      const names = P(lang).pomoStyles || {};
      const name = (k) => (names[k] || [k])[0];
      return reply("pomoStyle", { style: name(pomoStyle()), list: pomoView.STYLES.map(name).join(", ") });
    }
    if (cmd === "preset") return role.admin ? presetCommand(arg, reply) : undefined;
    if (cmd === "access") {
      if (!role.admin) return;
      const toks = arg.split(/\s+/).filter(Boolean).map(normArg);
      const forReactions = toks[0] === "reactionsArg";
      const who = whoArg(toks[forReactions ? 1 : 0] || "");
      if (who) { state[forReactions ? "funWho" : "whoCanUse"] = who; changed(); }
      const cur = forReactions ? state.funWho || fun.whoCanUse || "everyone" : state.whoCanUse || cfg.whoCanUse || "everyone";
      return reply(forReactions ? "reactAccessState" : "accessState", { who: P(lang).ui["who_" + (WHO.includes(cur) ? cur : "everyone")] });
    }
    if (cmd === "rights") return rightsCommand(arg, role, lang, reply);
    if (cmd === "background") {
      if (!role.admin) return;
      for (const tok of arg.split(/\s+/).filter(Boolean)) {
        if (/^#?[0-9a-f]{3,8}$/i.test(tok) && parseHex(tok)) state.bgColor = tok.startsWith("#") ? tok : "#" + tok;
        else if (Number.isFinite(Number(tok.replace(",", ".")))) {
          let n = Number(tok.replace(",", "."));
          if (n > 1) n /= 100;
          state.bgOpacity = Math.min(1, Math.max(0, n));
        }
      }
      applyTheme();
      changed();
      const op = typeof state.bgOpacity === "number" ? state.bgOpacity : (cfg.colors || {}).backgroundOpacity ?? 1;
      return reply("bgState", { color: state.bgColor || (cfg.colors || {}).background || "#100e17", n: Math.round(op * 100) + "%" });
    }
    // !f-settings-timing [hold <s>] [switch <s>] [pause <s>] [languages <s>] | reset
    if (cmd === "timing") {
      if (!role.admin) return;
      const toks = arg.split(/\s+/).filter(Boolean);
      const KEYS = { holdArg: "hold", switchArg: "switch", pause: "pause", langArg: "lang" };
      if (normArg(toks[0] || "") === "reset") { state.timing = null; changed(); }
      else {
        const next = { ...(state.timing || {}) };
        let any = false;
        for (let i = 0; i < toks.length - 1; i++) {
          const k = KEYS[normArg(toks[i])];
          const n = Number(String(toks[i + 1]).replace(",", "."));
          if (k && Number.isFinite(n)) { next[k] = Math.min(TIMING[k].max, Math.max(TIMING[k].min, n)); any = true; i++; }
        }
        if (any) { state.timing = next; changed(); }
      }
      return reply("timingState", { hold: timing("hold"), switch: timing("switch"), pause: timing("pause"), lang: timing("lang") });
    }
    if (cmd === "scroll") {
      if (!role.admin) return;
      const n = parseInt(arg, 10);
      if (n > 0) { state.scrollSpeed = Math.min(500, n); changed(); }
      return reply("scrollState", { n: state.scrollSpeed || (cfg.scroll || {}).speed || 25 });
    }
    if (cmd === "inbox" && normArg(arg.split(/\s+/)[0] || "") === "questionsArg") {
      if (!role.admin) return;
      const v = normArg(arg.split(/\s+/)[1] || "");
      state.inboxQuestions = v === "on" ? true : v === "off" ? false : !inboxQuestions();
      changed();
      return reply("inboxQuestionsState", { state: P(lang).args[inboxQuestions() ? "on" : "off"][0] });
    }
    if (cmd === "inbox" || cmd === "history") {
      if (!role.admin) return;
      const v = normArg(arg.split(/\s+/)[0] || "");
      const key = cmd === "inbox" ? "inboxOn" : "historyOn";
      const cur = cmd === "inbox" ? inboxOn() : historyOn();
      state[key] = v === "on" ? true : v === "off" ? false : !cur;
      if (cmd === "history" && !state.historyOn) history = [];
      changed();
      return reply(cmd === "inbox" ? "inboxState" : "historyState", { state: P(lang).args[(cmd === "inbox" ? inboxOn() : historyOn()) ? "on" : "off"][0] });
    }
    if (cmd === "thanks") return thanks.handle({ arg, role, u: touchUser(msg, role), reply });
    if (FUN_SOUNDS[cmd]) return playFun(FUN_SOUNDS[cmd], role, msg);
    if (cmd === "mentions") {
      if (!role.mod) return;
      const v = normArg(arg.split(/\s+/)[0] || "");
      state.mentions = v === "on" ? true : v === "off" ? false : !mentionsOn();
      changed();
      return reply("mentionState", { state: P(lang).args[mentionsOn() ? "on" : "off"][0] });
    }
    // !f-reactions-config bind [laugh|applause|boo <smileys…> | remove <smileys…> | clear]
    if (cmd === "smileybind") {
      if (!role.mod) return;
      const toks = arg.split(/\s+/).filter(Boolean);
      const sub = normArg(toks[0] || "");
      const items = toks.slice(1).map((x) => x.slice(0, 25));
      const target = { laughArg: "laugh", applauseArg: "applause", booArg: "boo" }[sub];
      const binds = smileyBinds();
      const drop = (list) => list.filter((x) => !items.some((i) => bindKey(i) === bindKey(x)));
      if (target && items.length) {
        for (const n of REACT_NAMES) binds[n] = drop(binds[n]);
        binds[target] = [...binds[target], ...items].slice(0, 30);
      } else if (sub === "remove" && items.length) for (const n of REACT_NAMES) binds[n] = drop(binds[n]);
      else if (sub === "clear") for (const n of REACT_NAMES) binds[n] = [];
      else if (sub === "reset") { state.smileyBinds = null; changed(); return reply("smileyBindsShow", { list: bindsText(lang) }); }
      if ((target && items.length) || sub === "remove" || sub === "clear") { state.smileyBinds = binds; changed(); }
      return reply("smileyBindsShow", { list: bindsText(lang) });
    }
    if (cmd === "smileys") {
      if (!role.mod) return;
      const toks = arg.split(/\s+/).filter(Boolean);
      const sub = normArg(toks[0] || "");
      if (sub === "add" || sub === "remove" || sub === "clear" || sub === "list") {
        let list = smileyList().slice();
        const items = toks.slice(1).filter(Boolean);
        if (sub === "add") for (const x of items) { if (!list.includes(x) && list.length < 100) list.push(x); }
        if (sub === "remove") list = list.filter((x) => !items.includes(x));
        if (sub === "clear") list = [];
        if (sub !== "list") { state.smileyList = list; changed(); }
        return reply("smileyListShow", { list: list.length ? list.join(" ") : P(lang).ui.smileyAll });
      }
      const v = sub;
      const next = { on: "only", only: "only", off: "off", all: "any", any: "any" }[v];
      if (next) { state.smileys = next; changed(); }
      return reply("smileyState", { state: P(lang).ui["smiley_" + smileyMode()] });
    }
    if (cmd === "sounds" || cmd === "reactions") {
      if (!role.mod) return;
      const v = normArg(arg.split(/\s+/)[0] || "");
      const num = Number((arg.split(/\s+/)[1] || "").replace(",", "."));
      if (cmd === "reactions" && v === "duration") {
        if (num > 0) { state.reactSeconds = Math.min(30, Math.max(1, num)); changed(); }
        return reply("reactDuration", { n: state.reactSeconds ?? fun.displaySeconds ?? 5 });
      }
      if (cmd === "sounds" && v === "cooldownArg") {
        const given = (arg.split(/\s+/)[1] || "") !== "";
        if (given && Number.isFinite(num) && num >= 0) { state.soundCooldown = Math.min(600, Math.round(num)); changed(); }
        return reply("soundCooldownState", { n: soundCooldown() });
      }
      if (cmd === "sounds" && v === "threshold") {
        if (num > 0) { state.soundMinUsers = Math.min(50, Math.max(1, Math.round(num))); changed(); }
        return reply("soundThreshold", { n: state.soundMinUsers ?? fun.soundMinUsers ?? 3 });
      }
      const key = cmd === "sounds" ? "funSound" : "funOn";
      const cur = cmd === "sounds" ? funSound() : funOn();
      state[key] = v === "on" ? true : v === "off" ? false : !cur;
      changed();
      const now = cmd === "sounds" ? funSound() : funOn();
      return reply(cmd === "sounds" ? "funState" : "reactState", { state: P(lang).args[now ? "on" : "off"][0] });
    }
    if (!canUse(role, msg.login)) return cmd === "task" ? reply("notAllowed") : undefined;
    if (!role.mod && TASK_CMDS.has(cmd) && !viewOn("tasks")) return;
    if (!role.admin && VIEWER_CHALLENGE_CMDS.has(cmd) && !viewOn("challenges")) return;
    const u = touchUser(msg, role);
    if (found.unique) u.lang = lang;
    if (challenges.commands.has(cmd)) return challenges.handle(cmd, { arg, role, u, reply, lang });

    switch (cmd) {
      case "task": {
        const items = arg.split(";").map((s) => s.trim().slice(0, cfg.maxTaskLength || 80)).filter(Boolean);
        if (!items.length) return;
        const max = cfg.maxTasksPerUser || 5;
        if (u.tasks.length + items.length > max) return reply("limit", { max });
        const start = u.tasks.length;
        for (const t of items) u.tasks.push({ text: t, done: false, at: Date.now() });
        changed();
        return reply("added", { list: listText(u, items.map((_, i) => start + i)) });
      }
      case "done":
      case "undo": {
        const want = cmd === "done";
        let idxs = parseNumbers(arg, u);
        if (idxs === null) {
          const first = u.tasks.findIndex((t) => t.done !== want);
          idxs = first < 0 ? [] : [first];
        }
        if (!idxs.length) return reply("notFound");
        for (const i of idxs) u.tasks[i].done = want;
        changed();
        return reply(want ? "done" : "undone", { list: listText(u, idxs) });
      }
      case "edit": {
        const m = arg.match(/^(\d+)\s+(.+)$/);
        const i = m ? parseInt(m[1], 10) - 1 : -1;
        if (!m || i < 0 || i >= u.tasks.length) return reply("notFound");
        u.tasks[i].text = m[2].trim().slice(0, cfg.maxTaskLength || 80);
        changed();
        return reply("edited", { n: i + 1 });
      }
      case "remove": {
        const idxs = parseNumbers(arg, u);
        if (!idxs || !idxs.length) return reply("notFound");
        const list = listText(u, idxs);
        u.tasks = u.tasks.filter((_, i) => !idxs.includes(i));
        changed();
        return reply("removed", { list });
      }
      case "mytasks": {
        if (!u.tasks.length) return reply("empty");
        return reply("list", {
          list: u.tasks.map((t, i) => `${i + 1}. ${t.done ? "✅ " : ""}${t.text}`).join(" | "),
        });
      }
      case "cleanup": {
        const opts = arg.split(/\s+/).filter(Boolean).map(normArg);
        if (!role.mod || !opts.length) {
          const before = u.tasks.length;
          u.tasks = u.tasks.filter((t) => !t.done);
          changed();
          return reply("cleanedOwn", { count: before - u.tasks.length });
        }
        if (opts.includes("all")) {
          let count = 0;
          for (const x of Object.values(state.users)) {
            const before = x.tasks.length;
            x.tasks = x.tasks.filter((t) => !t.done);
            count += before - x.tasks.length;
          }
          changed();
          reply("cleanedAll", { count });
        }
        if (opts.includes("absent")) {
          const count = await removeAbsent();
          changed();
          reply("cleanedAbsent", { count });
        }
        return;
      }
      case "clearuser": {
        if (!role.mod) return;
        const login = arg.replace(/^@/, "").toLowerCase().split(/\s+/)[0];
        const target = Object.values(state.users).find((x) => x.login === login);
        if (!target) return reply("clearedUser", { count: 0, name: login });
        const count = target.tasks.length;
        target.tasks = [];
        changed();
        return reply("clearedUser", { count, name: target.name });
      }
      case "resetall": {
        if (!role.mod) return;
        for (const x of Object.values(state.users)) x.tasks = [];
        changed();
        return reply("reset");
      }
      case "taskstyle": {
        if (!role.mod) return;
        const [what, val] = arg.split(/\s+/).map(normArg);
        if (what !== "check" && what !== "strike") return;
        state[what] = val === "on" ? true : val === "off" ? false : !state[what];
        changed();
        const onOff = (b) => P(lang).args[b ? "on" : "off"][0];
        return reply("style", { check: onOff(state.check), strike: onOff(state.strike) });
      }
      case "viewlabel": {
        if (!role.admin) return;
        const [v, val] = arg.split(/\s+/).map(normArg);
        const view = VIEW_ARGS[v];
        if (!view) return;
        if (val === "on" || val === "off") {
          state.viewLabels = { ...(state.viewLabels || {}), [view]: val === "on" };
          changed();
        }
        return reply("viewLabelState", { name: P(lang).ui[VIEW_LABELS[view]], state: P(lang).args[labelOn(view) ? "on" : "off"][0] });
      }
      case "about": {
        // The widget's version and GitHub link; at most once every 30 s, whoever asks.
        if (Date.now() - aboutAt < 30000) return;
        aboutAt = Date.now();
        return reply("about", { v: window.FAELYN_WIDGET_VERSION || "?", url: window.FAELYN_WIDGET_URL || "https://github.com/julichan/faelyn-twitch-widget", c: COPYRIGHT });
      }
      case "langs": {
        if (!role.mod) return;
        const wanted = arg.toLowerCase().split(/[\s,]+/).filter((l) => LANGS[l]);
        // Alone: the current languages (the first is the default).
        if (!wanted.length) return reply("lang", { list: state.langs.map((l) => P(l).name).join(", ") });
        state.langs = [...new Set(wanted)];
        shown = 0;
        changed();
        return reply("lang", { list: state.langs.map((l) => P(l).name).join(", ") });
      }
      case "title": {
        if (!role.admin) return;
        const one = arg.split(/\s+/).filter(Boolean).length === 1 ? normArg(arg) : "";
        if (!arg) return reply(customTitle() ? "titleShow" : "titleNone", { title: customTitle() });
        if (one === "off") state.title = "";
        else if (one === "reset") state.title = null;
        else state.title = arg.slice(0, 60);
        changed();
        return reply(customTitle() ? "titleSet" : "titleNone", { title: customTitle() });
      }
      case "pomo": {
        if (!role.admin) return;
        return pomoCommand(arg, lang, reply);
      }
    }
  }

  const fun = cfg.fun || {};
  const FUN_SOUNDS = { boo: "boo", laugh: "laugh", applause: "applause" };
  let funUntil = 0;
  // Minimum time between two reaction sounds (live: !f-reactions-config sounds cooldown 10, or the panel).
  const soundCooldown = () => Math.max(0, Number(state.soundCooldown ?? fun.cooldownSeconds ?? 10));
  const funOn = () => fun.enabled !== false && state.funOn !== false;

  function funAllowed(role, login) {
    if (role.mod || allowedUsers.has(login)) return true;
    switch (state.funWho || fun.whoCanUse) {
      case "mods": return false;
      case "vips": return role.vip;
      case "subs": return role.sub;
      default: return true;
    }
  }

  const REACT_EMOJI = { laugh: "😂", boo: "👻", applause: "👏" };
  let reaction = null;
  let reactionTimer = 0;
  const funSound = () => fun.sound !== false && state.funSound !== false;

  const reactQueue = [];

  function queueReaction(type, display, user) {
    const uid = user.userId || user.login;
    const same = reaction && reaction.type === type ? reaction : reactQueue.find((r) => r.type === type);
    let entry = same;
    if (same) {
      if (!same.users.has(uid)) {
        same.users.add(uid);
        if (same === reaction) renderTitle(false, true);
      }
    } else if (reactQueue.length < 10) {
      entry = { type, ...display, name: user.name || user.login, color: user.color || "", users: new Set([uid]) };
      reactQueue.push(entry);
    }
    if (!reaction) nextReaction();
    return entry;
  }

  const SMILEY_MODES = ["only", "any", "off"];
  const smileyMode = () => {
    const m = state.smileys || fun.smileys || "only";
    return SMILEY_MODES.includes(m) ? m : "only";
  };
  const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const graphemes = (t) => (segmenter ? [...segmenter.segment(t)].map((x) => x.segment) : Array.from(t));

  const smileyList = () => (Array.isArray(state.smileyList) ? state.smileyList : (fun.smileyList || []).map((x) => String(x).trim()).filter(Boolean));
  const smileyAllowed = (code) => {
    const list = smileyList();
    return !list.length || list.includes(code) || list.includes(code.replace(/\uFE0F/g, ""));
  };

  function findSmiley(msg, text, mode) {
    const frags = Array.isArray(msg.fragments) && msg.fragments.length ? msg.fragments : [{ type: "text", text }];
    let first = null;
    let onlySmileys = true;
    for (const f of frags) {
      if (f.type === "emote" && f.emote && /^[\w-]+$/.test(String(f.emote.id))) {
        if (!first && smileyAllowed(f.text || "")) first = { key: "e" + f.emote.id, display: { emoteId: String(f.emote.id), emoji: f.text || "" } };
        continue;
      }
      if (f.type !== "text") { onlySmileys = false; continue; }
      for (const g of graphemes(f.text || "")) {
        if (!g.trim()) continue;
        if (/\p{Extended_Pictographic}/u.test(g)) {
          if (!first && smileyAllowed(g)) first = { key: "u" + g.replace(/\uFE0F/g, ""), display: { emoji: g } };
        }
        else onlySmileys = false;
      }
    }
    if (!first || (mode === "only" && !onlySmileys)) return null;
    return first;
  }

  // Smileys bound to a reaction (emoji, Twitch emote names or text like xD): they count as its command,
  // sound included. From the panel / !f-reactions-config bind, else fun.smileyBinds, else three Twitch emotes.
  const REACT_NAMES = ["laugh", "applause", "boo"];
  const DEFAULT_BINDS = { laugh: ["LUL"], applause: ["SeemsGood"], boo: ["DansGame"] };
  function smileyBinds() {
    const src = state.smileyBinds && typeof state.smileyBinds === "object" ? state.smileyBinds
      : fun.smileyBinds && typeof fun.smileyBinds === "object" ? fun.smileyBinds : DEFAULT_BINDS;
    return Object.fromEntries(REACT_NAMES.map((n) => [n, (Array.isArray(src[n]) ? src[n] : []).map((x) => String(x).trim()).filter(Boolean)]));
  }
  const bindKey = (x) => String(x).replace(/\uFE0F/g, "").toLowerCase();
  function boundReaction(msg, text) {
    const seen = new Set();
    for (const w of text.split(/\s+/)) {
      if (!w) continue;
      seen.add(bindKey(w));
      seen.add(bindKey(w.replace(/^[.,;:!?¡¿"'()]+|[.,;:!?¡¿"'()]+$/g, "")));
      for (const g of graphemes(w)) if (/\p{Extended_Pictographic}/u.test(g)) seen.add(bindKey(g));
    }
    for (const f of Array.isArray(msg.fragments) ? msg.fragments : []) if (f.type === "emote" && f.text) seen.add(bindKey(f.text));
    const binds = smileyBinds();
    for (const n of REACT_NAMES) if (binds[n].some((s) => seen.has(bindKey(s)))) return n;
    return null;
  }

  function bindsText(lang) {
    const b = smileyBinds();
    const parts = REACT_NAMES.filter((n) => b[n].length).map((n) => `${b[n].join(" ")} → ${REACT_EMOJI[n]} ${P(lang).ui["react_" + n] || n}`);
    return parts.length ? parts.join(" · ") : P(lang).ui.rightsNone || "-";
  }

  function smileyInput(msg, text) {
    if (!funOn() || msg.panel || !text || text.startsWith("!")) return;
    if (sentIds.has(msg.id) || CHAT_IGNORE.has(msg.login)) return;
    if (auth.userId && msg.userId === auth.userId && auth.userId !== auth.broadcasterId) return;
    const bound = boundReaction(msg, text);
    if (bound) return playFun(bound, roleOf(msg), msg);
    const mode = smileyMode();
    if (mode === "off") return;
    if (!funAllowed(roleOf(msg), msg.login)) return;
    const s = findSmiley(msg, text, mode);
    if (s) queueReaction("smiley:" + s.key, s.display, msg);
  }

  const mentionsOn = () => fun.mentions !== false && state.mentions !== false;

  function mentionsStreamer(msg, text) {
    const names = [channel, String(channelName || "").toLowerCase()].filter(Boolean);
    const frags = Array.isArray(msg.fragments) ? msg.fragments : [];
    if (frags.some((f) => f.type === "mention" && f.mention &&
      ((auth.broadcasterId && f.mention.user_id === auth.broadcasterId) || names.includes(String(f.mention.user_login || "").toLowerCase())))) return true;
    const lower = text.toLowerCase();
    return names.some((n) => new RegExp("(^|[^\\w@])@" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\w])").test(lower));
  }

  function mentionInput(msg, text) {
    if (!mentionsOn() || !funOn() || msg.panel || !text || text.startsWith("!")) return;
    if (sentIds.has(msg.id) || CHAT_IGNORE.has(msg.login)) return;
    if (auth.userId && msg.userId === auth.userId && auth.userId !== auth.broadcasterId) return;
    if ((msg.badges && msg.badges.has("broadcaster")) || (auth.broadcasterId && msg.userId === auth.broadcasterId)) return;
    if (mentionsStreamer(msg, text)) queueReaction("mention", { emoji: "📣" }, msg);
  }

  const ib = cfg.inbox || {};
  const hc = cfg.history || {};
  const HISTORY_MAX = Math.round(clampNum(hc.size ?? ib.historySize, 20, 1000, 200));
  const inboxQuestions = () => (typeof state.inboxQuestions === "boolean" ? state.inboxQuestions : ib.questions === true);
  const inboxOn = () => (typeof state.inboxOn === "boolean" ? state.inboxOn : ib.enabled === true);
  const historyOn = () => (typeof state.historyOn === "boolean" ? state.historyOn : hc.enabled === true);
  const INBOX_MAX = Math.round(clampNum(ib.keep, 10, 500, 100));
  let history = [];
  const seenChatters = new Set(state.seenUsers);
  let seenDirty = false;

  function trackMessage(msg, text) {
    // Inbox and history both off: nothing to do (no work per chat message).
    if (!historyOn() && !inboxOn()) return;
    if (msg.panel || !text || sentIds.has(msg.id) || CHAT_IGNORE.has(msg.login)) return;
    if (auth.userId && msg.userId === auth.userId && auth.userId !== auth.broadcasterId) return;
    const entry = { id: msg.id, at: Date.now(), userId: msg.userId, login: msg.login, name: msg.name || msg.login, color: msg.color || "", text: text.slice(0, 500) };
    if (historyOn()) {
      history.push(entry);
      if (history.length > HISTORY_MAX) history = history.slice(-HISTORY_MAX);
    }
    if (!inboxOn()) return;
    state.trackingSince ||= Date.now();
    const isStreamer = (msg.badges && msg.badges.has("broadcaster")) || (auth.broadcasterId && msg.userId === auth.broadcasterId);
    const firstTime = !seenChatters.has(msg.userId);
    if (firstTime) {
      seenChatters.add(msg.userId);
      seenDirty = true;
    }
    if (isStreamer) {
      if (seenDirty) { state.seenUsers = [...seenChatters].slice(-5000); seenDirty = false; save(); }
      return;
    }
    const why = [];
    if (mentionsStreamer(msg, text)) why.push("mention");
    if (inboxQuestions() && !text.startsWith("!") && /[?？]\s*$/.test(text)) why.push("question");
    const learnMs = PLAYGROUND || DEMO ? 0 : clampNum(ib.learnHours, 0.01, 720, 6) * 3600000;
    if (firstTime && ib.newChatters !== false && Date.now() - state.trackingSince >= learnMs) why.push("new");
    if (seenDirty) { state.seenUsers = [...seenChatters].slice(-5000); seenDirty = false; }
    if (!why.length) { if (firstTime) save(); return; }
    state.inbox.push({ ...entry, why, read: false });
    if (state.inbox.length > INBOX_MAX) state.inbox = state.inbox.slice(-INBOX_MAX);
    save();
    schedulePanelState();
  }

  function forgetMessages(pred) {
    const before = history.length + state.inbox.length;
    history = history.filter((m) => !pred(m));
    state.inbox = state.inbox.filter((m) => !pred(m));
    if (history.length + state.inbox.length !== before) { save(); schedulePanelState(); }
  }

  function inboxAction(m) {
    if (m.action === "read") state.inbox.forEach((x) => { if (x.id === m.id) x.read = !x.read; });
    else if (m.action === "readall") state.inbox.forEach((x) => { x.read = true; });
    else if (m.action === "clearread") state.inbox = state.inbox.filter((x) => !x.read);
    else return;
    save();
    schedulePanelState();
  }

  function historyQuery(q) {
    if (!historyOn()) return [];
    const words = String(q.text || "").toLowerCase().trim();
    const user = String(q.user || "").toLowerCase().replace(/^@/, "").trim();
    const out = history.filter((m) => (!words || m.text.toLowerCase().includes(words)) &&
      (!user || m.login.includes(user) || m.name.toLowerCase().includes(user)));
    return out.slice(-100);
  }

  function playFun(name, role, user) {
    if (!funOn() || !funAllowed(role, user.login)) return;
    const entry = queueReaction(name, { emoji: REACT_EMOJI[name] || "✨" }, user);
    const minUsers = Math.max(1, Math.round(Number(state.soundMinUsers ?? fun.soundMinUsers ?? 3)));
    if (!entry || entry.soundDone || entry.users.size < minUsers) return;
    const now = Date.now();
    const src = String((fun.sounds || {})[name] || "").trim();
    if (now < funUntil || !src || !funSound() || typeof Audio === "undefined") return;
    entry.soundDone = true;
    funUntil = now + soundCooldown() * 1000;
    const a = new Audio(src);
    a.volume = Math.min(1, Math.max(0, Number(fun.volume ?? 0.8)));
    const pr = a.play();
    if (pr && pr.catch) pr.catch((e) => console.warn("faelyn-widget: sound blocked", src, e));
  }

  function nextReaction() {
    reaction = reactQueue.shift() || null;
    renderTitle(!!reaction);
    clearTimeout(reactionTimer);
    if (reaction) reactionTimer = setTimeout(nextReaction, Math.max(0.3, Number(state.reactSeconds ?? fun.displaySeconds ?? 5)) * 1000);
  }

  const allows = (role, who) => who === "all" || (who === "mod" ? role.mod : who === "admin" ? role.admin : false);

  function configOn(cat) {
    if (cat === "reactions") return funOn();
    if (cat === "pomo") return !!state.pomo.enabled;
    return !!state.views[cat];
  }

  // Whether a viewer can use a category's "all" actions right now (hidden views ignore them).
  function viewerCan(cat, role, login) {
    switch (cat) {
      case "tasks": return canUse(role, login) && viewOn("tasks");
      case "challenges": return canUse(role, login) && viewOn("challenges");
      case "thanks": return viewOn("thanks");
      case "reactions": return funOn() && funAllowed(role, login);
      default: return true;
    }
  }

  // The help entries of a category this user can use, by who may use them.
  function helpEntries(cat, role, login, lang) {
    const L = P(lang);
    const hints = L.helpHints || {};
    const def = CMDS[cat];
    const word = (k) => ((L.actions || {})[k] || [k])[0];
    const shorts = (k) => Object.keys(ACT_SHORT).filter((sc) => actShortcut(cat, sc) === k).map((sc) => "/" + sc).join("");
    const catWord = (L.categories[cat] || [cat])[0];
    const out = { all: [], mod: [], admin: [] };
    const add = (who, text) => out[who].push(text.replace(/\s+/g, " ").trim());
    for (const [k, spec] of Object.entries(def.actions)) {
      const hint = (role.mod && hints[cat + "." + k + ".mod"]) || hints[cat + "." + k] || "";
      add(spec.who, k ? `${word(k)}${shorts(k)} ${hint}` : `${PREFIX}${catWord} ${hint}`);
    }
    if (def.config) {
      // The config shortcut is shown once, on the first config entry.
      let first = true;
      const cw = (who) => (first && allows(role, who) ? ((first = false), word("config") + shorts("config")) : word("config"));
      const t = def.config.toggle;
      add(t.who, `${cw(t.who)} ${hints[cat + ".config"] || ""}`);
      for (const [opt, spec] of Object.entries(def.config.options || {})) add(spec.who, `${cw(spec.who)} ${L.args[opt][0]} ${hints[cat + ".config." + opt] || ""}`);
    }
    if (!(viewerCan(cat, role, login) || role.admin || (role.mod && out.mod.length))) out.all = [];
    if (!role.mod) out.mod = [];
    if (!role.admin) out.admin = [];
    return out;
  }

  // Help with no category: the categories this user can use. With one: its actions, written after
  // "{p}<category>-", split over as few chat messages as fit.
  function sendHelp(msg, role, lang, cat) {
    const L = P(lang);
    const m = L.messages;
    const catShort = (c) => Object.keys(CAT_SHORT).find((k) => CAT_SHORT[k] === c);
    const e = cat && CMDS[cat] ? helpEntries(cat, role, msg.login, lang) : null;
    if (!e || !(e.all.length + e.mod.length + e.admin.length)) {
      const names = CATS.filter((c) => { const x = helpEntries(c, role, msg.login, lang); return x.all.length + x.mod.length + x.admin.length; })
        .map((c) => (L.categories[c] || [c])[0] + (catShort(c) ? ` (${catShort(c)})` : ""));
      return queueReply(msg.id, fill(m.helpIntro, { topics: names.join(", ") }) + " · " + COPYRIGHT);
    }
    const sc = catShort(cat);
    let text = `${L.categoryLabels[cat]} (${PREFIX}${(L.categories[cat] || [cat])[0]}-${sc ? ` ${m.helpOr} ${PREFIX}${sc}-` : ""}): `;
    text += [e.all.join(" · "), e.mod.length ? `${m.helpMods}: ${e.mod.join(" · ")}` : "", e.admin.length ? `${m.helpAdmin}: ${e.admin.join(" · ")}` : ""]
      .filter(Boolean).join(" | ");
    const chunks = [];
    const pieces = text.split(/( · | \| )/);
    for (let i = 0; i < pieces.length; i += 2) {
      const last = chunks.length - 1;
      if (last >= 0 && chunks[last].length + pieces[i].length + 3 <= 480) chunks[last] += pieces[i - 1] + pieces[i];
      else chunks.push(pieces[i]);
    }
    for (const c of chunks) queueReply(msg.id, c);
  }

  function pomoPhaseMs(phase) {
    const p = state.pomo;
    return (phase === "focus" ? p.focus : p.brk) * 60000;
  }

  function pomoSetPhase(phase, startAt, run) {
    const p = state.pomo;
    p.phase = phase;
    p.started = run;
    const dur = pomoPhaseMs(phase);
    if (run) { p.paused = false; p.endsAt = startAt + dur; }
    else { p.paused = true; p.remaining = dur; }
  }

  const sounds = pc.sounds || {};
  const soundQueue = [];
  let soundBusy = false;

  function pomoSound(event) {
    if (!pomoLive()) return;
    const src = String(sounds[event] || (event === "sessionEnd" ? sounds.focusEnd : "") || "").trim();
    if (!src || typeof Audio === "undefined") return;
    soundQueue.push(src);
    if (!soundBusy) nextSound();
  }

  function nextSound() {
    const src = soundQueue.shift();
    if (!src) { soundBusy = false; return; }
    soundBusy = true;
    const a = new Audio(src);
    a.volume = Math.min(1, Math.max(0, Number(sounds.volume ?? 0.8)));
    let finished = false;
    const done = () => { if (!finished) { finished = true; nextSound(); } };
    a.onended = done;
    a.onerror = () => { console.warn("faelyn-widget: cannot play sound", src); done(); };
    setTimeout(done, 15000);
    const pr = a.play();
    if (pr && pr.catch) pr.catch((e) => { console.warn("faelyn-widget: sound blocked", src, e); done(); });
  }

  function pomoRemaining(now) {
    const p = state.pomo;
    if (p.phase === "idle") return p.focus * 60000;
    if (p.phase === "done") return 0;
    return p.paused ? p.remaining : Math.max(0, p.endsAt - now);
  }

  function fmtTime(ms) {
    const s = Math.ceil(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${String(m).padStart(2, "0")}:${sec}`;
  }

  function pomoText(lang) {
    const p = state.pomo;
    const t = P(lang).ui;
    if (p.phase === "done") return `✅ ${t.pomoDone} · ${p.cycles}/${p.cycles}`;
    const label = p.phase === "break" ? `☕ ${t.pomoBreak}` : p.phase === "focus" ? `🍅 ${t.pomoFocus}` : `🍅 ${t.pomoReady}`;
    const pause = p.paused && p.phase !== "idle" ? " ⏸" : "";
    return `${label} ${fmtTime(pomoRemaining(Date.now()))}${pause} · ${p.phase === "idle" ? 0 : p.cycle}/${p.cycles}`;
  }

  function pomoAnnounce(key) {
    const p = state.pomo;
    if (pc.announce === false || !pomoLive()) return;
    queueReply(null, fill(P(p.lang).messages[key] || key, { focus: p.focus, brk: p.brk, cycle: p.cycle, cycles: p.cycles }));
  }

  function pomoTick() {
    const p = state.pomo;
    const now = Date.now();
    let moved = false;
    while (!FOLLOWER && (p.phase === "focus" || p.phase === "break") && !p.paused && now >= p.endsAt) {
      const endedAt = p.endsAt;
      const fresh = now - endedAt < 5000;
      if (p.phase === "focus") {
        if (p.cycle >= p.cycles) {
          p.phase = "done";
          if (fresh) { pomoAnnounce("pomoDone"); pomoSound("sessionEnd"); }
        } else {
          pomoSetPhase("break", endedAt, p.auto);
          if (fresh) {
            pomoAnnounce(p.auto ? "pomoBreak" : "pomoBreakReady");
            pomoSound("focusEnd");
            if (p.auto) pomoSound("breakStart");
          }
        }
      } else {
        p.cycle++;
        pomoSetPhase("focus", endedAt, p.auto);
        if (fresh) {
          pomoAnnounce(p.auto ? "pomoFocus" : "pomoFocusReady");
          pomoSound("breakEnd");
          if (p.auto) pomoSound("focusStart");
        }
      }
      moved = true;
    }
    if (moved) { save(); schedulePanelState(); }
    renderTitle();
    pomoView.update();
  }

  function pomoCommand(arg, cmdLang, baseReply) {
    const p = state.pomo;
    const now = Date.now();
    const parts = arg.split(/\s+/).filter(Boolean);
    const sub = parts.length ? normArg(parts[0]) : "";
    const raw = (parts[0] || "").toLowerCase();
    const matching = state.langs.filter((l) => Object.values(P(l).args).some((ws) => ws.some((w) => w.toLowerCase() === raw)));
    const lang = cfg.replyInFirstLanguage ? state.langs[0]
      : matching.length === 1 && !panelActive ? matching[0] : state.langs.includes(p.lang) ? p.lang : state.langs.includes(cmdLang) ? cmdLang : state.langs[0];
    const reply = (key, vars) => baseReply.inLang(lang, key, vars);
    const onOff = (b) => P(lang).args[b ? "on" : "off"][0];
    p.lang = lang;
    switch (sub) {
      case "":
        return reply("pomoStatus", { status: pomoText(lang) });
      case "on":
      case "off":
        p.enabled = sub === "on";
        changed();
        return reply(p.enabled ? "pomoOn" : "pomoOff");
      case "start": {
        const [f, b, c] = parts.slice(1);
        p.focus = clampNum(f, MIN_MINUTES, 180, p.focus);
        p.brk = clampNum(b, MIN_MINUTES, 60, p.brk);
        p.cycles = Math.round(clampNum(c, 1, 20, p.cycles));
        p.enabled = true;
        p.cycle = 1;
        pomoSetPhase("focus", now, true);
        changed();
        pomoSound("focusStart");
        return reply("pomoStarted", { focus: p.focus, brk: p.brk, cycles: p.cycles });
      }
      case "pause":
        if ((p.phase !== "focus" && p.phase !== "break") || p.paused) return;
        p.remaining = Math.max(0, p.endsAt - now);
        p.paused = true;
        changed();
        return reply("pomoPaused");
      case "resume":
        if ((p.phase !== "focus" && p.phase !== "break") || !p.paused) return;
        p.endsAt = now + p.remaining;
        p.paused = false;
        if (!p.started) {
          p.started = true;
          pomoSound(p.phase === "focus" ? "focusStart" : "breakStart");
        }
        changed();
        return reply("pomoResumed");
      case "skip":
        if (p.phase !== "focus" && p.phase !== "break") return;
        p.paused = false;
        p.endsAt = now;
        pomoTick();
        return changed();
      case "stop":
        Object.assign(p, { phase: "idle", cycle: 0, paused: false });
        changed();
        return reply("pomoStopped");
      case "auto": {
        const v = parts[1] ? normArg(parts[1]) : "";
        p.auto = v === "on" ? true : v === "off" ? false : !p.auto;
        changed();
        return reply("pomoAuto", { state: onOff(p.auto) });
      }
      case "cycles": {
        p.cycles = Math.round(clampNum(parts[1], Math.max(1, p.cycle), 20, p.cycles));
        changed();
        return reply("pomoCycles", { cycles: p.cycles });
      }
    }
  }

  async function removeAbsent() {
    const present = await fetchChatters();
    const cutoff = Date.now() - (cfg.absentAfterMinutes || 30) * 60000;
    let count = 0;
    for (const x of Object.values(state.users)) {
      if (!x.tasks.length) continue;
      const recent = (x.lastSeen || 0) >= cutoff;
      const inChat = present ? present.has(x.login) : false;
      if (!recent && !inChat) {
        count += x.tasks.length;
        x.tasks = [];
      }
    }
    return count;
  }

  let refreshing = null;
  function refreshAccess() {
    if (!refreshing) {
      refreshing = (async () => {
        const r = await fetch("https://id.twitch.tv/oauth2/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ client_id: cfg.clientId, grant_type: "refresh_token", refresh_token: auth.refreshToken }),
        });
        if (!r.ok) {
          const err = new Error("token refresh failed: " + r.status);
          err.fatal = r.status === 400 || r.status === 401;
          throw err;
        }
        const t = await r.json();
        auth.accessToken = t.access_token;
        auth.refreshToken = t.refresh_token;
        storeAuth();
        const v = await (await fetch("https://id.twitch.tv/oauth2/validate", {
          headers: { Authorization: "OAuth " + auth.accessToken },
        })).json();
        auth.userId = v.user_id;
        auth.login = v.login;
        auth.scopes = v.scopes || [];
        setTimeout(() => refreshAccess().catch(authFailed), Math.max(60, (t.expires_in || 3600) - 300) * 1000);
      })().finally(() => { refreshing = null; });
    }
    return refreshing;
  }

  function storeAuth() {
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify({ seed: cfg.refreshToken, current: auth.refreshToken }));
    } catch (e) { console.warn("faelyn-widget: cannot store token", e); }
  }

  function initialRefreshToken() {
    try {
      const saved = JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
      if (saved && saved.seed === cfg.refreshToken && saved.current) return saved.current;
    } catch (e) { console.warn("faelyn-widget: cannot read token", e); }
    return cfg.refreshToken;
  }

  function authFailed(e) {
    console.error(e);
    if (e && e.fatal) {
      setStatus("loginExpired");
      return;
    }
    setStatus("retrying");
    setTimeout(() => refreshAccess().then(() => setStatus("")).catch(authFailed), 30000);
  }

  async function helix(method, path, body, retried) {
    const r = await fetch("https://api.twitch.tv/helix/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + auth.accessToken,
        "Client-Id": cfg.clientId,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 401 && !retried) {
      await refreshAccess();
      return helix(method, path, body, true);
    }
    if (!r.ok) throw new Error(`helix ${method} ${path} -> ${r.status} ${await r.text()}`);
    return r.status === 204 ? null : r.json();
  }

  async function fetchChatters() {
    if (!auth.accessToken || !auth.scopes.includes("moderator:read:chatters")) return null;
    try {
      const set = new Set();
      let cursor = "";
      do {
        const res = await helix("GET",
          `chat/chatters?broadcaster_id=${auth.broadcasterId}&moderator_id=${auth.userId}&first=1000` +
          (cursor ? "&after=" + encodeURIComponent(cursor) : ""));
        for (const c of res.data) set.add(c.user_login.toLowerCase());
        cursor = res.pagination && res.pagination.cursor;
      } while (cursor);
      return set;
    } catch (e) {
      console.warn("faelyn-widget: chatter list unavailable (is the bot a moderator?), using inactivity only", e);
      return null;
    }
  }

  function queueReply(parentId, text) {
    if (PLAYGROUND) return window.parent.postMessage({ fw: "reply", text, threaded: !!parentId }, "*");
    if (DEMO) return console.log("[reply]", text);
    if (!cfg.replies || !auth.accessToken) return;
    let t = text.replace(/[\r\n]+/g, " ").trim();
    if (/^[/.]/.test(t)) t = "▸ " + t;
    if (t.length > 490) t = t.slice(0, 487) + "...";
    sendQueue.push(parentId ? { message: t, reply_parent_message_id: parentId } : { message: t });
    pumpReplies();
  }

  // Twitch lets an account send 20 chat messages per 30 s, or 100 when it is the broadcaster, a
  // moderator or a VIP of the channel. botElevated is learnt from the badges of the bot's own messages.
  let botElevated = false;
  let lastSentAt = 0;
  let pumping = false;
  const replyGapMs = () => (botElevated || (auth.userId && auth.userId === auth.broadcasterId) ? 400 : 1600);

  // Sends at once when idle; the gap only spaces out the messages that follow each other.
  async function pumpReplies() {
    if (pumping) return;
    pumping = true;
    try {
      while (sendQueue.length) {
        const wait = lastSentAt + replyGapMs() - Date.now();
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        const m = sendQueue.shift();
        lastSentAt = Date.now();
        try {
          const res = await helix("POST", "chat/messages", {
            broadcaster_id: auth.broadcasterId, sender_id: auth.userId, ...m,
          });
          const d = res && res.data && res.data[0];
          if (d && !d.is_sent) console.warn("faelyn-widget: reply dropped", d.drop_reason);
          if (d && d.message_id) {
            sentIds.add(d.message_id);
            if (sentIds.size > 200) sentIds.delete(sentIds.values().next().value);
          }
        } catch (e) { console.warn("faelyn-widget: reply failed", e); }
      }
    } finally {
      pumping = false;
    }
  }

  const seen = new Set();
  let socket = null;
  let watchdog = 0;
  let keepaliveMs = 40000;
  let retry = 1000;

  function openSocket(url, isHandover) {
    const ws = new WebSocket(url);
    ws.onmessage = (ev) => onSocketMessage(ws, JSON.parse(ev.data), isHandover);
    ws.onclose = () => {
      if (ws !== socket) return;
      clearTimeout(watchdog);
      setStatus("reconnecting");
      setTimeout(() => { socket = openSocket(EVENTSUB_URL, false); }, retry);
      retry = Math.min(retry * 2, 60000);
    };
    return ws;
  }

  function armWatchdog(ws) {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => { if (ws === socket) ws.close(); }, keepaliveMs);
  }

  async function onSocketMessage(ws, m, isHandover) {
    const type = m.metadata && m.metadata.message_type;
    if (type === "session_welcome") {
      const old = socket;
      socket = ws;
      keepaliveMs = ((m.payload.session.keepalive_timeout_seconds || 30) + 10) * 1000;
      armWatchdog(ws);
      // A handover keeps the registrations (Twitch moves them to the new session).
      if (isHandover) {
        subSession = m.payload.session.id;
        if (old && old !== ws) old.close();
        return;
      }
      // A new session starts with no registrations.
      subs.clear();
      subFailed.clear();
      subSession = m.payload.session.id;
      try {
        await helix("POST", "eventsub/subscriptions", {
          type: "channel.chat.message",
          version: "1",
          condition: { broadcaster_user_id: auth.broadcasterId, user_id: auth.userId },
          transport: { method: "websocket", session_id: m.payload.session.id },
        });
        syncSubs();
        retry = 1000;
        setStatus("");
      } catch (e) {
        console.error(e);
        setStatus("subscribeFailed", { error: e.message });
      }
      return;
    }
    if (ws !== socket) return;
    armWatchdog(ws);
    if (type === "session_reconnect") {
      openSocket(m.payload.session.reconnect_url, true);
    } else if (type === "revocation") {
      setStatus("revoked", { status: m.payload.subscription.status });
    } else if (type === "notification" && m.payload.subscription.type !== "channel.chat.message") {
      const ev = m.payload.event || {};
      const t = m.payload.subscription.type;
      if (t === "channel.chat.message_delete") forgetMessages((x) => x.id === ev.message_id);
      else if (t === "channel.chat.clear_user_messages") forgetMessages((x) => x.userId === ev.target_user_id);
      else if (t === "channel.chat.clear") forgetMessages(() => true);
      const hit = t === "channel.chat.message_delete" ? chatView.removeMessage(ev.message_id)
        : t === "channel.chat.clear_user_messages" ? chatView.removeUser(ev.target_user_id)
        : t === "channel.chat.clear" ? chatView.clear() : false;
      if (hit) publishLive();
      if (hit && viewShown("chat")) render();
    } else if (type === "notification" && m.payload.subscription.type === "channel.chat.message") {
      const id = m.metadata.message_id;
      if (seen.has(id)) return;
      seen.add(id);
      if (seen.size > 500) seen.delete(seen.values().next().value);
      const e = m.payload.event;
      if (e.source_broadcaster_user_id && e.source_broadcaster_user_id !== e.broadcaster_user_id) return;
      if (auth.userId && e.chatter_user_id === auth.userId) {
        botElevated = (e.badges || []).some((b) => ["broadcaster", "moderator", "vip"].includes(b.set_id));
      }
      handle({
        id: e.message_id,
        userId: e.chatter_user_id,
        login: (e.chatter_user_login || "").toLowerCase(),
        name: e.chatter_user_name,
        color: e.color,
        badges: new Set((e.badges || []).map((b) => b.set_id)),
        text: e.message && e.message.text,
        fragments: e.message && e.message.fragments,
      }).catch((err) => console.error(err));
    }
  }

  const COLOR_VARS = {
    title: "--title", titleLine: "--title-line", userName: "--user", number: "--number", text: "--text",
    doneText: "--done-text", secondary: "--secondary", checkbox: "--checkbox", done: "--done", checkmark: "--checkmark",
    challenge: "--challenge", points: "--points", pomoFocus: "--pomo-focus", pomoBreak: "--pomo-break",
  };

  function parseHex(hex) {
    const m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(String(hex || "").trim());
    if (!m) return null;
    let h = m[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }

  // The background color/opacity (config, or !f-settings-background). Returns the bad config keys.
  function applyBackground() {
    const c = cfg.colors || {};
    const bad = [];
    if (c.background || c.backgroundOpacity !== undefined || state.bgColor || typeof state.bgOpacity === "number") {
      const p = parseHex(state.bgColor || c.background || "#100e17");
      const op = Number(typeof state.bgOpacity === "number" ? state.bgOpacity : c.backgroundOpacity ?? 1);
      if (!p) bad.push("background");
      else if (!(op >= 0 && op <= 1)) bad.push("backgroundOpacity");
      else document.documentElement.style.setProperty("--bg", `rgba(${p.r}, ${p.g}, ${p.b}, ${+(p.a * op).toFixed(3)})`);
    }
    return bad;
  }

  function applyTheme() {
    const c = cfg.colors || {};
    const root = document.documentElement.style;
    const bad = [];
    for (const [key, cssVar] of Object.entries(COLOR_VARS)) {
      if (!c[key]) continue;
      const p = parseHex(c[key]);
      if (!p) { bad.push(key); continue; }
      root.setProperty(cssVar, `rgba(${p.r}, ${p.g}, ${p.b}, ${p.a})`);
    }
    bad.push(...applyBackground());
    if (bad.length) configWarnings.push({ key: "badColors", vars: { keys: bad.join(", ") } });

    const gf = (cfg.googleFonts || []).filter((f) => /^[\w ]+$/.test(f));
    if (gf.length && document.head) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?" +
        gf.map((f) => "family=" + encodeURIComponent(f) + ":wght@400;700").join("&") + "&display=swap";
      document.head.append(link);
    }
    const FONT_VARS = { title: "title", userName: "user", task: "task", pomodoro: "pomo" };
    for (const [key, v] of Object.entries(FONT_VARS)) {
      const f = (cfg.fonts || {})[key] || {};
      if (f.family && /^[\w ,"'-]+$/.test(f.family)) {
        const fam = /[,"']/.test(f.family) ? f.family : `"${f.family}"`;
        root.setProperty(`--${v}-font`, `${fam}, "Segoe UI", "Noto Sans", system-ui, sans-serif`);
      }
      if (f.size) {
        const size = typeof f.size === "number" || /^\d+(\.\d+)?$/.test(f.size) ? f.size + "px" : String(f.size);
        if (/^\d+(\.\d+)?(px|em|rem|pt|%)$/.test(size)) root.setProperty(`--${v}-size`, size);
      }
    }
  }

  let statusTimer = 0;
  let statusMsg = null;
  function setStatus(key, vars, ms) {
    statusMsg = key ? { key, vars } : null;
    renderStatus();
    clearTimeout(statusTimer);
    if (key && ms) statusTimer = setTimeout(() => { statusMsg = null; renderStatus(); }, ms);
  }

  const configWarnings = [];

  function renderStatus() {
    const el = document.getElementById("status");
    const msgs = statusMsg ? [statusMsg] : noData ? [{ key: "windowNoData", vars: { name: WINDOW } }]
      : WINDOW && !myWin() ? [{ key: "windowUnknown", vars: { name: WINDOW } }] : configWarnings;
    el.textContent = msgs.map((m) => ui(m.key, m.vars)).join(" · ");
    el.hidden = !msgs.length;
  }

  // Queue timings: how long a short view stays, the wait before the next view, the scroll pauses, the
  // language switching. Live (!f-settings-timing, or the panel) over config.appearance.js.
  const TIMING = {
    hold: { min: 1, max: 120, cfg: () => cfg.viewHoldSeconds, dflt: 8 },
    switch: { min: 0, max: 60, cfg: () => cfg.viewSwitchDelaySeconds, dflt: 1 },
    pause: { min: 0, max: 60, cfg: () => (cfg.scroll || {}).pauseSeconds, dflt: 3 },
    lang: { min: 1, max: 120, cfg: () => cfg.languageSwitchSeconds, dflt: 3 },
  };
  function timing(k) {
    const d = TIMING[k];
    const live = (state.timing || {})[k];
    const v = typeof live === "number" ? live : Number(d.cfg() ?? d.dflt);
    return Math.min(d.max, Math.max(d.min, Number.isFinite(v) ? v : d.dflt));
  }
  const customTitle = () => String(state.title ?? cfg.title ?? "").trim();

  let channelName = "";

  // What extra windows can't get from the saved state: chat lines, channel name, live time. Written by the
  // main overlay (only while extra windows exist), read by the windows.
  let liveSent = "";
  function publishLive() {
    if (FOLLOWER || (DEMO && !PLAYGROUND) || !Object.keys(state.windows || {}).length) return;
    const text = JSON.stringify({ chat: chatView.exportAll(), channelName, liveStartedAt });
    if (text === liveSent) return;
    liveSent = text;
    try { store().setItem(LIVE_KEY, text); } catch (e) { console.warn("faelyn-widget: cannot share chat lines", e); }
    if (PLAYGROUND) window.parent.postMessage({ fw: "follow", key: LIVE_KEY, text }, "*");
    feedCanvas(LIVE_KEY, text);
  }

  // ---- Canvas mode: the main source covers the OBS canvas; its card and every window are boxes in it ----
  // Each window is a frame (overlay.html?window=<name>&embed, canvasFrames) fed by this overlay's saves.
  const canvasOn = () => state.winMode === "canvas" && !WINDOW && !(DEMO && !PLAYGROUND);
  function feedCanvas(key, text) {
    for (const f of Object.values(canvasFrames)) if (f.contentWindow) f.contentWindow.postMessage({ fw: "follow", key, text }, "*");
  }
  function boxVars(el, r) {
    el.style.setProperty("--x", r.x + "%");
    el.style.setProperty("--y", r.y + "%");
    el.style.setProperty("--w", r.w + "%");
    el.style.setProperty("--h", r.h + "%");
  }
  function embedUrl(name) {
    const u = new URL(location.href);
    u.searchParams.set("window", name);
    u.searchParams.set("embed", "");
    return "overlay.html" + u.search.replace(/=(&|$)/g, "$1");
  }
  function renderCanvas() {
    const on = canvasOn();
    document.body.classList.toggle("canvas", on);
    boxVars(document.getElementById("panel"), mainRect());
    // A window switched off has no frame at all (it does no work); it comes back at its place when switched on.
    const want = on ? Object.keys(state.windows || {}).filter((n) => winOn(state.windows[n])) : [];
    for (const n of Object.keys(canvasFrames)) {
      if (want.includes(n)) continue;
      canvasFrames[n].remove();
      delete canvasFrames[n];
    }
    for (const n of want) {
      let f = canvasFrames[n];
      if (!f) {
        f = document.createElement("iframe");
        f.className = "winframe";
        f.title = n;
        f.setAttribute("allowtransparency", "true");
        f.onload = () => {
          f.contentWindow.postMessage({ fw: "follow", key: STATE_KEY, text: JSON.stringify(state) }, "*");
          f.contentWindow.postMessage({ fw: "follow", key: LIVE_KEY, text: JSON.stringify({ chat: chatView.exportAll(), channelName, liveStartedAt }) }, "*");
        };
        f.src = embedUrl(n);
        document.body.insertBefore(f, document.getElementById("status"));
        canvasFrames[n] = f;
      }
      boxVars(f, winRect(n));
    }
  }

  function loadLive() {
    try {
      const l = JSON.parse(store().getItem(LIVE_KEY) || "null");
      if (!l) return;
      chatView.importAll(l.chat);
      channelName = l.channelName || channelName;
      liveStartedAt = l.liveStartedAt || null;
    } catch (e) { console.warn("faelyn-widget: cannot read shared chat lines", e); }
  }

  function defaultTitle() {
    const lang = displayLang();
    let line = (channelName || channel || "") + " · 🕒 " + new Date().toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    if (liveStartedAt) line += " · 🔴 " + fmtTime(Date.now() - liveStartedAt);
    return line;
  }

  function fitTitle(h) {
    if (typeof getComputedStyle === "undefined") return;
    h.style.fontSize = "";
    let size = parseFloat(getComputedStyle(h).fontSize) || 18;
    while (size > 10 && h.scrollWidth > h.clientWidth + 1) {
      size -= 1;
      h.style.fontSize = size + "px";
    }
  }

  function renderTitle(pop, countChanged) {
    const h = document.getElementById("title");
    h.classList.toggle("reacting", !!reaction);
    if (reaction) {
      const extra = reaction.users.size - 1;
      if (pop || countChanged || h.dataset.r !== reaction.name + reaction.emoji) {
        h.replaceChildren();
        let e;
        if (reaction.emoteId) {
          e = document.createElement("img");
          e.className = "remote";
          e.alt = reaction.emoji;
          e.src = `https://static-cdn.jtvnw.net/emoticons/v2/${reaction.emoteId}/default/dark/2.0`;
        } else {
          e = document.createElement("span");
          e.className = "remoji";
          e.textContent = reaction.emoji + " ";
        }
        const n = document.createElement("span");
        n.textContent = reaction.name;
        if (reaction.color && !(cfg.colors && cfg.colors.userName)) n.style.color = reaction.color;
        h.append(e, n);
        if (extra > 0) {
          const x = document.createElement("span");
          x.className = "rplus";
          x.textContent = "+" + extra;
          if (countChanged) x.classList.add("bump");
          h.append(x);
        }
        h.dataset.r = reaction.name + reaction.emoji;
        if (pop && h.classList) { h.classList.remove("pop"); void h.offsetWidth; h.classList.add("pop"); }
      }
    } else {
      // A window's own title text, else the main title.
      const custom = (myWin() || {}).titleText || customTitle();
      const text = custom || defaultTitle();
      const wasReaction = !!h.dataset.r;
      h.dataset.r = "";
      h.classList.toggle("fit", !custom);
      if (wasReaction || h.textContent !== text) {
        h.textContent = text;
        if (!custom) fitTitle(h);
      }
    }
    const win = myWin();
    h.hidden = !(win && win.title);
    const pe = document.getElementById("pomo");
    const ptext = state.pomo.enabled && win && win.pomo && !pomoGraphicSet() ? pomoText(displayLang()) : "";
    if (pe.textContent !== ptext) pe.textContent = ptext;
    pe.hidden = !ptext;
    pe.dataset.phase = ptext ? state.pomo.phase : "";
  }

  function renderLabels() {
    const lang = displayLang();
    document.documentElement.lang = lang;
    renderTitle();
    renderAreaTexts();
  }

  // Follows the clock, so the main overlay and its extra windows switch language together.
  function startLanguageRotation() {
    const panel = document.getElementById("panel");
    const tick = () => {
      const ms = timing("lang") * 1000;
      setTimeout(tick, ms - (Date.now() % ms));
      if (state.langs.length < 2) {
        if (shown !== 0) { shown = 0; renderLabels(); renderStatus(); }
        return;
      }
      const next = Math.floor(Date.now() / ms) % state.langs.length;
      if (next === shown) return;
      panel.classList.add("switching");
      setTimeout(() => {
        shown = next;
        renderLabels();
        renderStatus();
        panel.classList.remove("switching");
      }, 250);
    };
    const ms = timing("lang") * 1000;
    setTimeout(tick, ms - (Date.now() % ms));
  }

  function changed() {
    save();
    syncEvents();
    publishLive();
    render();
    schedulePanelState();
  }

  // Registrations follow the features: a feature switched off or removed unregisters its events.
  function syncEvents() {
    if (FOLLOWER) return;
    // Chat view off everywhere: no chat lines kept (they come back from new messages when it is on again).
    if (!chatLinesOn()) chatView.clear();
    if (!viewOn("thanks")) followChecked.clear();
    if (DEMO) return;
    if (bridge && bridge.syncEvents) bridge.syncEvents();
    syncSubs();
    syncStreamCheck();
  }

  // Live status, asked to Twitch every 2 minutes: only while the Thanks view is shown or the default title
  // (which shows the live time) is in use. Stopped otherwise; asked again at once when needed back.
  let streamTimer = 0;
  function syncStreamCheck() {
    if (FOLLOWER || DEMO || !auth.broadcasterId) return;
    const need = viewOn("thanks") || !customTitle();
    if (need && !streamTimer) {
      pollStream();
      streamTimer = setInterval(pollStream, 120000);
    } else if (!need && streamTimer) {
      clearInterval(streamTimer);
      streamTimer = 0;
      liveStreamId = null;
      liveStartedAt = null;
    }
  }
  function chatLinesOn() { return viewOn("chat"); }

  // Chat moderation events (deleted messages, timeouts, cleared chat) only serve the chat view, the inbox and the
  // chat history: registered while one of them is on, deleted from Twitch once all are off. channel.chat.message
  // (commands) stays registered for the whole session.
  function syncSubs() {
    if (!subSession || !auth.accessToken) return;
    const session = subSession;
    subBusy = subBusy.then(async () => {
      if (session !== subSession) return;
      const want = chatLinesOn() || inboxOn() || historyOn() ? MOD_TYPES : [];
      for (const type of want) {
        if (subs.has(type) || subFailed.has(type)) continue;
        try {
          const r = await helix("POST", "eventsub/subscriptions", {
            type, version: "1",
            condition: { broadcaster_user_id: auth.broadcasterId, user_id: auth.userId },
            transport: { method: "websocket", session_id: session },
          });
          subs.set(type, (r && r.data && r.data[0] && r.data[0].id) || "");
        } catch (err) {
          subFailed.add(type);
          console.warn("faelyn-widget: cannot follow chat moderation", type, err);
        }
      }
      for (const [type, id] of [...subs]) {
        if (want.includes(type)) continue;
        subs.delete(type);
        if (!id) continue;
        try { await helix("DELETE", "eventsub/subscriptions?id=" + encodeURIComponent(id)); }
        catch (err) { console.warn("faelyn-widget: cannot stop following", type, err); }
      }
    }).catch((e) => console.warn("faelyn-widget: EventSub", e));
  }

  let bridge = null;

  // ---- OBS browser sources of the extra windows, through this overlay's one OBS connection ----
  // (the windows themselves never connect to OBS). Each window's source shows overlay.html?window=<name>.
  async function obsOverlays() {
    return (await bridge.overlaySources()).map((x) => ({ name: x.name, st: x.settings, win: x.win }));
  }
  // The window's address, from the main source's: a local file becomes OBS's own http://absolute/ address,
  // so the window shares the main source's saved data.
  function obsUrl(main, name) {
    const st = main.st;
    if (st.is_local_file && st.local_file) return "http://absolute/" + encodeURI(String(st.local_file).replace(/\\/g, "/")) + "?window=" + name;
    const u = new URL(st.url);
    u.searchParams.set("window", name);
    return u.toString();
  }
  let obsQueue = Promise.resolve();
  function obsSyncWindows(added, removed, reply) {
    // Canvas mode: windows live inside the main source, OBS sources are never created or deleted.
    if (state.winMode === "canvas") return;
    if (FOLLOWER || !bridge || !bridge.isReady() || (!added.length && !removed.length)) return;
    obsQueue = obsQueue.then(() => obsSync(added, removed, reply)).catch((e) => console.warn("faelyn-widget: OBS windows", e));
  }
  const TR_KEEP = ["positionX", "positionY", "scaleX", "scaleY", "rotation", "alignment", "cropLeft", "cropRight", "cropTop", "cropBottom"];
  async function mainItem() {
    const main = (await obsOverlays()).find((x) => !x.win);
    if (!main) return null;
    const sc = await bridge.request("GetCurrentProgramScene");
    const sceneName = sc.currentProgramSceneName || sc.sceneName;
    let id = null;
    let tr = null;
    try {
      id = (await bridge.request("GetSceneItemId", { sceneName, sourceName: main.name })).sceneItemId;
      tr = (await bridge.request("GetSceneItemTransform", { sceneName, sceneItemId: id })).sceneItemTransform;
    } catch (e) { id = null; }
    return { main, sceneName, id, tr };
  }
  // Canvas mode on: the main source takes the OBS canvas size, at the top left of the live scene, unscaled.
  // Its size and place before are kept (state.sourcesPrev) to come back to them in sources mode.
  function obsCanvasFit(reply) {
    if (FOLLOWER || !bridge || !bridge.isReady()) return;
    obsQueue = obsQueue.then(async () => {
      const it = await mainItem();
      if (!it) return reply("windowObsNoMainCanvas");
      const v = await bridge.request("GetVideoSettings");
      const w = Number(v.baseWidth) || 1920;
      const h = Number(v.baseHeight) || 1080;
      if (!state.sourcesPrev) {
        const tr = it.tr ? Object.fromEntries(TR_KEEP.filter((k) => k in it.tr).map((k) => [k, it.tr[k]])) : null;
        if (tr && it.tr.boundsType && it.tr.boundsType !== "OBS_BOUNDS_NONE") Object.assign(tr, { boundsType: it.tr.boundsType, boundsWidth: it.tr.boundsWidth, boundsHeight: it.tr.boundsHeight, boundsAlignment: it.tr.boundsAlignment });
        state.sourcesPrev = { w: Number(it.main.st.width) || 0, h: Number(it.main.st.height) || 0, scene: it.sceneName, tr };
      }
      await bridge.request("SetInputSettings", { inputName: it.main.name, inputSettings: { width: w, height: h } });
      if (it.id !== null) {
        await bridge.request("SetSceneItemTransform", { sceneName: it.sceneName, sceneItemId: it.id, sceneItemTransform: {
          positionX: 0, positionY: 0, scaleX: 1, scaleY: 1, rotation: 0, alignment: 5, boundsType: "OBS_BOUNDS_NONE", cropLeft: 0, cropRight: 0, cropTop: 0, cropBottom: 0 } });
      }
      save();
      reply("windowObsFit", { source: it.main.name, w, h, scene: it.sceneName });
    }).catch((e) => { console.warn("faelyn-widget: OBS canvas", e); reply("windowObsFitFailed", { error: e.message }); });
  }
  // Back to sources mode: the main source gets its size and place from before canvas mode.
  function obsCanvasRestore(reply) {
    const prev = state.sourcesPrev;
    if (FOLLOWER || !prev || !bridge || !bridge.isReady()) return;
    obsQueue = obsQueue.then(async () => {
      const main = (await obsOverlays()).find((x) => !x.win);
      if (!main) return;
      if (prev.w && prev.h) await bridge.request("SetInputSettings", { inputName: main.name, inputSettings: { width: prev.w, height: prev.h } });
      if (prev.tr && prev.scene) {
        try {
          const id = (await bridge.request("GetSceneItemId", { sceneName: prev.scene, sourceName: main.name })).sceneItemId;
          await bridge.request("SetSceneItemTransform", { sceneName: prev.scene, sceneItemId: id, sceneItemTransform: prev.tr });
        } catch (e) { /* no longer in that scene */ }
      }
      delete state.sourcesPrev;
      save();
      reply("windowObsRestore", { source: main.name, w: prev.w || "?", h: prev.h || "?" });
    }).catch((e) => console.warn("faelyn-widget: OBS canvas", e));
  }
  async function obsSync(added, removed, reply) {
    const all = await obsOverlays();
    for (const name of removed) {
      for (const src of all.filter((x) => x.win === name)) {
        await bridge.request("RemoveInput", { inputName: src.name });
        reply("windowObsRemoved", { source: src.name });
      }
    }
    const todo = added.filter((n) => !all.some((x) => x.win === n));
    if (!todo.length) return;
    const main = all.find((x) => !x.win);
    if (!main) { for (const name of todo) reply("windowObsNoMain", { name }); return; }
    const sc = await bridge.request("GetCurrentProgramScene");
    const sceneName = sc.currentProgramSceneName || sc.sceneName;
    // Same size as the main source, in a row to the right of the overlay sources already in the scene.
    const where = async (src) => {
      try {
        const id = (await bridge.request("GetSceneItemId", { sceneName, sourceName: src.name })).sceneItemId;
        return (await bridge.request("GetSceneItemTransform", { sceneName, sceneItemId: id })).sceneItemTransform;
      } catch (e) { return null; } // not in this scene
    };
    const tr = await where(main);
    let x = tr ? tr.positionX + tr.width + 20 : 0;
    for (const src of all.filter((s2) => s2.win && !removed.includes(s2.win))) {
      const t2 = await where(src);
      if (t2) x = Math.max(x, t2.positionX + t2.width + 20);
    }
    const w = Number(main.st.width) || (tr && tr.sourceWidth) || 380;
    const h = Number(main.st.height) || (tr && tr.sourceHeight) || 600;
    for (const name of todo) {
      const inputName = `Faelyn window ${name}`;
      try {
        const r = await bridge.request("CreateInput", {
          sceneName, inputName, inputKind: "browser_source", sceneItemEnabled: true,
          inputSettings: { is_local_file: false, url: obsUrl(main, name), width: w, height: h },
        });
        if (tr) {
          await bridge.request("SetSceneItemTransform", { sceneName, sceneItemId: r.sceneItemId,
            sceneItemTransform: { positionX: x, positionY: tr.positionY, scaleX: tr.scaleX, scaleY: tr.scaleY } });
          x += tr.width + 20;
        }
        reply("windowObsAdded", { source: inputName, scene: sceneName });
      } catch (e) {
        reply("windowObsFailed", { name, error: e.message });
      }
    }
  }
  let panelTimer = 0;

  function schedulePanelState() {
    if (FOLLOWER || (!bridge && !PLAYGROUND)) return;
    clearTimeout(panelTimer);
    panelTimer = setTimeout(() => {
      const st = panelState();
      if (bridge) bridge.send({ kind: "state", state: st });
      if (PLAYGROUND) window.parent.postMessage({ fw: "state", state: st }, "*");
    }, 150);
  }

  function panelState() {
    const users = state.users;
    const nameOf = (id, fallback) => (users[id] && users[id].name) || fallback || "?";
    const taskUsers = Object.values(users).filter((u) => u.tasks.length);
    return {
      prefix: PREFIX,
      langs: state.langs,
      views: state.views,
      groupBy: state.groupBy,
      title: customTitle(),
      titleFromConfig: state.title == null,
      check: state.check,
      strike: state.strike,
      fun: fun.enabled !== false,
      funOn: funOn(),
      funSound: funSound(),
      smileys: smileyMode(),
      smileyBinds: smileyBinds(),
      access: { widget: state.whoCanUse || cfg.whoCanUse || "everyone", reactions: state.funWho || fun.whoCanUse || "everyone" },
      reqMax: Math.round(state.reqMaxPerUser || clampNum(reqCfg.maxPerUser, 1, 20, 1)),
      scrollSpeed: Math.max(1, Number(state.scrollSpeed || (cfg.scroll || {}).speed) || 25),
      timing: { hold: timing("hold"), switch: timing("switch"), pause: timing("pause"), lang: timing("lang") },
      soundMinUsers: Math.max(1, Math.round(Number(state.soundMinUsers ?? fun.soundMinUsers ?? 3))),
      soundCooldown: soundCooldown(),
      reactSeconds: Number(state.reactSeconds ?? fun.displaySeconds ?? 5),
      mentions: mentionsOn(),
      inbox: inboxOn() ? state.inbox : [],
      inboxOn: inboxOn(),
      historyOn: historyOn(),
      presets: state.presets,
      scenePresets: state.scenePresets,
      inboxOptions: { questions: inboxQuestions(), newChatters: ib.newChatters !== false, ping: ib.ping !== false },
      pomo: { ...state.pomo, now: Date.now() },
      tasks: {
        people: taskUsers.length,
        open: taskUsers.reduce((n, u) => n + u.tasks.filter((t) => !t.done).length, 0),
        done: taskUsers.reduce((n, u) => n + u.tasks.filter((t) => t.done).length, 0),
      },
      requests: state.requests.map((r, i) => ({ n: i + 1, text: r.text, name: nameOf(r.userId, r.name) })),
      thanks: { ...thanks.summary(), live: !!liveStreamId, followersMode: followersOn() ? (followerScope() ? "on" : "noScope") : "off" },
      notes: notes.summary(),
      chatCount: chatCount(),
      layout: state.layout,
      groups: areaGroups(winView("")),
      windows: Object.fromEntries(Object.entries(state.windows || {}).map(([n, w]) => [n, { ...w, rect: winRect(n), groups: areaGroups(winView(n)) }])),
      pomoWin: state.pomoWin || "",
      winMode: state.winMode,
      mainRect: mainRect(),
      canvas: { w: window.innerWidth || 0, h: window.innerHeight || 0 },
      pomoStyle: pomoStyle(),
      viewLabels: Object.fromEntries(VIEW_ORDER.map((v) => [v, labelOn(v)])),
      rights: { by: rightsBy(), admins: state.rights.admins, mods: state.rights.mods, cfgAdmins: [...adminUsers], cfgMods: [...cfgModUsers] },
      challenges: state.challenges.map((c, i) => ({
        n: i + 1, name: c.name, join: c.join, self: c.self,
        people: Object.keys(c.scores).filter((id) => users[id])
          .map((id) => ({ login: users[id].login, name: users[id].name, points: c.scores[id] }))
          .sort((a, b) => b.points - a.points),
      })),
    };
  }

  function runPanelCommand(cmd) {
    const text = String(cmd || "").trim();
    if (!text) return;
    panelActive = true;
    try {
      handle({
        panel: true, id: null, userId: auth.broadcasterId || "panel:" + channel, login: channel, name: channel,
        color: "", badges: new Set(["broadcaster"]), text: PREFIX + text,
      }).catch((e) => console.error(e));
    } finally {
      panelActive = false;
    }
    schedulePanelState();
  }

  function startBridge() {
    const o = cfg.obsWebSocket || {};
    if (!o.enabled || DEMO || FOLLOWER || !window.FaelynObsBridge) return;
    bridge = window.FaelynObsBridge({
      url: o.url, password: o.password,
      // Scene changes (Scenes group, 4) only matter while a preset is tied to a scene.
      events: () => (Object.keys(state.scenePresets || {}).length ? 4 : 0),
      onReady: () => schedulePanelState(),
      onStatus: (st) => { if (st === "badPassword") setStatus("obsBadPassword", {}, 20000); },
      onEvent: (type, d) => { if (type === "CurrentProgramSceneChanged" && d.sceneName) sceneChanged(d.sceneName); },
      onMessage: (m) => {
        if (m.kind === "hello") schedulePanelState();
        else if (m.kind === "cmd") runPanelCommand(m.cmd);
        else if (m.kind === "inbox") inboxAction(m);
        else if (m.kind === "notes") notes.panelAction(m);
        else if (m.kind === "presetImport") bridge.send({ kind: "presetImported", reqId: m.reqId, result: presetImport(m.text) });
        else if (m.kind === "history") bridge.send({ kind: "historyResult", reqId: m.reqId, items: historyQuery(m) });
      },
    });
  }

  // A window as drawn: { views: { tasks: true… }, layout, title, pomo }. "" = the main window (always has
  // the title and pomodoro); an extra one not set up (yet) = null.
  // A disabled window (enabled: false) shows nothing, and what it holds is off too: its pomodoro (graphic or
  // bar) doesn't move elsewhere and goes silent, viewers' commands for views only it holds are ignored.
  function winView(name) {
    if (!name) return { views: state.views, layout: state.layout, title: true, pomo: !state.pomoWin };
    const w = (state.windows || {})[name];
    return w ? { views: Object.fromEntries(w.views.map((v) => [v, true])), layout: w.layout, title: w.title, titleText: w.titleText || "",
      pomo: state.pomoWin === name, enabled: winOn(w) } : null;
  }
  function winOn(w) { return !!w && w.enabled !== false; }
  // Where the pomodoro lives: the window holding its graphic ("" = the main card), else the one with its bar.
  function pomoHome() {
    if (state.views.pomo) return "";
    const g = Object.keys(state.windows || {}).find((n) => state.windows[n].views.includes("pomo"));
    return g !== undefined ? g : state.pomoWin || "";
  }
  // The pomodoro is switched on and its window is shown: only then does it sound and announce.
  const pomoLive = () => !!state.pomo.enabled && (pomoHome() === "" || winOn((state.windows || {})[pomoHome()]));
  // Its graphic is somewhere (shown or not): then no bar shows anywhere.
  const pomoGraphicSet = () => !!state.views.pomo || Object.values(state.windows || {}).some((w) => w.views.includes("pomo"));
  const myWin = () => winView(WINDOW);
  // The pomodoro view is in one window at a time ("" = the main one): putting it somewhere removes it
  // from the others, and shows the pomodoro.
  function placePomoView(where, enable = true) {
    state.views.pomo = where === "";
    for (const [n, w] of Object.entries(state.windows || {})) {
      const want = n === where;
      if (want !== w.views.includes("pomo")) w.views = VIEW_ORDER.filter((v) => (v === "pomo" ? want : w.views.includes(v)));
    }
    if (enable) state.pomo.enabled = true;
  }
  // On in the main window or in any extra one: commands for it work.
  const viewOn = (v) => !!state.views[v] || Object.values(state.windows || {}).some((w) => winOn(w) && w.views.includes(v));
  const activeViews = (w = myWin()) => (w ? VIEW_ORDER.filter((v) => w.views[v] && (v !== "pomo" || state.pomo.enabled)) : []);
  const areas = [];
  const viewShown = (v) => areas.some((a) => a.current === v && !a.el.hidden);

  function areaGroups(w = myWin()) {
    if (!w) return [];
    const L = w.layout;
    const groups = Array.from({ length: L.count }, () => []);
    const free = [];
    for (const v of activeViews(w)) {
      const k = L.assign[v];
      if (k >= 1 && k <= L.count) groups[k - 1].push(v);
      else free.push(v);
    }
    for (const v of free) {
      let best = 0;
      for (let i = 1; i < groups.length; i++) if (groups[i].length < groups[best].length) best = i;
      groups[best].push(v);
    }
    return groups;
  }

  function newScroll() {
    return { pos: 0, dir: 1, pausedUntil: 0, shownAt: performance.now(), wentDown: false, signaled: false, toTop: true };
  }

  function areaAt(i) {
    while (areas.length <= i) {
      const k = areas.length;
      let el;
      if (k === 0) el = document.getElementById("area0");
      else {
        el = document.createElement("div");
        el.className = "area";
        for (const cls of ["viewlabel", "viewport"]) {
          const d = document.createElement("div");
          d.className = cls;
          el.append(d);
        }
        const vp = el.children[1];
        for (const cls of ["list", "empty"]) {
          const d = document.createElement("div");
          d.className = cls;
          vp.append(d);
        }
        document.getElementById("views").append(el);
      }
      areas.push({
        el, label: el.children[0], viewport: el.children[1], list: el.children[1].children[0], empty: el.children[1].children[1],
        views: [], slot: 0, current: null, sc: newScroll(),
      });
    }
    return areas[i];
  }

  function renderView(view, root) {
    switch (view) {
      case "tasks": return renderTasks(root);
      case "challenges": return challenges.render(root);
      case "requests": return requests.render(root);
      case "thanks": return thanks.render(root);
      case "chat": return chatView.render(root);
      case "notes": return notes.render(root);
      case "pomo": return pomoView.render(root);
      default: return 0;
    }
  }

  // Each view's vertical title: on unless switched off live (state.viewLabels) or in config.appearance.js (viewLabels).
  const cfgViewLabels = cfg.viewLabels || {};
  function labelOn(view) {
    const live = (state.viewLabels || {})[view];
    if (typeof live === "boolean") return live;
    return cfgViewLabels[view === "pomo" ? "pomodoro" : view] !== false && cfgViewLabels[view] !== false;
  }

  function renderAreaTexts() {
    const t = P(displayLang()).ui;
    for (const a of areas) {
      const label = !a.current || !labelOn(a.current) ? "" : a.current === "notes" ? notes.label() || t.viewNotes : t[VIEW_LABELS[a.current]];
      if (a.label.textContent !== label) a.label.textContent = label;
      a.label.hidden = !label;
      a.empty.textContent = a.current ? fill(t[VIEW_EMPTY[a.current]], {}) : "";
    }
    requestAnimationFrame(fitLabels);
  }

  function fitLabels() {
    for (const a of areas) {
      const el = a.label;
      if (el.hidden || typeof getComputedStyle === "undefined") continue;
      el.style.fontSize = "";
      let size = parseFloat(getComputedStyle(el).fontSize) || 15;
      while (size > 8 && el.scrollHeight > el.clientHeight + 1) {
        size -= 1;
        el.style.fontSize = size + "px";
      }
    }
  }

  function render() {
    // This window is disabled: draw nothing (its OBS source stays where it is). In canvas mode a window's
    // own OBS source draws nothing either: the window shows inside the main source.
    const off = !!WINDOW && ((!!(state.windows || {})[WINDOW] && !winOn(state.windows[WINDOW])) || (state.winMode === "canvas" && !EMBED));
    if (!WINDOW) renderCanvas();
    document.body.classList.toggle("winOff", off);
    // This window's background switched off: a fully transparent card.
    document.body.classList.toggle("bgOff", !!WINDOW && ((state.windows || {})[WINDOW] || {}).background === false);
    document.documentElement.dataset.check = state.check ? "on" : "off";
    document.documentElement.dataset.strike = state.strike ? "on" : "off";
    const win = myWin();
    const L = win ? win.layout : state.layout;
    // Off: no views drawn, so nothing scrolls or rotates while it is hidden.
    const groups = off ? [] : areaGroups(win);
    const viewsEl = document.getElementById("views");
    viewsEl.classList.toggle("columns", L.direction === "columns");
    let any = false;
    groups.forEach((g, i) => {
      const a = areaAt(i);
      a.views = g;
      if (a.slot >= g.length) a.slot = 0;
      const view = g.length ? g[a.slot] : null;
      if (view !== a.current) { a.current = view; a.sc.toTop = true; }
      a.el.hidden = !view;
      a.el.style.flex = `${L.sizes[i] || 1} 1 0`;
      a.list.replaceChildren();
      const shown = view ? renderView(view, a.list) : 0;
      a.list.dataset.view = view || "";
      a.empty.hidden = shown > 0 || !view;
      if (view) any = true;
    });
    for (let i = groups.length; i < areas.length; i++) {
      Object.assign(areas[i], { views: [], current: null });
      areas[i].el.hidden = true;
    }
    renderLabels();
    viewsEl.hidden = !any;
    document.getElementById("panel").classList.toggle("compact", !any);
  }

  function areaCycleDone(a) {
    if (a.views.length < 2) return false;
    setTimeout(() => switchArea(a), timing("switch") * 1000);
    return true;
  }

  function switchArea(a) {
    if (a.views.length < 2) { a.sc.signaled = false; return; }
    a.el.classList.add("fading");
    setTimeout(() => {
      a.slot = (a.slot + 1) % a.views.length;
      render();
      a.el.classList.remove("fading");
    }, 300);
  }

  const PRESET_MAX = 20;
  const presetName = (s) => String(s || "").trim().slice(0, 30);

  function snapshot() {
    const p = state.pomo;
    return JSON.parse(JSON.stringify({
      views: state.views, groupBy: state.groupBy, layout: state.layout, title: state.title ?? null, langs: state.langs,
      check: state.check, strike: state.strike, chatCount: state.chatCount || null,
      pomo: { enabled: p.enabled, focus: p.focus, brk: p.brk, cycles: p.cycles, auto: p.auto },
      funOn: state.funOn !== false, funSound: state.funSound !== false, smileys: state.smileys || null, mentions: state.mentions !== false,
      inboxOn: inboxOn(), historyOn: historyOn(),
      whoCanUse: state.whoCanUse || null, funWho: state.funWho || null, reactSeconds: state.reactSeconds ?? null,
      smileyBinds: state.smileyBinds || null, soundCooldown: state.soundCooldown ?? null,
      soundMinUsers: state.soundMinUsers ?? null, smileyList: Array.isArray(state.smileyList) ? state.smileyList : null,
      inboxQuestions: typeof state.inboxQuestions === "boolean" ? state.inboxQuestions : null,
      bgColor: state.bgColor || null, bgOpacity: typeof state.bgOpacity === "number" ? state.bgOpacity : null, scrollSpeed: state.scrollSpeed || null,
      reqMaxPerUser: state.reqMaxPerUser || null,
      timing: state.timing || null,
      notesShow: (state.notes && state.notes.current) || null,
      windows: state.windows || {},
      pomoWin: state.pomoWin || "",
      mainRect: state.mainRect || null,
      pomoStyle: state.pomoStyle || null,
      viewLabels: state.viewLabels || null,
    }));
  }

  function applySnapshot(s, reply) {
    const winsBefore = Object.keys(state.windows || {});
    if (!s || typeof s !== "object") return false;
    if (s.views && typeof s.views === "object") state.views = Object.fromEntries(VIEW_ORDER.map((v) => [v, !!s.views[v]]));
    if (s.groupBy === "user" || s.groupBy === "challenge") state.groupBy = s.groupBy;
    if (s.layout && Number.isInteger(s.layout.count)) {
      const count = Math.max(1, Math.min(MAX_AREAS, s.layout.count));
      const assign = {};
      for (const [v, k] of Object.entries(s.layout.assign || {})) if (VIEW_ORDER.includes(v) && k >= 1 && k <= count) assign[v] = k;
      state.layout = { count, direction: s.layout.direction === "columns" ? "columns" : "rows", sizes: normSizes(s.layout.sizes, count), assign };
    }
    if ("title" in s) state.title = s.title === null ? null : String(s.title).slice(0, 60);
    if ("viewLabels" in s) state.viewLabels = s.viewLabels && typeof s.viewLabels === "object"
      ? Object.fromEntries(VIEW_ORDER.filter((v) => typeof s.viewLabels[v] === "boolean").map((v) => [v, s.viewLabels[v]])) : null;
    if (Array.isArray(s.langs)) state.langs = validLangs(s.langs);
    if (typeof s.check === "boolean") state.check = s.check;
    if (typeof s.strike === "boolean") state.strike = s.strike;
    if ("chatCount" in s) state.chatCount = s.chatCount ? Math.round(clampNum(s.chatCount, 1, 30, 8)) : null;
    if (s.pomo && typeof s.pomo === "object") {
      const p = state.pomo;
      p.enabled = !!s.pomo.enabled;
      p.focus = clampNum(s.pomo.focus, MIN_MINUTES, 180, p.focus);
      p.brk = clampNum(s.pomo.brk, MIN_MINUTES, 60, p.brk);
      p.cycles = Math.round(clampNum(s.pomo.cycles, 1, 20, p.cycles));
      p.auto = !!s.pomo.auto;
    }
    if (typeof s.funOn === "boolean") state.funOn = s.funOn;
    if (typeof s.funSound === "boolean") state.funSound = s.funSound;
    if (s.smileys === null || ["only", "any", "off"].includes(s.smileys)) state.smileys = s.smileys;
    if (typeof s.mentions === "boolean") state.mentions = s.mentions;
    if (typeof s.inboxOn === "boolean") state.inboxOn = s.inboxOn;
    if (typeof s.historyOn === "boolean") { state.historyOn = s.historyOn; if (!s.historyOn) history = []; }
    if ("whoCanUse" in s) state.whoCanUse = WHO.includes(s.whoCanUse) ? s.whoCanUse : null;
    if ("funWho" in s) state.funWho = WHO.includes(s.funWho) ? s.funWho : null;
    if ("reactSeconds" in s) state.reactSeconds = s.reactSeconds ? clampNum(s.reactSeconds, 1, 30, 5) : null;
    if ("smileyBinds" in s) state.smileyBinds = s.smileyBinds && typeof s.smileyBinds === "object"
      ? Object.fromEntries(["laugh", "applause", "boo"].map((n) => [n, (Array.isArray(s.smileyBinds[n]) ? s.smileyBinds[n] : []).map((x) => String(x).slice(0, 25)).slice(0, 30)])) : null;
    if ("soundCooldown" in s) state.soundCooldown = typeof s.soundCooldown === "number" ? Math.min(600, Math.max(0, Math.round(s.soundCooldown))) : null;
    if ("soundMinUsers" in s) state.soundMinUsers = s.soundMinUsers ? Math.round(clampNum(s.soundMinUsers, 1, 50, 3)) : null;
    if ("smileyList" in s) state.smileyList = Array.isArray(s.smileyList) ? s.smileyList.map(String).slice(0, 100) : null;
    if ("inboxQuestions" in s) state.inboxQuestions = typeof s.inboxQuestions === "boolean" ? s.inboxQuestions : null;
    if ("bgColor" in s) state.bgColor = s.bgColor && parseHex(s.bgColor) ? s.bgColor : null;
    if ("bgOpacity" in s) state.bgOpacity = typeof s.bgOpacity === "number" ? Math.min(1, Math.max(0, s.bgOpacity)) : null;
    if ("scrollSpeed" in s) state.scrollSpeed = s.scrollSpeed ? Math.round(clampNum(s.scrollSpeed, 1, 500, 25)) : null;
    if (s.notesShow) notes.show(s.notesShow);
    if (s.windows && typeof s.windows === "object") {
      const out = {};
      for (const [n, w] of Object.entries(s.windows)) {
        if (!WIN_NAME.test(n) || !w || Object.keys(out).length >= MAX_WINDOWS) continue;
        out[n] = { views: VIEW_ORDER.filter((v) => Array.isArray(w.views) && w.views.includes(v)), layout: normLayout(w.layout), title: !!w.title, enabled: w.enabled !== false, background: w.background !== false,
          titleText: typeof w.titleText === "string" ? w.titleText.slice(0, 60) : "", ...(w.rect ? { rect: normRect(w.rect) } : {}) };
      }
      state.windows = out;
      const pw = typeof s.pomoWin === "string" ? s.pomoWin : Object.keys(s.windows).find((n) => out[n] && s.windows[n].pomo) || "";
      state.pomoWin = out[pw] ? pw : "";
    }
    if (reply) {
      const after = Object.keys(state.windows || {});
      obsSyncWindows(after.filter((n) => !winsBefore.includes(n)), winsBefore.filter((n) => !after.includes(n)), reply);
    }
    if ("mainRect" in s) state.mainRect = s.mainRect ? normRect(s.mainRect, MAIN_RECT) : null;
    if ("pomoStyle" in s) state.pomoStyle = pomoView.STYLES.includes(s.pomoStyle) ? s.pomoStyle : null;
    if (state.views.pomo) placePomoView("", false);
    else {
      const pv = Object.keys(state.windows || {}).find((n) => state.windows[n].views.includes("pomo"));
      if (pv) placePomoView(pv, false);
    }
    if ("timing" in s) state.timing = s.timing && typeof s.timing === "object"
      ? Object.fromEntries(Object.keys(TIMING).filter((k) => typeof s.timing[k] === "number").map((k) => [k, Math.min(TIMING[k].max, Math.max(TIMING[k].min, s.timing[k]))])) : null;
    if ("reqMaxPerUser" in s) state.reqMaxPerUser = s.reqMaxPerUser ? Math.round(clampNum(s.reqMaxPerUser, 1, 20, 1)) : null;
    applyTheme();
    return true;
  }

  // The preset assigned to an OBS scene loads when that scene goes live.
  function sceneChanged(scene) {
    const want = state.scenePresets[scene];
    if (!want) return;
    const key = Object.keys(state.presets).find((n) => n.toLowerCase() === String(want).toLowerCase());
    if (!key) return;
    applySnapshot(state.presets[key].settings, () => {});
    changed();
    console.info(`faelyn-widget: scene "${scene}" → preset "${key}"`);
  }

  // !f-presets-scene [<scene> = <preset>] : assign (empty preset = remove), alone = the list.
  function scenePresetCommand(rest, reply) {
    const list = () => Object.entries(state.scenePresets).map(([s, p]) => `${s} → ${p}`).join(" · ");
    if (!rest) return reply(Object.keys(state.scenePresets).length ? "sceneList" : "sceneNone", { list: list() });
    const eq = rest.indexOf("=");
    const scene = (eq < 0 ? rest : rest.slice(0, eq)).trim().slice(0, 100);
    if (!scene) return reply("sceneUsage");
    if (eq < 0) return state.scenePresets[scene] ? reply("sceneSet", { scene, name: state.scenePresets[scene] }) : reply("sceneCleared", { scene });
    const want = presetName(rest.slice(eq + 1));
    if (!want) { delete state.scenePresets[scene]; changed(); return reply("sceneCleared", { scene }); }
    const key = Object.keys(state.presets).find((n) => n.toLowerCase() === want.toLowerCase());
    if (!key) return reply("presetNotFound", { name: want });
    if (!state.scenePresets[scene] && Object.keys(state.scenePresets).length >= 50) return reply("sceneUsage");
    state.scenePresets[scene] = key;
    changed();
    return reply("sceneSet", { scene, name: key });
  }

  function presetCommand(arg, reply) {
    const tokens = arg.split(/\s+/).filter(Boolean);
    const sub = tokens.length ? normArg(tokens[0]) : "list";
    if (sub === "sceneArg") return scenePresetCommand(arg.trim().slice(tokens[0].length).trim(), reply);
    const name = presetName(tokens.slice(1).join(" "));
    const names = Object.keys(state.presets);
    if (sub === "list" || !tokens.length) return reply(names.length ? "presetList" : "presetNone", { list: names.join(", ") });
    if (!name) return reply("presetUsage");
    const key = names.find((n) => n.toLowerCase() === name.toLowerCase());
    if (sub === "save") {
      if (!key && names.length >= PRESET_MAX) return reply("presetFull", { max: PRESET_MAX });
      if (key) delete state.presets[key];
      state.presets[name] = { saved: Date.now(), settings: snapshot() };
      changed();
      return reply("presetSaved", { name });
    }
    if (!key) return reply("presetNotFound", { name });
    if (sub === "load") {
      applySnapshot(state.presets[key].settings, reply);
      changed();
      return reply("presetLoaded", { name: key });
    }
    if (sub === "remove") {
      delete state.presets[key];
      for (const [s, p] of Object.entries(state.scenePresets)) if (p === key) delete state.scenePresets[s];
      changed();
      return reply("presetDeleted", { name: key });
    }
  }

  function presetImport(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { return "invalid"; }
    const incoming = data && data.faelynWidgetPresets && data.presets;
    if (!incoming || typeof incoming !== "object") return "invalid";
    let added = 0;
    for (const [n, p] of Object.entries(incoming)) {
      const name = presetName(n);
      if (!name || !p || typeof p.settings !== "object") continue;
      if (!state.presets[name] && Object.keys(state.presets).length >= PRESET_MAX) break;
      state.presets[name] = { saved: Number(p.saved) || Date.now(), settings: p.settings };
      added++;
    }
    changed();
    return added;
  }

  function layoutText(lang, L = state.layout, win = "") {
    const t = P(lang).ui;
    const places = Object.entries(L.assign).map(([v, k]) => ` · ${t[VIEW_LABELS[v]]} → ${k}`).join("");
    return { win: win ? ` (${win})` : "", count: L.count, dir: t[L.direction === "columns" ? "dirColumns" : "dirRows"], sizes: L.sizes.join(" / "), places };
  }

  // A word naming the main window ("main") or an extra one; other words (numbers, views, rows…) aren't names.
  const isMainWord = (w) => Object.values(LANGS).some((L) => ((L.args || {}).mainWin || []).includes(String(w).toLowerCase()));
  const windowArg = (w) => {
    const n = String(w || "").toLowerCase();
    if (isMainWord(n)) return "";
    return state.windows[n] && normArg(n) === n ? n : null;
  };

  // !f-layout-… [window]: the window name may come anywhere in the arguments; none = the main window.
  function layoutCommand(arg, lang, reply) {
    const tokens = arg.split(/\s+/).filter(Boolean);
    const wi = tokens.findIndex((t) => windowArg(t) !== null);
    const win = wi >= 0 ? windowArg(tokens.splice(wi, 1)[0]) : "";
    const target = win ? state.windows[win] : null;
    const L = target ? target.layout : state.layout;
    const first = tokens.length ? normArg(tokens[0]) : "";
    const show = () => reply("layoutShow", layoutText(lang, target ? target.layout : state.layout, win));
    if (!tokens.length) return show();
    if (/^\d+$/.test(tokens[0]) && tokens.length === 1) {
      L.count = Math.round(clampNum(tokens[0], 1, MAX_AREAS, L.count));
      L.sizes = normSizes([], L.count);
      for (const [v, k] of Object.entries(L.assign)) if (k > L.count) delete L.assign[v];
    } else if (first === "rows" || first === "columns") {
      L.direction = first;
    } else if (first === "sizes") {
      const nums = tokens.slice(1).map(Number);
      if (nums.length !== L.count || !nums.every((x) => x > 0)) return reply("layoutSizesUsage", { count: L.count });
      L.sizes = normSizes(nums, L.count);
    } else if (first === "reset") {
      if (target) target.layout = (cfgWindows()[win] || { layout: normLayout({}) }).layout;
      else state.layout = cfgLayout();
    } else if (VIEW_ARGS[first]) {
      const view = VIEW_ARGS[first];
      const where = tokens[1] || "auto";
      if (normArg(where) === "auto") delete L.assign[view];
      else {
        const k = parseInt(where, 10);
        if (!(k >= 1 && k <= L.count)) return reply("layoutBadArea", { count: L.count });
        L.assign[view] = k;
      }
    } else return;
    changed();
    return show();
  }

  const winViewsText = (w, lang) => {
    const t = P(lang).ui;
    return w.views.length ? w.views.map((v) => t[VIEW_LABELS[v]]).join(", ") : t.viewsNone;
  };

  // !f-windows-<action>: list | views <name> <view…>|none|+v|-v | title|pomo <name> on|off | remove <name> | reset.
  function windowsCommand(action, arg, lang, baseReply) {
    // Canvas mode: replies that speak of OBS sources have a canvas wording (<key>Canvas) where needed.
    const reply = (k, v) => baseReply(state.winMode === "canvas" && P(lang).messages[k + "Canvas"] ? k + "Canvas" : k, v);
    const W = state.windows;
    const toks = arg.split(/\s+/).filter(Boolean);
    const name = String(toks[0] || "").toLowerCase();
    const onOff = (b) => P(lang).args[b ? "on" : "off"][0];
    // The main window (overlay.html without ?window=) is always there: only its line of the pomodoro moves.
    if (isMainWord(name) && action === "background") return reply("windowMainBackground");
    if (isMainWord(name) && ["views", "title", "remove", "enable"].includes(action)) return reply("windowMainFixed");
    switch (action) {
      case "list": {
        const names = Object.keys(W);
        if (!names.length) return reply("windowsNone");
        return reply("windowsList", { list: names.map((n) => `${n}${winOn(W[n]) ? "" : " ⏸"} (${winViewsText(W[n], lang)})`).join(" · ") });
      }
      case "views": {
        if (!toks.length) return reply("windowViewsUsage");
        let w = W[name];
        if (toks.length === 1) return w ? reply("windowViews", { name, views: winViewsText(w, lang) }) : reply("windowViewsUsage");
        if (!w) {
          if (!WIN_NAME.test(name) || /^\d+$/.test(name) || normArg(name) !== name || isMainWord(name)) return reply("windowBadName", { name: toks[0] });
          if (Object.keys(W).length >= MAX_WINDOWS) return reply("windowsFull", { max: MAX_WINDOWS });
        }
        const rest = toks.slice(1);
        const diff = rest.every((x) => /^[+-]./.test(x));
        const set = new Set(diff && w ? w.views : []);
        for (const tok of rest) {
          const word = diff ? tok.slice(1) : tok;
          const a = normArg(word);
          if (a === "none") { set.clear(); continue; }
          const v = VIEW_ARGS[a];
          if (!v) return reply("windowViewsUsage");
          if (diff && tok[0] === "-") set.delete(v);
          else set.add(v);
        }
        if (!w) {
          w = W[name] = { views: [], layout: normLayout({}), title: false, rect: defaultRect(Object.keys(W).length) };
          obsSyncWindows([name], [], reply);
        }
        w.views = VIEW_ORDER.filter((v) => set.has(v));
        if (set.has("pomo")) placePomoView(name);
        changed();
        return reply("windowViews", { name, views: winViewsText(w, lang) });
      }
      // on|off: show the title; reset: back to the main title's text; anything else: this window's own text.
      case "title": {
        const w = W[name];
        if (!w) return reply("windowNotFound", { name: toks[0] || "?" });
        const rest = toks.slice(1).join(" ").trim();
        const opt = normArg(toks[1] || "");
        if (toks.length === 2 && (opt === "on" || opt === "off")) { w.title = opt === "on"; changed(); }
        else if (toks.length === 2 && opt === "reset") { w.titleText = ""; changed(); }
        else if (rest) { w.titleText = rest.slice(0, 60); w.title = true; changed(); }
        return w.titleText ? reply("windowTitleText", { name, title: w.titleText, state: onOff(w.title) }) : reply("windowTitle", { name, state: onOff(w.title) });
      }
      // The bar has one home: "on" moves it to this window, "off" sends it back to the main one.
      case "pomo": {
        const main = isMainWord(name);
        if (!main && !W[name]) return reply("windowNotFound", { name: toks[0] || "?" });
        const where = main ? "" : name;
        const opt = normArg(toks[1] || "");
        if (opt === "on") state.pomoWin = where;
        else if (opt === "off" && state.pomoWin === where) state.pomoWin = "";
        if (opt === "on" || opt === "off") changed();
        return reply("windowPomo", { name: main ? P(lang).args.mainWin[0] : name, state: onOff(state.pomoWin === where) });
      }
      // on|off: off = a fully transparent background (the main card: !f-settings-background 0).
      case "background": {
        const w = W[name];
        if (!w) return reply("windowNotFound", { name: toks[0] || "?" });
        const opt = normArg(toks[1] || "");
        if (opt === "on" || opt === "off") { w.background = opt === "on"; changed(); }
        return reply("windowBackground", { name, state: onOff(w.background !== false) });
      }
      // on|off: a disabled window keeps its settings and OBS source but shows nothing.
      case "enable": {
        const w = W[name];
        if (!w) return reply("windowNotFound", { name: toks[0] || "?" });
        const opt = normArg(toks[1] || "");
        if (opt === "on" || opt === "off") { w.enabled = opt === "on"; changed(); }
        return reply("windowEnabled", { name, state: onOff(winOn(w)) });
      }
      // sources | canvas: separate OBS sources, or every window drawn inside the main source. Alone: the mode.
      case "mode": {
        const opt = normArg(name);
        if (opt === "canvasArg" || opt === "sourcesArg") {
          const was = state.winMode;
          state.winMode = opt === "canvasArg" ? "canvas" : "sources";
          changed();
          // Canvas: the main source covers the OBS canvas (again, if asked twice). Sources: back as before, and
          // the windows' sources added if missing.
          if (state.winMode === "canvas") obsCanvasFit(reply);
          else if (was === "canvas") { obsCanvasRestore(reply); obsSyncWindows(Object.keys(W), [], reply); }
        }
        return reply(state.winMode === "canvas" ? "windowModeCanvas" : "windowModeSources");
      }
      // <name|main> x y [w h]: the box in % of the canvas (canvas mode). Without numbers: where it is.
      case "place": {
        const main = isMainWord(name);
        if (!toks.length) return reply("windowPlaceUsage");
        if (!main && !W[name]) return reply("windowNotFound", { name: toks[0] });
        const cur = main ? mainRect() : winRect(name);
        const nums = toks.slice(1).map((x) => Number(String(x).replace(/%$/, "").replace(",", ".")));
        const label = main ? P(lang).args.mainWin[0] : name;
        if (nums.length) {
          if ((nums.length !== 2 && nums.length !== 4) || !nums.every(Number.isFinite)) return reply("windowPlaceUsage");
          const r = normRect(nums.length === 2 ? { x: nums[0], y: nums[1], w: cur.w, h: cur.h } : { x: nums[0], y: nums[1], w: nums[2], h: nums[3] }, cur);
          if (main) state.mainRect = r;
          else W[name].rect = r;
          changed();
        }
        const r = main ? mainRect() : winRect(name);
        return reply(state.winMode === "canvas" ? "windowPlace" : "windowPlaceSources", { name: label, x: r.x, y: r.y, w: r.w, h: r.h });
      }
      // Adds the window's OBS source again (if it was deleted in OBS), or every window's without a name.
      case "obs": {
        const names = toks.length ? [name] : Object.keys(W);
        if (toks.length && !W[name]) return reply("windowNotFound", { name: toks[0] });
        if (state.winMode === "canvas") return reply("windowObsCanvas");
        if (!bridge || !bridge.isReady()) return reply("windowObsOff");
        obsSyncWindows(names, [], reply);
        return;
      }
      case "remove": {
        if (!W[name]) return reply("windowNotFound", { name: toks[0] || "?" });
        // The others keep their place on the canvas (a default place depends on the window's rank).
        for (const n of Object.keys(W)) if (!W[n].rect) W[n].rect = winRect(n);
        delete W[name];
        if (state.pomoWin === name) state.pomoWin = "";
        changed();
        obsSyncWindows([], [name], reply);
        return reply("windowRemoved", { name });
      }
      case "reset": {
        const before = Object.keys(W);
        state.windows = cfgWindows();
        state.pomoWin = cfgPomoWin();
        changed();
        const after = Object.keys(state.windows);
        obsSyncWindows(after.filter((n) => !before.includes(n)), before.filter((n) => !after.includes(n)), reply);
        return reply("windowsReset");
      }
    }
  }

  function renderTasks(root) {
    const users = Object.values(state.users).filter((u) => u.tasks.length);
    users.sort(userSort);
    for (const u of users) {
      const sec = document.createElement("section");
      sec.className = "user";
      const h = document.createElement("h2");
      h.textContent = u.name;
      if (u.color && !(cfg.colors && cfg.colors.userName)) h.style.color = u.color;
      const counter = document.createElement("span");
      counter.className = "count";
      counter.textContent = `${u.tasks.filter((t) => t.done).length}/${u.tasks.length}`;
      h.append(counter);
      const ol = document.createElement("ol");
      u.tasks.forEach((t, i) => {
        const li = document.createElement("li");
        if (t.done) li.className = "done";
        const box = document.createElement("span");
        box.className = "box";
        const num = document.createElement("span");
        num.className = "num";
        num.textContent = i + 1 + ".";
        const txt = document.createElement("span");
        txt.className = "text";
        txt.textContent = t.text;
        li.append(box, num, txt);
        ol.append(li);
      });
      sec.append(h, ol);
      root.append(sec);
    }
    return users.length;
  }

  window.addEventListener("resize", () => requestAnimationFrame(() => {
    fitLabels();
    const h = document.getElementById("title");
    if (h.classList.contains("fit")) fitTitle(h);
  }));

  function autoScroll() {
    const s = cfg.scroll || {};
    const speedNow = () => Math.max(1, Number(state.scrollSpeed || s.speed) || 25);
    const pauseMs = () => timing("pause") * 1000;
    const holdMs = () => timing("hold") * 1000;
    if (DEMO && params.get("start") === "bottom") {
      const a = areaAt(0);
      a.viewport.scrollTop = a.viewport.scrollHeight;
      Object.assign(a.sc, { pos: a.viewport.scrollTop || 1e6, dir: -1, toTop: false, pausedUntil: performance.now() + pauseMs() });
    }
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      for (const a of areas) {
        if (a.el.hidden) continue;
        const sc = a.sc;
        const vp = a.viewport;
        const max = vp.scrollHeight - vp.clientHeight;
        if (sc.toTop) Object.assign(sc, { toTop: false, pos: 0, dir: 1, pausedUntil: now + pauseMs(), shownAt: now, wentDown: false, signaled: false });
        if (max <= 0) {
          sc.pos = 0;
          sc.dir = 1;
          sc.wentDown = false;
          if (!sc.signaled && now - sc.shownAt >= holdMs()) {
            sc.signaled = areaCycleDone(a);
            if (!sc.signaled) sc.shownAt = now;
          }
        } else if (now >= sc.pausedUntil && !sc.signaled) {
          sc.pos += sc.dir * speedNow() * dt;
          if (sc.pos >= max) { sc.pos = max; sc.dir = -1; sc.wentDown = true; sc.pausedUntil = now + pauseMs(); }
          else if (sc.pos <= 0) {
            sc.pos = 0;
            sc.dir = 1;
            sc.pausedUntil = now + pauseMs();
            if (sc.wentDown && !sc.signaled) sc.signaled = areaCycleDone(a);
            sc.wentDown = false;
          }
        }
        sc.pos = Math.min(sc.pos, Math.max(0, max));
        vp.scrollTop = sc.pos;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function onPlaygroundMessage(ev) {
    const m = ev.data || {};
    if (m.fw === "chat" && m.user) {
      const u = m.user;
      handle({ id: "pg" + Date.now() + Math.random(), userId: u.id, login: u.login, name: u.name, color: u.color || "", follower: !!u.follower,
        badges: new Set(u.badges || []), text: String(m.text || "") }).catch((e) => console.error(e));
    } else if (m.fw === "panel") {
      runPanelCommand(m.cmd);
    } else if (m.fw === "hello") {
      schedulePanelState();
    } else if (m.fw === "presetImport") {
      window.parent.postMessage({ fw: "presetImported", reqId: m.reqId, result: presetImport(m.text) }, "*");
    } else if (m.fw === "notes") {
      notes.panelAction(m);
    } else if (m.fw === "inbox") {
      inboxAction(m);
    } else if (m.fw === "history") {
      window.parent.postMessage({ fw: "historyResult", reqId: m.reqId, items: historyQuery(m) }, "*");
    } else if (m.fw === "newstream") {
      liveStreamId = state.pgStream = "pg" + Date.now();
      liveStartedAt = state.pgStarted = Date.now();
      thanks.setStream(liveStreamId);
      changed();
    } else if (m.fw === "reset") {
      sessionStorage.removeItem(LIVE_KEY);
      sessionStorage.removeItem(PLAY_KEY);
      location.reload();
    }
  }

  function runDemo() {
    const people = [
      { userId: "1", login: "kalli_gator", name: "Kalli_gAtor", color: "#2ECC71", badges: new Set() },
      { userId: "2", login: "julichan", name: "julichan", color: "#9146FF", badges: new Set(["moderator"]) },
      { userId: "3", login: "mevdione", name: "Mevdione", color: "#FF7F50", badges: new Set(["subscriber"]) },
      { userId: "4", login: "azalia958", name: "Azalia958", color: "#1E90FF", badges: new Set(["vip"]) },
    ];
    if (state.views.challenges) challenges.seedSample(people, state.langs[0]);
    if (state.views.requests) requests.seedSample(people, state.langs[0]);
    if (state.views.notes) notes.seedSample(state.langs[0]);
    if (state.views.thanks) thanks.seedSample(people);
    if (state.views.chat) chatView.seedSample(people, state.langs[0]);
    render();
    const lines = {
      en: [
        [0, "!tasks-add Finish the overlay; Answer emails"],
        [1, "!tasks-add Study chapter 4"],
        [2, "!tasks-add Laundry; Read 20 pages"],
        [1, "!tasks-done"],
        [0, "!tasks-done 1"],
        [2, "!tasks-done 2"],
        [1, "!tasks-add Practice guitar"],
        [3, "!tasks-add Review flashcards; Write intro; Drink water"],
        [3, "!tasks-done 3"],
        [2, "!tasks-clean"],
        [3, "!tasks-done 1"],
        [0, "!tasks-add Reply to mods"],
      ],
      fr: [
        [0, "!taches-ajout Finir l'overlay; Répondre aux mails"],
        [1, "!taches-ajout Réviser le chapitre 4"],
        [2, "!taches-ajout Lessive; Lire 20 pages"],
        [1, "!taches-fait"],
        [0, "!taches-fait 1"],
        [2, "!taches-fait 2"],
        [1, "!taches-ajout Travailler la guitare"],
        [3, "!taches-ajout Revoir les fiches; Écrire l'intro; Boire de l'eau"],
        [3, "!taches-fait 3"],
        [2, "!taches-nettoyer"],
        [3, "!taches-fait 1"],
        [0, "!taches-ajout Répondre aux modos"],
      ],
    };
    const langOf = (p) => {
      const l = state.langs[p % state.langs.length];
      return lines[l] ? l : "en";
    };
    let script = lines.en.map(([p], k) => lines[langOf(p)][k]);
    if (params.has("long")) {
      people.push({ userId: "5", login: "longname", name: "SuperLongUserNameWithoutAnySpaces_2026", color: "#F1C40F", badges: new Set() });
      const fr = langOf(4) === "fr";
      script.push(fr
        ? [4, "!taches-ajout Écrire l'introduction de la dissertation d'histoire sur la révolution industrielle; aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa; https://example.com/un/tres/long/chemin/sans/espaces"]
        : [4, "!tasks-add Write the introduction of the history essay about the industrial revolution; aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa; https://example.com/a/very/long/path/without/spaces"]);
      script.push([4, fr ? "!taches-fait 2" : "!tasks-done 2"]);
    }
    script = [...script.slice(0, 10), ...script.slice(12)];
    if (state.views.challenges) {
      people.push({ userId: "0", login: "host", name: "host", color: "", badges: new Set(["broadcaster"]) });
      const host = people.length - 1;
      script.push(
        [host, "!challenges-points @azalia958 1 +3"],
        [host, "!challenges-points @mevdione 2 +25"],
        [host, "!challenges-points @kalli_gator 1 +30"],
        [host, "!challenges-points @julichan 3 +4"],
      );
    }
    let i = 0;
    const timer = setInterval(() => {
      if (i >= script.length) return clearInterval(timer);
      const [p, text] = script[i++];
      handle({ ...people[p], id: "demo" + i, text: text.replace(/^!/, PREFIX) });
    }, 1500);
  }

  async function startTwitch() {
    if (!cfg.clientId || !cfg.refreshToken) {
      setStatus("runSetup");
      return;
    }
    auth.refreshToken = initialRefreshToken();
    try {
      await refreshAccess();
      const res = await helix("GET", "users?login=" + encodeURIComponent(channel));
      if (!res.data.length) return setStatus("channelNotFound", { channel });
      auth.broadcasterId = res.data[0].id;
      channelName = res.data[0].display_name || channel;
      syncStreamCheck();
    } catch (e) {
      console.error(e);
      if (e.fatal) return authFailed(e);
      setStatus("retrying");
      return setTimeout(startTwitch, 30000);
    }
    socket = openSocket(EVENTSUB_URL, false);
  }

  async function start() {
    if (window.FAELYN_WIDGET_VERSION) console.info(`Faelyn Twitch Widget v${window.FAELYN_WIDGET_VERSION}${WINDOW ? ` (window ${WINDOW})` : ""}`);
    if (DEMO) {
      cfg.colors = { ...(cfg.colors || {}) };
      if (params.has("bg")) cfg.colors.background = "#" + params.get("bg");
      if (params.has("opacity")) cfg.colors.backgroundOpacity = Number(params.get("opacity"));
      if (params.has("blur")) document.documentElement.style.setProperty("--blur", (parseFloat(params.get("blur")) || 0) + "px");
      if (params.has("scene")) document.body.classList.add("scene");
      if (params.has("title")) cfg.title = params.get("title");
    }
    applyTheme();
    renderStatus();
    startLanguageRotation();
    setInterval(pomoTick, 250);
    startBridge();
    if (FOLLOWER) {
      if (PLAYGROUND || DEMO) channelName = params.get("channel") || "Kalli_gAtor";
      loadLive();
      render();
      renderStatus();
    } else if (PLAYGROUND) {
      if (params.has("lang")) state.langs = validLangs(params.get("lang"));
      liveStreamId = state.pgStream ||= "pg" + Date.now();
      liveStartedAt = state.pgStarted ||= Date.now();
      channelName = params.get("channel") || "Kalli_gAtor";
      window.addEventListener("message", onPlaygroundMessage);
      changed();
      window.parent.postMessage({ fw: "ready", prefix: PREFIX }, "*");
    } else if (DEMO) {
      const langs = params.has("lang") ? validLangs(params.get("lang")) : state.langs;
      const flag = (name, dflt) => (params.has(name) ? params.get(name) !== "0" : dflt);
      const pomo = { ...defaultPomo(), lang: langs[0] };
      const pm = params.get("pomo");
      if (pm) {
        Object.assign(pomo, { enabled: true, cycle: 2, cycles: 4, auto: true });
        if (pm === "done") pomo.phase = "done";
        else if (pm === "ready") pomo.phase = "idle";
        else {
          pomo.phase = pm === "break" ? "break" : "focus";
          const left = (pomo.phase === "focus" ? 18 * 60 + 42 : 3 * 60 + 10) * 1000;
          if (pm === "paused") { pomo.paused = true; pomo.remaining = left; }
          else pomo.endsAt = Date.now() + left;
        }
      }
      const vs = params.has("views") ? params.get("views").split(",") : ["tasks"];
      state = {
        seq: 0, langs, check: flag("check", state.check), strike: flag("strike", state.strike), cfgSig, pomo, users: {},
        views: { tasks: vs.includes("tasks"), challenges: vs.includes("challenges"), requests: vs.includes("requests"), thanks: vs.includes("thanks"), chat: vs.includes("chat"), notes: vs.includes("notes"), pomo: vs.includes("pomo") },
        requests: [], windows: {},
        groupBy: params.get("group") === "user" ? "user" : "challenge", challenges: [],
      };
      channelName = params.get("channel") || "Kalli_gAtor";
      if (params.has("live")) liveStartedAt = Date.now() - (1 * 3600 + 23 * 60 + 5) * 1000;
      if (params.has("areas")) state.layout = { ...cfgLayout(), count: Math.round(clampNum(params.get("areas"), 1, MAX_AREAS, 1)), sizes: normSizes((params.get("sizes") || "").split(",").map(Number), Math.round(clampNum(params.get("areas"), 1, MAX_AREAS, 1))), direction: params.get("dir") === "columns" ? "columns" : "rows", assign: {} };
      else state.layout = cfgLayout();
      if (params.has("view")) areaAt(0).slot = Math.max(0, VIEW_ORDER.filter((v) => vs.includes(v)).indexOf(params.get("view")));
      render();
      runDemo();
    } else if (!channel || channel === "yourchannel") {
      setStatus("setChannel");
      render();
      return;
    } else {
      save();
      publishLive();
      render();
      startTwitch();
    }
    autoScroll();
  }

  // A window following the main overlay's saved state (storage event, or relayed by the playground page).
  function followStorage(key) {
    if (key === STATE_KEY) {
      const s = load();
      if (!s.views || !s.layout || !s.pomo) return;
      state = s;
      state.windows ||= {};
      noData = false;
      document.body.classList.remove("waiting");
      applyBackground();
      render();
      renderStatus();
    } else if (key === LIVE_KEY) {
      loadLive();
      if (viewShown("chat")) render();
      else renderTitle();
    }
  }

  window.addEventListener("storage", (e) => {
    if (EMBED) return;
    if (FOLLOWER) {
      // Cleared (reset): the main overlay reloads and saves again; follow it.
      if (e.key === STATE_KEY && e.newValue === null) return setTimeout(() => location.reload(), 800);
      return followStorage(e.key);
    }
    if (e.key === STORE_KEY) { state = load(); render(); }
  });
  // In the playground, frames don't share session storage: the page relays the main overlay's saves. A window
  // drawn inside the main source (canvas mode) gets them from that overlay, its parent frame.
  if (FOLLOWER && (PLAYGROUND || EMBED)) {
    window.addEventListener("message", (ev) => {
      const m = ev.data || {};
      if (m.fw !== "follow" || (m.key !== STATE_KEY && m.key !== LIVE_KEY)) return;
      if (EMBED && ev.source !== window.parent) return;
      try { store().setItem(m.key, m.text); } catch (e) { return; }
      followStorage(m.key);
    });
  }
  if (EMBED) document.body.classList.add("embed", "waiting");
  // The canvas size goes to the control panel (its miniature keeps the same shape).
  if (!WINDOW) window.addEventListener("resize", () => schedulePanelState());

  start();
})();
