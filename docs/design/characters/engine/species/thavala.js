// Thavala (guide; Malayalam for frog). A friendly green frog: big golden eyes
// with a catch-light, a pale throat that breathes, folded hind legs.
// Poses: sitting, hopping (mid-air), sleeping, and peeking over an edge.
// Moves by hopping (rig.hopPose: the frog stops and goes; feet never slide).
import { createRuntime, stepRuntime, hopPose, idleP } from '../rig.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss } from '../shading.js';
import { clamp, TAU, lerp, lerpPt, smooth } from '../util.js';

const spec = {
  id: 'thavala', name: 'Thavala', ml: 'തവള', meaning: 'frog', role: 'guide',
  blurb: 'Patient and calm. Waits with you while the map gets ready.',
  palette: {
    green: '#6ea24a', dark: '#4b7d33', spot: '#3f6c2b', belly: '#ebe6b6', throat: '#f3efcc', iris: '#d9a43a',
    eye: '#16120c', mouth: '#2f4a22', toe: '#7fb058', lid: '#5f9440',
  },
  gait: { cycleLen: { walk: 70, trot: 70 }, speed: { walk: 40, trot: 40 } },
  ground: 0.5, hopH: 30,
  idles: { hop: { dur: 1.3, weight: 1 } },
  poses: {
    sit: { speed: 0 },
    hop: { speed: 40, psi: 0.66 },
    sleep: { speed: 0, pose: 'sleep' },
    peek: { speed: 0, pose: 'peek' },
  },
  walkPoses: ['hop'],
  create(opts) { return createRuntime(spec, { ...opts, mode: 'hop' }); },
  update(s, dt, input = {}) { stepRuntime(s, spec, dt, input); },
  pose(s) { return frogHop(spec, s); },
  draw(ctx, s, light) {
    const pal = tintPalette(spec.id, spec.palette, light);
    if (s.pose === 'peek') return drawPeek(ctx, s, light, pal);
    drawFrog(ctx, s, light, pal, s.pose === 'sleep');
  },
};

// The hop, or a hop in place while the 'hop' idle plays.
export function frogHop(sp, s) {
  const ip = idleP(s, 'hop');
  if (ip >= 0 && s.speed < 1) {
    const G = sp.ground ?? 0.5;
    const fake = { ...s, psi: ip < 0.35 ? (ip / 0.35) * G : G + ((ip - 0.35) / 0.65) * (1 - G), speed: sp.gait.speed.walk };
    const h = hopPose({ ...sp, hopH: (sp.hopH ?? 30) * 0.5 }, fake);
    return { ...h, dx: 0 };
  }
  return hopPose(sp, s);
}

// A sitting frog, folded, or stretched by a hop. Shared with the purple frog.
function drawFrog(ctx, s, light, pal, asleep) {
  const h = frogHop(spec, s);
  const breathe = s.speed > 1 ? 0.5 + 0.5 * Math.sin(s.psi * TAU) : Math.sin(s.t * (asleep ? 1.6 : 2.6)) * 0.5 + 0.5;
  const ext = smooth(h.stretch);
  const sq = asleep ? 1 : 0;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, h.dx - 2, -1, 40 - h.air * 10, 6, 1 - h.air * 0.5);
  // body pivot near the hip; it pitches up on take-off and down on landing
  const pitch = -0.45 * ext + h.crouch * 0.08 + sq * 0.06;
  ctx.translate(h.dx, h.dy + h.crouch * 4 + sq * 4);
  ctx.translate(-14, -14); ctx.rotate(pitch); ctx.translate(14, 14);

  // far legs (shade)
  hindLeg(ctx, light, pal, ext, true, h.crouch);
  foreLeg(ctx, light, pal, ext, true, h.air);

  // body: high at the head, sloping to a rounded rump
  const body = [[30, -50], [44, -42], [48, -36], [42, -29], [32, -23], [24, -14], [8, -8], [-14, -9], [-26, -16], [-26, -28], [-14, -38], [8, -47]];
  const bodyB = () => blob(ctx, body.map(([x, y]) => [x, asleep ? y * 0.86 : y]));
  fillPath(ctx, pal.green, bodyB);
  // darker back with soft spots, pale belly
  softSpot(ctx, bodyB, -10, -38, 26, pal.rgb.dark, 0.55);
  ctx.save(); ctx.beginPath(); bodyB(); ctx.clip();
  ctx.fillStyle = pcss(pal, 'spot', 0.55);
  for (const [x, y, r] of [[-12, -30, 3.4], [0, -38, 2.8], [-20, -22, 2.4], [12, -42, 2.2], [-4, -26, 2]]) { ctx.beginPath(); ctx.ellipse(x, asleep ? y * 0.86 : y, r * 1.3, r, -0.3, 0, TAU); ctx.fill(); }
  ctx.restore();
  clipFill(ctx, bodyB, pal.belly, () => blob(ctx, [[40, -30], [28, -22], [10, -10], [-16, -6], [6, -2], [34, -14]]));
  // the throat swells and relaxes as it breathes
  const th = 1 + breathe * 0.18;
  clipFill(ctx, bodyB, pal.throat, () => ctx.ellipse(36, -27, 8 * th, 4.5 * th, -0.4, 0, TAU), 0.9);
  if (!asleep) fillPath(ctx, pal.throat, () => ctx.ellipse(35, -25.5 + breathe * 0.6, 6 * th, 3.4 * th * (0.6 + breathe * 0.5), -0.35, 0, TAU));
  shadeGrad(ctx, light, bodyB, 0, -6, 0, -22, 0.4);
  shadeGrad(ctx, light, bodyB, -28, 0, -10, 0, 0.3);
  rimLight(ctx, light, bodyB, 1.8, 1.1);
  // a gentle smile from the snout back under the eye
  ctx.strokeStyle = pcss(pal, 'mouth', 0.75); ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(47, -36 * (asleep ? 0.86 : 1)); ctx.quadraticCurveTo(40, -31 * (asleep ? 0.86 : 1), 30, -33 * (asleep ? 0.86 : 1)); ctx.stroke();
  // nostril
  fillPath(ctx, pal.mouth, () => ctx.ellipse(44, -43 * (asleep ? 0.86 : 1), 0.9, 0.6, 0, 0, TAU));

  hindLeg(ctx, light, pal, ext, false, h.crouch);
  foreLeg(ctx, light, pal, ext, false, h.air);

  // eyes: far one peeks over the head (a small 3/4 turn), near one bulges on top
  const ey = asleep ? -42.5 : -48.5;
  eyeBulge(ctx, light, pal, 33.5, ey - 2.5, 6.2, true, s.blink, asleep);
  eyeBulge(ctx, light, pal, 28, ey, 7.6, false, s.blink, asleep);
  ctx.restore();
}

function eyeBulge(ctx, light, pal, x, y, r, far, blink, asleep) {
  const B = () => ctx.arc(x, y, r, 0, TAU);
  fillPath(ctx, far ? pal.greenSh : pal.green, B);
  if (!far) { shadeGrad(ctx, light, B, x, y + r, x, y, 0.3); rimLight(ctx, light, B, 1.4, 1.1); }
  if (asleep) {
    // closed: a lid over the eye and a soft lash line
    fillPath(ctx, far ? pal.lidSh : pal.lid, () => ctx.arc(x + 0.6, y + 0.6, r * 0.72, 0, TAU));
    ctx.strokeStyle = pcss(pal, 'mouth', 0.85); ctx.lineWidth = r * 0.16;
    ctx.beginPath(); ctx.moveTo(x - r * 0.55, y + r * 0.1); ctx.quadraticCurveTo(x + 0.6, y + r * 0.55, x + r * 0.7, y + r * 0.05); ctx.stroke();
    return;
  }
  eye(ctx, x + 0.8, y + 0.4, r * 0.7, { blink, iris: far ? pal.irisSh : pal.iris, pupil: 0.62, pupilY: 0.5, dark: pal.eye, look: 1 });
}

function hindLeg(ctx, light, pal, ext, far, crouch) {
  // folded: thigh forward along the side, shin back, long foot flat forward.
  // stretched: the whole leg reaches back (push-off and flight).
  const H = { x: -16, y: -16 };
  const K = lerpPt({ x: 10 - crouch * 2, y: -20 + crouch * 2 }, { x: -34, y: -10 }, ext);
  const A = lerpPt({ x: -12, y: -6 }, { x: -56, y: -2 }, ext);
  const T = lerpPt({ x: 16, y: -2 }, { x: -76, y: 2 }, ext);
  const o = far ? { x: 6, y: -3 } : { x: 0, y: 0 };
  const sh = (p) => ({ x: p.x + o.x, y: p.y + o.y });
  const col = far ? pal.greenSh : pal.green;
  const thigh = () => taperedPath(ctx, [sh(H), lerpPt(sh(H), sh(K), 0.5), sh(K)], [20, 18, 10], true, true);
  const shin = () => taperedPath(ctx, [sh(K), lerpPt(sh(K), sh(A), 0.5), sh(A)], [10, 9, 6], true, true);
  const foot = () => taperedPath(ctx, [sh(A), lerpPt(sh(A), sh(T), 0.5), sh(T)], [6, 5, 3], true, true);
  for (const b of [foot, shin, thigh]) fillPath(ctx, col, b);
  // webbed toes
  const ta = Math.atan2(T.y - A.y, T.x - A.x);
  ctx.fillStyle = far ? pal.toeSh : pal.toe;
  for (const d of [-0.35, 0, 0.35]) { const a = ta + d; ctx.beginPath(); ctx.ellipse(sh(T).x + Math.cos(a) * 3, sh(T).y + Math.sin(a) * 3 - 0.5, 3, 1.4, a, 0, TAU); ctx.fill(); }
  if (!far) {
    shadeGrad(ctx, light, thigh, 0, sh(K).y + 8, 0, sh(K).y - 8, 0.35);
    softSpot(ctx, thigh, (H.x + K.x) / 2, (H.y + K.y) / 2 - 4, 8, pal.rgb.dark, 0.4);
    rimLight(ctx, light, thigh, 1.5, 1);
  }
}

function foreLeg(ctx, light, pal, ext, far, air) {
  const S = { x: 24, y: -24 };
  const W = lerpPt({ x: 27, y: -2 }, { x: 40, y: -8 }, Math.max(ext, air * 0.6));
  const o = far ? { x: 5, y: -1 } : { x: 0, y: 0 };
  const a = { x: S.x + o.x, y: S.y + o.y }, b = { x: W.x + o.x, y: W.y + o.y };
  const col = far ? pal.greenSh : pal.green;
  const arm = () => taperedPath(ctx, [a, { x: (a.x + b.x) / 2 + 1.5, y: (a.y + b.y) / 2 }, b], [8, 6, 4.5], true, true);
  fillPath(ctx, col, arm);
  ctx.fillStyle = far ? pal.toeSh : pal.toe;
  for (const d of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(b.x + 2 + d * 3, b.y + 0.6, 2.2, 1.2, d * 0.6, 0, TAU); ctx.fill(); }
  if (!far) shadeGrad(ctx, light, arm, a.x - 4, 0, a.x + 3, 0, 0.3);
}

// Peeking over an edge (the edge is y = 0): seen from the front, just the top
// of the head, both eyes and the fingers holding on.
function drawPeek(ctx, s, light, pal) {
  const rise = Math.sin(s.t * 1.4) * 0.6;
  ctx.save();
  ctx.translate(0, rise);
  ctx.save(); ctx.beginPath(); ctx.rect(-80, -80, 160, 80); ctx.clip();
  const head = () => blob(ctx, [[-26, 4], [-28, -8], [-18, -16], [0, -18], [18, -16], [28, -8], [26, 4]]);
  fillPath(ctx, pal.green, head);
  softSpot(ctx, head, 0, -18, 18, pal.rgb.dark, 0.4);
  shadeGrad(ctx, light, head, 0, 4, 0, -8, 0.35);
  rimLight(ctx, light, head, 1.6, 1);
  for (const x of [-13, 13]) {
    const B = () => ctx.arc(x, -17, 9, 0, TAU);
    fillPath(ctx, pal.green, B);
    shadeGrad(ctx, light, B, x, -8, x, -17, 0.3);
    rimLight(ctx, light, B, 1.4, 1);
    eye(ctx, x + (x < 0 ? 0.6 : -0.6), -16.5, 5.8, { blink: s.blink, iris: pal.iris, pupil: 0.6, pupilY: 0.48, dark: pal.eye });
  }
  // nostrils
  fillPath(ctx, pal.mouth, () => { ctx.ellipse(-3, -3, 0.9, 0.6, 0, 0, TAU); ctx.ellipse(3, -3, 0.9, 0.6, 0, 0, TAU); });
  ctx.restore();
  // fingers over the edge
  for (const x of [-21, 21]) {
    ctx.fillStyle = pal.toe;
    for (const d of [-3.4, 0, 3.4]) { ctx.beginPath(); ctx.ellipse(x + d, 0.6, 1.9, 3, 0, 0, TAU); ctx.fill(); }
    fillPath(ctx, pal.green, () => ctx.ellipse(x, -2.5, 6.4, 3.2, 0, 0, TAU));
  }
  ctx.restore();
}

export default spec;
