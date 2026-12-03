window.FaelynWidgetRequests = (api) => {
  "use strict";

  const MAX_TOTAL = 20;
  const MAX_LEN = 100;
  const S = () => api.getState();
  const list = () => (S().requests ||= []);

  function byNumber(tok) {
    const n = parseInt(tok, 10);
    const l = list();
    return Number.isInteger(n) && n >= 1 && n <= l.length ? { r: l[n - 1], n } : null;
  }

  function nameOf(r) {
    const u = S().users[r.userId];
    return (u && u.name) || r.name || "?";
  }

  function afterRemoval() {
    if (!list().length) S().views.requests = false;
    api.changed();
  }

  function handle({ arg, role, u, reply, announce }) {
    const text = arg.trim();
    const tokens = text.split(/\s+/).filter(Boolean);
    const sub = tokens.length ? api.normArg(tokens[0]) : "";

    if (!role.admin && (sub === "reqDone" || sub === "reqRefuse") && tokens.length === 2 && /^\d+$/.test(tokens[1])) return;
    if (role.admin && (sub === "reqDone" || sub === "reqRefuse") && tokens.length === 2) {
      const f = byNumber(tokens[1]);
      if (!f) return reply("reqNotFound");
      list().splice(f.n - 1, 1);
      afterRemoval();
      return announce(sub === "reqDone" ? "reqDone" : "reqRefused", { n: f.n, user: nameOf(f.r), text: f.r.text });
    }
    if (role.admin && sub === "clear" && tokens.length === 1) {
      S().requests = [];
      afterRemoval();
      return reply("reqCleared");
    }
    if (!text) return;
    if (list().some((r) => r.userId === u.id)) return reply("reqLimitUser");
    if (list().length >= MAX_TOTAL) return reply("reqLimitAll");
    list().push({ userId: u.id, name: u.name, text: text.slice(0, MAX_LEN), at: Date.now() });
    S().views.requests = true;
    api.changed();
    return reply("reqSent", { n: list().length, text: text.slice(0, MAX_LEN) });
  }

  function cancel({ u, reply }) {
    const i = list().findIndex((r) => r.userId === u.id);
    if (i < 0) return reply("reqNoneToCancel");
    list().splice(i, 1);
    afterRemoval();
    return reply("reqCancelled");
  }

  function render(root) {
    if (!list().length) return 0;
    const sec = document.createElement("section");
    sec.className = "user requests";
    const ol = document.createElement("ol");
    list().forEach((r, i) => {
      const li = document.createElement("li");
      li.className = "score request";
      const num = document.createElement("span");
      num.className = "num";
      num.textContent = `${i + 1}.`;
      const txt = document.createElement("span");
      txt.className = "text";
      txt.textContent = r.text;
      const by = document.createElement("span");
      by.className = "by";
      by.textContent = nameOf(r);
      const usr = S().users[r.userId];
      if (usr && usr.color && !api.fixedNameColor()) by.style.color = usr.color;
      li.append(num, txt, by);
      ol.append(li);
    });
    sec.append(ol);
    root.append(sec);
    return 1;
  }

  function seedSample(people, lang) {
    const fr = lang === "fr";
    const texts = fr
      ? ["Chante le générique de fin !", "Montre ton chat 🐱", "Fais 10 pompes"]
      : ["Sing the ending theme!", "Show us your cat 🐱", "Do 10 pushups"];
    const st = S();
    st.requests = texts.map((text, i) => {
      const p = people[(i + 1) % people.length];
      if (!st.users[p.userId]) st.users[p.userId] = { id: p.userId, login: p.login, name: p.name, color: p.color, tasks: [], order: ++st.seq };
      return { userId: p.userId, name: p.name, text, at: Date.now() };
    });
  }

  return { handle, cancel, render, seedSample };
};
