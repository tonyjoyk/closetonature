// Shared helpers for the authoring scripts (tools/author-<species>.mjs).
// blob, tube and ellipse are the ones first written in author-elephant.mjs,
// moved here unchanged so new species do not copy them again.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
export const ellipsePts = (cx, cy, rx, ry, rot = 0) => [[-1, 0], [-0.71, -0.71], [0, -1], [0.71, -0.71], [1, 0], [0.71, 0.71], [0, 1], [-0.71, 0.71]].map(([u, v]) => {
  const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180);
  return [cx + u * rx * c - v * ry * s, cy + u * rx * s + v * ry * c];
});
export const ellipse = (cx, cy, rx, ry, rot = 0) => blob(ellipsePts(cx, cy, rx, ry, rot));
export const shift = (pts, dx, dy) => pts.map(([x, y, f]) => [x + dx, y + dy, f]);
// rotate (degrees, clockwise on screen) and scale about a point
export const turn = (pts, [ox, oy], deg, k = 1) => {
  const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
  return pts.map(([x, y, f]) => [ox + ((x - ox) * c - (y - oy) * s) * k, oy + ((x - ox) * s + (y - oy) * c) * k, f]);
};
export const polar = ([ox, oy], deg, r) => [ox + Math.cos(deg * Math.PI / 180) * r, oy + Math.sin(deg * Math.PI / 180) * r];
export const mixPts = (A, B, t) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * t, p[1] + (B[i][1] - p[1]) * t, p[2]]);

// Write data/<id>.json, one part, bone, pose or clip per line: easy to diff and to edit by hand.
export function write(data) {
  const out = path.resolve(here, `../data/${data.id}.json`);
  const lines = (arr) => '[\n' + arr.map((v) => '    ' + JSON.stringify(v)).join(',\n') + '\n  ]';
  const obj = (o) => '{\n' + Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n  }';
  const body = Object.entries(data).map(([k, v]) => {
    const s = Array.isArray(v) ? lines(v) : (v && typeof v === 'object' && ['palette', 'surfaces', 'poses', 'clips', 'gait', 'springs'].includes(k)) ? obj(v) : JSON.stringify(v);
    return `  ${JSON.stringify(k)}: ${s}`;
  }).join(',\n');
  fs.writeFileSync(out, `{\n${body}\n}\n`);
  JSON.parse(fs.readFileSync(out, 'utf8'));
  console.log('wrote', path.relative(process.cwd(), out), fs.statSync(out).size, 'bytes');
}
