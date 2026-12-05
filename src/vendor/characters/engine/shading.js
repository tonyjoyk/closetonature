// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/shading.js (commit 6408bfe).
// Light and shading for filled, outline-free characters.
// Ideas from Walking for Nothing (same owner):
//   rim light as "shape minus the shape shifted away from the sun",
//     src/scene/character.js:345-360 (rimLight)
//   colours tinted by the scene light, src/scene/character.js:184-200
//   radial contact shadow, src/scene/Scene.js:398-412
// New here: one silhouette per surface (several parts filled together), a
// shade band on the side away from the light made the same way as the rim,
// and baking of rigid surfaces to bitmaps per light (ADR: character engine).
import { trace } from './path.js';
import { hexToRgb, rgbToHex, tint, css } from './util.js';

// dir points from the character towards the light, in screen space (y down).
// rim and shade are widths in local units; rimMinPx keeps the rim visible at map size.
export const LIGHTS = {
  day: {
    name: 'day', dir: [-0.3, -0.954], rimDir: [0, -1], rim: 2.6, hi: 21, shade: 6.5, rimMinPx: 1.2,
    shadow: { color: '#1f2e22', alpha: 0.34, foot: 0.26 },
    grain: 0.035,
  },
  dusk: {
    name: 'dusk', dir: [-0.34, -0.94], rimDir: [0, -1], rim: 2.8, hi: 17, shade: 7.5, rimMinPx: 1.2,
    shadow: { color: '#2a1b33', alpha: 0.3, foot: 0.22 },
    grain: 0.04,
  },
};
export function getLight(l) { return typeof l === 'string' ? (LIGHTS[l] || LIGHTS.day) : (l || LIGHTS.day); }

// Make a dusk palette from a day palette (used by the authoring tool; the
// result is stored in the species file so a designer can still edit it).
export function tintPalette(pal, tintHex, k) {
  const t = hexToRgb(tintHex);
  return Object.fromEntries(Object.entries(pal).map(([name, hex]) => [name, rgbToHex(tint(hexToRgb(hex), t, k))]));
}

const HAS_PATH2D = typeof Path2D !== 'undefined';

// Fill one surface. build(target) traces every outline of the surface onto a
// context or Path2D. tones: { base, shade, rim } as CSS colours; shade and
// rim are optional. lx, ly: unit vector towards the light in local space.
// rx, ry: direction for the rim alone (kept near vertical so only top edges catch it).
export function fillSurface(ctx, build, tones, lx, ly, rimW, shadeW, hiW = 0, overlays = null, rx = lx, ry = ly) {
  let P = null;
  if (HAS_PATH2D) { P = new Path2D(); build(P); }
  const fill = () => { if (P) ctx.fill(P); else { ctx.beginPath(); build(ctx); ctx.fill(); } };
  const clip = () => { if (P) ctx.clip(P); else { ctx.beginPath(); build(ctx); ctx.clip(); } };
  ctx.fillStyle = tones.base;
  fill();
  if (!tones.shade && !tones.rim && !tones.hi && !overlays) return;
  ctx.save();
  clip();
  // Markings (overlay.mark): part of the coat, not a shadow on it. They reach
  // up to the rim and take their own lit top and shade band, made the same way
  // as the surface's. Cast and form shades (plain overlays) go on top of them.
  const marks = overlays && overlays.some((o) => o.mark) ? overlays.filter((o) => o.mark) : null;
  if (marks) { overlays = overlays.filter((o) => !o.mark); ctx.save(); }
  // bands facing the light, widest last: each is "everything in this tone,
  // then keep painting only where the shape shifted away from the light covers"
  // The first fill of a band is pulled a little towards the light so it never
  // touches the far edges (no light fringe there).
  const band = (tone, w, dx, dy, above) => {
    ctx.save();
    if (above != null) { ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, 1e4 + above); ctx.clip(); } // tones.rimAbove: rim only above this height
    ctx.translate(dx * 3, dy * 3); ctx.fillStyle = tone; fill(); ctx.restore();
    ctx.translate(-dx * w, -dy * w);
    clip();
    ctx.translate(dx * w, dy * w);
  };
  if (tones.rim) band(tones.rim, rimW, rx, ry, tones.rimAbove);
  if (tones.hi && hiW) band(tones.hi, hiW, 0, -1); // the lit top: straight down, so legs get no side stripe
  if (tones.shade) {
    ctx.fillStyle = tones.shade; fill();
    ctx.save();
    ctx.translate(lx * shadeW, ly * shadeW);
    ctx.fillStyle = tones.base;
    fill();
    ctx.restore();
  } else { ctx.fillStyle = tones.base; fill(); }
  if (marks) {
    ctx.restore(); // back to the whole surface
    const below = (dx, dy, w) => { ctx.translate(-dx * w, -dy * w); clip(); ctx.translate(dx * w, dy * w); };
    for (const o of marks) {
      ctx.save();
      if (tones.rim) below(rx, ry, rimW);
      ctx.beginPath(); o.build(ctx); ctx.clip();
      if (o.hi && tones.hi && hiW) { ctx.fillStyle = o.hi; fill(); below(0, -1, hiW); }
      if (o.shade && tones.shade) {
        ctx.fillStyle = o.shade; fill();
        ctx.translate(lx * shadeW, ly * shadeW); ctx.fillStyle = o.color; fill();
      } else { ctx.fillStyle = o.color; fill(); }
      ctx.restore();
    }
    if (overlays.length) { if (tones.rim) below(rx, ry, rimW); if (tones.hi && hiW) below(0, -1, hiW); }
  }
  // authored shade shapes (cast shadows, form shadows), kept inside the surface
  if (overlays) for (const o of overlays) { ctx.fillStyle = o.color; ctx.beginPath(); o.build(ctx); ctx.fill(); }
  ctx.restore();
}

// ---- baking ---------------------------------------------------------------
let makeCanvas = (w, h) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  return null;
};
export function setCanvasFactory(fn) { makeCanvas = fn; }

const MAX_BAKES = 96;

// A rigid surface (all its parts follow one bone, no morphs) drawn once in
// its rest pose. Returns { canvas, x, y, w, h } in local units, or null when
// no canvas can be made (Node), in which case the caller draws it live.
export function bakeRun(rig, run, pal, light, ppu, flip) {
  rig.bakes ||= new Map();
  const key = `${run.key}|${light.name}|${ppu.toFixed(3)}|${flip}`;
  let b = rig.bakes.get(key);
  if (b !== undefined) return b;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const i of run.parts) {
    const r = rig.parts[i].rest;
    for (let k = 0; k < r.length; k += 2) {
      if (r[k] < x0) x0 = r[k]; if (r[k] > x1) x1 = r[k];
      if (r[k + 1] < y0) y0 = r[k + 1]; if (r[k + 1] > y1) y1 = r[k + 1];
    }
  }
  const pad = 1.5 / ppu;
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const W = Math.ceil((x1 - x0) * ppu), H = Math.ceil((y1 - y0) * ppu);
  const canvas = makeCanvas(W, H);
  b = null;
  if (canvas) {
    const c = canvas.getContext('2d');
    c.setTransform(ppu, 0, 0, ppu, -x0 * ppu, -y0 * ppu);
    const t = run.tones;
    fillSurface(c, (target) => { for (const i of run.parts) trace(target, rig.parts[i].ops, rig.parts[i].rest); },
      { base: pal[t.base], hi: pal[t.hi], shade: pal[t.shade], rim: pal[t.rim], rimAbove: t.rimAbove }, light.dir[0] * flip, light.dir[1],
      Math.max(light.rim, light.rimMinPx / ppu), light.shade * (t.shadeScale ?? 1), light.hi * (t.hiScale ?? 1), null, light.rimDir[0] * flip, light.rimDir[1]);
    b = { canvas, x: x0, y: y0, w: W / ppu, h: H / ppu };
  }
  if (rig.bakes.size >= MAX_BAKES) rig.bakes.clear();
  rig.bakes.set(key, b);
  return b;
}

// Soft round shadow, baked once per light: white-to-clear alpha in the shadow colour.
const shadowCache = new Map();
export function shadowSprite(light) {
  let s = shadowCache.get(light.name);
  if (s !== undefined) return s;
  const N = 64;
  const canvas = makeCanvas(N, N);
  s = null;
  if (canvas) {
    const c = canvas.getContext('2d');
    const col = hexToRgb(light.shadow.color);
    const g = c.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    g.addColorStop(0, css(col, 1)); g.addColorStop(0.45, css(col, 0.72)); g.addColorStop(1, css(col, 0));
    c.fillStyle = g; c.fillRect(0, 0, N, N);
    s = canvas;
  }
  shadowCache.set(light.name, s);
  return s;
}

// ---- grain ------------------------------------------------------------------
// A subtle paper grain over whatever is already drawn (source-atop, so it
// only touches painted pixels). Meant to run once per frame over the whole
// overlay, or once over a finished sprite. Does nothing without a canvas.
let grainTile = null;
export function applyGrain(ctx, w, h, amount = 0.06, seed = 1) {
  if (!grainTile) {
    const N = 96;
    const c = makeCanvas(N, N);
    if (!c) return;
    const g = c.getContext('2d');
    const img = g.createImageData(N, N);
    let a = seed * 2654435761 >>> 0;
    for (let i = 0; i < N * N; i++) {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      const v = r < 0.5 ? 0 : 255;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = Math.abs(r - 0.5) * 2 * 255;
    }
    g.putImageData(img, 0, 0);
    grainTile = c;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = amount;
  ctx.fillStyle = ctx.createPattern(grainTile, 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
