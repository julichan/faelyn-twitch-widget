window.FaelynWidgetChallenges = (api) => {
  "use strict";

  const COMMANDS = new Set(["mode", "challenge", "challenges", "join", "leave", "points"]);
  const MAX_CHALLENGES = 20;
  const MAX_NAME = 40;
  const MAX_POINTS = 999999;
  const S = () => api.getState();
  const list = () => (S().challenges ||= []);

  function byNumber(tok) {
    const n = parseInt(tok, 10);
    const l = list();
    return Number.isInteger(n) && n >= 1 && n <= l.length ? { c: l[n - 1], n } : null;
  }

  function splitTarget(tokens) {
    const i = tokens.findIndex((t) => t.startsWith("@"));
    if (i < 0) return { login: null, rest: tokens };
    return { login: tokens[i].slice(1).toLowerCase(), rest: tokens.filter((_, k) => k !== i) };
  }

  function rekey(oldId, newId) {
    for (const c of list()) {
      if (oldId in c.scores) { c.scores[newId] = c.scores[oldId]; delete c.scores[oldId]; }
      if (oldId in c.order) { c.order[newId] = c.order[oldId]; delete c.order[oldId]; }
    }
  }

  function enter(c, who) {
    if (!(who.id in c.scores)) {
      c.scores[who.id] = 0;
      c.order[who.id] = ++S().seq;
    }
  }

  function handle(cmd, { arg, role, u, reply, lang }) {
    const st = S();
    const tokens = arg.split(/\s+/).filter(Boolean);
    const onOff = (b) => api.P(lang).args[b ? "on" : "off"][0];

    switch (cmd) {
      case "mode": {
        if (!role.admin) return;
        const what = api.normArg(tokens[0] || "");
        const val = api.normArg(tokens[1] || "");
        const t = api.P(lang).ui;
        if (what === "group") {
          if (val !== "byUser" && val !== "challengesView") return;
          st.groupBy = val === "byUser" ? "user" : "challenge";
          api.changed();
          return reply("groupSet", { group: t[st.groupBy === "user" ? "groupUser" : "groupChallenge"] });
        }
        const key = { tasksView: "tasks", challengesView: "challenges", requestsView: "requests", thanksView: "thanks", chatView: "chat", notesView: "notes" }[what];
        if (!key) return;
        const num = tokens.slice(1).map(Number).find((n) => Number.isInteger(n) && n > 0);
        if (key === "chat" && num) {
          st.chatCount = Math.min(30, num);
          st.views.chat = val !== "off";
        } else st.views[key] = val === "on" ? true : val === "off" ? false : !st.views[key];
        api.changed();
        if (key === "chat") return reply("chatSet", { state: onOff(st.views.chat), count: api.chatCount() });
        return reply("viewsSet", { tasks: onOff(st.views.tasks), challenges: onOff(st.views.challenges), requests: onOff(!!st.views.requests), thanks: onOff(!!st.views.thanks) });
      }
      case "challenges": {
        if (!list().length) return reply("chNone");
        return reply("chList", { list: list().map((c, i) => `${i + 1}. ${c.name}`).join(" | ") });
      }
      case "challenge": {
        if (!role.admin) return;
        const sub = api.normArg(tokens[0] || "");
        const rest = tokens.slice(1);
        switch (sub) {
          case "add": {
            const name = rest.join(" ").slice(0, MAX_NAME).trim();
            if (!name) return;
            if (list().length >= MAX_CHALLENGES) return reply("chLimit", { max: MAX_CHALLENGES });
            list().push({ name, join: false, self: false, scores: {}, order: {} });
            api.changed();
            return reply("chAdded", { n: list().length, name });
          }
          case "remove": {
            const f = byNumber(rest[0]);
            if (!f) return reply("chNotFound");
            list().splice(f.n - 1, 1);
            api.changed();
            return reply("chRemoved", { n: f.n, name: f.c.name });
          }
          case "rename": {
            const f = byNumber(rest[0]);
            const name = rest.slice(1).join(" ").slice(0, MAX_NAME).trim();
            if (!f || !name) return reply("chNotFound");
            f.c.name = name;
            api.changed();
            return reply("chRenamed", { n: f.n, name });
          }
          case "joinFlag":
          case "selfFlag": {
            const f = byNumber(rest[0]);
            if (!f) return reply("chNotFound");
            const key = sub === "joinFlag" ? "join" : "self";
            const v = api.normArg(rest[1] || "");
            f.c[key] = v === "on" ? true : v === "off" ? false : !f.c[key];
            api.changed();
            return reply(key === "join" ? "chJoinState" : "chSelfState", { n: f.n, name: f.c.name, state: onOff(f.c[key]) });
          }
          case "clear": {
            st.challenges = [];
            api.changed();
            return reply("chCleared");
          }
        }
        return;
      }
      case "join":
      case "leave": {
        const t = splitTarget(tokens);
        const f = byNumber(t.rest[0]);
        if (!f) return reply("chNotFound");
        let who = u;
        if (t.login) {
          if (!role.admin) return;
          who = api.userByLogin(t.login);
        } else if (!role.admin && !f.c.join) {
          return reply("joinClosed", { n: f.n, name: f.c.name });
        }
        if (cmd === "join") enter(f.c, who);
        else { delete f.c.scores[who.id]; delete f.c.order[who.id]; }
        api.changed();
        return reply(cmd === "join" ? "joined" : "left", { user: who.name, n: f.n, name: f.c.name });
      }
      case "points": {
        const t = splitTarget(tokens);
        const f = byNumber(t.rest[0]);
        if (!f) return reply("chNotFound");
        const m = /^([+-]?)(\d{1,6})$/.exec(t.rest[1] || "");
        if (!m) return reply("pointsUsage");
        let who = u;
        if (t.login) {
          if (!role.admin) return;
          who = api.userByLogin(t.login);
        } else if (!role.admin && !f.c.self) {
          return reply("pointsClosed", { n: f.n, name: f.c.name });
        }
        enter(f.c, who);
        const cur = f.c.scores[who.id];
        const v = Number(m[2]);
        const next = m[1] === "+" ? cur + v : m[1] === "-" ? cur - v : v;
        f.c.scores[who.id] = Math.max(-MAX_POINTS, Math.min(MAX_POINTS, next));
        api.changed();
        return reply("pointsSet", { user: who.name, points: f.c.scores[who.id], n: f.n, name: f.c.name });
      }
    }
  }

  function row(numText, text, pts, color) {
    const li = document.createElement("li");
    li.className = "score";
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = numText;
    const txt = document.createElement("span");
    txt.className = "text";
    txt.textContent = text;
    if (color) txt.style.color = color;
    const p = document.createElement("span");
    p.className = "pts";
    p.textContent = String(pts);
    li.append(num, txt, p);
    return li;
  }

  function section(title, count, color, extraClass) {
    const sec = document.createElement("section");
    sec.className = "user" + (extraClass ? " " + extraClass : "");
    const h = document.createElement("h2");
    h.textContent = title;
    if (color) h.style.color = color;
    if (count !== null) {
      const c = document.createElement("span");
      c.className = "count";
      c.textContent = count;
      h.append(c);
    }
    const ol = document.createElement("ol");
    sec.append(h, ol);
    return { sec, ol };
  }

  function render(root) {
    const st = S();
    const users = st.users;
    const nameColor = (usr) => (api.fixedNameColor() ? "" : usr && usr.color) || "";
    let shown = 0;
    if (st.groupBy === "user") {
      const people = Object.values(users).filter((usr) => list().some((c) => usr.id in c.scores));
      people.sort(api.userSort);
      for (const usr of people) {
        const total = list().reduce((s, c) => s + (c.scores[usr.id] || 0), 0);
        const { sec, ol } = section(usr.name, String(total), nameColor(usr));
        list().forEach((c, i) => {
          if (usr.id in c.scores) ol.append(row(`${i + 1}.`, c.name, c.scores[usr.id], ""));
        });
        root.append(sec);
        shown++;
      }
    } else {
      list().forEach((c, i) => {
        const { sec, ol } = section(`${i + 1}. ${c.name}`, null, "", "challenge");
        const ids = Object.keys(c.scores).filter((id) => users[id]);
        ids.sort((a, b) => c.scores[b] - c.scores[a] || (c.order[a] || 0) - (c.order[b] || 0));
        if (!ids.length) {
          const li = document.createElement("li");
          li.className = "nobody";
          li.textContent = api.ui("nobody");
          ol.append(li);
        }
        ids.forEach((id, r) => ol.append(row(`${r + 1}.`, users[id].name, c.scores[id], nameColor(users[id]))));
        root.append(sec);
        shown++;
      });
    }
    return shown;
  }

  function seedSample(people, lang) {
    const fr = lang === "fr";
    const names = fr ? ["Pompes", "Pages lues", "Verres d'eau"] : ["Pushups", "Pages read", "Glasses of water"];
    const pts = [[20, 35, 0, 42], [12, 48, 30, null], [3, null, 5, 6]];
    const st = S();
    for (const p of people) {
      if (!st.users[p.userId]) st.users[p.userId] = { id: p.userId, login: p.login, name: p.name, color: p.color, tasks: [], order: ++st.seq };
    }
    st.challenges = names.map((name, k) => {
      const c = { name, join: k !== 2, self: k === 2, scores: {}, order: {} };
      pts[k].forEach((v, i) => { if (v !== null && people[i]) { c.scores[people[i].userId] = v; c.order[people[i].userId] = i; } });
      return c;
    });
  }

  return { commands: COMMANDS, handle, render, rekey, seedSample };
};
