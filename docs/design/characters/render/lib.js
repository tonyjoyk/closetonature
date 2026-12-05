// In-page helpers for render.mjs: measure, draw and export characters.
import { SPECIES, ALL, ROAMERS, GUIDES, makeState, LIGHTS, applyGrain, cycleLen } from '../engine/index.js';

const W = 1800, H = 1400, OX = 900, OY = 1100;
const scratch = document.createElement('canvas');
scratch.width = W; scratch.height = H;
const sctx = scratch.getContext('2d', { willReadFrequently: true });

// Bounding boxes of a drawn state in local units: solid (alpha > 0.5, the
// character itself) and full (everything, including the contact shadow).
export function measure(spec, s, light = 'day', S = 2.5) {
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.clearRect(0, 0, W, H);
  sctx.setTransform(S, 0, 0, S, OX, OY);
  spec.draw(sctx, s, light);
  const d = sctx.getImageData(0, 0, W, H).data;
  const box = (th) => {
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (d[(y * W + x) * 4 + 3] > th) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return { x0: (x0 - OX) / S, y0: (y0 - OY) / S, x1: (x1 + 1 - OX) / S, y1: (y1 + 1 - OY) / S };
  };
  return { solid: box(127), full: box(6) };
}

// Draw a state into a new canvas, scaled so the solid character is heightPx tall.
export function sprite(spec, s, heightPx, light = 'day', o = {}) {
  const m = o.measure || measure(spec, s, light);
  const sc = o.scale || heightPx / (m.solid.y1 - m.solid.y0);
  const pad = o.pad ?? Math.ceil(2 + heightPx * 0.02);
  const b = o.box || m.full;
  const w = Math.ceil((b.x1 - b.x0) * sc) + pad * 2, h = Math.ceil((b.y1 - b.y0) * sc) + pad * 2;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.setTransform(sc, 0, 0, sc, pad - b.x0 * sc, pad - b.y0 * sc);
  spec.draw(ctx, s, light);
  if (o.grain !== false) applyGrain(ctx, w, h, LIGHTS[light]?.grain ?? 0.07);
  c.originX = pad - b.x0 * sc; c.originY = pad - b.y0 * sc; c.sc = sc;
  return c;
}

export function poseState(id, pose, seed) {
  const spec = SPECIES[id];
  return makeState(spec, spec.poses[pose] || {}, seed);
}

export { SPECIES, ALL, ROAMERS, GUIDES, makeState, LIGHTS, cycleLen };
window.CH = { measure, sprite, poseState, SPECIES, ALL, ROAMERS, GUIDES, makeState, LIGHTS, cycleLen, applyGrain };
window.CH_READY = true;

// ---------------------------------------------------------------------------
// Builders for render.mjs. Each returns a canvas or fills the page.
const PAPER = '#F6F4EE', INK = '#1E2B2F', MUTED = '#5B6568', LINE = '#DCD7CB';
let mapImg = null;
export async function loadMap() {
  if (mapImg) return mapImg;
  mapImg = new Image();
  mapImg.src = '/branding/basemaps/kerala-relief-natural-640x668.webp';
  await mapImg.decode();
  return mapImg;
}
// A calm forest patch of the V1 map for backgrounds (Western Ghats, central Kerala).
const PATCH = { x: 372, y: 330, w: 96, h: 56 };
export function mapSwatch(g, x, y, w, h, light = 'day', fade = 0) {
  const sw = Math.min(PATCH.w, (PATCH.h * w) / h);
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 6); g.clip();
  g.drawImage(mapImg, PATCH.x, PATCH.y, sw, (sw * h) / w, x, y, w, h);
  if (fade > 0) { g.fillStyle = `rgba(246,244,238,${fade})`; g.fillRect(x, y, w, h); }
  if (light === 'dusk') {
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#e0a8a0'; g.fillRect(x, y, w, h);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(70,40,90,0.18)'; g.fillRect(x, y, w, h);
  }
  g.restore();
}

// Fit a state into a box: height `size`, but never wider than size * maxAspect.
export function fitSprite(spec, s, size, light, maxAspect = 1.7) {
  const m = measure(spec, s, light);
  const h = m.solid.y1 - m.solid.y0, w = m.solid.x1 - m.solid.x0;
  const sc = Math.min(size / h, (size * maxAspect) / w);
  return sprite(spec, s, size, light, { measure: m, scale: sc });
}

// Paste a sprite so its ground origin sits at (cx, groundY).
export function place(g, c, cx, groundY) { g.drawImage(c, Math.round(cx - c.originX), Math.round(groundY - c.originY)); }

// Filmstrip: 8 frames across one gait cycle, with ground ticks that move with
// the world, so a planted foot stays on its tick from frame to frame.
export function filmstrip(id, frames = 8, H = 220, light = 'day', opts = {}) {
  const spec = SPECIES[id];
  const pose = opts.pose || spec.walkPoses?.[0] || 'walk';
  const def = spec.poses[pose];
  const speed = def.speed || spec.gait.speed.walk;
  const cyc = cycleLen(spec, def.gait || 0);
  const ref = makeState(spec, { ...def, psi: 0 });
  const m = measure(spec, ref, light);
  const sc = H * 0.62 / (m.solid.y1 - m.solid.y0);
  // widest extent over the cycle
  const states = [];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity;
  for (let k = 0; k < frames; k++) {
    const s = opts.stateAt ? opts.stateAt(k / frames) : makeState(spec, { ...def, psi: k / frames });
    const mm = measure(spec, s, light);
    x0 = Math.min(x0, mm.full.x0); x1 = Math.max(x1, mm.full.x1); y0 = Math.min(y0, mm.full.y0);
    states.push(s);
  }
  // the whole cycle must fit (a flapping bird rises above its first frame)
  let yTop = Infinity, yBot = -Infinity;
  for (const s of states) { const mm = measure(spec, s, light); yTop = Math.min(yTop, mm.full.y0); yBot = Math.max(yBot, mm.full.y1); }
  const sc2 = Math.min(sc, (H - 30) / (Math.max(yBot, 4) - yTop));
  const kfit = sc2 / sc;
  const cw = Math.ceil((x1 - x0) * sc2) + 36, ch = H + 40;
  const c = document.createElement('canvas');
  c.width = cw * frames + 2 * 24; c.height = ch + 24;
  const g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  states.forEach((s, k) => {
    const ox = 24 + k * cw;
    const gy = kfit < 1 ? 12 + 10 - yTop * sc2 : 12 + H - 18;
    const cx = ox + 18 - x0 * sc2;
    if (k) { g.fillStyle = LINE; g.fillRect(ox, 12, 1, H + 10); }
    // ground and world ticks
    g.fillStyle = '#C9C3B4'; g.fillRect(ox + 6, gy, cw - 12, 1.5);
    const dist = (k / frames) * cyc;
    for (let t = -400; t < 400; t += 16) {
      const tx = cx + (t - (dist % 16)) * sc2;
      if (tx > ox + 8 && tx < ox + cw - 8) g.fillRect(tx, gy + 1.5, 1.5, 6);
    }
    g.save();
    g.beginPath(); g.rect(ox + 1, 0, cw - 1, c.height); g.clip();
    g.translate(cx, gy); g.scale(sc2, sc2);
    spec.draw(g, s, light);
    g.restore();
    g.fillStyle = MUTED; g.font = '500 13px "Instrument Sans"';
    g.fillText(`${k + 1}/${frames}`, ox + 10, c.height - 14);
  });
  applyGrainRegion(g, c.width, c.height);
  return c;
}
function applyGrainRegion(g, w, h) { applyGrain(g, w, h, 0.03); }

export { PAPER, INK, MUTED, LINE };
Object.assign(window.CH, { loadMap, mapSwatch, fitSprite, place, filmstrip });

// ---- GIF frames -------------------------------------------------------------
// A mirrored map strip tiles seamlessly; its period is a whole number of
// gait cycles, so the walk loop (camera following the animal) is seamless.
function tileStrip(period, h, light) {
  // a forest crop, a little longer than the period; its overhang is faded in
  // over the start, so the strip wraps with no seam
  const P = Math.round(period), F = Math.min(60, Math.round(P * 0.3));
  const src = { x: 392, y: 352, w: 64, h: (64 * h) / (P + F) };
  const raw = document.createElement('canvas'); raw.width = P + F; raw.height = h;
  raw.getContext('2d').drawImage(mapImg, src.x, src.y, src.w, src.h, 0, 0, P + F, h);
  const c = document.createElement('canvas'); c.width = P; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(raw, 0, 0);
  const fade = document.createElement('canvas'); fade.width = F; fade.height = h;
  const fg = fade.getContext('2d');
  fg.drawImage(raw, P, 0, F, h, 0, 0, F, h);
  fg.globalCompositeOperation = 'destination-in';
  const gr = fg.createLinearGradient(0, 0, F, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  fg.fillStyle = gr; fg.fillRect(0, 0, F, h);
  g.drawImage(fade, 0, 0);
  g.fillStyle = 'rgba(246,244,238,0.5)'; g.fillRect(0, 0, P, h); // light, so the character reads
  void light;
  return c;
}

export function gifFrames(id, kind, light = 'day', size = 96) {
  const spec = SPECIES[id];
  const pose = kind === 'walk' ? (spec.walkPoses?.[0] || 'walk') : null;
  const def = pose ? spec.poses[pose] : { speed: 0 };
  const ref = makeState(spec, kind === 'walk' ? { ...def, psi: 0 } : { speed: 0 });
  const m = measure(spec, ref, light);
  if (kind === 'idle') {
    // make room for the idle's widest moment (the peacock's fan, the squirrel's flick)
    const iname0 = id === 'peafowl' ? 'fan' : null;
    if (iname0) { const mi = measure(spec, makeState(spec, { speed: 0, idle: iname0, idleP: 0.5 }), light); m.full.x0 = Math.min(m.full.x0, mi.full.x0); m.full.x1 = Math.max(m.full.x1, mi.full.x1); }
  }
  const sc = size / (m.solid.y1 - m.solid.y0);
  const W = Math.ceil((m.full.x1 - m.full.x0) * sc * (kind === 'walk' ? 1.45 : 1.15) + 40);
  const H = Math.ceil(size * (id === 'peafowl' && kind === 'idle' ? 1.75 : 1.32) + 26);
  const gy = H - 14;
  const cx = W / 2 - ((m.full.x0 + m.full.x1) / 2) * sc;
  const frames = [];
  let delay;
  if (kind === 'walk') {
    const speed = def.speed;
    const cyc = cycleLen(spec, def.gait || 0);
    const cycPx = cyc * sc;
    const fpc = Math.max(8, Math.min(16, Math.round((cyc / speed) * 16))); // ~16 fps
    const n = Math.max(2, Math.min(Math.round(200 / cycPx), Math.floor(96 / fpc)));
    const strip = tileStrip(n * cycPx, H, light);
    const s = makeState(spec, { ...def, psi: 0 });
    const dt = cyc / speed / fpc;
    delay = Math.round(dt * 1000);
    for (let i = 0; i < n * fpc; i++) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      const off = (i / fpc) * cycPx % strip.width;
      g.drawImage(strip, -off, 0); g.drawImage(strip, strip.width - off, 0);
      const sp = document.createElement('canvas'); sp.width = W; sp.height = H;
      const sg = sp.getContext('2d');
      sg.setTransform(sc, 0, 0, sc, cx, gy);
      spec.draw(sg, s, light);
      applyGrain(sg, W, H, LIGHTS[light].grain);
      g.drawImage(sp, 0, 0);
      frames.push(c.toDataURL('image/png'));
      spec.update(s, dt, { speed, gait: def.gait || 0, noBlink: true });
    }
  } else {
    const name = Object.keys(spec.idles || {}).sort((a, b) => (spec.idles[b].weight ?? 1) - (spec.idles[a].weight ?? 1))[0];
    const iname = id === 'peafowl' ? 'fan' : id === 'purplefrog' || id === 'thavala' ? 'hop' : name;
    const dur = spec.idles?.[iname]?.dur ?? 3;
    const s = makeState(spec, { speed: 0 });
    const fps = 16, dt = 1 / fps;
    const total = Math.round((dur + 1.4) * fps);
    const bg = tileStrip(W * 2, H, light);
    delay = Math.round(1000 / fps);
    s.blinkT = -1; s.nextBlink = s.t + 0.5;
    for (let i = 0; i < total; i++) {
      if (i === Math.round(0.3 * fps)) s.idle = { name: iname, t: 0, dur };
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.drawImage(bg, 0, 0);
      const sp = document.createElement('canvas'); sp.width = W; sp.height = H;
      const sg = sp.getContext('2d');
      sg.setTransform(sc, 0, 0, sc, cx, gy);
      spec.draw(sg, s, light);
      applyGrain(sg, W, H, LIGHTS[light].grain);
      g.drawImage(sp, 0, 0);
      frames.push(c.toDataURL('image/png'));
      spec.update(s, dt, { speed: 0, noBlink: i > total * 0.5 });
    }
  }
  return { frames, delay };
}

export function posesSheet(id, light = 'day') {
  const spec = SPECIES[id];
  const names = Object.keys(spec.poses);
  const H = 300;
  const cells = names.map((p) => {
    const s = poseState(id, p);
    const peek = s.pose === 'peek';
    const c = fitSprite(spec, s, peek ? 120 : 230, light, peek ? 2.4 : 1.6);
    return { p, c, peek };
  });
  const cw = cells.map((x) => Math.max(x.c.width + 60, 320));
  const c = document.createElement('canvas');
  c.width = cw.reduce((a, b) => a + b, 0) + 40; c.height = H + 120;
  const g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  let x = 20;
  const LABEL = { sit: 'Sitting', hop: 'Hopping', sleep: 'Sleeping', peek: 'Peeking over an edge', stand: 'Standing', walk: 'Walking', binoculars: 'Binoculars up (the logo)', note: 'Carrying a note', tilt: 'Head tilt', sign: 'Holding a sign (blank for text)' };
  cells.forEach((cell, i) => {
    const gy = 40 + H;
    if (cell.peek) {
      // a white card whose top edge it peeks over
      g.fillStyle = '#FFFFFF'; g.strokeStyle = '#CFC9BB'; g.lineWidth = 1.5;
      g.beginPath(); g.roundRect(x + 14, gy - 2, cw[i] - 28, 70, 10); g.fill(); g.stroke();
      place(g, cell.c, x + cw[i] / 2 - (cell.c.width / 2 - cell.c.originX), gy);
    } else {
      place(g, cell.c, x + cw[i] / 2 - (cell.c.width / 2 - cell.c.originX), gy);
    }
    g.fillStyle = INK; g.font = '500 20px Fraunces';
    g.fillText(LABEL[cell.p] || cell.p, x + 16, 32);
    x += cw[i];
  });
  return c;
}

export function dayDusk(id) {
  const spec = SPECIES[id];
  const pose = spec.role === 'guide' ? Object.keys(spec.poses)[0] : 'walk';
  const W = 560, H = 360;
  const c = document.createElement('canvas'); c.width = W * 2 + 60; c.height = H + 70;
  const g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  ['day', 'dusk'].forEach((light, i) => {
    const x = 20 + i * (W + 20);
    mapSwatch(g, x, 50, W, H, light, 0.2);
    const s = poseState(id, pose);
    const sp = fitSprite(spec, s, 220, light, 2.2);
    place(g, sp, x + W / 2 - (sp.width / 2 - sp.originX), 50 + H - 40);
    g.fillStyle = INK; g.font = '500 22px Fraunces';
    g.fillText(`${spec.name} · ${light}`, x + 4, 34);
  });
  return c;
}
Object.assign(window.CH, { gifFrames, posesSheet, dayDusk });
