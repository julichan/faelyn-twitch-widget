// Pomodoro view: an animated ring. The arc drains with the time left in the phase, a dot travels along its
// end and the minute ticks go out as time passes; the status and the time left are written in the middle,
// the cycles as dots below. Built once per render, then update() moves it (called 4 times a second).
window.FaelynWidgetPomoView = (api) => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const R = 78; // ring radius in the 200×200 drawing
  const C = 2 * Math.PI * R;
  const TICKS = 60;
  let nodes = null;
  let last = "";

  const svg = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, String(v));
    if (parent) parent.append(e);
    return e;
  };

  function render(root) {
    const box = document.createElement("div");
    box.className = "pomoview";
    const s = svg("svg", { viewBox: "0 0 200 200", class: "pr" });
    svg("circle", { class: "pr-disc", cx: 100, cy: 100, r: 96 }, s);
    const ticks = svg("g", { class: "pr-ticks" }, s);
    const tickEls = [];
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * 2 * Math.PI;
      const long = i % 5 === 0;
      const r1 = 92;
      const r2 = long ? 86 : 89;
      tickEls.push(svg("line", {
        x1: (100 + r1 * Math.sin(a)).toFixed(2), y1: (100 - r1 * Math.cos(a)).toFixed(2),
        x2: (100 + r2 * Math.sin(a)).toFixed(2), y2: (100 - r2 * Math.cos(a)).toFixed(2), class: long ? "long" : "",
      }, ticks));
    }
    svg("circle", { class: "pr-track", cx: 100, cy: 100, r: R }, s);
    const arc = svg("circle", { class: "pr-arc", cx: 100, cy: 100, r: R, "stroke-dasharray": C.toFixed(2), transform: "rotate(-90 100 100)" }, s);
    const head = svg("g", { class: "pr-head" }, s);
    svg("circle", { cx: 100, cy: 100 - R, r: 8 }, head);
    const phase = svg("text", { class: "pr-phase", x: 100, y: 74 }, s);
    const time = svg("text", { class: "pr-time", x: 100, y: 114 }, s);
    const dots = svg("g", { class: "pr-dots" }, s);
    box.append(s);
    root.append(box);
    nodes = { box, arc, head, phase, time, dots, tickEls };
    last = "";
    update();
    return 1;
  }

  // Fraction of the phase still to go (1 = just started), and what to write.
  function status(now) {
    const p = api.pomo();
    const left = api.remaining(now);
    const total = (p.phase === "break" ? p.brk : p.focus) * 60000;
    if (p.phase === "done") return { kind: "done", frac: 1, left: 0 };
    if (p.phase === "idle") return { kind: "idle", frac: 1, left };
    return { kind: p.phase, frac: total > 0 ? Math.min(1, Math.max(0, left / total)) : 0, left, paused: !!p.paused };
  }

  function update() {
    if (!nodes || !nodes.box.parentNode) return;
    const p = api.pomo();
    const st = status(Date.now());
    const n = nodes;
    // A new phase refills the ring at once instead of sweeping back.
    const key = `${p.phase}:${p.cycle}`;
    const jump = key !== last;
    last = key;
    n.box.classList.toggle("jump", jump);
    n.box.dataset.phase = st.kind;
    n.box.classList.toggle("paused", !!st.paused);
    n.arc.setAttribute("stroke-dashoffset", (C * (1 - st.frac)).toFixed(2));
    n.head.style.transform = `rotate(${(-(1 - st.frac) * 360).toFixed(2)}deg)`;
    n.head.style.opacity = st.kind === "focus" || st.kind === "break" ? "" : "0";
    const lit = Math.ceil(st.frac * TICKS);
    n.tickEls.forEach((t, i) => t.classList.toggle("on", i < lit));

    // Paused mid-phase says so; a phase waiting to be started (auto off) keeps its name and blinks.
    const label = st.kind === "done" ? api.ui("pomoDone") : st.kind === "idle" ? api.ui("pomoReady")
      : st.paused && p.started ? api.ui("pomoPausedShort") : api.ui(st.kind === "break" ? "pomoBreak" : "pomoFocus");
    const mark = st.kind === "done" ? "✅" : st.kind === "break" ? "☕" : st.paused ? "⏸" : "🍅";
    const phaseText = `${mark} ${label}`;
    if (n.phase.textContent !== phaseText) n.phase.textContent = phaseText;
    const timeText = st.kind === "done" ? `${p.cycles}/${p.cycles}` : api.fmtTime(st.left);
    if (n.time.textContent !== timeText) n.time.textContent = timeText;

    // Cycle dots: done ones full, the current one ringed.
    const sig = `${p.cycles}:${p.cycle}:${p.phase}`;
    if (n.dots.dataset.sig !== sig) {
      n.dots.dataset.sig = sig;
      n.dots.replaceChildren();
      const count = Math.min(p.cycles, 12);
      const gap = Math.min(14, 110 / Math.max(1, count));
      const x0 = 100 - ((count - 1) * gap) / 2;
      const doneCount = p.phase === "done" ? count : p.phase === "idle" ? 0 : p.phase === "break" ? p.cycle : p.cycle - 1;
      for (let i = 0; i < count; i++) {
        const cls = i < doneCount ? "full" : i === doneCount && p.phase !== "idle" && p.phase !== "done" ? "now" : "";
        svg("circle", { cx: (x0 + i * gap).toFixed(2), cy: 140, r: 4, class: cls }, n.dots);
      }
    }
  }

  return { render, update };
};
