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
