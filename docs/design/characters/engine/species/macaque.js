// Lion-tailed macaque (roamer). Black coat, a silver-grey mane all round a
// black face, a tail with a lion's tuft. Quadrupedal walk; the signature idle
// sits down and grooms (a smooth blend from the walking rig to a sitting one).
import { createRuntime, stepRuntime, quadPose, idleAmt, solve } from '../rig.js';
import { SOFT, EAR } from '../springs.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss } from '../shading.js';
import { clamp, TAU, lerp, lerpPt, rot, smooth } from '../util.js';
import { chain, drawLeg, furBlob } from './common.js';

const pawY = -3;
const HIP = { x: -26, y: -44 }, SHO = { x: 22, y: -44 };
const BODY_LEN = 48;
const spec = {
  id: 'macaque', name: 'Lion-tailed macaque', role: 'roamer',
  blurb: 'Shy monkey of the rainforest canopy, black with a silver mane round its face.',
  palette: {
    coat: '#221e1d', sheen: '#51473f', mane: '#b5b1a7', maneHi: '#e0dccf', maneSh: '#7f7b73',
    face: '#151212', faceHi: '#3d3330', lid: '#8c857c', iris: '#7b4a26', eye: '#0d0a09', palm: '#2a2321',
  },
  gait: { cycleLen: { walk: 54, trot: 80 }, speed: { walk: 30, trot: 60 } },
  duty: [0.62, 0.5], lift: [8, 12], bob: [1, 2], pitch: 0.8,
  slide: 0.12,
  legs: [
    { pivot: HIP, l1: 22, l2: 23, bend: 1, x0: -24, pawY },
    { pivot: SHO, l1: 21, l2: 22, bend: -1, x0: 24, pawY },
    { pivot: { x: HIP.x + 5, y: HIP.y }, l1: 22, l2: 23, bend: 1, x0: -17, pawY },
    { pivot: { x: SHO.x - 5, y: SHO.y }, l1: 21, l2: 22, bend: -1, x0: 17, pawY },
  ],
  springs: { tail: SOFT, tail2: { k: 45, d: 5 }, sit: { k: 14, d: 6.5 }, head: EAR },
  idles: { groom: { dur: 7, weight: 1 } },
  poses: {
    stand: { speed: 0 },
    walk: { speed: 30, psi: 0.15 },
    groom: { speed: 0, idle: 'groom', idleP: 0.5 },
  },
  walkPoses: ['walk'],
  create(opts) { return createRuntime(spec, opts); },
  update(s, dt, input = {}) {
    stepRuntime(s, spec, dt, input);
    const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
    const sit = idleAmt(s, 'groom', 0.14, 0.14);
    s.spr.step({
      sit,
      tail: Math.sin(s.psi * TAU + 0.6) * 0.12 * go + Math.sin(s.t * 0.8) * 0.06 * (1 - go),
      tail2: Math.sin(s.psi * TAU * 2 + 1.4) * 0.1 * go,
      head: Math.sin(s.psi * TAU * 2 + 0.3) * 0.04 * go,
    }, dt);
  },
  pose(s) { return pose(s); },
  draw(ctx, s, light) { draw(ctx, s, light); },
};

// Blend the walking rig into a sitting one by `sit` (0..1).
function pose(s) {
  const W = quadPose(spec, s);
  const sit = clamp(s.idle?.name === 'groom' || s.spr.get('sit') > 0.001 ? s.spr.get('sit') : 0, 0, 1);
  const k = smooth(sit);
  const by = W.by * (1 - k);
  // body: hip and the spine's angle (0 = level, negative = shoulder up)
  const sitHip = { x: -12, y: -14 };
  const hip = lerpPt({ x: HIP.x, y: HIP.y + by }, sitHip, k);
  const ang = lerp(-0.04, -1.02, k);
  const sho = { x: hip.x + Math.cos(ang) * BODY_LEN, y: hip.y + Math.sin(ang) * BODY_LEN };
  const t = s.t;
  const groomHand = { x: 13 + Math.sin(t * 8.5) * 2.2, y: -27 + Math.cos(t * 6.1) * 1.8 };
  const sitTargets = [
    { x: 12, y: -2 }, groomHand, { x: 17, y: -2 }, { x: 22, y: -22 },
  ];
  const legs = W.legs.map((L, i) => {
    const hind = i % 2 === 0;
    const base = hind ? hip : sho;
    const pv = i < 2 ? base : { x: base.x + (hind ? 5 : -5) * (1 - k), y: base.y };
    const tgt = lerpPt(L.paw, sitTargets[i], k);
    const def = spec.legs[i];
    const sol = solve(pv, tgt, def.l1, def.l2, def.bend);
    return { ...L, pivot: pv, ...sol };
  });
  return { legs, hip, sho, ang, by, sit: k, walkK: W.walkK };
}

function draw(ctx, s, light) {
  const pal = tintPalette('macaque', spec.palette, light);
  const P = pose(s);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, lerp(-2, -4, P.sit), -1, lerp(52, 36, P.sit), 7);

  const legW = [13, 7.5, 5.5], armW = [10.5, 6.5, 5];
  limb(ctx, light, P.legs[2], pal, legW, true, true);
  limb(ctx, light, P.legs[3], pal, armW, true, false);

  // tail: up and back in an arc, then hanging, with a lion's tuft at the end
  const tw = s.spr.get('tail'), tw2 = s.spr.get('tail2');
  const tb = { x: P.hip.x - Math.cos(P.ang) * 8, y: P.hip.y - Math.sin(P.ang) * 8 - 4 };
  const baseA = lerp(-2.5, 2.95, P.sit); // sitting: the tail lies along the ground behind
  const bends = [0, 0.34 + tw, 0.42 + tw, 0.42 + tw2, 0.36 + tw2];
  const tpts = chain(tb, baseA, [11, 11, 11, 10, 9].map((l) => l * lerp(1, 0.8, P.sit)), bends.map((b, i) => lerp(b, [0, 0.12, 0.25, 0.35, 0.45][i], P.sit)));
  fillPath(ctx, pal.coat, () => taperedPath(ctx, tpts, [6, 5, 4.4, 3.8, 3.4, 3.2], true, true));
  const tt = tpts[5], tq = tpts[4];
  const ta = Math.atan2(tt.y - tq.y, tt.x - tq.x);
  ctx.save(); ctx.translate(tt.x, tt.y); ctx.rotate(ta);
  const tuft = () => blob(ctx, furBlob([[-4, -3.5], [4, -5], [11, -2], [12, 2], [4, 5], [-4, 3.5]], 1.6, 1, 1));
  fillPath(ctx, pal.coat, tuft);
  rimLight(ctx, light, tuft, 1.2, 1.2);
  ctx.restore();

  // body, in spine space (origin at the hip, +x along the spine)
  ctx.save();
  ctx.translate(P.hip.x, P.hip.y); ctx.rotate(P.ang);
  const fat = 1 + P.sit * 0.22;
  const body = [[50, -8], [36, -15], [14, -17], [-6, -15], [-14, -8], [-13, 4], [-4, 13], [14, 14], [34, 12], [48, 8], [54, 0]].map(([x, y]) => [x, y > 0 ? y * fat : y]);
  const bodyB = () => blob(ctx, furBlob(body, 1.1, 1, 3));
  fillPath(ctx, pal.coat, bodyB);
  softSpot(ctx, bodyB, 30, -12, 22, pal.rgb.sheen, 0.55);
  shadeGrad(ctx, light, bodyB, 0, 14, 0, -4, 0.45);
  rimLight(ctx, light, bodyB, 1.4, 1);
  ctx.restore();

  limb(ctx, light, P.legs[0], pal, legW, false, true);
  drawHead(ctx, s, light, pal, P);
  limb(ctx, light, P.legs[1], pal, armW, false, false);
  ctx.restore();
}

function limb(ctx, light, L, pal, w, far, hind) {
  const col = far ? pal.coatSh : pal.coat;
  drawLeg(ctx, light, L, col, w, { far, shade: 0.3, bulge: hind ? 2 : 1, capEnd: true, rim: false });
  // hand or foot: a small dark pad, fingers forward
  const p = L.paw;
  const len = hind ? 9 : 6.5;
  fillPath(ctx, far ? pal.palmSh : pal.palm, () => blob(ctx, [[p.x - 3, p.y - 2.5], [p.x + len * 0.6, p.y - 2.2], [p.x + len, p.y + 1.5], [p.x + len * 0.8, p.y + 3], [p.x - 3.5, p.y + 3]]));
}

function drawHead(ctx, s, light, pal, P) {
  const nod = s.spr.get('head');
  // the head sits forward of the shoulder; grooming, it looks down at the hand
  const hx = P.sho.x + lerp(14, 10, P.sit), hy = P.sho.y + lerp(-6, -4, P.sit);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(nod + P.sit * 0.32 + (P.sit > 0 ? Math.sin(s.t * 1.3) * 0.04 * P.sit : 0));
  ctx.scale(1.22, 1.22);
  // head space: origin at the middle of the head, facing +x with a small 3/4 turn

  // mane: a silver ruff all round, fluffy, darker at the back
  const ruff = () => blob(ctx, furBlob([[-12, -12], [0, -15], [10, -13], [16, -4], [17, 8], [10, 16], [-2, 17], [-12, 12], [-16, 2]], 2.6, 1, 2));
  fillPath(ctx, pal.mane, ruff);
  shadeGrad(ctx, light, ruff, -16, 0, 2, 0, 0.5);
  shadeGrad(ctx, light, ruff, 0, 18, 0, 4, 0.3);
  softSpot(ctx, ruff, 6, -8, 12, pal.rgb.maneHi, 0.6);
  rimLight(ctx, light, ruff, 1.2, 0.8);
  // black crown cap
  fillPath(ctx, pal.coat, () => blob(ctx, [[-8, -10], [2, -13], [10, -10], [8, -6], [0, -6], [-6, -5]]));

  // face: black, a short muzzle, turned a little towards us
  const face = () => blob(ctx, [[1, -6], [9, -7], [14, -2], [19, 3], [18, 8], [12, 10], [5, 8], [1, 3]]);
  fillPath(ctx, pal.face, face);
  softSpot(ctx, face, 15, 2, 6, pal.rgb.faceHi, 0.9);
  rimLight(ctx, light, face, 1, 0.8);
  // eyes: brown irises so they read on the black face; pale upper lids
  eye(ctx, 5.5, -2.2, 1.8, { blink: s.blink, iris: pal.iris, pupil: 0.55, dark: pal.eye, noSecond: true });
  eye(ctx, 11, -2.2, 2.2, { blink: s.blink, iris: pal.iris, pupil: 0.55, dark: pal.eye, noSecond: true });
  if (s.blink < 0.8) {
    ctx.fillStyle = pcss(pal, 'lid', 0.85);
    for (const [x, r] of [[5.5, 1.8], [11, 2.2]]) { ctx.beginPath(); ctx.ellipse(x, -2.2 - r * 0.55, r * 1.05, r * 0.5, 0, Math.PI, TAU); ctx.fill(); }
  }
  // nostrils and mouth line
  ctx.fillStyle = pal.eye;
  ctx.beginPath(); ctx.ellipse(17.6, 4.2, 0.9, 0.6, 0.4, 0, TAU); ctx.fill();
  ctx.restore();
}

export default spec;
