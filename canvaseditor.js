// Windows mode switch and, in canvas mode, a miniature of the OBS canvas: the main card and each window are
// boxes moved by dragging and resized by their corner (sent as !f-windows-place <name> x y w h, in %).
window.FaelynCanvasEditor = (container, opts) => {
  "use strict";

  const T = {
    en: {
      mode: "Windows", sources: "Separate OBS sources", canvas: "One source (canvas)",
      hintSources: "Each extra window is its own OBS browser source (overlay.html?window=<name>).",
      hintCanvas: "Everything shows inside the main source, which covers the OBS canvas. Drag a box to move it, its corner to resize it. Presets keep the places.",
      fit: "Fit the main source to the OBS canvas", main: "Main", size: "Canvas {w} × {h}", off: "off (hidden)",
    },
    fr: {
      mode: "Fenêtres", sources: "Sources OBS séparées", canvas: "Une seule source (canevas)",
      hintSources: "Chaque fenêtre en plus est sa propre source navigateur OBS (overlay.html?window=<nom>).",
      hintCanvas: "Tout s'affiche dans la source principale, qui couvre le canevas OBS. Glisse une boîte pour la déplacer, son coin pour la redimensionner. Les profils gardent les places.",
      fit: "Mettre la source principale à la taille du canevas OBS", main: "Principale", size: "Canevas {w} × {h}", off: "désactivée (cachée)",
    },
  }[opts.lang === "fr" ? "fr" : "en"];

  if (!document.getElementById("ce-style")) {
    const st = document.createElement("style");
    st.id = "ce-style";
    st.textContent = `
      .ce { display: flex; flex-direction: column; gap: 6px; user-select: none; }
      .ce-row { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
      .ce-row button.ce-sel { background: #9146ff; color: #fff; border-color: #9146ff; }
      .ce-stage { position: relative; width: 100%; border: 1px solid #4a4466; border-radius: 4px; touch-action: none; overflow: hidden;
        background: #14121c linear-gradient(#ffffff0d 1px, transparent 1px) 0 0 / 10% 10%,
          linear-gradient(90deg, #ffffff0d 1px, transparent 1px) 0 0 / 10% 10%; }
      .ce-box { position: absolute; box-sizing: border-box; border: 1px solid #9146ff; border-radius: 3px; background: #9146ff33; cursor: move;
        display: flex; align-items: flex-start; overflow: hidden; }
      .ce-box.main { border-color: #2fbf71; background: #2fbf7133; }
      .ce-box.off { border-style: dashed; opacity: .5; }
      .ce-box.sel { box-shadow: 0 0 0 2px #fff8; }
      .ce-box.drag { opacity: .85; z-index: 5; }
      .ce-box b { font-size: 10px; line-height: 1.2; padding: 1px 3px; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
      .ce-rs { position: absolute; right: 0; bottom: 0; width: 10px; height: 10px; cursor: nwse-resize;
        background: linear-gradient(135deg, transparent 50%, #fff9 50%); }
      .ce-hint { font-size: 11px; color: #8c87a6; }
    `;
    document.head.append(st);
  }

  let state = null;
  let busy = false;
  let sel = "";
  const root = document.createElement("div");
  root.className = "ce";
  container.append(root);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const r1 = (v) => Math.round(v * 2) / 2;
  const pos = (box, r) => Object.assign(box.style, { left: r.x + "%", top: r.y + "%", width: r.w + "%", height: r.h + "%" });

  function render() {
    if (!state || busy || !state.windows) return;
    root.replaceChildren();
    const canvas = state.winMode === "canvas";
    const row = el("div", "ce-row");
    row.append(el("span", "", T.mode));
    for (const [mode, label] of [["sources", T.sources], ["canvas", T.canvas]]) {
      const b = el("button", mode === state.winMode ? "ce-sel" : "", label);
      b.onclick = () => opts.send(`windows-mode ${mode}`);
      row.append(b);
    }
    root.append(row);
    if (!canvas) return root.append(el("div", "ce-hint", T.hintSources));

    const cw = (state.canvas && state.canvas.w) || 1920;
    const ch = (state.canvas && state.canvas.h) || 1080;
    const stage = el("div", "ce-stage");
    stage.style.aspectRatio = `${cw} / ${ch}`;
    const items = [["", state.mainRect, true], ...Object.entries(state.windows).map(([n, w]) => [n, w.rect, w.enabled !== false])];
    for (const [name, rect, on] of items) {
      if (!rect) continue;
      const box = el("div", "ce-box" + (name ? "" : " main") + (on ? "" : " off") + (name === sel ? " sel" : ""));
      box.title = (name || T.main) + (on ? "" : " · " + T.off);
      box.append(el("b", "", (name || T.main) + (on ? "" : " ⏸")));
      const rs = el("span", "ce-rs");
      box.append(rs);
      pos(box, rect);
      box.onpointerdown = (ev) => startDrag(ev, stage, box, name, rect, ev.target === rs);
      stage.append(box);
    }
    root.append(stage);
    const info = el("div", "ce-row");
    info.append(el("span", "ce-hint", T.size.replace("{w}", cw).replace("{h}", ch)));
    if (opts.obs) {
      const fit = el("button", "", T.fit);
      fit.onclick = () => opts.send("windows-mode canvas");
      info.append(fit);
    }
    root.append(info, el("div", "ce-hint", T.hintCanvas));
  }

  function startDrag(ev, stage, box, name, rect, resize) {
    if (ev.button !== 0) return;
    ev.preventDefault();
    sel = name;
    if (opts.onSelect) opts.onSelect(name);
    for (const b of stage.querySelectorAll(".ce-box")) b.classList.toggle("sel", b === box);
    busy = true;
    box.classList.add("drag");
    const sr = stage.getBoundingClientRect();
    const sx = ev.clientX;
    const sy = ev.clientY;
    const r = { ...rect };
    const move = (e) => {
      const dx = ((e.clientX - sx) / sr.width) * 100;
      const dy = ((e.clientY - sy) / sr.height) * 100;
      if (resize) {
        r.w = r1(Math.max(3, Math.min(100 - rect.x, rect.w + dx)));
        r.h = r1(Math.max(3, Math.min(100 - rect.y, rect.h + dy)));
      } else {
        r.x = r1(Math.max(0, Math.min(100 - rect.w, rect.x + dx)));
        r.y = r1(Math.max(0, Math.min(100 - rect.h, rect.y + dy)));
      }
      pos(box, r);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      box.classList.remove("drag");
      busy = false;
      if (r.x !== rect.x || r.y !== rect.y || r.w !== rect.w || r.h !== rect.h) {
        opts.send(`windows-place ${name || "main"} ${r.x} ${r.y} ${r.w} ${r.h}`);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return {
    update(s) {
      state = s;
      render();
    },
  };
};
