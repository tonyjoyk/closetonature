// In-page helpers for the render and test scripts (window.V2).
import * as E from '../engine/index.js';

const cache = {};
export async function load(id) {
  cache[id] ||= await (await fetch(`../data/${id}.json`)).json();
  return cache[id];
}

// A character advanced through a list of steps, each
// { t: seconds, speed: local units per second, state, play, heading }.
export function run(char, steps, dt = 1 / 60) {
  for (const s of steps) {
    if (s.play) char.play(s.play);
    const n = Math.round(s.t / dt);
    for (let i = 0; i < n; i++) char.update(dt, { speed: (s.speed || 0) * char.scale, state: s.state, heading: s.heading });
  }
  return char;
}

// Walk until the springs have settled, ending exactly at phase psi.
export function walkTo(char, psi, cycles = 5) {
  const g = char.rig.data.gait;
  const T = g.stride / g.speed, n = 132, dt = T / n;
  char.psi = psi; char.feet = char.rig.legs.map((L) => char.initFoot(L));
  for (let i = 0; i < n * cycles; i++) char.update(dt, { speed: g.speed * char.scale });
  return char;
}

// Any body plan at a share `phase` (0..1) of its cycle of moving, settled.
// Walkers: the gait phase. Hoppers: 0 is the moment a hop starts; the cycle
// is one hop and the rest before the next.
export function moveTo(char, phase, cycles = 5) {
  if (!char.hop) return walkTo(char, phase, cycles);
  const g = char.rig.data.gait, T = g.stride / g.speed, n = 120, dt = T / n;
  const step = () => char.update(dt, { speed: g.speed * char.scale });
  for (let i = 0; i < n * cycles; i++) step();
  for (let i = 0, was = char.hop.t; i < n * 3; i++) { step(); if (was < 0 && char.hop.t >= 0) break; was = char.hop.t; } // to the start of a hop
  for (let i = 0; i < Math.round(((phase % 1) + 1) % 1 * n); i++) step();
  return char;
}

// Draw one character on a new canvas. o: { w, h, x, y, size, light, bg, grain }
export function still(char, o) {
  const c = document.createElement('canvas');
  c.width = o.w; c.height = o.h;
  const ctx = c.getContext('2d');
  if (o.bg) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, o.w, o.h); }
  paint(ctx, char, o);
  return c;
}
export function paint(ctx, char, o) {
  // characters are drawn on their own layer so the grain touches only them
  const layer = document.createElement('canvas');
  layer.width = ctx.canvas.width; layer.height = ctx.canvas.height;
  const l = layer.getContext('2d');
  char.draw(l, o.x, o.y, char.scaleFor(o.size), o.light || 'day');
  if (o.grain !== false) E.applyGrain(l, layer.width, layer.height, E.getLight(o.light || 'day').grain);
  ctx.drawImage(layer, 0, 0);
}

window.V2 = { E, load, run, walkTo, moveTo, still, paint };
window.V2_READY = true;
