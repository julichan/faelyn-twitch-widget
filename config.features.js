// Rights and features: who can do what, which features are on, and how they behave.
window.FAELYN_WIDGET_CONFIG = Object.assign(window.FAELYN_WIDGET_CONFIG || {}, {
  // Chat commands are !f-<category>-<action>, e.g. !f-tasks-add, !f-pomo-start (see README → Commands).
  // Shortcuts replace a category or an action word in any language: with the defaults below,
  // !f-t-a buy milk = !f-tasks-add buy milk, and !f-r-l = !f-reactions-laugh.
  // An action shortcut applies in every category that has that action; give a list to cover several
  // actions with one shortcut (the first one the category has wins): l: ["list", "laugh"].
  // Categories: tasks, challenges, requests, thanks, chat, reactions, pomo, notes, layout, presets, settings, help.
  shortcuts: {
    categories: { t: "tasks", c: "challenges", rq: "requests", th: "thanks", r: "reactions", p: "pomo", n: "notes", h: "help" },
    actions: {
      a: "add", d: "done", u: "undo", e: "edit", rm: "remove", l: ["list", "laugh"], cfg: "config",
      j: "join", pt: "points", ap: "applaud", b: "boo", s: "start", h: "help",
    },
  },

  // Enabled languages ("en", "fr", or any added in lang.js). Their command words work (English ones
  // always do); the bot replies in the language of the command used (see replyInFirstLanguage). With several, the overlay texts switch between them
  // (speed: languageSwitchSeconds in config.appearance.js).
  // Mods change the list live with !f-lang en fr / !f-langue fr en (the first is the default).
  languages: ["en", "fr"],

  // true: the bot always replies in the first language of `languages` (help included), whatever words
  // the viewer typed. Commands still work in every enabled language (and English). false: it replies in
  // the language of the words used (see README → Language).
  replyInFirstLanguage: false,

  // Who may use the task list: "everyone" | "subs" | "vips" | "mods". Others are ignored by every command
  // (only !f-tasks-add answers them, saying they can't add tasks). The streamer and moderators are always allowed.
  whoCanUse: "everyone",

  // People who can always use the task list, whatever whoCanUse says: Twitch login names (as in their
  // twitch.tv/<login> URL), e.g. ["kalli_gator", "julichan"]. For "only these people", set whoCanUse: "mods".
  allowedUsers: [],

  // People who can do everything the streamer can (pomodoro + moderator commands): Twitch login names,
  // e.g. ["julichan"]. The streamer is always included. Moderators (Twitch mod badge) get the moderator
  // commands without being listed here.
  whoCanAdmin: [],

  // People who get the moderator commands without the Twitch mod badge: Twitch login names.
  whoCanMod: [],

  // Who may add / remove admins and mods live (control panel, !f-settings-admins / -mods add|remove <login>):
  // "streamer" (only the streamer) | "admins" (the streamer and admins). People listed above stay whatever
  // is done live. Only the streamer can change this live (!f-settings-rights streamer|admins).
  whoSetsRights: "streamer",

  // Views shown in the list area. Streamer/admins switch them live with !f-<view>-config on|off (e.g. !f-tasks-config on).
  // tasks: co-work task list. challenges: points per challenge. requests: viewers' requests to the
  // streamer (turns itself on when someone sends !f-requests-add, off when the last one is handled).
  // thanks: subscribers who chatted during this live stream, with how many streams they attended.
  // chat: the latest chat messages (see chatView below).
  // notes: a Markdown note written by the streamer/admins (see notes below).
  // pomodoro: the pomodoro as an animated ring (instead of the line at the bottom); one window only.
  // With several on, they alternate (or share the areas set in config.appearance.js → layout).
  // All off (default): only the title line (custom title and/or pomodoro) is shown, and viewer
  // commands of a hidden view are ignored.
  // groupChallengesBy: "challenge" (each challenge, users ranked by points) | "user" (each user, their challenges).
  views: { tasks: false, challenges: false, requests: false, thanks: false, chat: false, notes: false, pomodoro: false, groupChallengesBy: "challenge" },

  // Thanks view: subscribers (chat badge) who chat during the live, with how many streams they attended.
  // followers: also count followers who chat (asked to Twitch once per person per stream; needs the bot
  // to be the streamer or a moderator, and the login from setup.html to include moderator:read:followers).
  thanks: { followers: true },

  // Notes view: named Markdown notes, one shown at a time (rules, schedule, goals…). Streamer/admins
  // edit them in chat line by line (!f-notes-add, !f-notes-edit 2 …, see README → Notes) or in the
  // control panel. show: the note shown first. Each note is one text; "\n" separates lines.
  // Supported: # titles (1-3), **bold**, *italic*, ~~struck~~, `code`, - lists, 1. lists,
  // - [ ] / - [x] checkboxes, > quotes, --- lines. Editing this block replaces the notes edited live.
  // Example: pages: { rules: "# Chat rules\n- Be kind\n- No spoilers", schedule: "# This week\n- Mon: study" }
  notes: { show: "", pages: {} },

  // Chat view: how many of the latest messages to show (1-30; streamer/admins change it with !f-chat-config 12).
  // Commands (anything starting with "!"), the bot's own replies and these accounts are left out.
  // Messages deleted by moderators (or users timed out / banned, or chat cleared) disappear from the overlay too.
  chatView: { count: 8, ignoreUsers: ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot"] },

  // Streamer's inbox in the control panel (never on stream), off by default: keeps messages the streamer
  // shouldn't miss until marked read. Mentions (@channel) always go in. questions: also messages ending
  // with "?". newChatters: someone's first message since the inbox was turned on; learnHours: detection
  // starts after it has watched chat this long (it first learns the regulars). ping: soft sound in the
  // panel dock on new items. Streamer/admins: !f-settings-inbox on/off, or the panel.
  inbox: { enabled: false, questions: false, newChatters: true, learnHours: 6, ping: true, keep: 100 },

  // Chat history search in the control panel, off by default: the last `size` messages, in memory only.
  // Streamer/admins: !f-settings-history on/off, or the panel.
  history: { enabled: false, size: 200 },

  // Viewers' requests (!f-requests-add): how many each viewer may have waiting at once (1-20; 20 in total).
  // Streamer/admins change it live with !f-requests-config limit 3.
  requests: { maxPerUser: 1 },

  maxTasksPerUser: 5,
  maxTaskLength: 80,

  // A user counts as absent when they are not in the chatter list AND have not chatted for this many minutes.
  absentAfterMinutes: 30,

  // Reply in chat.
  replies: true,

  // Sound commands: !f-reactions-boo, !f-reactions-laugh, !f-reactions-applaud. They play through the overlay, like the
  // pomodoro sounds (see README "Who hears it"). Moderators can switch them off live with !f-reactions-config sounds off.
  fun: {
    // Whole reaction feature: commands + reactions shown in place of the title ("😂 Mevdione").
    enabled: true,
    // Play the sounds (reactions still show when false). Moderators: !f-reactions-config sounds on|off.
    sound: true,
    // A reaction's sound plays only once this many different people sent the same reaction (smileys never play one).
    soundMinUsers: 3,
    // Smileys in chat as reactions (never with a sound): "only" = messages made only of emoji / Twitch emotes,
    // "any" = any message containing one (the first is shown), "off". Moderators: !f-reactions-config smileys only|any|off.
    smileys: "only",
    // Show "📣 name" in the title when someone tags the streamer (@channel) in chat; never with a sound.
    // Moderators: !f-reactions-config mentions on|off.
    mentions: true,
    // Which smileys count. Empty = all. Emoji as themselves, Twitch emotes by their name as typed in chat,
    // e.g. ["😂", "🤣", "👏", "❤️", "LUL", "KEKW", "PogChamp", ":)"].
    smileyList: [],
    // Smileys bound to a reaction: in chat they count as its command (!f-reactions-laugh…), sound included
    // (once soundMinUsers people sent it). Emoji, Twitch emote names, or any word like "xD"; case doesn't matter.
    // Moderators: !f-reactions-config bind laugh 😂 KEKW, or the control panel's Reactions tab.
    smileyBinds: { laugh: ["LUL"], applause: ["SeemsGood"], boo: ["DansGame"] },
    // How long each reaction replaces the title. The same reaction from more people adds "+x" without
    // extending it; different reactions wait their turn (up to 10).
    displaySeconds: 5,
    // Who may play them: "everyone" | "subs" | "vips" | "mods" (allowedUsers and moderators always can).
    whoCanUse: "everyone",
    // Minimum time between two sounds (shared by the three); reactions still show meanwhile.
    // Moderators: !f-reactions-config sounds cooldown 10, or the control panel.
    cooldownSeconds: 10,
    volume: 0.8,
    // Any file next to overlay.html or a URL; replace with your own recordings if you like.
    sounds: { boo: "sounds/boo.wav", laugh: "sounds/laugh.wav", applause: "sounds/applause.wav" },
  },

  // Pomodoro timer, controlled by the streamer in chat with !f-pomo-… (see README).
  pomodoro: {
    // Shown from the start; the streamer can also show/hide it with !f-pomo-config on / off.
    enabled: false,
    focusMinutes: 25,
    breakMinutes: 5,
    // Maximum focus cycles in a session; the session ends after the last focus.
    cycles: 4,
    // true = focus and break follow each other automatically; false = wait for !f-pomo-resume after each phase.
    autoContinue: false,
    // Bot announces each phase change in chat.
    announce: true,
    // Sounds played by the overlay when a phase really starts or ends. Empty = silent.
    // A file next to overlay.html ("sounds/chime-up.wav") or a URL. Included: chime-up, chime-down, chime-done.
    // sessionEnd (end of the last focus) falls back to focusEnd when empty. volume: 0 to 1.
    // Example: focusStart: "sounds/chime-up.wav", focusEnd: "sounds/chime-down.wav",
    //          breakStart: "", breakEnd: "sounds/chime-up.wav", sessionEnd: "sounds/chime-done.wav"
    sounds: {
      focusStart: "",
      focusEnd: "",
      breakStart: "",
      breakEnd: "",
      sessionEnd: "",
      volume: 0.8,
    },
  },
});
