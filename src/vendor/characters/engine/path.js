// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/v2/engine/path.js (commit 6408bfe).
// Outlines as data. A part's outline is an SVG path string using absolute
// M, L, Q, C and Z only (what Inkscape writes with "absolute coordinates").
// Parsed once into a command list and a flat point list; the points are what
// the skeleton deforms each frame.

const ARGS = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };

export function parsePath(d) {
  const tokens = d.match(/[MLQCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
  const cmds = [];
  let i = 0;
  let cur = null;
  while (i < tokens.length) {
    let t = tokens[i];
    if (/[a-z]/i.test(t)) {
      cur = t.toUpperCase();
      if (!(cur in ARGS) || t !== cur) throw new Error(`path: only absolute M L Q C Z are supported, got "${t}"`);
      i++;
      if (cur === 'Z') { cmds.push({ c: 'Z', p: [] }); continue; }
    }
    if (!cur) throw new Error('path: must start with M');
    const n = ARGS[cur];
    const p = tokens.slice(i, i + n).map(Number);
    if (p.length < n || p.some(Number.isNaN)) throw new Error('path: bad numbers');
    cmds.push({ c: cur, p });
    i += n;
    if (cur === 'M') cur = 'L';
  }
  return cmds;
}

// Flat description: ops is a string of command letters, pts the coordinates in order.
export function flatten(cmds) {
  const pts = [];
  let ops = '';
  for (const k of cmds) { ops += k.c; for (const v of k.p) pts.push(v); }
  return { ops, pts: Float32Array.from(pts) };
}

export function toPathString(ops, pts, digits = 1) {
  const r = (v) => +v.toFixed(digits);
  let s = '', j = 0;
  for (const c of ops) {
    const n = ARGS[c];
    s += c;
    for (let k = 0; k < n; k++) s += (k ? ' ' : '') + r(pts[j + k]);
    j += n;
  }
  return s;
}

// Draw onto anything with the canvas path methods (a 2D context or a Path2D).
export function trace(target, ops, pts) {
  let j = 0;
  for (let i = 0; i < ops.length; i++) {
    switch (ops.charCodeAt(i)) {
      case 77: target.moveTo(pts[j], pts[j + 1]); j += 2; break;
      case 76: target.lineTo(pts[j], pts[j + 1]); j += 2; break;
      case 81: target.quadraticCurveTo(pts[j], pts[j + 1], pts[j + 2], pts[j + 3]); j += 4; break;
      case 67: target.bezierCurveTo(pts[j], pts[j + 1], pts[j + 2], pts[j + 3], pts[j + 4], pts[j + 5]); j += 6; break;
      default: target.closePath();
    }
  }
}

// Sample the outline as polylines (one per subpath), for tests and bounds.
export function polylines(ops, pts, steps = 8) {
  const out = [];
  let cur = null, x = 0, y = 0, j = 0;
  for (const c of ops) {
    if (c === 'M') { cur = [[pts[j], pts[j + 1]]]; out.push(cur); x = pts[j]; y = pts[j + 1]; j += 2; }
    else if (c === 'L') { x = pts[j]; y = pts[j + 1]; cur.push([x, y]); j += 2; }
    else if (c === 'Q') {
      const [cx, cy, ex, ey] = [pts[j], pts[j + 1], pts[j + 2], pts[j + 3]];
      for (let s = 1; s <= steps; s++) { const t = s / steps, u = 1 - t; cur.push([u * u * x + 2 * u * t * cx + t * t * ex, u * u * y + 2 * u * t * cy + t * t * ey]); }
      x = ex; y = ey; j += 4;
    } else if (c === 'C') {
      const [ax, ay, bx, by, ex, ey] = [pts[j], pts[j + 1], pts[j + 2], pts[j + 3], pts[j + 4], pts[j + 5]];
      for (let s = 1; s <= steps; s++) {
        const t = s / steps, u = 1 - t;
        cur.push([u * u * u * x + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * ex, u * u * u * y + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * ey]);
      }
      x = ex; y = ey; j += 6;
    }
  }
  return out;
}

export function signedArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

// Reverse a single closed subpath (M ... Z), keeping its shape. Used so every
// outline winds the same way and overlapping parts fill as one silhouette.
export function reversePath(cmds) {
  const closed = cmds[cmds.length - 1].c === 'Z';
  const body = closed ? cmds.slice(0, -1) : cmds;
  const segs = [];
  let prev = body[0].p;
  for (let i = 1; i < body.length; i++) {
    const k = body[i];
    segs.push({ c: k.c, from: prev, ctrl: k.p.slice(0, -2), to: k.p.slice(-2) });
    prev = k.p.slice(-2);
  }
  const out = [{ c: 'M', p: [...prev] }];
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    const ctrl = [];
    for (let k = s.ctrl.length - 2; k >= 0; k -= 2) ctrl.push(s.ctrl[k], s.ctrl[k + 1]);
    out.push({ c: s.c, p: [...ctrl, ...s.from] });
  }
  if (closed) out.push({ c: 'Z', p: [] });
  return out;
}

// True if a closed polyline crosses itself. Neighbouring edges are skipped.
export function selfIntersects(poly) {
  const n = poly.length;
  const pts = poly;
  const cross = (ax, ay, bx, by) => ax * by - ay * bx;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = pts[j], d = pts[(j + 1) % n];
      const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
      const den = cross(r[0], r[1], s[0], s[1]);
      if (Math.abs(den) < 1e-9) continue;
      const t = cross(c[0] - a[0], c[1] - a[1], s[0], s[1]) / den;
      const u = cross(c[0] - a[0], c[1] - a[1], r[0], r[1]) / den;
      if (t > 1e-4 && t < 1 - 1e-4 && u > 1e-4 && u < 1 - 1e-4) return { i, j, x: a[0] + t * r[0], y: a[1] + t * r[1] };
    }
  }
  return null;
}
