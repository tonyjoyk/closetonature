// Gaur (roamer). A huge dark wild bovine: a ridge running back from the
// shoulder hump, white "stockings" on the lower legs, a pale forehead between
// pale curved horns, a dewlap. Heavy walk with the head carried low.
// Signature idle: a head toss.
import { createRuntime, stepRuntime, quadPose, idleAmt, idleP } from '../rig.js';
import { TAIL, EAR } from '../springs.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss } from '../shading.js';
import { clamp, TAU, smooth } from '../util.js';
import { chain, drawLeg } from './common.js';

const pawY = -5;
const spec = {
  id: 'gaur', name: 'Gaur', role: 'roamer',
  blurb: 'The Indian bison: dark and massive, with white stockings and a ridge along its back.',
  palette: {
    coat: '#2f2622', sheen: '#6a4630', belly: '#241d1a', stocking: '#ece6d6', hoof: '#26211e',
    horn: '#c9c08e', hornTip: '#2a2420', boss: '#8f897c', muzzle: '#8a857c', nose: '#1d1917', eye: '#120e0c', ear: '#3a2f29', earIn: '#6b5446',
  },
  gait: { cycleLen: { walk: 70, trot: 96 }, speed: { walk: 36, trot: 70 } },
  duty: [0.66, 0.52], lift: [10, 14], bob: [1.3, 2.4], pitch: 0.8,
  slide: 0.25, straight: 0.55,
  legs: [
    { pivot: { x: -56, y: -66 }, l1: 30, l2: 34, bend: 1, x0: -54, pawY },
    { pivot: { x: 40, y: -66 }, l1: 30, l2: 34, bend: 1, x0: 42, pawY },
    { pivot: { x: -48, y: -66 }, l1: 30, l2: 34, bend: 1, x0: -45, pawY },
    { pivot: { x: 32, y: -66 }, l1: 30, l2: 34, bend: 1, x0: 31, pawY },
  ],
  springs: { tail: TAIL, ear: EAR, head: { k: 90, d: 8 } },
  idles: { toss: { dur: 2.6, weight: 1 } },
  poses: {
    stand: { speed: 0 },
    walk: { speed: 36, psi: 0.15 },
    toss: { speed: 0, idle: 'toss', idleP: 0.3 },
  },
  walkPoses: ['walk'],
  create(opts) { return createRuntime(spec, opts); },
  update(s, dt, input = {}) {
    stepRuntime(s, spec, dt, input);
    const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
    const ip = idleP(s, 'toss');
    // the toss: a quick lift and shake of the head, then settling back
    const toss = ip >= 0 ? (ip < 0.25 ? smooth(ip / 0.25) : ip < 0.45 ? 1 - 0.6 * smooth((ip - 0.25) / 0.2) : 0.4 * (1 - smooth((ip - 0.45) / 0.55))) : 0;
    s.spr.step({
      head: toss * 0.75 - go * 0.12 + Math.sin(s.psi * TAU * 2 + 0.4) * 0.035 * go,
      ear: Math.cos(s.psi * TAU * 2) * 0.1 * go + (ip >= 0 ? Math.sin(ip * TAU * 3) * 0.3 : 0),
      tail: Math.sin(s.psi * TAU + 1.2) * 0.25 * go + Math.sin(s.t * 1.1) * 0.18 * (1 - go),
    }, dt);
  },
  pose(s) { return quadPose(spec, s); },
  draw(ctx, s, light) { draw(ctx, s, light); },
};

function draw(ctx, s, light) {
  const pal = tintPalette('gaur', spec.palette, light);
  const P = quadPose(spec, s);
  const by = P.by;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, -6, -1, 100, 11);
  const legW = [24, 15, 12];
  for (const i of [2, 3]) leg(ctx, light, P.legs[i], pal, legW, true);

  // body: hump over the shoulders, a ridge back to the mid-back, then the rump
  const body = [
    [64, -96], [52, -122], [32, -134], [8, -130], [-14, -116], [-38, -108], [-60, -104], [-76, -90], [-79, -68], [-66, -54], [-30, -51], [10, -51], [42, -55], [60, -62], [70, -78],
  ];
  const bodyB = () => blob(ctx, body.map(([x, y]) => [x, y + by]));
  fillPath(ctx, pal.coat, bodyB);
  // reddish-brown sheen where the light catches the hump and the haunch
  softSpot(ctx, bodyB, 26, -120 + by, 44, pal.rgb.sheen, 0.55);
  softSpot(ctx, bodyB, -62, -88 + by, 30, pal.rgb.sheen, 0.3);
  shadeGrad(ctx, light, bodyB, 0, -46 + by, 0, -86 + by, 0.5);
  rimLight(ctx, light, bodyB, 2.8, 1.25);
  // the dorsal ridge: a lighter crest line on the top of the back
  ctx.save(); ctx.beginPath(); bodyB(); ctx.clip();
  ctx.strokeStyle = pcss(pal, 'sheen', 0.45); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(50, -122 + by); ctx.quadraticCurveTo(20, -138 + by, -16, -116 + by); ctx.stroke();
  ctx.restore();

  // tail: thin, to the hocks, black tuft
  const tw = s.spr.get('tail');
  const tp = chain({ x: -75, y: -92 + by }, 1.85, [16, 16, 14], [0.1 + tw * 0.3, -0.1 + tw * 0.4, tw * 0.5]);
  fillPath(ctx, pal.belly, () => taperedPath(ctx, tp, [5, 3.4, 2.6, 2], true, true));
  const tt = tp[3];
  fillPath(ctx, pal.hoof, () => ctx.ellipse(tt.x, tt.y + 3, 2.6, 6, 0.2 + tw * 0.4, 0, TAU));

  for (const i of [0, 1]) leg(ctx, light, P.legs[i], pal, legW, false);

  // dewlap and chest, in front of the near foreleg's top
  const dew = () => blob(ctx, [[48, -78 + by], [66, -86 + by], [72, -70 + by], [62, -52 + by], [48, -50 + by]]);
  fillPath(ctx, pal.coat, dew);
  shadeGrad(ctx, light, dew, 0, -50 + by, 0, -72 + by, 0.45);

  drawHead(ctx, s, light, pal, by, P.walkK);
  ctx.restore();
}

function leg(ctx, light, L, pal, w, far) {
  const col = far ? pal.coatSh : pal.coat;
  const build = drawLeg(ctx, light, L, col, w, { far, capEnd: true, shade: 0.3, bulge: 2.5 });
  // white stockings from the knee down
  const top = L.knee.y + 7;
  clipFill(ctx, build, far ? pal.stockingSh : pal.stocking, () => ctx.rect(L.paw.x - 30, top, 60, 60));
  if (!far) {
    ctx.save(); ctx.beginPath(); build(); ctx.clip();
    shadeGrad(ctx, light, () => ctx.rect(L.paw.x - 30, top, 60, 60), L.paw.x - 7, 0, L.paw.x + 4, 0, 0.3);
    ctx.restore();
  }
  // hoof: small, split, dark
  const p = L.paw;
  const hoof = () => { ctx.moveTo(p.x - 5.5, p.y - 1); ctx.lineTo(p.x + 5, p.y - 1.5); ctx.quadraticCurveTo(p.x + 9, p.y + 3.5, p.x + 8, p.y + 5); ctx.lineTo(p.x - 6, p.y + 5); ctx.closePath(); };
  fillPath(ctx, far ? pal.hoofSh : pal.hoof, hoof);
}

function drawHead(ctx, s, light, pal, by, go) {
  const toss = s.spr.get('head');
  const ear = s.spr.get('ear');
  ctx.save();
  ctx.translate(64, -94 + by * 0.6 + Math.sin(s.psi * TAU * 2 + 1) * 0.8 * go);
  ctx.rotate(-toss * 0.55);
  ctx.scale(1.24, 1.24);
  // head space: origin at the poll / neck hinge; the face hangs down-forward

  // far horn, behind
  horn(ctx, pal, true, { x: 9, y: -9 });
  // far ear sliver
  fillPath(ctx, pal.earSh, () => ctx.ellipse(4, -2, 11, 5, -0.5 + ear, 0, TAU));

  const head = [[-6, -12], [8, -16], [22, -14], [32, -4], [42, 14], [48, 28], [46, 36], [36, 40], [26, 34], [14, 22], [0, 12], [-8, 0]];
  const headB = () => blob(ctx, head);
  fillPath(ctx, pal.coat, headB);
  softSpot(ctx, headB, 18, -8, 18, pal.rgb.sheen, 0.4);
  shadeGrad(ctx, light, headB, 10, 36, 24, 12, 0.4);
  // the pale "boss" on the forehead, between the horns
  clipFill(ctx, headB, pal.boss, () => blob(ctx, [[2, -19], [20, -19], [26, -10], [18, -6], [6, -8]]), 0.85);
  // pale grey muzzle
  clipFill(ctx, headB, pal.muzzle, () => blob(ctx, [[38, 24], [50, 26], [50, 42], [36, 44], [33, 34]]), 0.9);
  fillPath(ctx, pal.nose, () => ctx.ellipse(45, 30, 2.4, 1.6, 0.6, 0, TAU));
  rimLight(ctx, light, headB, 2, 1.2);

  // near ear: sticks out sideways below the horn, pale inside
  ctx.save();
  ctx.translate(6, 0); ctx.rotate(0.35 + ear);
  const earB = () => blob(ctx, [[0, -4], [-14, -6], [-22, -1], [-14, 5], [0, 4]]);
  fillPath(ctx, pal.ear, earB);
  clipFill(ctx, earB, pal.earIn, () => ctx.ellipse(-12, 0, 7, 2.4, 0, 0, TAU), 0.8);
  ctx.restore();

  horn(ctx, pal, false, { x: 12, y: -12 });
  // eye, set in a soft pale ring of the boss
  eye(ctx, 26, 4, 3.1, { blink: s.blink, dark: pal.eye, lid: pcss(pal, 'sheen', 0.6) });
  ctx.restore();
}

// Horns rise up and out, then curve forward and in, pale with dark tips.
function horn(ctx, pal, far, b) {
  const pts = chain(b, -1.7, [7, 7, 6.5, 5.5], [0, 0.5, 0.6, 0.55]);
  const w = [6.5, 5.6, 4.4, 3, 1.3];
  const build = () => taperedPath(ctx, pts, w, true, true);
  fillPath(ctx, far ? pal.hornSh : pal.horn, build);
  clipFill(ctx, build, far ? pal.hornTipSh : pal.hornTip, () => ctx.arc(pts[4].x, pts[4].y, 6.5, 0, TAU));
  if (!far) {
    ctx.save(); ctx.beginPath(); build(); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
    for (let i = 1; i < 3; i++) { const p = pts[i]; ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
}

export default spec;
