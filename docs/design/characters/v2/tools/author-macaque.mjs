// Authoring aid for data/macaque.json (schema 1). Run: node tools/author-macaque.mjs
// Silhouette marks: the silver mane round a black face, a compact barrel
// body on short thick limbs, and an arched tail that ends in a tuft.
// Round 2: shorter limbs and a rounder body, a shorter stride, a black coat,
// a sit with the torso upright and one arm grooming, mane tufts under the chin.
import { blob, tube, ellipse, shift, scaleAbout, legOutline, legDef, eyeParts, duskOf, writeSpecies, scaleSpecies, r1, ABOUT } from './quadruped-lib.mjs';

// ---------------------------------------------------------------- outlines
// Head shapes were drawn at natural size, then set on the lower shoulders and
// enlarged about the neck (a little cuter).
const NECK = [21, -52], HEAD_K = 1.1;
const hd = (pts) => scaleAbout(shift(pts, 0, 12), NECK, HEAD_K);
const hd1 = (x, y) => hd([[x, y]])[0];
const BODY = [[18, -58.5], [25, -50.5], [26.5, -40], [20.5, -31], [8, -27], [-8, -27.5], [-22, -29], [-33, -35], [-38, -45], [-36.5, -54], [-30, -60.5], [-18, -65.5], [-4, -66.5], [9, -63.5]];
// the mane frames the face on every side: a narrow band over the brow, full
// cheeks, three soft tufts below; the black crown sits straight on top of it
const MANE = hd([[41, -85], [35.5, -87.5], [29, -86.5], [23, -83], [18.5, -77.5], [14.5, -72], [17, -66.5], [14, -60.5], [19.5, -59], [21, -53], [27, -55], [31, -49.5], [36.5, -53.5], [42, -55.5], [45.5, -60], [46.5, -67], [46.5, -76], [45, -82]]);
const SKULL = hd([[41, -86.5], [35, -90.5], [28, -91], [21.5, -88.5], [16.5, -83], [14.5, -75], [18, -67], [30, -63], [42, -71], [44, -80]]);
const FACE = hd([[36.5, -79.5], [40.5, -79.8], [44, -77], [46, -72.6], [48.4, -68.8], [51.8, -65], [51.6, -60.4], [47.4, -57.6], [41.6, -58.2], [37.4, -61.4], [35, -66.6], [34.8, -74]]);
const TAIL_C = [[-35, -53], [-42.5, -63], [-51, -70.5], [-60, -71], [-66.5, -64], [-68.5, -54]];
const TAIL_W = [7, 5.6, 4.8, 4.4, 4.2, 4.2];

// Arm: the elbow points back. Leg: the knee points forward. The joints sit on
// the side of the limb that closes when it folds (front of the elbow, back of
// the knee), so a deep fold opens the far side instead of crossing itself.
const FORE = { hip: [20, -40], knee: [18.6, -22], ankle: [17.4, -4.6], toe: [24.8, 0], bend: -1, blend: [4, 2.5], flex: [0, 135] };
const HIND = { hip: [-37, -41], knee: [-28.2, -23.5], ankle: [-27.4, -5], toe: [-18.6, 0], bend: 1, blend: [4, 2.5], flex: [0, 150] };
const FORE_C = [[17.6, -52], [17, -40], [15.4, -30], [14.5, -22], [15.6, -12], [17.2, -6.4], [18.2, -3.4]];
const FORE_W = [20, 17.5, 14.4, 12.4, 10.6, 9.6, 9.2];
const HIND_C = [[-27.6, -45], [-27, -41], [-23.4, -31.5], [-21, -23.5], [-24, -13.5], [-27, -7], [-26.8, -3.4]];
const HIND_W = [21, 22, 18, 14.4, 11.2, 9.8, 9.4];
const HAND = { toe: 6.2, heel: 0.8, paw: true, instep: [0.5, 4.4] }, FOOT = { toe: 8, heel: 1.8, paw: true, instep: [0.5, 4.4] };
const FAR = { fx: 5, hx: 6, y: -2 };

// ------------------------------------------------------------------ palette
const day = {
  fur: '#2f2d31', furHi: '#39373c', furMid: '#252327', furShade: '#1c1a1e', furLight: '#80818d', furFar: '#19181b',
  mane: '#bdb8ab', maneHi: '#d2cdc1', maneShade: '#9a9487', maneFar: '#8f897d',
  face: '#242124', faceHi: '#373236', tuft: '#1e1c1f',
  eye: '#8a5524', pupil: '#17120f', glint: '#ffffff', lid: '#242124',
};
const dusk = duskOf(day, { fur: '#231f25', furHi: '#2e2a31', furMid: '#1b181d', furShade: '#141216', furFar: '#121013', furLight: '#c79f8e', mane: '#a3989c', maneHi: '#b3a7a9', maneShade: '#83787d', maneFar: '#6d6368', eye: '#7a4a2a', glint: '#ffe9d6' });

const far = (pts, dx) => shift(pts, dx, FAR.y);
const HIPS = [-27, -43], CHEST = [17, -43];
const BODY_BIND = { blend: ['hips', 'chest'], from: [-22, -43], to: [10, -43] };
const EYE = hd1(42.6, -72.2);

// Sitting: the whole torso turns by `deg` about the hips, which move by
// (dx, dy). The chest bone is not a child of the hips, so its offset is
// worked out here. k (0..1) is how far into the sit the pose is.
const rot = ([x, y], deg) => { const a = deg * Math.PI / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
const SIT = { deg: -56, dx: -17, dy: 31, head: 46 };
function sit(k, { head = SIT.head * k, hands = k, groom = null, tail = [34, 30, 18, 6, -6] } = {}) {
  const deg = SIT.deg * k, hx = SIT.dx * k, hy = SIT.dy * k;
  const c = rot([CHEST[0] - HIPS[0], CHEST[1] - HIPS[1]], deg);
  const step = Math.sin(Math.PI * k) * -3; // the hands lift a little on their way up; the feet never leave the ground
  const nf = groom || [-34, -20, -62];
  return {
    bones: { hips: { x: r1(hx), y: r1(hy), rot: r1(deg) }, chest: { x: r1(HIPS[0] + hx + c[0] - CHEST[0]), y: r1(HIPS[1] + hy + c[1] - CHEST[1]), rot: r1(deg) }, head: { rot: r1(head) } },
    legs: {
      legNF: { home: hands, x: r1(nf[0] * hands), y: r1(nf[1] * hands + step), rot: r1(nf[2] * hands) },
      legFF: { home: hands, x: r1(-44 * hands), y: r1(-17 * hands + step), rot: r1(-30 * hands) },
    },
    chains: { tail: tail.map((a) => r1(a * k)) },
  };
}

const data = {
  schema: 1,
  id: 'macaque',
  name: 'Lion-tailed macaque',
  about: ABOUT,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'furFar' },
    tail: { base: 'fur' },
    tuft: { base: 'tuft' },
    near: { base: 'fur', hi: 'furHi', shade: 'furShade', rim: 'furLight', rimAbove: -40, hiScale: 0.6 },
    crown: { base: 'fur' },
    form: { base: 'furMid' },
    armLit: { base: 'furHi' },
    mane: { base: 'mane', hi: 'maneHi', shade: 'maneShade', hiScale: 0.4, shadeScale: 0.9 },
    face: { base: 'face', hi: 'faceHi', hiScale: 0.3 },
    eye: { base: 'eye' },
    pupil: { base: 'pupil' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'hips', parent: 'root', pivot: HIPS, limit: { rot: [-62, 6] } },
    { id: 'chest', parent: 'root', pivot: CHEST, limit: { rot: [-62, 6] } },
    { id: 'head', parent: 'chest', pivot: NECK, limit: { rot: [-25, 75] } },
  ],
  legs: [
    legDef('legNH', 'hips', HIND, 0, 0, { lift: 3.6, fold: 12, heel: 22 }),
    legDef('legNF', 'chest', FORE, 0, 0, { lift: 4, fold: 16, heel: 18 }),
    legDef('legFH', 'hips', HIND, FAR.hx, FAR.y, { lift: 3.6, fold: 12, heel: 22 }),
    legDef('legFF', 'chest', FORE, FAR.fx, FAR.y, { lift: 4, fold: 16, heel: 18 }),
  ],
  chains: [
    { id: 'tail', parent: 'hips', joints: TAIL_C, stiff: [0.2, 0.05], drag: 0.92, gravity: 25, inertia: 0.5, limit: { bend: 60 } },
  ],
  parts: [
    { id: 'tail', surface: 'tail', bind: { chain: 'tail' }, d: blob(tube(TAIL_C, TAIL_W, { startCap: 1 })) },
    { id: 'tailTuft', surface: 'tuft', bind: 'tail.4', d: blob(tube([[-68, -58], [-69.4, -50], [-68.6, -41.5]], [5, 9.8, 3.4])) },
    { id: 'legFH', surface: 'far', bind: { chain: 'legFH' }, d: blob(far(legOutline(HIND_C, HIND_W, { ...FOOT, startCap: 0.2 }), FAR.hx)) },
    { id: 'legFF', surface: 'far', bind: { chain: 'legFF' }, d: blob(far(legOutline(FORE_C, FORE_W, { ...HAND, startCap: 0.2 }), FAR.fx)) },
    { id: 'body', surface: 'near', bind: BODY_BIND, d: blob(BODY) },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(legOutline(HIND_C, HIND_W, { ...FOOT, startCap: 0.3 })) },
    { id: 'legNF', surface: 'near', bind: { chain: 'legNF' }, d: blob(legOutline(FORE_C, FORE_W, { ...HAND, startCap: 0.3 })) },
    { id: 'haunchForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob([[-13, -50], [-8, -41], [-10, -32], [-18, -27], [-14.5, -36], [-14.5, -44]]) },
    { id: 'shoulderForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob([[8, -50], [5, -41], [7, -33], [12, -27], [10, -37], [10, -44]]) },
    { id: 'armLit', surface: 'armLit', over: 'near', bind: { chain: 'legNF' }, d: blob(tube([[13.2, -30], [12, -22], [13.2, -12], [15, -6.4]], [3.4, 4.4, 3.8, 2.6])) },
    { id: 'skull', surface: 'crown', bind: 'head', d: blob(SKULL) },
    { id: 'mane', surface: 'mane', bind: 'head', d: blob(MANE) },
    { id: 'face', surface: 'face', bind: 'head', d: blob(FACE) },
    ...eyeParts(EYE[0], EYE[1], 2.7, 'head'),
    { id: 'pupil', surface: 'pupil', bind: 'head', d: ellipse(EYE[0] + 0.3, EYE[1] + 0.1, 1.4, 1.5) },
  ],
  poses: {
    stand: { bones: { root: { y: 1.2 } } },
    zero: {},
    walk: [
      { at: 0.06, pose: { bones: { head: { rot: -1.5, y: -0.3 } }, chains: { tail: [3, 2, 2, 1, 1] } } },
      { at: 0.31, pose: { bones: { head: { rot: 3, y: 0.9 } }, chains: { tail: [0, 0, 1, 2, 2] } } },
      { at: 0.56, pose: { bones: { head: { rot: -1.5, y: -0.3 } }, chains: { tail: [-3, -2, -2, -1, -1] } } },
      { at: 0.81, pose: { bones: { head: { rot: 3, y: 0.9 } }, chains: { tail: [0, 0, -1, -2, -2] } } },
    ],
    tailUp: { chains: { tail: [6, 8, 8, 6, 4] } },
    tailLow: { chains: { tail: [-4, -6, -8, -8, -6] } },
    lookUpPose: { bones: { head: { rot: -10, y: -0.5 }, chest: { rot: -1 } } },
    lookDown: { bones: { head: { rot: 5 } } },
    sitHalf: sit(0.5, { hands: 0.3 }),
    sit: sit(1, { groom: [-30, -14, -40] }),
    groomA: sit(1, { head: 60, groom: [-35.4, -23.4, -70] }),
    groomB: sit(1, { head: 57, groom: [-33.4, -19.4, -64] }),
  },
  clips: {
    tailCurl: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 0.9, pose: 'tailUp' }, { t: 1.9, pose: 'tailLow' }, { t: 3, pose: 'zero' }] },
    lookRound: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'lookUpPose' }, { t: 2.2, pose: 'lookUpPose' }, { t: 3.2, pose: 'lookDown' }, { t: 4.2, pose: 'zero' }] },
    sitGroom: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'sitHalf', ease: 'in' }, { t: 2, pose: 'sit', ease: 'out' }, { t: 3, pose: 'groomA' }, { t: 4.1, pose: 'groomB' }, { t: 5.2, pose: 'groomA' }, { t: 6.4, pose: 'groomA' }, { t: 7.4, pose: 'sit' }, { t: 8.4, pose: 'sitHalf', ease: 'in' }, { t: 9.4, pose: 'zero', ease: 'out' }] },
  },
  special: 'sitGroom',
  gait: {
    about: 'offsets: when each hand or foot touches down, as a share of the cycle (diagonal-sequence walk, as primates do: a hind foot, then the opposite hand). duty: share of the cycle it is on the ground. stride: ground covered per cycle. speed: usual walking speed, units per second. bob: rise of each girdle over mid-stance. reach: how far the shoulder and hip follow the hand or foot.',
    offsets: { legNH: 0, legFF: 0.25, legFH: 0.5, legNF: 0.75 },
    duty: 0.66, stride: 20, speed: 16,
    bob: { hips: 1.1, hipsLeg: 'legNH', chest: 1, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {},
  breath: { period: 3.6, channels: { 'chest.sy': 0.02, 'hips.sy': 0.01, 'head.y': -0.25 } },
  blink: { channel: 'eyelid:closed', every: [2.8, 5.5], dur: 0.2 },
  shadow: { x: -14, y: 0, rx: 58, ry: 7, foot: { rx: 7.5, ry: 2.6, dx: -3, dy: 0.4 } },
};

// drawn at about 80 units tall; enlarged so the rim is as thin against the body as the elephant's
writeSpecies(scaleSpecies(data, 1.3));
