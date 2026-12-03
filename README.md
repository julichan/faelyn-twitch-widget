# Faelyn Twitch Widget

Chat-driven overlay for a Twitch stream: a title line, a list area with views switched on from chat,
and a pomodoro timer line at the bottom. The views: a **co-work task list** (viewers add and tick their
own tasks) and **challenges** (points per person, ranked). A bot replies in chat. The streamer's
tasks are treated exactly like everyone else's.

Built on Twitch's current chat API: EventSub WebSocket (`channel.chat.message`) to read chat, Helix
`POST /chat/messages` to reply, and OAuth Device Code flow to log in. No IRC, no server, no
third-party service.

Files: `overlay.html` (the OBS page, styles at the top), `widget.js` (logic), `challenges.js`
(challenge view), `requests.js` (request view), `connection.js` / `features.js` / `appearance.js` (settings, see Setup → Configure), `lang.js` (English and French texts and command words),
`setup.html` (one-time login), `control.html` / `control.js` / `obsbridge.js` (OBS control panel), `sounds/` (pomodoro chimes, boo/laugh/applause), `demo.mp4` (short video), `playground.html` / `playground.js` (interactive try-out), `layouteditor.js` (drag-and-drop layout editor), `inboxui.js` (inbox & history), `presetui.js` (presets), `chatview.js` (chat view).

[Watch the demo video](demo.mp4): commands typed in chat and the overlay reacting.

## Preview without Twitch

Nothing here touches Twitch or the real list.

- **`playground.html`** (best way to try everything): one overlay next to a fake Twitch chat. Pick who
  is typing (streamer, moderator, subscriber, VIP, viewer), type `!f-…` commands or click the
  shortcut buttons (each shows the command it types), and watch the overlay react and the bot reply.
  Settings at the top: language (English / French / both), background opacity, test background,
  "New stream" (for the Thanks counts) and reset. Card size: Width / Height fields above the overlay,
  a presets dropdown, or drag its bottom-right corner, like changing the OBS source's Width × Height. Pomodoro durations can be as short as 0.1 min
  there, to watch phases switch. The state is kept while the tab is open.

- `overlay.html?demo`: a scripted demo where tasks appear one by one. Options: `&lang=fr` or `&lang=en,fr`,
  `&check=0|1`, `&strike=0|1`, `&title=Study%20with%20me`, `&pomo=focus|break|paused|ready|done`, `&long`
  (adds long texts), `&start=bottom`, `&views=tasks,challenges` (default: tasks), `&group=user`,
  `&view=challenges` (start on the challenges turn).

## Language

`languages` in `features.js` lists the enabled languages, e.g. `["en", "fr"]` or just `["fr"]`.

- **Overlay texts** (pomodoro labels, empty-list hint, red notices) switch between the enabled languages every
  `languageSwitchSeconds` (default 3) with a short fade. With a single language nothing switches.
- **Commands** work in every enabled language (`!f-task` and `!f-tache` on a bilingual stream). Commands
  of a language that isn't enabled are ignored.
- **Bot replies** use the language of the command typed: `!f-tache` gets a French reply, `!f-task` an
  English one.
- Task text is whatever viewers type and is never translated.
- A mod changes the list live: `!f-tasklang en fr`, `!f-languetache fr`.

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
| `!f-layout` | `!f-disposition` | Bot replies with the current layout |
| `!f-layout 3` | `!f-disposition 3` | Number of areas (1–6), equal sizes |
| `!f-layout rows` / `columns` | `!f-disposition lignes` / `colonnes` | Stacked / side by side |
| `!f-layout sizes 50 30 20` | `!f-disposition tailles 50 30 20` | Area sizes (relative, one per area) |
| `!f-layout chat 2` / `!f-layout chat auto` | `!f-disposition chat 2` / `auto` | Pin a view to an area / unpin it |
| `!f-layout reset` | `!f-disposition défaut` | Back to `layout` in `appearance.js` |

**Card size:** the card fills the OBS browser source, so its size is the source's Width × Height.
The control panel's Layout section shows the overlay's source and its size, with Width / Height fields
and presets (Tall 380×600, Tall XL 420×900, Wide strip 900×300); Apply resizes the source in OBS and
the content reflows. The panel finds the source by itself (the browser source showing
`overlay.html`); if it can't, set its name in `connection.js` → `obsWebSocket.sourceName`. Resizing this
way is better than dragging the source's red frame in the scene, which stretches the picture instead.
Stacked areas suit a tall card, side-by-side areas a wide strip.

Streamer and admins only. Starting layout: `layout` in `appearance.js` (`areas`, `direction`, `sizes`,
`assign` such as `{ chat: 2 }`). Changes are saved; editing `layout` in `appearance.js` takes over again.

## Commands and help

Every command starts with **`!f-`**: `!f-task`, `!f-tache`, `!f-pomo`… The prefix is `commandPrefix` in
`features.js`. It can't start with `/` or `.`: Twitch keeps those for its own commands and never sends
them to chat (the widget then falls back to `!f-` and shows a red notice). Bot replies and on-screen
hints always show the prefix in use. Upper/lower case doesn't matter.

| English | Français | Shows |
|---|---|---|
| `!f-help` | `!f-aide` | The commands **you** can use, in chat |

- Viewers see the commands of the views currently shown (tasks, challenges) plus requests.
- Moderators also see the moderator commands; the streamer and admins see everything (admin,
  challenges management, pomodoro), even for views that are off.
- The list is packed into as few chat messages as possible (two for the streamer).

## Views

The list area under the title shows the views switched on. **By default none is on**: the overlay
shows only the title (and the pomodoro if on), and the panel shrinks to them.

| English | Français | Effect |
|---|---|---|
| `!f-mode tasks on` / `off` | `!f-mode taches oui` / `non` | Show / hide the co-work task list |
| `!f-mode challenges on` / `off` | `!f-mode defis oui` / `non` | Show / hide the challenges |
| `!f-mode chat on` / `off`, `!f-mode chat 12` | `!f-mode chat oui` / `non`, `!f-mode chat 12` | Show / hide the latest chat messages; a number sets how many (see [Chat view](#chat-view)) |
| `!f-mode thanks on` / `off` | `!f-mode merci oui` / `non` | Show / hide the thanks list (see [Thanks](#thanks)) |
| `!f-mode requests on` / `off` | `!f-mode demandes oui` / `non` | Show / hide the requests (normally automatic, see [Requests](#requests)) |
| `!f-mode group challenges` / `users` | `!f-mode groupe defis` / `utilisateurs` | Group the challenges by challenge (default) or by user |

- Only the **streamer and admins** (`whoCanAdmin`) can use `!f-mode`.
- The copyright runs vertically along the right edge, and only while a view is shown; cards with
  just a title, pomodoro or clock stay clean.
- A **vertical label** on the left of the list always names the current view (TASKS, CHALLENGES,
  REQUESTS, translated). With several views on, each view scrolls down, pauses, scrolls back up, then after
  `viewSwitchDelaySeconds` (default 1) the next view fades in, starting from the top. A view short
  enough not to scroll stays `viewHoldSeconds` (default 8) instead. With a single view, the list just
  keeps scrolling down and up.
- Starting state: `views` in `features.js` (`tasks`, `challenges`, `requests`, `thanks`, `chat`, `groupChallengesBy`).
- While a view is off, viewers' commands for it are ignored (no reply). The streamer, admins and
  moderators can still prepare it. Turning a view off keeps its content.

## Chat commands

These are the **task** commands (co-work view). Challenge commands are under
[Challenges](#challenges), pomodoro commands under [Pomodoro](#pomodoro).

| English | Français | Who | Effect |
|---|---|---|---|
| `!f-task <text>` | `!f-tache <texte>` | see `whoCanUse` | Add a task. Several at once: `!f-task a; b; c` |
| `!f-done` / `!f-done 2` / `!f-done 1 3` / `!f-done all` | `!f-fait` / `!f-fait 2` / `!f-fait tout` | own tasks | Mark done (no number = first open task) |
| `!f-undo 2` | `!f-rouvrir 2` | own tasks | Reopen a task |
| `!f-edit 2 <text>` | `!f-modif 2 <texte>` | own tasks | Rename a task |
| `!f-remove 2` / `!f-remove all` | `!f-suppr 2` / `!f-suppr tout` | own tasks | Delete tasks |
| `!f-mytasks` | `!f-mestaches` | anyone | Bot lists your tasks in chat |
| `!f-cleanup` | `!f-nettoyer` | anyone | Remove your own finished tasks |
| `!f-cleanup all` | `!f-nettoyer tout` | streamer/mods | Remove everyone's finished tasks |
| `!f-cleanup absent` | `!f-nettoyer absents` | streamer/mods | Remove all tasks of users who left |
| `!f-cleanup all absent` | `!f-nettoyer tout absents` | streamer/mods | Both of the above |
| `!f-clearuser @name` | `!f-vider @nom` | streamer/mods | Remove all tasks of one user |
| `!f-resetall` | `!f-toutreset` | streamer/mods | Empty the whole list |
| `!f-taskstyle check` / `!f-taskstyle strike` (optional `on`/`off`) | `!f-styletache coche` / `!f-styletache barre` (optional `oui`/`non`) | streamer/mods | Toggle the checkmark or the strikethrough on done tasks |
| `!f-tasklang en fr` / `!f-tasklang fr` | `!f-languetache en fr` / `!f-languetache fr` | streamer/mods | Set the enabled languages |

**Who can use it:** `whoCanUse` (`everyone`, `subs`, `vips` or `mods`) plus `allowedUsers`, a list of
Twitch login names that are always allowed (e.g. `["kalli_gator", "julichan"]`; upper case and a
leading `@` don't matter). The streamer and moderators are always allowed. For "only these people",
set `whoCanUse: "mods"` and list them. Anyone not allowed gets "Sorry, you can't add tasks here." for
`!f-task` and is otherwise ignored.

**Changing access live** (streamer and admins): `!f-access everyone|subs|vips|mods` (`!f-acces tous|abonnes|vips|modos`)
sets who can use the widget; `!f-access reactions subs` does the same for reactions only. Saved, and
included in presets; editing `whoCanUse` in `features.js` takes over again.

**Admins:** `whoCanAdmin` lists login names that can do everything the streamer can: views,
challenges, pomodoro, and all "streamer/mods" commands above (e.g. `["julichan"]`). The streamer is
always an admin.

| Who | Task commands | "streamer/mods" commands | Join / own points in challenges | `!f-title`, `!f-mode`, `!f-challenge`, `!f-points @user`, pomodoro |
|---|---|---|---|---|
| Streamer, `whoCanAdmin` | ✔ | ✔ | ✔ | ✔ |
| Moderators | ✔ | ✔ | when opened | ✘ |
| `allowedUsers`, or matching `whoCanUse` | ✔ | ✘ | when opened | ✘ |
| Everyone else | ✘ | ✘ | ✘ | ✘ |

**Task numbers** are per user and shown on the overlay in front of each task (everyone's first task
is `1.`). `!f-done 2` completes *your* task 2. After a removal or cleanup, your remaining tasks are
renumbered from 1; the overlay and `!f-mytasks` always show the current numbers.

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
| `!f-challenge add Pushups` | `!f-defi ajout Pompes` | Create a challenge (40 characters max, 20 challenges max) |
| `!f-challenge rename 2 New name` | `!f-defi renommer 2 Nouveau nom` | Rename challenge 2 |
| `!f-challenge remove 2` | `!f-defi suppr 2` | Delete challenge 2 and its points |
| `!f-challenge clear` | `!f-defi vider` | Delete all challenges |
| `!f-challenge join 2 on` / `off` | `!f-defi inscription 2 oui` / `non` | Let viewers join challenge 2 themselves (closed by default) |
| `!f-challenge selfpoints 2 on` / `off` | `!f-defi autopoints 2 oui` / `non` | Let viewers change their own points in challenge 2 (closed by default) |
| `!f-join 2 @name` / `!f-leave 2 @name` | `!f-rejoindre 2 @nom` / `!f-quitter 2 @nom` | Add / remove someone |
| `!f-points @name 2 +5` / `-5` / `10` | `!f-points @nom 2 +5` / `-5` / `10` | Add, subtract, or set someone's points (joins them if needed) |

**Viewers** (only in challenges the streamer opened, and while the challenge view is on)

| English | Français | Effect |
|---|---|---|
| `!f-challenges` | `!f-defis` | Bot lists the challenges and their numbers |
| `!f-join 2` / `!f-leave 2` | `!f-rejoindre 2` / `!f-quitter 2` | Join / leave challenge 2, if joining is open |
| `!f-points 2 +5` / `-5` / `10` | `!f-points 2 +5` / `-5` / `10` | Change your own points, if self-points are open (joins you if needed) |

- Points are whole numbers, can go negative, and are kept until the challenge is removed.
- `@name` is the Twitch login name. Someone given points before they ever chatted is matched to
  their account as soon as they write in chat.
- `!f-resetall` (tasks) doesn't touch challenges, and removing a challenge doesn't touch tasks.

## Requests

A hidden extra: viewers ask the streamer to do something ("Sing the ending theme!"), and the
request appears on the overlay with their name.

| English | Français | Who | Effect |
|---|---|---|---|
| `!f-request <text>` | `!f-demande <texte>` | **anyone** | Send a request. The requests view turns on by itself |
| `!f-unrequest` (or `!f-cancelrequest`) | `!f-annulerdemande` (or `!f-retirerdemande`) | the requester | Withdraw your own request. `!f-request` only ever sends a request, so a request can start with any word |
| `!f-request done 2` | `!f-demande fait 2` | streamer, admins | Request 2 is done: removed, and the bot announces it in chat (✅) |
| `!f-request refuse 2` | `!f-demande refus 2` | streamer, admins | Request 2 is refused: removed, and the bot announces it (❌) |
| `!f-request clear` | `!f-demande vider` | streamer, admins | Remove all requests |

- **Anyone** can send one: `whoCanUse` and `allowedUsers` don't apply here.
- One pending request per viewer, 20 in total, 100 characters each.
- When the last request is done, refused or withdrawn, the view turns itself off again. With other
  views on, requests take their turn in the rotation.
- Moderators can't complete or refuse requests; only the streamer and admins can.

## Chat view

The latest chat messages on the overlay, newest at the bottom, names in their chat colour and Twitch
emotes as images.

- Streamer and admins: `!f-mode chat on` / `off`; `!f-mode chat 12` shows the last 12 (1–30) and turns
  the view on. Default count: `chatView.count` in `features.js` (8). Also in the control panel.
- Left out: commands (anything starting with `!`), the widget bot's own replies, and the accounts in
  `chatView.ignoreUsers` (Nightbot, StreamElements, Streamlabs, Moobot, Fossabot by default).
- **Moderation is mirrored:** a message deleted by a moderator, a user timed out or banned, or a
  cleared chat disappears from the overlay too.
- Messages are kept in memory only (not saved): after a restart the view starts empty.

## Thanks

A thank-you list of the **subscribers present during the stream**, each with how many streams they
attended (`♥ Mevdione ×12`), most loyal first.

- **Present** = wrote at least one chat message while the channel is **live**. Twitch only shows who
  is subscribed through their chat badge (subscriber or founder), so silent lurkers can't be counted.
  Chat while offline isn't counted.
- **Once per stream:** the overlay asks Twitch every 2 minutes whether the channel is live and which
  broadcast it is. Each subscriber counts once per broadcast, however much they chat; a new broadcast
  starts a new "present" list, and the counts keep adding up.
- Saved with the rest of the overlay's data (OBS storage on the streaming PC), so counts survive
  restarts, including a restart in the middle of a stream.

| English | Français | Who | Effect |
|---|---|---|---|
| `!f-mode thanks on` / `off` | `!f-mode merci oui` / `non` | streamer, admins | Show / hide the list |
| `!f-thanks` | `!f-merci` | anyone | Bot replies with your own stream count |
| `!f-thanks remove @name` | `!f-merci suppr @nom` | streamer, admins | Remove someone from the counts |
| `!f-thanks clear` | `!f-merci vider` | streamer, admins | Reset all counts |

The control panel shows how many subscribers are present and whether the stream is live, with a
Thanks toggle and a reset button.

## Reactions

Viewers react with a command: the **title is replaced** for a moment by a smiley and their name
(`😂 Mevdione`, name in their chat colour), with a sound, then the title comes back.

| English | Français | Shows |
|---|---|---|
| `!f-laugh` | `!f-rire` | 😂 name (+ laughter once 3 people laugh) |
| `!f-applaud` / `!f-clap` | `!f-applaudir` / `!f-bravo` | 👏 name (+ applause once 3 people applaud) |
| `!f-bouh` / `!f-boo` | `!f-bouh` / `!f-hou` | 👻 name (+ a ghostly "bouh!" once 3 people do it) |
| `!f-reactions on` / `off` | `!f-reactions oui` / `non` | Moderators: the whole feature (display, commands, sounds) |
| `!f-sounds on` / `off` | `!f-sons oui` / `non` | Moderators: the sounds only; reactions still show |

- **Smileys in chat** react too, **never with a sound**: emoji (😂) and Twitch emotes (LUL, shown as their
  image). `fun.smileys`: `only` (default, messages made only of smileys: "😂😂" yes, "great 😂" no),
  `any` (any message with one, the first is shown) or `off`; moderators: `!f-smileys only|any|off`
  (`!f-smileys seuls|tout|non`). `fun.smileyList` limits which ones count, e.g.
  `["😂", "🤣", "👏", "LUL", "KEKW"]` (emoji as themselves, emotes by name; empty = all).
- **Streamer mentions:** a chat message that tags the streamer (`@Kalli_gAtor`) shows `📣 name` in the
  title the same way (`+x` for more people), **never with a sound**. The streamer's own messages and
  bots don't count. `fun.mentions` (on by default); moderators: `!f-mentions on|off`.
- **Live settings** (moderators): `!f-reactions duration 8` (`!f-reactions duree 8`, 1–30 s),
  `!f-sounds threshold 5` (`!f-sons seuil 5`, people needed for a sound), and the smiley list with
  `!f-smileys add 😂 LUL`, `remove …`, `list`, `clear` (`ajout`, `suppr`, `liste`, `vider`; empty list = all).
- Each reaction stays `fun.displaySeconds` (5 s). When more people send the **same** reaction, it shows
  `+x` (`😂 Mevdione +3`, each person counted once) without extending the 5 s. Different reactions
  wait their turn (up to 10), and same reactions already waiting merge the same way.
- A reaction's **sound plays only once at least `fun.soundMinUsers` (3) different people** sent the
  same reaction, once, when the 3rd joins (one person alone stays silent). Sounds also play at most
  once per `fun.cooldownSeconds` (10 s), so a burst doesn't stack audio. They go
  through the overlay, like the pomodoro sounds (see [Pomodoro sounds](#pomodoro-sounds), "Who hears it").
- `fun` in `features.js`: `enabled`, `sound`, `displaySeconds`, `whoCanUse` (`everyone` by default;
  moderators and `allowedUsers` always can), `cooldownSeconds`, `volume` and the sound files. The
  included `sounds/laugh.wav` (real crowd laughter, CC BY 3.0) and `applause.wav` (real audience,
  CC0) are recordings, `boo.wav` (ghostly "bouh!") is synthesized; sources and licences are in `sounds/CREDITS.md`.
  Replace any of them with recordings you like. Both switches are also in the control panel and the playground.

## Pomodoro

A focus/break timer on its own line at the bottom of the card, e.g. `🍅 FOCUS 18:42 · 2/4`, `☕ BREAK 03:10 · 2/4`,
`⏸` when paused, `✅ DONE · 4/4` at the end. `2/4` is the current focus cycle out of the session's
maximum. **Only the streamer and `whoCanAdmin` users** can control it; moderators and viewers are ignored.

| English | Français | Effect |
|---|---|---|
| `!f-pomo` | `!f-pomo` | Bot replies with the current state |
| `!f-pomo on` / `!f-pomo off` | `!f-pomo oui` / `!f-pomo non` | Show / hide the pomodoro |
| `!f-pomo start` or `!f-pomo start 50 10 3` | `!f-pomo demarrer 50 10 3` | Start a session: focus minutes, break minutes, max cycles (defaults from `features.js`: 25 / 5 / 4). Also shows it |
| `!f-pomo pause` / `!f-pomo resume` | `!f-pomo pause` / `!f-pomo reprendre` | Pause / continue |
| `!f-pomo skip` (or `next`) | `!f-pomo passer` (or `suivant`) | End the current phase now and go to the next |
| `!f-pomo stop` | `!f-pomo arret` | End the session |
| `!f-pomo auto on` / `off` | `!f-pomo auto oui` / `non` | Chain focus and break automatically, until the last cycle |
| `!f-pomo cycles 6` | `!f-pomo cycles 6` | Change the session maximum (not below the current cycle) |

- **Session:** focus 1 → break → focus 2 → … → last focus → done. There's no break after the last
  focus.
- **Without auto mode**, each phase waits at its start (`⏸`) until `!f-pomo resume`; the bot says so
  in chat.
- **Chat announcements** at each switch ("Break time!", "Back to focus!", "Session complete"), in
  the language of the streamer's last `!f-pomo` command. Turn off with `pomodoro.announce: false`.
- **Limits:** focus 1–180 min, break 1–60 min, 1–20 cycles.
- The timer is saved like the tasks and keeps running while OBS is closed. Editing the `pomodoro`
  block in `features.js` resets the timer to the new defaults.

### Pomodoro sounds

`pomodoro.sounds` in `features.js` sets one sound per event. Empty = silent (the default).

| Setting | Plays when |
|---|---|
| `focusStart` | A focus really starts: `!f-pomo start`, auto mode after a break, or `!f-pomo resume` on a waiting focus |
| `focusEnd` | A focus ends (time up or `!f-pomo skip`) |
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
Quick test: `!f-pomo start 1 1 1`. The overlay's meter in the audio mixer should move, and the end
sound plays one minute later.

## Control panel (OBS dock)

`control.html` is a control panel for the streamer, docked inside OBS. It does everything the
streamer/admin commands do, with buttons, and nothing appears in chat (except announcements meant for
viewers, like "✅ Request 1 done"). The chat commands keep working too.

- **Title**: text field, remove, back to the one in `appearance.js`.
- **Views**: tasks / challenges / requests toggles, challenge grouping.
- **Pomodoro**: live countdown; focus, break and cycles fields with Start; pause/resume, skip, stop,
  auto, show.
- **Requests**: the pending list with ✅ / ❌ per request, clear all.
- **Challenges**: add, open joining / own points, remove; per person −1 / +1 / +5 / remove; a "give
  points" form (challenge, login, `+5`, `-5` or `10`).
- **Moderation**: clear finished tasks, reset all tasks, checkmark / strikethrough, sound commands.

Destructive buttons (remove, stop, reset, clear) need a second click within 3 seconds. The panel uses
the first language in `languages`. Preview it without OBS: `control.html?demo`.

**How it works:** the panel and the overlay talk through OBS's built-in WebSocket server (OBS 28 or
newer), so they work whatever the browser source setup.

**Setup (once):**
1. OBS → **Tools → WebSocket Server Settings** → check **Enable WebSocket server**. Click **Show
   Connect Info** and copy the **Server Password** (and port, normally 4455).
2. In `connection.js`: `obsWebSocket: { enabled: true, url: "ws://127.0.0.1:4455", password: "<that password>" }`.
3. Refresh the overlay's browser source.
4. OBS → **Docks → Custom Browser Docks**: name `Faelyn`, URL = the full path of `control.html` as a
   file URL, e.g. `file:///C:/Users/<you>/faelyn-twitch-widget/control.html`. Apply, then place the dock.

The dot at the top of the panel shows the connection: green = connected to the overlay, orange =
connected to OBS but the overlay isn't answering (is it in a scene and refreshed?), red = not
connected (check the WebSocket settings and password). **The password gives control of OBS: never
show `connection.js` on stream.**

## Presets

Save the current display settings under a name and restore them in one go, e.g. "Study session" (tasks +
pomodoro, 2 areas) vs "Just chatting" (chat + requests).

- **Kept in a preset:** views and challenge grouping, layout, title, languages, checkmark / strikethrough,
  chat view count, pomodoro durations / cycles / auto / shown (not a running session), reaction switches
  and settings (reactions, sounds, smileys and their list, mentions, duration, sound threshold), access
  (widget, reactions), background, scroll speed, inbox / history switches and inbox questions.
- **Never in a preset:** viewers' data (tasks, challenge points, requests, thanks counts, inbox).
- **Control panel / playground:** a Presets section: name + "Save current", a list with Load and 🗑
  (second click to confirm). **Export…** shows all presets as text to copy (backup or sharing);
  **Import** takes pasted text and adds those presets.
- **Chat** (streamer and admins):

| English | Français | Effect |
|---|---|---|
| `!f-preset save Study session` | `!f-profil sauver Révisions` | Save the current settings (replaces a preset of the same name) |
| `!f-preset load Study session` | `!f-profil charger Révisions` | Restore them |
| `!f-preset remove Study session` | `!f-profil suppr Révisions` | Delete |
| `!f-preset list` | `!f-profil liste` | Bot lists the presets |

Up to 20 presets, saved with the overlay's data. Editing a setting in the settings files still takes over.

## Inbox & chat history (control panel)

So the streamer doesn't miss a message. Both live in the control panel (and the playground), never on
stream. **Both are off by default**: turn each on with its On/Off button in the panel, `!f-inbox on|off` /
`!f-history on|off` (`!f-boite oui|non` / `!f-historique oui|non`, streamer and admins), or
`inbox.enabled` / `history.enabled` in `features.js`. While off, nothing is collected (turning history off
also empties it). Presets remember both switches.

**Inbox:** keeps messages until the streamer marks them read.
- 📣 every message tagging the streamer (`@channel`);
- 🆕 **new chatters**: someone's first message since the widget started tracking. To avoid flagging
  everyone at first, this starts after the widget has watched chat for `inbox.learnHours` (6 h);
- ❓ **questions** (messages ending with "?"): off by default, `inbox.questions: true` to turn on.
  Live: `!f-inbox questions on|off` (`!f-boite questions oui|non`).

Filter by kind (all / mentions / questions / new) and **by user**, show unread only, click a message to
mark it read or unread, "mark all read", "clear read". A soft ping plays in the panel dock on new
items (the 🔔 button mutes it). Unread items are saved and survive restarts; up to `inbox.keep` (100).

**Chat history:** search the last `history.size` (200) messages of the session by words and/or
user. Kept in memory only (not saved).

Messages deleted by moderators (or from users timed out / banned, or a cleared chat) disappear from the
inbox and the history too. Settings: `inbox` in `features.js`.

## Setup

### 1. Choose the bot account

Either the streamer's own account (simplest: replies come from the streamer), or a separate bot
account. A separate bot account should be made **moderator** (`/mod botname` in chat): needed
for absent detection and so replies aren't slowed by chat restrictions.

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
4. The page shows two lines (`clientId`, `refreshToken`). Paste them into `connection.js`.

The overlay then renews its login automatically every few hours. Re-run `setup.html` only if the
overlay shows *"Twitch login expired"*. That happens if OBS wasn't opened with the overlay for
30 days, or if the token was used in a second place (below).

**Rules for the token:**
- Never show `connection.js` on stream or send it to anyone. It gives access to the bot account's chat.
- Use it in **one** running overlay only. Each renewal invalidates the previous token, so a second
  copy (another PC, or opening `overlay.html` in a browser without `?demo`) logs the other out. To
  show the list in several OBS scenes, add the same source with **Add Existing**, not a new
  browser source.

### 4. Configure

The settings are split into three files, each opened with any text editor (Notepad is fine):

| File | What it holds | Share it? |
|---|---|---|
| `connection.js` | `channel` (required), the Twitch login (`clientId`, `refreshToken`) and the OBS WebSocket password | **Never**: never show it on stream |
| `features.js` | Rights (`whoCanUse`, `allowedUsers`, `whoCanAdmin`), command prefix, `languages`, starting `views`, inbox and history, task limits, reactions (`fun`), `pomodoro` | Yes |
| `appearance.js` | `title`, `layout`, colors, fonts, `checkmark` / `strikethrough`, ordering, scrolling and switching speeds | Yes |

For a first run, only `channel` and the login lines in `connection.js` are needed. `checkmark` / `strikethrough`
are each `true` or `false`, both on by default. Changing a setting in a settings file
overrides what mods switched live.

### 5. Add to OBS

1. Sources → **+** → **Browser** → **Create new**.
2. Check **Local file**, pick `overlay.html`.
3. Width/height e.g. `380 × 600`. The list fits itself to that size:
   - Long tasks and long names wrap onto several lines, even without spaces (URLs, "aaaa…"). There
     is never a horizontal scrollbar.
   - When the list is taller than the source, it scrolls slowly down, pauses, scrolls slowly back
     up, pauses, and repeats. No scrollbar is drawn. Set the speed and pauses with `scroll` in
     `appearance.js` (`speed` in pixels per second, default 25; `pauseSeconds`, default 3).
4. Leave **Shutdown source when not visible** unchecked. Otherwise tasks typed while the source
   is hidden are missed.

Tasks and the login are saved in OBS's browser storage and survive OBS restarts. After editing
a settings file, click **Refresh cache of current page** in the source properties.

A red bar at the bottom of the overlay means something needs attention (login, connection). It
disappears once solved.

### Styling

All colors are in `appearance.js` → `colors`, as hex codes: `#RGB`, `#RRGGBB`, or with transparency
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

The title line is always shown. `title` in `appearance.js` sets your own text, e.g. `"Study with me"`.
Without one, the **default title** is the channel name with the clock, plus the live time while the
stream is live: `KALLI_GATOR · 🕒 21:34 · 🔴 1:23:06`.

The streamer and admins can change it from chat:

| English | Français | Effect |
|---|---|---|
| `!f-title Study with me` | `!f-titre Révisions du soir` | Set the title (60 characters max) |
| `!f-title off` | `!f-titre non` | Back to the default title (channel + clock) |
| `!f-title reset` | `!f-titre défaut` | Back to the `title` in `appearance.js` |
| `!f-title` | `!f-titre` | Bot replies with the current title |

A title set from chat is saved and survives OBS restarts. Editing `title` in `appearance.js` replaces
it. Reactions (`!f-laugh`, `!f-applaud`, `!f-bouh`) briefly replace the title (see [Reactions](#reactions)).

### Fonts

`fonts` in `appearance.js` sets family and size separately for the **title**, **user names**,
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

**Live** (streamer and admins): `!f-background 0.6` or `!f-background #102030 0.6` (`!f-fond …`) changes the
card background's opacity (0–1, or a percentage) and colour; `!f-scroll 40` (`!f-defilement 40`) sets the
scroll speed in px/s. Both are saved and kept in presets.

Preview colors without editing `appearance.js`: `overlay.html?demo&bg=1b2a3a&opacity=0.5`. Add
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
