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
const BODY = [[47, -22.5], [41.5, -28.5], [32, -36.5], [18, -45], [1, -50], [-17, -49], [-33, -41.5], [-43, -28.5], [-42.5, -14.5], [-33, -5.5], [-12, -2.8], [10, -3], [26, -5.5], [37, -11], [44, -16.5], [46.6, -19.6]];
const SNOUT = [[47, -22.5], [43.6, -26.6], [39.6, -25.6], [39, -21], [41.6, -17.6], [45, -18.2], [46.8, -19.8]];
const THROAT = [[42, -17.4], [38, -11.2], [30, -6.6], [24, -8.4], [30, -13], [37, -17]];
const THROAT_OUT = [[43.4, -17.2], [41.6, -8.8], [32, -3.2], [22.6, -7], [30, -13], [37, -17]];
const BELLY = [[38, -12], [24, -8.5], [6, -7.5], [-14, -8], [-32, -12], [-40, -20], [-36, -4], [-12, 0], [14, 0], [34, -3]];
const GLOSS = ellipsePts(-5, -41.5, 17, 3, -3);
const EYE = [31.6, -29.6];
const lid = (drop) => blob([[EYE[0] - 3.4, EYE[1] - 0.3], [EYE[0] - 2.2, EYE[1] - 2.8], [EYE[0], EYE[1] - 3.6], [EYE[0] + 2.2, EYE[1] - 2.8], [EYE[0] + 3.4, EYE[1] - 0.3], [EYE[0] + 2.1, EYE[1] - 2.5 + drop], [EYE[0], EYE[1] - 3.1 + drop * 1.1], [EYE[0] - 2.1, EYE[1] - 2.5 + drop]]);

const ARM = { hip: [22, -16], knee: [18.6, -9], ankle: [24, -3], toe: [31, 0] };
const armTube = [[21.5, -20], [20, -13.5], [18.8, -9], [21.5, -5.6], [23.4, -4.4]];
const ARM_W = [10, 9, 7.4, 6.2, 5.6];
const HAND = [[21.4, -5.6], [26, -5], [31.4, -2.6], [33.4, 0, 'c'], [27, 0], [21, 0, 'c'], [20, -2.6]];
const HIND = { hip: [-30, -16], knee: [-14, -10], ankle: [-33, -4], toe: [-18, 0] };
const THIGH = ellipsePts(-22, -13.4, 13.4, 9, 21);
const SHANK = ellipsePts(-23.5, -7.2, 12.4, 4.8, -17);
const FOOT = [[-36, -6], [-30.5, -6.2], [-22, -3.8], [-16, -2], [-15.4, 0, 'c'], [-24, 0], [-34.5, 0, 'c'], [-37.4, -2.6]];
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
  { id: `foot${sfx}`, surface: pale, bind: `leg${sfx}H.foot`, d: blob(shift(FOOT, dx, dy)) },
  { id: `arm${sfx}`, surface: limb, bind: { chain: `leg${sfx}F` }, d: blob(shift(tube(armTube, ARM_W, { startCap: 0.3 }), dx, dy)) },
  { id: `hand${sfx}`, surface: pale, bind: `leg${sfx}F.foot`, d: blob(shift(HAND, dx, dy)) },
];

// ------------------------------------------------------------------ palette
const day = {
  skin: '#74678a', skinHi: '#887b9d', skinShade: '#584c6c', skinLight: '#c3b8d2', skinMid: '#685b7d', gloss: '#978bab',
  belly: '#8a7e98', limb: '#6d6083', limbHi: '#7f7295', limbShade: '#54486a', far: '#4f4462', farPale: '#84747f',
  pale: '#c2adb9', paleShade: '#a08c98', snout: '#cdb6be', throat: '#8e819f', throatShade: '#73668a',
  ring: '#a898b8', eye: '#15101a', glint: '#ffffff', lid: '#665a7b', mouth: '#4c405e',
};
const dusk = { ...tintPalette(day, '#cdbcd0', 0.74), skinLight: '#dba794', glint: '#ffe9d6', gloss: '#6b5d76' };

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
    skin: { base: 'skin', hi: 'skinHi', shade: 'skinShade', rim: 'skinLight', hiScale: 0.62, shadeScale: 1.1, rimAbove: -26 },
    belly: { base: 'belly' },
    gloss: { base: 'gloss' },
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
    { id: 'throat', surface: 'throat', bind: 'body', d: blob(THROAT), shapes: { out: blob(THROAT_OUT) } },
    { id: 'body', surface: 'skin', bind: 'body', d: blob(BODY) },
    { id: 'belly', surface: 'belly', over: 'skin', bind: 'body', d: blob(BELLY) },
    { id: 'gloss', surface: 'gloss', over: 'skin', bind: 'body', minPx: 60, d: blob(GLOSS) },
    { id: 'thighCast', surface: 'cast', over: 'skin', bind: 'legNH.upper', d: blob(THIGH_CAST) },
    { id: 'snout', surface: 'snout', bind: 'body', d: blob(SNOUT) },
    { id: 'mouth', surface: 'mouth', bind: 'body', minPx: 90, d: blob(tube([[45.4, -19.4], [41, -18.2], [36, -19.2]], [0.7, 1.1, 0.6])) },
    ...limbParts(null, 'N', 0, 0, 'limb', 'pale'),
    { id: 'thighN', surface: 'limb', bind: 'legNH.upper', d: blob(THIGH) },
    { id: 'eyeRing', surface: 'ring', bind: 'body', d: ellipse(EYE[0], EYE[1], 3.5, 3.5) },
    { id: 'eye', surface: 'eye', bind: 'body', d: ellipse(EYE[0], EYE[1], 2.5, 2.6) },
    { id: 'eyeGlint', surface: 'glint', bind: 'body', minPx: 70, d: ellipse(EYE[0] - 0.8, EYE[1] - 0.9, 0.8, 0.8) },
    { id: 'eyelid', surface: 'lid', bind: 'body', d: lid(0), shapes: { closed: lid(5.6) } },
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
  shadow: { x: 0, y: 0, rx: 54, ry: 6.2, fadeAt: 40, foot: { rx: 9, ry: 2.4, dx: 0, dy: 0.2 } },
};
write(data);
