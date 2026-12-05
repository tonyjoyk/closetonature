// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/ik.js (commit 6408bfe).
// Two-bone IK by the law of cosines.
// Source: Walking for Nothing, src/scene/character.js:71-80 and
// src/scene/dog.js:161-171 (same owner), rewritten for plain x/y angles.
// bend +1 puts the middle joint in front of the hip-to-ankle line (towards
// +x when the leg hangs down), -1 behind it. If the target is out of reach
// the hip gives (see SOFT); `reached` is false only when the target is too close.
import { clamp } from './util.js';

// soft: near full reach the leg stops straightening abruptly; the distance
// is eased towards the limit and the hip gives the rest (returned as hx, hy),
// so the paw still lands exactly on its target and the knee never snaps.
const SOFT = 0.95;

export function solveTwoBone(hx, hy, tx, ty, l1, l2, bend = 1) {
  let dx = tx - hx, dy = ty - hy;
  const raw = Math.hypot(dx, dy) || 1e-6;
  const L = l1 + l2, da = L * SOFT;
  let d = raw;
  if (raw > da) {
    d = da + (L - da) * (1 - Math.exp(-(raw - da) / (L - da)));
    const give = raw - d;
    hx += (dx / raw) * give; hy += (dy / raw) * give;
  }
  const lo = Math.abs(l1 - l2) + 0.5;
  const reached = d >= lo;
  d = Math.max(d, lo);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const ang = base - bend * a;
  const kx = hx + Math.cos(ang) * l1, ky = hy + Math.sin(ang) * l1;
  const ax = hx + Math.cos(base) * d, ay = hy + Math.sin(base) * d;
  // bend at the middle joint: 0 = straight
  const flex = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return { hx, hy, kx, ky, ax, ay, flex, reached };
}
