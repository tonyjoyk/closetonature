// Gait tests (node:test), after Walking for Nothing's foot-slide test:
//   - planted paws on the elephant, tahr and gaur rigs move < 1 px a frame;
//   - every moving character's walk cycle loops seamlessly.
// Run: node --test docs/design/characters/tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, ALL, makeState } from '../engine/index.js';
import { cycleLen } from '../engine/rig.js';

const FPS = 60;
// Paw slide is measured in screen pixels at the largest UI size (160 px tall)
// and, to be strict, at 2 px per local unit (characters ~ 100-150 units tall,
// so about 200-300 px tall on screen).
const PX_PER_UNIT = 2;

function walkFrames(spec, { speed, gait = 0, seconds = 4 }) {
  const s = makeState(spec, { speed, gait, psi: 0 });
  const out = [];
  for (let i = 0; i < seconds * FPS; i++) {
    spec.update(s, 1 / FPS, { speed, gait, noBlink: true });
    out.push({ x: s.x, legs: spec.pose(s).legs.map((l) => ({ ...l.paw, planted: l.planted, reach: l.reach })) });
  }
  return out;
}

for (const id of ['elephant', 'tahr', 'gaur']) {
  const spec = SPECIES[id];
  for (const gait of [0, 0.5, 1]) {
    test(`${id}: planted paws stay put (gait ${gait})`, () => {
      const speed = spec.gait.speed.walk * (1 + gait);
      const frames = walkFrames(spec, { speed, gait });
      let worst = 0, checked = 0;
      for (let i = 1; i < frames.length; i++) {
        frames[i].legs.forEach((p, k) => {
          const q = frames[i - 1].legs[k];
          if (!(p.planted && q.planted)) return;
          assert.ok(p.reach, `${id} leg ${k} cannot reach its planted paw`);
          const dx = (frames[i].x + p.x) - (frames[i - 1].x + q.x);
          const dy = p.y - q.y;
          worst = Math.max(worst, Math.hypot(dx, dy) * PX_PER_UNIT);
          checked++;
        });
      }
      assert.ok(checked > 100, `checked ${checked} planted frames`);
      assert.ok(worst < 1, `${id}: a planted paw slid ${worst.toFixed(3)} px in one frame`);
    });
  }
}

// Flatten every number in a pose (joint positions, offsets) into a list.
function numbers(o, out = []) {
  if (typeof o === 'number') out.push(o);
  else if (typeof o === 'boolean') out.push(o ? 1 : 0);
  else if (Array.isArray(o)) o.forEach((v) => numbers(v, out));
  else if (o && typeof o === 'object') for (const k of Object.keys(o).sort()) if (!['u', 'swingT', 't', 'target', 'planted', 'reach', 'grounded'].includes(k)) numbers(o[k], out);
  return out;
}

const MOVING = ALL.filter((s) => s.walkPoses && s.walkPoses.length);
for (const spec of MOVING) {
  test(`${spec.id}: the walk cycle loops seamlessly`, () => {
    const def = spec.poses[spec.walkPoses[0]];
    const speed = def.speed;
    const s = makeState(spec, { ...def, psi: 0 });
    // the rig: phase 0 and phase 1 give the same pose, and nothing jumps in between
    const at = (psi) => numbers(spec.pose({ ...s, psi }));
    const a = at(0), b = at(1 - 1e-9);
    a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-3, `${spec.id}: value ${i} differs at the seam (${v} vs ${b[i]})`));
    const N = 600;
    let prev = at(0), worst = 0;
    for (let k = 1; k <= N; k++) {
      const cur = at((k / N) % 1);
      cur.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - prev[i])); });
      prev = cur;
    }
    const cyc = cycleLen(spec, def.gait || 0);
    assert.ok(worst < cyc * 0.06, `${spec.id}: a joint jumped ${worst.toFixed(2)} units in 1/${N} of a cycle`);

    // the runtime: after settling, the springs repeat cycle after cycle, so a
    // recorded loop (GIF) has no seam
    const T = cyc / speed, steps = 60;
    const springs = () => Object.values(s.spr.s).map((sp) => sp.x);
    for (let c = 0; c < 6; c++) for (let i = 0; i < steps; i++) spec.update(s, T / steps, { speed, noBlink: true });
    const s1 = springs(), p1 = s.psi;
    for (let i = 0; i < steps; i++) spec.update(s, T / steps, { speed, noBlink: true });
    const s2 = springs();
    assert.ok(Math.abs(((s.psi - p1 + 1.5) % 1) - 0.5) < 1e-6, 'phase returns after one cycle');
    s1.forEach((v, i) => assert.ok(Math.abs(v - s2[i]) < 0.01, `${spec.id}: spring ${i} drifts ${Math.abs(v - s2[i]).toFixed(4)} per cycle`));
  });
}

test('every character has a blink and a signature idle or guide poses', () => {
  for (const spec of ALL) {
    const s = spec.create({ seed: 3 });
    let blinked = false;
    for (let i = 0; i < 60 * 10; i++) { spec.update(s, 1 / 60, { speed: 0 }); if (s.blink > 0.5) blinked = true; }
    assert.ok(blinked, `${spec.id} blinks within 10 s`);
    assert.ok(spec.idles && Object.keys(spec.idles).length || spec.role === 'guide', `${spec.id} has an idle`);
  }
});
