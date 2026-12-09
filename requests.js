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

  // One action of !f-requests-<action>; rights are checked by the command catalog (commands.js).
  function run(action, { arg, u, reply, announce }) {
    const text = arg.trim();
    const tok = text.split(/\s+/)[0] || "";
    switch (action) {
      case "add": {
        if (!text) return;
        const max = api.maxPerUser();
        if (list().filter((r) => r.userId === u.id).length >= max) return reply(max === 1 ? "reqLimitUser" : "reqLimitUserN", { max });
        if (list().length >= MAX_TOTAL) return reply("reqLimitAll");
        list().push({ userId: u.id, name: u.name, text: text.slice(0, MAX_LEN), at: Date.now() });
        S().views.requests = true;
        api.changed();
        return reply("reqSent", { n: list().length, text: text.slice(0, MAX_LEN) });
      }
      case "list": {
        const mine = list().map((r, i) => ({ r, n: i + 1 })).filter((x) => x.r.userId === u.id);
        if (!mine.length) return reply("reqNoneToCancel");
        return reply("reqMine", { list: mine.map((x) => `${x.n}. ${x.r.text}`).join(" | ") });
      }
      // No number: withdraws the user's latest request. With one: that request, if it is theirs.
      case "remove": {
        let i = -1;
        if (/^\d+$/.test(tok)) {
          const f = byNumber(tok);
          if (!f || f.r.userId !== u.id) return reply("reqNotYours");
          i = f.n - 1;
        } else {
          for (let k = list().length - 1; k >= 0 && i < 0; k--) if (list()[k].userId === u.id) i = k;
        }
        if (i < 0) return reply("reqNoneToCancel");
        list().splice(i, 1);
        afterRemoval();
        return reply("reqCancelled");
      }
      case "done":
      case "refuse": {
        const f = byNumber(tok);
        if (!f) return reply("reqNotFound");
        list().splice(f.n - 1, 1);
        afterRemoval();
        return announce(action === "done" ? "reqDone" : "reqRefused", { n: f.n, user: nameOf(f.r), text: f.r.text });
      }
      case "clear":
        S().requests = [];
        afterRemoval();
        return reply("reqCleared");
      case "limit":
        if (/^\d+$/.test(tok)) {
          api.setMaxPerUser(Math.min(MAX_TOTAL, Math.max(1, parseInt(tok, 10))));
          api.changed();
        }
        return reply("reqLimitState", { max: api.maxPerUser() });
    }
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
      const body = document.createElement("div");
      body.className = "body";
      body.append(txt, by);
      li.append(num, body);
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

  return { run, render, seedSample };
};
