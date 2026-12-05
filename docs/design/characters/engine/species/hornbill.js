// Great hornbill (roamer). Black and white with a creamy-yellow neck, a huge
// curved yellow bill under a flat-topped casque, a red eye in black skin, a
// long white tail with a black band. Hops on the ground (both feet), and makes
// short glides between trees (a few slow beats, then wings held out).
// Signature idle: turns its head so the casque catches the light.
import { createRuntime, stepRuntime, hopPose, idleP, glideFlap, solve } from '../rig.js';
import { CREST, TAIL } from '../springs.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss, poly } from '../shading.js';
import { clamp, TAU, lerp, smooth } from '../util.js';
import { birdLeg } from './common.js';

const spec = {
  id: 'hornbill', name: 'Great hornbill', role: 'roamer',
  blurb: 'Kerala\'s state bird: a huge yellow bill and casque, black and white wings, a whoosh in flight.',
  palette: {
    black: '#1c1b1d', sheen: '#4a4a52', white: '#f2efe6', cream: '#efe1a6', bill: '#f0c43c', billBase: '#e08a2c', billTip: '#f6e3a0',
    casque: '#f2cf4a', casqueEdge: '#1c1b1d', iris: '#c8352a', skin: '#2a2224', leg: '#5c5a58', eye: '#140f0f',
  },
  gait: { cycleLen: { walk: 34, trot: 34 }, speed: { walk: 26, trot: 26 } },
  ground: 0.55, hopH: 10,
  springs: { tail: TAIL, head: CREST, turn: { k: 40, d: 7 } },
  idles: { casque: { dur: 3.4, weight: 1 } },
  poses: {
    stand: { speed: 0 },
    walk: { speed: 26, psi: 0.72 },
    casque: { speed: 0, idle: 'casque', idleP: 0.42 },
    glide: { speed: 0, state: { mode: 'fly', flyT: 5.4 } },
    flap: { speed: 0, state: { mode: 'fly', flyT: 0.75 } },
  },
  walkPoses: ['walk'],
  create(opts) { return createRuntime(spec, { ...opts, mode: opts?.mode || 'ground' }); },
  update(s, dt, input = {}) {
    stepRuntime(s, spec, dt, input);
    if (s.mode === 'fly') s.flyT = (s.flyT || 0) + dt;
    const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
    const h = hopPose(spec, s);
    const ip = idleP(s, 'casque');
    const turn = ip >= 0 ? (ip < 0.3 ? smooth(ip / 0.3) : ip < 0.65 ? 1 : 1 - smooth((ip - 0.65) / 0.35)) : 0;
    s.spr.step({
      tail: -h.dy * 0.02 + h.crouch * 0.15 * go,
      head: h.crouch * 0.12 + Math.sin(s.t * 0.9) * 0.02 * (1 - go),
      turn,
    }, dt);
  },
  pose(s) { return hopPose(spec, s); },
  draw(ctx, s, light) { s.mode === 'fly' ? drawFly(ctx, s, light) : drawGround(ctx, s, light); },
};

function palette(light) { return tintPalette('hornbill', spec.palette, light); }

function drawGround(ctx, s, light) {
  const pal = palette(light);
  const h = hopPose(spec, s);
  const crouch = h.crouch * 5;
  const bx = h.dx, by = h.dy + crouch;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, bx - 4, -1, 40 - h.air * 8, 6, 1 - h.air * 0.4);

  // legs: both feet together (hop). On the ground the feet stay put.
  const air = h.air;
  const legs = [-1, 1].map((side) => {
    const pivot = { x: bx + 2 + side * 1.5, y: -30 + by };
    const foot = h.grounded ? { x: bx + 3 + side * 2.5, y: -2 } : { x: bx - 2 + side * 2 - h.stretch * 5, y: -2 + h.dy + 5 * air - h.stretch * 2 };
    return { pivot, ...solve(pivot, foot, 15, 15, -1) };
  });
  birdLeg(ctx, legs[0], pal.legSh, [5, 3.6], 7, air);

  // tail: long, white with a broad black band, hanging back
  const ta = 2.2 + s.spr.get('tail');
  const tb = { x: bx - 22, y: -40 + by };
  const tt = { x: tb.x + Math.cos(ta) * 50, y: tb.y + Math.sin(ta) * 50 };
  const mid = (f) => ({ x: lerp(tb.x, tt.x, f), y: lerp(tb.y, tt.y, f) });
  const tailB = () => taperedPath(ctx, [tb, mid(0.5), tt], [14, 16, 15], true, true);
  fillPath(ctx, pal.white, tailB);
  clipFill(ctx, tailB, pal.black, () => { const a = mid(0.4), b = mid(0.7); ctx.arc(a.x, a.y, 0.1, 0, TAU); poly(ctx, [[a.x - 12, a.y - 6], [a.x + 6, a.y + 12], [b.x + 8, b.y + 10], [b.x - 10, b.y - 8]]); });
  shadeGrad(ctx, light, tailB, tb.x, tb.y, tt.x, tt.y, 0.0);
  shadeGrad(ctx, light, tailB, tt.x + 10, tt.y, tt.x - 4, tt.y, 0.3);

  // body: black, an egg tipped up at the front; white belly and thighs
  ctx.save(); ctx.translate(bx, by);
  const body = [[24, -54], [10, -63], [-12, -58], [-30, -44], [-28, -32], [-12, -23], [8, -24], [22, -33], [28, -45]];
  const bodyB = () => blob(ctx, body);
  fillPath(ctx, pal.black, bodyB);
  clipFill(ctx, bodyB, pal.white, () => blob(ctx, [[-30, -38], [-14, -34], [4, -30], [14, -22], [-20, -20]]));
  softSpot(ctx, bodyB, 14, -52, 16, pal.rgb.sheen, 0.6);
  rimLight(ctx, light, bodyB, 1.8, 1.1);
  ctx.restore();

  birdLeg(ctx, legs[1], pal.leg, [5, 3.6], 7, air);

  // folded wing: black with a white bar across the coverts and pale tips
  ctx.save(); ctx.translate(bx, by);
  const wing = () => blob(ctx, [[22, -50], [6, -59], [-16, -54], [-44, -38], [-46, -33], [-28, -33], [-6, -32], [14, -38]]);
  fillPath(ctx, pal.black, wing);
  clipFill(ctx, wing, pal.cream, () => blob(ctx, [[18, -47], [2, -50], [-20, -45], [-40, -36], [-38, -33], [-18, -40], [2, -44], [18, -42]]), 0.95);
  clipFill(ctx, wing, pal.cream, () => poly(ctx, [[-46, -36], [-20, -36.5], [-4, -35], [-4, -31], [-46, -31]]), 0.9);
  softSpot(ctx, wing, 0, -56, 18, pal.rgb.sheen, 0.5);
  rimLight(ctx, light, wing, 1.4, 1);
  ctx.restore();

  drawNeckHead(ctx, s, light, pal, bx, by, 0);
  ctx.restore();
}

// Neck, head, bill and casque. ox/oy offset; lean tips the whole head forward (flight).
function drawNeckHead(ctx, s, light, pal, ox, oy, lean) {
  const turn = s.spr.get('turn');
  const nod = s.spr.get('head');
  const nb = { x: ox + 18, y: oy - 50 };
  const hc = { x: ox + 28 + lean * 14, y: oy - 77 + lean * 18 + nod * 8 };
  const neck = () => taperedPath(ctx, [nb, { x: (nb.x + hc.x) / 2 + 1, y: (nb.y + hc.y) / 2 }, hc], [22, 17, 15], true, true);
  fillPath(ctx, pal.cream, neck);
  shadeGrad(ctx, light, neck, nb.x - 8, 0, nb.x + 6, 0, 0.35);
  rimLight(ctx, light, neck, 1.6, 1);

  ctx.save();
  ctx.translate(hc.x, hc.y);
  ctx.rotate(lean * 0.12 + nod * 0.3 - turn * 0.12);
  // the turn: the head and bill foreshorten as it looks towards us
  ctx.scale(1.3 * (1 - turn * 0.32), 1.3);
  const head = () => blob(ctx, [[-8, -5], [-2, -10], [7, -9], [12, -3], [11, 5], [3, 8], [-6, 6]]);
  fillPath(ctx, pal.cream, head);
  // black face: around the eye, the lores and the chin
  clipFill(ctx, head, pal.black, () => blob(ctx, [[0, -4], [8, -7], [14, -2], [12, 9], [2, 9], [-2, 3]]));
  rimLight(ctx, light, head, 1.2, 1);

  // bill: long, curved down, yellow with an orange base and a pale tip
  const bill = () => { ctx.moveTo(9, -6); ctx.bezierCurveTo(22, -8, 36, -2, 44, 12); ctx.bezierCurveTo(34, 6, 22, 6, 10, 6); ctx.closePath(); };
  fillPath(ctx, pal.bill, bill);
  ctx.save(); ctx.beginPath(); bill(); ctx.clip();
  const g = ctx.createLinearGradient(8, 0, 44, 0);
  g.addColorStop(0, pal.billBase); g.addColorStop(0.35, pcss(pal, 'billBase', 0)); g.addColorStop(0.75, pcss(pal, 'billTip', 0)); g.addColorStop(1, pal.billTip);
  ctx.fillStyle = g; ctx.fillRect(0, -20, 60, 40);
  ctx.fillStyle = pcss(pal, 'black', 0.55); // the gape line between the mandibles
  ctx.beginPath(); ctx.moveTo(10, 2.5); ctx.bezierCurveTo(22, 3, 32, 5.5, 41, 10.5); ctx.lineTo(41, 11.5); ctx.bezierCurveTo(30, 7, 20, 5, 10, 4.2); ctx.closePath(); ctx.fill();
  ctx.restore();
  shadeGrad(ctx, light, bill, 20, 8, 20, 0, 0.3);

  // casque: flat-topped and slightly hollow, forked at the front, black-edged
  const casque = () => { ctx.moveTo(6, -8); ctx.bezierCurveTo(8, -17, 16, -18, 22, -15); ctx.quadraticCurveTo(28, -13, 32, -15); ctx.lineTo(33, -11); ctx.bezierCurveTo(26, -6, 16, -5, 8, -4); ctx.closePath(); };
  fillPath(ctx, pal.casque, casque);
  clipFill(ctx, casque, pal.casqueEdge, () => { ctx.rect(29.5, -20, 6, 12); }, 0.9);
  clipFill(ctx, casque, pal.casqueEdge, () => { ctx.rect(0, -20, 7.5, 16); }, 0.85);
  shadeGrad(ctx, light, casque, 0, -5, 0, -12, 0.25);
  rimLight(ctx, light, casque, 1.2, 1.2 + turn * 0.8);

  // red eye in black skin, with lashes above
  eye(ctx, 5, -1.5, 2.5, { blink: s.blink, iris: pal.iris, pupil: 0.5, dark: pal.eye });
  if (s.blink < 0.8) {
    ctx.strokeStyle = pal.eye; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(2.5, -4.4); ctx.quadraticCurveTo(5, -5.6, 7.8, -4.2); ctx.stroke();
  }
  ctx.restore();
}

// Flight: body level, wings beating then held out in a glide (WfN life.js birds, scaled up).
function drawFly(ctx, s, light) {
  const pal = palette(light);
  const f = glideFlap(s.flyT || 0, 0.55, 3, 1.6);
  // gliding, the wings are held up in a shallow V; beating, they sweep down and up
  const w = lerp(f.wing * 1.1 + 0.15, 0.5, f.gliding);
  const bob = -w * 3;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.translate(0, -70 + bob);
  if (!s.noShadow) contactShadow(ctx, light, -6, 70 - bob, 44, 5, 0.45);

  const wingPts = [[14, 0], [14, -26], [9, -52], [2, -72], [-6, -84], [-12, -80], [-16, -86], [-21, -80], [-26, -84], [-29, -74], [-33, -66], [-34, -50], [-40, -40], [-38, -26], [-42, -14], [-32, -4], [-22, 0]];
  const wingAt = (k, far) => {
    ctx.save();
    ctx.translate(far ? 2 : 0, far ? -2 : 0);
    ctx.scale(1, w * k * 1.1);
    // swept back: the tip trails behind the shoulder
    const sw = wingPts.map(([x, y]) => [x + y * 0.42 * Math.sign(w || 1), y]);
    const B = () => blob(ctx, sw);
    fillPath(ctx, far ? pal.blackSh : pal.black, B);
    if (!far) {
      const k2 = Math.sign(w || 1) * 0.42;
      const shear = (pts) => pts.map(([x, y]) => [x + y * k2, y]);
      clipFill(ctx, B, pal.white, () => poly(ctx, shear([[-4, -6], [-6, -40], [-14, -62], [-20, -60], [-16, -40], [-14, -6]])), 0.95);
      clipFill(ctx, B, pal.white, () => poly(ctx, shear([[-30, 0], [-46, -14], [-44, -44], [-38, -70], [-32, -70], [-34, -44], [-34, -14], [-26, -2]])), 0.95);
    }
    if (!far) rimLight(ctx, light, B, 1.4, 1);
    ctx.restore();
  };
  wingAt(0.85, true);
  // tail streaming back
  const tailB = () => taperedPath(ctx, [{ x: -24, y: 2 }, { x: -46, y: 4 }, { x: -68, y: 6 }], [12, 14, 13], true, true);
  fillPath(ctx, pal.white, tailB);
  clipFill(ctx, tailB, pal.black, () => ctx.rect(-56, -10, 12, 30));
  const body = () => blob(ctx, [[26, -6], [10, -10], [-12, -8], [-28, -2], [-12, 8], [10, 8], [24, 4]]);
  fillPath(ctx, pal.black, body);
  clipFill(ctx, body, pal.white, () => blob(ctx, [[-26, 0], [-8, 4], [6, 10], [-14, 12]]));
  rimLight(ctx, light, body, 1.4, 1);
  drawNeckHead(ctx, s, light, pal, -2, 46, 1);
  wingAt(1, false);
  ctx.restore();
}

export default spec;
