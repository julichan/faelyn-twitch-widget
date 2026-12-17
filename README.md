# Faelyn Twitch Widget

Chat-driven overlay for a Twitch stream: a title line, a list area with views switched on from chat,
and a pomodoro timer. The views: a **co-work task list** (viewers add and tick their own tasks),
**challenges** (points per person, ranked), viewer **requests**, a **thanks** list, the **chat**, Markdown
**notes** and an animated **pomodoro**. Extra **windows** put views in more OBS sources, and an OBS
**control panel** dock drives it all. A bot replies in chat. The streamer's tasks are treated exactly like
everyone else's.

**Download:** the latest version is on the [Releases page](https://github.com/julichan/faelyn-twitch-widget/releases)
(see [Releases and updates](#releases-and-updates)); what changed is in [CHANGELOG.md](CHANGELOG.md).

Built on Twitch's current chat API: EventSub WebSocket (`channel.chat.message`) to read chat, Helix
`POST /chat/messages` to reply, and OAuth Device Code flow to log in. No IRC, no server, no
third-party service.

Files: `overlay.html` (the OBS page, styles at the top), `widget.js` (logic), `challenges.js`
(challenge view), `requests.js` (request view), `notes.js` (notes view), `commands.js` (chat command catalog), `config.connection.js` / `config.features.js` / `config.appearance.js` (settings, see Setup → Configure), `configoverride.js` (applies your optional `config.override.js`), `lang.js` (English and French texts and command words),
`version.js` (version number), `CHANGELOG.md` (what changed in each version), `setup.html` (one-time login), `control.html` / `control.js` / `obsbridge.js` (OBS control panel), `canvaseditor.js` (windows mode and canvas miniature), `sounds/` (pomodoro chimes, boo/laugh/applause), `demo.mp4` / `demo.webp` (demo video and its animated preview), `playground.html` / `playground.js` / `commandguide.js` (interactive try-out and its command bar), `layouteditor.js` (drag-and-drop layout editor), `inboxui.js` (inbox & history), `presetui.js` (presets), `chatview.js` (chat view).

[![Demo: commands typed in chat, the overlay reacting, the control panel, an extra window](demo.webp)](demo.mp4)

The playground in action (sped up; [full video](demo.mp4)): viewers add and check off tasks, the
streamer sets a title and starts the pomodoro, reactions, the control panel switching on requests and a
second area, an extra window with its own title moved like an OBS source, and `!f-github`.

## Preview without Twitch

Nothing here touches Twitch or the real list.

- **`playground.html`** (best way to try everything): the overlay with a fake Twitch chat log beside it (tall
  card) or under it (wide card), and the real control panel on the right (as docked in OBS, driving this
  overlay; its command bar is the playground's). Type in the **command bar** at the bottom: pick who is typing (streamer,
  moderator, subscriber, VIP, viewer), then a chat message or a `!f-…` command. While you type, guidance opens
  above the bar: the categories, then the actions with their arguments, what they do and who may use them,
  then examples to click (Tab completes, ↑ ↓ choose, Enter sends). Watch the overlay react and the bot reply.
  The page is one screen: a large testing space on the left, where the overlay and each extra window are
  sources you move by their title bar and resize by their corner (positions kept while the tab is open);
  the control panel and the chat on the right; the command bar at the bottom.
  Settings at the top: display language (the playground, its panel and command bar), widget languages
  (English / French / both), background opacity, test background, "New stream" (for the Thanks counts)
  and reset. Card size: drag a source's bottom-right corner, like changing the OBS source's Width × Height. Pomodoro durations can be as short as 0.1 min
  there, to watch phases switch. The state is kept while the tab is open.

- `overlay.html?demo`: a scripted demo where tasks appear one by one. Options: `&lang=fr` or `&lang=en,fr`,
  `&check=0|1`, `&strike=0|1`, `&title=Study%20with%20me`, `&pomo=focus|break|paused|ready|done`, `&long`
  (adds long texts), `&start=bottom`, `&views=tasks,challenges` (default: tasks), `&group=user`,
  `&view=challenges` (start on the challenges turn).

## Language

`languages` in `config.features.js` lists the enabled languages, e.g. `["en", "fr"]` or just `["fr"]`.

- **Overlay texts** (pomodoro labels, empty-list hint, red notices) switch between the enabled languages every
  `languageSwitchSeconds` (default 3) with a short fade. With a single language nothing switches.
- **Commands** work with the words of every enabled language, and English words always work
  (`!f-tasks-add` and `!f-taches-ajout` both work, even on a French-only stream).
  [Shortcuts](#commands-and-help) work whatever the language.
- **Bot replies** use the language of the words typed: `!f-taches-ajout` gets a French reply,
  `!f-tasks-add` an English one (if English is enabled). When the words don't tell (shortcuts, words
  that are the same in both languages such as `!f-pomo-pause`, or English words on a stream without
  English), the bot uses the language you last used, else the first enabled language.
  With `replyInFirstLanguage: true` in `config.features.js`, the bot always replies in the first language of
  `languages` (help, pomodoro announcements and request announcements included), whatever words were typed.
- Task text is whatever viewers type and is never translated.
- A mod changes the list live: `!f-lang en fr` (French `!f-langue fr en`); the first is the default.
  `!f-lang` alone shows the current languages. The control panel has the same choice in its 🌐 menu at the
  top, and the panel itself follows the first language.

Texts and command words live in `lang.js`. Add a language by copying the `en` block under a new
code (e.g. `es`) and adding that code to `languages`.

## Layout (split areas)

The list area can be split into **1 to 6 areas**, stacked top to bottom (default) or side by side.
Each area shows one view at a time, with its own side label and scrolling. When more views are on
than there are areas, an area holding several views switches between them (scroll down, up, wait,
next), independently of the other areas. Areas with no view collapse and give their space to the
others.

**Which view goes where:** a view can be pinned to an area; views not pinned are shared out
automatically, filling empty areas first. Example: 2 areas, tasks + challenges + chat + requests on,
chat pinned to area 2 → area 2 shows chat (plus one automatic view), area 1 the others.

**Drag and drop:** the control panel and the playground have a layout editor: a miniature of the
card where you drag the line between two areas to resize them, and drag a view's name into an area
to pin it there, or into the "Automatic" tray to unpin it. −/+ change the number of areas; one button
switches stacked / side by side. Views that are off are listed greyed in the tray and can be pinned in
advance. Solid chips are pinned, dashed chips placed automatically.

| English | Français | Effect |
|---|---|---|
| `!f-layout` | `!f-dispo` | Bot replies with the current layout |
| `!f-layout-areas 3` | `!f-dispo-zones 3` | Number of areas (1–6), equal sizes |
| `!f-layout-rows` / `!f-layout-columns` | `!f-dispo-lignes` / `!f-dispo-colonnes` | Stacked / side by side |
| `!f-layout-sizes 50 30 20` | `!f-dispo-tailles 50 30 20` | Area sizes (relative, one per area) |
| `!f-layout-place chat 2` / `!f-layout-place chat auto` | `!f-dispo-placer chat 2` / `auto` | Pin a view to an area / unpin it |
| `!f-layout-reset` | `!f-dispo-reset` | Back to `layout` in `config.appearance.js` |

**Card size:** the card fills the OBS browser source, so its size is the source's Width × Height.
Set it in the source's properties in OBS (for example 380×600 tall, 420×900 tall XL, 900×300 wide strip);
the content reflows. That is better than dragging the source's red frame in the scene, which stretches the
picture instead. The control panel's Windows tab shows the main source's current size.
Stacked areas suit a tall card, side-by-side areas a wide strip.

Streamer and admins only. Starting layout: `layout` in `config.appearance.js` (`areas`, `direction`, `sizes`,
`assign` such as `{ chat: 2 }`). Changes are saved; editing `layout` in `config.appearance.js` takes over again.

## Several windows (more OBS sources)

Besides the main card, the overlay can show **extra windows**: separate OBS browser sources, each with
its own views and layout, placed anywhere on the scene. Example: tasks and the pomodoro in the main
card on the left, chat and notes in a "right" window on the right.

1. Create the window in chat: `!f-windows-views right chat notes` (or in the control panel's Windows
   tab: type a name, **Add**, then click the views it shows).
2. In OBS, add another **Browser** source. Leave **Local file** unchecked (a local file can't take
   `?window=…`) and set **URL** to `http://absolute/`, then the full path of `overlay.html`, then
   `?window=right`:
   - Windows: `http://absolute/C:/Users/you/faelyn-twitch-widget/overlay.html?window=right`
   - Linux / macOS: `http://absolute//home/you/faelyn-twitch-widget/overlay.html?window=right` (the path's
     own `/` after `absolute/`)

   `http://absolute/` is the address OBS itself gives to a **Local file** source, so the window shares
   the main source's saved data. A `file:///…` URL would not: such a window shows a red bar saying it
   sees no data.
3. Give it the size you like (it fits itself, like the main card).

**With the OBS connection on** (`obsWebSocket.enabled` in `config.connection.js`, as for the control panel), steps 2
and 3 are automatic: creating a window adds its browser source "Faelyn window right" to the current scene,
with the right address, the main source's size, to the right of the overlay sources already there; removing
the window deletes that source (only the one showing `?window=right`). Loading a preset or
`!f-windows-reset` adds and deletes sources the same way, so a preset can switch between window setups.
It goes through the main overlay's single OBS connection; the windows never connect to OBS or Twitch.
The bot says in chat what it did in OBS.

**The main window** is the source showing `overlay.html` without `?window=`. It can't be removed (its views
are switched with `!f-<view>-config on|off`), and the OBS sync never touches it.

How it works: the main source (no `?window`) still does everything: it reads chat, runs the commands,
saves, plays the sounds, answers. Extra windows only **display** what it saved (they follow it within a
fraction of a second), so the main source must stay in the scene collection, even hidden, and keep
**Shutdown source when not visible** unchecked. Up to 6 extra windows; a view can be in several windows at
once, and in the main card too, except the pomodoro, which shows in one window only (see below). A
window shows no title unless switched on; reactions
(laugh, applause…) appear in the main card's title only. A window not created yet shows a red bar saying
which command creates it.

| English | Français | Effect |
|---|---|---|
| `!f-windows` | `!f-fenetres` | Lists the extra windows and their views |
| `!f-windows-views right chat notes` | `!f-fenetres-vues droite chat notes` | Creates the window or sets its views (`none` = no view) |
| `!f-windows-views right +tasks` / `-chat` | `!f-fenetres-vues droite +taches` / `-chat` | Adds / removes views, keeping the others |
| `!f-windows-title right on` / `off` | `!f-fenetres-titre droite oui` / `non` | Shows the title in that window |
| `!f-windows-background right off` / `on` | `!f-fenetres-fond droite non` / `oui` | The window's background: off = fully transparent card, only the text shows (the main card: `!f-settings-background 0`). Also the panel's **Background** switch, or `background: false` in `config.appearance.js` |
| `!f-windows-enable right off` / `on` | `!f-fenetres-activer droite non` / `oui` | Switches the window off (it shows nothing, but keeps its settings and its OBS source) / back on. What it holds is off meanwhile: viewers' commands for views only it shows are ignored, and a pomodoro (graphic or bar) in it stays hidden, with no sounds or chat announcements (its timer keeps running). Also the panel's **Shown** switch, or `enabled: false` in `config.appearance.js` |
| `!f-windows-title right Chat corner` / `reset` | `!f-fenetres-titre droite Coin chat` / `défaut` | Gives that window its own title (shown) / back to the main title (also in the panel: Windows → the window → Title) |
| `!f-windows-pomo right on` / `off` | `!f-fenetres-pomo droite oui` / `non` | Moves the pomodoro line to that window / back to the main card (one window only) |
| `!f-windows-remove right` | `!f-fenetres-suppr droite` | Deletes the window (and its OBS source with the OBS connection on; otherwise it shows the red bar) |
| `!f-windows-obs right` | `!f-fenetres-obs droite` | Adds the window's OBS source again if it's missing (no name: every window's) |
| `!f-windows-reset` | `!f-fenetres-reset` | Back to `windows` in `config.appearance.js` |

**Layout of a window:** every `!f-layout-…` command takes the window's name, anywhere after the action:
`!f-layout-areas 2 right`, `!f-layout-columns right`, `!f-layout-place chat 1 right`, `!f-layout right`.
Without a name it's the main card (`main` also works). The control panel's layout editor has a
**Window** row to pick which one you edit.

**Names:** letters, digits, `-` or `_`, up to 20, not a number and not a word the commands already use
(`side`, `chat`, `rows`, `main`…); the bot says so if a name can't be used.

Streamer and admins only. Starting windows: `windows` in `config.appearance.js`. Changes are saved and kept in
presets; editing `windows` in `config.appearance.js` takes over again.

### One source for everything (canvas mode)

Instead of one OBS source per window, every window can be drawn **inside the main source**. The main source
then covers the whole OBS canvas (e.g. 1920×1080, transparent), and the main card and each window are boxes
placed in it. Nothing is ever added to or deleted from OBS when windows or presets change: loading a preset
only moves, shows or hides boxes, so the scene can't break on stream.

1. Switch it on: `!f-windows-mode canvas` (French `!f-fenetres-mode canevas`), or the control panel's
   🪟 Windows tab → **One source (canvas)**, or `windowMode: "canvas"` in `config.appearance.js`.
2. The main source must cover the OBS canvas. With the OBS connection on (see
   [Control panel](#control-panel-obs-dock)) this is automatic: the main source gets the canvas size and goes to
   the top left of the live scene, unscaled. Its size and place before are kept and come back with
   `!f-windows-mode sources`. Without the connection, set it yourself in the source's properties and transform.
3. Place the boxes: in the control panel, a miniature of the canvas shows the main card (green) and each
   window; drag a box to move it, its bottom-right corner to resize it. Clicking a box picks that window in
   the layout editor under it. Or from chat:

| English | Français | Effect |
|---|---|---|
| `!f-windows-mode` | `!f-fenetres-mode` | Says which mode is on |
| `!f-windows-mode canvas` / `sources` | `!f-fenetres-mode canevas` / `sources` | One source for everything / one source per window |
| `!f-windows-place right 75 3 23 45` | `!f-fenetres-placer droite 75 3 23 45` | x, y, width, height of window `right`, in % of the canvas |
| `!f-windows-place right 60 10` | `!f-fenetres-placer droite 60 10` | Moves it, same size |
| `!f-windows-place main 2 3 22 60` | `!f-fenetres-placer principale 2 3 22 60` | The main card's box |
| `!f-windows-place right` | `!f-fenetres-placer droite` | Says where it is |

- Places are kept in presets, so each preset can have its own arrangement. Starting places: `place: [x, y, w, h]`
  on a window and `mainPlace` in `config.appearance.js`.
- A window switched off (`!f-windows-enable right off`) disappears, does no work at all (its frame is unloaded)
  and keeps its place.
- The windows' own OBS sources from sources mode, if any, stay empty in canvas mode and can be deleted;
  `!f-windows-obs` does nothing then.
- Everything else works as before: views, layout, title, background and pomodoro per window.
- One browser source uses less memory than several. The source is as big as the canvas, though: keep the
  windows' backgrounds light if the PC is short on GPU.
- In the [playground](#preview-without-twitch), canvas mode turns the overlay into a 16:9 canvas with the
  windows inside, instead of separate frames.

## Commands and help

Every command is **`!f-<category>-<action>`**, then its arguments: `!f-tasks-add buy milk`,
`!f-tasks-done 2`, `!f-pomo-start 25 5 4`, `!f-presets-save evening`, `!f-settings-title Hello`.
Upper/lower case doesn't matter.

| Category | English | Français | Shortcut | Alone (`!f-tasks`) |
|---|---|---|---|---|
| Tasks | `tasks` | `taches` | `t` | Lists your tasks |
| Challenges | `challenges` | `defis` | `c` | Lists the challenges |
| Requests | `requests` | `demandes` | `rq` | Lists your requests |
| Thanks | `thanks` | `merci` | `th` | Your stream count |
| Chat view | `chat` | `chat` | | Help |
| Reactions | `reactions` | `reactions` | `r` | Help |
| Pomodoro | `pomo` | `pomo` | `p` | The pomodoro's state |
| Notes | `notes` | `notes` | `n` | Lists the notes |
| Layout | `layout` | `dispo` | | The current layout |
| Windows | `windows` | `fenetres` | | Lists the extra windows |
| Presets | `presets` | `profils` | | Lists the presets |
| Settings | `settings` | `reglages` | | Help |
| Languages | `lang` | `langue` | | The enabled languages (`!f-lang en fr` sets them) |
| GitHub | `github` (`about`) | `github` (`apropos`) | | The widget's version and GitHub link, for anyone (once every 30 s) |
| Help | `help` | `aide` | `h` | The categories you can use |

Singular forms, accents and a few synonyms work too (`task`, `tâche`, `défi`, `preset`, `admin` for
settings…); `lang.js` has every word.

- **Languages:** French words work like English ones (`!f-taches-ajout`, `!f-demandes-retirer`,
  `!f-dispo-lignes`), see [Language](#language). The bot replies in the language of the words used.
- **`config`:** each category that can be shown or switched off has a `config` action.
  `!f-tasks-config` alone says whether it's on ("Tasks: on."), `!f-tasks-config on` / `off` shows or
  hides it, and options set it up: `!f-tasks-config strike on`, `!f-requests-config limit 3`,
  `!f-reactions-config sounds off`, `!f-chat-config 12`. Each section below lists its options.
- **Unknown action** (`!f-tasks-foo`): the bot replies with that category's help.

**Shortcuts** (`shortcuts` in `config.features.js`): short words that replace a category or an action, in any
language. `!f-t-a buy milk` = `!f-tasks-add buy milk`, `!f-c-j 2` = `!f-challenges-join 2`.
An action shortcut works in every category that has that action. A list covers several actions with
one shortcut: `l: ["list", "laugh"]` means *list* in tasks (`!f-t-l`) and *laugh* in reactions
(`!f-r-l`); the first action the category has wins. With a shortcut, the bot replies in the language
you last used. Defaults:

| Categories | Actions |
|---|---|
| `t` tasks, `c` challenges, `rq` requests, `th` thanks, `r` reactions, `p` pomo, `n` notes, `h` help | `a` add, `d` done, `u` undo, `e` edit, `rm` remove, `l` list / laugh, `cfg` config, `j` join, `pt` points, `ap` applaud, `b` boo, `s` start, `h` help |

**Help:**

| English | Français | Shows |
|---|---|---|
| `!f-help` (or `!f-h`) | `!f-aide` | The categories **you** can use, with their shortcuts |
| `!f-tasks-help`, `!f-help-tasks` or `!f-help tasks` | `!f-taches-aide`, `!f-aide-taches` or `!f-aide taches` | The actions of that category that **you** can use |

A category's help groups its actions into everyone / Mods / Admin and shows action shortcuts as
`add/a`, e.g. `Tasks (!f-tasks- or !f-t-): add/a <text> · done/d [n] · … | Mods: clear @name · reset · …`.
Only what you can use is listed: viewers see the actions of the views currently shown (and requests,
reactions), moderators also get the Mods line, the streamer and admins see everything, even for views
that are off.

## Views

The list area under the title shows the views switched on. **By default none is on**: the overlay
shows only the title (and the pomodoro if on), and the panel shrinks to them.

| English | Français | Effect |
|---|---|---|
| `!f-tasks-config on` / `off` | `!f-taches-config oui` / `non` | Show / hide the co-work task list |
| `!f-challenges-config on` / `off` | `!f-defis-config oui` / `non` | Show / hide the challenges |
| `!f-chat-config on` / `off`, `!f-chat-config 12` | `!f-chat-config oui` / `non`, `!f-chat-config 12` | Show / hide the latest chat messages; a number sets how many (see [Chat view](#chat-view)) |
| `!f-thanks-config on` / `off` | `!f-merci-config oui` / `non` | Show / hide the thanks list (see [Thanks](#thanks)) |
| `!f-requests-config on` / `off` | `!f-demandes-config oui` / `non` | Show / hide the requests (normally automatic, see [Requests](#requests)) |
| `!f-notes-config on` / `off` | `!f-notes-config oui` / `non` | Show / hide the current note (see [Notes](#notes)) |
| `!f-challenges-config group challenges` / `users` | `!f-defis-config groupe defis` / `utilisateurs` | Group the challenges by challenge (default) or by user |

- Only the **streamer and admins** (`whoCanAdmin`) can switch views. `!f-tasks-config` (no argument)
  replies whether the view is on. The pomodoro and reactions have their own `config` (see
  [Pomodoro](#pomodoro), [Reactions](#reactions)).
- The overlay shows no copyright; it is in the replies to `!f-help` and `!f-github`.
- A **vertical label** on the left of the list names the current view (TASKS, CHALLENGES,
  REQUESTS, translated). Each view's label is on by default and can be switched off:
  `!f-tasks-config title off` (any view; French `!f-taches-config titre non`), the control panel
  (Windows → Main → Titles), or `viewLabels` in `config.appearance.js`. With several views on, each view scrolls down, pauses, scrolls back up, then after
  `viewSwitchDelaySeconds` (default 1) the next view fades in, starting from the top. A view short
  enough not to scroll stays `viewHoldSeconds` (default 8) instead. With a single view, the list just
  keeps scrolling down and up. These timings (and the scroll pauses, `scroll.pauseSeconds`, and the
  language switching, `languageSwitchSeconds`) change live: `!f-settings-timing hold 12 switch 2 pause 3
  languages 5` (French `!f-reglages-rythme maintien 12 changement 2 pause 3 langues 5`), `reset` = the
  config again, or the control panel (🔑 Admin → Queues & timing). Kept in presets.
- Starting state: `views` in `config.features.js` (`tasks`, `challenges`, `requests`, `thanks`, `chat`, `notes`, `groupChallengesBy`).
- While a view is off, viewers' commands for it are ignored (no reply). The streamer, admins and
  moderators can still prepare it. Turning a view off keeps its content.

## Chat commands

These are the **task** commands (co-work view). Challenge commands are under
[Challenges](#challenges), pomodoro commands under [Pomodoro](#pomodoro).

| English | Français | Who | Effect |
|---|---|---|---|
| `!f-tasks-add <text>` | `!f-taches-ajout <texte>` | see `whoCanUse` | Add a task. Several at once: `!f-tasks-add a; b; c` |
| `!f-tasks-done` / `!f-tasks-done 2` / `!f-tasks-done 1 3` / `!f-tasks-done all` | `!f-taches-fait` / `!f-taches-fait 2` / `!f-taches-fait tout` | own tasks | Mark done (no number = first open task) |
| `!f-tasks-undo 2` | `!f-taches-rouvrir 2` | own tasks | Reopen a task |
| `!f-tasks-edit 2 <text>` | `!f-taches-modif 2 <texte>` | own tasks | Rename a task |
| `!f-tasks-remove 2` / `!f-tasks-remove all` | `!f-taches-suppr 2` / `!f-taches-suppr tout` | own tasks | Delete tasks |
| `!f-tasks` or `!f-tasks-list` | `!f-taches` or `!f-taches-liste` | anyone | Bot lists your tasks in chat |
| `!f-tasks-clean` | `!f-taches-nettoyer` | anyone | Remove your own finished tasks |
| `!f-tasks-clean all` | `!f-taches-nettoyer tout` | streamer/mods | Remove everyone's finished tasks |
| `!f-tasks-clean absent` | `!f-taches-nettoyer absents` | streamer/mods | Remove all tasks of users who left |
| `!f-tasks-clean all absent` | `!f-taches-nettoyer tout absents` | streamer/mods | Both of the above |
| `!f-tasks-clear @name` | `!f-taches-vider @nom` | streamer/mods | Remove all tasks of one user |
| `!f-tasks-reset` | `!f-taches-reset` | streamer/mods | Empty the whole list |
| `!f-tasks-config check` / `!f-tasks-config strike` (optional `on`/`off`) | `!f-taches-config coche` / `!f-taches-config barre` (optional `oui`/`non`) | streamer/mods | Toggle the checkmark or the strikethrough on done tasks |
| `!f-tasks-config on` / `off` | `!f-taches-config oui` / `non` | streamer/admins | Show / hide the task list (see [Views](#views)) |

Shortcuts: `!f-t-a buy milk`, `!f-t-d 2`, `!f-t-l`… (see [Commands and help](#commands-and-help)).

**Who can use it:** `whoCanUse` (`everyone`, `subs`, `vips` or `mods`) plus `allowedUsers`, a list of
Twitch login names that are always allowed (e.g. `["kalli_gator", "julichan"]`; upper case and a
leading `@` don't matter). The streamer and moderators are always allowed. For "only these people",
set `whoCanUse: "mods"` and list them. Anyone not allowed gets "Sorry, you can't add tasks here." for
`!f-tasks-add` and is otherwise ignored.

**Changing access live** (streamer and admins): `!f-settings-access everyone|subs|vips|mods`
(`!f-reglages-acces toutlemonde|abonnes|vips|modos`) sets who can use the widget;
`!f-reactions-config access subs` (or `!f-settings-access reactions subs`) does the same for reactions
only. Saved, and included in presets; editing `whoCanUse` in `config.features.js` takes over again.

**Admins:** `whoCanAdmin` lists login names that can do everything the streamer can: views,
challenges, pomodoro, and all "streamer/mods" commands above (e.g. `["julichan"]`). The streamer is
always an admin. `whoCanMod` lists login names that get the moderator commands without the Twitch mod badge.

**Changing admins and mods live:** `!f-settings-admins add|remove <login>` and
`!f-settings-mods add|remove <login>` (`!f-reglages-admins ajout|suppr <login>`, `!f-reglages-modos …`);
without arguments they list them. Also in the control panel (🔑 Admin → Rights). Who may do it is
`whoSetsRights`: `"streamer"` (default) or `"admins"` (the streamer and admins); only the streamer changes
it live, with `!f-settings-rights streamer|admins` (`!f-reglages-droits …`). People listed in
`config.features.js` can't be removed live (🔒 in the panel). Live changes are kept with the widget's data
in OBS, not in presets.

| Who | Task commands | "streamer/mods" commands | Join / own points in challenges | `!f-settings-…`, views' `config`, challenge management, `!f-challenges-points 2 @user`, pomodoro |
|---|---|---|---|---|
| Streamer, admins (`whoCanAdmin` or added live) | ✔ | ✔ | ✔ | ✔ |
| Moderators (Twitch badge, `whoCanMod` or added live) | ✔ | ✔ | when opened | ✘ |
| `allowedUsers`, or matching `whoCanUse` | ✔ | ✘ | when opened | ✘ |
| Everyone else | ✘ | ✘ | ✘ | ✘ |

**Task numbers** are per user and shown on the overlay in front of each task (everyone's first task
is `1.`). `!f-tasks-done 2` completes *your* task 2. After a removal or cleanup, your remaining tasks are
renumbered from 1; the overlay and `!f-tasks-list` always show the current numbers.

**Absent user** = not in the channel's chatter list *and* no chat message for `absentAfterMinutes`.
The chatter list needs the bot to be the streamer or a moderator; otherwise only the inactivity rule
applies.

## Challenges

Named challenges ("Pushups", "Pages read"…) with points per person. They're numbered like tasks
(`1.`, `2.`…), and commands use those numbers.

```
1. PUSHUPS             grouped by challenge:        grouped by user:
  1. Azalia958   42    each challenge, people       each person (total points),
  2. julichan    35    ranked by points             their challenges
```

**Streamer and admins**

| English | Français | Effect |
|---|---|---|
| `!f-challenges-add Pushups` | `!f-defis-ajout Pompes` | Create a challenge (40 characters max, 20 challenges max) |
| `!f-challenges-rename 2 New name` | `!f-defis-renommer 2 Nouveau nom` | Rename challenge 2 |
| `!f-challenges-remove 2` | `!f-defis-suppr 2` | Delete challenge 2 and its points |
| `!f-challenges-clear` | `!f-defis-vider` | Delete all challenges |
| `!f-challenges-open 2 on` / `off` | `!f-defis-inscription 2 oui` / `non` | Let viewers join challenge 2 themselves (closed by default) |
| `!f-challenges-selfpoints 2 on` / `off` | `!f-defis-autopoints 2 oui` / `non` | Let viewers change their own points in challenge 2 (closed by default) |
| `!f-challenges-join 2 @name` / `!f-challenges-leave 2 @name` | `!f-defis-rejoindre 2 @nom` / `!f-defis-quitter 2 @nom` | Add / remove someone |
| `!f-challenges-points 2 @name +5` / `-5` / `10` | `!f-defis-points 2 @nom +5` / `-5` / `10` | Add, subtract, or set someone's points (joins them if needed) |
| `!f-challenges-config on` / `off` | `!f-defis-config oui` / `non` | Show / hide the challenges |
| `!f-challenges-config group challenges` / `users` | `!f-defis-config groupe defis` / `utilisateurs` | Group by challenge (default) or by user |

**Viewers** (only in challenges the streamer opened, and while the challenge view is on)

| English | Français | Effect |
|---|---|---|
| `!f-challenges` or `!f-challenges-list` | `!f-defis` or `!f-defis-liste` | Bot lists the challenges and their numbers |
| `!f-challenges-join 2` / `!f-challenges-leave 2` | `!f-defis-rejoindre 2` / `!f-defis-quitter 2` | Join / leave challenge 2, if joining is open |
| `!f-challenges-points 2 +5` / `-5` / `10` | `!f-defis-points 2 +5` / `-5` / `10` | Change your own points, if self-points are open (joins you if needed) |

Shortcuts: `!f-c-j 2`, `!f-c-pt 2 +5`, `!f-c-l`.

- Points are whole numbers, can go negative, and are kept until the challenge is removed.
- `@name` is the Twitch login name. Someone given points before they ever chatted is matched to
  their account as soon as they write in chat.
- `!f-tasks-reset` doesn't touch challenges, and removing a challenge doesn't touch tasks.

## Requests

A hidden extra: viewers ask the streamer to do something ("Sing the ending theme!"), and the
request appears on the overlay with their name under it, like a signature ("— name").

| English | Français | Who | Effect |
|---|---|---|---|
| `!f-requests-add <text>` | `!f-demandes-ajout <texte>` | **anyone** | Send a request. The requests view turns on by itself. Any text works, even one starting with "done" |
| `!f-requests-remove` / `!f-requests-remove 2` | `!f-demandes-retirer` / `!f-demandes-retirer 2` | the requester | Withdraw your latest request / your request 2 |
| `!f-requests` or `!f-requests-list` | `!f-demandes` or `!f-demandes-liste` | anyone | Bot lists your waiting requests |
| `!f-requests-done 2` | `!f-demandes-fait 2` | streamer, admins | Request 2 is done: removed, and the bot announces it in chat (✅) |
| `!f-requests-refuse 2` | `!f-demandes-refus 2` | streamer, admins | Request 2 is refused: removed, and the bot announces it (❌) |
| `!f-requests-clear` | `!f-demandes-vider` | streamer, admins | Remove all requests |
| `!f-requests-config limit 3` | `!f-demandes-config limite 3` | streamer, admins | How many requests each viewer may have waiting (1-20). Without a number: shows it |
| `!f-requests-config on` / `off` | `!f-demandes-config oui` / `non` | streamer, admins | Show / hide the requests view |

- **Anyone** can send one: `whoCanUse` and `allowedUsers` don't apply here. Shortcuts: `!f-rq-a <text>`,
  `!f-rq-rm`.
- One pending request per viewer by default (`requests.maxPerUser` in `config.features.js`, or
  `!f-requests-config limit`), 20 in total, 100 characters each. The live setting is saved and goes into
  presets; editing `maxPerUser` in `config.features.js` takes over again.
- When the last request is done, refused or withdrawn, the view turns itself off again. With other
  views on, requests take their turn in the rotation.
- Moderators can't complete or refuse requests; only the streamer and admins can.

## Chat view

The latest chat messages on the overlay, newest at the bottom, names in their chat colour and Twitch
emotes as images.

- Streamer and admins: `!f-chat-config on` / `off`; `!f-chat-config 12` shows the last 12 (1–30) and
  turns the view on. Default count: `chatView.count` in `config.features.js` (8). Also in the control panel.
- Left out: commands (anything starting with `!`), the widget bot's own replies, and the accounts in
  `chatView.ignoreUsers` (Nightbot, StreamElements, Streamlabs, Moobot, Fossabot by default).
- **Moderation is mirrored:** a message deleted by a moderator, a user timed out or banned, or a
  cleared chat disappears from the overlay too.
- Messages are kept in memory only (not saved): after a restart the view starts empty. While the chat view
  is off everywhere (main card and shown windows), no lines are kept: it starts empty when switched on.

**What the widget listens to:** only what the features switched on need. From Twitch, chat messages always
(the commands); the moderation events (deleted messages, timeouts and bans, cleared chat) only while the chat
view, the inbox or the chat history is on — switching the last of them off, or switching off or removing the
window that shows the chat, deletes those registrations on Twitch. From OBS, the panel messages always (with the
OBS connection on); scene changes only while a preset is assigned to an OBS scene.

## Notes

Markdown notes written by the streamer or admins (chat rules, today's plan, goals…), shown as a view.
There can be several **named notes**; one is shown at a time, and the vertical label shows its name.

| English | Français | Effect |
|---|---|---|
| `!f-notes` / `!f-notes-list` | `!f-notes` / `!f-notes-liste` | List the notes (▶ = the one shown) |
| `!f-notes-new rules` | `!f-notes-nouvelle regles` | Create a note; it becomes the current note (the one edited and shown) |
| `!f-notes-show rules` | `!f-notes-afficher regles` | Make it the current note and turn the view on |
| `!f-notes-add <line>` | `!f-notes-ajout <ligne>` | Add a line at the end. `\n` in the text starts a new line: `!f-notes-add # Rules\n- Be kind` |
| `!f-notes-insert 2 <line>` | `!f-notes-inserer 2 <ligne>` | Insert a line before line 2 |
| `!f-notes-edit 2 <line>` | `!f-notes-modif 2 <ligne>` | Replace line 2 |
| `!f-notes-remove 2` | `!f-notes-suppr 2` | Remove line 2 |
| `!f-notes-read [name]` | `!f-notes-lire [nom]` | The bot writes the note's numbered lines in chat, to find line numbers |
| `!f-notes-clear` | `!f-notes-vider` | Empty the current note |
| `!f-notes-rename <name>` | `!f-notes-renommer <nom>` | Rename the current note |
| `!f-notes-delete [name]` | `!f-notes-effacer [nom]` | Delete a note (default: the current one) |
| `!f-notes-config on` / `off` | `!f-notes-config oui` / `non` | Show / hide the view |

- Streamer and admins only. Shortcut: `!f-n-a # Rules` = `!f-notes-add # Rules`.
- Line editing works on the **current** note. To prepare another note without showing it,
  turn the view off (`!f-notes-config off`), `!f-notes-show` it, edit it, then turn the view back on.
- **Markdown:** `#`, `##`, `###` titles, `**bold**`, `*italic*`, `~~struck~~`, `` `code` ``, `- ` lists,
  `1. ` lists, `- [ ]` / `- [x]` checkboxes, `> ` quotes, `---` lines, emoji. Links show their text only.
  Each line is one block; an empty line (`\n\n`) adds a small gap.
- **config.features.js:** `notes: { show: "rules", pages: { rules: "# Chat rules\n- Be kind" } }` gives the
  starting notes. Editing this block replaces the notes edited live (like the other settings).
- Limits: 20 notes, 80 lines each, 300 characters per line, names up to 30 characters. The current note
  is kept in presets; the notes' contents are not.

## Thanks

A thank-you list of the **subscribers and followers present during the stream**, each with how many
streams they attended (`♥ Mevdione ×12`), most loyal first. Two groups: **Subscribers** (♥) first, then
**Followers** (♡). Each person appears once: a subscriber who also follows is in Subscribers, and a
follower who subscribes during the stream moves to Subscribers (still counted once for that stream).

- **Present** = wrote at least one chat message while the channel is **live**. Silent lurkers can't be
  counted. Chat while offline isn't counted.
- **Subscribers** are recognised by their chat badge (subscriber or founder). **Followers**: anyone else
  who chats is checked with Twitch once per stream. This needs the bot to be the streamer or a
  **moderator**, and the `moderator:read:followers` permission: if you logged in with `setup.html`
  before this feature, run it again (the control panel says so while followers can't be checked).
  Without it, only subscribers are counted.
- The **streamer** and the bot account are never listed, even with a subscriber badge.
- `thanks: { followers: false }` in `config.features.js` counts subscribers only (no headings then).
- **Only while shown:** with the Thanks view off everywhere (main card and shown windows; a switched-off window
  counts as off), nobody is counted and no follower is checked with Twitch.
- **Once per stream:** the overlay asks Twitch every 2 minutes whether the channel is live and which
  broadcast it is (only while the Thanks view is shown or the default title, which shows the live time, is in use). Each subscriber counts once per broadcast, however much they chat; a new broadcast
  starts a new "present" list, and the counts keep adding up.
- Saved with the rest of the overlay's data (OBS storage on the streaming PC), so counts survive
  restarts, including a restart in the middle of a stream.

| English | Français | Who | Effect |
|---|---|---|---|
| `!f-thanks-config on` / `off` | `!f-merci-config oui` / `non` | streamer, admins | Show / hide the list |
| `!f-thanks` | `!f-merci` | anyone | Bot replies with your own stream count |
| `!f-thanks-remove @name` | `!f-merci-suppr @nom` | streamer, admins | Remove someone from the counts |
| `!f-thanks-clear` | `!f-merci-vider` | streamer, admins | Reset all counts |

The control panel shows how many subscribers and followers are present and whether the stream is live,
with a Thanks toggle and a reset button. In the playground, Azalia958 (VIP) is a follower and
Lurky_Lou isn't; press "New stream" first so chat counts as live.

## Reactions

Viewers react with a command: the **title is replaced** for a moment by a smiley and their name
(`😂 Mevdione`, name in their chat colour), with a sound, then the title comes back.

| English | Français | Shows |
|---|---|---|
| `!f-reactions-laugh` (`!f-r-l`) | `!f-reactions-rire` | 😂 name (+ laughter once 3 people laugh) |
| `!f-reactions-applaud` / `!f-reactions-clap` (`!f-r-ap`) | `!f-reactions-applaudir` / `!f-reactions-bravo` | 👏 name (+ applause once 3 people applaud) |
| `!f-reactions-boo` / `!f-reactions-bouh` (`!f-r-b`) | `!f-reactions-bouh` / `!f-reactions-hou` | 👻 name (+ a ghostly "bouh!" once 3 people do it) |
| `!f-reactions-config on` / `off` | `!f-reactions-config oui` / `non` | Moderators: the whole feature (display, commands, sounds) |
| `!f-reactions-config sounds on` / `off` | `!f-reactions-config sons oui` / `non` | Moderators: the sounds only; reactions still show |

`!f-reactions` alone shows the reaction help.

- **Smileys bound to a reaction** count as its command, **sound included**: by default the Twitch emotes
  `LUL` → laugh, `SeemsGood` → applause, `DansGame` → boo. Anything can be bound: emoji (😂), emote names
  (KEKW) or words (xD), matched anywhere in a message, case ignored. Moderators:
  `!f-reactions-config bind laugh 😂 KEKW xD` (French `!f-reactions-config lier rire …`), `bind remove xD`,
  `bind clear`, `bind reset` (back to `config.features.js`), `bind` alone lists them; or the control panel's
  😂 Reactions tab. In config: `fun.smileyBinds: { laugh: [...], applause: [...], boo: [...] }`.
- **Other smileys in chat** react too, **never with a sound**: emoji (😂) and Twitch emotes (LUL, shown as their
  image). `fun.smileys`: `only` (default, messages made only of smileys: "😂😂" yes, "great 😂" no),
  `any` (any message with one, the first is shown) or `off`; moderators:
  `!f-reactions-config smileys only|any|off` (`!f-reactions-config smileys seuls|tous|non`).
  `fun.smileyList` limits which ones count, e.g.
  `["😂", "🤣", "👏", "LUL", "KEKW"]` (emoji as themselves, emotes by name; empty = all).
- **Streamer mentions:** a chat message that tags the streamer (`@Kalli_gAtor`) shows `📣 name` in the
  title the same way (`+x` for more people), **never with a sound**. The streamer's own messages and
  bots don't count. `fun.mentions` (on by default); moderators: `!f-reactions-config mentions on|off`.
- **Live settings** (moderators): `!f-reactions-config duration 8` (`!f-reactions-config duree 8`, 1–30 s),
  `!f-reactions-config sounds threshold 5` (`!f-reactions-config sons seuil 5`, people needed for a
  sound), `!f-reactions-config sounds cooldown 10` (`sons delai 10`, seconds between two sounds), and the
  smiley list with `!f-reactions-config smileys add 😂 LUL`, `remove …`, `list`, `clear`
  (`ajout`, `suppr`, `liste`, `vider`; empty list = all). Streamer and admins:
  `!f-reactions-config access everyone|subs|vips|mods` (who can react).
- Each reaction stays `fun.displaySeconds` (5 s). When more people send the **same** reaction, it shows
  `+x` (`😂 Mevdione +3`, each person counted once) without extending the 5 s. Different reactions
  wait their turn (up to 10), and same reactions already waiting merge the same way.
- A reaction's **sound plays only once at least `fun.soundMinUsers` (3) different people** sent the
  same reaction, once, when the 3rd joins (one person alone stays silent). Sounds also play at most
  once per `fun.cooldownSeconds` (10 s), so a burst doesn't stack audio. They go
  through the overlay, like the pomodoro sounds (see [Pomodoro sounds](#pomodoro-sounds), "Who hears it").
- `fun` in `config.features.js`: `enabled`, `sound`, `displaySeconds`, `whoCanUse` (`everyone` by default;
  moderators and `allowedUsers` always can), `cooldownSeconds`, `volume` and the sound files. The
  included `sounds/laugh.wav` (real crowd laughter, CC BY 3.0) and `applause.wav` (real audience,
  CC0) are recordings, `boo.wav` (ghostly "bouh!") is synthesized; sources and licences are in `sounds/CREDITS.md`.
  Replace any of them with recordings you like. Everything above is also in the control panel's 😂 Reactions tab.

## Pomodoro

A focus/break timer on its own line at the bottom of the card, e.g. `🍅 FOCUS 18:42 · 2/4`, `☕ BREAK 03:10 · 2/4`,
`⏸` when paused, `✅ DONE · 4/4` at the end. `2/4` is the current focus cycle out of the session's
maximum. **Only the streamer and `whoCanAdmin` users** can control it; moderators and viewers are ignored.

| English | Français | Effect |
|---|---|---|
| `!f-pomo` | `!f-pomo` | Bot replies with the current state |
| `!f-pomo-config on` / `off` | `!f-pomo-config oui` / `non` | Show / hide the pomodoro |
| `!f-pomo-start` or `!f-pomo-start 50 10 3` | `!f-pomo-demarrer 50 10 3` | Start a session: focus minutes, break minutes, max cycles (defaults from `config.features.js`: 25 / 5 / 4). Also shows it |
| `!f-pomo-pause` / `!f-pomo-resume` | `!f-pomo-pause` / `!f-pomo-reprendre` | Pause / continue |
| `!f-pomo-skip` (or `-next`) | `!f-pomo-passer` (or `-suivant`) | End the current phase now and go to the next |
| `!f-pomo-stop` | `!f-pomo-arret` | End the session |
| `!f-pomo-config auto on` / `off` | `!f-pomo-config auto oui` / `non` | Chain focus and break automatically, until the last cycle |
| `!f-pomo-config cycles 6` | `!f-pomo-config cycles 6` | Change the session maximum (not below the current cycle) |

Shortcuts: `!f-p-s 25 5 4` starts a session.

**Pomodoro graphic:** instead of the line, the pomodoro can be a view of its own, animated with the time
left in the phase, with the status and the time left written over it and the cycles as dots. Nine styles:

- **Ring** (`ring` / `anneau`): a ring that drains, a dot travelling along its end, the minute ticks going out.
- **Tomato** (`tomato` / `tomate`): a tomato emptying like a liquid, its surface waving and its leaves
  swaying while the timer runs.
- **Hourglass** (`hourglass` / `sablier`): sand running from the top bulb to the bottom; the glass flips
  over at each new phase.
- **Bar** (`bar` / `jauge`): a wide gauge draining from the right, stripes moving inside. Suits a wide strip.
- **Astral** (`astral` / `astral`): a night sky; a glowing orbit trail shrinks as the time runs out, a
  small ringed planet travelling at its end; stars twinkle, a shooting star now and then.
- **Tech** (`tech` / `tech`): a HUD; 48 segments light up with the progress, a percentage, rings spinning,
  a scan line sweeping a hexagon, monospace digits.
- **Nature** (`nature` / `nature`): a plant grows in its pot as time goes by: stem, leaves one by one, a
  flower blooming at the end; it sways in the breeze under a turning sun.
- **Writing** (`writing` / `ecriture`): a ruled sheet fills with handwritten lines as time goes by, the
  quill writing along; a new page slides in at each new phase.
- **Reading** (`reading` / `lecture`): an open book (cover in the phase color); the lines read darken, the
  current one is underlined, the pages move from the right stack to the left, a page turns now and then.

Tomato red while focusing, green on a break; it blinks while paused or waiting to start. It's a view like the
others: give it its own area (`!f-layout-areas 2`, `!f-layout-place pomodoro 2`) or an extra window
(`!f-windows-views right +pomodoro`). It fits the area's size.

| English | Français | Effect |
|---|---|---|
| `!f-pomo-config graphic on` / `off` | `!f-pomo-config graphique oui` / `non` | Show the graphic in the main card / back to the line |
| `!f-pomo-config style tomato` | `!f-pomo-config style tomate` | Graphic style: ring, tomato, hourglass, bar, astral, tech, nature, writing, reading (alone: the current one) |

- **One place only:** the pomodoro shows in a single window. The ring is in one window at a time
  (turning it on somewhere removes it from the others), and while it's shown no line appears anywhere.
- Turning the ring on also shows the pomodoro; `!f-pomo-config off` hides it, ring included.
- Colors: `pomoFocus` and `pomoBreak` in `config.appearance.js` → `colors`; starting style: `pomodoroStyle` in
  `config.appearance.js`; starting view: `views.pomodoro` in `config.features.js`. The style is kept in presets.
- Control panel: **Pomodoro graphic** button with the views, and a **Graphic style** menu in the Pomodoro section.

- **Session:** focus 1 → break → focus 2 → … → last focus → done. There's no break after the last
  focus.
- **Without auto mode**, each phase waits at its start (`⏸`) until `!f-pomo-resume`; the bot says so
  in chat.
- **Chat announcements** at each switch ("Break time!", "Back to focus!", "Session complete"), in
  the language of the streamer's last `!f-pomo-…` command. Turn off with `pomodoro.announce: false`.
- **Limits:** focus 1–180 min, break 1–60 min, 1–20 cycles.
- The timer is saved like the tasks and keeps running while OBS is closed. Editing the `pomodoro`
  block in `config.features.js` resets the timer to the new defaults.

### Pomodoro sounds

`pomodoro.sounds` in `config.features.js` sets one sound per event. Empty = silent (the default).

| Setting | Plays when |
|---|---|
| `focusStart` | A focus really starts: `!f-pomo-start`, auto mode after a break, or `!f-pomo-resume` on a waiting focus |
| `focusEnd` | A focus ends (time up or `!f-pomo-skip`) |
| `breakStart` / `breakEnd` | Same for breaks |
| `sessionEnd` | The last focus ends; uses `focusEnd` if empty |
| `volume` | 0 to 1 (default 0.8) |

- Use a file next to `overlay.html` (e.g. `"sounds/chime-up.wav"`) or a URL. Three original chimes
  are included: `chime-up.wav`, `chime-down.wav`, `chime-done.wav`.
- Resuming after a pause mid-phase plays nothing. When an end and a start happen together (auto
  mode), they play one after the other. Phases that ended while OBS was closed play nothing.

**Who hears it:** in the browser source properties, **Control audio via OBS**:
- checked: the overlay appears in OBS's audio mixer as its own source. It goes to the stream, and the
  streamer hears it only with monitoring on (Advanced Audio Properties → Audio Monitoring).
- unchecked: it plays on the PC's speakers. It reaches the stream only if desktop audio is captured.

For sounds **only on the stream**: check *Control audio via OBS* and leave monitoring off. Also:
the overlay must be in the scene that's live (use "Add Existing" to put the same source in several
scenes), its mixer slider not muted, and, with several audio tracks, on the track sent to the stream.
Quick test: `!f-pomo-start 1 1 1`. The overlay's meter in the audio mixer should move, and the end
sound plays one minute later.

## Control panel (OBS dock)

`control.html` is a control panel for the streamer, docked inside OBS. It sends the streamer/admin
commands from its command bar and a few tabs, and nothing appears in chat (except announcements meant for
viewers, like "✅ Request 1 done"). The chat commands keep working too.

It's one column made for a small dock (300 × 400 is fine): the connection, the current OBS scene, the
🖥 panel language and the 🌐 widget languages on top, then a row of tabs (icons; their names show when the dock is wider than 640 px), the chosen tab in
the middle, and a **command bar** at the bottom. Type any command there (the `!f-` can be left out): as in
the playground, guidance opens above it while you type (categories, actions with their arguments, what they
do, examples), Tab completes, Enter sends. Commands are sent as the streamer.

Most things are done with commands in the bar (pomodoro, requests, challenges, views, title…); the tabs keep what
is easier with buttons:

- **🪟 Windows**: pick a window (Main or an extra one) and edit its layout, as in the playground (see
  [Layout](#layout-split-areas)). Every window has its **Views** (click to switch on / off, lit = on).
  The main window also has its **Features** the same way (pomodoro timer, inbox, inbox questions, chat
  history) and view **Titles** and its OBS source (in the scene / hidden / in
  another scene / missing, with its size) with Show / Hide. An extra window also gets its **Background** switch (off = fully transparent), its **Shown** switch (off = it shows nothing but keeps its settings and its OBS
  source, so nothing appears or disappears in OBS), title, pomodoro bar, 🗑 and its layout; its OBS source is managed from the main window's settings (or `!f-windows-obs`).
  A field creates a new window.
- **✉ Inbox** (badge: unread) and **🕘 Chat history**: shown only while switched on. Switched off, the
  overlay does no work for them either (no per-message tracking, nothing sent to the panel).
- **💾 Presets**.
- **😂 Reactions**: switches for reactions, their sounds and streamer mentions; the sound trigger (people
  needed, pause between sounds, how long a reaction shows); the smileys bound to each reaction (add / ✕);
  smileys in chat.
- **🛡 Moderation**: **Tasks** (clear finished, reset all, checkmark / strikethrough).
- **🔑 Admin**: **Who can use** (the widget, reactions, requests per viewer), **Queues & timing** (how
  long a short view stays, the wait before the next view, the scroll pauses and speed, the language
  switching; "Back to config"), **Thanks** (reset the attendance counts) and **Rights** (who can change admins and mods;
  admins and mods, 🔒 = from `config.features.js`, others removable; add by login).

The last tab used is remembered.

Destructive buttons (remove, stop, reset, clear) need a second click within 3 seconds.

**Two language selectors:** 🖥 is the panel's own display language (this dock only, remembered): **Auto**
follows the widget's first language, or pick one. 🌐 sets the widget's languages: what viewers see and the
command words chat accepts (same as `!f-lang`). Preview the panel without OBS: `control.html?demo`.

**How it works:** the panel and the overlay talk through OBS's built-in WebSocket server (OBS 28 or
newer), so they work whatever the browser source setup.

**Setup (once):**
1. OBS → **Tools → WebSocket Server Settings** → check **Enable WebSocket server**. Click **Show
   Connect Info** and copy the **Server Password** (and port, normally 4455).
2. In `config.connection.js`: `obsWebSocket: { enabled: true, url: "ws://127.0.0.1:4455", password: "<that password>" }`.
3. Refresh the overlay's browser source.
4. OBS → **Docks → Custom Browser Docks**: name `Faelyn`, URL = the full path of `control.html` as a
   file URL, e.g. `file:///C:/Users/<you>/faelyn-twitch-widget/control.html`. Apply, then place the dock.

The dot at the top of the panel shows the connection: green = connected to the overlay, orange =
connected to OBS but the overlay isn't answering (is it in a scene and refreshed?), red = not
connected (check the WebSocket settings and password). **The password gives control of OBS: never
show `config.connection.js` on stream.**

## Presets

Save the current display settings under a name and restore them in one go, e.g. "Study session" (tasks +
pomodoro, 2 areas) vs "Just chatting" (chat + requests).

- **Kept in a preset:** views and challenge grouping, layout, extra windows (views, layout, title) and where the pomodoro shows, title, languages, checkmark / strikethrough,
  chat view count, pomodoro durations / cycles / auto / shown (not a running session), reaction switches
  and settings (reactions, sounds, smileys and their list, bound smileys, mentions, duration, sound threshold
  and pause), view titles, queue timings, access (widget, reactions), requests per viewer, which note is
  shown, background, scroll speed, inbox / history switches and inbox questions.
- **Never in a preset:** viewers' data (tasks, challenge points, requests, thanks counts, inbox).
- **Control panel / playground:** a Presets section: name + "Save current", a list with Load and 🗑
  (second click to confirm). **Export…** shows all presets as text to copy (backup or sharing);
  **Import** takes pasted text and adds those presets.
- **Chat** (streamer and admins):

| English | Français | Effect |
|---|---|---|
| `!f-presets-save Study session` | `!f-profils-sauver Révisions` | Save the current settings (replaces a preset of the same name) |
| `!f-presets-load Study session` | `!f-profils-charger Révisions` | Restore them |
| `!f-presets-remove Study session` | `!f-profils-suppr Révisions` | Delete |
| `!f-presets` or `!f-presets-list` | `!f-profils` or `!f-profils-liste` | Bot lists the presets |
| `!f-presets-scene Study scene = Study session` | `!f-profils-scene Scène révisions = Révisions` | Assign a preset to an OBS scene (empty after `=` removes it; alone = the list) |

Up to 20 presets, saved with the overlay's data. Editing a setting in the settings files still takes over.

**Presets by OBS scene:** with the OBS connection on (see [Control panel](#control-panel-obs-dock)), a
scene can have a preset: when that scene goes live (switching scenes in OBS, or a Studio Mode transition),
the overlay loads it. Scenes without one change nothing, so live tweaks stay until a scene with a preset
comes. Set them with `!f-presets-scene <OBS scene> = <preset>` or in the control panel (💾 Presets →
Presets by OBS scene: pick the scene and the preset, **Assign**; ✕ removes). Deleting a preset removes its
scene assignments.

## Inbox & chat history (control panel)

So the streamer doesn't miss a message. Both live in the control panel (and the playground), never on
stream. **Both are off by default**: turn each on with its On/Off button in the panel, `!f-settings-inbox on|off` /
`!f-settings-history on|off` (`!f-reglages-boite oui|non` / `!f-reglages-historique oui|non`, streamer and admins), or
`inbox.enabled` / `history.enabled` in `config.features.js`. While off, nothing is collected (turning history off
also empties it). Presets remember both switches.

**Inbox:** keeps messages until the streamer marks them read.
- 📣 every message tagging the streamer (`@channel`);
- 🆕 **new chatters**: someone's first message since the widget started tracking. To avoid flagging
  everyone at first, this starts after the widget has watched chat for `inbox.learnHours` (6 h);
- ❓ **questions** (messages ending with "?"): off by default, `inbox.questions: true` to turn on.
  Live: `!f-settings-inbox questions on|off` (`!f-reglages-boite questions oui|non`).

Filter by kind (all / mentions / questions / new) and **by user**, show unread only, click a message to
mark it read or unread, "mark all read", "clear read". A soft ping plays in the panel dock on new
items (the 🔔 button mutes it). Unread items are saved and survive restarts; up to `inbox.keep` (100).

**Chat history:** search the last `history.size` (200) messages of the session by words and/or
user. Kept in memory only (not saved).

Messages deleted by moderators (or from users timed out / banned, or a cleared chat) disappear from the
inbox and the history too. Settings: `inbox` in `config.features.js`.

## Releases and updates

Each version is published on the [Releases page](https://github.com/julichan/faelyn-twitch-widget/releases)
as `faelyn-twitch-widget-X.Y.Z.zip`, with its notes (the same as in [CHANGELOG.md](CHANGELOG.md)). The
version you run shows on the playground's title, in the control panel's top line (hover it) and in the
overlay's browser console.

**Updating:** your settings are in `config.connection.js`, `config.features.js` and `config.appearance.js` (or in your
`config.override.js`, see Setup → Your overrides), and your data (tasks, challenges, notes, presets, login…) is saved in
OBS, not in the files.

*With all your settings in `config.override.js`:* unzip the new version over the old folder and refresh the OBS
sources (step 4). Your file isn't in the zip, so it stays as it is.

*Otherwise:*
1. Keep a copy of your three settings files.
2. Unzip the new version over the old folder (same place, so OBS keeps finding `overlay.html` and
   `control.html`).
3. Put your `config.connection.js` back. For `config.features.js` and `config.appearance.js`, put yours back too, unless the
   changelog says they gained settings you want: then copy your values into the new files. Coming from
   1.0.0, the files were renamed: your `connection.js`, `features.js` and `appearance.js` become
   `config.connection.js`, `config.features.js` and `config.appearance.js` (delete the old ones).
4. In OBS, **Refresh cache of current page** on the overlay sources and the control panel dock.

**Test overrides:** to try things with your own OBS without touching your settings files, create
`config.test.js` next to them. It is written like `config.override.js` (Setup → Your overrides) and loaded
right after it, so it wins over both your settings and your overrides:

```js
FAELYN_WIDGET_OVERRIDE({
  obsWebSocket: { enabled: true, password: "my-test-password" },
});
```

It is git-ignored and never part of a release. Without it, the browser console shows one harmless
"file not found" line for it.

**Versions** follow [semantic versioning](https://semver.org): a patch (1.0.**1**) fixes things, a minor
version (1.**1**.0) adds features, a major version (**2**.0.0) may need changes in your settings files.

**Publishing a release** (maintainers): set the number in `version.js`, add a `## X.Y.Z — date` section at
the top of `CHANGELOG.md`, commit, then `git tag vX.Y.Z && git push origin vX.Y.Z`. A GitHub Actions
workflow (`.github/workflows/release.yml`) checks both, builds the zip and publishes the release with that
changelog section as its notes.

## Setup

### 1. Choose the bot account

Either the streamer's own account (simplest: replies come from the streamer), or a separate bot
account. A separate bot account should be made **moderator** (`/mod botname` in chat): needed
for absent detection and so replies aren't slowed by chat restrictions.
Replies go out at once; when several follow each other, the bot spaces them 1.6 s apart (Twitch's
limit for ordinary accounts), or 0.4 s once it sees it is the streamer, a moderator or a VIP (from the
badges on its own messages).

### 2. Register a Twitch app (once)

1. Log in to <https://dev.twitch.tv/console> (any account; two-factor authentication must be on) →
   **Applications** → **Register Your Application**:
   - Name: anything unique, e.g. `yourname-faelyn-widget`
   - OAuth Redirect URL: `https://localhost` (required by the form, never used: the login uses the device-code flow)
   - Category: Chat Bot
   - Client type: **Public**
2. Copy the **Client ID**.

### 3. Log in the bot account

1. Open `setup.html` in a normal browser, **off stream** (it shows a login code).
2. Paste the Client ID → **Connect**.
3. On twitch.tv, logged in as the **bot account**, open the shown link and enter the code.
4. The page shows two lines (`clientId`, `refreshToken`). Paste them into `config.connection.js`.

The overlay then renews its login automatically every few hours. Re-run `setup.html` only if the
overlay shows *"Twitch login expired"*. That happens if OBS wasn't opened with the overlay for
30 days, or if the token was used in a second place (below).

**Rules for the token:**
- Never show `config.connection.js` on stream or send it to anyone. It gives access to the bot account's chat.
- Use it in **one** running overlay only. Each renewal invalidates the previous token, so a second
  copy (another PC, or opening `overlay.html` in a browser without `?demo`) logs the other out. To
  show the list in several OBS scenes, add the same source with **Add Existing**, not a new
  browser source.

### 4. Configure

The settings are split into three files, each opened with any text editor (Notepad is fine):

| File | What it holds | Share it? |
|---|---|---|
| `config.connection.js` | `channel` (required), the Twitch login (`clientId`, `refreshToken`) and the OBS WebSocket password | **Never**: never show it on stream |
| `config.features.js` | Command `shortcuts`, rights (`whoCanUse`, `allowedUsers`, `whoCanAdmin`, `whoCanMod`, `whoSetsRights`), `languages`, starting `views`, `notes`, inbox and history, requests per viewer, task limits, reactions (`fun`), `pomodoro` | Yes |
| `config.appearance.js` | `title`, `layout`, extra `windows` (`windowMode`, `mainPlace`), colors, fonts, `checkmark` / `strikethrough`, ordering, scrolling and switching speeds | Yes |

For a first run, only `channel` and the login lines in `config.connection.js` are needed. `checkmark` / `strikethrough`
are each `true` or `false`, both on by default. Changing a setting in a settings file
overrides what mods switched live.

### Your overrides (optional)

Instead of editing the three files, put only the settings you change in your own `config.override.js`, next to
them. It is loaded after the three files by the overlay, the control panel and the playground, and any setting
from them can go there:

```js
FAELYN_WIDGET_OVERRIDE({
  channel: "yourchannel",
  clientId: "…",
  refreshToken: "…",
  obsWebSocket: { enabled: true, password: "…" },
  languages: ["fr"],
  title: "Study with me",
  colors: { background: "#1b2a3a" },
});
```

- Objects are merged one level deep: `obsWebSocket: { password: "…" }` or `colors: { background: "…" }` keeps
  the other fields of the file; anything else (texts, numbers, lists) replaces the file's value.
- The file is never in a release zip, so updating never overwrites it (Releases → Updating).
- It holds whatever you put in it: with the login lines or the OBS password, **never show it on stream**, as
  `config.connection.js`.
- Without it, the browser console shows one harmless "file not found" line for it.

### 5. Add to OBS

1. Sources → **+** → **Browser** → **Create new**.
2. Check **Local file**, pick `overlay.html`.
3. Width/height e.g. `380 × 600`. The list fits itself to that size:
   - Long tasks and long names wrap onto several lines, even without spaces (URLs, "aaaa…"). There
     is never a horizontal scrollbar.
   - When the list is taller than the source, it scrolls slowly down, pauses, scrolls slowly back
     up, pauses, and repeats. No scrollbar is drawn. Set the speed and pauses with `scroll` in
     `config.appearance.js` (`speed` in pixels per second, default 25; `pauseSeconds`, default 3).
4. Leave **Shutdown source when not visible** unchecked. Otherwise tasks typed while the source
   is hidden are missed.

Tasks and the login are saved in OBS's browser storage and survive OBS restarts. After editing
a settings file, click **Refresh cache of current page** in the source properties.

A red bar at the bottom of the overlay means something needs attention (login, connection). It
disappears once solved.

### Styling

All colors are in `config.appearance.js` → `colors`, as hex codes: `#RGB`, `#RRGGBB`, or with transparency
`#RGBA` / `#RRGGBBAA` (`00` = invisible, `FF` = solid).

| Setting | Colors |
|---|---|
| `background` | Panel background |
| `backgroundOpacity` | `0` (fully transparent) to `1` (solid); multiplied with the hex code's own alpha |
| `title` / `titleLine` | Title text / line under it |
| `userName` | User names; empty = each user's Twitch chat color |
| `number` | Task numbers |
| `text` / `doneText` | Open task text / finished task text |
| `secondary` | Done counter (`1/3`) and the empty-list hint |
| `checkbox` | Empty checkbox border |
| `done` | Ticked checkbox fill and strikethrough line |
| `checkmark` | The ✔ itself |

Transparency examples: `background: "#100e17", backgroundOpacity: 0.5` and
`background: "#100e1780"` look the same. `background: "#00000000"` (or `backgroundOpacity: 0`)
removes the panel entirely. An invalid code shows a red notice on the overlay naming the setting.

### Title

The title line is always shown. `title` in `config.appearance.js` sets your own text, e.g. `"Study with me"`.
Without one, the **default title** is the channel name with the clock, plus the live time while the
stream is live: `KALLI_GATOR · 🕒 21:34 · 🔴 1:23:06`.

The streamer and admins can change it from chat:

| English | Français | Effect |
|---|---|---|
| `!f-settings-title Study with me` | `!f-reglages-titre Révisions du soir` | Set the title (60 characters max) |
| `!f-settings-title off` | `!f-reglages-titre non` | Back to the default title (channel + clock) |
| `!f-settings-title reset` | `!f-reglages-titre défaut` | Back to the `title` in `config.appearance.js` |
| `!f-settings-title` | `!f-reglages-titre` | Bot replies with the current title |

A title set from chat is saved and survives OBS restarts. Editing `title` in `config.appearance.js` replaces
it. Reactions (`!f-reactions-laugh`, `-applaud`, `-boo`) briefly replace the title (see [Reactions](#reactions)).

### Fonts

`fonts` in `config.appearance.js` sets family and size separately for the **title**, **user names**,
**tasks** (also challenge and request rows) and the **pomodoro** line:

```js
fonts: {
  title:    { family: "", size: 18 },
  userName: { family: "", size: 15 },
  task:     { family: "", size: 14 },
  pomodoro: { family: "", size: 16 },
},
```

- `size`: pixels (`14`) or a CSS size (`"1.1em"`). The done counter (`1/3`) and checkboxes scale
  with the user-name and task sizes.
- `family`: any font installed on the streaming PC (`"Comic Sans MS"`), or a Google Fonts name also
  listed in `googleFonts: ["Poppins"]` (loaded from the internet by OBS). Empty = default system
  font. A font that isn't available falls back to the default.

Corner radius: `--radius` at the top of `overlay.html`.

**Live** (streamer and admins): `!f-settings-background 0.6` or `!f-settings-background #102030 0.6`
(`!f-reglages-fond …`) changes the card background's opacity (0–1, or a percentage) and colour;
`!f-settings-scroll 40` (`!f-reglages-defilement 40`) sets the scroll speed in px/s. Both are saved and kept in presets.

Preview colors without editing `config.appearance.js`: `overlay.html?demo&bg=1b2a3a&opacity=0.5`. Add
`&scene` to draw a striped test background, and `&blur=8` to blur it behind the panel.

**Background blur is a preview-only effect.** OBS draws each source separately, so a browser
source can't see, let alone blur, the game or camera behind it. To get the frosted-glass look on
stream, blur the source *behind* the panel inside OBS, for example with the "Composite Blur"
plugin and a mask the size of the panel.

## Notes

- Replies are sent at most one every 1.6 s; bursts are queued.
- During a shared-chat session, only messages from this channel's own chat are used.

## Licence

[Apache License 2.0](LICENSE): free to use, copy and modify, including commercially. Copies and
modified versions must keep the [NOTICE](NOTICE) file (credit to julichan) and say what they changed.
The licence gives no right to use the name "Faelyn" or the author's name for a modified version.
Sounds from other authors keep their own licences ([sounds/CREDITS.md](sounds/CREDITS.md)).
