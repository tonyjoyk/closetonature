// Asian elephant (roamer). Twin-domed head, ears that hang down with the top
// edge folded forward, a trunk on springs, a high arched back, columnar legs.
// Gait: slow four-beat lateral-sequence walk (WfN dog rig, tuned).
// Signature idle: ear fan and trunk swing. makeElephant() is shared with Aana.
import { createRuntime, stepRuntime, quadPose, idleAmt, idleP } from '../rig.js';
import { TRUNK, EAR, TAIL } from '../springs.js';
import { blob, curve, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss, pmix, within } from '../shading.js';
import { lerp, clamp, smooth, TAU, lerpPt } from '../util.js';
import { chain, drawLeg } from './common.js';

const ADULT = {
  id: 'elephant', name: 'Asian elephant', role: 'roamer',
  blurb: 'Gentle giant of Periyar and Wayanad. Twin-domed head, ears hanging down, a trunk that never stops.',
  palette: {
    skin: '#878079', ear: '#7f7771', earRim: '#a0968e', freckle: '#c9a596', belly: '#6f6863',
    tusk: '#eee5d0', nail: '#d9d0c2', lip: '#86615c', dust: '#9a7563', eye: '#1a1512', hair: '#4a4440',
  },
  k: 1,          // overall size factor (calf < 1)
  head: 1.15,    // head scale over a natural adult (the cuter WfN)
  trunkLen: 1,   // share of the natural trunk length
  tusks: true,
  calf: false,
};

export function makeElephant(over = {}) {
  const C = { ...ADULT, ...over, palette: { ...ADULT.palette, ...(over.palette || {}) } };
  const legH = C.calf ? 60 : 70; // pivot height above the paw
  const L1 = C.calf ? 31 : 35, L2 = C.calf ? 32 : 38;
  const hipX = C.calf ? -40 : -50, shX = C.calf ? 30 : 38;
  const pawY = -6;
  const spec = {
    id: C.id, name: C.name, role: C.role, blurb: C.blurb, ml: C.ml, meaning: C.meaning,
    palette: C.palette,
    gait: { cycleLen: { walk: C.calf ? 62 : 74, trot: C.calf ? 80 : 96 }, speed: { walk: C.calf ? 30 : 34, trot: 60 } },
    duty: [0.68, 0.56], lift: [9, 13], bob: [1.2, 2.2], pitch: 0.6,
    slide: 0.32, straight: 0.75,
    gaitA: 'walk', gaitB: 'trot',
    legs: [
      { pivot: { x: hipX, y: pawY - legH }, l1: L1, l2: L2, bend: 1, x0: hipX + 2, pawY },
      { pivot: { x: shX, y: pawY - legH + 2 }, l1: L1, l2: L2, bend: 1, x0: shX + 2, pawY },
      { pivot: { x: hipX + 6, y: pawY - legH }, l1: L1, l2: L2, bend: 1, x0: hipX + 10, pawY },
      { pivot: { x: shX - 6, y: pawY - legH + 2 }, l1: L1, l2: L2, bend: 1, x0: shX - 9, pawY },
    ],
    springs: { trunk: TRUNK, trunk2: { k: 70, d: 6 }, ear: EAR, tail: TAIL },
    idles: { earfan: { dur: 4.2, weight: 1 } },
    poses: C.poses || {
      stand: { speed: 0 },
      walk: { speed: 34, psi: 0.15 },
      earfan: { speed: 0, idle: 'earfan', idleP: 0.42 },
    },
    walkPoses: ['walk'],
    create(opts) { return createRuntime(spec, opts); },
    update(s, dt, input = {}) {
      stepRuntime(s, spec, dt, input);
      const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
      const fan = idleAmt(s, 'earfan', 0.12, 0.18);
      const ip = idleP(s, 'earfan');
      // trunk swings with each step while walking; in the idle a slow pendulum swing
      const stepSwing = Math.sin(s.psi * TAU * 2 + 0.5) * 0.08 * go;
      const idleSwing = ip >= 0 ? Math.sin(ip * TAU * 2) * 0.32 * fan : 0;
      s.spr.step({
        trunk: stepSwing + idleSwing + Math.sin(s.t * 0.9) * 0.04 * (1 - go),
        trunk2: stepSwing * 0.5 + idleSwing * 0.6,
        ear: Math.cos(s.psi * TAU * 2) * 0.05 * go,
        tail: Math.sin(s.psi * TAU + 1.2) * 0.22 * go + Math.sin(s.t * 1.4) * 0.12 * (1 - go),
      }, dt);
    },
    pose(s) { return quadPose(spec, s); },
    draw(ctx, s, light) { drawElephant(ctx, s, light, spec, C); },
    C,
  };
  return spec;
}

function drawElephant(ctx, s, light, spec, C) {
  const pal = tintPalette(spec.id, C.palette, light);
  const calf = C.calf;
  const P = quadPose(spec, s);
  const by = P.by;
  const go = P.walkK;
  const fan = idleAmt(s, 'earfan', 0.12, 0.18);
  const ip = idleP(s, 'earfan');
  const fanWave = ip >= 0 ? (0.5 - 0.5 * Math.cos(ip * TAU * 3)) * fan : 0;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, -4, -1, calf ? 74 : 96, calf ? 9 : 11);

  // far legs, in the shade tone
  const legW = calf ? [27, 21, 21] : [32, 25, 25];
  for (const i of [2, 3]) drawFoot(ctx, light, P.legs[i], pal.skinSh, legW, true, pal, calf);

  // body: high arched back (Asian), round rump, belly between the legs
  const body = calf ? [
    [44, -90], [18, -104], [-12, -108], [-40, -102], [-60, -86], [-66, -66], [-58, -48], [-38, -42], [-8, -39], [20, -42], [40, -50], [52, -66],
  ] : [
    [52, -112], [24, -124], [-10, -129], [-44, -122], [-70, -104], [-80, -80], [-74, -58], [-54, -50], [-18, -45], [20, -47], [46, -56], [60, -78], [62, -100],
  ];
  const bodyB = () => blob(ctx, body.map(([x, y]) => [x, y + by]));
  fillPath(ctx, pal.skin, bodyB);
  // belly and the back half turn away from the light
  shadeGrad(ctx, light, bodyB, 0, -42 + by, 0, (calf ? -78 : -92) + by, 0.5);
  shadeGrad(ctx, light, bodyB, calf ? -68 : -82, 0, calf ? -28 : -36, 0, 0.32);
  // a soft light on the shoulder and the top of the back
  softSpot(ctx, bodyB, calf ? 4 : 0, (calf ? -98 : -116) + by, calf ? 38 : 48, pal.rgb.earRim, 0.28);
  // a wash of red laterite dust on the lower flanks (Kerala forest elephants)
  shadeGrad(ctx, light, bodyB, 0, -44 + by, 0, (calf ? -60 : -66) + by, 0.22, '#9a6a52');
  rimLight(ctx, light, bodyB, calf ? 2.2 : 2.6);

  // tail, lying on the rump and hanging down, on a spring
  const tailBase = calf ? { x: -58, y: -88 + by } : { x: -72, y: -104 + by };
  const tw0 = s.spr.get('tail');
  const tailPts = chain(tailBase, 1.9, calf ? [12, 12, 10] : [15, 15, 14], [0.08 + tw0 * 0.3, -0.12 + tw0 * 0.45, -0.06 + tw0 * 0.6]);
  const tailB = () => taperedPath(ctx, tailPts, calf ? [5, 3.8, 2.8, 2.2] : [6.5, 4.6, 3.2, 2.4], true, true);
  fillPath(ctx, pal.belly, tailB);
  const tip = tailPts[tailPts.length - 1];
  fillPath(ctx, pal.hair, () => { ctx.ellipse(tip.x - 0.5, tip.y + 3, 2.4, 5, 0.2 + tw0 * 0.5, 0, TAU); });

  // near legs
  for (const i of [0, 1]) drawFoot(ctx, light, P.legs[i], pal.skin, legW, false, pal, calf);
  // the haunch and the shoulder over the near legs: soft muscle shapes
  const hb = by * 0.7 + Math.sin(s.psi * TAU * 2 + 0.9) * 0.7 * go;
  const hl = P.legs[0], fl = P.legs[1];
  shadeGrad(ctx, light, () => blob(ctx, [[hl.pivot.x - 22, hl.pivot.y - 18], [hl.pivot.x + 10, hl.pivot.y - 22], [hl.pivot.x + 16, hl.pivot.y + 4], [hl.knee.x + 8, hl.knee.y - 4], [hl.knee.x - 10, hl.knee.y], [hl.pivot.x - 24, hl.pivot.y + 4]]),
    hl.pivot.x - 24, 0, hl.pivot.x + 4, 0, 0.18);

  drawHead(ctx, s, light, pal, C, { by, hb, go, fan, fanWave, ip, calf });
  ctx.restore();
  void fl;
}

function drawFoot(ctx, light, leg, color, w, far, pal, calf) {
  // the foot: a broad pad that flares a little, flat on the ground, pale toenails
  const fw = w[2] * 0.6, p = leg.paw;
  const foot = () => {
    ctx.moveTo(p.x - fw + 1, p.y - 9);
    ctx.quadraticCurveTo(p.x - fw - 1.2, p.y + 2, p.x - fw + 1.5, p.y + 6);
    ctx.lineTo(p.x + fw - 0.5, p.y + 6);
    ctx.quadraticCurveTo(p.x + fw + 2, p.y + 2, p.x + fw - 0.5, p.y - 9);
    ctx.closePath();
  };
  drawLeg(ctx, light, leg, color, w, { far, capEnd: false, shade: 0.34, bulge: 1.5, foot, shadeTop: leg.pivot.y + 26 });
  // a soft dark line where the sole meets the ground
  shadeGrad(ctx, light, foot, p.x, p.y + 6, p.x, p.y + 1, far ? 0.25 : 0.35);
  ctx.fillStyle = far ? pmix(pal, 'nail', 'skin', 0.55) : pal.nail;
  ctx.globalAlpha = far ? 0.55 : 0.9;
  for (const k of far ? [0.45, 0.85] : [0.2, 0.55, 0.88]) {
    const nx = p.x - fw * 0.55 + fw * 1.6 * k;
    ctx.beginPath(); ctx.ellipse(nx, p.y + 4.6, calf ? 1.6 : 2, calf ? 1.4 : 1.7, 0, Math.PI, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHead(ctx, s, light, pal, C, m) {
  const calf = C.calf;
  const k = C.head;
  // head anchor: where the head hinges on the neck. Head positions below are
  // authored for the adult and scaled about this point.
  const hx = calf ? 44 : 54, hy = (calf ? -92 : -108) + m.hb;
  const headLift = (s.headLift || 0);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.05 - headLift * 0.25 + (m.ip >= 0 ? Math.sin(m.ip * TAU) * 0.03 * m.fan : 0));
  ctx.scale(k * (calf ? 0.86 : 1), k * (calf ? 0.86 : 1));
  // local head space: origin at the neck hinge; the head reaches to +x ~ 52

  // far ear: a sliver behind the head (the small 3/4 turn)
  const earBack = fillEar(ctx, pal.earSh, m, -1);
  void earBack;

  // head: two domes on top (Asian), concave forehead down into the trunk
  const head = calf ? [
    [-6, -14], [4, -30], [16, -36], [24, -33], [32, -36], [40, -30], [47, -16], [50, 2], [44, 18], [30, 26], [12, 24], [-2, 16], [-8, 2],
  ] : [
    [-6, -14], [2, -30], [14, -37], [23, -33], [31, -37], [40, -32], [47, -18], [50, 0], [46, 18], [32, 27], [14, 26], [-2, 18], [-8, 2],
  ];
  const headB = () => blob(ctx, head);
  fillPath(ctx, pal.skin, headB);
  shadeGrad(ctx, light, headB, 0, 28, 0, 0, 0.42);
  shadeGrad(ctx, light, headB, -8, 0, 14, 0, 0.3);
  softSpot(ctx, headB, 30, -26, 22, pal.rgb.earRim, 0.35);
  // the groove between the domes
  ctx.save(); ctx.beginPath(); headB(); ctx.clip();
  ctx.strokeStyle = pcss(pal, 'belly', 0.35); ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(23, -34); ctx.quadraticCurveTo(25, -24, 30, -16); ctx.stroke();
  ctx.restore();
  rimLight(ctx, light, headB, 2.2);

  // trunk: tapered chain on two springs, curling at the tip
  const tLen = (calf ? 0.62 : 1) * C.trunkLen;
  const sw = s.spr.get('trunk'), sw2 = s.spr.get('trunk2');
  const tLift = s.trunkCurl || 0; // guides lift the trunk (sign, peek)
  const segs = [13, 13, 13, 12, 12, 11, 10].map((v) => v * tLen);
  const curlTip = calf ? 0.5 : 0.36;
  const ang = [0.0, -0.1 + sw * 0.6, -0.08 + sw * 0.5 + sw2 * 0.3, -0.04 + sw * 0.4 + sw2 * 0.5, 0.0 + sw2 * 0.6, -0.16 - curlTip * 0.4, -0.3 - curlTip].map((a, i) => a - tLift * (i / 6) * 0.9);
  const base = { x: 46, y: 6 };
  let tr = chain(base, 1.45 - sw * 0.25 - tLift * 0.6, segs, ang);
  if (s.pose === 'sign') {
    // trunk raised forward and up, curled round the sign's post
    const up = Math.sin(s.t * 1.3) * 0.03;
    tr = chain(base, 0.9, segs.map((v) => v * 0.95), [0, -0.55 + up, -0.5, -0.45 + up, -0.35, -0.6, -1.1]);
    if (C.drawSign) C.drawSign(ctx, s, light, pal, tr, 'back');
  }
  const tw = calf ? [17, 15, 13, 11.5, 10, 9, 8.2, 7.6] : [21, 18, 15.5, 13.5, 12, 10.6, 9.6, 8.8];
  const trunkB = () => taperedPath(ctx, tr, tw, true, true);
  // lower lip, behind the trunk
  const lipPts = calf ? [[33, 19], [40, 19], [40, 23], [36, 25], [32, 23]] : [[32, 20], [41, 19], [42, 25], [36, 29], [31, 26]];
  fillPath(ctx, pal.lip, () => blob(ctx, lipPts));
  shadeGrad(ctx, light, () => blob(ctx, lipPts), 36, 29, 36, 19, 0.45);
  fillPath(ctx, pal.skin, trunkB);
  shadeGrad(ctx, light, trunkB, tr[2].x - 10, 0, tr[2].x + 6, 0, 0.32);
  // trunk rings: soft creases across the trunk
  ctx.save(); ctx.beginPath(); trunkB(); ctx.clip();
  ctx.strokeStyle = pcss(pal, 'belly', 0.3); ctx.lineWidth = 1.1;
  for (let i = 1; i < tr.length - 1; i++) {
    const a = tr[i], b = tr[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    for (const f of [0.25, 0.7]) {
      const c = lerpPt(a, b, f);
      const w = tw[i] * 0.55;
      ctx.beginPath(); ctx.moveTo(c.x - nx * w, c.y - ny * w); ctx.quadraticCurveTo(c.x + dx / L * 1.5, c.y + dy / L * 1.5, c.x + nx * w, c.y + ny * w); ctx.stroke();
    }
  }
  ctx.restore();
  // depigmented freckles where the trunk meets the face (older Asian elephants)
  if (!calf) {
    ctx.fillStyle = pcss(pal, 'freckle', 0.4);
    for (const [x, y, r] of [[45, 1, 1.3], [48.5, 4.5, 1], [42.5, 6, 0.9], [47, 9.5, 0.8], [50.5, -0.5, 0.8], [44, 11, 0.7]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  }
  rimLight(ctx, light, trunkB, 1.8);
  if (s.pose === 'sign' && C.drawSign) C.drawSign(ctx, s, light, pal, tr, 'front');
  // the tip: a small finger on the upper lip
  const tp = tr[tr.length - 1], tq = tr[tr.length - 2];
  const ta = Math.atan2(tp.y - tq.y, tp.x - tq.x);
  fillPath(ctx, pal.skin, () => ctx.ellipse(tp.x + Math.cos(ta) * 1.5, tp.y + Math.sin(ta) * 1.5, tw[tw.length - 1] * 0.62, tw[tw.length - 1] * 0.5, ta, 0, TAU));
  fillPath(ctx, pal.lip, () => ctx.ellipse(tp.x + Math.cos(ta) * 3, tp.y + Math.sin(ta) * 3, 2.4, 1.6, ta, 0, TAU));

  // near tusk: short and pale, out from the lip beside the trunk
  if (C.tusks) {
    const tusk = () => { ctx.moveTo(30, 16); ctx.quadraticCurveTo(42, 25, 54, 21); ctx.quadraticCurveTo(46, 29, 30, 24); ctx.closePath(); };
    fillPath(ctx, pal.tusk, tusk);
    shadeGrad(ctx, light, tusk, 40, 30, 40, 20, 0.35);
  }
  // hair tuft on a calf's head
  if (calf) {
    ctx.strokeStyle = pal.hair; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.5;
    for (const [x, y, a] of [[14, -36, -0.5], [18, -36, -0.2], [22, -34, 0.1], [29, -37, -0.3], [33, -36, 0.2], [10, -34, -0.7], [26, -35, 0.4]]) {
      ctx.beginPath(); ctx.moveTo(x, y + 1.5); ctx.quadraticCurveTo(x + Math.sin(a) * 2, y - 1.5, x + Math.sin(a) * 4, y - 3.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // near ear: hangs down, top edge folded forward; fans about its front edge
  fillEar(ctx, pal.ear, m, 1, light, pal);

  // eye, with a soft wrinkled socket
  const ex = calf ? 36 : 37, ey = calf ? -8 : -10;
  ctx.fillStyle = pcss(pal, 'belly', 0.45);
  ctx.beginPath(); ctx.ellipse(ex - 0.5, ey + 0.5, calf ? 5.6 : 5.4, calf ? 4.6 : 4.2, -0.2, 0, TAU); ctx.fill();
  eye(ctx, ex, ey, calf ? 3.6 : 3.2, { blink: s.blink, dark: pal.eye });
  if (!calf) {
    ctx.strokeStyle = pcss(pal, 'belly', 0.4); ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(ex - 7, ey + 4); ctx.quadraticCurveTo(ex - 2, ey + 8, ex + 4, ey + 6); ctx.stroke();
  }
  ctx.restore();
}

// The ear in head space. side 1 = near (drawn over the head), -1 = far sliver.
function fillEar(ctx, color, m, side, light, pal) {
  const fan = m.fanWave || 0;
  const flap = (m.go ? Math.sin(m.hb * 0.6) * 0.02 : 0);
  ctx.save();
  if (side < 0) {
    // far ear: only a sliver shows above and behind the head
    ctx.translate(-2, -2);
    ctx.scale(0.9 - fan * 0.3, 0.92);
  }
  // fan: the ear swings out from the head (narrower side-on) and forward
  ctx.translate(14, -18);
  ctx.rotate(-0.04 + fan * 0.22 + flap);
  ctx.scale(1 - fan * 0.42, 1 + fan * 0.04);
  ctx.translate(-14, 18);
  // ear shape: like a map of India: broad at the top, a lobe hanging down to a point
  const ear = [[16, -26], [6, -30], [-8, -27], [-18, -16], [-21, 0], [-16, 16], [-8, 30], [0, 40], [5, 34], [9, 20], [14, 6], [16, -10]];
  const earB = () => blob(ctx, ear);
  fillPath(ctx, color, earB);
  if (side > 0) {
    // inner shading towards the head, and the folded-over top edge
    shadeGrad(ctx, light, earB, 16, 0, -4, 0, 0.36);
    shadeGrad(ctx, light, earB, 0, 40, 0, 14, 0.28);
    clipFill(ctx, earB, pal.earRim, () => blob(ctx, [[17, -27], [6, -31], [-9, -28], [-19, -17], [-21, -10], [-12, -18], [0, -22], [12, -20]]), 0.85);
    // pale depigmented flecks along the lower edge
    if (!m.calf) {
      ctx.fillStyle = pcss(pal, 'freckle', 0.38);
      for (const [x, y, r] of [[-15, 14, 1.1], [-12, 21, 0.9], [-7, 28, 0.9], [-17, 7, 0.8], [-3, 33, 0.7], [-10, 25, 0.6]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    }
    rimLight(ctx, light, earB, 1.8, 0.9);
  }
  ctx.restore();
}

export default makeElephant();
