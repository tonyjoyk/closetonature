// Authoring aid for data/squirrel.json (schema 1). Run: node tools/author-squirrel.mjs
// Silhouette marks: the long bushy tail carried up behind, a round haunch
// with a long hind foot, a back that slopes down to the shoulders, and maroon
// and near-black above with cream below.
// Round 2: real haunches, a bound instead of a glide, a fur edge on the tail,
// an eased tail flick, a dark shoulder saddle and a deeper cream.
import { blob, tube, furTube, ellipse, shift, pawFoot, legDef, eyeParts, duskOf, writeSpecies, scaleSpecies, ABOUT } from './quadruped-lib.mjs';

// ---------------------------------------------------------------- outlines
const hd = (pts) => shift(pts, 0.5, 3.5); // the head sits lower: the back slopes down to the shoulders
const hd1 = (x, y) => hd([[x, y]])[0];
const BODY = [[18.5, -28], [23.5, -21], [21.5, -12.6], [10, -8.8], [-6, -8.4], [-20, -9.4], [-29.5, -15.5], [-32.5, -26.5], [-28.5, -36.5], [-19.5, -42.5], [-8, -43], [3, -38.5], [11.5, -33.5]];
const HEAD = hd([[12, -37], [19.5, -43], [28, -43], [34.5, -39], [39, -33], [43.5, -28.5], [43.2, -24.4], [37, -21.6], [29, -20], [21.5, -20.6], [14.5, -25], [10.5, -31]]);
const EAR = hd([[19.4, -40.5], [19.4, -45.8], [22.6, -49], [25.8, -45.8], [26, -40.8], [22.8, -39]]);
const CHEEK = hd([[15.5, -26], [22, -28.6], [29.5, -28.2], [35, -29.6], [40.5, -29.4], [42.6, -26.6], [42.2, -24.6], [36.6, -22.2], [29, -20.6], [21.8, -21.2], [15.6, -24.2]]);
const BELLY = [[22.6, -22.5], [23, -15.4], [20, -10.8], [9.6, -9.4], [-6, -9], [-14, -9.8], [-8, -13.6], [2, -14.8], [10, -16.8], [16.4, -21]];
const SADDLE = [[-7, -47], [5, -42], [13, -36.5], [20.5, -30], [18, -25], [11, -27.5], [4, -31.5], [-3, -36], [-10, -40.5]];
const THIGH = [[-28.5, -22], [-25.5, -30.5], [-17, -33.5], [-9, -29.5], [-5.4, -20.5], [-6.8, -12.4], [-13, -8.4], [-21, -9.6], [-26.8, -15]];
const THIGH_EDGE = [[-9, -29.5], [-5.4, -20.5], [-6.8, -12.4], [-13, -8.4], [-10.6, -13], [-9, -20.5], [-11.6, -27]];
const TAIL_C = [[-27, -25], [-37, -32], [-45, -42], [-50, -54], [-55, -65], [-64, -72]];
const TAIL_W = [11, 17.5, 21.5, 23, 22, 19];

// Arm: the elbow points back. Leg: a folded Z under the round thigh, the knee
// forward and the long foot flat. The joints sit on the side that closes when
// the limb folds, so the thin outlines never cross themselves.
const FORE = { hip: [16, -15.5], knee: [14.6, -9.6], ankle: [15.2, -4], toe: [20.6, 0], bend: -1, blend: [2.5, 1.5], flex: [0, 130] };
const HIND = { hip: [-20, -19], knee: [-12.4, -11.8], ankle: [-19, -4.4], toe: [-8, 0], bend: 1, blend: [2.5, 1.5], flex: [0, 160] };
const FORE_C = [[14.8, -21], [14.6, -15.5], [12, -9.6], [15.2, -4]];
const FORE_W = [10, 8.4, 6.4, 5.2];
const HIND_C = [[-21, -23], [-15, -16.5], [-9.5, -11.5], [-14, -7.6], [-19, -4.4]];
const HIND_W = [8, 7, 5.8, 5.2, 5];
const HAND = { toe: 4.6, heel: 0.6 }, FOOT = { toe: 10, heel: 1 };
const FAR = { fx: 3.6, hx: 4, y: -1.4 };
const legTube = (c, w, cap = 0.5) => tube(c, w, { startCap: cap });
const hand = (dx = 0, dy = 0) => blob(shift(pawFoot(FORE.ankle, 5.2, HAND), dx, dy));
const foot = (dx = 0, dy = 0) => blob(shift(pawFoot(HIND.ankle, 5.4, FOOT), dx, dy));

// ------------------------------------------------------------------ palette
const day = {
  coat: '#73352c', coatHi: '#8b4336', coatMid: '#632c24', coatShade: '#4e231d', coatLight: '#c98a72', coatFar: '#4c241d',
  dark: '#3b1f1d', darkHi: '#4f2a26',
  tail: '#452421', tailHi: '#5e322c', tailShade: '#321b19', tailLight: '#8e5548',
  cream: '#e3c890', creamShade: '#c0a26c', creamFar: '#a88e62',
  ear: '#4c2420', nose: '#5a3e3a',
  eye: '#17120f', glint: '#ffffff', lid: '#632c24',
};
const dusk = duskOf(day, { coatLight: '#dba58c', tailLight: '#a8776b', cream: '#bea894', creamShade: '#9a8578', creamFar: '#806e64', glint: '#ffe9d6' });

const far = (pts, dx) => shift(pts, dx, FAR.y);
const BODY_BIND = { blend: ['hips', 'chest'], from: [-14, -22], to: [10, -22] };
const EYE = hd1(31.6, -33.4), NOSE = hd1(42.4, -27);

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
    dark: { base: 'dark', hi: 'darkHi', mark: true },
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
    { id: 'hips', parent: 'root', pivot: [-18, -22], limit: { rot: [-12, 12] } },
    { id: 'chest', parent: 'root', pivot: [14, -20], limit: { rot: [-12, 10] } },
    { id: 'head', parent: 'chest', pivot: [18, -25], limit: { rot: [-26, 18] } },
    { id: 'earN', parent: 'head', pivot: hd1(22.8, -40.5), limit: { rot: [-30, 30] } },
    { id: 'earF', parent: 'head', pivot: hd1(26.8, -41.5), limit: { rot: [-30, 30] } },
  ],
  legs: [
    legDef('legNH', 'hips', HIND, 0, 0, { lift: 3.4, fold: 14, heel: 12 }),
    legDef('legNF', 'chest', FORE, 0, 0, { lift: 3, fold: 16, heel: 10 }),
    legDef('legFH', 'hips', HIND, FAR.hx, FAR.y, { lift: 3.4, fold: 14, heel: 12 }),
    legDef('legFF', 'chest', FORE, FAR.fx, FAR.y, { lift: 3, fold: 16, heel: 10 }),
  ],
  chains: [
    { id: 'tail', parent: 'hips', joints: TAIL_C, stiff: [0.24, 0.06], drag: 0.9, gravity: 0, inertia: 0.6, limit: { bend: 60 } },
  ],
  parts: [
    { id: 'tail', surface: 'tail', bind: { chain: 'tail' }, d: blob(furTube(TAIL_C, TAIL_W, { tuft: 0.065 })) },
    { id: 'legFH', surface: 'far', bind: { chain: 'legFH' }, d: blob(far(legTube(HIND_C, HIND_W), FAR.hx)) },
    { id: 'thighF', surface: 'far', bind: 'legFH.upper', d: blob(far(THIGH, FAR.hx)) },
    { id: 'footFH', surface: 'far', bind: 'legFH.foot', d: foot(FAR.hx, FAR.y) },
    { id: 'legFF', surface: 'creamFar', bind: { chain: 'legFF' }, d: blob(far(legTube(FORE_C, FORE_W, 0.2), FAR.fx)) },
    { id: 'handFF', surface: 'creamFar', bind: 'legFF.foot', d: hand(FAR.fx, FAR.y) },
    { id: 'earF', surface: 'far', bind: 'earF', d: blob(shift(EAR, 3.4, -0.6)) },
    { id: 'body', surface: 'near', bind: BODY_BIND, d: blob(BODY) },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(legTube(HIND_C, HIND_W)) },
    { id: 'thighN', surface: 'near', bind: 'legNH.upper', d: blob(THIGH) },
    { id: 'footNH', surface: 'near', bind: 'legNH.foot', d: foot() },
    { id: 'head', surface: 'near', bind: 'head', d: blob(HEAD) },
    { id: 'saddle', surface: 'dark', over: 'near', bind: BODY_BIND, d: blob(SADDLE) },
    { id: 'thighEdge', surface: 'form', over: 'near', bind: 'legNH.upper', d: blob(THIGH_EDGE) },
    { id: 'belly', surface: 'cream', bind: BODY_BIND, d: blob(BELLY) },
    { id: 'legNF', surface: 'cream', bind: { chain: 'legNF' }, d: blob(legTube(FORE_C, FORE_W, 0.3)) },
    { id: 'handNF', surface: 'cream', bind: 'legNF.foot', d: hand() },
    { id: 'cheek', surface: 'cream', bind: 'head', d: blob(CHEEK) },
    { id: 'earN', surface: 'ear', bind: 'earN', d: blob(EAR) },
    { id: 'nose', surface: 'nose', bind: 'head', minPx: 70, d: ellipse(NOSE[0], NOSE[1], 1.5, 1.3) },
    ...eyeParts(EYE[0], EYE[1], 3, 'head'),
  ],
  poses: {
    stand: { bones: { root: { y: 0.4 } } },
    zero: {},
    // one bound per cycle: the fore paws land (0), the back arches as the hind paws come under (0.25),
    // the hind paws land together (0.45) and push (0.7), the body stretches through a low flight (0.92)
    walk: [
      { at: 0.09, pose: { bones: { root: { y: 0.7 }, chest: { rot: 4 }, hips: { rot: 2 }, head: { rot: -5 } }, chains: { tail: [-3, -3, -2, -2, -1] } } },
      { at: 0.25, pose: { bones: { root: { y: -0.6 }, chest: { rot: 2, x: -1 }, hips: { rot: 7, x: 1.6 }, head: { rot: -1 } }, chains: { tail: [-2, -3, -3, -3, -2] } } },
      { at: 0.48, pose: { bones: { root: { y: 0.8 }, chest: { rot: -3 }, hips: { rot: 2, x: 0.6 }, head: { rot: 2 } }, chains: { tail: [1, 1, 0, -2, -2] } } },
      { at: 0.72, pose: { bones: { root: { y: -1.8 }, chest: { rot: -6, x: 1.2 }, hips: { rot: -4, x: -1.2 }, head: { rot: 4 } }, chains: { tail: [3, 3, 2, 1, 0] } } },
      { at: 0.88, pose: { bones: { root: { y: -3.4 }, chest: { rot: -1, x: 1.4 }, hips: { rot: -5, x: -1.4 }, head: { rot: 0 } }, chains: { tail: [1, 2, 2, 2, 2] } } },
    ],
    sniffUp: { bones: { head: { rot: -15, y: -0.6 }, chest: { rot: -4 }, earN: { rot: -8 }, earF: { rot: -6 } }, chains: { tail: [2, 2, 2, 1, 1] } },
    tailFwd: { chains: { tail: [5, 5, 4, 3, 2] } },
    tailBack: { chains: { tail: [-4, -5, -4, -3, -2] } },
    flickWind: { bones: { head: { rot: 2 }, chest: { rot: 0.8 } }, chains: { tail: [-7, -8, -7, -5, -3] } },
    flickMid: { bones: { head: { rot: -1 }, chest: { rot: -0.6 } }, chains: { tail: [1, 2, 3, 2, 0] } },
    flickOver: { bones: { head: { rot: -5, y: -0.3 }, chest: { rot: -2.4 }, earN: { rot: -8 }, earF: { rot: -6 } }, chains: { tail: [12, 14, 16, 16, 14] } },
    flickHold: { bones: { head: { rot: -4, y: -0.2 }, chest: { rot: -2 }, earN: { rot: -4 }, earF: { rot: -3 } }, chains: { tail: [9, 11, 12, 11, 8] } },
  },
  clips: {
    sniff: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'sniffUp' }, { t: 2.2, pose: 'sniffUp' }, { t: 3.4, pose: 'zero' }] },
    tailSway: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 0.8, pose: 'tailFwd' }, { t: 1.7, pose: 'tailBack' }, { t: 2.8, pose: 'zero' }] },
    // wind back, then about eight frames (at 15 fps) up and over with an ease-in, a small overshoot, one settle
    tailFlick: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'flickWind' }, { t: 1.36, pose: 'flickMid', ease: 'in' }, { t: 1.66, pose: 'flickOver', ease: 'out' }, { t: 2.3, pose: 'flickHold' }, { t: 3.1, pose: 'flickHold' }, { t: 4.4, pose: 'zero' }] },
  },
  special: 'tailFlick',
  gait: {
    about: 'offsets: when each paw touches down, as a share of the cycle (a bound: the fore paws land almost together, then the hind paws land together behind them and push off). duty: share of the cycle a paw is on the ground. stride: ground covered per bound. speed: usual scamper speed, units per second. bob: rise of each girdle over mid-stance. reach: how far the shoulder and hip follow the paw.',
    offsets: { legNF: 0, legFF: 0.06, legNH: 0.53, legFH: 0.59 },
    duty: 0.38, stride: 30, speed: 44,
    bob: { hips: 0, hipsLeg: 'legNH', chest: 0, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {
    earN: { channel: 'earN.rot', k: 140, d: 9, drive: [['headVr', -0.2, 8]] },
    earF: { channel: 'earF.rot', k: 120, d: 8, drive: [['headVr', -0.2, 8]] },
  },
  breath: { period: 2.8, channels: { 'chest.sy': 0.03, 'hips.sy': 0.015, 'head.y': -0.2 } },
  blink: { channel: 'eyelid:closed', every: [2.5, 5], dur: 0.18 },
  shadow: { x: -6, y: 0, rx: 40, ry: 5.4, foot: { rx: 5.5, ry: 2, dx: -2, dy: 0.3 } },
};

// drawn at about 75 units tall; enlarged so the light bands match the larger animals at map size
writeSpecies(scaleSpecies(data, 1.4));
