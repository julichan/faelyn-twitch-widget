// Notes editor for the control panel and the playground: pick a note, edit its Markdown, save, show it
// on stream, create, rename or delete notes. Sends { kind: "notes", action, name, newName?, text? }.
window.FaelynNotesUI = (opts) => {
  "use strict";

  const T = {
    en: {
      none: "No notes yet.", newName: "New note name", create: "Create", name: "Name", save: "Save", show: "Show on stream",
      shown: "▶ on stream", sure: "Sure?", unsaved: "Unsaved changes", saved: "Saved.",
      hint: "Markdown: # title, **bold**, *italic*, ~~struck~~, `code`, - list, 1. list, - [ ] / - [x] checkbox, > quote, ---",
    },
    fr: {
      none: "Aucune note pour l'instant.", newName: "Nom de la nouvelle note", create: "Créer", name: "Nom", save: "Enregistrer",
      show: "Afficher en live", shown: "▶ affichée", sure: "Sûr ?", unsaved: "Modifications non enregistrées", saved: "Enregistré.",
      hint: "Markdown : # titre, **gras**, *italique*, ~~barré~~, `code`, - liste, 1. liste, - [ ] / - [x] case, > citation, ---",
    },
  }[opts.lang === "fr" ? "fr" : "en"];

  if (!document.getElementById("nt-style")) {
    const st = document.createElement("style");
    st.id = "nt-style";
    st.textContent = `
      .nt-row { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; margin: 4px 0; }
      .nt-row input[type=text], .nt-row select { flex: 1 1 120px; min-width: 0; }
      .nt-text { width: 100%; min-height: 140px; font: 12px/1.35 ui-monospace, monospace; box-sizing: border-box; resize: vertical; }
      .nt-muted { color: #8c87a6; font-size: 11px; }
      .nt-on { color: #3ccf7a; font-size: 12px; font-weight: 600; }
      .nt-confirm { background: #e5484d !important; color: #fff !important; }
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
  const top = el("div", "nt-row");
  const pick = el("select");
  const shownTag = el("span", "nt-on");
  top.append(pick, shownTag);
  const nameRow = el("div", "nt-row");
  const name = el("input");
  name.type = "text";
  name.maxLength = 30;
  name.placeholder = T.name;
  nameRow.append(name);
  const text = el("textarea", "nt-text");
  text.spellcheck = false;
  const actions = el("div", "nt-row");
  const save = el("button", "", T.save);
  const show = el("button", "", T.show);
  const del = el("button", "", "🗑");
  const status = el("span", "nt-muted");
  actions.append(save, show, del, status);
  const newRow = el("div", "nt-row");
  const newName = el("input");
  newName.type = "text";
  newName.maxLength = 30;
  newName.placeholder = T.newName;
  const create = el("button", "", T.create);
  newRow.append(newName, create);
  const empty = el("div", "nt-muted", T.none);
  box.append(top, nameRow, text, actions, empty, newRow, el("div", "nt-muted", T.hint));

  let notes = { current: null, pages: [] };
  let selected = null;
  let dirty = false;
  let pendingSelect = null;

  const page = (n) => notes.pages.find((p) => p.name === n);
  const send = (action, extra) => opts.send({ kind: "notes", action, name: selected, ...extra });

  function load(n) {
    selected = n;
    const p = page(n);
    name.value = p ? p.name : "";
    text.value = p ? p.text : "";
    dirty = false;
    status.textContent = "";
  }

  function render() {
    const has = notes.pages.length > 0;
    for (const x of [top, nameRow, text, actions]) x.hidden = !has;
    empty.hidden = has;
    pick.replaceChildren(...notes.pages.map((p) => {
      const o = el("option", "", (p.name === notes.current ? "▶ " : "") + p.name);
      o.value = p.name;
      return o;
    }));
    if (pendingSelect && page(pendingSelect)) { load(pendingSelect); pendingSelect = null; }
    if (!page(selected)) load(notes.current || (notes.pages[0] && notes.pages[0].name) || null);
    else if (!dirty) load(selected);
    pick.value = selected || "";
    shownTag.textContent = selected && selected === notes.current ? T.shown : "";
  }

  pick.onchange = () => {
    if (dirty && !confirm(T.unsaved + " — " + T.sure)) { pick.value = selected; return; }
    load(pick.value);
    render();
  };
  text.oninput = name.oninput = () => { dirty = true; status.textContent = T.unsaved; };
  save.onclick = () => {
    if (!selected) return;
    const nn = name.value.trim() || selected;
    send("save", { newName: nn, text: text.value });
    pendingSelect = nn;
    dirty = false;
    status.textContent = T.saved;
  };
  show.onclick = () => {
    if (dirty) save.onclick();
    send("show", { name: pendingSelect || selected });
  };
  del.onclick = () => {
    if (!del.classList.contains("nt-confirm")) {
      del.classList.add("nt-confirm");
      del.textContent = T.sure;
      return setTimeout(() => { del.classList.remove("nt-confirm"); del.textContent = "🗑"; }, 3000);
    }
    del.classList.remove("nt-confirm");
    del.textContent = "🗑";
    send("delete");
    selected = null;
    dirty = false;
  };
  create.onclick = () => {
    const n = newName.value.trim();
    if (!n) return newName.focus();
    if (dirty && !confirm(T.unsaved + " — " + T.sure)) return;
    opts.send({ kind: "notes", action: "save", name: n, text: "" });
    pendingSelect = n;
    dirty = false;
    newName.value = "";
  };
  newName.onkeydown = (e) => { if (e.key === "Enter") create.click(); };

  return {
    update(state) {
      notes = state.notes || { current: null, pages: [] };
      render();
    },
  };
};
