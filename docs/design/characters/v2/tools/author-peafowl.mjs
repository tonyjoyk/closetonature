// Authoring aid for data/peafowl.json (schema 1). Run: node tools/author-peafowl.mjs
// Indian peafowl, male. Silhouette marks: upright blue S-neck, small head with
// a fan crest, long drooping green train with eyespots, long bare legs.
// The JSON it writes is the source from here on (see author-elephant.mjs).
import { tintPalette } from '../engine/shading.js';
import { blob, tube, ellipse, ellipsePts, shift, turn, polar, write } from './author-lib.mjs';

// ---------------------------------------------------------------- outlines
// Local units, origin on the ground under the body, +x forward, +y down.
// The rest pose stands 2.5 units taller than the standing pose.
const BODY = [[15, -61], [21.5, -53], [22.5, -44], [18, -35], [8, -30], [-5, -29.5], [-16, -33.5], [-23, -41], [-24, -49], [-17, -56.5], [-5, -61], [6, -63]];
const NECK_C = [[10, -52], [14.5, -63], [15.5, -73], [16.5, -82], [20, -91]];
const NECK_W = [23, 17, 12, 10.5, 10.5];
// everything on the head is drawn at natural size, then enlarged about the top of the neck (the "slightly cuter" rule)
const HS = 1.2, HP = [18, -87];
const hs = ([x, y, f]) => [HP[0] + (x - HP[0]) * HS, HP[1] + (y - HP[1]) * HS, f];
const HEAD = [[13.5, -92.5], [15.5, -98.5], [21, -101], [26.5, -99.5], [29.5, -95], [29, -90], [25, -86.5], [19, -86], [15, -88.5]].map(hs);
const BEAK = [[27, -96.5, 'c'], [33.5, -93.8], [37.5, -91, 'c'], [32.5, -89.8], [27.5, -88.6, 'c']].map(hs);
const EYE = hs([24.2, -94.2]);
const O = [-10, -53]; // where the train leaves the back; the fan opens about it

// the folded train: a long teardrop from the middle of the back to near the ground
const TRAIN_C = [[-8, -55], [-27, -48.5], [-45, -40.5], [-63, -31.5], [-81, -22], [-98, -13.5]];
const TRAIN_W = [15, 22, 22.5, 19.5, 15, 9];
const TRAIN = tube(TRAIN_C, TRAIN_W, { startCap: 0.45 });
// raised for the fan: lifted and drawn in, so it becomes the fan's lowest rear feathers
const up = (pts) => turn(pts, O, 24, 0.24);
const along = (t) => { // point and normal on the train centre line, t in segments
  const i = Math.min(TRAIN_C.length - 2, Math.floor(t)), f = t - i, a = TRAIN_C[i], b = TRAIN_C[i + 1];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], n: [-(b[1] - a[1]) / len, (b[0] - a[0]) / len], seg: i, deg: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
};
const TRAIN_SPOTS = [[1.25, -4.2, 3.6], [1.95, 4.4, 3.8], [2.6, -4, 3.7], [3.25, 3.4, 3.5], [3.85, -2.6, 3.2], [4.4, 1.6, 2.8]].map(([t, off, r]) => {
  const { p, n, seg, deg } = along(t);
  return { c: [p[0] + n[0] * off, p[1] + n[1] * off], r, seg, deg };
});

// the fan: a broad half-disc behind the bird, seen three-quarters on
const R = 80, RX = 0.8;
const fanPt = (deg, r) => [O[0] + Math.cos(deg * Math.PI / 180) * r * RX, O[1] + Math.sin(deg * Math.PI / 180) * r];
const A0 = 186, A1 = 348;
// folded away it is the same shape, small and half as wide, hidden behind the rump
const C0 = 178, C1 = 290, SHUT = 0.11;
const fanShape = (r, open, n = 13) => {
  const arc = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return open ? fanPt(A1 + (A0 - A1) * t, r * (i % 2 ? 0.972 : 1)) : fanPt(C1 + (C0 - C1) * t, r * SHUT);
  });
  return open ? [[O[0] + 7, O[1] + 5], ...arc, [O[0] - 5, O[1] + 7]] : [[O[0] + 2, O[1] + 2], ...arc, [O[0] - 2, O[1] + 3]];
};
const fanSpots = [];
[[0.79, 9, 4.6], [0.5, 8, 3.9]].forEach(([k, n, r], row) => {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, a = A1 + (A0 - A1) * (0.04 + 0.92 * t);
    fanSpots.push({ open: fanPt(a, R * k), closed: fanPt(C1 + (C0 - C1) * (0.04 + 0.92 * t), R * k * SHUT), r, deg: a });
  }
});

const WING = [[11, -55], [3, -60], [-9, -59], [-19, -54], [-27, -46], [-19, -42.5], [-7, -42], [5, -45.5], [11.5, -50]];
const WING_BARS = [[-17, -53.5, -11, -44], [-9.5, -57.5, -3.5, -44], [-1.5, -58.5, 4, -47]].map(([x0, y0, x1, y1]) => tube([[x0, y0], [(x0 + x1) / 2 + 1.2, (y0 + y1) / 2], [x1, y1]], [1.6, 2.6, 1.4]));
const PRIMARY = [[-6, -43], [-18, -43.5], [-28, -46], [-34, -40], [-24, -36.5], [-10, -37.5]];
const BELLY = [[20, -40], [12, -37], [0, -36], [-12, -38], [-24, -44], [-22, -34], [-8, -26], [10, -26], [20, -32]];
const crest = () => {
  const base = hs([19.5, -99.5]), out = [];
  [-34, -17, 0, 17, 34].forEach((a, i) => {
    const tip = polar(base, -90 - 8 + a, 13 - Math.abs(a) * 0.06);
    out.push({ stalk: tube([base, tip], [1.5, 0.9], { startCap: 0.2 }), tip: ellipsePts(tip[0], tip[1], 2.5, 2.1, -98 + a) });
  });
  return out;
};
const CREST = crest();

const LEG = { hip: [1, -34], knee: [-4, -18], ankle: [2, -2.5], toe: [8, 0] };
const legTube = (dx, dy) => shift(tube([[2, -38], [0, -28], [-4, -18], [-1.2, -10], [2, -3]], [10, 7.5, 3.6, 2.9, 3], { startCap: 0.3 }), dx, dy);
const foot = (dx, dy) => shift([[1.2, -4.6], [5, -3.2], [10, -1.9], [14, -1.4], [14.8, 0, 'c'], [6, 0], [0, 0], [-4.6, 0, 'c'], [-4.4, -1.2], [-1, -2.4]], dx, dy);
const leg = (id, dx, dy) => ({
  id, parent: 'body',
  joints: { hip: [LEG.hip[0] + dx, LEG.hip[1] + dy], knee: [LEG.knee[0] + dx, LEG.knee[1] + dy], ankle: [LEG.ankle[0] + dx, LEG.ankle[1] + dy], toe: [LEG.toe[0] + dx, dy] },
  bend: -1, blend: [3, 1.6], limit: { flex: [0, 100] }, lift: 5.5, fold: 34, heel: 24,
});
const FAR = [3.5, -1.4];
const lid = (drop) => blob([[EYE[0] - 3.1, EYE[1] - 0.5], [EYE[0] - 2, EYE[1] - 2.7], [EYE[0], EYE[1] - 3.4], [EYE[0] + 2, EYE[1] - 2.7], [EYE[0] + 3.1, EYE[1] - 0.5], [EYE[0] + 1.9, EYE[1] - 2.3 + drop], [EYE[0], EYE[1] - 2.9 + drop * 1.1], [EYE[0] - 1.9, EYE[1] - 2.3 + drop]]);

// ------------------------------------------------------------------ palette
const day = {
  blue: '#2f62a8', blueHi: '#4a80c4', blueShade: '#234a86', blueLight: '#a9cdea', belly: '#27375a',
  train: '#3f8068', trainHi: '#56977c', trainShade: '#2e6455', trainLight: '#b4dfc4', fanCore: '#34705c',
  ring: '#c9a04c', spot: '#27407f', buff: '#cdb891', buffHi: '#dccaa6', buffShade: '#a8946f', bar: '#6f5d48', chestnut: '#a8623a',
  leg: '#a39483', legFar: '#7f7265', beak: '#d9cfbb', white: '#f4f0e6', crest: '#2a558f', crestTip: '#3b7a9c',
  eye: '#16110f', glint: '#ffffff', lid: '#1f447c',
};
const dusk = { ...tintPalette(day, '#cdbcd0', 0.74), blueLight: '#e9b9a4', trainLight: '#6f9a88', white: '#d9cbc8', glint: '#ffe9d6', blue: '#27497e', blueHi: '#34598f', train: '#35625a', trainHi: '#417166', ring: '#b0864a', leg: '#7a6a66' };

const spotParts = (prefix, list, bindOf, shapesOf) => [
  ...list.map((s, i) => ({ id: `${prefix}Ring${i}`, surface: 'ring', bind: bindOf(s), ...shapesOf(s, 1) })),
  ...list.map((s, i) => ({ id: `${prefix}Eye${i}`, surface: 'spot', bind: bindOf(s), minPx: 70, ...shapesOf(s, 0.56) })),
];

const data = {
  schema: 1,
  id: 'peafowl',
  name: 'Indian peafowl',
  about: 'Male. Local units: origin on the ground under the body, +x forward, +y down. Angles in degrees, positive = clockwise on screen. Body plan: walker on two legs with a bird head-bob (gait.headBob). The special opens the tail fan.',
  height: 116,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'legFar' },
    leg: { base: 'leg' },
    fan: { base: 'train', hi: 'trainHi', shade: 'trainShade', rim: 'trainLight', hiScale: 0.6 },
    fanCore: { base: 'fanCore' },
    blue: { base: 'blue', hi: 'blueHi', shade: 'blueShade', rim: 'blueLight', hiScale: 0.42, rimAbove: -58 },
    belly: { base: 'belly' },
    train: { base: 'train', shade: 'trainShade', rim: 'trainLight', shadeScale: 0.9 },
    ring: { base: 'ring' },
    spot: { base: 'spot' },
    primary: { base: 'chestnut' },
    wing: { base: 'buff', hi: 'buffHi', shade: 'buffShade', hiScale: 0.2, shadeScale: 0.5 },
    bar: { base: 'bar' },
    beak: { base: 'beak' },
    white: { base: 'white' },
    crest: { base: 'crest' },
    crestTip: { base: 'crestTip' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'body', parent: 'root', pivot: [0, -44], limit: { rot: [-8, 8] } },
    { id: 'head', parent: 'body', pivot: [18, -87], limit: { rot: [-14, 14] } },
    { id: 'crest', parent: 'head', pivot: hs([19.5, -99.5]).slice(0, 2), limit: { rot: [-16, 16] } },
  ],
  legs: [leg('legN', 0, 0), leg('legF', FAR[0], FAR[1])],
  chains: [
    { id: 'train', parent: 'body', joints: TRAIN_C, stiff: [0.24, 0.07], drag: 0.9, gravity: 20, inertia: 0.3, limit: { bend: 30 } },
  ],
  parts: [
    { id: 'fan', surface: 'fan', bind: 'body', d: blob(fanShape(R, false)), shapes: { open: blob(fanShape(R, true)) } },
    { id: 'fanCore', surface: 'fanCore', bind: 'body', follows: 'fan', d: blob(fanShape(R * 0.4, false)), shapes: { open: blob(fanShape(R * 0.4, true)) } },
    ...spotParts('fan', fanSpots, () => 'body', (s, k) => ({ follows: 'fan', d: ellipse(s.closed[0], s.closed[1], 0.5 * k, 0.5 * k, s.deg - 90), shapes: { open: ellipse(s.open[0], s.open[1], s.r * k * 0.86, s.r * k, s.deg - 90) } })),
    { id: 'legF', surface: 'far', bind: { chain: 'legF' }, d: blob(legTube(...FAR)) },
    { id: 'footF', surface: 'far', bind: 'legF.foot', d: blob(foot(...FAR)) },
    { id: 'legN', surface: 'leg', bind: { chain: 'legN' }, d: blob(legTube(0, 0)) },
    { id: 'footN', surface: 'leg', bind: 'legN.foot', d: blob(foot(0, 0)) },
    { id: 'beak', surface: 'beak', bind: 'head', d: blob(BEAK) },
    { id: 'body', surface: 'blue', bind: 'body', d: blob(BODY) },
    { id: 'neck', surface: 'blue', bind: { blend: ['body', 'head'], from: [12, -58], to: [18, -86] }, d: blob(tube(NECK_C, NECK_W, { startCap: 0.3 })) },
    { id: 'head', surface: 'blue', bind: 'head', d: blob(HEAD) },
    { id: 'belly', surface: 'belly', over: 'blue', bind: 'body', d: blob(BELLY) },
    { id: 'primary', surface: 'primary', bind: 'body', d: blob(PRIMARY) },
    { id: 'train', surface: 'train', bind: { chain: 'train' }, d: blob(TRAIN), shapes: { up: blob(up(TRAIN)) } },
    ...spotParts('train', TRAIN_SPOTS, (s) => `train.${s.seg}`, (s, k) => ({ follows: 'train', d: ellipse(s.c[0], s.c[1], s.r * k, s.r * k * 0.82, s.deg), shapes: { up: blob(up(ellipsePts(s.c[0], s.c[1], s.r * k, s.r * k * 0.82, s.deg))) } })),
    { id: 'wing', surface: 'wing', bind: 'body', d: blob(WING) },
    ...WING_BARS.map((b, i) => ({ id: `wingBar${i}`, surface: 'bar', bind: 'body', minPx: 90, d: blob(b) })),
    ...CREST.map((c, i) => ({ id: `crestStalk${i}`, surface: 'crest', bind: 'crest', d: blob(c.stalk) })),
    ...CREST.map((c, i) => ({ id: `crestTip${i}`, surface: 'crestTip', bind: 'crest', d: blob(c.tip) })),
    { id: 'eyePatchUp', surface: 'white', bind: 'head', d: blob(tube([[20, -96.6], [23.6, -98], [27.2, -96.6]].map(hs), [1.4, 2.6, 1.4])) },
    { id: 'eyePatchLow', surface: 'white', bind: 'head', d: blob([[19, -92.5], [22, -91.4], [26, -91.6], [28, -93], [27, -89.4], [23, -88.2], [20, -89.6]].map(hs)) },
    { id: 'eye', surface: 'eye', bind: 'head', d: ellipse(EYE[0], EYE[1], 2.7, 2.8) },
    { id: 'eyeGlint', surface: 'glint', bind: 'head', minPx: 90, d: ellipse(EYE[0] - 0.8, EYE[1] - 1, 0.95, 0.95) },
    { id: 'eyelid', surface: 'lid', bind: 'head', d: lid(0), shapes: { closed: lid(5.2) } },
  ],
  poses: {
    stand: { bones: { root: { y: 2.5 } } },
    zero: {},
    walk: [
      { at: 0.02, pose: { bones: { body: { y: 0.9, rot: 0.8 } }, chains: { train: [0.8, 0.8, 0.6, 0.4, 0] } } },
      { at: 0.29, pose: { bones: { body: { y: -0.7, rot: -0.7 } }, chains: { train: [-0.8, -0.6, -0.4, -0.2, 0] } } },
      { at: 0.52, pose: { bones: { body: { y: 0.9, rot: 0.8 } }, chains: { train: [0.8, 0.8, 0.6, 0.4, 0] } } },
      { at: 0.79, pose: { bones: { body: { y: -0.7, rot: -0.7 } }, chains: { train: [-0.8, -0.6, -0.4, -0.2, 0] } } },
    ],
    lookUp: { bones: { head: { rot: -7, y: -3.2, x: -1 }, body: { rot: -1.2 } } },
    lookUpHold: { bones: { head: { rot: -6, y: -3, x: -0.8 }, body: { rot: -1 } } },
    peer: { bones: { head: { rot: 8, x: 3.5, y: 2 }, body: { rot: 1.2 } } },
    trainLift: { bones: { body: { rot: -1 } }, chains: { train: [5, 3, 2, 1, 0] } },
    trainDrop: { chains: { train: [-2, -1.5, -1, 0, 0] } },
    fanReady: { bones: { body: { rot: -2.5, y: 0.6 }, head: { rot: 3, x: 1 } }, chains: { train: [3, 2, 1, 0, 0] }, morph: { 'train:up': 0.12 } },
    fanOpen: { bones: { body: { rot: -5 }, head: { rot: 2, x: -2, y: -1 } }, morph: { 'train:up': 1, 'fan:open': 1 } },
    fanHold: { bones: { body: { rot: -4.4 }, head: { rot: 0.5, x: -1.6, y: -1.4 } }, morph: { 'train:up': 1, 'fan:open': 0.985 } },
  },
  clips: {
    lookUp: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 1.1, pose: 'lookUp' }, { t: 2.6, pose: 'lookUpHold' }, { t: 3.8, pose: 'zero' }] },
    peer: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1.2, pose: 'peer' }, { t: 2.2, pose: 'peer' }, { t: 3.4, pose: 'zero' }] },
    trainSettle: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1.2, pose: 'trainLift' }, { t: 2.3, pose: 'trainDrop' }, { t: 3.4, pose: 'zero' }] },
    fan: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 0.9, pose: 'fanReady' }, { t: 3.3, pose: 'fanOpen' }, { t: 6.3, pose: 'fanHold' }, { t: 9, pose: 'zero' }] },
  },
  special: 'fan',
  gait: {
    about: 'Two legs half a cycle apart. headBob: the head holds still over the ground while the body moves on, then thrusts forward, once per step (per: 2). amp = hold * stride / per is a full hold.',
    offsets: { legN: 0, legF: 0.5 },
    duty: 0.62, stride: 34, speed: 24, reach: 0.15,
    headBob: { bone: 'head', per: 2, hold: 0.62, amp: 9.6, phase: 0.04, dip: 0.5 },
  },
  springs: {
    crest: { channel: 'crest.rot', k: 150, d: 8, drive: [['headVx', -0.22, 9], ['headVr', -0.25, 6], ['accel', -0.05, 4]] },
  },
  breath: { period: 3.6, channels: { 'body.sy': 0.012, 'head.y': -0.25 } },
  blink: { channel: 'eyelid:closed', every: [2.8, 6], dur: 0.2 },
  shadow: { x: -24, y: 0, rx: 68, ry: 6.5, foot: { rx: 9, ry: 2.8, dx: -1, dy: 0.3 } },
};
write(data);
