// Chat command catalog: !f-<category>-<action> [arguments], e.g. !f-tasks-add, !f-pomo-start.
// Category and action words (per language) are in lang.js (categories, actions); shortcuts in
// config.features.js (shortcuts). Each action runs an internal handler of widget.js:
//   who: "all" | "mod" | "admin"  — who may use it (and in which help line it shows).
//   cmd: internal command; pre: an internal argument (lang.js args key) put before the user's text.
// default: the action run by the category alone (!f-tasks). config: the category's !f-<cat>-config
// action — toggle = on/off (and a number for chat), options = settings by name (args keys).
window.FAELYN_WIDGET_COMMANDS = {
  tasks: {
    default: "list",
    actions: {
      add: { who: "all", cmd: "task" },
      done: { who: "all", cmd: "done" },
      undo: { who: "all", cmd: "undo" },
      edit: { who: "all", cmd: "edit" },
      remove: { who: "all", cmd: "remove" },
      list: { who: "all", cmd: "mytasks" },
      clean: { who: "all", cmd: "cleanup" },
      clear: { who: "mod", cmd: "clearuser" },
      reset: { who: "mod", cmd: "resetall" },
    },
    config: {
      toggle: { who: "admin", cmd: "mode", pre: "tasksView" },
      options: {
        check: { who: "mod", cmd: "taskstyle", pre: "check" },
        strike: { who: "mod", cmd: "taskstyle", pre: "strike" },
      },
    },
  },
  challenges: {
    default: "list",
    actions: {
      list: { who: "all", cmd: "challenges" },
      join: { who: "all", cmd: "join" },
      leave: { who: "all", cmd: "leave" },
      points: { who: "all", cmd: "points" },
      add: { who: "admin", cmd: "challenge", pre: "add" },
      rename: { who: "admin", cmd: "challenge", pre: "rename" },
      remove: { who: "admin", cmd: "challenge", pre: "remove" },
      clear: { who: "admin", cmd: "challenge", pre: "clear" },
      open: { who: "admin", cmd: "challenge", pre: "joinFlag" },
      selfpoints: { who: "admin", cmd: "challenge", pre: "selfFlag" },
    },
    config: {
      toggle: { who: "admin", cmd: "mode", pre: "challengesView" },
      options: { group: { who: "admin", cmd: "mode", pre: "group" } },
    },
  },
  requests: {
    default: "list",
    actions: {
      add: { who: "all", cmd: "req:add" },
      remove: { who: "all", cmd: "req:remove" },
      list: { who: "all", cmd: "req:list" },
      done: { who: "admin", cmd: "req:done" },
      refuse: { who: "admin", cmd: "req:refuse" },
      clear: { who: "admin", cmd: "req:clear" },
    },
    config: {
      toggle: { who: "admin", cmd: "mode", pre: "requestsView" },
      options: { limit: { who: "admin", cmd: "req:limit" } },
    },
  },
  thanks: {
    default: "",
    actions: {
      "": { who: "all", cmd: "thanks" },
      clear: { who: "admin", cmd: "thanks", pre: "clear" },
      remove: { who: "admin", cmd: "thanks", pre: "remove" },
    },
    config: { toggle: { who: "admin", cmd: "mode", pre: "thanksView" } },
  },
  chat: {
    default: "help",
    actions: {},
    config: { toggle: { who: "admin", cmd: "mode", pre: "chatView", number: true } },
  },
  reactions: {
    default: "help",
    actions: {
      laugh: { who: "all", cmd: "laugh" },
      applaud: { who: "all", cmd: "applause" },
      boo: { who: "all", cmd: "boo" },
    },
    config: {
      toggle: { who: "mod", cmd: "reactions" },
      options: {
        soundsArg: { who: "mod", cmd: "sounds" },
        smileysArg: { who: "mod", cmd: "smileys" },
        duration: { who: "mod", cmd: "reactions", pre: "duration" },
        mentionsArg: { who: "mod", cmd: "mentions" },
        bindArg: { who: "mod", cmd: "smileybind" },
        accessArg: { who: "admin", cmd: "access", pre: "reactionsArg" },
      },
    },
  },
  pomo: {
    default: "",
    actions: {
      "": { who: "admin", cmd: "pomo" },
      start: { who: "admin", cmd: "pomo", pre: "start" },
      pause: { who: "admin", cmd: "pomo", pre: "pause" },
      resume: { who: "admin", cmd: "pomo", pre: "resume" },
      skip: { who: "admin", cmd: "pomo", pre: "skip" },
      stop: { who: "admin", cmd: "pomo", pre: "stop" },
    },
    config: {
      toggle: { who: "admin", cmd: "pomo" },
      options: {
        auto: { who: "admin", cmd: "pomo", pre: "auto" },
        cycles: { who: "admin", cmd: "pomo", pre: "cycles" },
        graphicArg: { who: "admin", cmd: "pomoview" },
        styleArg: { who: "admin", cmd: "pomostyle" },
      },
    },
  },
  notes: {
    default: "list",
    actions: {
      list: { who: "admin", cmd: "notes:list" },
      show: { who: "admin", cmd: "notes:show" },
      new: { who: "admin", cmd: "notes:new" },
      add: { who: "admin", cmd: "notes:add" },
      insert: { who: "admin", cmd: "notes:insert" },
      edit: { who: "admin", cmd: "notes:edit" },
      remove: { who: "admin", cmd: "notes:remove" },
      read: { who: "admin", cmd: "notes:read" },
      clear: { who: "admin", cmd: "notes:clear" },
      rename: { who: "admin", cmd: "notes:rename" },
      delete: { who: "admin", cmd: "notes:delete" },
    },
    config: { toggle: { who: "admin", cmd: "mode", pre: "notesView" } },
  },
  layout: {
    default: "",
    actions: {
      "": { who: "admin", cmd: "layout" },
      areas: { who: "admin", cmd: "layout" },
      rows: { who: "admin", cmd: "layout", pre: "rows" },
      columns: { who: "admin", cmd: "layout", pre: "columns" },
      sizes: { who: "admin", cmd: "layout", pre: "sizes" },
      place: { who: "admin", cmd: "layout" },
      reset: { who: "admin", cmd: "layout", pre: "reset" },
    },
  },
  // Extra windows: more OBS browser sources (overlay.html?window=<name>), each with its own views and layout.
  windows: {
    default: "list",
    actions: {
      list: { who: "admin", cmd: "win:list" },
      views: { who: "admin", cmd: "win:views" },
      title: { who: "admin", cmd: "win:title" },
      pomo: { who: "admin", cmd: "win:pomo" },
      enable: { who: "admin", cmd: "win:enable" },
      background: { who: "admin", cmd: "win:background" },
      remove: { who: "admin", cmd: "win:remove" },
      obs: { who: "admin", cmd: "win:obs" },
      // sources | canvas: separate OBS sources, or every window inside the main source (placed with place).
      mode: { who: "admin", cmd: "win:mode" },
      place: { who: "admin", cmd: "win:place" },
      reset: { who: "admin", cmd: "win:reset" },
    },
  },
  presets: {
    default: "list",
    actions: {
      list: { who: "admin", cmd: "preset", pre: "list" },
      save: { who: "admin", cmd: "preset", pre: "save" },
      load: { who: "admin", cmd: "preset", pre: "load" },
      remove: { who: "admin", cmd: "preset", pre: "remove" },
      scene: { who: "admin", cmd: "preset", pre: "sceneArg" },
    },
  },
  // Where the widget comes from: !f-github (anyone; at most once every 30 s).
  github: {
    default: "",
    actions: { "": { who: "all", cmd: "about" } },
  },
  // Languages of the widget (replies, overlay texts, command words): !f-lang en fr — the first is the default.
  lang: {
    default: "",
    actions: { "": { who: "mod", cmd: "langs" } },
  },
  settings: {
    default: "help",
    actions: {
      title: { who: "admin", cmd: "title" },
      access: { who: "admin", cmd: "access" },
      admins: { who: "admin", cmd: "rights", pre: "adminsArg" },
      mods: { who: "admin", cmd: "rights", pre: "modsArg" },
      rights: { who: "admin", cmd: "rights", pre: "rightsArg" },
      background: { who: "admin", cmd: "background" },
      scroll: { who: "admin", cmd: "scroll" },
      timing: { who: "admin", cmd: "timing" },
      inbox: { who: "admin", cmd: "inbox" },
      history: { who: "admin", cmd: "history" },
    },
  },
};
// Every view's vertical title: !f-<view>-config title on|off (streamer/admins).
for (const [cat, pre] of [["tasks", "tasksView"], ["challenges", "challengesView"], ["requests", "requestsView"], ["thanks", "thanksView"],
  ["chat", "chatView"], ["notes", "notesView"], ["pomo", "pomoView"]]) {
  const c = window.FAELYN_WIDGET_COMMANDS[cat].config;
  c.options = { ...(c.options || {}), labelArg: { who: "admin", cmd: "viewlabel", pre } };
}
