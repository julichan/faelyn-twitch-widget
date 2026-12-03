window.FAELYN_WIDGET_CONFIG = {
  // Twitch channel to watch (login name, lowercase).
  channel: "yourchannel",

  // Control panel (control.html, docked in OBS) talks to the overlay through OBS's WebSocket server:
  // OBS → Tools → WebSocket Server Settings → Enable, then copy the server password here. See README.
  // NEVER show this file on stream: the password gives control of OBS.
  // sourceName: the OBS browser source showing overlay.html, for the card size controls. Empty = found automatically.
  obsWebSocket: { enabled: false, url: "ws://127.0.0.1:4455", password: "", sourceName: "" },

  // Text every chat command starts with: "!f-" gives !f-task, !f-help… Must not start with "/" or "."
  // (Twitch keeps those for its own commands and never sends them to chat).
  commandPrefix: "!f-",

  // From setup.html (see README). Required.
  // NEVER show this file on stream or share it: the refresh token gives access to the bot account's chat.
  clientId: "",
  refreshToken: "",

  // Enabled languages ("en", "fr", or any added in lang.js). Only their commands work; the bot replies in
  // the language of the command used. With several, the overlay texts switch between them.
  // Mods change the list live with e.g. !f-tasklang en fr / !f-languetache fr.
  languages: ["en", "fr"],

  // Seconds between overlay language switches (only when several languages are enabled).
  languageSwitchSeconds: 3,

  // Who may use the task list: "everyone" | "subs" | "vips" | "mods". Others are ignored by every command
  // (only !f-task answers them, saying they can't add tasks). The streamer and moderators are always allowed.
  whoCanUse: "everyone",

  // People who can always use the task list, whatever whoCanUse says: Twitch login names (as in their
  // twitch.tv/<login> URL), e.g. ["kalli_gator", "julichan"]. For "only these people", set whoCanUse: "mods".
  allowedUsers: [],

  // People who can do everything the streamer can (pomodoro + moderator commands): Twitch login names,
  // e.g. ["julichan"]. The streamer is always included.
  whoCanAdmin: [],

  // Streamer's inbox in the control panel (never on stream), off by default: keeps messages the streamer
  // shouldn't miss until marked read. Mentions (@channel) always go in. questions: also messages ending
  // with "?". newChatters: someone's first message since the inbox was turned on; learnHours: detection
  // starts after it has watched chat this long (it first learns the regulars). ping: soft sound in the
  // panel dock on new items. Streamer/admins: !f-inbox on/off, or the panel.
  inbox: { enabled: false, questions: false, newChatters: true, learnHours: 6, ping: true, keep: 100 },

  // Chat history search in the control panel, off by default: the last `size` messages, in memory only.
  // Streamer/admins: !f-history on/off, or the panel.
  history: { enabled: false, size: 200 },

  // Views shown in the list area. Streamer/admins switch them live with !f-mode (see README).
  // tasks: co-work task list. challenges: points per challenge. requests: viewers' requests to the
  // streamer (turns itself on when someone sends !f-request, off when the last one is handled).
  // thanks: subscribers who chatted during this live stream, with how many streams they attended.
  // chat: the latest chat messages (see chatView below).
  // With several on, they alternate.
  // Both off (default): only the title line (custom title and/or pomodoro) is shown, and viewer
  // commands of a hidden view are ignored.
  // groupChallengesBy: "challenge" (each challenge, users ranked by points) | "user" (each user, their challenges).
  views: { tasks: false, challenges: false, requests: false, thanks: false, chat: false, groupChallengesBy: "challenge" },

  // Chat view: how many of the latest messages to show (1-30; streamer/admins change it with !f-mode chat 12).
  // Commands (anything starting with "!"), the bot's own replies and these accounts are left out.
  // Messages deleted by moderators (or users timed out / banned, or chat cleared) disappear from the overlay too.
  chatView: { count: 8, ignoreUsers: ["nightbot", "streamelements", "streamlabs", "moobot", "fossabot"] },

  // Layout of the list area: split into several areas, each showing one view at a time (with its own side
  // label and scrolling). When more views are on than areas, an area switches between the views it holds.
  // areas: 1 to 6. direction: "rows" (stacked top to bottom) | "columns" (side by side).
  // sizes: relative size of each area, e.g. [60, 40]. assign: put a view in a given area, e.g. { chat: 2 };
  // views not listed are shared out automatically. Streamer/admins: !f-layout, or drag in the control panel.
  layout: { areas: 1, direction: "rows", sizes: [], assign: {} },

  // With several views on, each view scrolls down, back up, then waits this many seconds and the next
  // view comes. A view short enough not to scroll stays viewHoldSeconds instead.
  viewSwitchDelaySeconds: 1,
  viewHoldSeconds: 8,

  // How finished tasks look; each can be on or off, both together is fine.
  // Mods toggle live with !f-taskstyle check / !f-taskstyle strike (optionally followed by on/off).
  checkmark: true,
  strikethrough: true,

  // Group order: "first" (whoever added a task first) | "alpha" (by name).
  userOrder: "first",

  // When the list is taller than the overlay, it scrolls slowly down and back up (no scrollbar shown).
  // speed: pixels per second. pauseSeconds: wait at the top and at the bottom.
  scroll: { speed: 25, pauseSeconds: 3 },

  maxTasksPerUser: 5,
  maxTaskLength: 80,

  // A user counts as absent when they are not in the chatter list AND have not chatted for this many minutes.
  absentAfterMinutes: 30,

  // Reply in chat.
  replies: true,

  // Custom title, e.g. "Study with me". Empty = default title: channel name, clock, and live time while live.
  // Reactions (!f-laugh…) briefly replace the title. The pomodoro, when shown, sits at the bottom of the card.
  title: "",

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

  // Fonts per part. family: any font installed on the PC, or a Google Fonts name listed in googleFonts.
  // size: pixels (14) or any CSS size ("1.2em"). Empty family = default system font.
  fonts: {
    title: { family: "", size: 18 },
    userName: { family: "", size: 15 },
    task: { family: "", size: 14 },
    pomodoro: { family: "", size: 16 },
  },
  // Optional Google Fonts to load (needs internet in OBS), e.g. ["Poppins", "Nunito"].
  googleFonts: [],

  // Colors as hex codes: #RGB, #RRGGBB, or with transparency #RGBA / #RRGGBBAA (00 = invisible, FF = solid).
  colors: {
    background: "#100e17",
    // Background opacity from 0 (fully transparent) to 1 (solid). Multiplied with the hex code's own alpha.
    backgroundOpacity: 0.78,
    title: "#f1f1f4",
    titleLine: "#9146ff",
    // Empty = each user's Twitch chat color.
    userName: "",
    number: "#9146ff",
    text: "#f1f1f4",
    doneText: "#a7a3b5",
    // Done-counter next to user names (e.g. 1/3) and the empty-list hint.
    secondary: "#a7a3b5",
    checkbox: "#a7a3b5",
    // Fill of a ticked checkbox and the strikethrough line.
    done: "#3ccf7a",
    checkmark: "#0b2a17",
    // Challenge view: challenge names and points.
    challenge: "#f1f1f4",
    points: "#ffd166",
  },
};
