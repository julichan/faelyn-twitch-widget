window.FaelynWidgetThanks = (api) => {
  "use strict";

  const S = () => api.getState();
  const data = () => {
    const d = (S().thanks ||= { streamId: null, present: {}, counts: {} });
    d.kinds ||= {};
    return d;
  };

  function isSub(badges) {
    return badges.has("subscriber") || badges.has("founder");
  }

  function setStream(id) {
    const d = data();
    if (!id || id === d.streamId) return false;
    d.streamId = id;
    d.present = {};
    d.kinds = {};
    return true;
  }

  const isPresent = (id) => !!data().present[id];

  // kind: "sub" (checked from the chat badge) or "follower" (checked by the caller with Twitch).
  // Someone counts once per stream; a follower who subscribes during the stream moves to the subscribers.
  function markPresent(msg, liveId, kind = "sub") {
    if (!liveId || (kind === "sub" && !isSub(msg.badges))) return false;
    const d = data();
    setStream(liveId);
    if (d.present[msg.userId]) {
      if (kind !== "sub" || d.kinds[msg.userId] !== "follower") return false;
      d.kinds[msg.userId] = "sub";
      return true;
    }
    d.kinds[msg.userId] = kind;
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
    return c ? reply("thanksYou", { user: u.name, count: c.count }) : reply(api.followersOn() ? "thanksNoneFollowers" : "thanksNone");
  }

  const shown = (d, id) => d.counts[id] && !(api.isHost && api.isHost(id, d.counts[id].login));

  // Subscribers first, then followers; each person once, most loyal first.
  function render(root) {
    const d = data();
    const ids = Object.keys(d.present).filter((id) => shown(d, id));
    if (!ids.length) return 0;
    ids.sort((a, b) => d.counts[b].count - d.counts[a].count || d.present[a] - d.present[b]);
    const kindOf = (id) => (d.kinds[id] === "follower" ? "follower" : "sub");
    const groups = [["sub", "♥", "thanksSubs"], ["follower", "♡", "thanksFollowers"]]
      .map(([kind, mark, label]) => ({ mark, label, ids: ids.filter((id) => kindOf(id) === kind) }))
      .filter((g) => g.ids.length);
    const titled = groups.some((g) => g.label === "thanksFollowers");
    for (const g of groups) {
      const sec = document.createElement("section");
      sec.className = "user thanks";
      if (titled) {
        const h = document.createElement("h2");
        h.textContent = api.ui(g.label);
        sec.append(h);
      }
      const ol = document.createElement("ol");
      for (const id of g.ids) {
        const c = d.counts[id];
        const usr = S().users[id];
        const li = document.createElement("li");
        li.className = "score";
        const heart = document.createElement("span");
        heart.className = "num";
        heart.textContent = g.mark;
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
      }
      sec.append(ol);
      root.append(sec);
    }
    return 1;
  }

  function seedSample(people) {
    const counts = [12, 7, 3, 1];
    S().thanks = { streamId: "sample", present: {}, counts: {}, kinds: {} };
    const d = data();
    people.forEach((p, i) => {
      d.present[p.userId] = i + 1;
      d.kinds[p.userId] = i >= 2 ? "follower" : "sub";
      d.counts[p.userId] = { count: counts[i % counts.length], login: p.login, name: p.name, color: p.color };
    });
  }

  function summary() {
    const d = data();
    const ids = Object.keys(d.present).filter((id) => shown(d, id));
    const followers = ids.filter((id) => d.kinds[id] === "follower").length;
    return { present: ids.length - followers, followers, known: Object.keys(d.counts).filter((id) => shown(d, id)).length, streamId: d.streamId };
  }

  return { markPresent, isPresent, setStream, handle, render, seedSample, summary };
};
