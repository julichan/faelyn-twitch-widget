// Rights and features: who can do what, which features are on, and how they behave.
window.FAELYN_WIDGET_CONFIG = Object.assign(window.FAELYN_WIDGET_CONFIG || {}, {
  // Text every chat command starts with: "!f-" gives !f-task, !f-help… Must not start with "/" or "."
  // (Twitch keeps those for its own commands and never sends them to chat).
  commandPrefix: "!f-",

  // Enabled languages ("en", "fr", or any added in lang.js). Only their commands work; the bot replies in
  // the language of the command used. With several, the overlay texts switch between them
  // (speed: languageSwitchSeconds in appearance.js).
  // Mods change the list live with e.g. !f-tasklang en fr / !f-languetache fr.
  languages: ["en", "fr"],

  // Who may use the task list: "everyone" | "subs" | "vips" | "mods". Others are ignored by every command
  // (only !f-task answers them, saying they can't add tasks). The streamer and moderators are always allowed.
  whoCanUse: "everyone",

  // People who can always use the task list, whatever whoCanUse says: Twitch login names (as in their
  // twitch.tv/<login> URL), e.g. ["kalli_gator", "julichan"]. For "only these people", set whoCanUse: "mods".
  allowedUsers: [],

  // People who can do everything the streamer can (pomodoro + moderator commands): Twitch login names,
  // e.g. ["julichan"]. The streamer is always included. Moderators (Twitch mod badge) get the moderator
  // commands without being listed here.
  whoCanAdmin: [],

  // Views shown in the list area. Streamer/admins switch them live with !f-mode (see README).
  // tasks: co-work task list. challenges: points per challenge. requests: viewers' requests to the
  // streamer (turns itself on when someone sends !f-request, off when the last one is handled).
  // thanks: subscribers who chatted during this live stream, with how many streams they attended.
  // chat: the latest chat messages (see chatView below).
  // With several on, they alternate (or share the areas set in appearance.js → layout).
  // All off (default): only the title line (custom title and/or pomodoro) is shown, and viewer
  // commands of a hidden view are ignored.
  // groupChallengesBy: "challenge" (each challenge, users ranked by points) | "user" (each user, their challenges).
  views: { tasks: false, challenges: false, requests: false, thanks: false, chat: false, groupChallengesBy: "challenge" },

  // Chat view: how many of the latest messages to show (1-30; streamer/admins change it with !f-mode chat 12).
  // Commands (anything starting with "!"), the bot's own replies and these accounts are left out.
  // Messages deleted by moderators (or users timed out / banned, or chat cleared) disappear from the overlay too.
  chatView: { count: 8, ignoreUsers: ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot"] },

  // Streamer's inbox in the control panel (never on stream), off by default: keeps messages the streamer
  // shouldn't miss until marked read. Mentions (@channel) always go in. questions: also messages ending
  // with "?". newChatters: someone's first message since the inbox was turned on; learnHours: detection
  // starts after it has watched chat this long (it first learns the regulars). ping: soft sound in the
  // panel dock on new items. Streamer/admins: !f-inbox on/off, or the panel.
  inbox: { enabled: false, questions: false, newChatters: true, learnHours: 6, ping: true, keep: 100 },

  // Chat history search in the control panel, off by default: the last `size` messages, in memory only.
  // Streamer/admins: !f-history on/off, or the panel.
  history: { enabled: false, size: 200 },

  maxTasksPerUser: 5,
  maxTaskLength: 80,

  // A user counts as absent when they are not in the chatter list AND have not chatted for this many minutes.
  absentAfterMinutes: 30,

  // Reply in chat.
  replies: true,

  // Sound commands: !f-bouh (or !f-boo), !f-laugh, !f-applaud. They play through the overlay, like the
  // pomodoro sounds (see README "Who hears it"). Moderators can switch them off live with !f-sounds off.
  fun: {
    // Whole reaction feature: commands + reactions shown in place of the title ("😂 Mevdione").
    enabled: true,
    // Play the sounds (reactions still show when false). Moderators: !f-sounds on/off.
    sound: true,
    // A reaction's sound plays only once this many different people sent the same reaction (smileys never play one).
    soundMinUsers: 3,
    // Smileys in chat as reactions (never with a sound): "only" = messages made only of emoji / Twitch emotes,
    // "any" = any message containing one (the first is shown), "off". Moderators: !f-smileys only|any|off.
    smileys: "only",
    // Show "📣 name" in the title when someone tags the streamer (@channel) in chat; never with a sound.
    // Moderators: !f-mentions on/off.
    mentions: true,
    // Which smileys count. Empty = all. Emoji as themselves, Twitch emotes by their name as typed in chat,
    // e.g. ["😂", "🤣", "👏", "❤️", "LUL", "KEKW", "PogChamp", ":)"].
    smileyList: [],
    // How long each reaction replaces the title. The same reaction from more people adds "+x" without
    // extending it; different reactions wait their turn (up to 10).
    displaySeconds: 5,
    // Who may play them: "everyone" | "subs" | "vips" | "mods" (allowedUsers and moderators always can).
    whoCanUse: "everyone",
    // Minimum time between two sounds (shared by the three); reactions still show meanwhile.
    cooldownSeconds: 10,
    volume: 0.8,
    // Any file next to overlay.html or a URL; replace with your own recordings if you like.
    sounds: { boo: "sounds/boo.wav", laugh: "sounds/laugh.wav", applause: "sounds/applause.wav" },
  },

  // Pomodoro timer, controlled by the streamer in chat with !f-pomo (see README).
  pomodoro: {
    // Shown from the start; the streamer can also show/hide it with !f-pomo on / !f-pomo off.
    enabled: false,
    focusMinutes: 25,
    breakMinutes: 5,
    // Maximum focus cycles in a session; the session ends after the last focus.
    cycles: 4,
    // true = focus and break follow each other automatically; false = wait for !f-pomo resume after each phase.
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
