// Indian peafowl (roamer, a peacock). Blue neck and breast, a fan-shaped
// crest, white stripes round the eye, barred wings with chestnut flight
// feathers, and a long green train folded while it walks. Walks with a
// forward head-bob (the head holds still in the world, then thrusts).
// Signature idles: a head bob while standing, and a rare full tail fan.
import { createRuntime, stepRuntime, birdWalkPose, idleAmt, idleP } from '../rig.js';
import { SOFT, CREST } from '../springs.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss } from '../shading.js';
import { clamp, TAU, lerp, smooth } from '../util.js';
import { birdLeg, chain } from './common.js';

const spec = {
  id: 'peafowl', name: 'Indian peafowl', role: 'roamer',
  blurb: 'The peacock: a blue neck, a crest of tiny fans, and a train of eyes it folds away to walk.',
  palette: {
    blue: '#1f4f9e', blueHi: '#4a8fd6', blueDk: '#163a78', back: '#3f6a43', backHi: '#7fa35a',
    buff: '#b79d6e', bar: '#5b4a32', chestnut: '#a3532b', train: '#45703c', trainHi: '#8fae55',
    ring: '#b58f3e', ocellusMid: '#2f8f84', ocellus: '#1a2f6e', white: '#f4f1e8', leg: '#8a7c6c', bill: '#c9bfae', eye: '#140f0f', belly: '#1b2a3a',
  },
  gait: { cycleLen: { walk: 50, trot: 50 }, speed: { walk: 28, trot: 28 } },
  duty: [0.62], lift: [9], bob: [1.4], headHold: 0.55,
  legs: [
    { pivot: { x: 2, y: -40 }, l1: 20, l2: 21, x0: 4, pawY: -2 },
    { pivot: { x: -2, y: -40 }, l1: 20, l2: 21, x0: 0, pawY: -2 },
  ],
  springs: { train: SOFT, crest: CREST, fan: { k: 10, d: 5 } },
  idles: { bob: { dur: 2.4, weight: 3 }, fan: { dur: 7, weight: 0.5 } },
  poses: {
    stand: { speed: 0 },
    walk: { speed: 28, psi: 0.2 },
    fan: { speed: 0, idle: 'fan', idleP: 0.5 },
  },
  walkPoses: ['walk'],
  create(opts) { return createRuntime(spec, opts); },
  update(s, dt, input = {}) {
    stepRuntime(s, spec, dt, input);
    const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
    const P = birdWalkPose(spec, s);
    s.spr.step({
      train: Math.sin(s.psi * TAU * 2) * 0.03 * go + P.head * 0.002,
      crest: -(P.head - (s.lastHead ?? P.head)) * 0.25,
      fan: idleAmt(s, 'fan', 0.22, 0.2),
    }, dt);
    s.lastHead = P.head;
  },
  pose(s) { return birdWalkPose(spec, s); },
  draw(ctx, s, light) { draw(ctx, s, light); },
};

function draw(ctx, s, light) {
  const pal = tintPalette('peafowl', spec.palette, light);
  const P = birdWalkPose(spec, s);
  const by = P.by;
  const fan = smooth(clamp(s.spr.get('fan'), 0, 1));
  // standing head bob (idle): little pecking nods
  const ip = idleP(s, 'bob');
  const nod = ip >= 0 ? Math.max(0, Math.sin(ip * TAU * 3)) * (1 - ip) * 6 : 0;
  const hx = P.head;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, -40 + fan * 30, -1, 76 - fan * 20, 8);

  birdLeg(ctx, P.legs[1], pal.legSh, [5, 3.2], 8, P.legs[1].curl);

  // the fan: a full wheel of feathers behind the body, raised by `fan`
  if (fan > 0.02) drawFan(ctx, light, pal, fan, by);
  // the folded train: long, trailing behind, covered in eyes
  if (fan < 0.6) {
    ctx.save(); ctx.globalAlpha = 1 - smooth(clamp(fan / 0.6, 0, 1));
    drawTrain(ctx, light, pal, s, by);
    ctx.restore();
  }

  // body: blue breast, bronze-green back
  ctx.save(); ctx.translate(0, by);
  const body = [[24, -66], [8, -74], [-16, -70], [-36, -60], [-34, -48], [-14, -40], [8, -42], [22, -50], [27, -58]];
  const bodyB = () => blob(ctx, body);
  fillPath(ctx, pal.back, bodyB);
  clipFill(ctx, bodyB, pal.blue, () => blob(ctx, [[30, -70], [14, -72], [6, -60], [4, -40], [30, -40]]));
  clipFill(ctx, bodyB, pal.belly, () => blob(ctx, [[-20, -42], [0, -46], [10, -36], [-20, -34]]), 0.8);
  softSpot(ctx, bodyB, -10, -70, 18, pal.rgb.backHi, 0.5);
  shadeGrad(ctx, light, bodyB, 0, -40, 0, -58, 0.4);
  rimLight(ctx, light, bodyB, 1.6, 1);
  ctx.restore();

  birdLeg(ctx, P.legs[0], pal.leg, [5, 3.2], 8, P.legs[0].curl);

  // folded wing: barred buff, chestnut flight feathers at the back
  ctx.save(); ctx.translate(0, by);
  const wing = () => blob(ctx, [[16, -62], [0, -70], [-22, -65], [-38, -54], [-24, -47], [-2, -49], [12, -53]]);
  fillPath(ctx, pal.buff, wing);
  ctx.save(); ctx.beginPath(); wing(); ctx.clip();
  ctx.strokeStyle = pcss(pal, 'bar', 0.75); ctx.lineWidth = 1.5;
  for (let x = 12; x > -24; x -= 4.2) { ctx.beginPath(); ctx.moveTo(x, -72); ctx.quadraticCurveTo(x - 4, -62, x - 2, -48); ctx.stroke(); }
  ctx.fillStyle = pal.chestnut; ctx.beginPath(); blob(ctx, [[-16, -60], [-42, -56], [-26, -46], [-10, -50]]); ctx.fill();
  ctx.restore();
  shadeGrad(ctx, light, wing, 0, -47, 0, -60, 0.35);
  rimLight(ctx, light, wing, 1.3, 0.9);
  ctx.restore();

  drawNeckHead(ctx, s, light, pal, by, hx, nod);
  ctx.restore();
}

function ocellus(ctx, pal, x, y, r, a = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = pal.ring; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25, r, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.ocellusMid; ctx.beginPath(); ctx.ellipse(0.1 * r, 0, r * 0.85, r * 0.7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.ocellus; ctx.beginPath(); ctx.ellipse(0.25 * r, 0, r * 0.5, r * 0.42, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawTrain(ctx, light, pal, s, by) {
  const sw = s.spr.get('train');
  const base = { x: -30, y: -58 + by };
  const pts = chain(base, 2.86 + sw, [26, 26, 26, 26, 24], [0, -0.04, -0.06, -0.06, -0.05]);
  const tb = () => taperedPath(ctx, pts, [22, 26, 24, 20, 13, 5], true, true);
  fillPath(ctx, pal.train, tb);
  ctx.save(); ctx.beginPath(); tb(); ctx.clip();
  // rows of eyes along the train, a little smaller towards the tip
  for (let i = 0; i < 5; i++) {
    const a = pts[i], b = pts[i + 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (const f of [0.3, 0.8]) {
      const c = { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) };
      const r = 3.3 - i * 0.35;
      for (const off of i < 3 ? [-6, 2] : [-2]) {
        ocellus(ctx, pal, c.x + Math.sin(ang) * off, c.y - Math.cos(ang) * off, r, ang + Math.PI);
      }
    }
  }
  ctx.restore();
  shadeGrad(ctx, light, tb, 0, pts[2].y + 12, 0, pts[2].y - 6, 0.4);
  softSpot(ctx, tb, pts[1].x, pts[1].y - 6, 20, pal.rgb.trainHi, 0.35);
  rimLight(ctx, light, tb, 1.5, 0.9);
}

function drawFan(ctx, light, pal, f, by) {
  const c = { x: -22 + f * 4, y: -62 + by };
  const n = 25;
  const R = 112 * (0.5 + 0.5 * f);
  ctx.save();
  // feathers fan out from the folded direction (back) to a wheel
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const fanA = lerp(-Math.PI * 0.98, -Math.PI * 0.02, u) + (layer ? (0.5 / n) * Math.PI : 0);
      const a = lerp(3.0, fanA, f);
      const len = R * (layer ? 0.78 : 1) * (0.92 + 0.08 * Math.sin(u * Math.PI));
      const tip = { x: c.x + Math.cos(a) * len, y: c.y + Math.sin(a) * len };
      ctx.fillStyle = layer ? pal.train : pal.trainSh;
      ctx.beginPath(); taperedPath(ctx, [c, { x: c.x + Math.cos(a) * len * 0.6, y: c.y + Math.sin(a) * len * 0.6 }, tip], [2, 9, 13], false, true); ctx.fill();
      ocellus(ctx, pal, c.x + Math.cos(a) * len * 0.9, c.y + Math.sin(a) * len * 0.9, layer ? 3.6 : 4.4, a);
    }
  }
  // soft centre glow and shading at the base
  const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
  g.addColorStop(0, pcss(pal, 'blueDk', 0.6)); g.addColorStop(0.35, pcss(pal, 'blueDk', 0)); g.addColorStop(1, pcss(pal, 'blueDk', 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, R, Math.PI, TAU); ctx.fill();
  ctx.restore();
}

function drawNeckHead(ctx, s, light, pal, by, hx, nod) {
  const crest = s.spr.get('crest');
  const nb = { x: 18, y: -62 + by };
  const hc = { x: 31 + hx, y: -103 + by * 0.5 + nod };
  const mid = { x: (nb.x + hc.x) / 2 + 4, y: (nb.y + hc.y) / 2 + 2 };
  const neck = () => taperedPath(ctx, [nb, mid, { x: hc.x - 2, y: hc.y + 4 }], [18, 11, 9], true, true);
  fillPath(ctx, pal.blue, neck);
  softSpot(ctx, neck, mid.x + 2, mid.y - 4, 10, pal.rgb.blueHi, 0.7);
  shadeGrad(ctx, light, neck, nb.x - 8, 0, nb.x + 4, 0, 0.3);
  rimLight(ctx, light, neck, 1.3, 1);

  ctx.save();
  ctx.translate(hc.x, hc.y);
  ctx.rotate(nod * 0.03);
  ctx.scale(1.25, 1.25);
  // crest: thin stalks tipped with small fans, swaying on a spring
  for (let i = 0; i < 6; i++) {
    const a = -1.95 + i * 0.13 + crest * (0.6 + i * 0.1);
    const L = 10 + Math.sin(i * 1.7) * 0.8;
    const b = { x: -1 + i * 0.4, y: -4 };
    const t = { x: b.x + Math.cos(a) * L, y: b.y + Math.sin(a) * L };
    ctx.strokeStyle = pal.blueDk; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
    ctx.fillStyle = pal.blue; ctx.beginPath(); ctx.ellipse(t.x, t.y, 1.5, 2.3, a + Math.PI / 2, 0, TAU); ctx.fill();
  }
  const head = () => blob(ctx, [[-5, -2], [-1, -6], [5, -5], [8, -1], [6, 3], [-1, 4], [-5, 2]]);
  fillPath(ctx, pal.blue, head);
  softSpot(ctx, head, 2, -4, 5, pal.rgb.blueHi, 0.6);
  // white stripe above the eye and a white crescent below
  clipFill(ctx, head, pal.white, () => blob(ctx, [[-3, -3.6], [3, -4.2], [6, -2.6], [3, -2.6]]));
  clipFill(ctx, head, pal.white, () => blob(ctx, [[-2.5, 0.8], [2.5, 0.2], [5.5, 1.6], [2, 2.6]]));
  // bill
  fillPath(ctx, pal.bill, () => { ctx.moveTo(6.5, -2); ctx.quadraticCurveTo(11, -1.6, 12.5, 0.3); ctx.quadraticCurveTo(10, 1.4, 6.5, 1.4); ctx.closePath(); });
  eye(ctx, 2.6, -1, 1.5, { blink: s.blink, dark: pal.eye });
  ctx.restore();
}

export default spec;
