(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  let prefix = String(cfg.commandPrefix || "!f-");

  const USERS = {
    streamer: { id: "1", login: "kalli_gator", name: "Kalli_gAtor", color: "#2ECC71", badges: ["broadcaster"], label: "Streamer" },
    mod: { id: "2", login: "julichan", name: "julichan", color: "#9146FF", badges: ["moderator"], label: "Moderator" },
    sub: { id: "3", login: "mevdione", name: "Mevdione", color: "#FF7F50", badges: ["subscriber"], label: "Subscriber" },
    vip: { id: "4", login: "azalia958", name: "Azalia958", color: "#1E90FF", badges: ["vip"], label: "VIP" },
    viewer: { id: "5", login: "lurky_lou", name: "Lurky_Lou", color: "#F1C40F", badges: [], label: "Viewer" },
  };
  let current = "viewer";

  const QUICK = {
    en: [
      ["Views", [
        ["Tasks view", "streamer", "!mode tasks on", "!mode tasks off"],
        ["Challenges view", "streamer", "!mode challenges on", "!mode challenges off"],
        ["Requests view", "streamer", "!mode requests on", "!mode requests off"],
        ["Thanks view", "streamer", "!mode thanks on", "!mode thanks off"],
        ["Chat view", "streamer", "!mode chat on", "!mode chat off"],
        ["Chat: last 3 / last 8", "streamer", "!mode chat 3", "!mode chat 8", "3", "8"],
        ["Areas: 2 / 1", "streamer", "!layout 2", "!layout 1", "2", "1"],
        ["Areas stacked / side by side", "streamer", "!layout rows", "!layout columns", "Stacked", "Side"],
        ["Chat always in area 2", "streamer", "!layout chat 2", "!layout chat auto", "Area 2", "Auto"],
        ["Group challenges by user", "streamer", "!mode group users", "!mode group challenges", "By user", "By challenge"],
        ["Title", "streamer", "!title Study with me", "!title off", "Set", "Default"],
        ["Title from config", "streamer", "!title reset"],
      ]],
      ["Tasks", [
        ["Add two tasks", "viewer", "!task Read chapter 3; Drink water"], ["Add a task", "sub", "!task Finish my essay"],
        ["Task 1 done", "viewer", "!done 1", "!undo 1", "Done", "Undo"], ["My tasks", "viewer", "!mytasks"],
        ["Clean my finished", "viewer", "!cleanup"],
        ["Checkmark", "mod", "!taskstyle check on", "!taskstyle check off"],
        ["Strikethrough", "mod", "!taskstyle strike on", "!taskstyle strike off"],
        ["Reset all tasks", "mod", "!resetall"],
      ]],
      ["Challenges", [
        ["Create “Pushups”", "streamer", "!challenge add Pushups"],
        ["Viewers can join 1", "streamer", "!challenge join 1 on", "!challenge join 1 off"],
        ["Viewers score themselves in 1", "streamer", "!challenge selfpoints 1 on", "!challenge selfpoints 1 off"],
        ["Join challenge 1", "viewer", "!join 1", "!leave 1", "Join", "Leave"],
        ["Mevdione in challenge 1", "streamer", "!points @mevdione 1 +5", "!points @mevdione 1 -5", "+5", "−5"],
        ["My points in 1", "viewer", "!points 1 +3", "!points 1 -3", "+3", "−3"],
        ["Remove challenge 1", "streamer", "!challenge remove 1"],
      ]],
      ["Requests", [
        ["Send a request", "viewer", "!request Sing the ending theme!", "!request cancel", "Send", "Cancel"],
        ["Another request", "sub", "!request Show us your cat", "!request cancel", "Send", "Cancel"],
        ["Request 1", "streamer", "!request done 1", "!request refuse 1", "Done ✅", "Refuse ❌"],
        ["Clear all requests", "streamer", "!request clear"],
      ]],
      ["Pomodoro", [
        ["Pomodoro shown", "streamer", "!pomo on", "!pomo off"],
        ["Session 12 s / 6 s × 3", "streamer", "!pomo start 0.2 0.1 3", "!pomo stop", "Start", "Stop"],
        ["Timer", "streamer", "!pomo pause", "!pomo resume", "Pause", "Resume"],
        ["Auto mode", "streamer", "!pomo auto on", "!pomo auto off"],
        ["Skip phase", "streamer", "!pomo skip"],
      ]],
      ["Reactions, thanks & help", [
        ["Reactions (title + sounds)", "mod", "!reactions on", "!reactions off"],
        ["Reaction sounds only", "mod", "!sounds on", "!sounds off"],
        ["Smileys from chat", "mod", "!smileys only", "!smileys off", "Smiley-only msgs", "Off"],
        ["Smileys anywhere in a message", "mod", "!smileys any"],
        ["Streamer mentions", "mod", "!mentions on", "!mentions off"],
        ["Tag the streamer", "sub", "@Kalli_gAtor hello!"], ["Ask a question", "vip", "do you take breaks every hour?"], ["Tag the streamer × 3 people", ["viewer", "sub", "vip"], "hey @Kalli_gAtor 👋"],
        ["Send 😂😂", "sub", "😂😂"], ["Send “nice one 👏”", "vip", "nice one 👏"],
        ["Ghost bouh", "viewer", "!bouh"], ["Laugh", "viewer", "!laugh"], ["Applause", "viewer", "!applaud"],
        ["Laugh × 3 people (sound)", ["viewer", "sub", "vip"], "!laugh"], ["Applause × 3 people (sound)", ["viewer", "sub", "vip"], "!applaud"],
        ["Ghost bouh × 3 people (sound)", ["viewer", "sub", "vip"], "!bouh"],
        ["My thanks count", "sub", "!thanks"], ["Reset thanks counts", "streamer", "!thanks clear"],
        ["Help (viewer)", "viewer", "!help"], ["Help (streamer)", "streamer", "!help"],
        ["Say hi (chat view)", "sub", "Hi everyone! Kappa"], ["Chat a bit (chat view)", "vip", "Good luck with the studying 💪"],
      ]],
    ],
    fr: [
      ["Vues", [
        ["Vue tâches", "streamer", "!mode taches oui", "!mode taches non"],
        ["Vue défis", "streamer", "!mode defis oui", "!mode defis non"],
        ["Vue demandes", "streamer", "!mode demandes oui", "!mode demandes non"],
        ["Vue merci", "streamer", "!mode merci oui", "!mode merci non"],
        ["Vue chat", "streamer", "!mode chat oui", "!mode chat non"],
        ["Chat : 3 / 8 derniers", "streamer", "!mode chat 3", "!mode chat 8", "3", "8"],
        ["Zones : 2 / 1", "streamer", "!disposition 2", "!disposition 1", "2", "1"],
        ["Zones empilées / côte à côte", "streamer", "!disposition lignes", "!disposition colonnes", "Empilées", "Côte"],
        ["Chat toujours en zone 2", "streamer", "!disposition chat 2", "!disposition chat auto", "Zone 2", "Auto"],
        ["Grouper les défis", "streamer", "!mode groupe utilisateurs", "!mode groupe defis", "Par utilisateur", "Par défi"],
        ["Titre", "streamer", "!titre Révisions du soir", "!titre non", "Mettre", "Par défaut"],
        ["Titre de config", "streamer", "!titre défaut"],
      ]],
      ["Tâches", [
        ["Ajouter deux tâches", "viewer", "!tache Lire le chapitre 3; Boire de l'eau"], ["Ajouter une tâche", "sub", "!tache Finir ma dissert"],
        ["Tâche 1", "viewer", "!fait 1", "!rouvrir 1", "Faite", "Rouvrir"], ["Mes tâches", "viewer", "!mestaches"],
        ["Retirer mes finies", "viewer", "!nettoyer"],
        ["Coche", "mod", "!styletache coche oui", "!styletache coche non"],
        ["Barré", "mod", "!styletache barre oui", "!styletache barre non"],
        ["Vider toutes les tâches", "mod", "!toutreset"],
      ]],
      ["Défis", [
        ["Créer « Pompes »", "streamer", "!defi ajout Pompes"],
        ["Inscription au défi 1", "streamer", "!defi inscription 1 oui", "!defi inscription 1 non"],
        ["Auto-points au défi 1", "streamer", "!defi autopoints 1 oui", "!defi autopoints 1 non"],
        ["Défi 1", "viewer", "!rejoindre 1", "!quitter 1", "Rejoindre", "Quitter"],
        ["Mevdione au défi 1", "streamer", "!points @mevdione 1 +5", "!points @mevdione 1 -5", "+5", "−5"],
        ["Mes points au défi 1", "viewer", "!points 1 +3", "!points 1 -3", "+3", "−3"],
        ["Supprimer le défi 1", "streamer", "!defi suppr 1"],
      ]],
      ["Demandes", [
        ["Envoyer une demande", "viewer", "!demande Chante le générique !", "!demande annuler", "Envoyer", "Annuler"],
        ["Autre demande", "sub", "!demande Montre ton chat", "!demande annuler", "Envoyer", "Annuler"],
        ["Demande 1", "streamer", "!demande fait 1", "!demande refus 1", "Faite ✅", "Refusée ❌"],
        ["Retirer toutes les demandes", "streamer", "!demande vider"],
      ]],
      ["Pomodoro", [
        ["Pomodoro affiché", "streamer", "!pomo oui", "!pomo non"],
        ["Session 12 s / 6 s × 3", "streamer", "!pomo demarrer 0.2 0.1 3", "!pomo arret", "Démarrer", "Arrêter"],
        ["Minuteur", "streamer", "!pomo pause", "!pomo reprendre", "Pause", "Reprendre"],
        ["Mode auto", "streamer", "!pomo auto oui", "!pomo auto non"],
        ["Passer la phase", "streamer", "!pomo passer"],
      ]],
      ["Réactions, merci & aide", [
        ["Réactions (titre + sons)", "mod", "!reactions oui", "!reactions non"],
        ["Sons des réactions seulement", "mod", "!sons oui", "!sons non"],
        ["Smileys du chat", "mod", "!smileys seuls", "!smileys non", "Smileys seuls", "Non"],
        ["Smileys dans tout message", "mod", "!smileys tout"],
        ["Mentions du streamer", "mod", "!mentions oui", "!mentions non"],
        ["Mentionner le streamer", "sub", "@Kalli_gAtor coucou !"], ["Poser une question", "vip", "tu fais des pauses toutes les heures ?"], ["Mentionner × 3 personnes", ["viewer", "sub", "vip"], "coucou @Kalli_gAtor 👋"],
        ["Envoyer 😂😂", "sub", "😂😂"], ["Envoyer « bien joué 👏 »", "vip", "bien joué 👏"],
        ["Bouh fantôme", "viewer", "!bouh"], ["Rire", "viewer", "!rire"], ["Applaudir", "viewer", "!applaudir"],
        ["Rire × 3 personnes (son)", ["viewer", "sub", "vip"], "!rire"], ["Applaudir × 3 personnes (son)", ["viewer", "sub", "vip"], "!applaudir"],
        ["Bouh fantôme × 3 personnes (son)", ["viewer", "sub", "vip"], "!bouh"],
        ["Mon compteur merci", "sub", "!merci"], ["Remettre les compteurs merci à zéro", "streamer", "!merci vider"],
        ["Aide (viewer)", "viewer", "!aide"], ["Aide (streamer)", "streamer", "!aide"],
        ["Dire bonjour (vue chat)", "sub", "Coucou tout le monde !"], ["Discuter (vue chat)", "vip", "Bon courage pour les révisions 💪"],
      ]],
    ],
  };

  const opts = { lang: "en,fr", opacity: "0.78", scene: "stripes", w: 380, h: 600 };
  try { Object.assign(opts, JSON.parse(sessionStorage.getItem("faelyn-playground-opts") || "{}")); } catch (e) { /* defaults */ }

  function frameUrl() {
    const q = new URLSearchParams({ playground: "", lang: opts.lang, opacity: opts.opacity });
    if (opts.scene === "stripes") { q.set("scene", ""); q.set("blur", "8"); }
    return "overlay.html?" + q.toString().replace(/=(&|$)/g, "$1");
  }

  function loadFrame() {
    $("overlay").src = frameUrl();
    applySize(opts.w, opts.h);
    try { sessionStorage.setItem("faelyn-playground-opts", JSON.stringify(opts)); } catch (e) { /* ignore */ }
  }

  function badge(b) {
    const s = document.createElement("span");
    s.className = "badge b-" + b;
    s.textContent = { broadcaster: "LIVE", moderator: "MOD", vip: "VIP", subscriber: "SUB" }[b] || b;
    return s;
  }

  function log(kind, who, text, color) {
    const line = document.createElement("div");
    line.className = "line " + kind;
    if (who) {
      if (who.badges) who.badges.forEach((b) => line.append(badge(b)));
      const w = document.createElement("span");
      w.className = "who";
      w.textContent = (who.name || who) + ": ";
      if (color) w.style.color = color;
      line.append(w);
    }
    line.append(document.createTextNode(text));
    const box = $("log");
    box.append(line);
    box.scrollTop = box.scrollHeight;
  }

  function sendAs(key, text, typed) {
    const u = USERS[key];
    const t = typed ? text : text.replace(/^!/, prefix);
    log("user", u, t, u.color);
    $("overlay").contentWindow.postMessage({ fw: "chat", user: u, text: t }, "*");
  }

  function renderUsers() {
    const box = $("users");
    box.replaceChildren();
    for (const [key, u] of Object.entries(USERS)) {
      const b = document.createElement("button");
      b.className = key === current ? "on" : "";
      u.badges.forEach((x) => b.append(badge(x)));
      b.append(document.createTextNode(`${u.name} (${u.label})`));
      b.onclick = () => { current = key; renderUsers(); $("msg").focus(); };
      box.append(b);
    }
  }

  function renderQuick() {
    const fr = !opts.lang.split(",").includes("en");
    const groups = QUICK[fr ? "fr" : "en"];
    const box = $("quick");
    box.replaceChildren();
    const cmdText = (who, cmd) => `${[].concat(who).map((w) => USERS[w].name).join(" + ")}: ${cmd.replace(/^!/, prefix)}`;
    for (const [title, items] of groups) {
      box.append(Object.assign(document.createElement("h3"), { textContent: title }));
      for (const [label, who, cmd, offCmd, onLabel, offLabel] of items) {
        if (!offCmd) {
          const b = document.createElement("button");
          b.textContent = label;
          const small = document.createElement("small");
          small.textContent = cmdText(who, cmd);
          b.append(small);
          b.onclick = () => [].concat(who).forEach((w, i) => setTimeout(() => sendAs(w, cmd), i * 150));
          box.append(b);
          continue;
        }
        const card = document.createElement("div");
        card.className = "pair";
        const name = document.createElement("span");
        name.className = "label";
        name.textContent = label;
        const on = document.createElement("button");
        on.textContent = onLabel || (fr ? "Activer" : "On");
        on.title = cmdText(who, cmd);
        on.onclick = () => sendAs(who, cmd);
        const off = document.createElement("button");
        off.textContent = offLabel || (fr ? "Désactiver" : "Off");
        off.title = cmdText(who, offCmd);
        off.onclick = () => sendAs(who, offCmd);
        const small = document.createElement("small");
        small.textContent = USERS[who].name;
        card.append(name, small, on, off);
        box.append(card);
      }
    }
  }

  window.addEventListener("message", (ev) => {
    const m = ev.data || {};
    if (m.fw === "ready") {
      prefix = m.prefix || prefix;
      $("msg").placeholder = `Type a message or a command, e.g. ${prefix}help`;
      renderQuick();
    } else if (m.fw === "state") {
      if (layoutEditor) layoutEditor.update(m.state);
      if (presetUI) presetUI.update(m.state);
      if (inboxUI) { const n = inboxUI.update(m.state); $("inboxCount").textContent = n ? n + " unread" : ""; }
    } else if (m.fw === "presetImported") {
      if (presetUI) presetUI.imported(m);
    } else if (m.fw === "historyResult") {
      if (inboxUI) inboxUI.historyResult(m);
    } else if (m.fw === "reply") {
      log("bot", { name: "Bot" }, (m.threaded ? "↳ " : "") + m.text);
    }
  });

  $("go").onclick = () => {
    const text = $("msg").value.trim();
    if (!text) return;
    sendAs(current, text, true);
    $("msg").value = "";
  };
  $("msg").onkeydown = (e) => { if (e.key === "Enter") $("go").click(); };
  $("lang").value = opts.lang;
  $("opacity").value = opts.opacity;
  $("scene").value = opts.scene;
  $("lang").onchange = (e) => { opts.lang = e.target.value; loadFrame(); renderQuick(); log("sys", null, "Language changed (the overlay reloads, its content is kept)."); };
  $("opacity").onchange = (e) => { opts.opacity = e.target.value; loadFrame(); };
  $("scene").onchange = (e) => { opts.scene = e.target.value; loadFrame(); };
  function saveOpts() {
    try { sessionStorage.setItem("faelyn-playground-opts", JSON.stringify(opts)); } catch (e) { /* ignore */ }
  }
  function applySize(w, h) {
    opts.w = Math.max(160, Math.min(1920, Math.round(Number(w) || 380)));
    opts.h = Math.max(80, Math.min(1080, Math.round(Number(h) || 600)));
    const box = $("frameBox");
    box.style.width = opts.w + "px";
    box.style.height = opts.h + "px";
    if (document.activeElement !== $("cardW")) $("cardW").value = opts.w;
    if (document.activeElement !== $("cardH")) $("cardH").value = opts.h;
    saveOpts();
  }
  $("cardW").onchange = () => applySize($("cardW").value, opts.h);
  $("cardH").onchange = () => applySize(opts.w, $("cardH").value);
  $("preset").onchange = (e) => {
    const [w, h] = e.target.value.split("x");
    if (w && h) applySize(w, h);
    e.target.value = "";
  };
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const box = $("frameBox");
      const w = Math.round(box.clientWidth);
      const h = Math.round(box.clientHeight);
      if (w && h && (w !== opts.w || h !== opts.h)) {
        opts.w = w;
        opts.h = h;
        if (document.activeElement !== $("cardW")) $("cardW").value = w;
        if (document.activeElement !== $("cardH")) $("cardH").value = h;
        saveOpts();
      }
    }).observe($("frameBox"));
  }
  $("newStream").onclick = () => { $("overlay").contentWindow.postMessage({ fw: "newstream" }, "*"); log("sys", null, "A new stream starts: subscribers can be counted again for the Thanks view."); };
  $("reset").onclick = () => { $("overlay").contentWindow.postMessage({ fw: "reset" }, "*"); $("log").replaceChildren(); log("sys", null, "Everything reset."); };

  const inboxUI = window.FaelynInboxUI
    ? window.FaelynInboxUI({
      lang: opts.lang.split(",").includes("en") ? "en" : "fr", inboxEl: $("inboxBox"), historyEl: $("historyBox"),
      send: (m) => {
        if (m.kind === "cmd") { log("sys", null, `${prefix}${m.cmd}`); return $("overlay").contentWindow.postMessage({ fw: "panel", cmd: m.cmd }, "*"); }
        $("overlay").contentWindow.postMessage({ ...m, fw: m.kind }, "*");
      },
    })
    : null;
  const presetUI = window.FaelynPresetUI
    ? window.FaelynPresetUI({
      lang: opts.lang.split(",").includes("en") ? "en" : "fr", container: $("presetBox"),
      send: (m) => {
        if (m.kind === "cmd") { log("sys", null, `Preset: ${prefix}${m.cmd}`); return $("overlay").contentWindow.postMessage({ fw: "panel", cmd: m.cmd }, "*"); }
        $("overlay").contentWindow.postMessage({ ...m, fw: m.kind }, "*");
      },
    })
    : null;
  const layoutEditor = window.FaelynLayoutEditor
    ? window.FaelynLayoutEditor($("layoutBox"), {
      lang: opts.lang.split(",").includes("en") ? "en" : "fr",
      send: (cmd) => {
        log("sys", null, `Layout: ${prefix}${cmd}`);
        $("overlay").contentWindow.postMessage({ fw: "panel", cmd }, "*");
      },
    })
    : null;
  renderUsers();
  renderQuick();
  loadFrame();
  log("sys", null, "Pick who is typing, then type a command or click one below. Views start off: try “Tasks view on” first.");
})();
