// Authoring aid for data/tahr.json (schema 1). Run: node tools/author-tahr.mjs
// Silhouette marks: horns that sweep back in one curve, an upright goat neck
// with a Roman nose, a stocky short-legged body with a stub tail, and the
// pale saddle of the adult male.
import { blob, tube, ellipse, shift, scaleAbout, legOutline, hoof, legDef, eyeParts, duskOf, writeSpecies, ABOUT } from './quadruped-lib.mjs';

// ---------------------------------------------------------------- outlines
// Round 2: a heavy mountain goat. Legs are about 40 percent of the shoulder
// height, the chest is deep, and the short thick neck is carried forward.
const NECK = [22, -62];
const dn = (pts) => pts, hd = (pts) => pts, hd1 = (x, y) => [x, y];
const BODY = [[22, -76], [32, -66], [35.5, -52], [31, -38], [17, -31.5], [-8, -30.5], [-30, -33], [-45, -41], [-52, -54], [-50.5, -66], [-43, -73], [-28, -75], [-11, -74.5], [3, -76.5], [13, -78.5]];
// neck and head in one piece: thick maned neck, convex nose, small chin
const HEAD = [[6, -74], [16, -83.5], [26, -91.5], [35, -97.5], [43, -99], [50, -95.5], [56, -89], [61, -82], [63.5, -77], [61.5, -72.8], [55, -72.6], [49, -75.5], [44, -72], [40, -61], [35, -47], [22, -41], [8, -56]];
const EAR = [[37, -91.5], [32, -95], [25.5, -94], [22, -90], [26.5, -87.6], [33, -88.4]];
const HORN_C = [[40.5, -96.5], [36, -103.5], [28, -105.5], [20.5, -100.5], [17, -92]];
const HORN_W = [10, 9.6, 8, 5.8, 2.4];
const SADDLE = [[-3, -82], [-18, -82], [-33, -82], [-45.5, -77], [-47.5, -66], [-41, -58.5], [-28, -55.5], [-14, -57.5], [-6, -63], [-1.5, -72]];
const SADDLE_EDGE = SADDLE.map(([x, y]) => [x * 1.04 + 1.5, y > -80 ? y + 3.6 : y]);
const BELLY = [[31, -41], [17, -36.6], [-8, -35.6], [-30, -38], [-46, -46], [-48, -36], [-30, -27], [-8, -26], [17, -27], [33, -33]];
const TAIL = [[-46, -71], [-52, -69.5], [-56.5, -63], [-57, -56.5], [-53.5, -56], [-50, -61]];

const FORE = { hip: [22, -40], knee: [23, -20], ankle: [22.4, -6], toe: [25.8, 0], bend: 1 };
const HIND = { hip: [-36, -42], knee: [-41.6, -21.5], ankle: [-39, -6], toe: [-35.4, 0], bend: -1 };
const FORE_C = [[19, -56], [21, -40], [22.4, -29.5], [23, -20], [22.6, -12.5], [22.4, -6], [23, -3]];
const FORE_W = [29, 23.5, 17.5, 13.6, 10.4, 10.8, 11.4];
const HIND_C = [[-35, -58], [-36, -42], [-38.6, -31], [-41.6, -21.5], [-40.2, -13], [-39, -6], [-38.4, -3]];
const HIND_W = [36, 30, 21, 13.6, 10.4, 10.8, 11.4];
const FAR = { fx: 5, hx: 6, y: -2.2 };

// ------------------------------------------------------------------ palette
const day = {
  coat: '#5b483d', coatHi: '#6f594b', coatMid: '#4e3d34', coatShade: '#3f312a', coatLight: '#d8c8b0', coatFar: '#382d27',
  saddle: '#c2b9a8', saddleHi: '#d3cbbb', saddleShade: '#a89f8f', saddleEdge: '#8d7d70', saddleEdgeHi: '#a39384',
  belly: '#7b6758', bellyShade: '#5e4d42', knee: '#33271f',
  horn: '#8f8474', hornShade: '#6f6558', hornFar: '#5d554b',
  stripe: '#b3a898', nose: '#2f2825',
  ear: '#4c3e36', hoof: '#2b2522',
  eye: '#17120f', glint: '#ffffff', lid: '#51423a',
};
const dusk = duskOf(day, { coatLight: '#e2b79c', saddle: '#9d9092', saddleHi: '#ab9d9d', saddleShade: '#84777a', saddleEdge: '#665558', saddleEdgeHi: '#74636a', horn: '#72666a', hornShade: '#574d51', stripe: '#8a7d80', glint: '#ffe9d6' });

const far = (pts, dx) => shift(pts, dx, FAR.y);
const BODY_BIND = { blend: ['hips', 'chest'], from: [-28, -44], to: [16, -44] };

const data = {
  schema: 1,
  id: 'tahr',
  name: 'Nilgiri tahr',
  about: ABOUT,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'coatFar' },
    hoof: { base: 'hoof' },
    hornFar: { base: 'hornFar' },
    near: { base: 'coat', hi: 'coatHi', shade: 'coatShade', rim: 'coatLight', rimAbove: -52, hiScale: 0.75 },
    form: { base: 'coatMid' },
    saddle: { base: 'saddle', hi: 'saddleHi', shade: 'saddleShade', mark: true },
    saddleEdge: { base: 'saddleEdge', hi: 'saddleEdgeHi', shade: 'coatShade', mark: true },
    belly: { base: 'belly', shade: 'bellyShade', mark: true },
    stripe: { base: 'stripe' },
    knee: { base: 'knee', mark: true },
    nose: { base: 'nose' },
    horn: { base: 'horn', shade: 'hornShade', shadeScale: 0.4 },
    ear: { base: 'ear' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'hips', parent: 'root', pivot: [-36, -44], limit: { rot: [-5, 5] } },
    { id: 'chest', parent: 'root', pivot: [22, -44], limit: { rot: [-6, 6] } },
    { id: 'head', parent: 'chest', pivot: NECK, limit: { rot: [-22, 16] } },
    { id: 'earN', parent: 'head', pivot: [35, -91], limit: { rot: [-35, 35] } },
    { id: 'earF', parent: 'head', pivot: [37, -92], limit: { rot: [-35, 35] } },
    { id: 'tail', parent: 'hips', pivot: [-48.5, -66], limit: { rot: [-40, 40] } },
  ],
  legs: [
    legDef('legNH', 'hips', HIND, 0, 0, { lift: 4.4, fold: 20, heel: 24 }),
    legDef('legNF', 'chest', FORE, 0, 0, { lift: 5, fold: 30, heel: 18 }),
    legDef('legFH', 'hips', HIND, FAR.hx, FAR.y, { lift: 4.4, fold: 20, heel: 24 }),
    legDef('legFF', 'chest', FORE, FAR.fx, FAR.y, { lift: 5, fold: 30, heel: 18 }),
  ],
  chains: [],
  parts: [
    { id: 'tail', surface: 'far', bind: 'tail', d: blob(TAIL) },
    { id: 'legFH', surface: 'far', bind: { chain: 'legFH' }, d: blob(far(legOutline(HIND_C, HIND_W, { startCap: 0.2 }), FAR.hx)) },
    { id: 'legFF', surface: 'far', bind: { chain: 'legFF' }, d: blob(far(legOutline(FORE_C, FORE_W), FAR.fx)) },
    { id: 'hornF', surface: 'hornFar', bind: 'head', d: blob(tube(shift(HORN_C, 2.4, -1.4), HORN_W, { startCap: 0.3 })) },
    { id: 'earF', surface: 'far', bind: 'earF', d: blob(shift(EAR, 3, -1.2)) },
    { id: 'body', surface: 'near', bind: BODY_BIND, d: blob(BODY) },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(legOutline(HIND_C, HIND_W)) },
    { id: 'legNF', surface: 'near', bind: { chain: 'legNF' }, d: blob(legOutline(FORE_C, FORE_W)) },
    { id: 'head', surface: 'near', bind: 'head', d: blob(HEAD) },
    { id: 'haunchForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob([[-22, -52], [-17, -44], [-20, -36], [-29, -31], [-36, -28], [-29, -38], [-26, -46]]) },
    { id: 'shoulderForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob([[12, -72], [6, -60], [5, -48], [9, -38], [16, -31], [13, -42], [13, -54], [16, -64]]) },
    { id: 'jawForm', surface: 'form', over: 'near', bind: 'head', d: blob([[44, -77], [49, -76.5], [54, -73], [48, -73.4], [44.5, -70], [41, -60], [36, -47], [31, -52], [36, -66]]) },
    { id: 'belly', surface: 'belly', over: 'near', bind: BODY_BIND, d: blob(BELLY) },
    { id: 'saddleEdge', surface: 'saddleEdge', over: 'near', bind: BODY_BIND, d: blob(SADDLE_EDGE) },
    { id: 'saddle', surface: 'saddle', over: 'near', bind: BODY_BIND, d: blob(SADDLE) },
    { id: 'kneeNF', surface: 'knee', over: 'near', bind: { chain: 'legNF' }, d: ellipse(24.4, -20.5, 4.6, 6) },
    { id: 'hoofFH', surface: 'hoof', bind: 'legFH.foot', d: hoof(-38.4 + FAR.hx, 10.6, 3.6, { ground: FAR.y }) },
    { id: 'hoofFF', surface: 'hoof', bind: 'legFF.foot', d: hoof(23 + FAR.fx, 10.6, 3.6, { ground: FAR.y }) },
    { id: 'hoofNH', surface: 'hoof', bind: 'legNH.foot', d: hoof(-38.4, 10.6, 3.6) },
    { id: 'hoofNF', surface: 'hoof', bind: 'legNF.foot', d: hoof(23, 10.6, 3.6) },
    { id: 'stripe', surface: 'stripe', bind: 'head', minPx: 90, d: blob(tube([[51, -87], [55, -82.5], [58.4, -77.6]], [2.4, 3.8, 2.8])) },
    { id: 'nose', surface: 'nose', bind: 'head', minPx: 90, d: blob([[60, -79.4], [62.8, -78], [63.2, -75.6], [61, -74.2], [59.4, -76.6]]) },
    { id: 'hornN', surface: 'horn', bind: 'head', d: blob(tube(HORN_C, HORN_W, { startCap: 0.3 })) },
    { id: 'earN', surface: 'ear', bind: 'earN', d: blob(EAR) },
    ...eyeParts(48.4, -89, 3.1, 'head'),
  ],
  poses: {
    stand: { bones: { root: { y: 1.5 } } },
    zero: {},
    walk: [
      { at: 0.06, pose: { bones: { head: { rot: -1.5, y: -0.5 }, tail: { rot: 5 } } } },
      { at: 0.31, pose: { bones: { head: { rot: 4.6, y: 1.5 }, tail: { rot: -4 } } } },
      { at: 0.56, pose: { bones: { head: { rot: -1.5, y: -0.5 }, tail: { rot: 5 } } } },
      { at: 0.81, pose: { bones: { head: { rot: 4.6, y: 1.5 }, tail: { rot: -4 } } } },
    ],
    earBack: { bones: { earN: { rot: 18 }, earF: { rot: 14 } } },
    earFwd: { bones: { earN: { rot: -16 }, earF: { rot: -12 } } },
    tailUp: { bones: { tail: { rot: 26 } } },
    tailDown: { bones: { tail: { rot: -10 } } },
    lookDip: { bones: { head: { rot: 6, y: 0.9 }, chest: { rot: 0.8 } } },
    lookUp: { bones: { head: { rot: -16, y: -1.6 }, chest: { rot: -2.4 }, hips: { rot: -0.5 }, root: { x: -0.8 }, earN: { rot: -20 }, earF: { rot: -16 }, tail: { rot: 12 } } },
    lookHold: { bones: { head: { rot: -14.5, y: -1.4 }, chest: { rot: -2.1 }, hips: { rot: -0.4 }, root: { x: -0.7 }, earN: { rot: -12 }, earF: { rot: -10 }, tail: { rot: 4 } } },
  },
  clips: {
    earFlick: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 0.4, pose: 'earBack' }, { t: 0.8, pose: 'earFwd' }, { t: 1.2, pose: 'earBack' }, { t: 2, pose: 'zero' }] },
    tailFlick: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 0.4, pose: 'tailUp' }, { t: 0.8, pose: 'tailDown' }, { t: 1.2, pose: 'tailUp' }, { t: 2, pose: 'zero' }] },
    lookUp: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 1, pose: 'lookDip' }, { t: 2.1, pose: 'lookUp' }, { t: 3.6, pose: 'lookHold' }, { t: 5.4, pose: 'zero' }] },
  },
  special: 'lookUp',
  gait: {
    about: 'offsets: when each hoof touches down, as a share of the cycle (lateral-sequence walk). duty: share of the cycle a hoof is on the ground. stride: ground covered per cycle. speed: usual walking speed, units per second. bob: rise of each girdle over mid-stance. reach: how far the shoulder and hip follow the hoof.',
    offsets: { legNH: 0, legNF: 0.25, legFH: 0.5, legFF: 0.75 },
    duty: 0.68, stride: 28, speed: 20,
    bob: { hips: 1.2, hipsLeg: 'legNH', chest: 1.5, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {
    earN: { channel: 'earN.rot', k: 70, d: 5, drive: [['chestVy', 1.1, 12], ['accel', -0.06, 5], ['headVr', -0.3, 9]] },
    earF: { channel: 'earF.rot', k: 60, d: 4.5, drive: [['chestVy', 1.1, 12], ['accel', -0.06, 5], ['headVr', -0.3, 9]] },
    tail: { channel: 'tail.rot', k: 50, d: 4, drive: [['hipsVy', 1.6, 16], ['accel', -0.08, 6]] },
  },
  breath: { period: 4, channels: { 'chest.sy': 0.016, 'hips.sy': 0.008, 'head.y': -0.2 } },
  blink: { channel: 'eyelid:closed', every: [3, 6], dur: 0.22 },
  shadow: { x: -8, y: 0, rx: 56, ry: 8, foot: { rx: 7.5, ry: 2.8, dx: -2.5, dy: 0.4 } },
};

writeSpecies(data);
