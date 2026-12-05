// Kaaka (guide and logo; Malayalam for crow). An Indian house crow: glossy
// black with a soft grey neck, nape and breast, a stout black bill, a bright
// curious eye. Walks with a head-bob, or hops. Poses: holding binoculars
// (the logo), carrying a note in its bill, and a curious head tilt.
import { createRuntime, stepRuntime, birdWalkPose, idleAmt } from '../rig.js';
import { CREST, TAIL } from '../springs.js';
import { blob, fillPath, shadeGrad, rimLight, contactShadow, eye, tintPalette, taperedPath, softSpot, clipFill, pcss, poly } from '../shading.js';
import { clamp, TAU, lerp, smooth } from '../util.js';
import { birdLeg } from './common.js';

const spec = {
  id: 'kaaka', name: 'Kaaka', ml: 'കാക്ക', meaning: 'crow', role: 'guide',
  blurb: 'Curious and sharp-eyed. Always looking. Also the logo.',
  palette: {
    black: '#1b1b20', gloss: '#3d4a66', grey: '#8f9294', greyHi: '#b9bbbb', greyDk: '#6b6e71', leg: '#232327', eye: '#100c0b', iris: '#3a2a20',
    bino: '#3d4640', binoHi: '#6e7a71', lens: '#9fc3cf', strap: '#5a4636', paper: '#fbfaf5', paperSh: '#ddd8cb',
  },
  gait: { cycleLen: { walk: 40, trot: 40 }, speed: { walk: 24, trot: 24 } },
  duty: [0.6], lift: [7], bob: [1.2], headHold: 0.55,
  legs: [
    { pivot: { x: 1, y: -31 }, l1: 15, l2: 16, x0: 3, pawY: -2 },
    { pivot: { x: -3, y: -31 }, l1: 15, l2: 16, x0: -1, pawY: -2 },
  ],
  springs: { tail: TAIL, tilt: { k: 60, d: 8 } },
  idles: { tilt: { dur: 2.8, weight: 1 } },
  poses: {
    stand: { speed: 0 },
    walk: { speed: 24, psi: 0.2 },
    binoculars: { speed: 0, pose: 'binoculars' },
    note: { speed: 0, pose: 'note' },
    tilt: { speed: 0, idle: 'tilt', idleP: 0.5 },
  },
  walkPoses: ['walk'],
  create(opts) { return createRuntime(spec, opts); },
  update(s, dt, input = {}) {
    stepRuntime(s, spec, dt, input);
    const go = clamp(s.speed / spec.gait.speed.walk, 0, 1);
    s.spr.step({
      tail: Math.sin(s.psi * TAU * 2 + 0.8) * 0.06 * go + Math.sin(s.t * 1.2) * 0.02 * (1 - go),
      tilt: idleAmt(s, 'tilt', 0.2, 0.25) + (s.pose === 'tilt' ? 1 : 0),
    }, dt);
  },
  pose(s) { return birdWalkPose(spec, s); },
  draw(ctx, s, light) { draw(ctx, s, light); },
};

function draw(ctx, s, light) {
  const pal = tintPalette('kaaka', spec.palette, light);
  const P = birdWalkPose(spec, s);
  const by = P.by;
  const bino = s.pose === 'binoculars';
  const note = s.pose === 'note';
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!s.noShadow) contactShadow(ctx, light, -4, -1, 34, 5.5);

  birdLeg(ctx, P.legs[1], pal.legSh, [4.6, 3], 7, P.legs[1].curl);

  // tail: black, longish, held a little down
  const tw = s.spr.get('tail');
  const tb = { x: -26, y: -42 + by };
  const ta = 2.6 + tw;
  const tt = { x: tb.x + Math.cos(ta) * 30, y: tb.y + Math.sin(ta) * 30 };
  const tail = () => taperedPath(ctx, [tb, { x: (tb.x + tt.x) / 2, y: (tb.y + tt.y) / 2 }, tt], [11, 12, 9], true, true);
  fillPath(ctx, pal.black, tail);
  shadeGrad(ctx, light, tail, tt.x, tt.y + 6, tt.x + 6, tt.y - 6, 0.0);

  // body: black, with the grey hood running down onto the breast
  ctx.save(); ctx.translate(0, by);
  const body = [[22, -58], [6, -66], [-14, -61], [-30, -46], [-27, -35], [-12, -26], [8, -27], [21, -37], [26, -48]];
  const bodyB = () => blob(ctx, body);
  fillPath(ctx, pal.black, bodyB);
  clipFill(ctx, bodyB, pal.grey, () => blob(ctx, [[28, -62], [10, -66], [0, -58], [6, -46], [16, -36], [28, -38]]));
  softSpot(ctx, bodyB, 18, -58, 12, pal.rgb.greyHi, 0.5);
  shadeGrad(ctx, light, bodyB, 0, -27, 0, -44, 0.4);
  rimLight(ctx, light, bodyB, 1.6, 1);
  ctx.restore();

  birdLeg(ctx, P.legs[0], pal.leg, [4.6, 3], 7, P.legs[0].curl);

  // neck and head (the head bobs while walking)
  drawHead(ctx, s, light, pal, by, P.head, bino, note);

  // folded wing (raised to hold the binoculars in that pose)
  ctx.save(); ctx.translate(0, by);
  const wpts = [[16, -56], [0, -62], [-20, -56], [-44, -38], [-40, -35], [-24, -38], [-6, -40], [10, -46]];
  const wing = () => blob(ctx, wpts);
  fillPath(ctx, pal.black, wing);
  softSpot(ctx, wing, 0, -58, 18, pal.rgb.gloss, 0.8);
  ctx.save(); ctx.beginPath(); wing(); ctx.clip();
  ctx.strokeStyle = pcss(pal, 'gloss', 0.55); ctx.lineWidth = 1;
  for (const y of [-44, -40]) { ctx.beginPath(); ctx.moveTo(-6, y); ctx.quadraticCurveTo(-22, y + 2, -40, y + 4); ctx.stroke(); }
  ctx.restore();
  rimLight(ctx, light, wing, 1.3, 1);
  ctx.restore();
  if (bino) {
    // the near wing lifted forward like a hand, its tip under the binoculars
    const arm = () => taperedPath(ctx, [{ x: 8, y: -50 + by }, { x: 24, y: -56 + by }, { x: 34, y: -66 + by }, { x: 38, y: -74 + by }], [16, 13, 9, 5], true, true);
    fillPath(ctx, pal.black, arm);
    softSpot(ctx, arm, 20, -58 + by, 10, pal.rgb.gloss, 0.8);
    rimLight(ctx, light, arm, 1.2, 1);
  }
  ctx.restore();
}

function drawHead(ctx, s, light, pal, by, hx, bino, note) {
  const tilt = clamp(s.spr.get('tilt'), 0, 1.2);
  const nb = { x: 16, y: -54 + by };
  const hc = { x: 24 + hx * 0.8, y: -73 + by * 0.5 + (bino ? -1 : 0) };
  const neck = () => taperedPath(ctx, [nb, { x: (nb.x + hc.x) / 2 + 1, y: (nb.y + hc.y) / 2 }, hc], [24, 20, 17], true, true);
  fillPath(ctx, pal.grey, neck);
  shadeGrad(ctx, light, neck, nb.x - 8, 0, nb.x + 4, 0, 0.35);
  rimLight(ctx, light, neck, 1.4, 1);

  ctx.save();
  ctx.translate(hc.x, hc.y);
  // the curious tilt: the head rolls towards us, bill dipping, a little foreshortened
  ctx.rotate(tilt * 0.42 + (bino ? -0.12 : 0) + (note ? -0.05 : 0));
  ctx.scale(1.36 * (1 - tilt * 0.1), 1.36);
  // head: big and round (cute), black forehead, crown and throat, grey nape
  const head = () => blob(ctx, [[-10, -2], [-6, -10], [3, -12], [10, -8], [12, 0], [9, 7], [0, 9], [-8, 6]]);
  fillPath(ctx, pal.grey, head);
  clipFill(ctx, head, pal.black, () => blob(ctx, [[-4, -14], [6, -14], [14, -6], [14, 10], [4, 11], [5, 3], [0, -2], [-3, -8]]));
  softSpot(ctx, head, 2, -10, 7, pal.rgb.gloss, 0.7);
  shadeGrad(ctx, light, head, -10, 4, -2, 0, 0.3);
  rimLight(ctx, light, head, 1.3, 1);
  // stout bill, a slight curve on top
  const bill = () => { ctx.moveTo(9, -4.5); ctx.quadraticCurveTo(18, -5, 24, -0.5); ctx.quadraticCurveTo(17, 2.6, 9, 3); ctx.closePath(); };
  fillPath(ctx, pal.black, bill);
  rimLight(ctx, light, bill, 0.9, 1);
  ctx.strokeStyle = pcss(pal, 'greyDk', 0.6); ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(10, 0.6); ctx.quadraticCurveTo(16, 0.8, 22, -0.2); ctx.stroke();

  if (note) {
    // a folded note in the bill
    ctx.save(); ctx.translate(19, 1); ctx.rotate(0.18);
    const paper = () => poly(ctx, [[-2, -3], [17, -6], [19, 11], [0, 13]]);
    fillPath(ctx, pal.paper, paper);
    clipFill(ctx, paper, pal.paperSh, () => poly(ctx, [[-2, -3], [17, -6], [9, 4]]), 0.85);
    ctx.strokeStyle = pcss(pal, 'paperSh', 1); ctx.lineWidth = 0.6;
    
    ctx.restore();
    fillPath(ctx, pal.black, () => { ctx.moveTo(15, -2.5); ctx.quadraticCurveTo(20, -2.8, 24, -0.5); ctx.quadraticCurveTo(20, 0.8, 15, 0.6); ctx.closePath(); });
  }
  if (bino) {
    // binoculars held to the eye: two barrels, lenses forward, a strap round the neck
    ctx.strokeStyle = pal.strap; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(4, 3); ctx.quadraticCurveTo(-6, 12, -9, 4); ctx.stroke();
    const barrel = (dx, dy, far) => {
      const B = () => { ctx.roundRect(dx, dy, 15, 7.5, 2.4); };
      fillPath(ctx, far ? pal.binoSh : pal.bino, B);
      if (!far) { shadeGrad(ctx, light, B, 0, dy + 7.5, 0, dy + 2, 0.35); rimLight(ctx, light, B, 1, 1.2); }
      fillPath(ctx, far ? pal.binoSh : pal.binoHi, () => ctx.roundRect(dx + 11.5, dy - 0.8, 4.8, 9.1, 1.6));
      fillPath(ctx, pal.lens, () => ctx.ellipse(dx + 16.2, dy + 3.75, 0.9, 3, 0, 0, TAU));
    };
    barrel(4, -10, true);
    fillPath(ctx, pal.binoSh, () => ctx.rect(8, -4, 4, 3));
    barrel(1, -5, false);
  } else {
    eye(ctx, 4.5, -3.2, 2.6, { blink: s.blink, iris: pal.iris, pupil: 0.68, dark: pal.eye });
  }
  ctx.restore();
}

export default spec;
