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
