# Changelog

Versions follow [semantic versioning](https://semver.org): `MAJOR.MINOR.PATCH`. A minor version adds
features, a patch fixes things; a major version may need you to change your settings files.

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
