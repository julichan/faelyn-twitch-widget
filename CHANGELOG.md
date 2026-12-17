# Changelog

Versions follow [semantic versioning](https://semver.org): `MAJOR.MINOR.PATCH`. A minor version adds
features, a patch fixes things; a major version may need you to change your settings files.

## 2.5.0 — 2026-12-17

**Settings**
- Optional `config.override.js`, your own file next to the three settings files: put only the settings you change
  in `FAELYN_WIDGET_OVERRIDE({ ... })` and they apply over `config.connection.js`, `config.features.js` and
  `config.appearance.js` (objects merged one level deep). It is never in a release zip, so with all your settings
  there, updating is just unzipping the new version. See README → Setup → Your overrides.
- `config.test.js` now uses the same `FAELYN_WIDGET_OVERRIDE({ ... })` form and is applied after
  `config.override.js` (the older self-contained form still works).

## 2.4.0 — 2026-12-15

**Windows**
- Canvas mode: every window can be drawn inside the main source instead of having an OBS source of its own.
  The main source covers the OBS canvas and the main card and each window are boxes placed in it, so windows
  and presets never add or delete OBS sources. `!f-windows-mode canvas|sources`, the control panel, or
  `windowMode: "canvas"` in `config.appearance.js`. With the OBS connection on, the main source is fitted to the
  canvas automatically (and put back as it was in sources mode).
- Boxes are placed with `!f-windows-place <name|main> x y [width height]` (in % of the canvas) or by dragging
  them on the canvas miniature in the control panel's 🪟 Windows tab. Places are kept in presets; starting
  places: `place` on a window and `mainPlace` in `config.appearance.js`.
- A window switched off now switches off what it holds: its pomodoro (graphic or bar) no longer comes back to
  the main card and plays no sounds or chat announcements (the timer keeps running), and the window stops all
  drawing and scrolling while hidden; in canvas mode its frame is unloaded.

**Events**
- Twitch and OBS events are registered only while a feature uses them, and unregistered when it is switched
  off or removed: the Twitch chat-moderation events while the chat view, inbox or chat history is on (a window
  switched off or removed counts as off), OBS scene changes while a preset is assigned to a scene.
- The chat view keeps no chat lines while it is off everywhere.
- Thanks off everywhere (or only in a switched-off window): no counting and no follower checks with Twitch.
  The live-status check (every 2 minutes) runs only while Thanks is shown or the default title shows the live time.

**Playground**
- In canvas mode the overlay becomes a 16:9 canvas with the windows inside.

## 2.3.0 — 2026-12-10

**Windows**
- An extra window can be switched off and on: off, it shows nothing but keeps its settings and its OBS
  source, so no source is created or deleted in OBS. What it held comes back to the main card meanwhile
  (the pomodoro graphic or line). `!f-windows-enable <name> on|off`, the control panel's **Shown** switch
  (Windows → the window), or `enabled: false` on a window in `config.appearance.js`; kept in presets.
- An extra window's background can be switched off: a fully transparent card, only the text shows.
  `!f-windows-background <name> on|off`, the control panel's **Background** switch, or
  `background: false` on a window in `config.appearance.js`; kept in presets.

## 2.2.0 — 2026-12-10

**Reactions**
- Smileys can be bound to a reaction: in chat they count as its command, sound included. By default the
  Twitch emotes `LUL` → laugh, `SeemsGood` → applause, `DansGame` → boo. Emoji, emote names or words
  (xD), anywhere in a message: `!f-reactions-config bind laugh 😂 KEKW`, `bind remove …`, `bind clear`,
  `bind reset`, or `fun.smileyBinds` in `config.features.js`.
- The pause between two reaction sounds can be changed live: `!f-reactions-config sounds cooldown 10`.

**Control panel**
- New 😂 Reactions tab: switches for reactions, sounds and streamer mentions, the sound trigger (people
  needed, pause between sounds, display time), the bound smileys per reaction, and the smileys mode.
  The reaction switches left Windows → Main → Features and the Moderation tab.
- 🔑 Admin tab: **Who can use** (the widget, reactions, requests per viewer) and **Queues & timing**
  (how long a short view stays, the wait before the next view, scroll pauses and speed, language
  switching, back to config).

**Presets**
- A preset can be assigned to an OBS scene: it loads by itself when that scene goes live.
  `!f-presets-scene <OBS scene> = <preset>`, or the control panel (💾 Presets → Presets by OBS scene).

**Settings**
- Queue timings change live: `!f-settings-timing hold 12 switch 2 pause 3 languages 5` (`reset` = config);
  kept in presets.

## 2.1.0 — 2026-12-10

- `!f-github` (also `!f-about`, French `!f-apropos`): the widget's version and GitHub link, for anyone,
  once every 30 s.
- The copyright is no longer on the overlay; it is in the `!f-help` and `!f-github` replies.
- Each view's vertical title can be switched off (on by default): `!f-<view>-config title on|off`, the
  control panel (Windows → Main → Titles), or `viewLabels` in `config.appearance.js`. Kept in presets.
- Each extra window can have its own title text: `!f-windows-title right Chat corner` (`reset` = the
  main title again), the control panel's title field, or `title: "Chat corner"` in a window of
  `config.appearance.js`.
- Playground: extra windows now follow live changes (views, title, chat lines).
- New demo video, shown in the README.

## 2.0.0 — 2026-12-10

**Settings files renamed** (when updating, rename your own copies the same way):
`connection.js` → `config.connection.js`, `features.js` → `config.features.js`,
`appearance.js` → `config.appearance.js`.

**Control panel**
- The Layout and Windows tabs are merged into one 🪟 Windows tab: pick a window and edit its layout, as in
  the playground. The main window also shows its OBS source (status, size, Show / Hide); an extra window
  gets its views, title, pomodoro bar, 🗑 and layout. The tab says when it waits for the overlay connection.
- The card-size section (Width × Height, presets) is removed: set the size in the OBS source's properties.
- The Notes tab is removed: notes are edited with the `!f-notes-…` commands.

**Playground**
- The right-hand column is now the real control panel (`control.html`, driving the playground's overlay),
  instead of copies of its sections; the playground's command bar replaces the panel's. The notes editor
  (`notesui.js`) is removed.
- A "Display language" switch (the playground's texts, its panel and command bar), separate from the
  widget languages. The card-size fields and presets above the overlay are removed (drag its corner).
- One-screen layout: a testing space where the overlay and extra windows are moved by their title bar and
  resized by their corner, the control panel with the chat under it on the right, and the command bar at
  the bottom with nothing under it.
- The main window has its Views and Features switches in the Windows tab, like extra windows' views
  (pomodoro timer, inbox, inbox questions, chat history, reactions, sounds, streamer mentions).
- A 🖥 panel language selector (this dock only; Auto = the widget's first language), separate from the
  🌐 widget languages. The command bar's own texts follow it.
- The Inbox and Chat history tabs disappear while those features are off, and the overlay skips their
  work (no per-message tracking, no inbox sent to the panel, history searches answer nothing).
- The 🛡 Moderation tab is grouped into Tasks and Reactions; a new 🔑 Admin tab holds Thanks (reset)
  and Rights.

**Rights**
- Admins and mods can be added / removed live: `!f-settings-admins add|remove <login>`,
  `!f-settings-mods add|remove <login>`, or the control panel. New settings in `config.features.js`:
  `whoCanMod` (mods without the Twitch badge) and `whoSetsRights` (`"streamer"` or `"admins"`; live:
  `!f-settings-rights`, streamer only).

**Testing**
- Optional `config.test.js` (git-ignored, never in a release) overrides any setting for local tests.

## 1.0.0 — 2026-12-10

First versioned release.

**Overlay** (`overlay.html`, an OBS browser source driven from Twitch chat)
- Views, shown one at a time or side by side in 1 to 6 areas: co-work **tasks**, **challenges** with
  points, viewer **requests**, a **thanks** list (subscribers and followers present, with their stream
  count; never the streamer), the **chat**, Markdown **notes**, and the **pomodoro** graphic.
- **Pomodoro**: focus / break cycles with chat announcements and sounds, shown as a line under the card or
  as an animated graphic in nine styles: ring, tomato, hourglass, bar, astral, tech, nature, writing,
  reading.
- **Extra windows**: more OBS sources (`overlay.html?window=<name>`), each with its own views and layout;
  with the OBS connection on, their browser sources are added and removed automatically.
- **Reactions** (laugh, applause, boo, smileys, mentions), an **inbox** of messages to the streamer and a
  chat history, **presets** of display settings, English and French.

**Commands**: `!f-<category>-<action>`, with shortcuts, per-category help and both languages; languages are
set with `!f-lang`.

**Control panel** (`control.html`, an OBS dock): a command bar with guidance while typing, the layout
editor, the windows and their OBS sources, inbox, chat history, notes, presets, moderation and the
widget languages.

**Playground** (`playground.html`): try everything without Twitch, with the same command bar.
