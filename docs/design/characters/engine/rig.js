// Motion rigs. The quadruped solver is adapted from Walking for Nothing,
// src/scene/dog.js:132-202 (dogPose, pawTarget, solve, walk/trot blend) and
// the two-bone IK in character.js:71-80. Hopper, bird walk/hop and the glide
// flap are new; the flap curve is WfN life.js:51-72 (birds), scaled up.
//
// Every rig is a pure function of the gait phase psi (0..1), which the
// runtime advances by distance moved: psi += moved / cycleLen (WfN Scene.js:249).
// While a paw is planted it moves back in local space exactly as fast as the
// body moves forward, so in world space it does not move (no skating).
import { lerp, clamp, smooth, mod, rng, envelope } from './util.js';
import { springSet } from './springs.js';

// ---- runtime ----------------------------------------------------------------
// Shared state for every character: time, distance, speed easing, gait phase,
// blinks, idle behaviours and springs. Species add their own fields.
export function createRuntime(spec, opts = {}) {
  const r = rng(opts.seed ?? spec.id.length * 97 + 13);
  return {
    id: spec.id,
    t: 0, x: 0, speed: 0, gait: 0, psi: opts.psi ?? 0,
    mode: opts.mode || spec.defaultMode || 'walk',
    pose: opts.pose || null,       // a named still pose (guides), or null
    blink: 0, nextBlink: 1.2 + r() * 2, blinkT: -1,
    idle: null, nextIdle: 3 + r() * 4,
    look: opts.look ?? 0,           // 0 = side-on, 1 = a small 3/4 turn to the viewer
    spr: springSet(spec.springs || {}),
    rand: r,
  };
}

// input: { speed: target speed in local units / s, gait: 0 walk .. 1 trot/bound,
//          idle: force an idle by name, autoIdle: let idles start on their own,
//          noBlink: freeze blinking (for seamless loops) }
export function stepRuntime(s, spec, dt, input = {}) {
  s.t += dt;
  const desired = input.speed ?? 0;
  // smooth acceleration; brakes faster than it speeds up (WfN dog.js:72-75)
  const acc = 1 - Math.exp(-dt * (desired < s.speed ? 4 : 1.6));
  s.speed = input.snap ? desired : lerp(s.speed, desired, acc);
  const gk = 1 - Math.exp(-dt * 3 / 0.8); // nothing snaps: ease >= 0.8 s
  s.gait = input.snap ? (input.gait ?? 0) : lerp(s.gait, input.gait ?? 0, gk);
  const moved = s.speed * dt;
  s.x += moved;
  const cyc = cycleLen(spec, s.gait);
  s.psi = mod(s.psi + moved / cyc, 1);

  // blink: quick close-open every few seconds, sometimes a double blink
  if (!input.noBlink) {
    if (s.blinkT < 0 && s.t >= s.nextBlink) s.blinkT = 0;
    if (s.blinkT >= 0) {
      s.blinkT += dt;
      const d = 0.17;
      s.blink = s.blinkT < d ? Math.sin((s.blinkT / d) * Math.PI) : 0;
      if (s.blinkT >= d) { s.blinkT = -1; s.blink = 0; s.nextBlink = s.t + (s.rand() < 0.2 ? 0.25 : 2.4 + s.rand() * 3.6); }
    }
  }

  // idle behaviours: only while (nearly) standing still
  if (input.idle && (!s.idle || s.idle.name !== input.idle)) startIdle(s, spec, input.idle);
  if (s.idle) {
    s.idle.t += dt;
    if (s.idle.t >= s.idle.dur) { s.idle = null; s.nextIdle = s.t + 3 + s.rand() * 5; }
  } else if (input.autoIdle && s.speed < 2 && s.t >= s.nextIdle && spec.idles) {
    const names = Object.keys(spec.idles);
    const w = names.map((n) => spec.idles[n].weight ?? 1);
    let pick = s.rand() * w.reduce((a, b) => a + b, 0), i = 0;
    while (pick > w[i] && i < names.length - 1) pick -= w[i++];
    startIdle(s, spec, names[i]);
  }
}
export function startIdle(s, spec, name) {
  const def = spec.idles?.[name] || { dur: 3 };
  s.idle = { name, t: 0, dur: def.dur };
}
// 0..1 progress through the current idle if it is `name`, else -1.
export function idleP(s, name) { return s.idle && s.idle.name === name ? clamp(s.idle.t / s.idle.dur, 0, 1) : -1; }
// The idle's weight: eases in and out over its span.
export function idleAmt(s, name, rise = 0.18, fall = 0.22) { const p = idleP(s, name); return p < 0 ? 0 : envelope(p, rise, fall); }

export function cycleLen(spec, g) {
  const c = spec.gait?.cycleLen || { walk: 100 };
  return lerp(c.walk, c.trot ?? c.walk, g);
}

// ---- quadruped ---------------------------------------------------------------
// Phase offsets (share of a cycle) for [nearHind, nearFore, farHind, farFore].
export const GAITS = {
  walk: [0, 0.25, 0.5, 0.75],      // four-beat lateral sequence (elephant, dog)
  trot: [0, 0.5, 0.5, 0],          // diagonal pairs
  bound: [0, 0.42, 0.06, 0.48],    // half-bound: hinds together, then fores (squirrel, tahr leap)
};

// Where a paw should be. u: 0..1 for this leg (0 = touch-down, leg forward).
// From WfN dog.js:138-143.
export function pawTarget(u, half, duty, lift, x0, pawY) {
  if (u < duty) return { x: x0 + half - 2 * half * (u / duty), y: pawY, planted: true };
  const t = (u - duty) / (1 - duty);
  return { x: x0 - half + 2 * half * smooth(t), y: pawY - lift * Math.sin(Math.PI * t), planted: false, t };
}

// Two-bone IK. bend +1 puts the joint in front of the line (stifle, carpus),
// -1 behind it (a bird's ankle). From WfN dog.js:147-156 / character.js:71-80.
export function solve(pivot, target, l1, l2, bend) {
  const dx = target.x - pivot.x, dy = target.y - pivot.y;
  const want = Math.hypot(dx, dy);
  const d = clamp(want, Math.abs(l1 - l2) + 1, l1 + l2 - 0.01);
  const base = Math.atan2(dx, dy);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const ang = base + bend * a;
  const knee = { x: pivot.x + Math.sin(ang) * l1, y: pivot.y + Math.cos(ang) * l1 };
  const paw = { x: pivot.x + Math.sin(base) * d, y: pivot.y + Math.cos(base) * d };
  return { knee, paw, reach: want <= l1 + l2 - 0.01 };
}

// Joint positions for all four legs (local units, origin on the ground under
// the body, facing +x). spec.legs: [{ pivot:{x,y}, l1, l2, bend, x0, pawY }]
// in the order nearHind, nearFore, farHind, farFore.
// s: { psi, gait, speed }. The pose relaxes to a stand as speed drops.
export function quadPose(spec, s, opts = {}) {
  const g = s.gait || 0;
  const from = GAITS[spec.gaitA || 'walk'], to = GAITS[spec.gaitB || 'trot'];
  const offs = from.map((w, i) => lerp(w, to[i], g));
  const duty = lerp(spec.duty[0], spec.duty[1], g);
  const cyc = cycleLen(spec, g);
  const half = (cyc * duty) / 2;
  // stride shrinks to a stand as the animal stops (a still animal stands square)
  const go = clamp((s.speed ?? 1) / Math.max(1, spec.gait.speed?.walk ?? 30), 0, 1);
  const walkK = smooth(go);
  const lift = lerp(spec.lift[0], spec.lift[1], g) * walkK;
  const bobAmp = lerp(spec.bob[0], spec.bob[1], g) * walkK;
  const by = -bobAmp * Math.cos(s.psi * Math.PI * 4);
  const pitch = (spec.pitch || 0) * walkK * Math.sin(s.psi * Math.PI * 4 + 0.6);
  // slide: the shoulder blade / pelvis swings with the leg, so the effective
  // pivot follows the paw a little (less knee bend for columnar legs).
  // straight: the pivot vaults over a planted paw so the leg stays nearly
  // straight in stance (elephant, gaur), hidden inside the body silhouette.
  const slide = spec.slide || 0, straight = spec.straight || 0;
  const legs = spec.legs.map((L, i) => {
    const u = mod(s.psi + offs[i], 1);
    const hw = half * walkK;
    const t = pawTarget(u, hw, duty, lift, L.x0, L.pawY ?? -3);
    if (opts.override && opts.override[i]) Object.assign(t, opts.override[i]);
    const px = L.pivot.x + slide * (t.x - L.x0);
    let py = L.pivot.y;
    if (straight > 0) {
      const reach = (L.l1 + L.l2) * 0.965;
      const adj = (x) => { const dx = x - (L.pivot.x + slide * (x - L.x0)); return (L.pawY ?? -3) - Math.sqrt(Math.max(0, reach * reach - dx * dx)); };
      const yS = t.planted ? adj(t.x) : adj(L.x0 + hw); // symmetric: lift-off and touch-down heights match
      py = lerp(py, Math.max(py, yS), straight);
    }
    const pivot = { x: px, y: py + by + (L.x0 > 0 ? -pitch : pitch) };
    // never ask a leg for more than it has: if the paw is out of reach, the
    // hip or shoulder sinks a little (inside the body) instead of the paw sliding
    const R = (L.l1 + L.l2) * 0.995, ddx = t.x - pivot.x;
    const minY = t.y - Math.sqrt(Math.max(0, R * R - ddx * ddx));
    if (pivot.y < minY) pivot.y = minY;
    const sol = solve(pivot, t, L.l1, L.l2, L.bend ?? 1);
    return { pivot, ...sol, target: t, planted: t.planted, u, swingT: t.t ?? 0 };
  });
  return { by, pitch, legs, walkK };
}

// ---- hopper (frogs) --------------------------------------------------------------
// One hop per cycle. The runtime origin moves steadily; the frog sits still on
// the ground for share G of the cycle and flies for the rest, so its local
// offset dx makes its world position stop and go. Feet are fixed to the body
// on the ground, so they never slide.
export function hopPose(spec, s) {
  const G = spec.ground ?? 0.55;
  const L = cycleLen(spec, s.gait);
  const u = s.psi;
  const go = clamp((s.speed ?? 1) / Math.max(1, spec.gait.speed?.walk ?? 30), 0, 1);
  let f, air = 0, crouch = 0, stretch = 0;
  if (u < G) {
    f = 0;
    // landing squash early in the ground phase, then crouch to load the take-off
    const a = u / G;
    crouch = 0.55 * (a < 0.1 ? smooth(a / 0.1) : 1 - smooth(clamp((a - 0.1) / 0.3, 0, 1)))
      + 0.9 * smooth(clamp((a - 0.62) / 0.38, 0, 1));
  } else {
    const t = (u - G) / (1 - G);
    f = t;
    air = Math.sin(Math.PI * t);
    crouch = 0.9 * (1 - smooth(clamp(t / 0.14, 0, 1)));
    stretch = t < 0.22 ? smooth(t / 0.22) : 1 - smooth(clamp((t - 0.22) / 0.62, 0, 1));
  }
  const dx = L * (f - u + G / 2) * go;
  const dy = -(spec.hopH ?? 30) * air * go;
  return { dx, dy, air: air * go, crouch: crouch * go, stretch: stretch * go, grounded: u < G || go === 0, u, G };
}

// ---- birds -------------------------------------------------------------------------
// Two legs, a hidden knee as the pivot and a backward-bending ankle.
// spec.legs: [{ pivot, l1, l2, x0, pawY }] near then far.
export function birdWalkPose(spec, s) {
  const duty = spec.duty[0];
  const cyc = cycleLen(spec, 0);
  const go = clamp((s.speed ?? 1) / Math.max(1, spec.gait.speed?.walk ?? 30), 0, 1);
  const k = smooth(go);
  const half = (cyc * duty) / 2 * k;
  const lift = spec.lift[0] * k;
  const by = -(spec.bob[0] * k) * Math.cos(s.psi * Math.PI * 4);
  const sway = Math.sin(s.psi * Math.PI * 2) * k;
  const legs = spec.legs.map((L, i) => {
    const pivot = { x: L.pivot.x, y: L.pivot.y + by };
    const u = mod(s.psi + (i ? 0.5 : 0), 1);
    const t = pawTarget(u, half, duty, lift, L.x0, L.pawY ?? -2);
    const sol = solve(pivot, t, L.l1, L.l2, -1);
    // toes: flat while planted, curled while swinging
    return { pivot, ...sol, planted: t.planted, curl: t.planted ? 0 : Math.sin(Math.PI * (t.t ?? 0)), u };
  });
  // head bob: the head holds its place in the world while a foot is planted,
  // then thrusts forward. Two thrusts a cycle (one per step).
  const step = mod(s.psi * 2, 1);
  const hold = spec.headHold ?? 0.6;
  const B = (cyc / 2) * hold / 2 * k; // half the distance the body moves while the head holds
  const head = step < hold ? B - 2 * B * (step / hold) : -B + 2 * B * smooth((step - hold) / (1 - hold));
  return { by, sway, legs, head, walkK: k };
}

// Two-footed hop (crows, hornbills on the ground).
export function birdHopPose(spec, s) {
  const h = hopPose({ ...spec, ground: spec.hopGround ?? 0.5, hopH: spec.hopH ?? 14 }, s);
  return h;
}

// Wing beat from WfN life.js:58-60 (sin(t * 5.2 * freq) * 0.75), slowed for
// a big bird: a few beats then a glide with the wings held out, as hornbills do.
export function glideFlap(t, freq = 0.55, beats = 3, glide = 1.6) {
  const per = (Math.PI * 2) / (5.2 * freq);
  const cycle = beats * per + glide;
  const u = mod(t, cycle);
  if (u < beats * per) return { wing: Math.sin((u / per) * Math.PI * 2) * 0.75, gliding: 0 };
  const g = (u - beats * per) / glide;
  return { wing: -0.12 * Math.sin(Math.PI * g), gliding: envelope(g, 0.15, 0.15) };
}
