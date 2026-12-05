// Purple frog (roamer). Bloated, squat and purple-grey, with a tiny head, a
// small pointed pig-like snout, little eyes in pale rings and stubby limbs.
// It lives underground and comes up in the monsoon. Moves in short, heavy
// hops. Signature idle: a breathing throat and an occasional hop.
import { createRuntime, stepRuntime } from '../rig.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss } from '../shading.js';
import { TAU, lerpPt, smooth } from '../util.js';
import { frogHop } from './thavala.js';

const spec = {
  id: 'purplefrog', name: 'Purple frog', role: 'roamer',
  blurb: 'A round purple frog that lives underground and comes up only for the monsoon rains.',
  palette: {
    skin: '#6c5a7c', hi: '#9a87a8', belly: '#a497ad', snout: '#7d6a8a', ring: '#b8c6d6', eye: '#120e14', toe: '#8a7899', mouth: '#3e3049',
  },
  gait: { cycleLen: { walk: 36, trot: 36 }, speed: { walk: 18, trot: 18 } },
  ground: 0.62, hopH: 9,
  idles: { hop: { dur: 1.2, weight: 1 } },
  poses: {
    sit: { speed: 0 },
    hop: { speed: 18, psi: 0.8 },
    breathe: { speed: 0, state: { t: 0.6 } },
  },
  walkPoses: ['hop'],
  create(opts) { return createRuntime(spec, { ...opts, mode: 'hop' }); },
  update(s, dt, input = {}) { stepRuntime(s, spec, dt, input); },
  pose(s) { return frogHop(spec, s); },
  draw(ctx, s, light) { draw(ctx, s, light); },
};

function draw(ctx, s, light) {
  const pal = tintPalette(spec.id, spec.palette, light);
  const h = frogHop(spec, s);
  const breathe = s.speed > 1 ? 0.5 + 0.5 * Math.sin(s.psi * TAU) : Math.sin(s.t * 2.2) * 0.5 + 0.5;
  const ext = smooth(h.stretch);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, h.dx, -1, 48 - h.air * 8, 6, 1 - h.air * 0.4);
  ctx.translate(h.dx, h.dy + h.crouch * 2.5);
  ctx.rotate(-0.12 * ext);

  // far limbs
  limbs(ctx, light, pal, ext, true);

  // body: a bloated oval; the breath swells it a little
  const k = 1 + breathe * 0.025;
  const body = [[30, -16], [24, -30], [8, -38], [-14, -38], [-32, -30], [-40, -16], [-34, -5], [-12, -2], [12, -2], [26, -6]];
  const bodyB = () => blob(ctx, body.map(([x, y]) => [x * k, y * k]));
  fillPath(ctx, pal.skin, bodyB);
  softSpot(ctx, bodyB, -4, -38, 26, pal.rgb.hi, 0.45);
  clipFill(ctx, bodyB, pal.belly, () => blob(ctx, [[28, -10], [10, -6], [-20, -5], [-34, -6], [-20, 2], [20, 2]]), 0.7);
  shadeGrad(ctx, light, bodyB, 0, -2, 0, -18, 0.42);
  shadeGrad(ctx, light, bodyB, -42, 0, -20, 0, 0.28);
  rimLight(ctx, light, bodyB, 1.8, 1.1);

  // the tiny head and its pointed snout, pushed forward from the body
  const head = () => blob(ctx, [[22, -26], [32, -24], [41, -17], [45, -12], [40, -8], [28, -6], [20, -12]]);
  fillPath(ctx, pal.snout, head);
  shadeGrad(ctx, light, head, 0, -6, 0, -16, 0.35);
  rimLight(ctx, light, head, 1.3, 1);
  // the throat pulses under the snout
  fillPath(ctx, pal.belly, () => ctx.ellipse(32, -6.5 + breathe * 0.4, 6 * (0.85 + breathe * 0.3), 2.2 * (0.7 + breathe * 0.6), -0.1, 0, TAU));
  ctx.strokeStyle = pcss(pal, 'mouth', 0.6); ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(44, -11); ctx.quadraticCurveTo(36, -9, 28, -11); ctx.stroke();
  // a small eye in a pale blue ring, set well forward
  fillPath(ctx, pal.ring, () => ctx.arc(31, -20, 3.1, 0, TAU));
  eye(ctx, 31.3, -20, 2, { blink: s.blink, dark: pal.eye });

  limbs(ctx, light, pal, ext, false);
  ctx.restore();
}

function limbs(ctx, light, pal, ext, far) {
  const o = far ? 5 : 0;
  const col = far ? pal.skinSh : pal.skin;
  // hind leg: short and thick, tucked; reaches back in a hop
  const H = { x: -26 + o, y: -10 }, K = lerpPt({ x: -14 + o, y: -8 }, { x: -40 + o, y: -6 }, ext), F = lerpPt({ x: -24 + o, y: -1 }, { x: -54 + o, y: 0 }, ext);
  const leg = () => taperedPath(ctx, [H, K, F], [14, 10, 6], true, true);
  fillPath(ctx, col, leg);
  // fore leg: a stub under the chest
  const S = { x: 18 + o, y: -10 }, W = lerpPt({ x: 22 + o, y: -1 }, { x: 28 + o, y: -3 }, ext);
  const arm = () => taperedPath(ctx, [S, W], [9, 6], true, true);
  fillPath(ctx, col, arm);
  ctx.fillStyle = far ? pal.toeSh : pal.toe;
  for (const p of [F, W]) for (const d of [-2.6, 0, 2.6]) { ctx.beginPath(); ctx.ellipse(p.x + 2 + d, p.y + 0.4, 1.8, 1, 0, 0, TAU); ctx.fill(); }
  if (!far) { shadeGrad(ctx, light, leg, 0, 0, 0, -10, 0.35); rimLight(ctx, light, leg, 1.2, 0.8); }
}

export default spec;
