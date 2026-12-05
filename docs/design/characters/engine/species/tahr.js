// Nilgiri tahr (roamer). A stocky wild goat of the Eravikulam grasslands:
// dark chocolate coat, a pale silver saddle on the male's back, pale knee
// patches, short horns curving back in an arc. Walk, with a short bound at
// speed. Signature idle: lifts its head and looks up the slope.
import { createRuntime, stepRuntime, quadPose, idleAmt } from '../rig.js';
import { TAIL, EAR } from '../springs.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss } from '../shading.js';
import { clamp, TAU, lerpPt } from '../util.js';
import { chain, drawLeg } from './common.js';

const pawY = -4;
const spec = {
  id: 'tahr', name: 'Nilgiri tahr', role: 'roamer',
  blurb: 'Stocky wild goat of the high grasslands. Dark coat, a pale saddle, horns curved back.',
  palette: {
    coat: '#3d332d', sheen: '#7a604d', saddle: '#bdb6a8', belly: '#6a5f55', knee: '#c9c0ae',
    face: '#352c27', muzzle: '#5f5248', horn: '#4f4740', hornHi: '#7c7166', hoof: '#221c19', eye: '#130f0d', earIn: '#8a7466',
  },
  gait: { cycleLen: { walk: 58, trot: 92 }, speed: { walk: 34, trot: 80 } },
  duty: [0.62, 0.36], lift: [9, 16], bob: [1.1, 4], pitch: 1.2,
  gaitA: 'walk', gaitB: 'bound',
  slide: 0.18,
  legs: [
    { pivot: { x: -32, y: -48 }, l1: 22, l2: 23, bend: -1, x0: -33, pawY },
    { pivot: { x: 28, y: -48 }, l1: 21, l2: 24, bend: 1, x0: 30, pawY },
    { pivot: { x: -25, y: -48 }, l1: 22, l2: 23, bend: -1, x0: -24, pawY },
    { pivot: { x: 21, y: -48 }, l1: 21, l2: 24, bend: 1, x0: 21, pawY },
  ],
  springs: { tail: TAIL, ear: EAR, look: { k: 50, d: 7 } },
  idles: { lookup: { dur: 3.6, weight: 1 } },
  poses: {
    stand: { speed: 0 },
    walk: { speed: 34, psi: 0.15 },
    lookup: { speed: 0, idle: 'lookup', idleP: 0.5 },
  },
  walkPoses: ['walk'],
  create(opts) { return createRuntime(spec, opts); },
  update(s, dt, input = {}) {
    stepRuntime(s, spec, dt, input);
    const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
    const up = idleAmt(s, 'lookup', 0.2, 0.25);
    s.spr.step({
      look: up,
      ear: Math.cos(s.psi * TAU * 2) * 0.12 * go - up * 0.2,
      tail: Math.sin(s.psi * TAU * 2 + 1.2) * 0.2 * go + Math.sin(s.t * 1.7) * 0.1 * (1 - go),
    }, dt);
  },
  pose(s) { return quadPose(spec, s); },
  draw(ctx, s, light) { draw(ctx, s, light); },
};

function draw(ctx, s, light) {
  const pal = tintPalette('tahr', spec.palette, light);
  const P = quadPose(spec, s);
  const by = P.by;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, -2, -1, 66, 8);
  const legW = [20, 11, 8];
  for (const i of [2, 3]) leg(ctx, light, P.legs[i], pal, legW, true, i === 3);

  // tail: a short dark flag, up when alert
  const tw = s.spr.get('tail');
  fillPath(ctx, pal.face, () => taperedPath(ctx, chain({ x: -44, y: -76 + by }, -2.9, [5, 4.5], [0.5 + tw * 0.4, 0.4 + tw * 0.6]), [5.5, 4.6, 2.4], true, true));

  const body = [[44, -77], [20, -85], [-8, -86], [-32, -82], [-48, -70], [-50, -52], [-38, -41], [-6, -39], [22, -41], [38, -48], [48, -63]].map(([x, y]) => [x, y]);
  const bodyB = () => blob(ctx, body.map(([x, y]) => [x, y + by]));
  fillPath(ctx, pal.coat, bodyB);
  // the male's pale saddle over the loins
  clipFill(ctx, bodyB, pal.saddle, () => blob(ctx, [[14, -89 + by], [-6, -91 + by], [-30, -87 + by], [-41, -73 + by], [-26, -66 + by], [-4, -70 + by], [12, -77 + by]]), 0.95);
  softSpot(ctx, bodyB, 26, -74 + by, 22, pal.rgb.sheen, 0.45);
  shadeGrad(ctx, light, bodyB, 0, -39 + by, 0, -70 + by, 0.5);
  shadeGrad(ctx, light, bodyB, -50, 0, -26, 0, 0.3);
  rimLight(ctx, light, bodyB, 2.2, 1.1);

  for (const i of [0, 1]) leg(ctx, light, P.legs[i], pal, legW, false, i === 1);

  drawHead(ctx, s, light, pal, by, P.walkK);
  ctx.restore();
}

function leg(ctx, light, L, pal, w, far, fore) {
  const build = drawLeg(ctx, light, L, far ? pal.coatSh : pal.coat, w, { far, shade: 0.3, bulge: fore ? 1 : 2.5, capEnd: true });
  // pale patch over the knee (fore) or above the hoof (hind)
  void build;
  const p = L.paw;
  fillPath(ctx, far ? pal.hoofSh : pal.hoof, () => { ctx.moveTo(p.x - 3.6, p.y - 1.5); ctx.lineTo(p.x + 3, p.y - 2); ctx.quadraticCurveTo(p.x + 6.5, p.y + 2.5, p.x + 5.5, p.y + 4); ctx.lineTo(p.x - 4, p.y + 4); ctx.closePath(); });
}

function drawHead(ctx, s, light, pal, by, go) {
  const look = s.spr.get('look');
  const ear = s.spr.get('ear');
  const nod = Math.sin(s.psi * TAU * 2 + 0.7) * 0.05 * go;
  // neck: rises from the chest; looking up tips it back
  const nb = { x: 34, y: -64 + by };
  const nAng = -1.0 - look * 0.32 + nod;
  const nt = { x: nb.x + Math.cos(nAng) * 30, y: nb.y + Math.sin(nAng) * 30 };
  const neck = () => taperedPath(ctx, [{ x: nb.x - 6, y: nb.y + 6 }, nb, lerpPt(nb, nt, 0.5), nt], [30, 27, 21, 17], true, true);
  fillPath(ctx, pal.coat, neck);
  softSpot(ctx, neck, nt.x - 2, nt.y + 4, 16, pal.rgb.sheen, 0.35);
  shadeGrad(ctx, light, neck, nb.x - 4, nb.y + 10, nb.x + 10, nb.y - 10, 0.35);
  rimLight(ctx, light, neck, 2, 1.1);

  ctx.save();
  ctx.translate(nt.x, nt.y);
  ctx.rotate(0.15 - look * 0.62 + nod * 0.5);
  ctx.scale(1.16, 1.16);
  // head space: origin at the poll

  horn(ctx, pal, true, { x: -1, y: -5 });
  fillPath(ctx, pal.faceSh, () => ctx.ellipse(-5, -3, 8, 3, -0.3 + ear, 0, TAU)); // far ear

  const head = [[-6, -6], [4, -9], [14, -6], [24, 2], [30, 9], [29, 14], [22, 15], [10, 10], [0, 8], [-6, 3]];
  const headB = () => blob(ctx, head);
  fillPath(ctx, pal.face, headB);
  clipFill(ctx, headB, pal.muzzle, () => blob(ctx, [[18, 4], [32, 8], [30, 18], [18, 16]]), 0.85);
  shadeGrad(ctx, light, headB, 10, 16, 14, 2, 0.35);
  fillPath(ctx, pal.hoof, () => ctx.ellipse(28.5, 10, 1.4, 1, 0.5, 0, TAU));
  rimLight(ctx, light, headB, 1.6, 1.1);

  // near ear: short, pointed, held out sideways
  ctx.save(); ctx.translate(0, -2); ctx.rotate(0.3 + ear);
  const earB = () => blob(ctx, [[1, -2], [-10, -4], [-15, 0], [-9, 3], [1, 2]]);
  fillPath(ctx, pal.face, earB);
  clipFill(ctx, earB, pal.earIn, () => ctx.ellipse(-8, 0, 4.5, 1.4, 0, 0, TAU), 0.7);
  ctx.restore();

  horn(ctx, pal, false, { x: 2, y: -7 });
  eye(ctx, 12, -1, 2.6, { blink: s.blink, dark: pal.eye, lid: pcss(pal, 'sheen', 0.55) });
  ctx.restore();
}

// Horns: up and back in an arc, ridged, a pale edge where the light falls.
function horn(ctx, pal, far, b) {
  const pts = chain(b, -2.05, [6.5, 6.5, 6.5, 6], [0, -0.36, -0.42, -0.42]);
  const build = () => taperedPath(ctx, pts, [6.2, 5.6, 4.6, 3.3, 1.4], true, true);
  fillPath(ctx, far ? pal.hornSh : pal.horn, build);
  if (!far) {
    ctx.save(); ctx.beginPath(); build(); ctx.clip();
    ctx.strokeStyle = pcss(pal, 'hornHi', 0.6); ctx.lineWidth = 0.9;
    for (let i = 1; i < 4; i++) { const p = pts[i]; ctx.beginPath(); ctx.arc(p.x + 2, p.y + 2, 3.6, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
}

export default spec;
