// Shared authoring helpers for the four-legged roamers (gaur, tahr, macaque,
// squirrel). Same idea as tools/author-elephant.mjs: short point lists become
// smooth closed outlines (SVG path strings) and a species file is written.
// The JSON in data/ is what the engine reads; these scripts only save typing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCharacter, tintPalette } from '../engine/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const r1 = (v) => +v.toFixed(1);

// Closed Catmull-Rom spline through the points -> "M ... C ... Z".
// A point written [x, y, 'c'] is a corner (no handles).
export function blob(points, k = 1) {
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
export function tube(c, w, { startCap = 0.5, endCap = null } = {}) {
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

export const ellipse = (cx, cy, rx, ry) => blob([[cx - rx, cy], [cx - rx * 0.71, cy - ry * 0.71], [cx, cy - ry], [cx + rx * 0.71, cy - ry * 0.71], [cx + rx, cy], [cx + rx * 0.71, cy + ry * 0.71], [cx, cy + ry], [cx - rx * 0.71, cy + ry * 0.71]]);
export const shift = (pts, dx, dy) => pts.map(([x, y, f]) => [x + dx, y + dy, f]);
// scale points about a centre (the "slightly cuter" head rule)
export const scaleAbout = (pts, [cx, cy], k) => pts.map(([x, y, f]) => [cx + (x - cx) * k, cy + (y - cy) * k, f]);

// A leg drawn as a tube down its centre line, ending in a flat sole on the
// ground. c: centre points from inside the body down to just above the
// ground; w: widths; toe/heel: how far the sole reaches past the last width.
// paw: a soft hand or foot (rounded toe and heel) instead of a hoof's corners.
export function legOutline(c, w, { toe = 1.5, heel = 0.3, ground = 0, startCap = 0.5, paw = false, instep = [0.55, 3.3] } = {}) {
  return tube(c, w, {
    startCap,
    endCap: (p, d, n, wd) => (paw
      ? [[p[0] - wd / 2 - heel, ground - 1.4], [p[0] - wd / 2 - heel + 1.6, ground, 'c'], [p[0] + wd / 2 + toe - 2, ground, 'c'], [p[0] + wd / 2 + toe, ground - 1.5], [p[0] + wd / 2 + toe * instep[0], ground - instep[1]]]
      : [[p[0] - wd / 2 - heel, ground, 'c'], [p[0] + wd / 2 + toe, ground, 'c']]),
  });
}
// The lower part of a leg as its own outline (a pale stocking, a dark sock):
// the same edge points as legOutline from centre point `from` down, so it
// follows the leg exactly.
export function stockOutline(c, w, from, opts = {}) {
  const full = legOutline(c, w, opts);
  const n = c.length;
  const L = full.slice(from, n), cap = full.slice(n, n + 2), R = full.slice(n + 2, n + 2 + (n - from));
  L[0] = [L[0][0], L[0][1], 'c']; R[R.length - 1] = [R[R.length - 1][0], R[R.length - 1][1], 'c'];
  return [...L, ...cap, ...R];
}
// A hoof or paw pad under a leg: flat on the ground, bound to the foot bone.
export function hoof(cx, w, h, { toe = 1.5, heel = 0.3, ground = 0, slope = 1 } = {}) {
  return blob([[cx - w / 2 - heel, ground, 'c'], [cx + w / 2 + toe, ground, 'c'], [cx + w / 2 + toe - slope, ground - h * 0.6], [cx + w / 2 + 0.2, ground - h, 'c'], [cx - w / 2 - 0.1, ground - h, 'c']]);
}
// Engine leg entry from joints.
export const legDef = (id, parent, J, dx = 0, dy = 0, extra = {}) => ({
  id, parent,
  joints: { hip: [J.hip[0] + dx, J.hip[1] + dy], knee: [J.knee[0] + dx, J.knee[1] + dy], ankle: [J.ankle[0] + dx, J.ankle[1] + dy], toe: [J.toe[0] + dx, J.toe[1] + dy] },
  bend: J.bend ?? 1, blend: J.blend || [7, 3], limit: { flex: J.flex || [0, 95] }, ...extra,
});

// Eye, glint and a lid that closes (blink channel `${id}lid:closed`).
export function eyeParts(x, y, r, bone, { glintPx = 90, id = 'eye' } = {}) {
  const lid = (drop) => blob([[x - r - 0.4, y - 0.5], [x - r * 0.72, y - r * 0.95], [x, y - r * 1.25], [x + r * 0.72, y - r * 0.95], [x + r + 0.4, y - 0.5],
    [x + r * 0.62, y - r * 0.6 + drop], [x, y - r * 0.8 + drop * 1.12], [x - r * 0.62, y - r * 0.6 + drop]]);
  return [
    { id, surface: 'eye', bind: bone, d: ellipse(x, y, r, r * 1.08) },
    { id: `${id}Glint`, surface: 'glint', bind: bone, minPx: glintPx, d: ellipse(x - r * 0.33, y - r * 0.4, r * 0.34, r * 0.34) },
    { id: `${id}lid`, surface: 'lid', bind: bone, d: lid(0), shapes: { closed: lid(r * 1.75) } },
  ];
}

export const duskOf = (day, over = {}, tintHex = '#cdbcd0', k = 0.72) => ({ ...tintPalette(day, tintHex, k), ...over });

// Measure the standing animal and write data/<id>.json, one part, bone, pose
// or clip per line (easy to diff and to edit by hand).
export function writeSpecies(data) {
  data.height = 100;
  const c = createCharacter(data, { size: 160, blink: false });
  for (let i = 0; i < 60; i++) c.update(1 / 60, {});
  let top = 0, x0 = Infinity, x1 = -Infinity;
  for (const p of c.pts) for (let k = 0; k < p.length; k += 2) { top = Math.min(top, p[k + 1]); x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); }
  data.height = r1(-top);
  const ordered = { schema: data.schema, id: data.id, name: data.name, about: data.about, height: data.height, ...data };
  const out = path.resolve(here, `../data/${data.id}.json`);
  const lines = (arr) => '[\n' + arr.map((v) => '    ' + JSON.stringify(v)).join(',\n') + '\n  ]';
  const obj = (o) => '{\n' + Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n  }';
  const body = Object.entries(ordered).map(([k, v]) => {
    const s = Array.isArray(v) ? lines(v) : (v && typeof v === 'object' && ['palette', 'surfaces', 'poses', 'clips', 'gait', 'springs'].includes(k)) ? obj(v) : JSON.stringify(v);
    return `  ${JSON.stringify(k)}: ${s}`;
  }).join(',\n');
  fs.writeFileSync(out, `{\n${body}\n}\n`);
  JSON.parse(fs.readFileSync(out, 'utf8'));
  console.log('wrote', path.relative(process.cwd(), out), fs.statSync(out).size, 'bytes; height', data.height, 'width', r1(x1 - x0));
}

export const ABOUT = 'Local units: origin on the ground under the body, +x forward, +y down. Angles in degrees, positive = clockwise on screen. Outlines are SVG path strings with absolute M L Q C Z.';

// Enlarge a whole species in local units (outlines, joints, gait, poses), so
// a small animal gets the same rim and shade widths at 48 px as a large one.
export function scaleSpecies(data, K) {
  const n = (v) => r1(v * K), pt = (p) => p.map(n);
  const path = (d) => d.replace(/-?\d+(\.\d+)?/g, (m) => String(n(+m)));
  for (const p of data.parts) {
    p.d = path(p.d);
    if (p.shapes) for (const k of Object.keys(p.shapes)) p.shapes[k] = path(p.shapes[k]);
    if (p.bind && p.bind.from) { p.bind = { ...p.bind, from: pt(p.bind.from), to: pt(p.bind.to) }; }
  }
  for (const b of data.bones) b.pivot = pt(b.pivot);
  for (const L of data.legs) {
    for (const k of Object.keys(L.joints)) L.joints[k] = pt(L.joints[k]);
    L.blend = L.blend.map(n); if (L.lift != null) L.lift = n(L.lift);
  }
  for (const C of data.chains) C.joints = C.joints.map(pt);
  for (const s of Object.values(data.surfaces)) if (s.rimAbove != null) s.rimAbove = n(s.rimAbove);
  const pose = (P) => { for (const o of [...Object.values(P.bones || {}), ...Object.values(P.legs || {})]) { if (o.x != null) o.x = n(o.x); if (o.y != null) o.y = n(o.y); } };
  for (const P of Object.values(data.poses)) { if (Array.isArray(P)) P.forEach((k) => pose(k.pose)); else pose(P); }
  const g = data.gait; g.stride = n(g.stride); g.speed = n(g.speed); g.bob.hips = n(g.bob.hips); g.bob.chest = n(g.bob.chest);
  for (const [k, v] of Object.entries(data.breath.channels)) if (k.endsWith('.y') || k.endsWith('.x')) data.breath.channels[k] = n(v);
  const sh = data.shadow; Object.assign(sh, { x: n(sh.x), y: n(sh.y), rx: n(sh.rx), ry: n(sh.ry) }); Object.assign(sh.foot, { rx: n(sh.foot.rx), ry: n(sh.foot.ry), dx: n(sh.foot.dx), dy: n(sh.foot.dy) });
  return data;
}

// A soft paw as its own rigid outline round the ankle (bind it to the foot
// bone, on the same surface as the leg, so the two are filled as one shape).
// Used where a short, thick leg would fold over a sole drawn into its outline.
export function pawFoot([ax, ay], w, { toe = 5, heel = 0.8, ground = 0 } = {}) {
  const front = ax + w / 2 + toe, back = ax - w / 2 - heel, h = ground - ay;
  return [[back, ground - 1.5], [back + 1.5, ground, 'c'], [front - 1.8, ground, 'c'], [front, ground - 1.4], [front - 2.2, ground - h * 0.72], [ax + w / 2 + 0.4, ay - 0.6], [ax, ay - w * 0.42], [ax - w / 2 - 0.2, ay - 0.4]];
}

// A marking round the lower leg (a stocking), for a surface with `mark: true`
// painted `over` the leg's surface: wider than the leg (the engine clips it to
// the leg), with a soft top edge that sits higher behind than in front.
export function stockMark(c, w, from, { rise = 3, dip = 3, pad = 1.6, ground = 0 } = {}) {
  const [x0, y0] = c[from], h = w[from] / 2 + pad;
  const right = [], left = [];
  for (let i = from + 1; i < c.length - 2; i++) { right.push([c[i][0] + w[i] / 2 + pad, c[i][1]]); left.unshift([c[i][0] - w[i] / 2 - pad, c[i][1]]); }
  const e = c.length - 1;
  return [[x0 - h, y0 - rise], [x0 - h * 0.3, y0 - rise * 0.2 + 1.4], [x0 + h * 0.5, y0 + dip * 0.7 + 1], [x0 + h, y0 + dip], ...right,
    [c[e][0] + w[e] / 2 + pad + 1, ground - 1.5], [c[e][0] - w[e] / 2 - pad, ground - 1.5], ...left];
}
// A tube with a fur edge: the centre line is resampled and every second
// width is a little larger, which gives shallow tufts along both sides.
export function furTube(c, w, { n = 13, tuft = 0.08, startCap = 0.3 } = {}) {
  const m = c.length - 1, cr = (a, b, d, e, t) => 0.5 * ((2 * b) + (-a + d) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (-a + 3 * b - 3 * d + e) * t * t * t);
  const C = [], W = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) * m, k = Math.min(m - 1, Math.floor(u)), t = u - k;
    const P = (j) => c[Math.max(0, Math.min(m, j))], Q = (j) => w[Math.max(0, Math.min(m, j))];
    C.push([0, 1].map((a) => cr(P(k - 1)[a], P(k)[a], P(k + 1)[a], P(k + 2)[a], t)));
    // the last two samples close the end into a round brush
    W.push(cr(Q(k - 1), Q(k), Q(k + 1), Q(k + 2), t) * (i === 0 ? 1 : 1 + tuft * (i % 2 ? 1 : -1)) * (i === n - 1 ? 0.42 : i === n - 2 ? 0.86 : 1));
  }
  return tube(C, W, { startCap });
}
