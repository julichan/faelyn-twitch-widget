// Playground command box: type a command (or a chat message) and get guidance above it while typing —
// categories, then actions with their arguments, what they do and who may use them, then examples.
// Built from the command catalog (commands.js), the words (lang.js) and the shortcuts (config.features.js).
// opts.fixedUser: one sender (the control panel: the streamer), no "send as" row nor rights warnings.
// opts.commandsOnly: everything typed is a command (the prefix may be left out).
window.FaelynCommandGuide = (opts) => {
  "use strict";

  const LANGS = window.FAELYN_WIDGET_LANG || {};
  const CMDS = window.FAELYN_WIDGET_COMMANDS || {};
  const cfg = window.FAELYN_WIDGET_CONFIG || {};
  const sc = cfg.shortcuts || {};
  const CAT_SHORT = Object.fromEntries(Object.entries(sc.categories || {}).map(([k, v]) => [k.toLowerCase(), v]));
  const ACT_SHORT = Object.fromEntries(Object.entries(sc.actions || {}).map(([k, v]) => [k.toLowerCase(), [].concat(v)]));
  const CATS = [...Object.keys(CMDS), "help"];

  // ---- texts ----
  const T = {
    en: {
      placeholder: "Type a command (start with !) or a chat message", send: "Send", sendAs: "Send as",
      placeholderCmd: "Type a command, e.g. pomo-start 25 5 4",
      keys: "Tab or click completes · ↑ ↓ choose · Enter sends", categories: "Categories", pick: "type one, or click",
      actionsOf: "{cat}: actions", alone: "alone", typeDash: "then - and an action",
      who_all: "everyone", who_mod: "mods", who_admin: "streamer & admins",
      notAllowed: "{user} can't do this: it's for {who}.", sendAsBtn: "Send as {user}", examples: "Examples", options: "Options",
      plain: "A plain chat message: it shows in the chat view and can trigger reactions (😂, 👏, @mentions). Start with ! for a command.",
      noCat: "No category starts with “{w}”.", noAct: "{cat} has no action starting with “{w}”.", prefix: "Commands start with {p}",
      help: "Lists the categories you can use. {p}help-<category> (or {p}<category>-help) lists one category's commands.",
      shortcut: "shortcut", viewOff: "Viewer actions work while that view is on.",
      helpAction: "Lists this category's commands in chat (only the ones you can use; otherwise the categories you can use).",
    },
    fr: {
      placeholder: "Tape une commande (commence par !) ou un message", send: "Envoyer", sendAs: "Envoyer en tant que",
      placeholderCmd: "Tape une commande, par ex. pomo-demarrer 25 5 4",
      keys: "Tab ou clic complète · ↑ ↓ choisir · Entrée envoie", categories: "Catégories", pick: "tapes-en une, ou clique",
      actionsOf: "{cat} : actions", alone: "seul", typeDash: "puis - et une action",
      who_all: "tout le monde", who_mod: "modos", who_admin: "streamer et admins",
      notAllowed: "{user} ne peut pas : c'est pour {who}.", sendAsBtn: "Envoyer en tant que {user}", examples: "Exemples", options: "Options",
      plain: "Un simple message : il s'affiche dans la vue chat et peut déclencher des réactions (😂, 👏, @mentions). Commence par ! pour une commande.",
      noCat: "Aucune catégorie ne commence par « {w} ».", noAct: "{cat} n'a pas d'action qui commence par « {w} ».", prefix: "Les commandes commencent par {p}",
      help: "Liste les catégories que tu peux utiliser. {p}aide-<catégorie> (ou {p}<catégorie>-aide) liste les commandes d'une catégorie.",
      shortcut: "raccourci", viewOff: "Les actions des viewers marchent quand cette vue est affichée.",
      helpAction: "Liste les commandes de cette catégorie dans le chat (seulement celles que tu peux utiliser ; sinon les catégories utilisables).",
    },
  };

  // What each action does: "cat.action", "cat." = the category alone, "cat.config", "cat.config.<option>".
  const DESC = {
    en: {
      "tasks.": "Lists your tasks in chat.", "tasks.add": "Adds a task; separate several with ;", "tasks.done": "Checks a task (no number: the first open one).",
      "tasks.undo": "Unchecks a task.", "tasks.edit": "Rewrites task n.", "tasks.remove": "Deletes task n.", "tasks.list": "Lists your tasks in chat.",
      "tasks.clean": "Removes your finished tasks (mods: all = everyone's, absent = people gone).", "tasks.clear": "Empties someone's list.",
      "tasks.reset": "Empties every list.", "tasks.config": "Shows / hides the tasks view.", "tasks.config.check": "Checkbox on finished tasks.",
      "tasks.config.strike": "Strikes finished tasks through.",
      "challenges.": "Lists the challenges.", "challenges.list": "Lists the challenges.", "challenges.join": "Joins challenge n (when open).",
      "challenges.leave": "Leaves challenge n.", "challenges.points": "Adds / removes points (viewers: their own, if allowed; admins: @name n +5).",
      "challenges.add": "Creates a challenge.", "challenges.rename": "Renames challenge n.", "challenges.remove": "Deletes challenge n.",
      "challenges.clear": "Deletes every challenge.", "challenges.open": "Lets viewers join challenge n themselves.",
      "challenges.selfpoints": "Lets viewers score themselves in challenge n.", "challenges.config": "Shows / hides the challenges view.",
      "challenges.config.group": "Groups the view by challenge or by user.",
      "requests.": "Lists your requests.", "requests.list": "Lists your requests.", "requests.add": "Sends a request to the streamer.",
      "requests.remove": "Withdraws your request (n: one of them).", "requests.done": "Marks request n done ✅.", "requests.refuse": "Refuses request n ❌.",
      "requests.clear": "Deletes every request.", "requests.config": "Shows / hides the requests view.", "requests.config.limit": "Requests per viewer.",
      "thanks.": "Your stream count (subs and followers who chat while live).", "thanks.clear": "Resets every count.",
      "thanks.remove": "Removes someone from the thank-you list.", "thanks.config": "Shows / hides the thanks view.",
      "chat.": "Help for the chat view.", "chat.config": "Shows / hides the chat view, or sets how many messages it shows.",
      "reactions.": "Help for reactions.", "reactions.laugh": "A laugh in the title (sound when several people do it).",
      "reactions.applaud": "Applause in the title (sound when several).", "reactions.boo": "A ghostly boo in the title (sound when several).",
      "reactions.config": "Reactions on / off (title and sounds).", "reactions.config.soundsArg": "Reaction sounds, how many people trigger them, and the time between two.",
      "reactions.config.smileysArg": "Reactions from smileys typed in chat, and the list of smileys.",
      "reactions.config.duration": "How long a reaction stays in the title.", "reactions.config.mentionsArg": "Shows @mentions of the streamer.",
      "reactions.config.accessArg": "Who may use reactions.",
      "reactions.config.bindArg": "Smileys (emoji, Twitch emotes, or text like xD) that count as a reaction's command, sound included. Alone: the list.",
      "pomo.": "The pomodoro's state in chat.", "pomo.start": "Starts a session: focus, break minutes and cycles.", "pomo.pause": "Pauses the timer.",
      "pomo.resume": "Continues (or starts a waiting phase).", "pomo.skip": "Ends the current phase now.", "pomo.stop": "Ends the session.",
      "pomo.config": "Shows / hides the pomodoro.", "pomo.config.auto": "Chains focus and break automatically.", "pomo.config.cycles": "Cycles in the session.",
"tasks.config.labelArg": "The view's vertical title (on by default).", "challenges.config.labelArg": "The view's vertical title (on by default).", "requests.config.labelArg": "The view's vertical title (on by default).", "thanks.config.labelArg": "The view's vertical title (on by default).", "chat.config.labelArg": "The view's vertical title (on by default).", "notes.config.labelArg": "The view's vertical title (on by default).", "pomo.config.labelArg": "The view's vertical title (on by default).", 
      "pomo.config.graphicArg": "The animated graphic in the main card (instead of the line).", "pomo.config.styleArg": "Look of the graphic.",
      "notes.": "Lists the notes.", "notes.list": "Lists the notes.", "notes.show": "Shows a note on stream.", "notes.new": "Creates a note and selects it.",
      "notes.add": "Adds Markdown lines to the selected note (\\n = new line).", "notes.insert": "Inserts a line before line n.", "notes.edit": "Rewrites line n.",
      "notes.remove": "Deletes line n.", "notes.read": "Reads a note in chat.", "notes.clear": "Empties the selected note.", "notes.rename": "Renames the selected note.",
      "notes.delete": "Deletes a note.", "notes.config": "Shows / hides the notes view.",
      "layout.": "The current layout (of a window, if named).", "layout.areas": "Number of areas, 1 to 6.", "layout.rows": "Areas stacked.",
      "layout.columns": "Areas side by side.", "layout.sizes": "Relative size of each area.", "layout.place": "Keeps a view in an area (auto = anywhere).",
      "layout.reset": "Back to the layout of config.appearance.js.",
      "windows.": "Lists the extra windows.", "windows.list": "Lists the extra windows.", "windows.views": "Creates a window or sets its views (+view / -view: add / remove).",
      "windows.background": "A window's background: off = fully transparent (text only).", "windows.enable": "Switches a window on or off: off, it shows nothing but keeps its settings and OBS source.", "windows.title": "Shows the title in a window, or gives it its own text (reset = the main title).", "windows.pomo": "Moves the pomodoro line to a window (one window only).",
      "windows.remove": "Deletes a window (and its OBS source).", "windows.reset": "Back to the windows of config.appearance.js.",
      "windows.obs": "Adds the window's OBS browser source again (no name: every window's), if it's missing.",
      "presets.": "Lists the presets.", "presets.list": "Lists the presets.", "presets.save": "Saves the current display settings.",
      "presets.load": "Restores a preset.", "presets.scene": "Assigns a preset to an OBS scene: it loads when that scene goes live (empty = remove; alone = the list).", "presets.remove": "Deletes a preset.",
      "settings.": "Help for the settings.", "settings.title": "Custom title (off = none, reset = from config).", "settings.access": "Who may use the widget.",
      "settings.background": "Background color and opacity.", "settings.scroll": "Scrolling speed.", "settings.timing": "Queue timings: how long a short view stays, the wait before the next view, the scroll pauses, the language switching (reset = config).", "settings.inbox": "Inbox of messages to the streamer.",
      "settings.history": "Chat history in the control panel.",
      "settings.admins": "Lists the admins (streamer rights), or adds / removes one.", "settings.mods": "Lists the widget mods (mod commands without the Twitch badge), or adds / removes one.",
      "settings.rights": "Who may change admins and mods: the streamer only, or admins too (streamer only).",
      "github.": "The widget's version and its GitHub link (anyone; once every 30 s).",
      "lang.": "Shows the widget's languages, or sets them (replies, overlay texts, command words); the first is the default.",
    },
    fr: {
      "tasks.": "Liste tes tâches dans le chat.", "tasks.add": "Ajoute une tâche ; sépare-en plusieurs avec ;", "tasks.done": "Coche une tâche (sans numéro : la première pas faite).",
      "tasks.undo": "Décoche une tâche.", "tasks.edit": "Réécrit la tâche n.", "tasks.remove": "Supprime la tâche n.", "tasks.list": "Liste tes tâches dans le chat.",
      "tasks.clean": "Retire tes tâches finies (modos : tout = celles de tous, absents = des personnes parties).", "tasks.clear": "Vide la liste de quelqu'un.",
      "tasks.reset": "Vide toutes les listes.", "tasks.config": "Affiche / cache la vue tâches.", "tasks.config.check": "Case cochée sur les tâches finies.",
      "tasks.config.strike": "Barre les tâches finies.",
      "challenges.": "Liste les défis.", "challenges.list": "Liste les défis.", "challenges.join": "Rejoint le défi n (s'il est ouvert).",
      "challenges.leave": "Quitte le défi n.", "challenges.points": "Ajoute / retire des points (viewers : les leurs, si permis ; admins : @nom n +5).",
      "challenges.add": "Crée un défi.", "challenges.rename": "Renomme le défi n.", "challenges.remove": "Supprime le défi n.",
      "challenges.clear": "Supprime tous les défis.", "challenges.open": "Laisse les viewers rejoindre le défi n eux-mêmes.",
      "challenges.selfpoints": "Laisse les viewers se noter dans le défi n.", "challenges.config": "Affiche / cache la vue défis.",
      "challenges.config.group": "Groupe la vue par défi ou par utilisateur.",
      "requests.": "Liste tes demandes.", "requests.list": "Liste tes demandes.", "requests.add": "Envoie une demande au streamer.",
      "requests.remove": "Retire ta demande (n : l'une d'elles).", "requests.done": "Marque la demande n faite ✅.", "requests.refuse": "Refuse la demande n ❌.",
      "requests.clear": "Supprime toutes les demandes.", "requests.config": "Affiche / cache la vue demandes.", "requests.config.limit": "Demandes par viewer.",
      "thanks.": "Ton nombre de streams (abonnés et followers qui écrivent pendant le live).", "thanks.clear": "Remet tous les compteurs à zéro.",
      "thanks.remove": "Retire quelqu'un de la liste des mercis.", "thanks.config": "Affiche / cache la vue merci.",
      "chat.": "Aide de la vue chat.", "chat.config": "Affiche / cache la vue chat, ou règle le nombre de messages.",
      "reactions.": "Aide des réactions.", "reactions.laugh": "Un rire dans le titre (son quand plusieurs personnes le font).",
      "reactions.applaud": "Des applaudissements dans le titre (son si plusieurs).", "reactions.boo": "Un bouh fantôme dans le titre (son si plusieurs).",
      "reactions.config": "Réactions oui / non (titre et sons).", "reactions.config.soundsArg": "Sons des réactions, combien de personnes les déclenchent, et le délai entre deux.",
      "reactions.config.smileysArg": "Réactions aux smileys tapés dans le chat, et la liste des smileys.",
      "reactions.config.duration": "Durée d'une réaction dans le titre.", "reactions.config.mentionsArg": "Affiche les @mentions du streamer.",
      "reactions.config.accessArg": "Qui peut utiliser les réactions.",
      "reactions.config.bindArg": "Smileys (emoji, emotes Twitch, ou texte comme xD) qui comptent comme la commande d'une réaction, son compris. Seul : la liste.",
      "pomo.": "L'état du pomodoro dans le chat.", "pomo.start": "Démarre une session : minutes de concentration, de pause, et cycles.", "pomo.pause": "Met le minuteur en pause.",
      "pomo.resume": "Reprend (ou lance une phase en attente).", "pomo.skip": "Termine la phase en cours.", "pomo.stop": "Termine la session.",
      "pomo.config": "Affiche / cache le pomodoro.", "pomo.config.auto": "Enchaîne concentration et pause tout seul.", "pomo.config.cycles": "Cycles de la session.",
"tasks.config.labelArg": "Le titre vertical de la vue (affiché par défaut).", "challenges.config.labelArg": "Le titre vertical de la vue (affiché par défaut).", "requests.config.labelArg": "Le titre vertical de la vue (affiché par défaut).", "thanks.config.labelArg": "Le titre vertical de la vue (affiché par défaut).", "chat.config.labelArg": "Le titre vertical de la vue (affiché par défaut).", "notes.config.labelArg": "Le titre vertical de la vue (affiché par défaut).", "pomo.config.labelArg": "Le titre vertical de la vue (affiché par défaut).", 
      "pomo.config.graphicArg": "Le graphique animé dans la carte principale (au lieu de la ligne).", "pomo.config.styleArg": "Apparence du graphique.",
      "notes.": "Liste les notes.", "notes.list": "Liste les notes.", "notes.show": "Affiche une note en live.", "notes.new": "Crée une note et la sélectionne.",
      "notes.add": "Ajoute des lignes Markdown à la note sélectionnée (\\n = nouvelle ligne).", "notes.insert": "Insère une ligne avant la ligne n.", "notes.edit": "Réécrit la ligne n.",
      "notes.remove": "Supprime la ligne n.", "notes.read": "Lit une note dans le chat.", "notes.clear": "Vide la note sélectionnée.", "notes.rename": "Renomme la note sélectionnée.",
      "notes.delete": "Supprime une note.", "notes.config": "Affiche / cache la vue notes.",
      "layout.": "La disposition actuelle (d'une fenêtre, si nommée).", "layout.areas": "Nombre de zones, de 1 à 6.", "layout.rows": "Zones empilées.",
      "layout.columns": "Zones côte à côte.", "layout.sizes": "Taille relative de chaque zone.", "layout.place": "Garde une vue dans une zone (auto = n'importe où).",
      "layout.reset": "Revient à la disposition d'config.appearance.js.",
      "windows.": "Liste les fenêtres en plus.", "windows.list": "Liste les fenêtres en plus.", "windows.views": "Crée une fenêtre ou règle ses vues (+vue / -vue : ajouter / retirer).",
      "windows.background": "Le fond d'une fenêtre : non = totalement transparent (texte seul).", "windows.enable": "Active ou désactive une fenêtre : désactivée, elle n'affiche rien mais garde ses réglages et sa source OBS.", "windows.title": "Affiche le titre dans une fenêtre, ou lui donne son propre texte (défaut = le titre principal).", "windows.pomo": "Déplace la ligne pomodoro dans une fenêtre (une seule).",
      "windows.remove": "Supprime une fenêtre (et sa source OBS).", "windows.reset": "Revient aux fenêtres d'config.appearance.js.",
      "windows.obs": "Rajoute la source navigateur OBS de la fenêtre (sans nom : celles de toutes), si elle manque.",
      "presets.": "Liste les profils.", "presets.list": "Liste les profils.", "presets.save": "Enregistre les réglages d'affichage actuels.",
      "presets.load": "Recharge un profil.", "presets.scene": "Associe un profil à une scène OBS : il se charge quand la scène passe à l'antenne (vide = retirer ; seul = la liste).", "presets.remove": "Supprime un profil.",
      "settings.": "Aide des réglages.", "settings.title": "Titre perso (non = aucun, défaut = celui de la config).", "settings.access": "Qui peut utiliser le widget.",
      "settings.background": "Couleur et opacité du fond.", "settings.scroll": "Vitesse de défilement.", "settings.timing": "Rythme des files : durée d'une vue courte, attente avant la vue suivante, pauses du défilement, changement de langue (defaut = la config).", "settings.inbox": "Boîte des messages au streamer.",
      "settings.history": "Historique du chat dans le panneau de contrôle.",
      "settings.admins": "Liste les admins (droits du streamer), ou en ajoute / retire un.", "settings.mods": "Liste les modos du widget (commandes modo sans le badge Twitch), ou en ajoute / retire un.",
      "settings.rights": "Qui peut changer admins et modos : le streamer seul, ou aussi les admins (streamer seul).",
      "github.": "La version du widget et son lien GitHub (tout le monde ; une fois toutes les 30 s).",
      "lang.": "Affiche les langues du widget, ou les règle (réponses, textes de l'overlay, mots des commandes) ; la première est celle par défaut.",
    },
  };

  const lower = (s) => String(s || "").toLowerCase();
  const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (_, k) => (k === "p" ? opts.prefix() : v && k in v ? String(v[k]) : ""));
  const pool = () => opts.langs().filter((l) => LANGS[l]);
  // Language of the guide's own texts: opts.uiLang() if given (the page's display language), else the widget's first.
  const uiLang = () => (opts.uiLang ? (opts.uiLang() === "fr" ? "fr" : "en") : pool()[0] === "fr" ? "fr" : "en");

  // ---- the catalog, as the widget reads it ----
  const actionsOf = (cat) => {
    const def = CMDS[cat];
    if (!def) return [];
    const out = Object.keys(def.actions).filter(Boolean);
    if (def.config) out.push("config");
    out.push("help"); // every category has !f-<category>-help (the widget adds it)
    return out;
  };
  const specOf = (cat, action) => {
    const def = CMDS[cat];
    if (!def) return null;
    if (action === "config") return def.config ? def.config.toggle : null;
    if (action === "help") return { who: "all" };
    if (action === "") return def.actions[""] || def.actions[def.default] || { who: "all" };
    return def.actions[action] || null;
  };
  const catWord = (cat, l) => (LANGS[l].categories[cat] || [cat])[0];
  const actWord = (a, l) => ((LANGS[l].actions || {})[a] || [a])[0];
  const catShort = (cat) => Object.keys(CAT_SHORT).find((k) => CAT_SHORT[k] === cat);
  const actShorts = (cat, a) => Object.keys(ACT_SHORT).filter((k) => ACT_SHORT[k].find((x) => actionsOf(cat).includes(x)) === a);

  function findCat(w) {
    for (const l of pool()) for (const c of CATS) if ((LANGS[l].categories[c] || []).some((x) => lower(x) === w)) return { cat: c, lang: l };
    return CAT_SHORT[w] && CATS.includes(CAT_SHORT[w]) ? { cat: CAT_SHORT[w], lang: null } : null;
  }
  function findAction(cat, w) {
    for (const l of pool()) for (const a of actionsOf(cat)) if (((LANGS[l].actions || {})[a] || []).some((x) => lower(x) === w)) return { action: a, lang: l };
    const s = (ACT_SHORT[w] || []).find((x) => actionsOf(cat).includes(x));
    return s ? { action: s, lang: null } : null;
  }
  // A config option named by its first word (lang.js args).
  function findOption(cat, w) {
    const o = ((CMDS[cat] || {}).config || {}).options || {};
    for (const l of pool()) for (const k of Object.keys(o)) if (((LANGS[l].args || {})[k] || []).some((x) => lower(x) === w)) return k;
    return null;
  }

  // ---- examples, taken from the playground's example list ----
  const EX = {};
  function addExample(text, who, label, lang) {
    const r = analyze(text.replace(/^!/, opts.prefix()));
    const key = r.kind === "chat" ? "chat" : r.key;
    if (!key) return;
    (EX[key] ||= []).push({ text, who, label, lang });
  }
  function loadExamples() {
    for (const k of Object.keys(EX)) delete EX[k];
    for (const lang of Object.keys(opts.examples || {})) {
      for (const [, items] of opts.examples[lang]) {
        for (const [label, who, cmd, offCmd, onLabel, offLabel] of items) {
          if (opts.commandsOnly && !cmd.startsWith("!")) continue;
          addExample(cmd, who, offCmd ? `${label} · ${onLabel || "on"}` : label, lang);
          if (offCmd) addExample(offCmd, who, `${label} · ${offLabel || "off"}`, lang);
        }
      }
    }
  }

  // What the text says so far: { kind, cat, action, option, key, lang, ... }.
  function analyze(text) {
    const p = opts.prefix();
    if (opts.commandsOnly && text && !text.startsWith("!")) text = p + text;
    if (!text.startsWith("!")) return { kind: text ? "chat" : "empty" };
    if (!lower(text).startsWith(p)) return { kind: p.startsWith(lower(text)) ? "empty" : "badPrefix" };
    const body = text.slice(p.length);
    const sp = body.search(/\s/);
    const word = lower(sp < 0 ? body : body.slice(0, sp));
    const args = sp < 0 ? null : body.slice(sp + 1);
    const dash = word.indexOf("-");
    const cw = dash < 0 ? word : word.slice(0, dash);
    const aw = dash < 0 ? null : word.slice(dash + 1);
    const found = findCat(cw);
    if (!found || (aw === null && args === null && !found)) return { kind: "cats", typed: cw };
    if (aw === null && args === null) return { kind: "cat", cat: found.cat, lang: found.lang, typed: cw, key: `${found.cat}.` };
    if (found.cat === "help") return { kind: "help", cat: "help", lang: found.lang, key: "help." };
    if (aw !== null && args === null) {
      const fa = findAction(found.cat, aw);
      if (!fa) return { kind: "acts", cat: found.cat, lang: found.lang, typed: aw };
      return { kind: "act", cat: found.cat, action: fa.action, lang: fa.lang || found.lang, key: `${found.cat}.${fa.action}`, typedAct: aw };
    }
    // Arguments typed.
    const fa = aw ? findAction(found.cat, aw) : { action: "", lang: null };
    if (!fa) return { kind: "acts", cat: found.cat, lang: found.lang, typed: aw };
    const r = { kind: "act", cat: found.cat, action: fa.action, lang: fa.lang || found.lang, args, key: `${found.cat}.${fa.action}` };
    if (fa.action === "config") {
      const first = lower((args.match(/^\s*(\S*)/) || [])[1]);
      const opt = findOption(found.cat, first);
      r.optTyped = /\s/.test(args.replace(/^\s+/, "")) ? null : first;
      if (opt) { r.option = opt; r.key = `${found.cat}.config.${opt}`; }
    }
    return r;
  }

  // ---- UI ----
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const box = opts.container;
  const guide = el("div", "cg-guide");
  const users = el("div", "cg-users");
  const row = el("div", "cg-row");
  const input = el("input", "cg-input");
  input.type = "text";
  input.autocomplete = "off";
  input.spellcheck = false;
  const send = el("button", "cg-send");
  row.append(input, send);
  const keys = el("div", "cg-keys");
  box.append(guide, users, row, keys);
  // The guidance shows while the input has the focus; clicks inside it keep the focus.
  input.onfocus = () => box.classList.add("open");
  input.onblur = () => box.classList.remove("open");
  guide.onmousedown = (e) => e.preventDefault();
  users.onmousedown = (e) => e.preventDefault();

  let items = [];
  let sel = -1;
  let curLang = "en"; // language of what is being typed (or the page's)
  const ROLE = { streamer: "admin", mod: "mod" };
  const allowed = (userKey, who) => who === "all" || (who === "mod" ? ["streamer", "mod"].includes(userKey) : userKey === "streamer");
  const neededUser = (who) => (who === "mod" ? "mod" : "streamer");

  function renderUsers() {
    users.hidden = !!opts.fixedUser;
    if (opts.fixedUser) return;
    const t = T[uiLang()];
    users.replaceChildren(el("span", "cg-label", t.sendAs));
    for (const [key, u] of Object.entries(opts.users)) {
      const b = el("button", key === opts.current() ? "on" : "");
      u.badges.forEach((x) => b.append(opts.badge(x)));
      b.append(document.createTextNode(u.name));
      b.title = u.label;
      b.onclick = () => { opts.setCurrent(key); renderUsers(); update(); input.focus(); };
      users.append(b);
    }
  }

  // A clickable line: main text, hint, description, who.
  function item(main, hint, desc, who, complete, extra) {
    const t = T[curLang];
    const li = el("div", "cg-item");
    const head = el("div", "cg-head");
    head.append(el("code", "cg-main", main));
    if (hint) head.append(el("span", "cg-hint", hint));
    if (extra) head.append(el("span", "cg-short", extra));
    if (who) head.append(el("span", "cg-who who-" + who, t["who_" + who]));
    li.append(head);
    if (desc) li.append(el("div", "cg-desc", desc));
    if (complete !== null && complete !== undefined) {
      li.classList.add("pick");
      li.onclick = () => { setText(complete); input.focus(); };
      items.push({ el: li, complete });
    }
    return li;
  }

  function setText(text) {
    input.value = text;
    input.setSelectionRange(text.length, text.length);
    update();
  }

  function hintOf(key, l) { return ((LANGS[l] || LANGS.en).helpHints || {})[key] || ""; }
  function descOf(key, l) {
    if (/\.help$/.test(key)) return T[l].helpAction;
    return (DESC[l] || DESC.en)[key] || (DESC.en[key] || "");
  }

  function examplesBlock(key, l) {
    // Examples in the language being typed, if there are some.
    const all = (EX[key] || []).filter((x, i, a) => a.findIndex((y) => y.text === x.text) === i);
    const list = (all.some((x) => x.lang === l) ? all.filter((x) => x.lang === l) : all).slice(0, 6);
    if (!list.length) return null;
    const t = T[l];
    const wrap = el("div", "cg-ex");
    wrap.append(el("div", "cg-title", t.examples));
    for (const x of list) {
      const who = [].concat(x.who);
      const b = el("button", "cg-exb");
      b.append(el("code", "", x.text.replace(/^!/, opts.prefix())));
      b.append(el("small", "", `${x.label} — ${who.map((w) => opts.users[w].name).join(" + ")}`));
      b.onclick = () => {
        if (opts.fixedUser) { setText(x.text.replace(/^!/, opts.prefix())); input.focus(); return; }
        if (who.length > 1) { who.forEach((w, i) => setTimeout(() => opts.send(x.text.replace(/^!/, opts.prefix()), w), i * 150)); return; }
        opts.setCurrent(who[0]);
        renderUsers();
        setText(x.text.replace(/^!/, opts.prefix()));
        input.focus();
      };
      wrap.append(b);
    }
    return wrap;
  }

  function whoWarning(who, l) {
    const cur = opts.current();
    if (opts.fixedUser || !who || allowed(cur, who)) return null;
    const t = T[l];
    const w = el("div", "cg-warn");
    w.append(document.createTextNode(fill(t.notAllowed, { user: opts.users[cur].name, who: t["who_" + who] }) + " "));
    const b = el("button", "", fill(t.sendAsBtn, { user: opts.users[neededUser(who)].name }));
    b.onclick = () => { opts.setCurrent(neededUser(who)); renderUsers(); update(); input.focus(); };
    w.append(b);
    return w;
  }

  function catList(typed, l) {
    const t = T[l];
    const out = el("div", "cg-list");
    const shown = CATS.filter((c) => !typed || pool().some((x) => (LANGS[x].categories[c] || []).some((w) => lower(w).startsWith(typed)))
      || (catShort(c) || "").startsWith(typed));
    for (const c of shown) {
      const lw = (pool().find((x) => (LANGS[x].categories[c] || []).some((w) => lower(w).startsWith(typed))) || l);
      const word = typed ? (LANGS[lw].categories[c] || []).find((w) => lower(w).startsWith(typed)) || catWord(c, l) : catWord(c, l);
      const label = c === "help" ? word : (LANGS[l].categoryLabels || {})[c] || c;
      const s = catShort(c);
      out.append(item(opts.prefix() + word + (c === "help" ? "" : "-"), label, c === "help" ? fill(t.help) : descOf(`${c}.`, l),
        null, opts.prefix() + word + (c === "help" ? "" : "-"), s ? `${t.shortcut} ${opts.prefix()}${s}-` : ""));
    }
    return { out, count: shown.length };
  }

  function actList(cat, l, typed) {
    const t = T[l];
    const out = el("div", "cg-list");
    const cw = catWord(cat, l);
    let count = 0;
    const alone = specOf(cat, "");
    if (!typed) out.append(item(opts.prefix() + cw, `(${t.alone})`, descOf(`${cat}.`, l), alone && alone.who, opts.prefix() + cw + " "));
    for (const a of actionsOf(cat)) {
      const words = pool().map((x) => ((LANGS[x].actions || {})[a] || [])).flat();
      const shorts = actShorts(cat, a);
      if (typed && !words.some((w) => lower(w).startsWith(typed)) && !shorts.some((s) => s.startsWith(typed))) continue;
      const aw = typed ? words.find((w) => lower(w).startsWith(typed)) || actWord(a, l) : actWord(a, l);
      const spec = specOf(cat, a);
      out.append(item(`${opts.prefix()}${cw}-${aw}`, hintOf(`${cat}.${a}`, l), descOf(`${cat}.${a}`, l), spec && spec.who,
        `${opts.prefix()}${cw}-${aw} `, shorts.length ? `${t.shortcut} -${shorts.join(" -")}` : ""));
      count++;
    }
    return { out, count };
  }

  function update() {
    items = [];
    sel = -1;
    const text = input.value;
    const r = analyze(text);
    const l = r.lang || uiLang();
    curLang = l;
    const t = T[l];
    guide.replaceChildren();
    const title = (s) => guide.append(el("div", "cg-title", s));
    if (r.kind === "empty" || r.kind === "badPrefix") {
      title(`${t.categories} — ${t.pick}`);
      if (r.kind === "badPrefix") guide.append(el("div", "cg-warn", fill(t.prefix)));
      guide.append(catList("", l).out);
    } else if (r.kind === "chat") {
      guide.append(el("div", "cg-desc", t.plain));
      const ex = examplesBlock("chat", l);
      if (ex) guide.append(ex);
    } else if (r.kind === "cats") {
      const { out, count } = catList(r.typed, l);
      title(t.categories);
      guide.append(count ? out : el("div", "cg-warn", fill(t.noCat, { w: r.typed })));
    } else if (r.kind === "help") {
      guide.append(item(opts.prefix() + catWord("help", l), "", fill(t.help), "all", null));
    } else if (r.kind === "cat" || r.kind === "acts") {
      const label = (LANGS[l].categoryLabels || {})[r.cat] || r.cat;
      title(`${fill(t.actionsOf, { cat: label })}${r.kind === "cat" ? ` — ${t.typeDash}` : ""}`);
      const { out, count } = actList(r.cat, l, r.kind === "acts" ? r.typed : "");
      guide.append(count || r.kind === "cat" ? out : el("div", "cg-warn", fill(t.noAct, { cat: label, w: r.typed })));
    } else if (r.kind === "act") {
      const cw = catWord(r.cat, l);
      const aw = r.action ? `-${actWord(r.action, l)}` : "";
      if (r.action === "config") {
        const def = CMDS[r.cat].config;
        const spec = r.option ? def.options[r.option] : def.toggle;
        const optWord = r.option ? ` ${(LANGS[l].args[r.option] || [r.option])[0]}` : "";
        guide.append(item(`${opts.prefix()}${cw}${aw}${optWord}`, hintOf(r.key, l), descOf(r.key, l), spec.who, null));
        const warn = whoWarning(spec.who, l);
        if (warn) guide.append(warn);
        if (!r.option) {
          // Options of the config action, filtered by what's typed.
          title(t.options);
          const list = el("div", "cg-list");
          list.append(item(`${opts.prefix()}${cw}${aw}`, hintOf(`${r.cat}.config`, l), descOf(`${r.cat}.config`, l), def.toggle.who, null));
          for (const [o, s] of Object.entries(def.options || {})) {
            const ow = (LANGS[l].args[o] || [o])[0];
            if (r.optTyped && !pool().some((x) => ((LANGS[x].args || {})[o] || []).some((w) => lower(w).startsWith(r.optTyped)))) continue;
            list.append(item(`${opts.prefix()}${cw}${aw} ${ow}`, hintOf(`${r.cat}.config.${o}`, l), descOf(`${r.cat}.config.${o}`, l), s.who,
              `${opts.prefix()}${cw}${aw} ${ow} `));
          }
          guide.append(list);
        }
      } else {
        const spec = specOf(r.cat, r.action);
        guide.append(item(`${opts.prefix()}${cw}${aw}`, hintOf(r.key, l), descOf(r.key, l), spec && spec.who,
          r.args === undefined ? `${opts.prefix()}${cw}${aw} ` : null));
        const warn = whoWarning(spec && spec.who, l);
        if (warn) guide.append(warn);
        if (spec && spec.who === "all" && ["tasks", "challenges"].includes(r.cat)) guide.append(el("div", "cg-note", t.viewOff));
      }
      const ex = examplesBlock(r.key, l);
      if (ex) guide.append(ex);
    }
    const ui = T[uiLang()];
    input.placeholder = opts.commandsOnly ? ui.placeholderCmd : ui.placeholder;
    send.textContent = ui.send;
    keys.textContent = ui.keys;
  }

  function move(d) {
    if (!items.length) return;
    if (sel >= 0) items[sel].el.classList.remove("sel");
    sel = (sel + d + items.length) % items.length;
    items[sel].el.classList.add("sel");
    items[sel].el.scrollIntoView({ block: "nearest" });
  }

  function submit() {
    const text = input.value.trim();
    if (!text) return;
    opts.send(text, opts.current());
    input.value = "";
    update();
  }

  input.oninput = update;
  input.onkeydown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Tab") {
      if (!items.length) return;
      e.preventDefault();
      setText(items[sel >= 0 ? sel : 0].complete);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (sel >= 0) setText(items[sel].complete);
      else submit();
    } else if (e.key === "Escape") {
      if (input.value) setText("");
      else input.blur();
    }
  };
  send.onclick = submit;

  return {
    refresh() { loadExamples(); renderUsers(); update(); },
    focus() { input.focus(); },
    _analyze: analyze,
  };
};
