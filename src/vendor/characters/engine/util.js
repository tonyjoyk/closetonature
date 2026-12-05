// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/util.js (commit 6408bfe).
// Small maths and colour helpers.
// Source: Walking for Nothing, src/scene/util.js (same owner; rng, lerp, clamp,
// smooth, noise1, hexToRgb, mix, css, tint, shade copied as they are).

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

// Deterministic PRNG so behaviour is repeatable for a given seed.
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  return next;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const frac = (a) => a - Math.floor(a);
export const smooth = (t) => t * t * (3 - 2 * t);
export const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// Smooth 1D gradient noise in roughly -1..1 (Perlin style, deterministic).
const GRAD = Array.from({ length: 256 }, (_, i) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
});
export function noise1(x) {
  const i = Math.floor(x);
  const f = x - i;
  const a = GRAD[i & 255] * f;
  const b = GRAD[(i + 1) & 255] * (f - 1);
  const u = f * f * f * (f * (f * 6 - 15) + 10);
  return (a + (b - a) * u) * 2;
}

// ---- colour -------------------------------------------------------------
export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(c) {
  return '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
export function css(c, alpha = 1) {
  const r = Math.round(clamp(c[0], 0, 255));
  const g = Math.round(clamp(c[1], 0, 255));
  const b = Math.round(clamp(c[2], 0, 255));
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}
// Multiply a colour by a tint colour and a brightness scalar.
export function tint(c, t, k = 1) {
  return [c[0] * (t[0] / 255) * k, c[1] * (t[1] / 255) * k, c[2] * (t[2] / 255) * k];
}
export function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }

// ---- 2D affine matrices [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f
export const IDENT = [1, 0, 0, 1, 0, 0];
// A after B (apply B first).
export function mmul(A, B) {
  return [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
  ];
}
export const mapX = (M, x, y) => M[0] * x + M[2] * y + M[4];
export const mapY = (M, x, y) => M[1] * x + M[3] * y + M[5];
// Rotate by rot (radians) and scale about pivot (px, py), then move the pivot to (qx, qy).
export function pivotMatrix(px, py, qx, qy, rot, sx = 1, sy = 1) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const a = c * sx, b = s * sx, cc = -s * sy, d = c * sy;
  return [a, b, cc, d, qx - (a * px + cc * py), qy - (b * px + d * py)];
}
