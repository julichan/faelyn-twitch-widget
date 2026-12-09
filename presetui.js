window.FaelynPresetUI = (opts) => {
  "use strict";

  const T = {
    en: {
      name: "Preset name", save: "Save current", load: "Load", none: "No presets yet.", sure: "Sure?", export: "Export…",
      import: "Import", importHint: "Paste exported text here, then Import.", exportHint: "Copy this text to keep or share your presets.",
      imported: "Imported {n} preset(s).", invalid: "That isn't a preset export.", hint: "A preset keeps the display settings (views, layout, title, languages, pomodoro, reactions), never viewers' data.",
    },
    fr: {
      name: "Nom du profil", save: "Enregistrer l'actuel", load: "Charger", none: "Aucun profil pour l'instant.", sure: "Sûr ?", export: "Exporter…",
      import: "Importer", importHint: "Colle ici un texte exporté, puis Importer.", exportHint: "Copie ce texte pour garder ou partager tes profils.",
      imported: "{n} profil(s) importé(s).", invalid: "Ce n'est pas un export de profils.", hint: "Un profil garde les réglages d'affichage (vues, disposition, titre, langues, pomodoro, réactions), jamais les données des viewers.",
    },
  }[opts.lang === "fr" ? "fr" : "en"];
  const t = (k, v) => T[k].replace(/\{(\w+)\}/g, (_, x) => (v && x in v ? v[x] : ""));

  if (!document.getElementById("ps-style")) {
    const st = document.createElement("style");
    st.id = "ps-style";
    st.textContent = `
      .ps-row { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
      .ps-row input[type=text] { flex: 1 1 120px; min-width: 0; }
      .ps-list { display: flex; flex-direction: column; gap: 3px; margin: 6px 0; }
      .ps-item { display: flex; gap: 6px; align-items: center; padding: 4px 6px; border-radius: 5px; background: #2a263a; }
      .ps-item .ps-n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
      .ps-item .ps-d { color: #8c87a6; font-size: 11px; }
      .ps-muted { color: #8c87a6; font-size: 12px; }
      .ps-text { width: 100%; min-height: 70px; font: 11px/1.3 monospace; box-sizing: border-box; }
      .ps-confirm { background: #e5484d !important; color: #fff !important; }
    `;
    document.head.append(st);
  }

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const box = opts.container;
  const row = el("div", "ps-row");
  const name = el("input");
  name.type = "text";
  name.maxLength = 30;
  name.placeholder = T.name;
  const save = el("button", "", T.save);
  row.append(name, save);
  const list = el("div", "ps-list");
  const tools = el("div", "ps-row");
  const exp = el("button", "", T.export);
  const imp = el("button", "", T.import);
  tools.append(exp, imp);
  const text = el("textarea", "ps-text");
  text.hidden = true;
  const note = el("div", "ps-muted");
  box.append(row, list, tools, text, note, el("div", "ps-muted", T.hint));

  let presets = {};
  let reqId = 0;
  let mode = "";

  save.onclick = () => {
    const n = name.value.trim();
    if (!n) return name.focus();
    opts.send({ kind: "cmd", cmd: "presets-save " + n });
    name.value = "";
  };
  name.onkeydown = (e) => { if (e.key === "Enter") save.click(); };
  exp.onclick = () => {
    mode = "export";
    text.hidden = false;
    text.readOnly = true;
    text.value = JSON.stringify({ faelynWidgetPresets: 1, presets }, null, 1);
    text.select();
    note.textContent = T.exportHint;
  };
  imp.onclick = () => {
    if (mode !== "import") {
      mode = "import";
      text.hidden = false;
      text.readOnly = false;
      text.value = "";
      text.focus();
      note.textContent = T.importHint;
      return;
    }
    opts.send({ kind: "presetImport", reqId: ++reqId, text: text.value });
  };

  function confirmClick(btn, fn) {
    if (btn.classList.contains("ps-confirm")) { btn.classList.remove("ps-confirm"); btn.textContent = "🗑"; return fn(); }
    btn.classList.add("ps-confirm");
    btn.textContent = T.sure;
    setTimeout(() => { btn.classList.remove("ps-confirm"); btn.textContent = "🗑"; }, 3000);
  }

  function render() {
    list.replaceChildren();
    const names = Object.keys(presets);
    if (!names.length) list.append(el("div", "ps-muted", T.none));
    for (const n of names) {
      const it = el("div", "ps-item");
      const when = new Date(presets[n].saved || Date.now());
      it.append(el("span", "ps-n", n), el("span", "ps-d", when.toLocaleDateString(opts.lang === "fr" ? "fr" : "en")));
      const load = el("button", "", T.load);
      load.onclick = () => opts.send({ kind: "cmd", cmd: "presets-load " + n });
      const del = el("button", "", "🗑");
      del.onclick = () => confirmClick(del, () => opts.send({ kind: "cmd", cmd: "presets-remove " + n }));
      it.append(load, del);
      list.append(it);
    }
  }

  return {
    update(state) {
      presets = state.presets || {};
      render();
    },
    imported(m) {
      if (m.reqId !== reqId) return;
      if (m.result === "invalid") { note.textContent = T.invalid; return; }
      note.textContent = t("imported", { n: m.result });
      text.hidden = true;
      mode = "";
    },
  };
};
