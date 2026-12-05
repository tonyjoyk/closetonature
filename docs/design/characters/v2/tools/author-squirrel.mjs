// Authoring aid for data/squirrel.json (schema 1). Run: node tools/author-squirrel.mjs
// Silhouette marks: the long bushy tail carried up behind, a low hunched
// body, a round head with tufted ears, and maroon above with cream below.
import { blob, tube, ellipse, shift, pawFoot, legDef, eyeParts, duskOf, writeSpecies, scaleSpecies, ABOUT } from './quadruped-lib.mjs';

// ---------------------------------------------------------------- outlines
const BODY = [[19, -31], [24, -23], [21.5, -13.5], [10, -9.2], [-6, -8.6], [-20, -10], [-28.5, -17], [-30, -27], [-24.5, -35.5], [-13, -40], [0, -39.5], [11, -36]];
const HEAD = [[12, -37], [19.5, -43], [28, -43], [34.5, -39], [39, -33], [43.5, -28.5], [43.2, -24.4], [37, -21.6], [29, -20], [21.5, -20.6], [14.5, -25], [10.5, -31]];
const EAR = [[19.4, -40.5], [19.4, -45.8], [22.6, -49], [25.8, -45.8], [26, -40.8], [22.8, -39]];
const CHEEK = [[15.5, -26], [22, -28.6], [29.5, -28.2], [35, -29.6], [40.5, -29.4], [42.6, -26.6], [42.2, -24.6], [36.6, -22.2], [29, -20.6], [21.8, -21.2], [15.6, -24.2]];
const BELLY = [[22.8, -25], [23.4, -17], [20, -11.4], [9.6, -9.8], [-6, -9.2], [-17, -10.6], [-11, -14.6], [1, -15.6], [10, -18.4], [16.4, -23.6]];
const TAIL_C = [[-26, -23], [-36, -30], [-44, -40], [-49, -52], [-54, -63], [-63, -70]];
const TAIL_W = [11, 17.5, 21.5, 22.5, 19.5, 13.5];

// arm: the elbow points back; leg: the knee points forward under a big thigh
const FORE = { hip: [14, -19], knee: [13, -11], ankle: [14.8, -3.6], toe: [20.2, 0], bend: -1, blend: [4, 1.5], flex: [0, 120] };
const HIND = { hip: [-15, -16.5], knee: [-12.6, -10], ankle: [-15.4, -4], toe: [-6.8, 0], bend: 1, blend: [4.2, 1.5], flex: [0, 150] };
const FORE_C = [[14.4, -26], [14, -19], [13.4, -15], [13, -11], [13.8, -7], [14.8, -4]];
const FORE_W = [10.5, 9, 7, 6, 5.4, 5];
const HIND_C = [[-17.5, -29], [-15, -16.5], [-13.4, -13], [-12.6, -10], [-13.8, -7], [-15.2, -4.2]];
const HIND_W = [20, 11, 7.4, 6.2, 5.6, 5.2];
const HAND = { toe: 4.6, heel: 0.6 }, FOOT = { toe: 7, heel: 1 };
const legTube = (c, w, cap = 0.5) => tube(c, w, { startCap: cap });
const hand = (dx = 0, dy = 0) => blob(shift(pawFoot(FORE.ankle, 5.2, HAND), dx, dy));
const foot = (dx = 0, dy = 0) => blob(shift(pawFoot(HIND.ankle, 5.6, FOOT), dx, dy));
const FAR = { fx: 3.6, hx: 4, y: -1.4 };

// ------------------------------------------------------------------ palette
const day = {
  coat: '#73352c', coatHi: '#8b4336', coatMid: '#632c24', coatShade: '#4e231d', coatLight: '#c98a72', coatFar: '#4c241d',
  tail: '#4f2a25', tailHi: '#683730', tailShade: '#3a201c', tailLight: '#96584a',
  cream: '#ecdcb8', creamShade: '#cdb991', creamFar: '#b5a27d',
  ear: '#5f2b23', nose: '#5a3e3a',
  eye: '#17120f', glint: '#ffffff', lid: '#632c24',
};
const dusk = duskOf(day, { coatLight: '#dba58c', tailLight: '#a8776b', cream: '#c2afa6', creamShade: '#9f8d88', creamFar: '#84736f', glint: '#ffe9d6' });

const far = (pts, dx) => shift(pts, dx, FAR.y);
const BODY_BIND = { blend: ['hips', 'chest'], from: [-14, -24], to: [10, -24] };

const data = {
  schema: 1,
  id: 'squirrel',
  name: 'Malabar giant squirrel',
  about: ABOUT,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    tail: { base: 'tail', hi: 'tailHi', shade: 'tailShade', rim: 'tailLight', hiScale: 0.5, shadeScale: 1 },
    far: { base: 'coatFar' },
    creamFar: { base: 'creamFar' },
    near: { base: 'coat', hi: 'coatHi', shade: 'coatShade', rim: 'coatLight', rimAbove: -22, hiScale: 0.62, shadeScale: 0.8 },
    form: { base: 'coatMid' },
    cream: { base: 'cream', shade: 'creamShade', shadeScale: 0.45 },
    ear: { base: 'ear' },
    nose: { base: 'nose' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'hips', parent: 'root', pivot: [-16, -24], limit: { rot: [-8, 8] } },
    { id: 'chest', parent: 'root', pivot: [14, -24], limit: { rot: [-12, 8] } },
    { id: 'head', parent: 'chest', pivot: [17, -28], limit: { rot: [-26, 18] } },
    { id: 'earN', parent: 'head', pivot: [22.8, -40.5], limit: { rot: [-30, 30] } },
    { id: 'earF', parent: 'head', pivot: [26.8, -41.5], limit: { rot: [-30, 30] } },
  ],
  legs: [
    legDef('legNH', 'hips', HIND, 0, 0, { lift: 1.2, fold: 5, heel: 5 }),
    legDef('legNF', 'chest', FORE, 0, 0, { lift: 1.6, fold: 8, heel: 5 }),
    legDef('legFH', 'hips', HIND, FAR.hx, FAR.y, { lift: 1.2, fold: 5, heel: 5 }),
    legDef('legFF', 'chest', FORE, FAR.fx, FAR.y, { lift: 1.6, fold: 8, heel: 5 }),
  ],
  chains: [
    { id: 'tail', parent: 'hips', joints: TAIL_C, stiff: [0.22, 0.07], drag: 0.9, gravity: 0, inertia: 0.6, limit: { bend: 60 } },
  ],
  parts: [
    { id: 'tail', surface: 'tail', bind: { chain: 'tail' }, d: blob(tube(TAIL_C, TAIL_W, { startCap: 0.2 })) },
    { id: 'legFH', surface: 'far', bind: { chain: 'legFH' }, d: blob(far(legTube(HIND_C, HIND_W, 0.2), FAR.hx)) },
    { id: 'footFH', surface: 'far', bind: 'legFH.foot', d: foot(FAR.hx, FAR.y) },
    { id: 'legFF', surface: 'creamFar', bind: { chain: 'legFF' }, d: blob(far(legTube(FORE_C, FORE_W, 0.2), FAR.fx)) },
    { id: 'handFF', surface: 'creamFar', bind: 'legFF.foot', d: hand(FAR.fx, FAR.y) },
    { id: 'earF', surface: 'far', bind: 'earF', d: blob(shift(EAR, 3.4, -0.6)) },
    { id: 'body', surface: 'near', bind: BODY_BIND, d: blob(BODY) },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(legTube(HIND_C, HIND_W)) },
    { id: 'footNH', surface: 'near', bind: 'legNH.foot', d: foot() },
    { id: 'head', surface: 'near', bind: 'head', d: blob(HEAD) },
    { id: 'haunchForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob([[-24, -27.5], [-14, -28.5], [-7.5, -22], [-7, -14], [-12, -8.5], [-22, -9], [-27.5, -16]]) },
    { id: 'belly', surface: 'cream', bind: BODY_BIND, d: blob(BELLY) },
    { id: 'legNF', surface: 'cream', bind: { chain: 'legNF' }, d: blob(legTube(FORE_C, FORE_W, 0.3)) },
    { id: 'handNF', surface: 'cream', bind: 'legNF.foot', d: hand() },
    { id: 'cheek', surface: 'cream', bind: 'head', d: blob(CHEEK) },
    { id: 'earN', surface: 'ear', bind: 'earN', d: blob(EAR) },
    { id: 'nose', surface: 'nose', bind: 'head', minPx: 70, d: ellipse(42.4, -27, 1.5, 1.3) },
    ...eyeParts(31.6, -33.4, 3, 'head'),
  ],
  poses: {
    stand: { bones: { root: { y: -1 } } },
    zero: {},
    walk: [
      { at: 0.0, pose: { bones: { head: { rot: -2, y: -0.3 }, chest: { rot: -2 }, hips: { rot: -1.5 } }, chains: { tail: [3, 3, 2, 2, 1] } } },
      { at: 0.25, pose: { bones: { head: { rot: 1, y: 0.2 }, chest: { rot: 0 }, hips: { rot: 0 } }, chains: { tail: [0, 0, 0, 0, 0] } } },
      { at: 0.5, pose: { bones: { head: { rot: 3, y: 0.6 }, chest: { rot: 2 }, hips: { rot: 1.5 } }, chains: { tail: [-3, -3, -2, -2, -1] } } },
      { at: 0.75, pose: { bones: { head: { rot: 0, y: 0 }, chest: { rot: 0 }, hips: { rot: 0 } }, chains: { tail: [0, 0, 0, 0, 0] } } },
    ],
    sniffUp: { bones: { head: { rot: -15, y: -0.6 }, chest: { rot: -4 }, earN: { rot: -8 }, earF: { rot: -6 } }, chains: { tail: [2, 2, 2, 1, 1] } },
    tailFwd: { chains: { tail: [5, 5, 4, 3, 2] } },
    tailBack: { chains: { tail: [-4, -5, -4, -3, -2] } },
    flickWind: { bones: { head: { rot: 2 }, chest: { rot: 0.8 } }, chains: { tail: [-7, -8, -7, -5, -3] } },
    flickMid: { bones: { head: { rot: -2 }, chest: { rot: -1 } }, chains: { tail: [3, 5, 8, 9, 8] } },
    flickOver: { bones: { head: { rot: -5, y: -0.3 }, chest: { rot: -2.4 }, earN: { rot: -8 }, earF: { rot: -6 } }, chains: { tail: [11, 13, 15, 15, 12] } },
    flickHold: { bones: { head: { rot: -4, y: -0.2 }, chest: { rot: -2 }, earN: { rot: -4 }, earF: { rot: -3 } }, chains: { tail: [9, 11, 13, 13, 10] } },
  },
  clips: {
    sniff: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'sniffUp' }, { t: 2.2, pose: 'sniffUp' }, { t: 3.4, pose: 'zero' }] },
    tailSway: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 0.8, pose: 'tailFwd' }, { t: 1.7, pose: 'tailBack' }, { t: 2.8, pose: 'zero' }] },
    tailFlick: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 0.9, pose: 'flickWind' }, { t: 1.2, pose: 'flickMid', ease: 'in' }, { t: 1.5, pose: 'flickOver', ease: 'out' }, { t: 2.4, pose: 'flickHold' }, { t: 3.8, pose: 'zero' }] },
  },
  special: 'tailFlick',
  gait: {
    about: 'offsets: when each paw touches down, as a share of the cycle (a low bound: the hind paws land almost together, then the fore paws). duty: share of the cycle a paw is on the ground. stride: ground covered per cycle. speed: usual scamper speed, units per second. bob: rise of each girdle over mid-stance. reach: how far the shoulder and hip follow the paw.',
    offsets: { legNH: 0, legFH: 0.08, legNF: 0.5, legFF: 0.58 },
    duty: 0.5, stride: 16, speed: 27,
    bob: { hips: 0.5, hipsLeg: 'legNH', chest: 0.6, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {
    earN: { channel: 'earN.rot', k: 140, d: 9, drive: [['chestVy', 0.4, 6], ['headVr', -0.2, 8]] },
    earF: { channel: 'earF.rot', k: 120, d: 8, drive: [['chestVy', 0.4, 6], ['headVr', -0.2, 8]] },
  },
  breath: { period: 2.8, channels: { 'chest.sy': 0.03, 'hips.sy': 0.015, 'head.y': -0.2 } },
  blink: { channel: 'eyelid:closed', every: [2.5, 5], dur: 0.18 },
  shadow: { x: -6, y: 0, rx: 40, ry: 5.4, foot: { rx: 5.5, ry: 2, dx: -2, dy: 0.3 } },
};

// drawn at about 75 units tall; enlarged so the light bands match the larger animals at map size
writeSpecies(scaleSpecies(data, 1.4));
