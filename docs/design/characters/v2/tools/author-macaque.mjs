// Authoring aid for data/macaque.json (schema 1). Run: node tools/author-macaque.mjs
// Silhouette marks: the silver mane round a black face, a long-limbed monkey
// body with a high rump, and an arched tail that ends in a tuft.
import { blob, tube, ellipse, shift, scaleAbout, legOutline, legDef, eyeParts, duskOf, writeSpecies, ABOUT } from './quadruped-lib.mjs';

// ---------------------------------------------------------------- outlines
// The head was drawn at natural size, then moved down with the shortened
// limbs and enlarged about the neck (stockier and a little cuter).
const NECK = [21, -57], HEAD_K = 1.1;
const hd = (pts) => scaleAbout(shift(pts, 0, 8), NECK, HEAD_K);
const hd1 = (x, y) => hd([[x, y]])[0];
// mane tufts: every second point is pushed out from the middle of the head
const tufts = (pts, c, out) => pts.map(([x, y], i) => { const k = i % 2 && x < 42 ? out : 0, d = Math.hypot(x - c[0], y - c[1]); return [x + (x - c[0]) / d * k, y + (y - c[1]) / d * k]; });
const BODY = [[18, -63.5], [24.5, -56], [25.5, -46], [20, -38], [10, -34.5], [-8, -37], [-25, -38], [-35, -44], [-38.5, -53], [-34, -62], [-23, -66], [-10, -63.5], [1, -62.8], [10, -65]];
const MANE = hd([[39.5, -83], [33.5, -85], [27, -83.5], [21.5, -81.5], [17.5, -76], [12.5, -72.5], [16, -66.5], [13, -61], [19, -58], [20.5, -52], [27, -54], [32, -49.5], [37.5, -53], [42.5, -54.5], [44.5, -60], [45, -67], [44.5, -76]]);
const SKULL = hd([[40.5, -85.5], [35, -89.5], [28, -90], [21.5, -87.5], [16.5, -82], [14.5, -74], [18, -66], [30, -62], [42, -70], [43.8, -79]]);
const FACE = hd(scaleAbout([[36, -81.5], [40.5, -81], [44, -77.5], [45.6, -73], [47.8, -69.2], [51, -65.4], [50.8, -61], [47, -58.4], [41.5, -59], [37.5, -62], [35, -67], [34.6, -74.5]], [41, -70], 1.1));
// sitting: the haunch rounds out and down onto the ground (same points as BODY)
const BODY_SIT = BODY.map(([x, y]) => (x === -8 ? [-10, -34] : x === -25 ? [-30, -14] : x === -35 ? [-44, -24] : x === -38.5 ? [-43, -44] : [x, y]));
const TAIL_C = shift([[-34, -65], [-41.5, -75], [-50, -82.5], [-59, -83], [-65.5, -76], [-67.5, -66]], -1, 8);
const TAIL_W = [6.4, 5.2, 4.4, 4, 3.8, 3.8];

// arm: the elbow points back; leg: the knee points forward
const FORE = { hip: [17, -46], knee: [15, -25.5], ankle: [17.2, -4.6], toe: [24.6, 0], bend: -1, blend: [6, 2.5], flex: [0, 110] };
const HIND = { hip: [-27, -47], knee: [-21.6, -27], ankle: [-27.4, -5], toe: [-19, 0], bend: 1, blend: [13, 6], flex: [0, 150] };
const FORE_C = [[17.6, -57], [17, -46], [15.6, -35], [15, -25.5], [16, -14], [17.2, -6.4], [18.2, -3.4]];
const FORE_W = [17, 15, 12, 10.4, 9, 8, 7.8];
const HIND_C = [[-28.5, -58], [-27, -47], [-23.8, -36.5], [-21.6, -27], [-24.4, -15], [-27, -7], [-26.8, -3.4]];
const HIND_W = [24, 21, 15.5, 12.4, 9.8, 8.4, 8];
const HAND = { toe: 6, heel: 0.8, paw: true }, FOOT = { toe: 8, heel: 1.8, paw: true };
const FAR = { fx: 5, hx: 6, y: -2 };

// ------------------------------------------------------------------ palette
const day = {
  fur: '#433f3d', furHi: '#55504d', furMid: '#373332', furShade: '#2a2726', furLight: '#c3bcb2', furFar: '#272423',
  mane: '#bdb8ab', maneHi: '#d4cfc3', maneShade: '#9a9487', maneLight: '#eeeae0', maneFar: '#8f897d',
  face: '#35302e', faceHi: '#4a433f', tuft: '#2e2a29',
  eye: '#8a5524', pupil: '#17120f', glint: '#ffffff', lid: '#35302e',
};
const dusk = duskOf(day, { furLight: '#e2b79c', mane: '#a3989c', maneHi: '#b5a9ab', maneShade: '#83787d', maneLight: '#e8c4ae', maneFar: '#6d6368', eye: '#7a4a2a', glint: '#ffe9d6' });

const far = (pts, dx) => shift(pts, dx, FAR.y);
const BODY_BIND = { blend: ['hips', 'chest'], from: [-22, -48], to: [10, -48] };
const EYE = hd1(42.4, -72.8);
const eye = eyeParts(EYE[0], EYE[1], 2.7, 'head');

const data = {
  schema: 1,
  id: 'macaque',
  name: 'Lion-tailed macaque',
  about: ABOUT,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'furFar' },
    maneFar: { base: 'maneFar' },
    tail: { base: 'fur', hi: 'furHi', hiScale: 0.2 },
    tuft: { base: 'tuft' },
    near: { base: 'fur', hi: 'furHi', shade: 'furShade', rim: 'furLight', rimAbove: -44, hiScale: 0.6 },
    crown: { base: 'fur', rim: 'furLight' },
    form: { base: 'furMid' },
    mane: { base: 'mane', hi: 'maneHi', shade: 'maneShade', hiScale: 0.4, shadeScale: 0.9 },
    face: { base: 'face', hi: 'faceHi', hiScale: 0.3 },
    eye: { base: 'eye' },
    pupil: { base: 'pupil' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'hips', parent: 'root', pivot: [-27, -48], limit: { rot: [-44, 6] } },
    { id: 'chest', parent: 'root', pivot: [17, -48], limit: { rot: [-36, 6] } },
    { id: 'head', parent: 'chest', pivot: NECK, limit: { rot: [-25, 60] } },
  ],
  legs: [
    legDef('legNH', 'hips', HIND, 0, 0, { lift: 4.6, fold: 14, heel: 30 }),
    legDef('legNF', 'chest', FORE, 0, 0, { lift: 5, fold: 22, heel: 26 }),
    legDef('legFH', 'hips', HIND, FAR.hx, FAR.y, { lift: 4.6, fold: 14, heel: 30 }),
    legDef('legFF', 'chest', FORE, FAR.fx, FAR.y, { lift: 5, fold: 22, heel: 26 }),
  ],
  chains: [
    { id: 'tail', parent: 'hips', joints: TAIL_C, stiff: [0.2, 0.06], drag: 0.92, gravity: 25, inertia: 0.5, limit: { bend: 60 } },
  ],
  parts: [
    { id: 'tail', surface: 'tail', bind: { chain: 'tail' }, d: blob(tube(TAIL_C, TAIL_W)) },
    { id: 'tailTuft', surface: 'tuft', bind: 'tail.4', d: blob(tube(shift([[-67, -70], [-68.4, -62], [-67.6, -53.5]], -1, 8), [4.8, 9.4, 3.2])) },
    { id: 'legFH', surface: 'far', bind: { chain: 'legFH' }, d: blob(far(legOutline(HIND_C, HIND_W, { ...FOOT, startCap: 0.2 }), FAR.hx)) },
    { id: 'legFF', surface: 'far', bind: { chain: 'legFF' }, d: blob(far(legOutline(FORE_C, FORE_W, { ...HAND, startCap: 0.2 }), FAR.fx)) },
    { id: 'body', surface: 'near', bind: BODY_BIND, d: blob(BODY), shapes: { sit: blob(BODY_SIT) } },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(legOutline(HIND_C, HIND_W, FOOT)) },
    { id: 'legNF', surface: 'near', bind: { chain: 'legNF' }, d: blob(legOutline(FORE_C, FORE_W, HAND)) },
    { id: 'skull', surface: 'crown', bind: 'head', d: blob(SKULL) },
    { id: 'haunchForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob([[-14, -56], [-10, -47], [-12, -39], [-20, -34], [-16.5, -43], [-16.5, -50]]) },
    { id: 'shoulderForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob([[8, -56], [5, -47], [7, -39], [12, -34], [10, -43], [10, -50]]) },
    { id: 'mane', surface: 'mane', bind: 'head', d: blob(MANE) },
    { id: 'face', surface: 'face', bind: 'head', d: blob(FACE) },
    ...eye,
    { id: 'pupil', surface: 'pupil', bind: 'head', d: ellipse(EYE[0] + 0.3, EYE[1] + 0.1, 1.4, 1.5) },
  ],
  poses: {
    stand: { bones: { root: { y: 1.5 } } },
    zero: {},
    walk: [
      { at: 0.06, pose: { bones: { head: { rot: -1.5, y: -0.3 } }, chains: { tail: [3, 2, 2, 1, 1] } } },
      { at: 0.31, pose: { bones: { head: { rot: 3, y: 0.9 } }, chains: { tail: [0, 0, 0, 0, 0] } } },
      { at: 0.56, pose: { bones: { head: { rot: -1.5, y: -0.3 } }, chains: { tail: [-3, -2, -2, -1, -1] } } },
      { at: 0.81, pose: { bones: { head: { rot: 3, y: 0.9 } }, chains: { tail: [0, 0, 0, 0, 0] } } },
    ],
    tailUp: { chains: { tail: [6, 8, 8, 6, 4] } },
    tailLow: { chains: { tail: [-4, -6, -8, -8, -6] } },
    lookUpPose: { bones: { head: { rot: -10, y: -0.5 }, chest: { rot: -1 } } },
    lookDown: { bones: { head: { rot: 5 } } },
    sitHalf: { bones: { hips: { x: 1, y: 8, rot: -16 }, chest: { x: -1, y: 0.5, rot: -14 }, head: { rot: 14 } }, morph: { 'body:sit': 0.35 }, chains: { tail: [-3, -5, -6, -5, -3] } },
    sit: { bones: { hips: { x: 2, y: 17, rot: -38 }, chest: { x: -3, y: 1, rot: -32 }, head: { rot: 32 } }, morph: { 'body:sit': 1 }, chains: { tail: [-6, -10, -12, -10, -6] } },
    groomA: { bones: { hips: { x: 2, y: 17, rot: -38 }, chest: { x: -3, y: 1.6, rot: -30 }, head: { rot: 58, y: 1.2 } }, morph: { 'body:sit': 1 }, chains: { tail: [-4, -8, -10, -8, -4] } },
    groomB: { bones: { hips: { x: 2, y: 17, rot: -38 }, chest: { x: -3, y: 1.3, rot: -31 }, head: { rot: 49, y: 0.8 } }, morph: { 'body:sit': 1 }, chains: { tail: [-5, -9, -12, -12, -8] } },
  },
  clips: {
    tailCurl: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 0.9, pose: 'tailUp' }, { t: 1.9, pose: 'tailLow' }, { t: 3, pose: 'zero' }] },
    lookRound: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'lookUpPose' }, { t: 2.2, pose: 'lookUpPose' }, { t: 3.2, pose: 'lookDown' }, { t: 4.2, pose: 'zero' }] },
    sitGroom: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 0.8, pose: 'sitHalf', ease: 'in' }, { t: 1.7, pose: 'sit', ease: 'out' }, { t: 2.8, pose: 'groomA' }, { t: 4, pose: 'groomB' }, { t: 5.2, pose: 'groomA' }, { t: 6.2, pose: 'sit' }, { t: 7, pose: 'sitHalf', ease: 'in' }, { t: 8, pose: 'zero', ease: 'out' }] },
  },
  special: 'sitGroom',
  gait: {
    about: 'offsets: when each hand or foot touches down, as a share of the cycle (diagonal-sequence walk, as primates do: a hind foot, then the opposite hand). duty: share of the cycle it is on the ground. stride: ground covered per cycle. speed: usual walking speed, units per second. bob: rise of each girdle over mid-stance. reach: how far the shoulder and hip follow the hand or foot.',
    offsets: { legNH: 0, legFF: 0.25, legFH: 0.5, legNF: 0.75 },
    duty: 0.64, stride: 30, speed: 23,
    bob: { hips: 1.3, hipsLeg: 'legNH', chest: 1.1, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {},
  breath: { period: 3.6, channels: { 'chest.sy': 0.02, 'hips.sy': 0.01, 'head.y': -0.25 } },
  blink: { channel: 'eyelid:closed', every: [2.8, 5.5], dur: 0.2 },
  shadow: { x: -4, y: 0, rx: 44, ry: 7, foot: { rx: 7.5, ry: 2.6, dx: -3, dy: 0.4 } },
};

writeSpecies(data);
