// Authoring aid for data/gaur.json (schema 1). Run: node tools/author-gaur.mjs
// Silhouette marks: high shoulder ridge that drops at mid-back, pale stockings,
// crescent horns over a pale forehead, deep chest with a low-carried head.
import { blob, tube, ellipse, shift, legOutline, stockMark, hoof, legDef, eyeParts, duskOf, writeSpecies, ABOUT } from './quadruped-lib.mjs';

// ---------------------------------------------------------------- outlines
const BODY = [[30, -104], [40, -90], [43.5, -74], [40, -57], [30, -46], [8, -42], [-16, -43], [-38, -47], [-55, -58], [-61, -74], [-58.5, -87], [-49, -94], [-33, -95.5], [-21, -97], [-11, -104], [1, -113], [14, -114.5], [24, -110.5]];
// head and neck in one piece: boss on top, long face, small dewlap into the chest
const HEAD = [[22, -96], [34, -99.5], [44, -99.5], [51, -101], [57, -97.5], [62.5, -88], [67.5, -76], [72.5, -64.5], [77, -56], [80, -48], [79, -41], [73, -37.6], [65, -38], [58, -41.5], [52, -47.5], [47, -52.5], [40, -48.5], [30, -44], [22, -60], [19, -80]];
const FOREHEAD = [[42, -104], [51, -105], [59, -100.5], [64.5, -91], [65, -85.5], [60.5, -84.6], [55, -86.4], [50, -89.6], [45, -93.6], [40.5, -98.5]];
const MUZZLE = [[70.5, -58.5], [77, -57], [82, -48], [81, -38], [72, -35.5], [64.5, -38], [64, -46], [66.5, -53.5]];
const EAR = [[47, -88], [42, -92.5], [34, -93.5], [25.5, -90], [30, -85.5], [37, -83.5], [44, -84]];
const HORN_C = [[47.5, -94], [40.5, -98], [36, -105], [36.2, -113], [41, -119.5]];
const HORN_F = [[53, -97], [58.5, -102.5], [60.5, -109.5], [58.8, -116], [54, -120.5]];
const HORN_W = [9, 8.4, 7, 5, 2.2];
const TAIL_C = [[-59, -84], [-64, -72], [-66, -59], [-66.4, -46], [-65.6, -34]];
const TAIL_W = [6, 4.2, 3.2, 2.8, 2.6];

const FORE = { hip: [24, -54], knee: [25.2, -28], ankle: [24.6, -8], toe: [28.4, 0], bend: 1 };
const HIND = { hip: [-39, -56], knee: [-45.5, -29.5], ankle: [-42.5, -8], toe: [-38.6, 0], bend: -1 };
const FORE_C = [[21, -70], [23, -54], [24.4, -40], [25.2, -28], [24.8, -18], [24.6, -8], [25.2, -3.6]];
const FORE_W = [28, 23, 17.5, 14, 11, 12, 12.6];
const HIND_C = [[-38, -72], [-39, -56], [-41, -42], [-45.5, -29.5], [-43.8, -18], [-42.5, -8], [-41.8, -3.6]];
const HIND_W = [36, 31, 23.5, 14.5, 11, 12, 12.6];
const FAR = { fx: 6, hx: 7, y: -2.5 };
const STOCK_FROM = 3; // stockings start at the knee and hock

// ------------------------------------------------------------------ palette
const day = {
  coat: '#5a4437', coatHi: '#6e5444', coatMid: '#4d392f', coatShade: '#3d2d26', coatLight: '#cdb092', coatFar: '#392b25',
  stock: '#ebe1ca', stockShade: '#cdbfa3', stockFar: '#a99d87',
  horn: '#ddd3a8', hornShade: '#b5a87c', hornFar: '#9b9072', hornTip: '#3b322b',
  forehead: '#b09a80', foreheadHi: '#c2ad92', muzzle: '#a09790', muzzleShade: '#857c76', nose: '#2f2723',
  ear: '#4a372d', earIn: '#7d6456', hoof: '#2f2824', hair: '#2d2420',
  eye: '#17120f', glint: '#ffffff', lid: '#5e4638',
};
const dusk = duskOf(day, { coatLight: '#e2b79c', stock: '#bfb0ac', stockShade: '#9c8d8c', stockFar: '#7d7073', horn: '#b5a892', hornShade: '#8f8274', forehead: '#7c6a66', foreheadHi: '#8a7772', muzzle: '#746a6e', muzzleShade: '#5e5559', glint: '#ffe9d6' });

const eye = eyeParts(60, -79.5, 3.1, 'head');
const far = (pts, dx) => shift(pts, dx, FAR.y);
// the shaded front of a stocking (the light comes from behind the animal)
const stockSide = (C, W) => tube(C.slice(STOCK_FROM).map(([x, y], i) => [x + W[STOCK_FROM + i] * 0.3, y + (i ? 0 : 3)]), W.slice(STOCK_FROM).map((w) => w * 0.42), { startCap: 0.2 });

const data = {
  schema: 1,
  id: 'gaur',
  name: 'Gaur',
  about: ABOUT,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'coatFar' },
    stockFar: { base: 'stockFar', mark: true },
    hoof: { base: 'hoof' },
    hornFar: { base: 'hornFar' },
    near: { base: 'coat', hi: 'coatHi', shade: 'coatShade', rim: 'coatLight', rimAbove: -66 },
    form: { base: 'coatMid' },
    forehead: { base: 'forehead', hi: 'foreheadHi', mark: true },
    muzzle: { base: 'muzzle', shade: 'muzzleShade', mark: true },
    stockSide: { base: 'stockShade', mark: true },
    nose: { base: 'nose' },
    stock: { base: 'stock', shade: 'stockShade', mark: true },
    horn: { base: 'horn', shade: 'hornShade', shadeScale: 0.35 },
    hornTip: { base: 'hornTip' },
    ear: { base: 'ear' },
    tuft: { base: 'hair' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'hips', parent: 'root', pivot: [-39, -58], limit: { rot: [-5, 5] } },
    { id: 'chest', parent: 'root', pivot: [24, -58], limit: { rot: [-6, 6] } },
    { id: 'head', parent: 'chest', pivot: [33, -80], limit: { rot: [-24, 20] } },
    { id: 'earN', parent: 'head', pivot: [45, -86.5], limit: { rot: [-30, 30] } },
    { id: 'earF', parent: 'head', pivot: [50, -88], limit: { rot: [-30, 30] } },
  ],
  legs: [
    legDef('legNH', 'hips', HIND, 0, 0, { lift: 6, fold: 24, heel: 24 }),
    legDef('legNF', 'chest', FORE, 0, 0, { lift: 7, fold: 40, heel: 20 }),
    legDef('legFH', 'hips', HIND, FAR.hx, FAR.y, { lift: 6, fold: 24, heel: 24 }),
    legDef('legFF', 'chest', FORE, FAR.fx, FAR.y, { lift: 7, fold: 40, heel: 20 }),
  ],
  chains: [
    { id: 'tail', parent: 'hips', joints: TAIL_C, stiff: [0.12, 0.02], drag: 0.94, gravity: 60, inertia: 0.5, limit: { bend: 45 } },
  ],
  parts: [
    { id: 'tail', surface: 'far', bind: { chain: 'tail' }, d: blob(tube(TAIL_C, TAIL_W)) },
    { id: 'tailTuft', surface: 'tuft', bind: 'tail.3', d: blob(tube([[-66, -38], [-65.2, -29], [-64, -20]], [3, 6.6, 2.6])) },
    { id: 'legFH', surface: 'far', bind: { chain: 'legFH' }, d: blob(far(legOutline(HIND_C, HIND_W), FAR.hx)) },
    { id: 'legFF', surface: 'far', bind: { chain: 'legFF' }, d: blob(far(legOutline(FORE_C, FORE_W), FAR.fx)) },
    { id: 'stockFH', surface: 'stockFar', over: 'far', bind: { chain: 'legFH' }, d: blob(far(stockMark(HIND_C, HIND_W, STOCK_FROM), FAR.hx)) },
    { id: 'stockFF', surface: 'stockFar', over: 'far', bind: { chain: 'legFF' }, d: blob(far(stockMark(FORE_C, FORE_W, STOCK_FROM), FAR.fx)) },
    { id: 'hoofFH', surface: 'hoof', bind: 'legFH.foot', d: hoof(-41.8 + FAR.hx, 11.4, 3.6, { ground: FAR.y }) },
    { id: 'hoofFF', surface: 'hoof', bind: 'legFF.foot', d: hoof(25.2 + FAR.fx, 11.4, 3.6, { ground: FAR.y }) },
    { id: 'hornF', surface: 'hornFar', bind: 'head', d: blob(tube(HORN_F, HORN_W, { startCap: 0.3 })) },
    { id: 'earF', surface: 'far', bind: 'earF', d: blob(shift(EAR, 6, -1.5)) },
    { id: 'body', surface: 'near', bind: { blend: ['hips', 'chest'], from: [-30, -58], to: [16, -58] }, d: blob(BODY) },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(legOutline(HIND_C, HIND_W)) },
    { id: 'legNF', surface: 'near', bind: { chain: 'legNF' }, d: blob(legOutline(FORE_C, FORE_W)) },
    { id: 'head', surface: 'near', bind: 'head', d: blob(HEAD) },
    { id: 'shoulderForm', surface: 'form', over: 'near', bind: { blend: ['hips', 'chest'], from: [-30, -58], to: [16, -58] }, d: blob([[12, -104], [4, -86], [2, -66], [7, -49], [17, -41], [12.5, -56], [12, -72], [17, -90]]) },
    { id: 'neckForm', surface: 'form', over: 'near', bind: 'head', d: blob([[34, -62], [42, -58], [49, -55], [55, -48], [50, -49], [45, -50], [38, -45], [30, -42], [28, -52]]) },
    { id: 'forehead', surface: 'forehead', over: 'near', bind: 'head', d: blob(FOREHEAD) },
    { id: 'muzzle', surface: 'muzzle', over: 'near', bind: 'head', d: blob(MUZZLE) },
    { id: 'nostril', surface: 'nose', bind: 'head', minPx: 110, d: ellipse(77.4, -46.4, 1.9, 1.3) },
    { id: 'stockNH', surface: 'stock', over: 'near', bind: { chain: 'legNH' }, d: blob(stockMark(HIND_C, HIND_W, STOCK_FROM)) },
    { id: 'stockSideNH', surface: 'stockSide', over: 'near', bind: { chain: 'legNH' }, minPx: 90, d: blob(stockSide(HIND_C, HIND_W)) },
    { id: 'stockNF', surface: 'stock', over: 'near', bind: { chain: 'legNF' }, d: blob(stockMark(FORE_C, FORE_W, STOCK_FROM)) },
    { id: 'stockSideNF', surface: 'stockSide', over: 'near', bind: { chain: 'legNF' }, minPx: 90, d: blob(stockSide(FORE_C, FORE_W)) },
    { id: 'hoofNH', surface: 'hoof', bind: 'legNH.foot', d: hoof(-41.8, 11.4, 3.6) },
    { id: 'hoofNF', surface: 'hoof', bind: 'legNF.foot', d: hoof(25.2, 11.4, 3.6) },
    { id: 'hornN', surface: 'horn', bind: 'head', d: blob(tube(HORN_C, HORN_W, { startCap: 0.3 })) },
    { id: 'hornTip', surface: 'hornTip', bind: 'head', minPx: 90, d: blob(tube([[36.6, -114.6], [38.6, -117.8], [41.6, -120.2]], [3.8, 2.9, 1.2], { startCap: 0.1 })) },
    { id: 'earN', surface: 'ear', bind: 'earN', d: blob(EAR) },
    ...eye,
  ],
  poses: {
    stand: { bones: { root: { y: 1.5 } } },
    zero: {},
    walk: [
      { at: 0.06, pose: { bones: { head: { rot: 2, y: -0.3 } }, chains: { tail: [4, 3, 1, -1] } } },
      { at: 0.31, pose: { bones: { head: { rot: 6, y: 1 } }, chains: { tail: [1, 2, 3, 3] } } },
      { at: 0.56, pose: { bones: { head: { rot: 2, y: -0.3 } }, chains: { tail: [-4, -3, -1, 1] } } },
      { at: 0.81, pose: { bones: { head: { rot: 6, y: 1 } }, chains: { tail: [-1, -2, -3, -3] } } },
    ],
    earBack: { bones: { earN: { rot: 16 }, earF: { rot: 12 } } },
    earFwd: { bones: { earN: { rot: -14 }, earF: { rot: -10 } } },
    tailLeft: { chains: { tail: [12, 5, -4, -9] } },
    tailRight: { chains: { tail: [-6, -2, 3, 5] } },
    sniff: { bones: { head: { rot: 12, y: 1.5 }, chest: { rot: 1 } } },
    tossDip: { bones: { head: { rot: 13, y: 1.4 }, chest: { rot: 1.6 }, root: { x: 0.6 } }, chains: { tail: [-4, -3, -2, -1] } },
    tossMid: { bones: { head: { rot: -5, y: 0 }, chest: { rot: -1 }, root: { x: -0.2 }, earN: { rot: 10 }, earF: { rot: 8 } }, chains: { tail: [8, 6, 4, 2] } },
    tossUp: { bones: { head: { rot: -19, y: -1.6 }, chest: { rot: -3 }, hips: { rot: -0.6 }, root: { x: -1.2 }, earN: { rot: 18 }, earF: { rot: 14 } }, chains: { tail: [6, 3, -1, -3] } },
    tossHold: { bones: { head: { rot: -17, y: -1.4 }, chest: { rot: -2.6 }, hips: { rot: -0.5 }, root: { x: -1 }, earN: { rot: 6 }, earF: { rot: 4 } }, chains: { tail: [2, 2, 1, 0] } },
    tossBack: { bones: { head: { rot: -6, y: -0.4 }, chest: { rot: -1 }, root: { x: -0.4 } }, chains: { tail: [-3, -2, -1, 0] } },
  },
  clips: {
    earFlick: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 0.5, pose: 'earBack' }, { t: 0.95, pose: 'earFwd' }, { t: 1.4, pose: 'earBack' }, { t: 2.3, pose: 'zero' }] },
    tailSwish: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'tailLeft' }, { t: 2.1, pose: 'tailRight' }, { t: 3.4, pose: 'zero' }] },
    sniffGround: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1.6, pose: 'sniff' }, { t: 3, pose: 'sniff' }, { t: 4.6, pose: 'zero' }] },
    headToss: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 1.3, pose: 'tossDip' }, { t: 1.75, pose: 'tossMid', ease: 'in' }, { t: 2.15, pose: 'tossUp', ease: 'out' }, { t: 3.1, pose: 'tossHold' }, { t: 3.9, pose: 'tossBack', ease: 'in' }, { t: 4.9, pose: 'zero', ease: 'out' }] },
  },
  special: 'headToss',
  gait: {
    about: 'offsets: when each hoof touches down, as a share of the cycle (slow lateral-sequence walk). duty: share of the cycle a hoof is on the ground. stride: ground covered per cycle. speed: usual walking speed, units per second. bob: rise of each girdle over mid-stance. reach: how far the shoulder and hip follow the hoof.',
    offsets: { legNH: 0, legNF: 0.25, legFH: 0.5, legFF: 0.75 },
    duty: 0.72, stride: 36, speed: 19,
    bob: { hips: 1.5, hipsLeg: 'legNH', chest: 2.1, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {
    earN: { channel: 'earN.rot', k: 110, d: 8, drive: [['chestVy', 0.5, 6], ['accel', -0.06, 5], ['headVr', -0.25, 8]] },
    earF: { channel: 'earF.rot', k: 90, d: 7, drive: [['chestVy', 0.5, 6], ['accel', -0.06, 5], ['headVr', -0.25, 8]] },
  },
  breath: { period: 4.2, channels: { 'chest.sy': 0.016, 'hips.sy': 0.008, 'head.y': -0.2 } },
  blink: { channel: 'eyelid:closed', every: [3.2, 6.5], dur: 0.24 },
  shadow: { x: -4, y: 0, rx: 66, ry: 9, foot: { rx: 9, ry: 3.2, dx: -3, dy: 0.4 } },
};

writeSpecies(data);
