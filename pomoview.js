// Pomodoro view: an animated graphic of the time left in the phase, in one of several styles, with the
// status and the time left written over it and the cycles as dots. Built once per render, then update()
// moves it (called 4 times a second).
//   ring      — a ring that drains, a dot along its end, minute ticks going out
//   tomato    — a tomato emptying like a liquid (wavy surface), leaves swaying while it runs
//   hourglass — sand running from the top bulb to the bottom; the glass flips at each new phase
//   bar       — a wide gauge draining, with stripes moving inside
//   astral    — a night sky: a glowing orbit trail shrinks with the time left, a ringed planet at its end
//   tech      — a HUD: segments light up with progress, rings spin, a scan line sweeps, a percentage
//   nature    — a plant grows in its pot: stem, leaves one by one, a flower blooming at the end
//   writing   — a sheet fills with handwritten lines, a quill writing along; a new page each phase
//   reading   — an open book: lines read darken as time goes, the page stacks move across, pages turn
window.FaelynWidgetPomoView = (api) => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const STYLES = ["ring", "tomato", "hourglass", "bar", "astral", "tech", "nature", "writing", "reading"];
  // Styles that animate a fresh start at each new phase (flip / new page).
  const FLIP = new Set(["hourglass", "writing"]);
  // What a finished session looks like: 1 = full (ring, full orbit), else the end of the phase.
  const DONE_FULL = new Set(["ring", "astral"]);
  const clamp = (x) => Math.min(1, Math.max(0, x));
  // Star field for the astral style: always the same (fixed seed), spread over the sky disc.
  // Each star: x, y, radius, kind ("" | "bright" | "blue" | "warm"), twinkle duration and delay.
  const STARS = (() => {
    let seed = 20261209;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const out = [];
    while (out.length < 70) {
      const a = rnd() * 2 * Math.PI;
      const d = Math.sqrt(rnd()) * 92;
      const x = 100 + d * Math.cos(a);
      const y = 100 + d * Math.sin(a);
      const k = rnd();
      const kind = k < 0.1 ? "bright" : k < 0.18 ? "blue" : k < 0.24 ? "warm" : "";
      const r = kind === "bright" ? 1.3 + rnd() * 0.6 : 0.4 + rnd() * 0.8;
      out.push([x, y, r, kind, 2 + rnd() * 4, rnd() * 5]);
    }
    return out;
  })();
  let nodes = null;
  let last = "";
  let uid = 0;

  const svg = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, String(v));
    if (parent) parent.append(e);
    return e;
  };
  const fx = (n) => n.toFixed(2);

  // ---- styles: each draws into the svg and returns { move(st), text: {phase, time, dots: {x, y}} } ----

  function ring(s) {
    const R = 78;
    const C = 2 * Math.PI * R;
    svg("circle", { class: "pr-disc", cx: 100, cy: 100, r: 96 }, s);
    const ticks = svg("g", { class: "pr-ticks" }, s);
    const tickEls = [];
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * Math.PI;
      const r2 = i % 5 === 0 ? 86 : 89;
      tickEls.push(svg("line", {
        x1: fx(100 + 92 * Math.sin(a)), y1: fx(100 - 92 * Math.cos(a)), x2: fx(100 + r2 * Math.sin(a)), y2: fx(100 - r2 * Math.cos(a)),
        class: i % 5 === 0 ? "long" : "",
      }, ticks));
    }
    svg("circle", { class: "pr-track", cx: 100, cy: 100, r: R }, s);
    const arc = svg("circle", { class: "pr-arc", cx: 100, cy: 100, r: R, "stroke-dasharray": fx(C), transform: "rotate(-90 100 100)" }, s);
    const head = svg("g", { class: "pr-head" }, s);
    svg("circle", { cx: 100, cy: 100 - R, r: 8 }, head);
    return {
      text: { phase: 74, time: 114, dots: { x: 100, y: 140 } },
      move(st) {
        arc.setAttribute("stroke-dashoffset", fx(C * (1 - st.frac)));
        head.style.transform = `rotate(${fx(-(1 - st.frac) * 360)}deg)`;
        head.style.opacity = st.running ? "" : "0";
        const lit = Math.ceil(st.frac * 60);
        tickEls.forEach((t, i) => t.classList.toggle("on", i < lit));
      },
    };
  }

  function tomato(s, id) {
    const body = "M100 46 C150 40 180 72 180 116 C180 160 146 186 100 186 C54 186 20 160 20 116 C20 72 50 40 100 46 Z";
    const defs = svg("defs", {}, s);
    svg("path", { d: body }, svg("clipPath", { id: `pv-body-${id}` }, defs));
    svg("path", { class: "pt-back", d: body }, s);
    const liquid = svg("g", { "clip-path": `url(#pv-body-${id})` }, s);
    const level = svg("g", { class: "pt-level" }, liquid);
    let wave = "M-400 0";
    for (let x = -400; x < 400; x += 100) wave += ` Q${x + 50} ${(x / 100) % 2 ? 7 : -7} ${x + 100} 0`;
    svg("path", { class: "pt-wave", d: wave + " V220 H-400 Z" }, level);
    svg("path", { class: "pt-wave back", d: wave + " V220 H-400 Z" }, level);
    svg("path", { class: "pt-shell", d: body }, s);
    svg("ellipse", { class: "pt-shine", cx: 62, cy: 84, rx: 16, ry: 9, transform: "rotate(-30 62 84)" }, s);
    const leaves = svg("g", { class: "pt-leaves" }, s);
    svg("path", { d: "M100 50 C86 30 64 34 56 40 C72 42 84 48 100 52 C112 44 130 36 146 40 C134 30 112 32 100 50 Z" }, leaves);
    svg("path", { class: "pt-stem", d: "M99 52 C98 40 100 30 106 22" }, leaves);
    const TOP = 46;
    const H = 140;
    return {
      text: { phase: 98, time: 132, dots: { x: 100, y: 162 } },
      move(st) {
        level.style.transform = `translateY(${fx(TOP + H * (1 - st.frac))}px)`;
      },
    };
  }

  function hourglass(s, id) {
    const glass = "M54 26 H146 C146 70 110 84 104 100 C110 116 146 130 146 174 H54 C54 130 90 116 96 100 C90 84 54 70 54 26 Z";
    const defs = svg("defs", {}, s);
    svg("path", { d: glass }, svg("clipPath", { id: `pv-glass-${id}` }, defs));
    const turn = svg("g", { class: "ph-turn" }, s);
    svg("path", { class: "ph-glass", d: glass }, turn);
    const sand = svg("g", { "clip-path": `url(#pv-glass-${id})` }, turn);
    const top = svg("rect", { class: "ph-sand", x: 40, width: 120 }, sand);
    const bottom = svg("rect", { class: "ph-sand", x: 40, width: 120 }, sand);
    const stream = svg("line", { class: "ph-stream", x1: 100, y1: 100, x2: 100, y2: 174 }, sand);
    svg("path", { class: "ph-outline", d: glass }, turn);
    svg("rect", { class: "ph-frame", x: 40, y: 14, width: 120, height: 12, rx: 4 }, turn);
    svg("rect", { class: "ph-frame", x: 40, y: 174, width: 120, height: 12, rx: 4 }, turn);
    return {
      text: { phase: 64, time: 146, dots: { x: 100, y: 197 } },
      move(st) {
        const topY = 100 - 70 * st.frac;
        top.setAttribute("y", fx(topY));
        top.setAttribute("height", fx(100 - topY));
        const botY = 174 - 70 * (1 - st.frac);
        bottom.setAttribute("y", fx(botY));
        bottom.setAttribute("height", fx(174 - botY));
        stream.setAttribute("y2", fx(botY));
        stream.style.opacity = st.running && st.frac > 0 ? "" : "0";
      },
    };
  }

  function bar(s, id) {
    const defs = svg("defs", {}, s);
    const clip = svg("rect", { x: 10, y: 44, height: 44, rx: 22, width: 280 }, svg("clipPath", { id: `pv-bar-${id}` }, defs));
    svg("rect", { class: "pb-track", x: 10, y: 44, width: 280, height: 44, rx: 22 }, s);
    const inside = svg("g", { "clip-path": `url(#pv-bar-${id})` }, s);
    svg("rect", { class: "pb-fill", x: 10, y: 44, width: 280, height: 44 }, inside);
    const stripes = svg("g", { class: "pb-stripes" }, inside);
    for (let x = -40; x < 330; x += 20) svg("path", { d: `M${x} 88 L${x + 24} 44 L${x + 34} 44 L${x + 10} 88 Z` }, stripes);
    svg("rect", { class: "pb-edge", x: 10, y: 44, width: 280, height: 44, rx: 22 }, s);
    return {
      text: { phase: 28, time: 67, dots: { x: 150, y: 110 } },
      move(st) {
        clip.setAttribute("width", fx(280 * st.frac));
      },
    };
  }

  function astral(s, id) {
    const defs = svg("defs", {}, s);
    const sky = svg("radialGradient", { id: `pv-sky-${id}`, cx: "50%", cy: "40%", r: "62%" }, defs);
    svg("stop", { offset: "0%", "stop-color": "#2b2266" }, sky);
    svg("stop", { offset: "100%", "stop-color": "#07051a" }, sky);
    svg("circle", { class: "pa-sky", cx: 100, cy: 100, r: 96, fill: `url(#pv-sky-${id})` }, s);
    const stars = svg("g", { class: "pa-stars" }, s);
    for (const [x, y, r, kind, dur, delay] of STARS) {
      const c = svg("circle", { cx: fx(x), cy: fx(y), r: fx(r), class: kind }, stars);
      c.style.animationDuration = `${fx(dur)}s`;
      c.style.animationDelay = `-${fx(delay)}s`;
    }
    svg("path", { class: "pa-shoot", d: "M34 46 L74 62" }, s);
    // The time left is a glowing trail along the orbit, shrinking like the ring style; a small ringed
    // planet travels at its end.
    const R = 84;
    const C = 2 * Math.PI * R;
    svg("circle", { class: "pa-orbit", cx: 100, cy: 100, r: R }, s);
    const trail = svg("circle", { class: "pa-trail", cx: 100, cy: 100, r: R, "stroke-dasharray": fx(C), transform: "rotate(-90 100 100)" }, s);
    const sat = svg("g", { class: "pa-sat" }, s);
    svg("ellipse", { class: "pa-ring", cx: 100, cy: 100 - R, rx: 11, ry: 3.5, transform: `rotate(-20 100 ${100 - R})` }, sat);
    svg("circle", { class: "pa-planet", cx: 100, cy: 100 - R, r: 6 }, sat);
    return {
      text: { phase: 80, time: 112, dots: { x: 100, y: 142 } },
      move(st) {
        trail.setAttribute("stroke-dashoffset", fx(C * (1 - st.frac)));
        sat.style.transform = `rotate(${fx(-(1 - st.frac) * 360)}deg)`;
      },
    };
  }

  function tech(s, id) {
    const defs = svg("defs", {}, s);
    const hex = Array.from({ length: 6 }, (_, i) => {
      const a = Math.PI / 6 + (i * Math.PI) / 3;
      return `${fx(100 + 58 * Math.cos(a))} ${fx(100 + 58 * Math.sin(a))}`;
    });
    const hexPath = `M${hex.join(" L")} Z`;
    svg("path", { d: hexPath }, svg("clipPath", { id: `pv-hex-${id}` }, defs));
    svg("circle", { class: "px-disc", cx: 100, cy: 100, r: 96 }, s);
    svg("circle", { class: "px-spin a", cx: 100, cy: 100, r: 92 }, s);
    const N = 48;
    const segs = [];
    const segG = svg("g", { class: "px-segs" }, s);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * Math.PI;
      segs.push(svg("line", {
        x1: fx(100 + 72 * Math.sin(a)), y1: fx(100 - 72 * Math.cos(a)), x2: fx(100 + 84 * Math.sin(a)), y2: fx(100 - 84 * Math.cos(a)),
      }, segG));
    }
    svg("circle", { class: "px-spin b", cx: 100, cy: 100, r: 66 }, s);
    svg("path", { class: "px-hex", d: hexPath }, s);
    const scan = svg("g", { "clip-path": `url(#pv-hex-${id})` }, s);
    svg("rect", { class: "px-scan", x: 40, y: 98, width: 120, height: 3 }, scan);
    const pct = svg("text", { class: "px-pct", x: 100, y: 134 }, s);
    return {
      text: { phase: 76, time: 106, dots: { x: 100, y: 152 } },
      move(st) {
        const prog = 1 - st.frac;
        const lit = Math.floor(prog * N + 1e-9);
        segs.forEach((g, i) => g.classList.toggle("on", i < lit));
        const t = `${Math.floor(prog * 100)}%`;
        if (pct.textContent !== t) pct.textContent = t;
      },
    };
  }

  function nature(s) {
    svg("circle", { class: "pn-disc", cx: 100, cy: 100, r: 96 }, s);
    const sun = svg("g", { class: "pn-sun" }, s);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * Math.PI;
      svg("line", { x1: fx(160 + 17 * Math.cos(a)), y1: fx(40 + 17 * Math.sin(a)), x2: fx(160 + 24 * Math.cos(a)), y2: fx(40 + 24 * Math.sin(a)) }, sun);
    }
    svg("circle", { class: "pn-sunball", cx: 160, cy: 40, r: 12 }, s);
    const plant = svg("g", { class: "pn-plant" }, s);
    const stem = svg("path", { class: "pn-stem", d: "M100 156 C93 132 108 116 100 94 C94 74 106 60 100 40", pathLength: 100 }, plant);
    const LEAVES = [[0.14, 97, 142, -1], [0.28, 104, 126, 1], [0.44, 102, 106, -1], [0.58, 100, 88, 1], [0.72, 102, 70, -1]];
    const leaves = LEAVES.map(([t, x, y, side]) => {
      const g = svg("g", { transform: `translate(${x} ${y}) scale(${side} 1)` }, plant);
      return { t, el: svg("path", { class: "pn-leaf", d: "M0 0 C6 -11 20 -13 30 -5 C22 3 9 5 0 0 Z", transform: "scale(0)" }, g) };
    });
    const flowerAt = svg("g", { transform: "translate(100 40)" }, plant);
    const flower = svg("g", { class: "pn-flower", transform: "scale(0)" }, flowerAt);
    for (let i = 0; i < 6; i++) svg("ellipse", { class: "pn-petal", cx: 0, cy: -10, rx: 6, ry: 10, transform: `rotate(${i * 60})` }, flower);
    svg("circle", { class: "pn-heart", cx: 0, cy: 0, r: 6 }, flower);
    svg("path", { class: "pn-pot", d: "M66 160 H134 L126 196 H74 Z" }, s);
    svg("rect", { class: "pn-rim", x: 62, y: 152, width: 76, height: 10, rx: 3 }, s);
    return {
      text: { phase: 62, time: 118, dots: { x: 100, y: 180 } },
      move(st) {
        const grow = 1 - st.frac;
        stem.setAttribute("stroke-dashoffset", fx(100 * (1 - clamp(grow / 0.8))));
        for (const l of leaves) l.el.setAttribute("transform", `scale(${fx(clamp((grow - l.t) / 0.12))})`);
        flower.setAttribute("transform", `scale(${fx(clamp((grow - 0.84) / 0.16))})`);
      },
    };
  }

  function writing(s) {
    const tilt = svg("g", { transform: "rotate(-3 100 104)" }, s);
    const page = svg("g", { class: "pw-page" }, tilt);
    svg("rect", { class: "pw-sheet", x: 34, y: 14, width: 132, height: 178, rx: 6 }, page);
    for (let y = 44; y <= 176; y += 18) svg("line", { class: "pw-rule", x1: 40, y1: y + 4, x2: 160, y2: y + 4 }, page);
    svg("line", { class: "pw-margin", x1: 52, y1: 18, x2: 52, y2: 188 }, page);
    const LINES = 7;
    const ink = [];
    for (let i = 0; i < LINES; i++) {
      const y = 48 + i * 18;
      const end = i === LINES - 1 ? 118 : 154;
      let d = `M56 ${y}`;
      for (let x = 56, k = 0; x < end; x += 8, k++) d += ` Q${x + 4} ${y + (k % 2 ? 3 : -3)} ${Math.min(end, x + 8)} ${y}`;
      ink.push({ y, end, el: svg("path", { class: "pw-ink", d, pathLength: 100 }, page) });
    }
    const pen = svg("g", { class: "pw-penpos" }, page);
    const nib = svg("g", { class: "pw-pen" }, pen);
    svg("path", { class: "pw-feather", d: "M2 -3 C10 -22 26 -40 44 -50 C38 -32 24 -14 7 -1 Z" }, nib);
    svg("path", { class: "pw-shaft", d: "M0 0 L40 -46" }, nib);
    return {
      text: { phase: 32, time: 104, dots: { x: 100, y: 182 } },
      move(st) {
        const v = (1 - st.frac) * LINES;
        ink.forEach((l, i) => l.el.setAttribute("stroke-dashoffset", fx(100 * (1 - clamp(v - i)))));
        const idx = Math.min(LINES - 1, Math.floor(v));
        const l = ink[idx];
        const x = 56 + (l.end - 56) * clamp(v - idx);
        pen.style.transform = `translate(${fx(x)}px, ${l.y}px)`;
      },
    };
  }

  function reading(s) {
    const book = "M14 54 C50 44 84 46 100 56 C116 46 150 44 186 54 V170 C150 160 116 162 100 172 C84 162 50 160 14 170 Z";
    svg("path", { class: "pr2-cover", d: book }, s);
    const left = "M100 60 C80 52 50 52 24 58 V160 C50 154 80 154 100 162 Z";
    const right = "M100 60 C120 52 150 52 176 58 V160 C150 154 120 154 100 162 Z";
    const stackL = svg("path", { class: "pr2-stack", d: left }, s);
    const stackR = svg("path", { class: "pr2-stack", d: right }, s);
    svg("path", { class: "pr2-page", d: left }, s);
    svg("path", { class: "pr2-page", d: right }, s);
    const lines = [];
    for (const [x1, x2] of [[32, 92], [108, 168]]) {
      for (let i = 0; i < 9; i++) lines.push(svg("line", { class: "pr2-line", x1, y1: 70 + i * 10, x2: i === 8 ? x1 + 34 : x2, y2: 70 + i * 10 }, s));
    }
    svg("path", { class: "pr2-spine", d: "M100 58 V162" }, s);
    svg("path", { class: "pr2-turn", d: right }, s);
    return {
      text: { phase: 34, time: 112, dots: { x: 100, y: 190 } },
      move(st) {
        const prog = 1 - st.frac;
        // Pages move from the right stack (to read) to the left one (read).
        stackL.setAttribute("transform", `translate(0 ${fx(1 + 7 * prog)})`);
        stackR.setAttribute("transform", `translate(0 ${fx(1 + 7 * st.frac)})`);
        const at = prog * lines.length;
        lines.forEach((ln, i) => {
          ln.classList.toggle("read", i < Math.floor(at));
          ln.classList.toggle("now", i === Math.floor(at) && (st.kind === "focus" || st.kind === "break"));
        });
      },
    };
  }

  const BUILD = { ring, tomato, hourglass, bar, astral, tech, nature, writing, reading };

  function render(root) {
    const style = STYLES.includes(api.style()) ? api.style() : "ring";
    const box = document.createElement("div");
    box.className = "pomoview";
    box.dataset.style = style;
    const s = svg("svg", { viewBox: style === "bar" ? "0 0 300 124" : "0 0 200 204", class: "pr" });
    const g = BUILD[style](s, ++uid);
    const cx = style === "bar" ? 150 : 100;
    const phase = svg("text", { class: "pr-phase", x: cx, y: g.text.phase }, s);
    const time = svg("text", { class: "pr-time", x: cx, y: g.text.time }, s);
    const dots = svg("g", { class: "pr-dots" }, s);
    box.append(s);
    root.append(box);
    nodes = { box, g, phase, time, dots, style };
    last = "";
    update();
    return 1;
  }

  // Fraction of the phase still to go (1 = just started), and what to write.
  function status(now) {
    const p = api.pomo();
    const left = api.remaining(now);
    const total = (p.phase === "break" ? p.brk : p.focus) * 60000;
    if (p.phase === "done") return { kind: "done", frac: 0, left: 0 };
    if (p.phase === "idle") return { kind: "idle", frac: 1, left };
    const paused = !!p.paused;
    return { kind: p.phase, frac: total > 0 ? Math.min(1, Math.max(0, left / total)) : 0, left, paused, running: !paused };
  }

  function update() {
    if (!nodes || !nodes.box.parentNode) return;
    const p = api.pomo();
    const st = status(Date.now());
    const n = nodes;
    // A new phase refills at once instead of sweeping back (and flips the hourglass).
    const key = `${p.phase}:${p.cycle}`;
    const jump = key !== last;
    if (jump && last && FLIP.has(n.style)) {
      n.box.classList.remove("flip");
      void n.box.offsetWidth;
      n.box.classList.add("flip");
    }
    last = key;
    n.box.classList.toggle("jump", jump);
    n.box.dataset.phase = st.kind;
    n.box.classList.toggle("paused", !!st.paused);
    n.box.classList.toggle("running", !!st.running);
    n.g.move(st.kind === "done" ? { ...st, frac: DONE_FULL.has(n.style) ? 1 : 0 } : st);

    // Paused mid-phase says so; a phase waiting to be started (auto off) keeps its name and blinks.
    const label = st.kind === "done" ? api.ui("pomoDone") : st.kind === "idle" ? api.ui("pomoReady")
      : st.paused && p.started ? api.ui("pomoPausedShort") : api.ui(st.kind === "break" ? "pomoBreak" : "pomoFocus");
    const mark = st.kind === "done" ? "✅" : st.kind === "break" ? "☕" : st.paused ? "⏸" : "🍅";
    const phaseText = `${mark} ${label}`;
    if (n.phase.textContent !== phaseText) n.phase.textContent = phaseText;
    const timeText = st.kind === "done" ? `${p.cycles}/${p.cycles}` : api.fmtTime(st.left);
    if (n.time.textContent !== timeText) n.time.textContent = timeText;

    // Cycle dots: done ones full, the current one half.
    const sig = `${p.cycles}:${p.cycle}:${p.phase}`;
    if (n.dots.dataset.sig !== sig) {
      n.dots.dataset.sig = sig;
      n.dots.replaceChildren();
      const count = Math.min(p.cycles, 12);
      const gap = Math.min(14, 110 / Math.max(1, count));
      const { x, y } = n.g.text.dots;
      const x0 = x - ((count - 1) * gap) / 2;
      const doneCount = p.phase === "done" ? count : p.phase === "idle" ? 0 : p.phase === "break" ? p.cycle : p.cycle - 1;
      for (let i = 0; i < count; i++) {
        const cls = i < doneCount ? "full" : i === doneCount && p.phase !== "idle" && p.phase !== "done" ? "now" : "";
        svg("circle", { cx: fx(x0 + i * gap), cy: y, r: 4, class: cls }, n.dots);
      }
    }
  }

  return { render, update, STYLES };
};
