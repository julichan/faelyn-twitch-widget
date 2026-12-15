// Appearance: layout, title, task style, motion, fonts and colors.
window.FAELYN_WIDGET_CONFIG = Object.assign(window.FAELYN_WIDGET_CONFIG || {}, {
  // Custom title, e.g. "Study with me". Empty = default title: channel name, clock, and live time while live.
  // Reactions (!f-reactions-laugh…) briefly replace the title. The pomodoro, when shown, sits at the bottom of the card.
  title: "",

  // Look of the pomodoro graphic (the "pomodoro" view): "ring" | "tomato" | "hourglass" | "bar" | "astral" |
  // "tech" | "nature" | "writing" | "reading".
  // Streamer/admins: !f-pomo-config style tomato, or the control panel.
  pomodoroStyle: "ring",

  // Layout of the list area: split into several areas, each showing one view at a time (with its own side
  // label and scrolling). When more views are on than areas, an area switches between the views it holds.
  // areas: 1 to 6. direction: "rows" (stacked top to bottom) | "columns" (side by side).
  // sizes: relative size of each area, e.g. [60, 40]. assign: put a view in a given area, e.g. { chat: 2 };
  // views not listed are shared out automatically. Streamer/admins: !f-layout-…, or drag in the control panel.
  layout: { areas: 1, direction: "rows", sizes: [], assign: {} },

  // Each view's vertical title (TASKS, CHAT…) on the side of its area: true (default) | false.
  // Streamer/admins: !f-tasks-config title off (any view), or the control panel (Windows → Main → Titles).
  viewLabels: { tasks: true, challenges: true, requests: true, thanks: true, chat: true, notes: true, pomodoro: true },

  // Extra windows: more OBS browser sources showing overlay.html?window=<name>, each with its own views and
  // layout (same settings as layout above) and, if wanted, the title and the pomodoro. The main source (no
  // ?window) must stay in OBS: it does the work, the windows only display. Streamer/admins: !f-windows-…
  // views: tasks, challenges, requests, thanks, chat, notes, pomodoro (the animated ring, one window only).
  // pomodoro: true = the pomodoro line shows in this window instead of the main card (one window only).
  // enabled: false = the window is kept (and its OBS source) but shows nothing, and what it holds is off (a pomodoro in it
  // stays silent, viewers' commands for views only it shows are ignored). Streamer/admins: !f-windows-enable right off.
  // background: false = a fully transparent card (text only). Streamer/admins: !f-windows-background right off.
  // title: false | true (the main title) | "Some text" (its own title). Streamer/admins: !f-windows-title right Chat corner.
  // place: [x, y, width, height] in % of the OBS canvas, used in canvas mode (see windowMode). Streamer/admins:
  // !f-windows-place right 75 3 23 45, or drag it in the control panel.
  // Example: windows: { right: { views: ["chat", "notes"], areas: 2, direction: "rows", title: false, pomodoro: false } },
  windows: {},

  // How extra windows reach OBS: "sources" (default: one OBS browser source per window, overlay.html?window=<name>)
  // | "canvas" (one source only: the main source covers the OBS canvas, e.g. 1920×1080, and the main card and every
  // window are drawn inside it, each at its place). Streamer/admins: !f-windows-mode canvas|sources, or the control panel.
  windowMode: "sources",
  // Canvas mode: the main card's place, [x, y, width, height] in % of the canvas. Streamer/admins: !f-windows-place main 2 3 22 60.
  mainPlace: [1.5, 3, 20, 55],

  // With several views on, each view scrolls down, back up, then waits this many seconds and the next
  // view comes. A view short enough not to scroll stays viewHoldSeconds instead.
  viewSwitchDelaySeconds: 1,
  viewHoldSeconds: 8,

  // Seconds between overlay language switches (only when several languages are enabled in config.features.js).
  languageSwitchSeconds: 3,

  // How finished tasks look; each can be on or off, both together is fine.
  // Mods toggle live with !f-tasks-config check on|off / !f-tasks-config strike on|off.
  checkmark: true,
  strikethrough: true,

  // Group order: "first" (whoever added a task first) | "alpha" (by name).
  userOrder: "first",

  // When the list is taller than the overlay, it scrolls slowly down and back up (no scrollbar shown).
  // speed: pixels per second. pauseSeconds: wait at the top and at the bottom.
  scroll: { speed: 25, pauseSeconds: 3 },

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
    // Pomodoro graphic (the "pomodoro" view): its color while focusing / on a break.
    pomoFocus: "#ff6b5b",
    pomoBreak: "#3ccf7a",
  },
});
