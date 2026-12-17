// FAELYN_WIDGET_OVERRIDE({ ... }): applies settings over the three config files. Used by config.override.js
// and config.test.js. Objects are merged one level deep (obsWebSocket: { password: "…" } keeps the other
// obsWebSocket fields); anything else replaces the value.
window.FAELYN_WIDGET_OVERRIDE = (over) => {
  const cfg = (window.FAELYN_WIDGET_CONFIG = window.FAELYN_WIDGET_CONFIG || {});
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  for (const k of Object.keys(over || {})) cfg[k] = isObj(over[k]) && isObj(cfg[k]) ? Object.assign({}, cfg[k], over[k]) : over[k];
};
