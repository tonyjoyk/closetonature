// Malabar giant squirrel (roamer). Deep maroon and black above, cream below
// and on the cheeks and forelegs, a very long bushy tail. Moves in a bounding
// scamper, then pauses. Signature idle: a quick tail flick.
import { createRuntime, stepRuntime, quadPose, idleP } from '../rig.js';
import { SOFT, EAR } from '../springs.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, softSpot, clipFill, pcss } from '../shading.js';
import { clamp, TAU, lerp } from '../util.js';
import { chain, drawLeg, fluffyBand } from './common.js';

const pawY = -2.5;
const spec = {
  id: 'squirrel', name: 'Malabar giant squirrel', role: 'roamer',
  blurb: 'A squirrel the size of a cat, maroon and cream, with a tail longer than its body.',
  palette: {
    maroon: '#8b3523', dark: '#24140f', cream: '#eadcbc', creamSh: '#c9b48e', tail: '#4d1d15', tailTip: '#2a1410',
    nose: '#b77d70', eye: '#120c0a', earIn: '#b2705c', claw: '#3a2a24',
  },
  gait: { cycleLen: { walk: 46, trot: 46 }, speed: { walk: 46, trot: 46 } },
  duty: [0.42, 0.42], lift: [8, 8], bob: [2.4, 2.4], pitch: 2.4,
  gaitA: 'bound', gaitB: 'bound',
  legs: [
    { pivot: { x: -20, y: -23 }, l1: 13, l2: 13, bend: 1, x0: -16, pawY },
    { pivot: { x: 17, y: -22 }, l1: 10.5, l2: 11, bend: -1, x0: 19, pawY },
    { pivot: { x: -16, y: -23 }, l1: 13, l2: 13, bend: 1, x0: -12, pawY },
    { pivot: { x: 13, y: -22 }, l1: 10.5, l2: 11, bend: -1, x0: 14, pawY },
  ],
  springs: { tail: SOFT, tail2: { k: 30, d: 4 }, ear: EAR },
  idles: { flick: { dur: 1.8, weight: 1 } },
  poses: {
    stand: { speed: 0 },
    walk: { speed: 46, psi: 0.55 },
    flick: { speed: 0, idle: 'flick', idleP: 0.22 },
  },
  walkPoses: ['walk'],
  create(opts) { return createRuntime(spec, opts); },
  update(s, dt, input = {}) {
    stepRuntime(s, spec, dt, input);
    const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
    const ip = idleP(s, 'flick');
    // two quick flicks: the base snaps up, the tip follows on its spring
    const flick = ip >= 0 ? Math.max(0, Math.sin(ip * TAU * 2)) * (1 - ip) * 1.2 : 0;
    s.spr.step({
      tail: Math.sin(s.psi * TAU + 0.4) * 0.16 * go - flick * 0.5 + Math.sin(s.t * 0.7) * 0.03 * (1 - go),
      tail2: Math.sin(s.psi * TAU + 1.6) * 0.22 * go + flick * 0.6,
      ear: Math.cos(s.psi * TAU) * 0.1 * go,
    }, dt);
  },
  pose(s) { return quadPose(spec, s); },
  draw(ctx, s, light) { draw(ctx, s, light); },
};

function draw(ctx, s, light) {
  const pal = tintPalette('squirrel', spec.palette, light);
  const P = quadPose(spec, s);
  const by = P.by, pitch = P.pitch;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, -4, -1, 46, 6);

  for (const i of [2, 3]) limb(ctx, light, P.legs[i], pal, i === 3, true);

  // tail: long and bushy, out behind and up, flowing on two springs
  const t1 = s.spr.get('tail'), t2 = s.spr.get('tail2');
  const tb = { x: -30, y: -28 + by + pitch };
  const tp = chain(tb, -2.25 + t1 * 0.6, [11, 11, 11, 11, 10, 10, 9], [0, -0.28 + t1 * 0.2, -0.24 + t2 * 0.3, 0.0 + t2 * 0.4, 0.32 + t2 * 0.4, 0.5 + t2 * 0.3, 0.55 + t2 * 0.2]);
  const tw = [9, 14, 18, 20, 21, 20, 17, 11];
  const tailB = () => fluffyBand(ctx, tp, tw, 1.6, 0.5);
  fillPath(ctx, pal.tail, tailB);
  shadeGrad(ctx, light, tailB, tp[2].x, tp[2].y, tp[7].x, tp[7].y, 0.0);
  softSpot(ctx, tailB, tp[6].x, tp[6].y, 26, pal.rgb.tailTip, 0.7);
  softSpot(ctx, tailB, tp[2].x, tp[2].y - 6, 16, pal.rgb.maroon, 0.6);
  rimLight(ctx, light, tailB, 1.8, 1.1);

  // body: round, rump high; black over the shoulders, maroon on the flank, cream below
  ctx.save();
  ctx.translate(0, by); ctx.rotate(pitch * 0.012);
  const body = [[26, -30], [8, -36], [-12, -37], [-27, -33], [-34, -23], [-31, -13], [-18, -8], [4, -8], [18, -11], [28, -18], [31, -26]];
  const bodyB = () => blob(ctx, body);
  fillPath(ctx, pal.maroon, bodyB);
  softSpot(ctx, bodyB, 14, -34, 28, pal.rgb.dark, 0.95);
  softSpot(ctx, bodyB, -4, -40, 24, pal.rgb.dark, 0.75);
  clipFill(ctx, bodyB, pal.cream, () => blob(ctx, [[30, -24], [22, -14], [6, -12], [-14, -12], [-26, -14], [-22, -4], [10, -3], [30, -10]]));
  shadeGrad(ctx, light, bodyB, 0, -6, 0, -20, 0.38);
  shadeGrad(ctx, light, bodyB, -34, 0, -18, 0, 0.25);
  rimLight(ctx, light, bodyB, 1.6, 1);
  ctx.restore();

  for (const i of [0, 1]) limb(ctx, light, P.legs[i], pal, i === 1, false);
  drawHead(ctx, s, light, pal, by, pitch);
  ctx.restore();
}

function limb(ctx, light, L, pal, fore, far) {
  const col = fore ? (far ? pal.creamSh : pal.cream) : (far ? pal.maroonSh : pal.maroon);
  drawLeg(ctx, light, L, col, fore ? [9, 5.5, 4.5] : [14, 7, 5], { far, shade: 0.3, bulge: fore ? 0.5 : 2.5, capEnd: true });
  const p = L.paw;
  const len = fore ? 5 : 8;
  fillPath(ctx, far ? pal.darkSh : pal.dark, () => blob(ctx, [[p.x - 2.5, p.y - 1.8], [p.x + len * 0.6, p.y - 1.6], [p.x + len, p.y + 1.2], [p.x - 2.5, p.y + 2.5]]));
}

function drawHead(ctx, s, light, pal, by, pitch) {
  const ear = s.spr.get('ear');
  ctx.save();
  ctx.translate(30, -32 + by * 0.8 - pitch * 0.3);
  ctx.rotate(0.06 - pitch * 0.01);
  ctx.scale(1.18, 1.18);
  // far ear
  fillPath(ctx, pal.maroonSh, () => blob(ctx, [[-3, -7], [-6, -13], [-1, -12], [1, -7]]));
  const head = [[-7, -4], [-2, -9], [6, -9], [12, -5], [16, 0], [15, 3], [10, 5], [2, 6], [-6, 4]];
  const headB = () => blob(ctx, head);
  fillPath(ctx, pal.maroon, headB);
  softSpot(ctx, headB, 0, -9, 9, pal.rgb.dark, 0.5);
  clipFill(ctx, headB, pal.cream, () => blob(ctx, [[-6, 0], [2, -1], [9, -2], [16, 0], [12, 7], [-4, 7]]));
  shadeGrad(ctx, light, headB, 0, 7, 0, 0, 0.3);
  rimLight(ctx, light, headB, 1.2, 1);
  fillPath(ctx, pal.nose, () => ctx.ellipse(15.3, 0.6, 1.4, 1.1, 0.3, 0, TAU));
  // near ear: short, rounded, tufted
  ctx.save(); ctx.translate(-1, -7); ctx.rotate(-0.1 + ear);
  const earB = () => blob(ctx, [[-2, 1], [-4, -6], [0, -8], [3, -4], [3, 1]]);
  fillPath(ctx, pal.maroon, earB);
  clipFill(ctx, earB, pal.earIn, () => ctx.ellipse(0, -3, 1.4, 2.6, 0.2, 0, TAU), 0.8);
  ctx.restore();
  // large dark eye in a pale ring
  eye(ctx, 6, -3.2, 2.5, { blink: s.blink, dark: pal.eye, lid: pcss(pal, 'cream', 0.55) });
  ctx.restore();
}

export default spec;
