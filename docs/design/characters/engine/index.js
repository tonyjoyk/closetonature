// Close to Nature character engine: every species, the lights, and helpers to
// put a character into a named pose. Plain ES modules over Canvas 2D.
import elephant from './species/elephant.js';
import gaur from './species/gaur.js';
import tahr from './species/tahr.js';
import macaque from './species/macaque.js';
import squirrel from './species/squirrel.js';
import hornbill from './species/hornbill.js';
import peafowl from './species/peafowl.js';
import thavala from './species/thavala.js';
import purplefrog from './species/purplefrog.js';
import kaaka from './species/kaaka.js';
import aana from './species/aana.js';
import { LIGHTS, getLight, applyGrain } from './shading.js';
import { cycleLen } from './rig.js';

export const ROAMERS = [elephant, tahr, macaque, hornbill, squirrel, gaur, peafowl, purplefrog];
export const GUIDES = [thavala, kaaka, aana];
export const ALL = [...ROAMERS, ...GUIDES];
export const SPECIES = Object.fromEntries(ALL.map((s) => [s.id, s]));
export { LIGHTS, getLight, applyGrain, cycleLen };

// A state in a named pose, with its springs settled as if it had been
// moving (or standing) that way for a while. def: { speed, gait, psi, idle,
// idleP, pose, mode, look, blink }. Deterministic.
export function makeState(spec, def = {}, seed = 7) {
  const s = spec.create({ seed, mode: def.mode, pose: def.pose, look: def.look });
  Object.assign(s, def.state || {});
  const speed = def.speed ?? 0, gait = def.gait ?? 0;
  const input = { speed, gait, noBlink: true, snap: true };
  const dt = 1 / 120;
  if (speed > 0) {
    // run whole gait cycles so the phase lands exactly on psi
    const cyc = cycleLen(spec, gait);
    const T = cyc / speed;
    const steps = Math.max(1, Math.round(T / dt));
    s.psi = def.psi ?? 0;
    for (let c = 0; c < 4; c++) for (let i = 0; i < steps; i++) spec.update(s, T / steps, input);
    s.psi = def.psi ?? 0;
  } else {
    for (let i = 0; i < 240; i++) spec.update(s, dt, input);
    if (def.psi != null) s.psi = def.psi;
  }
  if (def.idle) {
    const dur = spec.idles?.[def.idle]?.dur ?? 3;
    s.idle = { name: def.idle, t: 0, dur };
    const target = (def.idleP ?? 0.5) * dur;
    while (s.idle && s.idle.t + dt < target) spec.update(s, dt, input);
    if (s.idle) s.idle.t = target;
  }
  if (def.blink != null) s.blink = def.blink;
  return s;
}

export function poseNames(spec) { return Object.keys(spec.poses); }
