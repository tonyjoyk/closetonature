// Two-bone IK by the law of cosines.
// Source: Walking for Nothing, src/scene/character.js:71-80 and
// src/scene/dog.js:161-171 (same owner), rewritten for plain x/y angles.
// bend +1 puts the middle joint in front of the hip-to-ankle line (towards
// +x when the leg hangs down), -1 behind it. If the target is out of reach
// the leg straightens towards it and `reached` is false.
import { clamp } from './util.js';

export function solveTwoBone(hx, hy, tx, ty, l1, l2, bend = 1) {
  const dx = tx - hx, dy = ty - hy;
  const raw = Math.hypot(dx, dy);
  const d = clamp(raw, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const ang = base - bend * a;
  const kx = hx + Math.cos(ang) * l1, ky = hy + Math.sin(ang) * l1;
  const ax = hx + Math.cos(base) * d, ay = hy + Math.sin(base) * d;
  // interior bend at the middle joint: 0 = straight
  const flex = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return { kx, ky, ax, ay, flex, reached: Math.abs(raw - d) < 0.02 };
}
