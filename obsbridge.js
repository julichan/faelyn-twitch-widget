window.FaelynObsBridge = (opts) => {
  "use strict";

  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  function sha256(bytes) {
    const len = bytes.length;
    const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
    padded.set(bytes);
    padded[len] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 4, len * 8);
    view.setUint32(padded.length - 8, Math.floor(len / 0x20000000));
    const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
    }
    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, h[i]);
    return out;
  }

  const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
  const utf8 = (s) => new TextEncoder().encode(s);

  async function sha256b64(text) {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      try { return b64(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(text)))); } catch (e) { /* fall through */ }
    }
    return b64(sha256(utf8(text)));
  }

  async function authString(password, salt, challenge) {
    return sha256b64((await sha256b64(password + salt)) + challenge);
  }

  const self = Math.random().toString(36).slice(2);
  let ws = null;
  let ready = false;
  let retry = 1000;
  let reqId = 0;
  const waiting = new Map();
  const status = (s) => opts.onStatus && opts.onStatus(s);
  // Event groups registered with OBS: General (1, custom events between the overlay and the panel) always,
  // plus what opts.events() asks for (e.g. Scenes, 4, only while a preset is tied to a scene).
  const wantedEvents = () => 1 | (opts.events ? opts.events() : 0);
  let events = 0;

  function connect() {
    status("connecting");
    try { ws = new WebSocket(opts.url || "ws://127.0.0.1:4455"); } catch (e) { status("error"); return; }
    ws.onmessage = async (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.op === 0) {
        events = wantedEvents();
        const d = { rpcVersion: 1, eventSubscriptions: events };
        if (m.d.authentication) d.authentication = await authString(opts.password || "", m.d.authentication.salt, m.d.authentication.challenge);
        ws.send(JSON.stringify({ op: 1, d }));
      } else if (m.op === 2) {
        ready = true;
        retry = 1000;
        status("connected");
        if (opts.onReady) opts.onReady();
      } else if (m.op === 7 && waiting.has(m.d.requestId)) {
        const w = waiting.get(m.d.requestId);
        waiting.delete(m.d.requestId);
        const st = m.d.requestStatus || {};
        if (st.result) w.resolve(m.d.responseData || {});
        else w.reject(new Error(st.comment || "OBS request failed (" + st.code + ")"));
      } else if (m.op === 5 && m.d.eventType === "CustomEvent") {
        const data = m.d.eventData || {};
        if (data.app === "faelyn-widget" && data.from !== self) opts.onMessage(data);
      } else if (m.op === 5 && opts.onEvent) {
        opts.onEvent(m.d.eventType, m.d.eventData || {});
      }
    };
    ws.onclose = (ev) => {
      ready = false;
      status(ev.code === 4009 ? "badPassword" : "disconnected");
      setTimeout(connect, retry);
      retry = Math.min(retry * 2, 30000);
    };
    ws.onerror = () => {};
  }

  function send(data) {
    if (!ready) return false;
    ws.send(JSON.stringify({
      op: 6,
      d: { requestType: "BroadcastCustomEvent", requestId: "fw" + ++reqId, requestData: { eventData: { ...data, app: "faelyn-widget", from: self } } },
    }));
    return true;
  }

  function request(requestType, requestData) {
    if (!ready) return Promise.reject(new Error("not connected"));
    const id = "fr" + ++reqId;
    return new Promise((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      ws.send(JSON.stringify({ op: 6, d: { requestType, requestId: id, requestData: requestData || {} } }));
      setTimeout(() => { if (waiting.delete(id)) reject(new Error("OBS did not answer")); }, 5000);
    });
  }

  async function sourceSize(name, kind, settings) {
    let w = Number(settings.width);
    let h = Number(settings.height);
    if ((!w || !h) && kind) {
      try {
        const d = (await request("GetInputDefaultSettings", { inputKind: kind })).defaultInputSettings || {};
        w = w || Number(d.width);
        h = h || Number(d.height);
      } catch (e) { /* keep what we have */ }
    }
    return { name, width: w || 0, height: h || 0 };
  }

  async function findOverlaySource(preferred) {
    if (preferred) {
      const r = await request("GetInputSettings", { inputName: preferred });
      return sourceSize(preferred, r.inputKind, r.inputSettings || {});
    }
    const list = (await request("GetInputList", {})).inputs || [];
    for (const inp of list) {
      if (!inp || !inp.inputName) continue;
      if (inp.inputKind && !/browser/i.test(inp.inputKind)) continue;
      try {
        const r = await request("GetInputSettings", { inputName: inp.inputName });
        const st = r.inputSettings || {};
        const where = String(st.local_file || "") + " " + String(st.url || "");
        // The main overlay, not an extra window (overlay.html?window=<name>).
        if (/overlay\.html/i.test(where) && !/[?&]window=(?!main\b)/i.test(where)) {
          return sourceSize(inp.inputName, r.inputKind || inp.inputKind, st);
        }
      } catch (e) { /* not readable, skip */ }
    }
    return null;
  }

  // Every browser source showing overlay.html: { name, win ("" = the main overlay, else the window's name),
  // settings, width, height }.
  async function overlaySources() {
    const list = (await request("GetInputList", { inputKind: "browser_source" })).inputs || [];
    const out = [];
    for (const inp of list) {
      try {
        const r = await request("GetInputSettings", { inputName: inp.inputName });
        const st = r.inputSettings || {};
        const where = String(st.local_file || "") + " " + String(st.url || "");
        if (!/overlay\.html/i.test(where)) continue;
        const m = /overlay\.html\S*[?&]window=([a-z0-9_-]+)/i.exec(where);
        const win = m && m[1].toLowerCase() !== "main" ? m[1].toLowerCase() : "";
        const size = await sourceSize(inp.inputName, r.inputKind || "browser_source", st);
        out.push({ name: inp.inputName, win, settings: st, width: size.width, height: size.height });
      } catch (e) { /* not readable, skip */ }
    }
    return out;
  }

  // Registers again with OBS (Reidentify) when the wanted event groups changed; nothing to do otherwise.
  function syncEvents() {
    const want = wantedEvents();
    if (!ready || want === events) return;
    events = want;
    ws.send(JSON.stringify({ op: 3, d: { eventSubscriptions: want } }));
  }

  function setSourceSize(name, width, height) {
    return request("SetInputSettings", { inputName: name, inputSettings: { width, height }, overlay: true });
  }

  connect();
  return { send, request, findOverlaySource, overlaySources, setSourceSize, syncEvents, isReady: () => ready, _sha256: sha256, _authString: authString };
};
