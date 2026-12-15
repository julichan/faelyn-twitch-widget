window.FaelynLayoutEditor = (container, opts) => {
  "use strict";

  const VIEWS = ["tasks", "challenges", "requests", "thanks", "chat", "notes", "pomo"];
  const T = {
    en: {
      areas: "Areas", stacked: "Stacked", side: "Side by side", tray: "Automatic (drop here)", auto: "placed automatically",
      fixed: "always in this area", off: "off", hint: "Drag the lines between areas to resize. Drag a view into an area to keep it there.",
      tasks: "Tasks", challenges: "Challenges", requests: "Requests", thanks: "Thanks", chat: "Chat", notes: "Notes", empty: "empty",
      window: "Window", main: "Main", newWin: "new window name", add: "Add", views: "Views", title: "Title", pomo: "Pomodoro", bar: "Pomodoro bar",
      on: "on", offWord: "off", sure: "Sure?", badName: "Letters, digits, - or _ (20 max)",
      titlePh: "own title (empty = main title)", set: "Set",
      bg: "Background", bgHint: "Off: fully transparent card (text only)",
      enabled: "Shown", disabled: "Off: shows nothing, but keeps its settings and its OBS source",
      obs: "Add it in OBS as a browser source: overlay.html?window={n}",
      inCanvas: "Canvas mode: it shows inside the main source; place it on the canvas above.",
      disabledCanvas: "Off: shows nothing, but keeps its settings and its place",
    },
    fr: {
      areas: "Zones", stacked: "Empilées", side: "Côte à côte", tray: "Automatique (dépose ici)", auto: "placée automatiquement",
      fixed: "toujours dans cette zone", off: "désactivée", hint: "Glisse les lignes entre les zones pour les redimensionner. Glisse une vue dans une zone pour l'y garder.",
      tasks: "Tâches", challenges: "Défis", requests: "Demandes", thanks: "Merci", chat: "Chat", notes: "Notes", empty: "vide",
      window: "Fenêtre", main: "Principale", newWin: "nom de la nouvelle fenêtre", add: "Ajouter", views: "Vues", title: "Titre",
      pomo: "Pomodoro", bar: "Barre pomodoro", on: "oui", offWord: "non", sure: "Sûr ?", badName: "Lettres, chiffres, - ou _ (20 max)",
      titlePh: "titre propre (vide = titre principal)", set: "Valider",
      bg: "Fond", bgHint: "Non : carte totalement transparente (texte seul)",
      enabled: "Affichée", disabled: "Non : n'affiche rien, mais garde ses réglages et sa source OBS",
      obs: "Ajoute-la dans OBS en source navigateur : overlay.html?window={n}",
      inCanvas: "Mode canevas : elle s'affiche dans la source principale ; place-la sur le canevas au-dessus.",
      disabledCanvas: "Non : n'affiche rien, mais garde ses réglages et sa place",
    },
  }[opts.lang === "fr" ? "fr" : "en"];

  if (!document.getElementById("le-style")) {
    const st = document.createElement("style");
    st.id = "le-style";
    st.textContent = `
      .le { display: flex; flex-direction: column; gap: 6px; user-select: none; }
      .le-row { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
      .le-card { display: flex; gap: 0; border: 1px solid #4a4466; border-radius: 6px; padding: 4px; background: #14121c; touch-action: none; }
      .le-card.rows { flex-direction: column; height: 240px; max-width: 230px; }
      .le-card.columns { flex-direction: row; height: 140px; }
      .le-area { flex: 1 1 0; min-width: 0; min-height: 0; border-radius: 4px; background: #241f36; padding: 4px; display: flex;
        flex-wrap: wrap; align-content: flex-start; gap: 3px; position: relative; overflow: hidden; }
      .le-area.drop { outline: 2px solid #9146ff; }
      .le-area .le-n { position: absolute; right: 4px; bottom: 2px; font-size: 10px; color: #8c87a6; }
      .le-div { flex: none; background: transparent; position: relative; }
      .le-card.rows .le-div { height: 8px; cursor: row-resize; }
      .le-card.columns .le-div { width: 8px; cursor: col-resize; }
      .le-div::after { content: ""; position: absolute; background: #6f6890; border-radius: 2px; }
      .le-card.rows .le-div::after { left: 30%; right: 30%; top: 3px; height: 2px; }
      .le-card.columns .le-div::after { top: 30%; bottom: 30%; left: 3px; width: 2px; }
      .le-div:hover::after { background: #9146ff; }
      .le-chip { font-size: 11px; padding: 1px 6px; border-radius: 10px; background: #9146ff; color: #fff; cursor: grab; border: 1px solid #9146ff; }
      .le-chip.auto { background: transparent; color: #d9ccff; border-style: dashed; }
      .le-chip.off { background: transparent; color: #8c87a6; border-color: #4a4466; }
      .le-tray { min-height: 26px; border: 1px dashed #4a4466; border-radius: 6px; padding: 4px; display: flex; flex-wrap: wrap; gap: 3px; align-items: center; }
      .le-tray.drop { outline: 2px solid #9146ff; }
      .le-tray .le-t { font-size: 11px; color: #8c87a6; margin-right: 4px; }
      .le-ghost { position: fixed; pointer-events: none; z-index: 99; opacity: .85; }
      .le-hint { font-size: 11px; color: #8c87a6; }
      .le-row button.le-sel { background: #9146ff; color: #fff; border-color: #9146ff; }
      .le-tog { font-size: 11px; padding: 1px 6px; border-radius: 10px; cursor: pointer; border: 1px solid #9146ff; background: #9146ff; color: #fff; }
      .le-tog.off { background: transparent; color: #8c87a6; border-color: #4a4466; }
      .le-row input.le-name { flex: 1 1 100px; min-width: 0; }
      .le-row button.le-confirm { background: #e5484d; color: #fff; }
    `;
    document.head.append(st);
  }

  let state = null;
  let busy = false;
  let sel = ""; // the window being edited: "" = the main one, else an extra window's name
  let pendingSel = null;
  const NAME = /^[a-z0-9][a-z0-9_-]{0,19}$/;
  const wins = () => (state && state.windows) || {};
  const sfx = () => (sel ? " " + sel : "");
  // The edited window: { layout, groups, views: { tasks: true… } }.
  function cur() {
    const w = sel && wins()[sel];
    if (!w) return { layout: state.layout, groups: state.groups || [], views: state.views || {} };
    return { layout: w.layout, groups: w.groups || [], views: Object.fromEntries((w.views || []).map((v) => [v, true])), win: w };
  }
  const outer = document.createElement("div");
  outer.className = "le";
  container.append(outer);
  // Window picker: its name field stays in place (redraws would lose what is being typed).
  const winBar = document.createElement("div");
  winBar.className = "le-row";
  const winBtns = document.createElement("span");
  winBtns.className = "le-row";
  const newName = document.createElement("input");
  newName.type = "text";
  newName.className = "le-name";
  newName.maxLength = 20;
  const addBtn = document.createElement("button");
  winBar.append(winBtns, newName, addBtn);
  const root = document.createElement("div");
  root.className = "le";
  outer.append(winBar, root);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  newName.placeholder = T.newWin;
  newName.title = T.badName;
  addBtn.textContent = T.add;
  addBtn.onclick = () => {
    const n = newName.value.trim().toLowerCase();
    if (!NAME.test(n) || /^\d+$/.test(n) || n === "main") return newName.focus();
    pendingSel = n;
    newName.value = "";
    if (wins()[n]) { sel = n; pendingSel = null; return render(); }
    opts.send(`windows-views ${n} none`);
  };
  newName.onkeydown = (e) => { if (e.key === "Enter") addBtn.click(); };

  function chip(view, cls, title) {
    const c = el("span", "le-chip " + cls, T[view]);
    c.title = title;
    c.onpointerdown = (ev) => startChipDrag(ev, view, c);
    return c;
  }

  // Window picker, the window's views, then (extra window) its title, pomodoro and delete.
  function renderWindows() {
    if (pendingSel && wins()[pendingSel]) { sel = pendingSel; pendingSel = null; }
    if (sel && !wins()[sel]) sel = "";
    winBtns.replaceChildren(el("span", "", T.window));
    for (const n of ["", ...Object.keys(wins())]) {
      const b = el("button", n === sel ? "le-sel" : "", n || T.main);
      if (n && wins()[n].enabled === false) { b.style.opacity = ".5"; b.title = T.disabled; b.textContent = n + " ⏸"; }
      b.onclick = () => { sel = n; render(); };
      winBtns.append(b);
    }
    // Views of the selected window: the main one's with !f-<view>-config on|off, an extra one's with windows-views.
    const c = cur();
    const row = el("div", "le-row");
    row.append(el("span", "", T.views));
    for (const v of VIEWS) {
      const on = !!c.views[v];
      const t = el("span", "le-tog" + (on ? "" : " off"), T[v]);
      t.onclick = () => opts.send(sel ? `windows-views ${sel} ${on ? "-" : "+"}${v}`
        : v === "pomo" ? `pomo-config graphic ${on ? "off" : "on"}` : `${v}-config ${on ? "off" : "on"}`);
      row.append(t);
    }
    root.append(row);
    // Optional lines for the selected window (the control panel: main = OBS source and features, extra = a note).
    const info = opts.windowInfo && opts.windowInfo(sel);
    if (info) root.append(info);

    if (!c.win) return;
    const row2 = el("div", "le-row");
    // Off: the window shows nothing but keeps its settings and its OBS source.
    const enOn = c.win.enabled !== false;
    const en = el("button", enOn ? "" : "le-confirm", `${T.enabled}: ${enOn ? T.on : T.offWord}`);
    en.title = state.winMode === "canvas" ? T.disabledCanvas : T.disabled;
    en.onclick = () => opts.send(`windows-enable ${sel} ${enOn ? "off" : "on"}`);
    row2.append(en);
    const bgOn = c.win.background !== false;
    const bg = el("button", "", `${T.bg}: ${bgOn ? T.on : T.offWord}`);
    bg.title = T.bgHint;
    bg.onclick = () => opts.send(`windows-background ${sel} ${bgOn ? "off" : "on"}`);
    row2.append(bg);
    const titleOn = !!c.win.title;
    const tb = el("button", "", `${T.title}: ${titleOn ? T.on : T.offWord}`);
    tb.onclick = () => opts.send(`windows-title ${sel} ${titleOn ? "off" : "on"}`);
    // The bar shows in one window only: switching it on here takes it from the others.
    const barOn = state.pomoWin === sel;
    const bb = el("button", "", `${T.bar}: ${barOn ? T.on : T.offWord}`);
    bb.onclick = () => opts.send(`windows-pomo ${sel} ${barOn ? "off" : "on"}`);
    row2.append(tb, bb);
    const del = el("button", "", "🗑");
    del.onclick = () => {
      if (!del.classList.contains("le-confirm")) {
        del.classList.add("le-confirm");
        del.textContent = T.sure;
        return setTimeout(() => { del.classList.remove("le-confirm"); del.textContent = "🗑"; }, 3000);
      }
      opts.send(`windows-remove ${sel}`);
    };
    row2.append(del);
    // The window's own title text (empty = the main title).
    const row3 = el("div", "le-row");
    const ti = el("input", "le-name");
    ti.type = "text";
    ti.maxLength = 60;
    ti.placeholder = T.titlePh;
    ti.value = c.win.titleText || "";
    const setT = el("button", "", T.set);
    setT.onclick = () => opts.send(`windows-title ${sel} ${ti.value.trim() || "reset"}`);
    ti.onkeydown = (e) => { if (e.key === "Enter") { setT.click(); ti.blur(); } };
    row3.append(el("span", "", T.title), ti, setT);
    root.append(row2, row3, el("div", "le-hint", state.winMode === "canvas" ? T.inCanvas : T.obs.replace("{n}", sel)));
  }

  function render() {
    if (!state || busy) return;
    // Don't redraw under a field being typed in (a window's title).
    if (root.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;
    root.replaceChildren();
    renderWindows();
    const c = cur();
    const L = c.layout;

    const top = el("div", "le-row");
    top.append(el("span", "", T.areas));
    const minus = el("button", "", "−");
    minus.onclick = () => L.count > 1 && opts.send(`layout-areas ${L.count - 1}${sfx()}`);
    const plus = el("button", "", "+");
    plus.onclick = () => L.count < 6 && opts.send(`layout-areas ${L.count + 1}${sfx()}`);
    const dir = el("button", "", L.direction === "columns" ? T.side : T.stacked);
    dir.onclick = () => opts.send(`layout-${L.direction === "columns" ? "rows" : "columns"}${sfx()}`);
    top.append(minus, el("b", "", String(L.count)), plus, dir);
    root.append(top);

    const card = el("div", "le-card " + (L.direction === "columns" ? "columns" : "rows"));
    const groups = c.groups;
    for (let i = 0; i < L.count; i++) {
      if (i > 0) {
        const d = el("div", "le-div");
        d.onpointerdown = (ev) => startResize(ev, i - 1, card);
        card.append(d);
      }
      const a = el("div", "le-area");
      a.dataset.i = String(i);
      a.style.flex = `${L.sizes[i] || 1} 1 0`;
      for (const v of groups[i] || []) {
        const fixed = L.assign[v] === i + 1;
        a.append(chip(v, fixed ? "" : "auto", fixed ? T.fixed : T.auto));
      }
      if (!(groups[i] || []).length) a.append(el("span", "le-hint", T.empty));
      a.append(el("span", "le-n", `${i + 1} · ${Math.round(L.sizes[i] || 0)}%`));
      card.append(a);
    }
    root.append(card);

    const tray = el("div", "le-tray");
    tray.append(el("span", "le-t", T.tray));
    for (const v of VIEWS) {
      if (c.views[v]) continue;
      const where = L.assign[v] ? ` → ${L.assign[v]}` : "";
      const off = chip(v, "off", T.off + where);
      off.textContent = T[v] + where;
      tray.append(off);
    }
    root.append(tray, el("div", "le-hint", T.hint));
  }

  function startResize(ev, i, card) {
    ev.preventDefault();
    const L = cur().layout;
    const sizes = L.sizes.slice();
    const horizontal = L.direction === "columns";
    const rect = card.getBoundingClientRect();
    const total = horizontal ? rect.width : rect.height;
    const start = horizontal ? ev.clientX : ev.clientY;
    const pair = sizes[i] + sizes[i + 1];
    const areasEls = card.querySelectorAll(".le-area");
    busy = true;
    const move = (e) => {
      const delta = (((horizontal ? e.clientX : e.clientY) - start) / total) * 100;
      const a = Math.max(8, Math.min(pair - 8, L.sizes[i] + delta));
      sizes[i] = a;
      sizes[i + 1] = pair - a;
      areasEls[i].style.flex = `${sizes[i]} 1 0`;
      areasEls[i + 1].style.flex = `${sizes[i + 1]} 1 0`;
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      busy = false;
      opts.send(`layout-sizes ${sizes.map((x) => Math.round(x * 10) / 10).join(" ")}${sfx()}`);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function startChipDrag(ev, view, chipEl) {
    ev.preventDefault();
    busy = true;
    const ghost = chipEl.cloneNode(true);
    ghost.classList.add("le-ghost");
    document.body.append(ghost);
    let target = null;
    const place = (e) => {
      ghost.style.left = e.clientX + 6 + "px";
      ghost.style.top = e.clientY + 6 + "px";
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const t = under && (under.closest(".le-area") || under.closest(".le-tray"));
      if (target && target !== t) target.classList.remove("drop");
      target = t && root.contains(t) ? t : null;
      if (target) target.classList.add("drop");
    };
    place(ev);
    const up = () => {
      window.removeEventListener("pointermove", place);
      window.removeEventListener("pointerup", up);
      ghost.remove();
      busy = false;
      if (target) {
        target.classList.remove("drop");
        opts.send((target.classList.contains("le-tray") ? `layout-place ${view} auto` : `layout-place ${view} ${Number(target.dataset.i) + 1}`) + sfx());
      }
      render();
    };
    window.addEventListener("pointermove", place);
    window.addEventListener("pointerup", up);
  }

  return {
    update(s) {
      state = s;
      render();
    },
    refresh() { render(); },
    // Edit this window ("" = the main one), e.g. picked on the canvas miniature.
    select(n) {
      if (n && !wins()[n]) return;
      sel = n || "";
      render();
    },
  };
};
