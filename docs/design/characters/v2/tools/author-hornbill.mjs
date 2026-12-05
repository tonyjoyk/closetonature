// Authoring aid for data/hornbill.json (schema 1). Run: node tools/author-hornbill.mjs
// Great hornbill. Silhouette marks: the huge yellow down-curved bill with the
// casque that is one mass with it, the pale yellow neck, the black body with one pale wing
// bar, and the long white tail with one black band.
// Body plan: hopper on two feet (gait.hop) that can also fly (glide).
// The wing beat is adapted from the birds in Walking for Nothing,
// src/scene/life.js:55-70 (same owner): one sine drives the wing between a
// raised and a lowered shape; here the shapes are filled outlines, not strokes.
import { tintPalette } from '../engine/shading.js';
import { blob, tube, ellipse, ellipsePts, shift, turn, mixPts, write } from './author-lib.mjs';

// ---------------------------------------------------------------- outlines
// Local units, origin on the ground under the feet, +x forward, +y down.
// The rest pose stands 2 units taller than the standing pose.
const C = [-3, -40];   // middle of the body; it turns about this point
const FLY = 36;        // degrees the body tips forward to fly level
const BODY = turn(ellipsePts(C[0], C[1], 29, 17.5), C, -38);
const TAIL_P = [-18, -31];
const TAIL = turn([[-13, -39], [-26, -34.5], [-42, -27.5], [-55, -21], [-60.5, -14], [-58, -6.5], [-50, -5.5], [-38, -11.5], [-24, -18.5], [-11, -24]], [-18, -31], 7);
const TAIL_BAND = turn([[-44.8, -31.6, 'c'], [-54.2, -27, 'c'], [-42.7, -3.8, 'c'], [-33.3, -8.4, 'c']], [-18, -31], 7);
const BELLY = [[6, -24], [-4, -24], [-16, -20], [-26, -22], [-20, -12], [-4, -12], [8, -17]];

// the head group is drawn where it was first sketched and then set down on a shorter neck
const HD = [0.5, 5];
const hd = (pts) => shift(pts, ...HD);
const NECK_C = [[1, -45], [8.5, -56], [14.5, -67], [18, -75]];
const NECK_W = [26, 26, 20.5, 18.5];
const HEAD = hd(ellipsePts(19, -83, 11, 10.6));
const FACE = hd([[21.5, -93.6], [27.5, -91.5], [30.5, -85.5], [29.5, -78], [24.5, -73], [18, -73.2], [15.2, -78.5], [16.4, -86.5]]);
const BILL_UP = hd([[25.5, -91.5], [37, -91.5], [49, -88], [58, -81], [64, -71.5], [66, -63, 'c'], [59, -70], [50, -75.5], [41, -78.6], [33, -80], [26, -80]]);
const BILL_LOW = hd([[25, -81.5], [34, -80.8], [43, -78.8], [52, -74.5], [59.5, -68.8], [65, -63.4, 'c'], [56, -66.5], [46, -70.4], [37, -72.6], [29.5, -74], [24.5, -75]]);
const BILL_TIP = hd([[57, -80], [64, -71.5], [66, -63, 'c'], [60, -69.5]]);
const BILL_TIP_SOFT = hd([[50, -87], [58, -81], [64, -71.5], [66, -63, 'c'], [59, -70], [52, -75]]);
const CASQUE = hd([[16.5, -90, 'c'], [17, -98, 'c'], [25, -100.2], [33, -99.4], [41, -100.4], [45.5, -100, 'c'], [44.6, -97], [45.8, -94, 'c'], [40, -91], [27, -88.6]]);
const CASQUE_TOP = hd(tube([[19.5, -97.6], [25.5, -99], [33, -98.1], [41, -99.3]], [1.2, 2.4, 2.2, 1.2]));
const CASQUE_FRONT = null;
const CASQUE_BACK = hd([[16.5, -90, 'c'], [17, -98, 'c'], [18.6, -98.6], [18.4, -89.6]]);
const EYE = [23.4 + HD[0], -85.4 + HD[1]];
const WASH_SOFT = [[8.5, -80], [13, -86.5], [19, -86], [20, -76], [18, -65], [13, -55], [5, -56], [4, -65], [6, -72]];
const WASH = [[9.5, -79.5], [13, -85], [17.5, -84], [17.5, -75], [15.5, -67], [11.5, -61], [6.5, -63], [7, -71]];
const lid = (drop) => blob([[EYE[0] - 3.3, EYE[1] - 0.4], [EYE[0] - 2.1, EYE[1] - 2.8], [EYE[0], EYE[1] - 3.5], [EYE[0] + 2.1, EYE[1] - 2.8], [EYE[0] + 3.3, EYE[1] - 0.4], [EYE[0] + 2, EYE[1] - 2.4 + drop], [EYE[0], EYE[1] - 3 + drop * 1.1], [EYE[0] - 2, EYE[1] - 2.4 + drop]]);

// The wing as two edges from the shoulder to the tip: leading (L) and trailing (T).
// Folded it lies along the body; "up" and "down" are the ends of a wing beat,
// drawn with the body level (flight frame) and turned back into the rest pose.
const unfly = (pts) => turn(pts, C, -FLY);
const WINGS = {
  folded: { L: [[11, -57.5], [-1, -58], [-13, -52], [-23, -42], [-31, -33]], T: [[15, -44], [7, -35.5], [-3, -29], [-14, -24], [-26, -21]], tip: [-35, -24] },
  up: { L: unfly([[14, -47], [14, -66], [9, -88], [0, -106], [-11, -118]]), T: unfly([[-18, -44], [-23, -58], [-24, -76], [-24, -94], [-22, -110]]), tip: unfly([[-19, -121]])[0] },
  // level: held out and swept back, seen a little from the side, so its full length shows
  level: { L: unfly([[14, -47], [-4, -41.5], [-18, -32], [-30, -20], [-39, -8.5]]), T: unfly([[10, -36], [1, -25.5], [-9, -15.5], [-20, -7.5], [-31, -2.5]]), tip: unfly([[-38, -2]])[0] },
};
const wingOutline = (w) => blob([...w.L, w.tip, ...[...w.T].reverse()]);
// a band between two shares of the way from the trailing to the leading edge
const wingBand = (w, a, b) => blob([...mixPts(w.T, w.L, b), ...mixPts(w.T, w.L, a).reverse()]);
const far = (w, dx, dy, k = 1) => ({ L: shift(turn(w.L, C, 0, k), dx, dy), T: shift(turn(w.T, C, 0, k), dx, dy), tip: shift(turn([w.tip], C, 0, k), dx, dy)[0] });
const wingPart = (id, surface, f, extra = {}) => ({ id, surface, bind: 'body', d: f(WINGS.folded), shapes: { up: f(WINGS.up), level: f(WINGS.level) }, ...extra });
// the far wing is held the other way: back and up
const FAR_LEVEL = { L: unfly([[14, -48], [1, -62], [-13, -72], [-28, -79], [-42, -83]]), T: unfly([[-18, -44], [-28, -51], [-37, -59], [-45, -67], [-50, -75]]), tip: unfly([[-50.5, -81.5]])[0] };
const FARW = { folded: far(WINGS.folded, 2, 2, 0.7), up: far(WINGS.up, 7, -1), level: FAR_LEVEL };

const LEG = { hip: [1, -24], knee: [-4.5, -13], ankle: [0.5, -2.5], toe: [7, 0] };
// two rigid pieces that overlap in a round joint, so a deep crouch or a tucked leg never folds an outline
const thigh = (dx, dy) => shift(tube([[2, -28], [0, -20], [-4.5, -13]], [10, 8, 5.4], { startCap: 0.3 }), dx, dy);
const shank = (dx, dy) => shift(tube([[-4.5, -13], [-1.8, -8], [0.2, -5]], [5, 3.9, 3.8], { startCap: 0.5 }), dx, dy);
const foot = (dx, dy) => shift([[-0.4, -4.8], [4, -3.6], [9, -2.4], [12.6, -1.8], [13.6, 0, 'c'], [6, 0], [0, 0], [-5, 0, 'c'], [-5, -1.4], [-2, -2.8]], dx, dy);
const TUCK = unfly([[-27, -29]])[0];
const leg = (id, dx, dy) => ({
  id, parent: 'body',
  joints: { hip: [LEG.hip[0] + dx, LEG.hip[1] + dy], knee: [LEG.knee[0] + dx, LEG.knee[1] + dy], ankle: [LEG.ankle[0] + dx, LEG.ankle[1] + dy], toe: [LEG.toe[0] + dx, dy] },
  bend: -1, blend: [3, 0.4], limit: { flex: [0, 150] }, lift: 5.5, fold: 30, heel: 0, tuck: [TUCK[0] + dx, TUCK[1] + dy], tuckRot: 115,
});
const FAR = [3.2, -1.2];

// ------------------------------------------------------------------ palette
const day = {
  black: '#38373e', blackHi: '#4a4952', blackShade: '#27262c', blackLight: '#8a8d9c', blackFar: '#2a292f',
  neck: '#efe5c6', neckHi: '#f7f0da', neckShade: '#d0c095', neckLight: '#fffaea', washSoft: '#eedc9e', wash: '#e8cb6a',
  white: '#f0ebdf', whiteShade: '#cfc7b6', bar: '#eddc9c',
  bill: '#f0c64c', billHi: '#f7d976', billShade: '#d9a640', billLow: '#e3b85a', billTip: '#e8983c', billTipSoft: '#ecb044', casque: '#f2bd3c', casqueTop: '#f7d262',
  leg: '#625d55', legFar: '#4c4842', iris: '#b2382c', eye: '#17110f', glint: '#ffffff', lid: '#2a292f',
};
const dusk = { ...tintPalette(day, '#cdbcd0', 0.76), blackLight: '#d9a892', neckLight: '#f3c4a4', glint: '#ffe9d6', neck: '#cfbfa6', neckHi: '#dccdb3', neckShade: '#a8977e', washSoft: '#cfb27c', wash: '#cfa550', bill: '#dba94c', billHi: '#e4b85e', casque: '#dba545', casqueTop: '#e2b458', billLow: '#c99b50', white: '#cfc5c4', bar: '#cdb98f', black: '#2d2a33', blackHi: '#393640', blackFar: '#211f26' };

const data = {
  schema: 1,
  id: 'hornbill',
  name: 'Great hornbill',
  about: 'Local units: origin on the ground under the feet, +x forward, +y down. Angles in degrees, positive = clockwise on screen. Body plan: hopper on two feet (gait.hop) that can also fly (glide, state "glide"). The wing has three outlines: folded, and raised, and held out level.',
  height: 94,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'legFar' },
    farWing: { base: 'blackFar' },
    tail: { base: 'white', shade: 'whiteShade', shadeScale: 0.35 },
    band: { base: 'black' },
    leg: { base: 'leg' },
    black: { base: 'black', shade: 'blackShade' },
    belly: { base: 'white' },
    bellyShade: { base: 'whiteShade' },
    neck: { base: 'neck', hi: 'neckHi', shade: 'neckShade', rim: 'neckLight', hiScale: 0.4, shadeScale: 0.9 },
    face: { base: 'black' },
    billLow: { base: 'billLow', shade: 'billShade', shadeScale: 0.4 },
    bill: { base: 'bill', shade: 'billShade', shadeScale: 0.5 },
    billTip: { base: 'billTip' },
    billTipSoft: { base: 'billTipSoft' },
    washSoft: { base: 'washSoft', mark: true },
    wash: { base: 'wash', mark: true },
    casque: { base: 'casque', shade: 'billShade', rim: 'neckLight', shadeScale: 0.4 },
    casqueTop: { base: 'casqueTop', mark: true },
    mark: { base: 'black', mark: true },
    wing: { base: 'black', hi: 'blackHi', shade: 'blackShade', hiScale: 0.22, shadeScale: 0.8 },
    wingWhite: { base: 'white' },
    wingBar: { base: 'bar' },
    iris: { base: 'iris' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'body', parent: 'root', pivot: C, limit: { rot: [-12, 44] } },
    { id: 'head', parent: 'body', pivot: [15.5, -69], limit: { rot: [-40, 40] } },
    { id: 'tail', parent: 'body', pivot: TAIL_P, limit: { rot: [-24, 24] } },
  ],
  legs: [leg('legN', 0, 0), leg('legF', FAR[0], FAR[1])],
  chains: [],
  parts: [
    wingPart('wingF', 'farWing', (w) => wingOutline(far(w, 0, 0)), { d: wingOutline(FARW.folded), shapes: { up: wingOutline(FARW.up), level: wingOutline(FARW.level) }, follows: 'wing' }),
    { id: 'shankF', surface: 'far', bind: 'legF.lower', d: blob(shank(...FAR)) },
    { id: 'thighF', surface: 'far', bind: 'legF.upper', d: blob(thigh(...FAR)) },
    { id: 'footF', surface: 'far', bind: 'legF.foot', d: blob(foot(...FAR)) },
    { id: 'tail', surface: 'tail', bind: 'tail', d: blob(TAIL) },
    { id: 'tailBand', surface: 'band', over: 'tail', bind: 'tail', d: blob(TAIL_BAND) },
    { id: 'shankN', surface: 'leg', bind: 'legN.lower', d: blob(shank(0, 0)) },
    { id: 'thighN', surface: 'leg', bind: 'legN.upper', d: blob(thigh(0, 0)) },
    { id: 'footN', surface: 'leg', bind: 'legN.foot', d: blob(foot(0, 0)) },
    { id: 'body', surface: 'black', bind: 'body', d: blob(BODY) },
    { id: 'belly', surface: 'belly', over: 'black', bind: 'body', d: blob(BELLY) },
    { id: 'neck', surface: 'neck', bind: { blend: ['body', 'head'], from: [7, -54], to: [15.5, -70] }, d: blob(tube(NECK_C, NECK_W, { startCap: 0.25 })) },
    { id: 'head', surface: 'neck', bind: 'head', d: blob(HEAD) },
    { id: 'washSoft', surface: 'washSoft', over: 'neck', bind: { blend: ['body', 'head'], from: [7, -54], to: [15.5, -70] }, d: blob(WASH_SOFT) },
    { id: 'wash', surface: 'wash', over: 'neck', bind: { blend: ['body', 'head'], from: [7, -54], to: [15.5, -70] }, d: blob(WASH) },
    { id: 'face', surface: 'face', bind: 'head', d: blob(FACE) },
    { id: 'billLow', surface: 'billLow', bind: 'head', d: blob(BILL_LOW) },
    { id: 'casque', surface: 'bill', bind: 'head', d: blob(CASQUE) },
    { id: 'billUp', surface: 'bill', bind: 'head', d: blob(BILL_UP) },
    { id: 'billTipSoft', surface: 'billTipSoft', over: 'bill', bind: 'head', d: blob(BILL_TIP_SOFT) },
    { id: 'billTip', surface: 'billTip', over: 'bill', bind: 'head', d: blob(BILL_TIP) },
    { id: 'casqueTop', surface: 'casqueTop', over: 'bill', bind: 'head', d: blob(CASQUE_TOP) },
    { id: 'casqueBack', surface: 'mark', over: 'bill', bind: 'head', d: blob(CASQUE_BACK) },
    wingPart('wing', 'wing', wingOutline),
    wingPart('wingEdge', 'wingWhite', (w) => wingBand(w, -0.1, 0.16), { over: 'wing', follows: 'wing' }),
    wingPart('wingBar', 'wingBar', (w) => wingBand(w, 0.44, 0.6), { over: 'wing', follows: 'wing' }),
    { id: 'iris', surface: 'iris', bind: 'head', d: ellipse(EYE[0], EYE[1], 3, 3.1) },
    { id: 'eye', surface: 'eye', bind: 'head', d: ellipse(EYE[0] + 0.2, EYE[1], 1.9, 2) },
    { id: 'eyeGlint', surface: 'glint', bind: 'head', minPx: 90, d: ellipse(EYE[0] - 0.7, EYE[1] - 1, 0.85, 0.85) },
    { id: 'eyelid', surface: 'lid', bind: 'head', d: lid(0), shapes: { closed: lid(5.6) } },
  ],
  poses: {
    stand: { bones: { root: { y: 2 } } },
    zero: {},
    walk: [],
    hopCrouch: { bones: { root: { y: 3 }, body: { rot: 6, sy: -0.03 }, head: { rot: -4 }, tail: { rot: 5 } } },
    hopSpring: { bones: { root: { y: -0.6 }, body: { rot: -5, sy: 0.03 }, head: { rot: 3 }, tail: { rot: -4 } }, morph: { 'wing:up': 0.05 } },
    hopAir: { bones: { body: { rot: -1 }, head: { rot: 1 }, tail: { rot: -6 } }, morph: { 'wing:up': 0.07 } },
    hopLand: { bones: { root: { y: 3.2 }, body: { rot: 7, sy: -0.04 }, head: { rot: 4, y: 0.6 }, tail: { rot: 3 } } },
    hopSettle: { bones: { root: { y: 0.7 }, body: { rot: 1.5 }, head: { rot: -1 }, tail: { rot: 5 } } },
    fly: { bones: { body: { rot: FLY }, head: { rot: -33, x: 5, y: 4 }, tail: { rot: 4 } } },
    flare: { bones: { body: { rot: 6 }, head: { rot: -4 }, tail: { rot: 14 } } },
    casqueUp: { bones: { head: { rot: -20, x: -1.6, y: -0.6 }, body: { rot: -2.5 }, tail: { rot: 3 } } },
    casqueHold: { bones: { head: { rot: -18, x: -1.4, y: -0.5 }, body: { rot: -2.2 }, tail: { rot: 2.5 } } },
    tailDown: { bones: { tail: { rot: -6 }, body: { rot: 1 } } },
    tailUp: { bones: { tail: { rot: 5 } } },
    preen: { bones: { head: { rot: 30, x: -2.5, y: 3.5 }, body: { rot: 2 } } },
  },
  clips: {
    hop: { kind: 'hop', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 0.15, pose: 'hopCrouch', ease: 'out' }, { t: 0.25, pose: 'hopSpring' }, { t: 0.34, pose: 'hopAir', ease: 'linear' }, { t: 0.47, pose: 'hopLand', ease: 'out' }, { t: 0.64, pose: 'hopSettle' }, { t: 0.82, pose: 'zero' }] },
    casqueTurn: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 1.3, pose: 'casqueUp' }, { t: 2.9, pose: 'casqueHold' }, { t: 4.3, pose: 'zero' }] },
    tailDip: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 0.9, pose: 'tailDown' }, { t: 1.7, pose: 'tailUp' }, { t: 2.6, pose: 'zero' }] },
    preen: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1.3, pose: 'preen' }, { t: 2.3, pose: 'preen' }, { t: 3.6, pose: 'zero' }] },
    lookUp: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1.3, pose: 'casqueUp' }, { t: 2.9, pose: 'casqueHold' }, { t: 4.3, pose: 'zero' }] },
  },
  special: 'casqueTurn',
  gait: {
    about: 'Hopper. The animal sits on a spot fixed to the ground; when the roaming point is `trigger` of a stride ahead it makes one hop of `stride` units to catch up. hop.clip is played once per hop; between takeoff and land (seconds into the clip) the body travels the hop along an arc `height` high. legs: when each foot leaves and lands. speed: usual roaming speed, so a hop every stride / speed seconds.',
    offsets: { legN: 0, legF: 0 },
    duty: 0.6, stride: 22, speed: 15, reach: 0.1,
    hop: { clip: 'hop', takeoff: 0.19, land: 0.45, height: 9, trigger: 0.5, legs: { legN: [0.2, 0.45], legF: [0.19, 0.44] } },
  },
  glide: {
    about: 'State "glide": pass glide = share of the flight done (0..1). height: how far it climbs. pose: the level flying pose. flare: the pose just before landing. wing: the morph channels of a wing beat (raised, lowered, level). flap.rate in beats per second; it flaps until `until`, soars, and flaps again from `again`.',
    height: 44, speed: 55, pose: 'fly', flare: 'flare', wing: ['wing:up', 'wing:level', 'wing:level'],
    flap: { rate: 1.45, until: 0.4, again: 2, bob: 1.6, range: [0.04, 1] }, soar: 0, flareWing: 0.8,
    keys: [{ at: 0.05, w: 0.05, pose: 'hopCrouch' }, { at: 0.965, w: 0.035, pose: 'hopLand' }], rise: 0.32, fall: 0.3, flareAt: 0.74, tuckAt: 12, ease: 1.4,
  },
  springs: {
    tail: { channel: 'tail.rot', k: 110, d: 8, drive: [['bodyVy', 0.12, 9], ['accel', -0.04, 4]] },
    head: { channel: 'head.rot', k: 160, d: 11, drive: [['bodyVy', 0.05, 4]] },
  },
  breath: { period: 3.2, channels: { 'body.sy': 0.014, 'head.y': -0.25 } },
  blink: { channel: 'eyelid:closed', every: [3, 6.5], dur: 0.22 },
  shadow: { x: -6, y: 0, rx: 44, ry: 6, fadeAt: 60, foot: { rx: 9, ry: 2.8, dx: -1, dy: 0.3 } },
};
write(data);
