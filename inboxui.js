window.FaelynInboxUI = (opts) => {
  "use strict";

  const T = {
    en: {
      all: "All", mention: "Mentions", question: "Questions", new: "New chatters", user: "Filter by user", unreadOnly: "Unread only",
      readAll: "Mark all read", clearRead: "Clear read", ping: "Ping", empty: "Nothing here", search: "Search", words: "Words",
      noResults: "No messages", hint: "Click a message to mark it read / unread.", historyHint: "Last messages of this session (not saved).",
      on: "On", off: "Off", inboxOff: "The inbox is off: nothing is collected. Turn it on to keep mentions and new chatters.",
      historyOff: "Chat history is off: nothing is kept. Turn it on to search recent messages.",
    },
    fr: {
      all: "Tout", mention: "Mentions", question: "Questions", new: "Nouveaux", user: "Filtrer par utilisateur", unreadOnly: "Non lus seulement",
      readAll: "Tout marquer lu", clearRead: "Retirer les lus", ping: "Son", empty: "Rien ici", search: "Chercher", words: "Mots",
      noResults: "Aucun message", hint: "Clique un message pour le marquer lu / non lu.", historyHint: "Derniers messages de la session (non sauvegardés).",
      on: "Activée", off: "Désactivée", inboxOff: "La boîte est désactivée : rien n'est collecté. Active-la pour garder mentions et nouveaux.",
      historyOff: "L'historique est désactivé : rien n'est gardé. Active-le pour chercher dans les messages récents.",
    },
  }[opts.lang === "fr" ? "fr" : "en"];
  const ICON = { mention: "📣", question: "❓", new: "🆕" };

  if (!document.getElementById("ib-style")) {
    const st = document.createElement("style");
    st.id = "ib-style";
    st.textContent = `
      .ib-row { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
      .ib-row input[type=text] { flex: 1 1 110px; min-width: 0; }
      .ib-list { display: flex; flex-direction: column; gap: 2px; max-height: 320px; overflow-y: auto; margin-top: 6px; }
      .ib-item { padding: 4px 6px; border-radius: 5px; background: #2a263a; cursor: pointer; border-left: 3px solid #9146ff; }
      .ib-item.read { opacity: .5; border-left-color: transparent; }
      .ib-item .ib-head { display: flex; gap: 6px; align-items: baseline; font-size: 12px; }
      .ib-item .ib-time { color: #8c87a6; font-variant-numeric: tabular-nums; }
      .ib-item .ib-name { font-weight: 700; }
      .ib-item .ib-tags { margin-left: auto; }
      .ib-item .ib-text { overflow-wrap: anywhere; font-size: 13px; }
      .ib-muted { color: #8c87a6; font-size: 12px; }
      .ib-hist { cursor: default; border-left-color: #4a4466; }
    `;
    document.head.append(st);
  }

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const time = (at) => new Date(at).toLocaleTimeString(opts.lang === "fr" ? "fr" : "en", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  let state = null;
  const known = new Set();
  let firstUpdate = true;
  let pingOn = true;
  try { pingOn = localStorage.getItem("faelyn-inbox-ping") !== "off"; } catch (e) { /* default */ }

  const ibox = opts.inboxEl;
  const switchRow = (cmd) => {
    const r = el("div", "ib-row");
    const b = el("button");
    const note = el("div", "ib-muted");
    r.append(b, note);
    let on = false;
    b.onclick = () => opts.send({ kind: "cmd", cmd: `${cmd} ${on ? "off" : "on"}` });
    return { row: r, set(v, offText) { on = v; b.textContent = v ? "● " + T.on : "○ " + T.off; b.style.opacity = v ? "1" : ".75"; note.textContent = v ? "" : offText; } };
  };
  const inboxSwitch = switchRow("settings-inbox");
  const inboxBody = el("div");
  ibox.append(inboxSwitch.row, inboxBody);
  const top = el("div", "ib-row");
  const filter = el("select");
  for (const k of ["all", "mention", "question", "new"]) filter.append(Object.assign(el("option", "", T[k]), { value: k }));
  const user = el("input");
  user.type = "text";
  user.placeholder = T.user;
  const unread = el("label", "ib-muted");
  const unreadBox = el("input");
  unreadBox.type = "checkbox";
  unread.append(unreadBox, document.createTextNode(" " + T.unreadOnly));
  top.append(filter, user, unread);
  const tools = el("div", "ib-row");
  const readAll = el("button", "", T.readAll);
  const clearRead = el("button", "", T.clearRead);
  const ping = el("button", "", "🔔 " + T.ping);
  tools.append(readAll, clearRead, ping);
  const list = el("div", "ib-list");
  inboxBody.append(top, tools, list, el("div", "ib-muted", T.hint));

  readAll.onclick = () => opts.send({ kind: "inbox", action: "readall" });
  clearRead.onclick = () => opts.send({ kind: "inbox", action: "clearread" });
  ping.onclick = () => {
    pingOn = !pingOn;
    try { localStorage.setItem("faelyn-inbox-ping", pingOn ? "on" : "off"); } catch (e) { /* ignore */ }
    showPing();
  };
  for (const c of [filter, unreadBox]) c.onchange = () => renderInbox();
  user.oninput = () => renderInbox();

  function showPing() {
    ping.style.opacity = pingOn ? "1" : ".5";
    ping.textContent = (pingOn ? "🔔 " : "🔕 ") + T.ping;
  }

  function beep() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = beep.ctx || (beep.ctx = new AC());
      const now = ctx.currentTime;
      [[880, 0], [1320, 0.12]].forEach(([f, d]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + d);
        g.gain.exponentialRampToValueAtTime(0.12, now + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.25);
        o.connect(g).connect(ctx.destination);
        o.start(now + d);
        o.stop(now + d + 0.3);
      });
    } catch (e) { /* no audio */ }
  }

  function matchesUser(m, q) {
    return !q || m.login.includes(q) || String(m.name).toLowerCase().includes(q);
  }

  function renderInbox() {
    if (!state) return;
    const f = filter.value;
    const q = user.value.trim().toLowerCase().replace(/^@/, "");
    const items = (state.inbox || []).filter((m) => (f === "all" || m.why.includes(f)) && matchesUser(m, q) && (!unreadBox.checked || !m.read));
    list.replaceChildren();
    if (!items.length) list.append(el("div", "ib-muted", T.empty));
    for (const m of items.slice().reverse()) {
      const it = el("div", "ib-item" + (m.read ? " read" : ""));
      const head = el("div", "ib-head");
      const name = el("span", "ib-name", m.name);
      if (m.color) name.style.color = m.color;
      head.append(el("span", "ib-time", time(m.at)), name, el("span", "ib-tags", m.why.map((w) => ICON[w] || "").join(" ")));
      it.append(head, el("div", "ib-text", m.text));
      it.onclick = () => opts.send({ kind: "inbox", action: "read", id: m.id });
      list.append(it);
    }
  }

  const hbox = opts.historyEl;
  let reqId = 0;
  let hResults = null;
  let historySwitch = null;
  let historyBody = null;
  if (hbox) {
    historySwitch = switchRow("settings-history");
    historyBody = el("div");
    hbox.append(historySwitch.row, historyBody);
    const row = el("div", "ib-row");
    const words = el("input");
    words.type = "text";
    words.placeholder = T.words;
    const huser = el("input");
    huser.type = "text";
    huser.placeholder = T.user;
    const go = el("button", "", T.search);
    row.append(words, huser, go);
    hResults = el("div", "ib-list");
    historyBody.append(row, hResults, el("div", "ib-muted", T.historyHint));
    let timer = 0;
    const search = () => opts.send({ kind: "history", reqId: ++reqId, text: words.value, user: huser.value });
    go.onclick = search;
    for (const i of [words, huser]) i.oninput = () => { clearTimeout(timer); timer = setTimeout(search, 300); };
  }

  showPing();

  return {
    update(s) {
      state = s;
      inboxSwitch.set(!!s.inboxOn, T.inboxOff);
      inboxBody.hidden = !s.inboxOn;
      if (historySwitch) { historySwitch.set(!!s.historyOn, T.historyOff); historyBody.hidden = !s.historyOn; }
      const items = s.inbox || [];
      let fresh = false;
      for (const m of items) {
        if (!known.has(m.id)) {
          known.add(m.id);
          if (!m.read && !firstUpdate) fresh = true;
        }
      }
      firstUpdate = false;
      if (fresh && pingOn && (!s.inboxOptions || s.inboxOptions.ping !== false)) beep();
      renderInbox();
      return items.filter((m) => !m.read).length;
    },
    historyResult(m) {
      if (!hResults || m.reqId !== reqId) return;
      hResults.replaceChildren();
      if (!m.items.length) hResults.append(el("div", "ib-muted", T.noResults));
      for (const x of m.items.slice().reverse()) {
        const it = el("div", "ib-item ib-hist");
        const head = el("div", "ib-head");
        const name = el("span", "ib-name", x.name);
        if (x.color) name.style.color = x.color;
        head.append(el("span", "ib-time", time(x.at)), name);
        it.append(head, el("div", "ib-text", x.text));
        hResults.append(it);
      }
    },
  };
};
