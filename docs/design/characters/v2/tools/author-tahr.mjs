// Authoring aid for data/tahr.json (schema 1). Run: node tools/author-tahr.mjs
// Silhouette marks: horns that sweep back in one curve, an upright goat neck
// with a Roman nose, a stocky short-legged body with a stub tail, and the
// pale saddle of the adult male.
import { blob, tube, ellipse, shift, scaleAbout, legOutline, hoof, legDef, eyeParts, duskOf, writeSpecies, ABOUT } from './quadruped-lib.mjs';

// ---------------------------------------------------------------- outlines
// Drawn at natural size first; then the legs were shortened (everything above
// them sits DROP lower) and the head and neck enlarged about the neck base:
// stockier and a little cuter.
const DROP = 6, NECK = [20, -62], HEAD_K = 1.13;
const dn = (pts) => shift(pts, 0, DROP);
const hd = (pts) => scaleAbout(dn(pts), NECK, HEAD_K);
const hd1 = (x, y) => hd([[x, y]])[0];
const BODY = dn([[20, -82], [30, -72], [33, -58], [28, -45], [14, -39.5], [-8, -38.5], [-28, -41], [-42, -48], [-48.5, -60], [-47.5, -72], [-41, -79.5], [-27, -81.5], [-11, -81], [2, -82.5], [11, -84.5]]);
// neck and head in one piece: thick maned neck, convex nose, small chin
const HEAD = hd([[6, -82], [15, -91], [22, -99.5], [29, -105], [36.5, -105.5], [43, -101.5], [48.5, -94.5], [52.5, -88], [54, -83.5], [51.5, -80], [45.5, -80.5], [40, -84.5], [35.5, -82], [34, -70], [31, -56], [20, -50], [6, -64]]);
const EAR = hd([[28.5, -99.5], [23, -103], [16.5, -102], [13.5, -98.5], [18.5, -95.5], [25, -95.5]]);
const HORN_C = hd([[33, -103.5], [28.5, -110.5], [21, -113.5], [13.5, -110.5], [9.5, -104]]);
const HORN_W = [9, 8.2, 6.6, 4.6, 2];
const SADDLE = dn([[-5, -78.8], [-17, -78.9], [-29, -78.2], [-38, -74], [-40, -66.5], [-33, -61], [-21, -60], [-10, -63], [-3.5, -70]]);
const TAIL = dn([[-43, -77], [-49, -75.5], [-53.5, -69], [-54, -62.5], [-50.5, -62], [-47, -67]]);

const FORE = { hip: [20, -42], knee: [21, -22.5], ankle: [20.4, -6.5], toe: [23.8, 0], bend: 1 };
const HIND = { hip: [-34, -44], knee: [-39.6, -24], ankle: [-37, -6.5], toe: [-33.4, 0], bend: -1 };
const FORE_C = [[17, -57], [19, -42], [20.4, -31.5], [21, -22.5], [20.6, -14.5], [20.4, -6.5], [21, -3.2]];
const FORE_W = [26, 21, 15.5, 12.6, 9.8, 10.4, 11];
const HIND_C = [[-33, -59], [-34, -44], [-37.2, -33], [-39.6, -24], [-38.2, -14.5], [-37, -6.5], [-36.4, -3.2]];
const HIND_W = [33, 27.5, 18, 12.8, 9.8, 10.4, 11];
const FAR = { fx: 5, hx: 6, y: -2.2 };

// ------------------------------------------------------------------ palette
const day = {
  coat: '#5b483d', coatHi: '#6f594b', coatMid: '#4e3d34', coatShade: '#3f312a', coatLight: '#d8c8b0', coatFar: '#382d27',
  saddle: '#c2b9a8', saddleHi: '#d3cbbb', saddleShade: '#a89f8f',
  horn: '#8f8474', hornShade: '#6f6558', hornFar: '#5d554b',
  stripe: '#b3a898', knee: '#cdc3b1', nose: '#2f2825',
  ear: '#4c3e36', hoof: '#2b2522',
  eye: '#17120f', glint: '#ffffff', lid: '#51423a',
};
const dusk = duskOf(day, { coatLight: '#e2b79c', saddle: '#9d9092', saddleHi: '#ab9d9d', saddleShade: '#84777a', horn: '#72666a', hornShade: '#574d51', stripe: '#8a7d80', knee: '#9b8e90', glint: '#ffe9d6' });

const far = (pts, dx) => shift(pts, dx, FAR.y);
const BODY_BIND = { blend: ['hips', 'chest'], from: [-26, -46], to: [14, -46] };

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
    saddle: { base: 'saddle', shade: 'saddleShade', shadeScale: 0.6 },
    stripe: { base: 'stripe' },
    knee: { base: 'knee' },
    nose: { base: 'nose' },
    horn: { base: 'horn', shade: 'hornShade', shadeScale: 0.4 },
    ear: { base: 'ear' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'hips', parent: 'root', pivot: [-34, -46], limit: { rot: [-5, 5] } },
    { id: 'chest', parent: 'root', pivot: [20, -46], limit: { rot: [-6, 6] } },
    { id: 'head', parent: 'chest', pivot: NECK, limit: { rot: [-22, 16] } },
    { id: 'earN', parent: 'head', pivot: hd1(27, -98), limit: { rot: [-35, 35] } },
    { id: 'earF', parent: 'head', pivot: hd1(30, -99.5), limit: { rot: [-35, 35] } },
    { id: 'tail', parent: 'hips', pivot: [-45.5, -68], limit: { rot: [-40, 40] } },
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
    { id: 'hornF', surface: 'hornFar', bind: 'head', d: blob(tube(shift(HORN_C, 5, -0.5), HORN_W, { startCap: 0.3 })) },
    { id: 'earF', surface: 'far', bind: 'earF', d: blob(shift(EAR, 4, -1.5)) },
    { id: 'body', surface: 'near', bind: BODY_BIND, d: blob(BODY) },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(legOutline(HIND_C, HIND_W)) },
    { id: 'legNF', surface: 'near', bind: { chain: 'legNF' }, d: blob(legOutline(FORE_C, FORE_W)) },
    { id: 'head', surface: 'near', bind: 'head', d: blob(HEAD) },
    { id: 'haunchForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob(dn([[-20, -60], [-15, -52], [-18, -44], [-27, -39], [-34, -36], [-27, -46], [-24, -54]])) },
    { id: 'shoulderForm', surface: 'form', over: 'near', bind: BODY_BIND, d: blob(dn([[10, -78], [4, -66], [3, -54], [7, -44], [14, -37], [11, -48], [11, -60], [14, -70]])) },
    { id: 'jawForm', surface: 'form', over: 'near', bind: 'head', d: blob(hd([[36, -84], [41, -83], [46, -79.5], [40, -80], [36.5, -77], [35, -66], [33, -56], [29, -62], [31, -74]])) },
    { id: 'saddle', surface: 'saddle', bind: BODY_BIND, d: blob(SADDLE) },
    { id: 'hoofFH', surface: 'hoof', bind: 'legFH.foot', d: hoof(-36.4 + FAR.hx, 11, 4, { ground: FAR.y }) },
    { id: 'hoofFF', surface: 'hoof', bind: 'legFF.foot', d: hoof(21 + FAR.fx, 11, 4, { ground: FAR.y }) },
    { id: 'hoofNH', surface: 'hoof', bind: 'legNH.foot', d: hoof(-36.4, 11, 4) },
    { id: 'hoofNF', surface: 'hoof', bind: 'legNF.foot', d: hoof(21, 11, 4) },
    { id: 'stripe', surface: 'stripe', bind: 'head', minPx: 90, d: blob(tube(hd([[42.6, -92.6], [46.4, -88.6], [49.4, -84.4]]), [2.2, 3.6, 2.6])) },
    { id: 'nose', surface: 'nose', bind: 'head', minPx: 90, d: blob(hd([[51, -86], [53.6, -84.6], [53.8, -82.4], [51.8, -81.2], [50.4, -83.4]])) },
    { id: 'hornN', surface: 'horn', bind: 'head', d: blob(tube(HORN_C, HORN_W, { startCap: 0.3 })) },
    { id: 'earN', surface: 'ear', bind: 'earN', d: blob(EAR) },
    ...eyeParts(...hd1(40.6, -95.4).slice(0, 2), 3.1, 'head'),
  ],
  poses: {
    stand: { bones: { root: { y: 1.5 } } },
    zero: {},
    walk: [
      { at: 0.06, pose: { bones: { head: { rot: -1.2, y: -0.3 }, tail: { rot: 4 } } } },
      { at: 0.31, pose: { bones: { head: { rot: 2.6, y: 0.9 }, tail: { rot: -3 } } } },
      { at: 0.56, pose: { bones: { head: { rot: -1.2, y: -0.3 }, tail: { rot: 4 } } } },
      { at: 0.81, pose: { bones: { head: { rot: 2.6, y: 0.9 }, tail: { rot: -3 } } } },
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
    bob: { hips: 1.2, hipsLeg: 'legNH', chest: 1.1, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {
    earN: { channel: 'earN.rot', k: 120, d: 8, drive: [['chestVy', 0.6, 7], ['accel', -0.06, 5], ['headVr', -0.3, 9]] },
    earF: { channel: 'earF.rot', k: 100, d: 7, drive: [['chestVy', 0.6, 7], ['accel', -0.06, 5], ['headVr', -0.3, 9]] },
    tail: { channel: 'tail.rot', k: 80, d: 6, drive: [['hipsVy', 0.8, 9], ['accel', -0.08, 6]] },
  },
  breath: { period: 4, channels: { 'chest.sy': 0.016, 'hips.sy': 0.008, 'head.y': -0.2 } },
  blink: { channel: 'eyelid:closed', every: [3, 6], dur: 0.22 },
  shadow: { x: -6, y: 0, rx: 52, ry: 8, foot: { rx: 7.5, ry: 2.8, dx: -2.5, dy: 0.4 } },
};

writeSpecies(data);
