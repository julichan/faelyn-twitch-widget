(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  let prefix = "!f-";

  const USERS = {
    streamer: { id: "1", login: "kalli_gator", name: "Kalli_gAtor", color: "#2ECC71", badges: ["broadcaster"], label: "Streamer" },
    mod: { id: "2", login: "julichan", name: "julichan", color: "#9146FF", badges: ["moderator"], label: "Moderator" },
    sub: { id: "3", login: "mevdione", name: "Mevdione", color: "#FF7F50", badges: ["subscriber"], label: "Subscriber" },
    vip: { id: "4", login: "azalia958", name: "Azalia958", color: "#1E90FF", badges: ["vip"], label: "VIP · follower", follower: true },
    viewer: { id: "5", login: "lurky_lou", name: "Lurky_Lou", color: "#F1C40F", badges: [], label: "Viewer" },
  };
  let current = "viewer";

  const QUICK = {
    en: [
      ["Views", [
        ["Tasks", "streamer", "!tasks-config on", "!tasks-config off"],
        ["Challenges", "streamer", "!challenges-config on", "!challenges-config off"],
        ["Requests", "streamer", "!requests-config on", "!requests-config off"],
        ["Thanks", "streamer", "!thanks-config on", "!thanks-config off"],
        ["Chat", "streamer", "!chat-config on", "!chat-config off"],
        ["Notes", "streamer", "!notes-config on", "!notes-config off"],
        ["Pomodoro (line)", "streamer", "!pomo-config on", "!pomo-config off"],
        ["Pomodoro ring", "streamer", "!pomo-config graphic on", "!pomo-config graphic off"],
      ]],
      ["Layout", [
        ["Areas", "streamer", "!layout-areas 2", "!layout-areas 1", "2", "1"],
        ["Areas direction", "streamer", "!layout-rows", "!layout-columns", "Stacked", "Side"],
        ["Chat in area 2", "streamer", "!layout-place chat 2", "!layout-place chat auto", "Area 2", "Auto"],
        ["Pomodoro ring in area 2", "streamer", "!layout-place pomodoro 2", "!layout-place pomodoro auto", "Area 2", "Auto"],
        ["Area sizes", "streamer", "!layout-sizes 60 40", "!layout-sizes 50 50", "60 / 40", "50 / 50"],
        ["Show the layout", "streamer", "!layout"],
        ["Layout from config", "streamer", "!layout-reset"],
      ]],
      ["Settings", [
        ["Title", "streamer", "!settings-title Study with me", "!settings-title off", "Set", "Default"],
        ["Title from config", "streamer", "!settings-title reset"],
        ["Chat: last messages", "streamer", "!chat-config 3", "!chat-config 8", "3", "8"],
        ["Group challenges", "streamer", "!challenges-config group users", "!challenges-config group challenges", "By user", "By challenge"],
      ]],
      ["Extra windows (shown under the main one, like more OBS sources)", [
        ["Window “right”: chat + notes", "streamer", "!windows-views right chat notes", "!windows-remove right", "Create", "Remove"],
        ["Right window: + tasks / − tasks", "streamer", "!windows-views right +tasks", "!windows-views right -tasks", "+ Tasks", "− Tasks"],
        ["Right window: 2 areas / 1", "streamer", "!layout-areas 2 right", "!layout-areas 1 right", "2", "1"],
        ["Right window: stacked / side by side", "streamer", "!layout-rows right", "!layout-columns right", "Stacked", "Side"],
        ["Right window title", "streamer", "!windows-title right on", "!windows-title right off"],
        ["Pomodoro ring in the right window", "streamer", "!windows-views right +pomodoro", "!windows-views right -pomodoro", "Move there", "Remove"],
        ["Pomodoro line in the right window", "streamer", "!windows-pomo right on", "!windows-pomo right off", "There", "Main"],
        ["List windows", "streamer", "!windows"],
      ]],
      ["Tasks", [
        ["Add two tasks", "viewer", "!tasks-add Read chapter 3; Drink water"], ["Add a task", "sub", "!tasks-add Finish my essay"],
        ["Add a task (shortcut)", "viewer", "!t-a Read 10 pages"],
        ["Task 1 done", "viewer", "!tasks-done 1", "!tasks-undo 1", "Done", "Undo"], ["My tasks", "viewer", "!tasks-list"],
        ["Clean my finished", "viewer", "!tasks-clean"],
        ["Help: tasks (viewer)", "viewer", "!tasks-help"],
        ["Checkmark", "mod", "!tasks-config check on", "!tasks-config check off"],
        ["Strikethrough", "mod", "!tasks-config strike on", "!tasks-config strike off"],
        ["Reset all tasks", "mod", "!tasks-reset"],
      ]],
      ["Challenges", [
        ["Create “Pushups”", "streamer", "!challenges-add Pushups"],
        ["Viewers can join 1", "streamer", "!challenges-open 1 on", "!challenges-open 1 off"],
        ["Viewers score themselves in 1", "streamer", "!challenges-selfpoints 1 on", "!challenges-selfpoints 1 off"],
        ["Join challenge 1", "viewer", "!challenges-join 1", "!challenges-leave 1", "Join", "Leave"],
        ["Mevdione in challenge 1", "streamer", "!challenges-points @mevdione 1 +5", "!challenges-points @mevdione 1 -5", "+5", "−5"],
        ["My points in 1", "viewer", "!challenges-points 1 +3", "!challenges-points 1 -3", "+3", "−3"],
        ["Remove challenge 1", "streamer", "!challenges-remove 1"],
      ]],
      ["Requests", [
        ["Send a request", "viewer", "!requests-add Sing the ending theme!", "!requests-remove", "Send", "Cancel"],
        ["Another request", "sub", "!requests-add Show us your cat", "!requests-remove", "Send", "Cancel"],
        ["Request 1", "streamer", "!requests-done 1", "!requests-refuse 1", "Done ✅", "Refuse ❌"],
        ["Requests per viewer", "streamer", "!requests-config limit 3", "!requests-config limit 1", "3", "1"],
        ["Clear all requests", "streamer", "!requests-clear"],
      ]],
      ["Notes", [
        ["New note “rules”", "streamer", "!notes-new rules"],
        ["Add a title + 2 lines", "streamer", "!notes-add # Chat rules\\n- Be **kind** 💜\\n- No *spoilers*"],
        ["Add a checkbox", "streamer", "!notes-add - [ ] Drink water"],
        ["Edit line 2", "streamer", "!notes-edit 2 - Be **very** kind"],
        ["Remove line 3", "streamer", "!notes-remove 3"],
        ["Read the note in chat", "streamer", "!notes-read"],
        ["New note “schedule”", "streamer", "!notes-new schedule"],
        ["Show rules / schedule", "streamer", "!notes-show rules", "!notes-show schedule", "Rules", "Schedule"],
        ["List notes", "streamer", "!notes"],
      ]],
      ["Pomodoro", [
        ["Ring style", "streamer", "!pomo-config style ring"], ["Tomato style", "streamer", "!pomo-config style tomato"],
        ["Hourglass style", "streamer", "!pomo-config style hourglass"], ["Bar style", "streamer", "!pomo-config style bar"],
        ["Astral style", "streamer", "!pomo-config style astral"], ["Tech style", "streamer", "!pomo-config style tech"],
        ["Nature style", "streamer", "!pomo-config style nature"], ["Writing style", "streamer", "!pomo-config style writing"],
        ["Reading style", "streamer", "!pomo-config style reading"],
        ["Session 12 s / 6 s × 3", "streamer", "!pomo-start 0.2 0.1 3", "!pomo-stop", "Start", "Stop"],
        ["Timer", "streamer", "!pomo-pause", "!pomo-resume", "Pause", "Resume"],
        ["Auto mode", "streamer", "!pomo-config auto on", "!pomo-config auto off"],
        ["Skip phase", "streamer", "!pomo-skip"],
      ]],
      ["Reactions, thanks & help", [
        ["Reactions (title + sounds)", "mod", "!reactions-config on", "!reactions-config off"],
        ["Reaction sounds only", "mod", "!reactions-config sounds on", "!reactions-config sounds off"],
        ["Smileys from chat", "mod", "!reactions-config smileys only", "!reactions-config smileys off", "Smiley-only msgs", "Off"],
        ["Smileys anywhere in a message", "mod", "!reactions-config smileys any"],
        ["Streamer mentions", "mod", "!reactions-config mentions on", "!reactions-config mentions off"],
        ["Tag the streamer", "sub", "@Kalli_gAtor hello!"], ["Ask a question", "vip", "do you take breaks every hour?"], ["Tag the streamer × 3 people", ["viewer", "sub", "vip"], "hey @Kalli_gAtor 👋"],
        ["Send 😂😂", "sub", "😂😂"], ["Send “nice one 👏”", "vip", "nice one 👏"],
        ["Ghost bouh", "viewer", "!reactions-boo"], ["Laugh", "viewer", "!reactions-laugh"], ["Applause", "viewer", "!reactions-applaud"],
        ["Laugh (shortcut)", "viewer", "!r-l"],
        ["Laugh × 3 people (sound)", ["viewer", "sub", "vip"], "!reactions-laugh"], ["Applause × 3 people (sound)", ["viewer", "sub", "vip"], "!reactions-applaud"],
        ["Ghost bouh × 3 people (sound)", ["viewer", "sub", "vip"], "!reactions-boo"],
        ["My thanks count", "sub", "!thanks"], ["Reset thanks counts", "streamer", "!thanks-clear"],
        ["Help (viewer)", "viewer", "!help"], ["Help (streamer)", "streamer", "!help"], ["Help: requests (streamer)", "streamer", "!requests-help"],
        ["Say hi (chat view)", "sub", "Hi everyone! Kappa"], ["Chat a bit (chat view)", "vip", "Good luck with the studying 💪"],
      ]],
    ],
    fr: [
      ["Vues", [
        ["Tâches", "streamer", "!taches-config oui", "!taches-config non"],
        ["Défis", "streamer", "!defis-config oui", "!defis-config non"],
        ["Demandes", "streamer", "!demandes-config oui", "!demandes-config non"],
        ["Merci", "streamer", "!merci-config oui", "!merci-config non"],
        ["Chat", "streamer", "!chat-config oui", "!chat-config non"],
        ["Notes", "streamer", "!notes-config oui", "!notes-config non"],
        ["Pomodoro (ligne)", "streamer", "!pomo-config oui", "!pomo-config non"],
        ["Pomodoro anneau", "streamer", "!pomo-config graphique oui", "!pomo-config graphique non"],
      ]],
      ["Disposition", [
        ["Zones", "streamer", "!dispo-zones 2", "!dispo-zones 1", "2", "1"],
        ["Sens des zones", "streamer", "!dispo-lignes", "!dispo-colonnes", "Empilées", "Côte"],
        ["Chat en zone 2", "streamer", "!dispo-placer chat 2", "!dispo-placer chat auto", "Zone 2", "Auto"],
        ["Anneau pomodoro en zone 2", "streamer", "!dispo-placer pomodoro 2", "!dispo-placer pomodoro auto", "Zone 2", "Auto"],
        ["Tailles des zones", "streamer", "!dispo-tailles 60 40", "!dispo-tailles 50 50", "60 / 40", "50 / 50"],
        ["Voir la disposition", "streamer", "!dispo"],
        ["Disposition de config", "streamer", "!dispo-reset"],
      ]],
      ["Réglages", [
        ["Titre", "streamer", "!reglages-titre Révisions du soir", "!reglages-titre non", "Mettre", "Par défaut"],
        ["Titre de config", "streamer", "!reglages-titre défaut"],
        ["Chat : derniers messages", "streamer", "!chat-config 3", "!chat-config 8", "3", "8"],
        ["Grouper les défis", "streamer", "!defis-config groupe utilisateurs", "!defis-config groupe defis", "Par utilisateur", "Par défi"],
      ]],
      ["Fenêtres en plus (affichées sous la principale, comme d'autres sources OBS)", [
        ["Fenêtre « droite » : chat + notes", "streamer", "!fenetres-vues droite chat notes", "!fenetres-suppr droite", "Créer", "Supprimer"],
        ["Fenêtre droite : + tâches / − tâches", "streamer", "!fenetres-vues droite +taches", "!fenetres-vues droite -taches", "+ Tâches", "− Tâches"],
        ["Fenêtre droite : 2 zones / 1", "streamer", "!dispo-zones 2 droite", "!dispo-zones 1 droite", "2", "1"],
        ["Fenêtre droite : empilées / côte à côte", "streamer", "!dispo-lignes droite", "!dispo-colonnes droite", "Empilées", "Côte"],
        ["Titre de la fenêtre droite", "streamer", "!fenetres-titre droite oui", "!fenetres-titre droite non"],
        ["Anneau pomodoro dans la fenêtre droite", "streamer", "!fenetres-vues droite +pomodoro", "!fenetres-vues droite -pomodoro", "Y mettre", "Retirer"],
        ["Ligne pomodoro dans la fenêtre droite", "streamer", "!fenetres-pomo droite oui", "!fenetres-pomo droite non", "Là-bas", "Principale"],
        ["Lister les fenêtres", "streamer", "!fenetres"],
      ]],
      ["Tâches", [
        ["Ajouter deux tâches", "viewer", "!taches-ajout Lire le chapitre 3; Boire de l'eau"], ["Ajouter une tâche", "sub", "!taches-ajout Finir ma dissert"],
        ["Ajouter une tâche (raccourci)", "viewer", "!t-a Lire 10 pages"],
        ["Tâche 1", "viewer", "!taches-fait 1", "!taches-rouvrir 1", "Faite", "Rouvrir"], ["Mes tâches", "viewer", "!taches-liste"],
        ["Retirer mes finies", "viewer", "!taches-nettoyer"],
        ["Aide : tâches (viewer)", "viewer", "!taches-aide"],
        ["Coche", "mod", "!taches-config coche oui", "!taches-config coche non"],
        ["Barré", "mod", "!taches-config barre oui", "!taches-config barre non"],
        ["Vider toutes les tâches", "mod", "!taches-reset"],
      ]],
      ["Défis", [
        ["Créer « Pompes »", "streamer", "!defis-ajout Pompes"],
        ["Inscription au défi 1", "streamer", "!defis-inscription 1 oui", "!defis-inscription 1 non"],
        ["Auto-points au défi 1", "streamer", "!defis-autopoints 1 oui", "!defis-autopoints 1 non"],
        ["Défi 1", "viewer", "!defis-rejoindre 1", "!defis-quitter 1", "Rejoindre", "Quitter"],
        ["Mevdione au défi 1", "streamer", "!defis-points @mevdione 1 +5", "!defis-points @mevdione 1 -5", "+5", "−5"],
        ["Mes points au défi 1", "viewer", "!defis-points 1 +3", "!defis-points 1 -3", "+3", "−3"],
        ["Supprimer le défi 1", "streamer", "!defis-suppr 1"],
      ]],
      ["Demandes", [
        ["Envoyer une demande", "viewer", "!demandes-ajout Chante le générique !", "!demandes-retirer", "Envoyer", "Annuler"],
        ["Autre demande", "sub", "!demandes-ajout Montre ton chat", "!demandes-retirer", "Envoyer", "Annuler"],
        ["Demande 1", "streamer", "!demandes-fait 1", "!demandes-refus 1", "Faite ✅", "Refusée ❌"],
        ["Demandes par viewer", "streamer", "!demandes-config limite 3", "!demandes-config limite 1", "3", "1"],
        ["Retirer toutes les demandes", "streamer", "!demandes-vider"],
      ]],
      ["Notes", [
        ["Nouvelle note « règles »", "streamer", "!notes-nouvelle règles"],
        ["Ajouter un titre + 2 lignes", "streamer", "!notes-ajout # Règles du chat\\n- Sois **gentil** 💜\\n- Pas de *spoilers*"],
        ["Ajouter une case à cocher", "streamer", "!notes-ajout - [ ] Boire de l'eau"],
        ["Modifier la ligne 2", "streamer", "!notes-modif 2 - Sois **très** gentil"],
        ["Supprimer la ligne 3", "streamer", "!notes-suppr 3"],
        ["Lire la note dans le chat", "streamer", "!notes-lire"],
        ["Nouvelle note « planning »", "streamer", "!notes-nouvelle planning"],
        ["Afficher règles / planning", "streamer", "!notes-afficher règles", "!notes-afficher planning", "Règles", "Planning"],
        ["Lister les notes", "streamer", "!notes"],
      ]],
      ["Pomodoro", [
        ["Style anneau", "streamer", "!pomo-config style anneau"], ["Style tomate", "streamer", "!pomo-config style tomate"],
        ["Style sablier", "streamer", "!pomo-config style sablier"], ["Style jauge", "streamer", "!pomo-config style jauge"],
        ["Style astral", "streamer", "!pomo-config style astral"], ["Style tech", "streamer", "!pomo-config style tech"],
        ["Style nature", "streamer", "!pomo-config style nature"], ["Style écriture", "streamer", "!pomo-config style ecriture"],
        ["Style lecture", "streamer", "!pomo-config style lecture"],
        ["Session 12 s / 6 s × 3", "streamer", "!pomo-demarrer 0.2 0.1 3", "!pomo-arret", "Démarrer", "Arrêter"],
        ["Minuteur", "streamer", "!pomo-pause", "!pomo-reprendre", "Pause", "Reprendre"],
        ["Mode auto", "streamer", "!pomo-config auto oui", "!pomo-config auto non"],
        ["Passer la phase", "streamer", "!pomo-passer"],
      ]],
      ["Réactions, merci & aide", [
        ["Réactions (titre + sons)", "mod", "!reactions-config oui", "!reactions-config non"],
        ["Sons des réactions seulement", "mod", "!reactions-config sons oui", "!reactions-config sons non"],
        ["Smileys du chat", "mod", "!reactions-config smileys seuls", "!reactions-config smileys non", "Smileys seuls", "Non"],
        ["Smileys dans tout message", "mod", "!reactions-config smileys partout"],
        ["Mentions du streamer", "mod", "!reactions-config mentions oui", "!reactions-config mentions non"],
        ["Mentionner le streamer", "sub", "@Kalli_gAtor coucou !"], ["Poser une question", "vip", "tu fais des pauses toutes les heures ?"], ["Mentionner × 3 personnes", ["viewer", "sub", "vip"], "coucou @Kalli_gAtor 👋"],
        ["Envoyer 😂😂", "sub", "😂😂"], ["Envoyer « bien joué 👏 »", "vip", "bien joué 👏"],
        ["Bouh fantôme", "viewer", "!reactions-bouh"], ["Rire", "viewer", "!reactions-rire"], ["Applaudir", "viewer", "!reactions-applaudir"],
        ["Rire (raccourci)", "viewer", "!r-l"],
        ["Rire × 3 personnes (son)", ["viewer", "sub", "vip"], "!reactions-rire"], ["Applaudir × 3 personnes (son)", ["viewer", "sub", "vip"], "!reactions-applaudir"],
        ["Bouh fantôme × 3 personnes (son)", ["viewer", "sub", "vip"], "!reactions-bouh"],
        ["Mon compteur merci", "sub", "!merci"], ["Remettre les compteurs merci à zéro", "streamer", "!merci-vider"],
        ["Aide (viewer)", "viewer", "!aide"], ["Aide (streamer)", "streamer", "!aide"], ["Aide : demandes (streamer)", "streamer", "!demandes-aide"],
        ["Dire bonjour (vue chat)", "sub", "Coucou tout le monde !"], ["Discuter (vue chat)", "vip", "Bon courage pour les révisions 💪"],
      ]],
    ],
  };

  const opts = { lang: "en,fr", opacity: "0.78", scene: "stripes", w: 380, h: 600 };
  try { Object.assign(opts, JSON.parse(sessionStorage.getItem("faelyn-playground-opts") || "{}")); } catch (e) { /* defaults */ }

  function frameUrl(win) {
    const q = new URLSearchParams({ playground: "", lang: opts.lang, opacity: opts.opacity });
    if (win) q.set("window", win);
    if (opts.scene === "stripes") { q.set("scene", ""); q.set("blur", "8"); }
    return "overlay.html?" + q.toString().replace(/=(&|$)/g, "$1");
  }

  // Extra windows (!f-windows-…): one more frame each, as they would be more OBS browser sources.
  const winFrames = {};
  function syncWindows(names) {
    for (const n of Object.keys(winFrames)) if (!names.includes(n)) { winFrames[n].remove(); delete winFrames[n]; }
    for (const n of names) {
      if (winFrames[n]) continue;
      const wrap = document.createElement("div");
      wrap.className = "winWrap";
      const cap = document.createElement("span");
      cap.className = "hint";
      cap.textContent = `${opts.lang.split(",").includes("en") ? "Window" : "Fenêtre"} “${n}” · overlay.html?window=${n}`;
      const box = document.createElement("div");
      box.className = "frameBox winBox";
      const f = document.createElement("iframe");
      f.src = frameUrl(n);
      box.append(f);
      wrap.append(cap, box);
      $("windowsBox").append(wrap);
      winFrames[n] = wrap;
    }
  }

  function loadFrame() {
    $("overlay").src = frameUrl();
    for (const [n, wrap] of Object.entries(winFrames)) wrap.querySelector("iframe").src = frameUrl(n);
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
      const target = box;
      target.append(Object.assign(document.createElement("h3"), { textContent: title }));
      for (const [label, who, cmd, offCmd, onLabel, offLabel] of items) {
        if (!offCmd) {
          const b = document.createElement("button");
          b.textContent = label;
          const small = document.createElement("small");
          small.textContent = cmdText(who, cmd);
          b.append(small);
          b.onclick = () => [].concat(who).forEach((w, i) => setTimeout(() => sendAs(w, cmd), i * 150));
          target.append(b);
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
        target.append(card);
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
      syncWindows(Object.keys(m.state.windows || {}));
      if (layoutEditor) layoutEditor.update(m.state);
      if (presetUI) presetUI.update(m.state);
      if (notesUI) notesUI.update(m.state);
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
  const notesUI = window.FaelynNotesUI
    ? window.FaelynNotesUI({
      lang: opts.lang.split(",").includes("en") ? "en" : "fr", container: $("notesBox"),
      send: (m) => { log("sys", null, `Notes: ${m.action} “${m.name}”`); $("overlay").contentWindow.postMessage({ ...m, fw: "notes" }, "*"); },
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
