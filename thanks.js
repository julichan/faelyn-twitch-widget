window.FaelynWidgetThanks = (api) => {
  "use strict";

  const S = () => api.getState();
  const data = () => (S().thanks ||= { streamId: null, present: {}, counts: {} });

  function isSub(badges) {
    return badges.has("subscriber") || badges.has("founder");
  }

  function setStream(id) {
    const d = data();
    if (!id || id === d.streamId) return false;
    d.streamId = id;
    d.present = {};
    return true;
  }

  function markPresent(msg, liveId) {
    if (!liveId || !isSub(msg.badges)) return false;
    const d = data();
    setStream(liveId);
    if (d.present[msg.userId]) return false;
    d.present[msg.userId] = Date.now();
    const c = (d.counts[msg.userId] ||= { count: 0 });
    c.count++;
    c.login = msg.login;
    c.name = msg.name || msg.login;
    c.color = msg.color || c.color || "";
    c.lastStream = liveId;
    return true;
  }

  function handle({ arg, role, u, reply }) {
    const d = data();
    const tokens = arg.split(/\s+/).filter(Boolean);
    const sub = tokens.length ? api.normArg(tokens[0]) : "";
    if (role.admin && sub === "clear" && tokens.length === 1) {
      S().thanks = { streamId: d.streamId, present: {}, counts: {} };
      api.changed();
      return reply("thanksCleared");
    }
    if (role.admin && sub === "remove" && tokens[1]) {
      const login = tokens[1].replace(/^@/, "").toLowerCase();
      const id = Object.keys(d.counts).find((k) => d.counts[k].login === login);
      if (!id) return reply("thanksNotFound", { name: login });
      delete d.counts[id];
      delete d.present[id];
      api.changed();
      return reply("thanksRemoved", { name: login });
    }
    const c = d.counts[u.id];
    return c ? reply("thanksYou", { user: u.name, count: c.count }) : reply("thanksNone");
  }

  function render(root) {
    const d = data();
    const ids = Object.keys(d.present).filter((id) => d.counts[id]);
    if (!ids.length) return 0;
    ids.sort((a, b) => d.counts[b].count - d.counts[a].count || d.present[a] - d.present[b]);
    const sec = document.createElement("section");
    sec.className = "user thanks";
    const ol = document.createElement("ol");
    ids.forEach((id) => {
      const c = d.counts[id];
      const usr = S().users[id];
      const li = document.createElement("li");
      li.className = "score";
      const heart = document.createElement("span");
      heart.className = "num";
      heart.textContent = "♥";
      const name = document.createElement("span");
      name.className = "text";
      name.textContent = (usr && usr.name) || c.name;
      const color = (usr && usr.color) || c.color;
      if (color && !api.fixedNameColor()) name.style.color = color;
      const pts = document.createElement("span");
      pts.className = "pts";
      pts.textContent = "×" + c.count;
      li.append(heart, name, pts);
      ol.append(li);
    });
    sec.append(ol);
    root.append(sec);
    return 1;
  }

  function seedSample(people) {
    const counts = [12, 7, 3, 1];
    S().thanks = { streamId: "sample", present: {}, counts: {} };
    const d = data();
    people.forEach((p, i) => {
      d.present[p.userId] = i + 1;
      d.counts[p.userId] = { count: counts[i % counts.length], login: p.login, name: p.name, color: p.color };
    });
  }

  function summary() {
    const d = data();
    return { present: Object.keys(d.present).length, known: Object.keys(d.counts).length, streamId: d.streamId };
  }

  return { markPresent, setStream, handle, render, seedSample, summary };
};
