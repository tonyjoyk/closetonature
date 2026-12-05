// Scripted quality gates for one species (fable-plan.md, section 5).
// Pure maths: runs in Node without a canvas.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCharacter, easeSpeed, polylines, selfIntersects } from '../engine/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const speciesIds = () => fs.readdirSync(path.resolve(here, '../data')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
export const loadData = (id) => JSON.parse(fs.readFileSync(path.resolve(here, `../data/${id}.json`), 'utf8'));
const make = (data, o = {}) => createCharacter(data, { size: data.sizes.ui, blink: false, seed: 5, ...o });

// A walk with starts, stops and speed changes. Calls each(char, worldX, dt) after every frame.
function journey(data, fps, each, o = {}) {
  const c = make(data, o);
  const v = data.gait.speed * c.scale; // px per second
  const plan = [[1, 0], [6, v], [2.5, 0], [3, v * 0.5], [3, v * 1.3], [0.4, 0], [2, v], [3, 0]];
  const dt = 1 / fps;
  let X = 0, speed = 0;
  for (const [secs, target] of plan) {
    for (let t = 0; t < secs; t += dt) {
      speed = easeSpeed(speed, target, dt);
      if (target === 0 && speed < 0.4) speed = 0;
      c.update(dt, { speed });
      X += speed * dt;
      each(c, X, dt);
    }
  }
  return c;
}

// Gate 1: a planted paw moves less than 1 px per frame (at the 160 px UI size).
// Walkers (elephant, peafowl): every paw in stance. Hoppers (gait.hop): see hopLanding.
export function pawSlide(data) {
  if (data.gait.hop) return hopLanding(data);
  let worst = 0, unreached = 0, frames = 0;
  for (const fps of [30, 60]) {
    let prev = null;
    journey(data, fps, (c, X) => {
      const now = c.contacts().map((k) => ({ ...k, wx: X + k.x * c.scale, wy: k.y * c.scale }));
      if (prev) now.forEach((k, i) => {
        if (k.planted && prev[i].planted) worst = Math.max(worst, Math.hypot(k.wx - prev[i].wx, k.wy - prev[i].wy));
        if (!k.reached) unreached++;
      });
      prev = now; frames++;
    });
  }
  return { name: 'paw slide in stance', value: worst, unit: 'px/frame', limit: 1, pass: worst < 1 && unreached === 0, note: `${frames} frames at 30 and 60 fps, 160 px; legs out of reach on ${unreached} frames` };
}

// Gate 1 for hoppers (hornbill, purple frog): at takeoff the engine says where
// the hop will land (character.hop.target); the body must come down there, and
// every foot that is on the ground must stay where it is, also after landing.
export function hopLanding(data) {
  let slide = 0, miss = 0, hops = 0, frames = 0, unreached = 0;
  for (const fps of [30, 60]) {
    let prev = null, aim = null, was = -1, Xprev = 0;
    journey(data, fps, (c, X) => {
      const h = c.hop;
      // the landing spot in world px: named when the hop starts, then fixed to the ground
      if (was < 0 && h.t >= 0) { aim = X + h.target.x * c.scale; hops++; }
      if (was >= 0 && h.t < 0 && aim != null) { miss = Math.max(miss, Math.abs(X + c.bodyX * c.scale - aim)); aim = null; }
      was = h.t;
      const now = c.contacts().map((k) => ({ ...k, wx: X + k.x * c.scale, wy: k.y * c.scale }));
      if (prev) now.forEach((k, i) => {
        if (k.planted && prev[i].planted) slide = Math.max(slide, Math.hypot(k.wx - prev[i].wx, k.wy - prev[i].wy));
        if (!k.reached) unreached++;
      });
      prev = now; frames++; Xprev = X;
    });
  }
  const worst = Math.max(slide, miss);
  return { name: 'hop lands where predicted, no slide', value: worst, unit: 'px', limit: 1, pass: worst < 1 && unreached === 0 && hops > 6, note: `${hops} hops, ${frames} frames at 30 and 60 fps, 160 px: landing off by ${miss.toFixed(3)} px at most, feet on the ground move ${slide.toFixed(3)} px/frame at most; legs out of reach on ${unreached} frames` };
}

// Gate 2: the walk loops. Every outline point is back within 1 px after one
// full cycle (frame N of the loop against frame 0), at the 160 px UI size.
export function walkLoop(data) {
  const c = make(data);
  const g = data.gait, n = 60, dt = g.stride / g.speed / n;
  const snap = () => c.pts.map((p) => Float32Array.from(p));
  let a = null, worst = 0, step = 0, prevFrame = null;
  for (let cyc = 0; cyc < 8; cyc++) {
    for (let i = 0; i < n; i++) {
      c.update(dt, { speed: g.speed * c.scale });
      if (cyc === 7) {
        const s = snap();
        if (prevFrame) step = Math.max(step, maxDiff(prevFrame, s) * c.scale);
        prevFrame = s;
      }
    }
    if (cyc === 6) a = snap();
  }
  worst = maxDiff(a, snap()) * c.scale;
  return { name: 'walk loop seam', value: worst, unit: 'px/point', limit: 1, pass: worst < 1, note: `largest ordinary frame-to-frame step in the loop is ${step.toFixed(2)} px` };
}
function maxDiff(A, B) {
  let m = 0;
  for (let p = 0; p < A.length; p++) for (let k = 0; k < A[p].length; k += 2) m = Math.max(m, Math.hypot(A[p][k] - B[p][k], A[p][k + 1] - B[p][k + 1]));
  return m;
}

// Every keyframe: 24 phases of the walk, the stand, and each key of each clip.
function keyframes(data, each) {
  const g = data.gait;
  const w = make(data);
  const n = 48, dt = g.stride / g.speed / n;
  for (let i = 0; i < n * 5; i++) {
    w.update(dt, { speed: g.speed * w.scale });
    if (i >= n * 4 && i % 2 === 0) each(w, `walk ${(((i % n) + 1) / n).toFixed(2)}`);
  }
  const s = make(data);
  for (let i = 0; i < 120; i++) s.update(1 / 60, {});
  each(s, 'stand');
  for (const [name, clip] of Object.entries(data.clips)) {
    const c = make(data);
    for (let i = 0; i < 60; i++) c.update(1 / 60, {});
    c.play(name);
    let t = 0;
    const times = clip.keys.map((k) => k.t);
    const end = times[times.length - 1];
    while (t < end - 1e-6) {
      c.update(1 / 60, {}); t += 1 / 60;
      // at each key, and all the way between keys (springs and chains overshoot)
      each(c, `${name} ${t.toFixed(2)}s`, times.some((k) => Math.abs(k - t) < 1 / 120));
    }
  }
  // a bird that can fly: 13 moments of one glide from takeoff to landing
  if (data.glide) {
    const c = make(data), n = 192;
    for (let i = 0; i < 60; i++) c.update(1 / 60, {});
    for (let i = 0; i <= n; i++) {
      c.update(1 / 60, { state: 'glide', glide: i / n, speed: data.glide.speed * c.scale });
      each(c, `glide ${(i / n).toFixed(2)}`, i % 16 === 0);
    }
  }
}

// Gate 3: no outline crosses itself at any keyframe.
export function selfIntersection(data) {
  const bad = [];
  let checked = 0;
  keyframes(data, (c, label, isKey = true) => {
    if (!isKey) return;
    c.rig.parts.forEach((P, i) => {
      for (const poly of polylines(P.ops, c.pts[i], 6)) {
        poly.pop(); // the closing point repeats the first
        checked++;
        if (selfIntersects(poly)) bad.push(`${P.id} @ ${label}`);
      }
    });
  });
  return { name: 'self-intersecting outlines', value: bad.length, unit: 'outlines', limit: 0, pass: bad.length === 0, note: bad.length ? bad.slice(0, 6).join('; ') : `${checked} outlines checked at walk, stand and clip keyframes` };
}

// Gate 4: bones, knees and chain bends stay inside the limits written in the data.
export function jointLimits(data) {
  const limits = {};
  for (const b of data.bones) if (b.limit?.rot) limits[b.id] = b.limit.rot;
  for (const L of data.legs) if (L.limit?.flex) limits[L.id] = L.limit.flex;
  for (const C of data.chains) if (C.limit?.bend) limits[C.id] = [-C.limit.bend, C.limit.bend];
  const seen = {};
  const look = (c) => {
    for (const [id, v] of Object.entries(c.joints())) {
      if (!limits[id]) continue;
      seen[id] ||= [Infinity, -Infinity];
      seen[id][0] = Math.min(seen[id][0], v); seen[id][1] = Math.max(seen[id][1], v);
    }
  };
  journey(data, 30, look);
  keyframes(data, look);
  const bad = Object.entries(seen).filter(([id, [lo, hi]]) => lo < limits[id][0] - 1e-6 || hi > limits[id][1] + 1e-6);
  const fmt = ([id, [lo, hi]]) => `${id} ${lo.toFixed(0)}..${hi.toFixed(0)} (limit ${limits[id].join('..')})`;
  return { name: 'joints within limits', value: bad.length, unit: 'joints', limit: 0, pass: bad.length === 0, note: (bad.length ? bad : Object.entries(seen)).map(fmt).join('; ') };
}

export const nodeGates = [pawSlide, walkLoop, selfIntersection, jointLimits];
