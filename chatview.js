window.FaelynWidgetChat = (api) => {
  "use strict";

  const MAX_KEEP = 30;
  let messages = [];

  function add(msg) {
    messages.push({
      id: msg.id, userId: msg.userId, name: msg.name || msg.login, color: msg.color || "",
      fragments: Array.isArray(msg.fragments) && msg.fragments.length ? msg.fragments : [{ type: "text", text: msg.text }],
    });
    if (messages.length > MAX_KEEP) messages = messages.slice(-MAX_KEEP);
  }

  function removeMessage(id) {
    const before = messages.length;
    messages = messages.filter((m) => m.id !== id);
    return messages.length !== before;
  }

  function removeUser(userId) {
    const before = messages.length;
    messages = messages.filter((m) => m.userId !== userId);
    return messages.length !== before;
  }

  function clear() {
    const had = messages.length > 0;
    messages = [];
    return had;
  }

  function render(root) {
    const shown = messages.slice(-api.count());
    if (!shown.length) return 0;
    const sec = document.createElement("section");
    sec.className = "user chatlog";
    const ol = document.createElement("ol");
    for (const m of shown) {
      const li = document.createElement("li");
      li.className = "chatline";
      const name = document.createElement("span");
      name.className = "chatname";
      name.textContent = m.name;
      if (m.color && !api.fixedNameColor()) name.style.color = m.color;
      const body = document.createElement("span");
      body.className = "chattext";
      for (const f of m.fragments) {
        if (f.type === "emote" && f.emote && /^[\w-]+$/.test(String(f.emote.id))) {
          const img = document.createElement("img");
          img.className = "emote";
          img.alt = f.text;
          img.src = `https://static-cdn.jtvnw.net/emoticons/v2/${f.emote.id}/default/dark/2.0`;
          body.append(img);
        } else {
          body.append(document.createTextNode(f.text || ""));
        }
      }
      li.append(name, body);
      ol.append(li);
    }
    sec.append(ol);
    root.append(sec);
    return 1;
  }

  function seedSample(people, lang) {
    const fr = lang === "fr";
    const lines = fr
      ? ["Coucou tout le monde !", "Bon courage pour les révisions 💪", "Quelqu'un fait aussi le chapitre 4 ?", "Moi ! On s'y met ensemble ?"]
      : ["Hi everyone!", "Good luck with the studying 💪", "Anyone else on chapter 4?", "Me! Let's do it together?"];
    messages = lines.map((text, i) => {
      const p = people[i % people.length];
      return { id: "s" + i, userId: p.userId, name: p.name, color: p.color, fragments: [{ type: "text", text }] };
    });
  }

  // Extra windows show the main overlay's lines (shared through storage).
  const exportAll = () => messages;
  function importAll(list) {
    messages = Array.isArray(list) ? list.filter((m) => m && Array.isArray(m.fragments)).slice(-MAX_KEEP) : [];
  }

  return { add, removeMessage, removeUser, clear, render, seedSample, exportAll, importAll, size: () => messages.length };
};
