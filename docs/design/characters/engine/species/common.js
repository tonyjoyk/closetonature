// Shared drawing parts for the species files: shaded limbs, feet, chains
// (trunks, tails, necks) driven by springs, and fur edges.
import { taperedPath, fillPath, shadeGrad, rimLight } from '../shading.js';
import { lerpPt } from '../util.js';

// A chain of segments from base, each turned by angles[i] relative to the
// previous (radians, screen space, + = clockwise). baseAng is the direction of
// the first segment (0 = +x). Returns the points (base included).
export function chain(base, baseAng, lens, angles) {
  const pts = [{ x: base.x, y: base.y }];
  let a = baseAng, p = pts[0];
  for (let i = 0; i < lens.length; i++) {
    a += angles[i] || 0;
    p = { x: p.x + Math.cos(a) * lens[i], y: p.y + Math.sin(a) * lens[i] };
    pts.push(p);
  }
  return pts;
}

// A leg: pivot -> knee -> paw as one tapered shape, filled, shaded on its back
// edge and rim lit. widths: [top, knee, paw].
export function drawLeg(ctx, light, leg, color, widths, o = {}) {
  const pts = [leg.pivot, lerpPt(leg.pivot, leg.knee, 0.5), leg.knee, lerpPt(leg.knee, leg.paw, 0.55), leg.paw];
  const w = [widths[0], (widths[0] + widths[1]) / 2 + (o.bulge || 0), widths[1], (widths[1] + widths[2]) / 2, widths[2]];
  const build = () => {
    taperedPath(ctx, pts, w, true, o.capEnd ?? true);
    if (o.foot) o.foot();
  };
  if (o.foot) { fillPath(ctx, color, () => taperedPath(ctx, pts, w, true, o.capEnd ?? true)); fillPath(ctx, color, o.foot); }
  else fillPath(ctx, color, build);
  if (!o.far) {
    // shade the back of the leg, only below where it leaves the body
    const top = o.shadeTop ?? (leg.pivot.y + (leg.paw.y - leg.pivot.y) * 0.3);
    ctx.save();
    ctx.beginPath(); ctx.rect(-4000, top, 8000, 8000); ctx.clip();
    const parts = o.foot ? [() => taperedPath(ctx, pts, w, true, o.capEnd ?? true), o.foot] : [build];
    for (const b of parts) shadeGrad(ctx, light, b, leg.paw.x - widths[2] * 0.62, 0, leg.paw.x + widths[2] * 0.3, 0, o.shade ?? 0.38);
    ctx.restore();
    if (o.rim) rimLight(ctx, light, build, o.rimW ?? 1.6, 0.8);
  }
  return build;
}

// A scalloped fur edge along a closed set of points: small bumps outward.
export function furBlob(pts, bump = 3, every = 1, seed = 0) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    out.push(a);
    if (i % every === 0) {
      const m = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const k = bump * (0.7 + 0.3 * Math.sin(i * 2.3 + seed));
      out.push([m.x + (dy / L) * k, m.y - (dx / L) * k]);
    }
  }
  return out;
}

export const offset = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);

// A soft furry band along a chain (tails): offset points on both sides with a
// gentle wave in the width, closed into one smooth blob.
export function fluffyBand(ctx, pts, widths, bump = 2, seed = 0) {
  const n = pts.length;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const w = widths[i] / 2;
    const j1 = 1 + (bump / Math.max(1, w)) * Math.sin(i * 2.7 + seed);
    const j2 = 1 + (bump / Math.max(1, w)) * Math.sin(i * 2.1 + seed + 1.3);
    L.push([pts[i].x + nx * w * j1, pts[i].y + ny * w * j1]);
    R.push([pts[i].x - nx * w * j2, pts[i].y - ny * w * j2]);
  }
  const tip = pts[n - 1], pre = pts[n - 2];
  const tx = tip.x - pre.x, ty = tip.y - pre.y, tl = Math.hypot(tx, ty) || 1;
  const cap = [tip.x + (tx / tl) * widths[n - 1] * 0.45, tip.y + (ty / tl) * widths[n - 1] * 0.45];
  const outline = [...L, cap, ...R.reverse()];
  // blob() is imported lazily to keep this file's imports short
  const q = outline;
  const m = q.length;
  ctx.moveTo(q[0][0], q[0][1]);
  for (let i = 0; i < m; i++) {
    const p0 = q[(i - 1 + m) % m], p1 = q[i], p2 = q[(i + 1) % m], p3 = q[(i + 2) % m];
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  ctx.closePath();
}

// A bird's leg: hidden knee (pivot) -> ankle -> foot, then toes. curl 0..1
// folds the toes while the foot is in the air.
export function birdLeg(ctx, leg, color, w = [4, 3], toeLen = 7, curl = 0) {
  const p = leg.paw;
  ctx.fillStyle = color;
  ctx.beginPath(); limbPath2(ctx, leg.pivot, leg.knee, w[0], w[1]); ctx.fill();
  ctx.beginPath(); limbPath2(ctx, leg.knee, p, w[1], w[1] * 0.85); ctx.fill();
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.lineWidth = w[1] * 0.62;
  const toes = [[-0.05, 1], [0.32, 0.8], [-0.4, 0.75]];
  for (const [a, l] of toes) {
    const ang = a + curl * 1.1;
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(ang) * toeLen * l, p.y + Math.sin(ang) * toeLen * l * 0.4 + curl * toeLen * 0.5 * l);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - toeLen * 0.45 * (1 - curl * 0.4), p.y + 0.3 + curl * 2); ctx.stroke();
}
function limbPath2(ctx, a, b, wa, wb) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  ctx.moveTo(a.x + nx * wa / 2, a.y + ny * wa / 2);
  ctx.lineTo(b.x + nx * wb / 2, b.y + ny * wb / 2);
  ctx.arc(b.x, b.y, wb / 2, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
  ctx.lineTo(a.x - nx * wa / 2, a.y - ny * wa / 2);
  ctx.arc(a.x, a.y, wa / 2, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true);
  ctx.closePath();
}
