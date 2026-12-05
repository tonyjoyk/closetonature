// Authoring aid for data/elephant.json (schema 1).
//
// The JSON file is what the engine reads and what a designer edits. This
// script only saved typing while the first version was drawn in code: it
// turns short lists of anchor points into smooth closed outlines (SVG path
// strings) and writes the whole file. Run: node tools/author-elephant.mjs
// Once a part has been redrawn by hand, change the JSON, not this script.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tintPalette } from '../engine/shading.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const r1 = (v) => +v.toFixed(1);

// Closed Catmull-Rom spline through the points -> "M ... C ... Z".
// A point written [x, y, 'c'] is a corner (no handles).
function blob(points, k = 1) {
  const n = points.length;
  const P = (i) => points[(i + n) % n];
  let d = `M${r1(P(0)[0])} ${r1(P(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const a = p1[2] === 'c' ? 0 : k / 6, b = p2[2] === 'c' ? 0 : k / 6;
    d += `C${r1(p1[0] + (p2[0] - p0[0]) * a)} ${r1(p1[1] + (p2[1] - p0[1]) * a)} ${r1(p2[0] - (p3[0] - p1[0]) * b)} ${r1(p2[1] - (p3[1] - p1[1]) * b)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + 'Z';
}
// Outline points of a tapered tube along a centre line.
function tube(c, w, { startCap = 0.5, endCap = null } = {}) {
  const n = c.length;
  const nor = c.map((p, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    return [-dy / len, dx / len, dx / len, dy / len];
  });
  const L = c.map((p, i) => [p[0] + nor[i][0] * w[i] / 2, p[1] + nor[i][1] * w[i] / 2]);
  const R = c.map((p, i) => [p[0] - nor[i][0] * w[i] / 2, p[1] - nor[i][1] * w[i] / 2]);
  const e = n - 1, [nx, ny, dx, dy] = nor[e];
  const end = endCap ? endCap(c[e], [dx, dy], [nx, ny], w[e]) : [[c[e][0] + dx * w[e] / 2, c[e][1] + dy * w[e] / 2]];
  const s = [c[0][0] - nor[0][2] * w[0] * startCap, c[0][1] - nor[0][3] * w[0] * startCap];
  return [...L, ...end, ...R.reverse(), s];
}
const ellipse = (cx, cy, rx, ry) => blob([[cx - rx, cy], [cx - rx * 0.71, cy - ry * 0.71], [cx, cy - ry], [cx + rx * 0.71, cy - ry * 0.71], [cx + rx, cy], [cx + rx * 0.71, cy + ry * 0.71], [cx, cy + ry], [cx - rx * 0.71, cy + ry * 0.71]]);
// everything on the head is drawn at natural size, then enlarged about the neck (the "slightly cuter" rule)
const HEAD_SCALE = 1.22, NECK = [34, -94];
// review round 1: legs a quarter shorter, so everything above them sits DROP lower; the head a little more
const DROP = 9, HEAD_DROP = 13;
const hs = ([x, y, f]) => [NECK[0] + (x - NECK[0]) * HEAD_SCALE, NECK[1] + (y - NECK[1]) * HEAD_SCALE + HEAD_DROP, f];
const dn = ([x, y, f]) => [x, y + DROP, f];
const shift = (pts, dx, dy) => pts.map(([x, y, f]) => [x + dx, y + dy, f]);

// ---------------------------------------------------------------- outlines
// Local units. Origin on the ground under the body, +x forward, +y down.
// The rest pose stands 3 units taller than the standing pose (poses.stand
// lowers the root) so the straight rest legs have room to bend.
const BODY = [[30, -103], [40, -92], [45, -76], [42, -58], [30, -48], [8, -43.6], [-12, -42.6], [-32, -46.4], [-47.5, -58], [-53.5, -74], [-50.5, -90], [-40, -101], [-23, -107], [-5, -109], [14, -107]].map(dn);

const HEAD = [[31, -110], [38, -119.5], [46.5, -123.6], [53.5, -118.6], [60.5, -122.2], [69, -116.5], [74.5, -106.5], [75.5, -96], [78, -86], [74, -74], [68, -68], [64.5, -59.5], [56, -61], [44, -66], [33, -76], [28, -93]].map(hs);

const EAR = [[33, -111], [41, -114], [49, -110.5], [51.5, -102], [49, -91], [45, -80], [39, -70.5], [31, -76], [24, -88], [22.5, -100], [26, -108]].map(hs);
// fanned out: the back edge swings away from the head, the ear looks wider
const EAR_X1 = Math.max(...EAR.map((p) => p[0])), EAR_W = EAR_X1 - Math.min(...EAR.map((p) => p[0]));
const fan = (pts) => pts.map(([x, y]) => { const k = Math.max(0, (EAR_X1 - x) / EAR_W); return [EAR_X1 + (x - EAR_X1) * (1 + 0.5 * k), y - 3 * k + (y > -85 ? 2.5 * k : 0)]; });
const EAR_FAN = fan(EAR);

const PATCH = [[38.5, -72.5], [43, -78], [46.5, -86], [45, -88], [41.5, -81], [37, -75]].map(hs);
const PATCH_FAN = fan(PATCH);
// near-parallel columns; the foot is the leg plus a small pad
const legOutline = (cx, hipY, w, kneeY, wAnk, padB, padF, wTop, back) => [
  [cx - wTop / 2 - back, hipY - 8], [cx - back / 2, hipY - 14], [cx + wTop / 2, hipY - 8],
  [cx + (wTop + w) / 4 + 0.6, (hipY + kneeY) / 2], [cx + w / 2 - 0.2, kneeY], [cx + wAnk / 2, -15], [cx + wAnk / 2 + 0.3, -7],
  [cx + wAnk / 2 + padF, -3.2], [cx + wAnk / 2 + padF - 2.4, 0], [cx - wAnk / 2 - padB + 2.4, 0], [cx - wAnk / 2 - padB, -3.2],
  [cx - wAnk / 2 - 0.2, -7], [cx - wAnk / 2, -15], [cx - w / 2 + 0.2, kneeY], [cx - (wTop + w) / 4 - back * 0.7, (hipY + kneeY) / 2],
];
const HIND = { x: -32, hipY: -57.2, kneeY: -31, far: 7, w: 24, wAnk: 21.6 };
const FORE = { x: 24, hipY: -57.2, kneeY: -24.5, far: 5, w: 22, wAnk: 20.4 };
const hindLeg = (cx) => legOutline(cx, HIND.hipY, HIND.w, HIND.kneeY, HIND.wAnk, 0.8, 1.8, 30, 1.5);
const foreLeg = (cx) => legOutline(cx, FORE.hipY, FORE.w, FORE.kneeY, FORE.wAnk, 0.8, 1.8, 29, 2);
const FAR_Y = -2.5;

// the forehead runs into the trunk as one tapering mass (final coordinates, not scaled again)
const TRUNK_C = [[70, -84], [75, -68], [78.5, -54], [81, -42], [82, -31], [81.4, -21.5], [82.6, -13.6], [87.4, -9.8]];
const TRUNK_W = [40, 36, 29, 22.5, 17.5, 14, 11.8, 10];
const trunkTip = (c, d, n, w) => [
  [c[0] + d[0] * w * 0.3 + n[0] * w * 0.3, c[1] + d[1] * w * 0.3 + n[1] * w * 0.3],
  [c[0] + d[0] * w * 0.5 - n[0] * w * 0.05, c[1] + d[1] * w * 0.5 - n[1] * w * 0.05],
  [c[0] + d[0] * w * 0.85 - n[0] * w * 0.4, c[1] + d[1] * w * 0.85 - n[1] * w * 0.4], // the single finger of an Asian elephant
];
const TAIL_C = [[-49.5, -88], [-55, -77], [-57.5, -64.5], [-58.1, -52], [-57.3, -40]].map(dn);
const TAIL_W = [7, 5.4, 4.4, 3.8, 3.4];

const EYE = hs([64.3, -95.2]);
const lid = (drop) => blob([[60.9, -95.8], [61.9, -98.6], [64.3, -99.7], [66.7, -98.6], [67.7, -95.8], [66.4, -97.6 + drop], [64.3, -98.2 + drop * 1.15], [62.2, -97.6 + drop]].map(hs));
const nail = (x, y, w) => blob([[x - w / 2, y], [x - w * 0.36, y - 2.6], [x, y - 3.4], [x + w * 0.36, y - 2.6], [x + w / 2, y]]);

const leg = (id, parent, L, dx, dy, extra) => ({
  id, parent,
  joints: { hip: [L.x + dx, L.hipY + dy], knee: [L.x + dx, L.kneeY + dy], ankle: [L.x + dx, -8 + dy], toe: [L.x + dx + L.wAnk / 2 + 1, dy] },
  bend: 1, blend: [8, 3.5], limit: { flex: [0, 80] }, ...extra,
});

// ------------------------------------------------------------------ palette
const day = {
  skin: '#877c70', skinHi: '#988d7f', skinMid: '#7b7065', skinShade: '#645a52', skinLight: '#cfc3b0', skinFar: '#574e47',
  ear: '#7a6e64', earHi: '#8a7d72', earShade: '#5e534c', earPink: '#9a8377',
  tusk: '#f4ecd9', tuskShade: '#d2c4a8', nail: '#c4b8a8', hair: '#3a322d',
  eye: '#17120f', glint: '#ffffff', lid: '#4f453e', dust: '#c2a583',
};
const dusk = { ...tintPalette(day, '#cdbcd0', 0.72), skinLight: '#e2b79c', ear: '#4f4449', earHi: '#5c5055', earShade: '#3b3237', earPink: '#75606a', tusk: '#dccbbb', tuskShade: '#b3a093', glint: '#ffe9d6' };

// --------------------------------------------------------------------- data
const data = {
  schema: 1,
  id: 'elephant',
  name: 'Asian elephant',
  about: 'Local units: origin on the ground under the body, +x forward, +y down. Angles in degrees, positive = clockwise on screen. Outlines are SVG path strings with absolute M L Q C Z.',
  height: 117,
  sizes: { map: 48, ui: 160 },
  palette: { day, dusk },
  surfaces: {
    far: { base: 'skinFar' },
    farEar: { base: 'skinShade' },
    near: { base: 'skin', hi: 'skinHi', shade: 'skinShade', rim: 'skinLight', rimAbove: -62 },
    ear: { base: 'ear', hi: 'earHi', shade: 'earShade', rim: 'skinLight', shadeScale: 0.55, hiScale: 0.5 },
    ivory: { base: 'tusk', shade: 'tuskShade', shadeScale: 0.22 },
    nail: { base: 'nail' },
    tuft: { base: 'hair' },
    eye: { base: 'eye' },
    glint: { base: 'glint' },
    lid: { base: 'lid' },
    patch: { base: 'earPink' },
    cast: { base: 'skinShade' },
    form: { base: 'skinMid' },
  },
  bones: [
    { id: 'root', parent: null, pivot: [0, 0] },
    { id: 'hips', parent: 'root', pivot: [-32, -61], limit: { rot: [-4, 4] } },
    { id: 'chest', parent: 'root', pivot: [24, -61], limit: { rot: [-4, 4] } },
    { id: 'head', parent: 'chest', pivot: [34, -82], limit: { rot: [-14, 10] } },
    { id: 'earN', parent: 'head', pivot: hs([43, -111]).slice(0, 2), limit: { rot: [-16, 16] } },
    { id: 'earF', parent: 'head', pivot: hs([39, -114]).slice(0, 2), limit: { rot: [-16, 16] } },
  ],
  legs: [
    leg('legNH', 'hips', HIND, 0, 0, { lift: 2.6, fold: 9, heel: 16 }),
    leg('legNF', 'chest', FORE, 0, 0, { lift: 3, fold: 14, heel: 14 }),
    leg('legFH', 'hips', HIND, HIND.far, FAR_Y, { lift: 2.6, fold: 9, heel: 16 }),
    leg('legFF', 'chest', FORE, FORE.far, FAR_Y, { lift: 3, fold: 14, heel: 14 }),
  ],
  chains: [
    { id: 'tail', parent: 'hips', joints: TAIL_C, stiff: [0.1, 0.035], drag: 0.93, gravity: 60, inertia: 0.5, limit: { bend: 40 } },
    { id: 'trunk', parent: 'head', joints: TRUNK_C, stiff: [0.22, 0.07], drag: 0.88, gravity: 0, inertia: 0.35, limit: { bend: 70 } },
  ],
  parts: [
    { id: 'tail', surface: 'far', bind: { chain: 'tail' }, d: blob(tube(TAIL_C, TAIL_W)) },
    { id: 'tailTuft', surface: 'tuft', bind: 'tail.3', d: blob(tube([[-57.8, -44], [-57.1, -37], [-56.1, -30]].map(dn), [3.6, 6.4, 3])) },
    { id: 'legFH', surface: 'far', bind: { chain: 'legFH' }, d: blob(shift(hindLeg(HIND.x), HIND.far, FAR_Y)) },
    { id: 'legFF', surface: 'far', bind: { chain: 'legFF' }, d: blob(shift(foreLeg(FORE.x), FORE.far, FAR_Y)) },
    { id: 'earF', surface: 'farEar', bind: 'earF', d: blob(shift(EAR, -2, 5)), shapes: { fan: blob(shift(EAR_FAN, -4, 3)) } },
    { id: 'body', surface: 'near', bind: { blend: ['hips', 'chest'], from: [-24, -61], to: [16, -61] }, d: blob(BODY) },
    { id: 'legNH', surface: 'near', bind: { chain: 'legNH' }, d: blob(hindLeg(HIND.x)) },
    { id: 'legNF', surface: 'near', bind: { chain: 'legNF' }, d: blob(foreLeg(FORE.x)) },
    { id: 'trunk', surface: 'near', bind: { chain: 'trunk' }, d: blob(tube(TRUNK_C, TRUNK_W, { endCap: trunkTip })) },
    { id: 'head', surface: 'near', bind: 'head', d: blob(HEAD) },
    { id: 'shoulderForm', surface: 'form', over: 'near', bind: { blend: ['hips', 'chest'], from: [-24, -61], to: [16, -61] }, d: blob([[20, -92], [9, -78], [5, -60], [8, -44], [16, -38], [13, -52], [14, -68], [24, -84]].map(dn)) },
    { id: 'earCast', surface: 'cast', over: 'near', bind: 'earN', follows: 'earN', d: blob(shift(EAR, 3.5, 6)), shapes: { fan: blob(shift(EAR_FAN, 5, 7)) } },
    { id: 'tusk', surface: 'ivory', bind: 'head', d: blob(tube([[67, -52.5], [76, -45], [86.5, -40.6]], [7.6, 6, 2.6], { startCap: 0.3 })) },
    { id: 'earN', surface: 'ear', bind: 'earN', d: blob(EAR), shapes: { fan: blob(EAR_FAN) } },
    { id: 'earPatch', surface: 'patch', bind: 'earN', follows: 'earN', minPx: 110, d: blob(PATCH), shapes: { fan: blob(PATCH_FAN) } },
    { id: 'eye', surface: 'eye', bind: 'head', d: ellipse(EYE[0], EYE[1], 3, 3.3) },
    { id: 'eyeGlint', surface: 'glint', bind: 'head', minPx: 90, d: ellipse(EYE[0] - 1, EYE[1] - 1.2, 1.05, 1.05) },
    { id: 'eyelid', surface: 'lid', bind: 'head', d: lid(0), shapes: { closed: lid(5.4) } },
    ...[1.4, 5.6, 9.8].map((k, i) => ({ id: `nailNF${i}`, surface: 'nail', bind: 'legNF.foot', minPx: 110, d: nail(FORE.x + FORE.wAnk / 2 + 1.6 - k, -0.3, 4) })),
    ...[1.4, 5.6, 9.8].map((k, i) => ({ id: `nailNH${i}`, surface: 'nail', bind: 'legNH.foot', minPx: 110, d: nail(HIND.x + HIND.wAnk / 2 + 1.6 - k, -0.3, 4) })),
  ],
  poses: {
    stand: { bones: { root: { y: 1 } } },
    zero: {},
    walk: [
      { at: 0.06, pose: { bones: { head: { rot: -1.6, y: -0.4 } }, chains: { trunk: [0, 1.2, 1.8, 2, 1.6, 1, 0], tail: [5, 4, 3, 2] } } },
      { at: 0.31, pose: { bones: { head: { rot: 2.4, y: 0.9 } }, chains: { trunk: [0, 0.4, 0.6, 0.6, 0.4, 0, 0], tail: [1, 1, 0, 0] } } },
      { at: 0.56, pose: { bones: { head: { rot: -1.6, y: -0.4 } }, chains: { trunk: [0, -1.2, -1.8, -2, -1.6, -1, 0], tail: [-5, -4, -3, -2] } } },
      { at: 0.81, pose: { bones: { head: { rot: 2.4, y: 0.9 } }, chains: { trunk: [0, -0.4, -0.6, -0.6, -0.4, 0, 0], tail: [-1, -1, 0, 0] } } },
    ],
    earOut: { bones: { head: { rot: -1.5 }, earN: { rot: -3 }, earF: { rot: -4 } }, morph: { 'earN:fan': 1, 'earF:fan': 1 } },
    earBack: { bones: { head: { rot: -0.6 }, earN: { rot: 1.5 }, earF: { rot: 1 } }, morph: { 'earN:fan': 0.1, 'earF:fan': 0.08 } },
    earHalf: { bones: { head: { rot: -1 }, earN: { rot: -2 }, earF: { rot: -2 } }, morph: { 'earN:fan': 0.7, 'earF:fan': 0.7 } },
    trunkSniff: { bones: { head: { rot: -2.5 } }, chains: { trunk: [-2, -4, -6, -8, -11, -13, -12] } },
    trunkIn: { bones: { head: { rot: 1 } }, chains: { trunk: [1, 3, 4, 5, 6, 6, 4] } },
    tailLeft: { chains: { tail: [16, 12, 9, 6] } },
    tailRight: { chains: { tail: [-12, -9, -6, -4] } },
    dustReach: { bones: { head: { rot: 6, y: 1 }, chest: { rot: 1.2 } }, chains: { trunk: [5, 5, 2, -6, -16, -24, -26] }, morph: { 'earN:fan': 0.15 } },
    dustScoop: { bones: { head: { rot: 5, y: 0.8 }, chest: { rot: 1 } }, chains: { trunk: [4, 8, 12, 16, 20, 24, 20] }, morph: { 'earN:fan': 0.1 } },
    dustWind: { bones: { head: { rot: 2 }, chest: { rot: 0.4 } }, chains: { trunk: [-4, 0, 8, 18, 26, 30, 26] }, morph: { 'earN:fan': 0.3, 'earF:fan': 0.3 } },
    dustLift: { bones: { head: { rot: -1, y: 0 }, chest: { rot: -0.4 } }, chains: { trunk: [-23, -28, -17, 3, 26, 54, 50] }, morph: { 'earN:fan': 0.4, 'earF:fan': 0.4 } },
    dustSwing: { bones: { root: { x: -0.4 }, head: { rot: -3, y: -0.2 }, chest: { rot: -0.9 } }, chains: { trunk: [-28, -33, -30, -20, 40, 50, 40] }, morph: { 'earN:fan': 0.55, 'earF:fan': 0.55 } },
    dustRise: { bones: { root: { x: -0.8 }, head: { rot: -5, y: -0.3 }, chest: { rot: -1.4 }, hips: { rot: -0.4 } }, chains: { trunk: [-33, -38, -42, -42, -34, 38, 53] }, morph: { 'earN:fan': 0.7, 'earF:fan': 0.7 } },
    dustThrow: { bones: { root: { x: -1.6 }, head: { rot: -9, y: -0.6 }, chest: { rot: -2.6 }, hips: { rot: -0.8 } }, chains: { trunk: [-36, -44, -44, -42, -38, -14, 22] }, morph: { 'earN:fan': 0.9, 'earF:fan': 0.9 } },
    dustOver: { bones: { root: { x: -1 }, head: { rot: -7, y: -0.4 }, chest: { rot: -1.8 }, hips: { rot: -0.5 } }, chains: { trunk: [-32, -42, -42, -40, -30, 0, 30] }, morph: { 'earN:fan': 0.6, 'earF:fan': 0.6 } },
    dustMid: { bones: { head: { rot: -2, y: 0 }, chest: { rot: -0.4 } }, chains: { trunk: [-18, -13, 3, 13, 22, 32, 44] }, morph: { 'earN:fan': 0.45, 'earF:fan': 0.45 } },
    dustDown: { bones: { root: { x: 0.6 }, head: { rot: 2.2, y: 0.5 }, chest: { rot: 0.9 } }, chains: { trunk: [-12, -8, 0, 8, 14, 18, 16] }, morph: { 'earN:fan': 0.3, 'earF:fan': 0.3 } },
    dustSettle: { bones: { head: { rot: -0.8 }, chest: { rot: -0.3 } }, chains: { trunk: [-4, -3, 0, 4, 8, 10, 8] }, morph: { 'earN:fan': 0.1, 'earF:fan': 0.1 } },
  },
  clips: {
    earFan: { kind: 'idle', weight: 3, keys: [{ t: 0, pose: 'zero' }, { t: 0.75, pose: 'earOut' }, { t: 1.45, pose: 'earBack' }, { t: 2.15, pose: 'earOut' }, { t: 2.85, pose: 'earBack' }, { t: 3.5, pose: 'earHalf' }, { t: 4.5, pose: 'zero' }] },
    trunkSway: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 1.3, pose: 'trunkSniff' }, { t: 2.5, pose: 'trunkIn' }, { t: 3.8, pose: 'zero' }] },
    tailSwish: { kind: 'idle', weight: 2, keys: [{ t: 0, pose: 'zero' }, { t: 0.55, pose: 'tailLeft' }, { t: 1.1, pose: 'tailRight' }, { t: 1.6, pose: 'tailLeft' }, { t: 2.5, pose: 'zero' }] },
    dustBath: { kind: 'special', weight: 0, keys: [{ t: 0, pose: 'zero' }, { t: 1.1, pose: 'dustReach' }, { t: 1.8, pose: 'dustScoop' }, { t: 2.4, pose: 'dustWind' }, { t: 3, pose: 'dustLift' }, { t: 3.4, pose: 'dustSwing' }, { t: 3.8, pose: 'dustRise' }, { t: 4.2, pose: 'dustThrow' }, { t: 4.7, pose: 'dustOver' }, { t: 5.2, pose: 'dustRise' }, { t: 5.7, pose: 'dustSwing' }, { t: 6.2, pose: 'dustLift' }, { t: 6.8, pose: 'dustMid' }, { t: 7.4, pose: 'dustDown' }, { t: 8, pose: 'dustSettle' }, { t: 8.8, pose: 'zero' }], fx: [{ t: 4.1, kind: 'puff', chain: 'trunk', tone: 'dust', count: 14, dir: [-0.97, 0.05] }] },
  },
  special: 'dustBath',
  gait: {
    about: 'offsets: when each paw touches down, as a share of the cycle (slow lateral-sequence walk). duty: share of the cycle a paw is on the ground. stride: ground covered per cycle. speed: usual walking speed, units per second. bob: rise of each girdle over mid-stance. reach: how far the shoulder and hip follow the paw.',
    offsets: { legNH: 0, legNF: 0.25, legFH: 0.5, legFF: 0.75 },
    duty: 0.76, stride: 40, speed: 19,
    bob: { hips: 1.3, hipsLeg: 'legNH', chest: 1.1, chestLeg: 'legNF' },
    reach: 0.3,
  },
  springs: {
    earN: { channel: 'earN.rot', k: 90, d: 7, drive: [['chestVy', 0.38, 5], ['accel', -0.05, 4], ['headVr', -0.2, 5]] },
    earF: { channel: 'earF.rot', k: 70, d: 6, drive: [['chestVy', 0.38, 5], ['accel', -0.05, 4], ['headVr', -0.2, 5]] },
  },
  breath: { period: 4.4, channels: { 'chest.sy': 0.018, 'hips.sy': 0.008, 'head.y': -0.2 } },
  blink: { channel: 'eyelid:closed', every: [3.2, 6.5], dur: 0.24 },
  shadow: { x: 2, y: 0, rx: 66, ry: 9.5, foot: { rx: 15, ry: 4.4, dx: -10, dy: 0.4 } },
};

const out = path.resolve(here, '../data/elephant.json');
// one part, bone, pose or clip per line: easy to diff and to edit by hand
const lines = (arr) => '[\n' + arr.map((v) => '    ' + JSON.stringify(v)).join(',\n') + '\n  ]';
const obj = (o) => '{\n' + Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n  }';
const body = Object.entries(data).map(([k, v]) => {
  const s = Array.isArray(v) ? lines(v) : (v && typeof v === 'object' && ['palette', 'surfaces', 'poses', 'clips', 'gait', 'springs'].includes(k)) ? obj(v) : JSON.stringify(v);
  return `  ${JSON.stringify(k)}: ${s}`;
}).join(',\n');
fs.writeFileSync(out, `{\n${body}\n}\n`);
JSON.parse(fs.readFileSync(out, 'utf8'));
console.log('wrote', path.relative(process.cwd(), out), fs.statSync(out).size, 'bytes');
