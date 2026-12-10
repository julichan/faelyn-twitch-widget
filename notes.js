// Notes view: named Markdown notes written by the streamer/admins (chat, control panel or config.features.js);
// one is shown at a time. Notes are stored as lines, so chat can edit them line by line.
window.FaelynWidgetNotes = (api) => {
  "use strict";

  const MAX_NOTES = 20;
  const MAX_LINES = 80;
  const MAX_LINE = 300;
  const MAX_NAME = 30;
  const S = () => api.getState();
  const data = () => (S().notes ||= { pages: {}, current: null });

  const cleanName = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
  const toLines = (text) => String(text || "").replace(/\r/g, "").split("\n").map((l) => l.slice(0, MAX_LINE)).slice(0, MAX_LINES);
  const keyOf = (name) => Object.keys(data().pages).find((k) => k.toLowerCase() === String(name).trim().toLowerCase()) || null;
  // In chat, a literal \n starts a new line (Twitch messages can't hold line breaks).
  const chatLines = (text) => text.split(/\\n|\n/).map((l) => l.trim().slice(0, MAX_LINE));

  // config.features.js notes: { show, pages: { name: "markdown" } } — loaded when it changes.
  function loadConfig(cfg) {
    const d = { pages: {}, current: null };
    for (const [name, text] of Object.entries((cfg && cfg.pages) || {}).slice(0, MAX_NOTES)) {
      const n = cleanName(name);
      if (n) d.pages[n] = toLines(text);
    }
    const names = Object.keys(d.pages);
    d.current = names.find((n) => n.toLowerCase() === String((cfg && cfg.show) || "").toLowerCase()) || names[0] || null;
    S().notes = d;
  }

  function current() {
    const d = data();
    if (d.current && !d.pages[d.current]) d.current = Object.keys(d.pages)[0] || null;
    return d.current;
  }

  function show(name) {
    const k = keyOf(name);
    if (!k) return false;
    data().current = k;
    return true;
  }

  // One action of !f-notes-<action>; rights are checked by the command catalog (commands.js).
  function run(action, { arg, reply }) {
    const d = data();
    const text = arg.trim();
    const cur = current();
    const needCur = () => (cur ? false : (reply(Object.keys(d.pages).length ? "notesNotFound" : "notesNone", { name: "" }), true));
    switch (action) {
      case "list": {
        const names = Object.keys(d.pages);
        if (!names.length) return reply("notesNone");
        return reply("notesList", { list: names.map((n) => (n === cur ? `▶ ${n}` : n)).join(", ") });
      }
      case "show": {
        if (!text) return run("list", { arg: "", reply });
        if (!show(text)) return reply("notesNotFound", { name: cleanName(text) });
        S().views.notes = true;
        api.changed();
        return reply("notesShown", { name: data().current });
      }
      case "new": {
        const name = cleanName(text);
        if (!name) return;
        if (keyOf(name)) return reply("notesExists", { name: keyOf(name) });
        if (Object.keys(d.pages).length >= MAX_NOTES) return reply("notesFull", { max: MAX_NOTES });
        d.pages[name] = [];
        d.current = name;
        api.changed();
        return reply("notesCreated", { name });
      }
      case "add":
      case "insert": {
        if (needCur()) return;
        const lines = d.pages[cur];
        let at = lines.length;
        let body = text;
        if (action === "insert") {
          const m = text.match(/^(\d+)\s+([\s\S]+)$/);
          if (!m) return reply("notesLineNotFound", { name: cur, n: "?" });
          at = Math.min(lines.length, Math.max(0, parseInt(m[1], 10) - 1));
          body = m[2];
        }
        if (!body) return;
        const add = chatLines(body);
        if (lines.length + add.length > MAX_LINES) return reply("notesTooLong", { name: cur, max: MAX_LINES });
        lines.splice(at, 0, ...add);
        api.changed();
        return reply("notesLineAdded", { name: cur, n: add.length > 1 ? `${at + 1}-${at + add.length}` : at + 1 });
      }
      case "edit": {
        if (needCur()) return;
        const m = text.match(/^(\d+)\s+([\s\S]+)$/);
        const i = m ? parseInt(m[1], 10) - 1 : -1;
        if (!m || i < 0 || i >= d.pages[cur].length) return reply("notesLineNotFound", { name: cur, n: m ? m[1] : "?" });
        d.pages[cur][i] = m[2].trim().slice(0, MAX_LINE);
        api.changed();
        return reply("notesLineEdited", { name: cur, n: i + 1 });
      }
      case "remove": {
        if (needCur()) return;
        const i = parseInt(text, 10) - 1;
        if (!(i >= 0 && i < d.pages[cur].length)) return reply("notesLineNotFound", { name: cur, n: text || "?" });
        d.pages[cur].splice(i, 1);
        api.changed();
        return reply("notesLineRemoved", { name: cur, n: i + 1 });
      }
      case "read": {
        const k = text ? keyOf(text) : cur;
        if (!k) return reply(text ? "notesNotFound" : "notesNone", { name: cleanName(text) });
        const lines = d.pages[k];
        if (!lines.length) return reply("notesEmpty", { name: k });
        return reply("notesRead", { name: k, list: lines.map((l, i) => `${i + 1}. ${l || "(—)"}`).join(" | ") });
      }
      case "clear": {
        if (needCur()) return;
        d.pages[cur] = [];
        api.changed();
        return reply("notesCleared", { name: cur });
      }
      case "rename": {
        if (needCur()) return;
        const name = cleanName(text);
        if (!name) return;
        const other = keyOf(name);
        if (other && other !== cur) return reply("notesExists", { name: other });
        renamePage(cur, name);
        api.changed();
        return reply("notesRenamed", { name });
      }
      case "delete": {
        const k = keyOf(text || cur || "");
        if (!k) return reply("notesNotFound", { name: cleanName(text) });
        delete d.pages[k];
        if (d.current === k) d.current = Object.keys(d.pages)[0] || null;
        if (!d.current) S().views.notes = false;
        api.changed();
        return reply("notesDeleted", { name: k });
      }
    }
  }

  // Keeps the notes' order when renaming.
  function renamePage(from, to) {
    const d = data();
    const pages = {};
    for (const [k, v] of Object.entries(d.pages)) pages[k === from ? to : k] = v;
    d.pages = pages;
    if (d.current === from) d.current = to;
  }

  // From the control panel: save (create or replace, optionally renamed), show, delete.
  function panelAction(m) {
    const d = data();
    const name = cleanName(m.name);
    if (!name) return;
    const k = keyOf(name);
    if (m.action === "save") {
      const newName = cleanName(m.newName) || name;
      const clash = keyOf(newName);
      if (!k) {
        if (clash || Object.keys(d.pages).length >= MAX_NOTES) return;
        d.pages[newName] = toLines(m.text);
        if (!d.current) d.current = newName;
      } else {
        if (clash && clash !== k) return;
        if (newName !== k) renamePage(k, newName);
        d.pages[newName] = toLines(m.text);
      }
    } else if (m.action === "show" && k) {
      d.current = k;
      S().views.notes = true;
    } else if (m.action === "delete" && k) {
      delete d.pages[k];
      if (d.current === k) d.current = Object.keys(d.pages)[0] || null;
      if (!d.current) S().views.notes = false;
    } else return;
    api.changed();
  }

  // ---- Markdown (a safe subset, built as DOM nodes; links show their text only) ----
  const INLINE = [
    { re: /`([^`]+)`/, tag: "code", raw: true },
    { re: /\*\*(.+?)\*\*/, tag: "strong" },
    { re: /__(.+?)__/, tag: "strong" },
    { re: /~~(.+?)~~/, tag: "s" },
    { re: /\*(?!\s)(.+?)\*/, tag: "em" },
    { re: /(?<![\w])_(?!\s)(.+?)_(?![\w])/, tag: "em" },
    { re: /\[([^\]]+)\]\(([^)\s]+)\)/, tag: "u" },
  ];

  function inline(text, parent) {
    let rest = text;
    while (rest) {
      let best = null;
      for (const p of INLINE) {
        const m = p.re.exec(rest);
        if (m && (!best || m.index < best.m.index)) best = { p, m };
      }
      if (!best) { parent.append(rest); return; }
      if (best.m.index) parent.append(rest.slice(0, best.m.index));
      const el = document.createElement(best.p.tag);
      if (best.p.raw) el.textContent = best.m[1];
      else inline(best.m[1], el);
      parent.append(el);
      rest = rest.slice(best.m.index + best.m[0].length);
    }
  }

  function renderMarkdown(lines, root) {
    let list = null;
    for (const raw of lines) {
      const line = raw.trimEnd();
      let m;
      const block = (tag, cls, text) => {
        list = null;
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text !== undefined) inline(text, el);
        root.append(el);
        return el;
      };
      const item = (kind, text, start) => {
        if (!list || list.tagName !== kind.toUpperCase()) {
          list = document.createElement(kind);
          list.className = "md-list";
          if (start && start !== 1) list.start = start;
          root.append(list);
        }
        const li = document.createElement("li");
        const task = /^\[([ xX])\]\s+(.*)$/.exec(text);
        if (task) {
          li.className = "md-task" + (task[1] === " " ? "" : " done");
          const box = document.createElement("span");
          box.className = "box";
          li.append(box);
          const t = document.createElement("span");
          inline(task[2], t);
          li.append(t);
        } else inline(text, li);
        list.append(li);
      };
      if (!line.trim()) block("div", "md-gap");
      else if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) block("div", "md-h" + m[1].length, m[2]);
      else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) block("hr", "md-hr");
      else if ((m = /^\s*[-*+]\s+(.*)$/.exec(line))) item("ul", m[1]);
      else if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(line))) item("ol", m[2], parseInt(m[1], 10));
      else if ((m = /^>\s?(.*)$/.exec(line))) block("div", "md-quote", m[1]);
      else block("div", "md-p", line);
    }
  }

  function render(root) {
    const cur = current();
    if (!cur || !data().pages[cur].some((l) => l.trim())) return 0;
    const sec = document.createElement("section");
    sec.className = "notes";
    renderMarkdown(data().pages[cur], sec);
    root.append(sec);
    return 1;
  }

  const label = () => current();

  function summary() {
    const d = data();
    return { current: current(), pages: Object.entries(d.pages).map(([name, lines]) => ({ name, text: lines.join("\n") })) };
  }

  function seedSample(lang) {
    const fr = lang === "fr";
    loadConfig({
      show: fr ? "règles" : "rules",
      pages: fr
        ? { "règles": "# Règles du chat\n- Sois **gentil** 💜\n- Pas de *spoilers*\n- [ ] Boire de l'eau\n- [x] Lancer le pomodoro\n> Bon stream !" }
        : { rules: "# Chat rules\n- Be **kind** 💜\n- No *spoilers*\n- [ ] Drink water\n- [x] Start the pomodoro\n> Have a good stream!" },
    });
  }

  return { run, panelAction, loadConfig, show, render, label, summary, seedSample };
};
