// Authoring aid for data/purplefrog.json (schema 1). Run: node tools/author-purplefrog.mjs
// Purple frog (Nasikabatrachus sahyadrensis). Silhouette marks: one bloated,
// slate-purple dome with no neck, a small pale pointed snout, a tiny eye, and
// short limbs with pale hands and feet. It is endearing because it is round
// and slow, not because it is drawn as some other frog.
// Body plan: hopper on four feet (gait.hop). It breathes through its throat.
import { tintPalette } from '../engine/shading.js';
import { blob, tube, ellipse, ellipsePts, shift, write } from './author-lib.mjs';

// ---------------------------------------------------------------- outlines
// Local units, origin on the ground under the belly, +x forward, +y down.
const BODY = [[52.6, -15.8], [49, -18.2], [44.5, -21], [39.5, -25], [34, -30.5], [27, -36.5], [17.5, -44.8], [4, -50.4], [-13, -50.6], [-29, -44.5], [-39, -32], [-40.4, -17], [-32, -6], [-12, -2.8], [10, -3], [26, -4.4], [37, -6.6], [44, -9.4], [49, -12], [52.4, -14]];
const SNOUT = ellipsePts(51.2, -15.1, 2.1, 1.75, -24);
const THROAT = [[45, -11], [38, -7.4], [30, -5.4], [24.6, -8.4], [30, -12.4], [38, -12.4]];
const THROAT_OUT = [[46.4, -10.2], [42, -3.6], [31.4, -0.8], [22.4, -6], [29, -12.8], [38, -12.6]];
const GLOSS = tube([[-27, -43], [-11, -47.2], [5, -46.6], [17, -41.6]], [1, 3.6, 3.6, 1]);
const GLOSS_IN = tube([[-19, -45.6], [-8, -47.6], [3, -47.2], [10, -45.2]], [0.5, 1.5, 1.5, 0.5]);
const GLOSS2 = tube([[29.5, -31], [34, -27.6], [38.5, -24]], [0.6, 2.2, 0.6]);
const GLOSS3 = tube([[-37.5, -30], [-38.4, -23], [-37, -16]], [0.6, 2, 0.6]);
const FOLD = tube([[29.5, -34], [26.6, -27], [26.4, -20.5], [28, -15.5]], [0.5, 1.2, 1.2, 0.5]);
const EYE = [37.4, -23.4];
const lid = (drop) => blob([[EYE[0] - 1.7, EYE[1] - 0.2], [EYE[0] - 1.1, EYE[1] - 1.4], [EYE[0], EYE[1] - 1.8], [EYE[0] + 1.1, EYE[1] - 1.4], [EYE[0] + 1.7, EYE[1] - 0.2], [EYE[0] + 1, EYE[1] - 1.2 + drop], [EYE[0], EYE[1] - 1.5 + drop * 1.1], [EYE[0] - 1, EYE[1] - 1.2 + drop]]);

const ARM = { hip: [23, -15], knee: [19.6, -8.6], ankle: [25, -3], toe: [32, 0] };
const armTube = [[22.5, -19], [21, -13], [19.8, -8.6], [22.2, -6], [23.6, -5.4]];
const ARM_W = [10, 9, 7.4, 6.2, 5.6];
const HAND = [[22.4, -6.2], [26.6, -5.8], [30, -4.8], [32.4, -3.4], [33, -1.6], [32.6, 0, 'c'], [27, 0], [22, 0, 'c'], [20.6, -3]];
const HIND = { hip: [-30, -16], knee: [-14, -10], ankle: [-33, -4], toe: [-18, 0] };
const THIGH = ellipsePts(-22, -13.4, 13.4, 9, 21);
const SHANK = ellipsePts(-23.5, -7.2, 12.4, 4.8, -17);
const FOOT = [[-36, -6], [-30.5, -6.2], [-23, -5], [-17.6, -3.8], [-15.4, -2.2], [-15.6, 0, 'c'], [-24, 0], [-34.5, 0, 'c'], [-37.4, -2.6]];
const HAND_TIP = [[30.2, -4.4], [32.4, -3.2], [33, -1.6], [32.6, 0, 'c'], [29.6, 0, 'c'], [30.6, -2.2]];
const FOOT_EDGE = tube([[-33, -0.9], [-25, -1.1], [-18, -1.2], [-15.8, -1.6]], [0.9, 1.5, 1.5, 0.9]);
const THIGH_CAST = shift(ellipsePts(-22, -13.4, 14.6, 10, 21), 1.5, 2.6);
const FAR = [6, -1.6];
const leg = (id, J, dx, dy, extra) => ({
  id, parent: 'body',
  joints: { hip: [J.hip[0] + dx, J.hip[1] + dy], knee: [J.knee[0] + dx, J.knee[1] + dy], ankle: [J.ankle[0] + dx, J.ankle[1] + dy], toe: [J.toe[0] + dx, dy] },
  heel: 0, ...extra,
});
const arm = (id, dx, dy) => leg(id, ARM, dx, dy, { bend: -1, blend: [3, 0.4], limit: { flex: [0, 150] }, lift: 5, fold: 26 });
const hind = (id, dx, dy) => leg(id, HIND, dx, dy, { bend: 1, blend: [3, 0.4], limit: { flex: [0, 172] }, lift: 6.5, fold: -14 });
const limbParts = (s, sfx, dx, dy, limb, pale) => [
  { id: `shank${sfx}`, surface: limb, bind: `leg${sfx}H.lower`, d: blob(shift(SHANK, dx, dy)) },
  { id: `foot${sfx}`, surface: limb, bind: `leg${sfx}H.foot`, d: blob(shift(FOOT, dx, dy)) },
  { id: `footEdge${sfx}`, surface: pale, bind: `leg${sfx}H.foot`, minPx: 40, d: blob(shift(FOOT_EDGE, dx, dy)) },
  { id: `forearm${sfx}`, surface: limb, bind: `leg${sfx}F.lower`, d: blob(shift(ellipsePts(22.3, -6.2, 5.6, 3.5, 46), dx, dy)) },
  { id: `arm${sfx}`, surface: limb, bind: `leg${sfx}F.upper`, d: blob(shift(ellipsePts(21.4, -12.6, 7.4, 4.9, 118), dx, dy)) },
  { id: `hand${sfx}`, surface: limb, bind: `leg${sfx}F.foot`, d: blob(shift(HAND, dx, dy)) },
  { id: `handTip${sfx}`, surface: pale, bind: `leg${sfx}F.foot`, minPx: 40, d: blob(shift(HAND_TIP, dx, dy)) },
];

// ------------------------------------------------------------------ palette
const day = {
  skin: '#5d5570', skinHi: '#6f6783', skinShade: '#443d55', skinLight: '#b3acc6', skinMid: '#4f4862', gloss: '#8179a0', glossIn: '#aaa4c4',
  limb: '#575068', limbHi: '#686079', limbShade: '#403a50', far: '#3c3649', farPale: '#6c667a',
  pale: '#aaa5b4', paleShade: '#8b8696', snout: '#d2cfd6', throat: '#7d7591', throatShade: '#655d79',
  ring: '#9790a8', eye: '#120f17', glint: '#ffffff', lid: '#514a63', mouth: '#48415a',
};
const dusk = { ...tintPalette(day, '#cdbcd0', 0.74), skinLight: '#dba794', glint: '#ffe9d6', gloss: '#5a5068', glossIn: '#7b6f88', snout: '#b3a8b0' };

const data = {
  schema: 1,
  id: 'purplefrog',
  name: 'Purple frog',
  about: 'Local units: origin on the ground under the belly, +x forward, +y down. Angles in degrees, positive = clockwise on screen. Body plan: hopper on four feet (gait.hop): forefeet leave first and land first. Idle: the throat pumps (breath on throat:out).',
  height: 50,
  sizes: { map: 32, ui: 110 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'far' },
    farPale: { base: 'farPale' },
    skin: { base: 'skin', hi: 'skinHi', shade: 'skinShade', rim: 'skinLight', hiScale: 0.68, shadeScale: 1.25, rimAbove: -56 },
    belly: { base: 'belly' },
    gloss: { base: 'gloss', mark: true },
    glossIn: { base: 'glossIn', mark: true },
    fold: { base: 'skinMid', mark: true },
    cast: { base: 'skinShade' },
    throat: { base: 'throat', shade: 'throatShade', shadeScale: 0.5 },
    snout: { base: 'snout' },
    limb: { base: 'limb', hi: 'limbHi', shade: 'limbShade', hiScale: 0.22, shadeScale: 0.6 },
    pale: { base: 'pale', shade: 'paleShade', shadeScale: 0.3 },
    mouth: { base: 'mouth' },
    ring: { base: 'ring' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'body', parent: 'root', pivot: [0, -3], limit: { rot: [-18, 14] } },
  ],
  legs: [arm('legNF', 0, 0), hind('legNH', 0, 0), arm('legFF', ...FAR), hind('legFH', ...FAR)],
  chains: [],
  parts: [
    ...limbParts(null, 'F', FAR[0], FAR[1], 'far', 'farPale'),
    { id: 'body', surface: 'skin', bind: 'body', d: blob(BODY) },
    { id: 'gloss', surface: 'gloss', over: 'skin', bind: 'body', d: blob(GLOSS) },
    { id: 'glossIn', surface: 'glossIn', over: 'skin', bind: 'body', minPx: 60, d: blob(GLOSS_IN) },
    { id: 'gloss2', surface: 'gloss', over: 'skin', bind: 'body', minPx: 60, d: blob(GLOSS2) },
    { id: 'gloss3', surface: 'gloss', over: 'skin', bind: 'body', minPx: 60, d: blob(GLOSS3) },
    { id: 'fold', surface: 'fold', over: 'skin', bind: 'body', minPx: 60, d: blob(FOLD) },
    { id: 'thighCast', surface: 'cast', over: 'skin', bind: 'legNH.upper', d: blob(THIGH_CAST) },
    { id: 'throat', surface: 'throat', bind: 'body', d: blob(THROAT), shapes: { out: blob(THROAT_OUT) } },
    { id: 'snout', surface: 'snout', bind: 'body', d: blob(SNOUT) },
    { id: 'mouth', surface: 'mouth', bind: 'body', minPx: 60, d: blob(tube([[50.4, -13], [46.6, -11.2], [42.4, -10.6]], [0.4, 0.8, 0.4])) },
    ...limbParts(null, 'N', 0, 0, 'limb', 'pale'),
    { id: 'thighN', surface: 'limb', bind: 'legNH.upper', d: blob(THIGH) },
    { id: 'eyeRing', surface: 'ring', bind: 'body', d: ellipse(EYE[0], EYE[1], 1.65, 1.65) },
    { id: 'eye', surface: 'eye', bind: 'body', d: ellipse(EYE[0], EYE[1], 1.15, 1.2) },
    { id: 'eyeGlint', surface: 'glint', bind: 'body', minPx: 70, d: ellipse(EYE[0] - 0.35, EYE[1] - 0.4, 0.36, 0.36) },
    { id: 'eyelid', surface: 'lid', bind: 'body', d: lid(0), shapes: { closed: lid(2.8) } },
  ],
  poses: {
    stand: { morph: { 'throat:out': 0.5 } },
    zero: {},
    walk: [],
    hopCrouch: { bones: { root: { y: 1.2, x: -1.5 }, body: { rot: -4, sy: -0.09, sx: 0.04 } } },
    hopPush: { bones: { root: { y: -1.5, x: 4 }, body: { rot: -13, sy: 0.02, sx: 0.05 } } },
    hopAir: { bones: { root: { x: 2 }, body: { rot: -5, sy: -0.02, sx: 0.05 } } },
    hopReach: { bones: { root: { x: 0 }, body: { rot: 7, sy: -0.01, sx: 0.03 } } },
    hopLand: { bones: { root: { y: 1.6, x: -2 }, body: { rot: 4, sy: -0.13, sx: 0.06 } } },
    hopRebound: { bones: { root: { x: -0.5 }, body: { rot: -1, sy: 0.035, sx: -0.015 } } },
    hopSettle: { bones: { body: { sy: -0.02, sx: 0.01 } } },
    puffIn: { bones: { body: { sy: -0.02, sx: 0.01 } }, morph: { 'throat:out': -0.3 } },
    puffUp: { bones: { body: { sy: 0.085, sx: 0.06, rot: -1.5 } }, morph: { 'throat:out': 0.5 } },
    puffHold: { bones: { body: { sy: 0.078, sx: 0.056, rot: -1.2 } }, morph: { 'throat:out': 0.4 } },
    blinkShut: { morph: { 'eyelid:closed': 1 }, bones: { body: { sy: -0.012 } } },
    shiftBack: { bones: { root: { x: -1.6 }, body: { rot: -2.5 } } },
    shiftFwd: { bones: { root: { x: 1 }, body: { rot: 1.5, sy: -0.015 } } },
  },
  clips: {
    hop: { kind: 'hop', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 0.26, pose: 'hopCrouch', ease: 'out' }, { t: 0.38, pose: 'hopPush', ease: 'in' }, { t: 0.5, pose: 'hopAir', ease: 'linear' }, { t: 0.62, pose: 'hopReach', ease: 'linear' }, { t: 0.74, pose: 'hopLand', ease: 'out' }, { t: 0.96, pose: 'hopRebound' }, { t: 1.2, pose: 'hopSettle' }, { t: 1.45, pose: 'zero' }] },
    puff: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 0.5, pose: 'puffIn' }, { t: 1.9, pose: 'puffUp' }, { t: 3.6, pose: 'puffHold' }, { t: 5.2, pose: 'zero' }] },
    swell: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 0.5, pose: 'puffIn' }, { t: 1.9, pose: 'puffUp' }, { t: 3.6, pose: 'puffHold' }, { t: 5.2, pose: 'zero' }] },
    slowBlink: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 0.5, pose: 'blinkShut' }, { t: 1.1, pose: 'blinkShut' }, { t: 1.7, pose: 'zero' }] },
    shuffle: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 0.9, pose: 'shiftBack' }, { t: 1.8, pose: 'shiftFwd' }, { t: 2.7, pose: 'zero' }] },
  },
  special: 'puff',
  gait: {
    about: 'Hopper. The animal sits on a spot fixed to the ground; when the roaming point is `trigger` of a stride ahead it makes one hop of `stride` units to catch up. hop.clip is played once per hop; between takeoff and land (seconds into the clip) the body travels the hop along an arc `height` high. legs: when each foot leaves and lands (forefeet first). speed: usual roaming speed, so a hop every stride / speed seconds.',
    offsets: { legNF: 0, legNH: 0, legFF: 0, legFH: 0 },
    duty: 0.7, stride: 24, speed: 10, reach: 0,
    hop: { clip: 'hop', takeoff: 0.36, land: 0.7, height: 8.5, trigger: 0.5, legs: { legNF: [0.3, 0.66], legFF: [0.31, 0.67], legNH: [0.42, 0.76], legFH: [0.43, 0.77] } },
  },
  springs: {
    belly: { channel: 'body.sy', k: 120, d: 7, drive: [['bodyVy', 0.0016, 0.05]] },
  },
  breath: { period: 1.5, channels: { 'throat:out': 0.5, 'body.sy': 0.006 } },
  blink: { channel: 'eyelid:closed', every: [4, 8], dur: 0.36 },
  shadow: { x: 2, y: 0, rx: 52, ry: 6.2, fadeAt: 40, foot: { rx: 9, ry: 2.4, dx: 0, dy: 0.2 } },
};
// The outlines above were drawn 50 units tall. The engine's light is measured
// in local units (rim, lit top and shade widths set for animals about 100 units
// tall), so the finished frog is written at twice the size.
const K = 2;
const sc = (v) => +(v * K).toFixed(1);
const scPath = (d) => d.replace(/-?\d*\.?\d+/g, (n) => String(sc(+n)));
data.height *= K;
for (const b of data.bones) b.pivot = b.pivot.map(sc);
for (const L of data.legs) { for (const k of Object.keys(L.joints)) L.joints[k] = L.joints[k].map(sc); L.lift *= K; L.blend = L.blend.map(sc); }
for (const p of data.parts) { p.d = scPath(p.d); if (p.shapes) for (const k of Object.keys(p.shapes)) p.shapes[k] = scPath(p.shapes[k]); }
for (const pose of Object.values(data.poses)) if (!Array.isArray(pose)) for (const b of Object.values(pose.bones || {})) { if (b.x) b.x = sc(b.x); if (b.y) b.y = sc(b.y); }
data.gait.stride *= K; data.gait.speed *= K; data.gait.hop.height *= K;
for (const sp of Object.values(data.springs)) sp.drive.forEach((d) => { if (d[0] === 'bodyVy') d[1] /= K; });
const sh = data.shadow; for (const k of ['x', 'y', 'rx', 'ry', 'fadeAt']) sh[k] *= K; for (const k of ['rx', 'ry', 'dx', 'dy']) sh.foot[k] *= K;
write(data);
