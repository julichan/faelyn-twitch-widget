// Connection settings: Twitch channel and login, OBS WebSocket.
// NEVER show this file on stream or share it: it holds the bot account's login and the OBS password.
window.FAELYN_WIDGET_CONFIG = Object.assign(window.FAELYN_WIDGET_CONFIG || {}, {
  // Twitch channel to watch (login name, lowercase).
  channel: "yourchannel",

  // From setup.html (see README). Required.
  // The refresh token gives access to the bot account's chat.
  clientId: "",
  refreshToken: "",

  // Control panel (control.html, docked in OBS) talks to the overlay through OBS's WebSocket server:
  // OBS → Tools → WebSocket Server Settings → Enable, then copy the server password here. See README.
  // The password gives control of OBS.
  // sourceName: the OBS browser source showing overlay.html, for the card size controls. Empty = found automatically.
  obsWebSocket: { enabled: false, url: "ws://127.0.0.1:4455", password: "", sourceName: "" },
});
