// Drawing and shading helpers. limbPath, taperedPath and rimLight are adapted
// from Walking for Nothing, src/scene/character.js:317-360 and :410-431; the
// contact shadow from src/scene/Scene.js:403-412; the light tint from
// characterColors (character.js:184-200); grain from life.js createGrain.
// New here: scene lights for the map, palette tinting with automatic shade
// tones, Catmull-Rom blobs for organic silhouettes, clipped gradient shading,
// and a cute-but-natural eye with a catch-light.
import { hexToRgb, css, tint, shade, mix, clamp, rng } from './util.js';

// ---- light ----------------------------------------------------------------
// Each light tints every character colour (WfN charTint / charBrightness),
// sets the rim light and the colour of the shading and the contact shadow.
// Day matches the V1 map: neutral, slightly warm, a soft sun from above-front.
export const LIGHTS = {
  day: {
    name: 'day', tint: '#ffffff', k: 1,
    rim: { color: '#fff3dc', alpha: 0.42, dx: -0.55, dy: 0.95 },
    ambient: '#1d2a33', ambientAlpha: 0.38, // shading colour, multiplied in
    shadow: '#24331f', shadowAlpha: 0.34,
    grain: 0.045,
  },
  dusk: {
    name: 'dusk', tint: '#efc0ae', k: 0.9,
    rim: { color: '#ffb877', alpha: 0.7, dx: -1, dy: 0.3 },
    ambient: '#3a2347', ambientAlpha: 0.46,
    shadow: '#2e1d33', shadowAlpha: 0.36,
    grain: 0.055,
  },
};
export function getLight(l) { return typeof l === 'string' ? LIGHTS[l] : (l || LIGHTS.day); }

// Tint a palette of hex colours by the light. Each key also gets a far-side
// tone `${key}Sh` at base x 0.75 (WfN's far-limb rule) and the raw rgb in pal.rgb.
const palCache = new Map();
export function tintPalette(id, hex, light) {
  const L = getLight(light);
  const key = id + '|' + L.name;
  if (palCache.has(key)) return palCache.get(key);
  const t = hexToRgb(L.tint);
  const out = { rgb: {} };
  for (const [k, v] of Object.entries(hex)) {
    const c = tint(hexToRgb(v), t, L.k);
    out.rgb[k] = c;
    out[k] = css(c);
    out[k + 'Sh'] = css(shade(c, 0.75));
  }
  out.ambient = css(hexToRgb(L.ambient));
  out.light = L;
  palCache.set(key, out);
  return out;
}
// A colour between two palette entries, or one darkened / lightened.
export const pmix = (pal, a, b, t) => css(mix(pal.rgb[a], pal.rgb[b], t));
export const pshade = (pal, a, k) => css(shade(pal.rgb[a], k));
export const pcss = (pal, a, alpha) => css(pal.rgb[a], alpha);

// ---- paths ----------------------------------------------------------------
const P = (p) => (Array.isArray(p) ? { x: p[0], y: p[1] } : p);

// Closed smooth shape through points (Catmull-Rom as cubic Beziers).
export function blob(ctx, pts, tension = 1) {
  const q = pts.map(P);
  const n = q.length;
  ctx.moveTo(q[0].x, q[0].y);
  for (let i = 0; i < n; i++) {
    const p0 = q[(i - 1 + n) % n], p1 = q[i], p2 = q[(i + 1) % n], p3 = q[(i + 2) % n];
    ctx.bezierCurveTo(
      p1.x + ((p2.x - p0.x) / 6) * tension, p1.y + ((p2.y - p0.y) / 6) * tension,
      p2.x - ((p3.x - p1.x) / 6) * tension, p2.y - ((p3.y - p1.y) / 6) * tension,
      p2.x, p2.y,
    );
  }
  ctx.closePath();
}
// Open smooth curve through points (continues the current path).
export function curve(ctx, pts, move = true, tension = 1) {
  const q = pts.map(P);
  const n = q.length;
  if (move) ctx.moveTo(q[0].x, q[0].y); else ctx.lineTo(q[0].x, q[0].y);
  for (let i = 0; i < n - 1; i++) {
    const p0 = q[Math.max(0, i - 1)], p1 = q[i], p2 = q[i + 1], p3 = q[Math.min(n - 1, i + 2)];
    ctx.bezierCurveTo(
      p1.x + ((p2.x - p0.x) / 6) * tension, p1.y + ((p2.y - p0.y) / 6) * tension,
      p2.x - ((p3.x - p1.x) / 6) * tension, p2.y - ((p3.y - p1.y) / 6) * tension,
      p2.x, p2.y,
    );
  }
}
export function poly(ctx, pts) {
  const q = pts.map(P);
  ctx.moveTo(q[0].x, q[0].y);
  for (let i = 1; i < q.length; i++) ctx.lineTo(q[i].x, q[i].y);
  ctx.closePath();
}

export function fillPath(ctx, color, build) {
  ctx.fillStyle = color;
  ctx.beginPath();
  build();
  ctx.fill();
}

// A limb segment that tapers from width wa at a to wb at b, with an optional
// bulge (calf, forearm) on the side given by bulgeSide (+1 / -1).
// From WfN character.js:317-333.
export function limbPath(ctx, a, b, wa, wb, bulge = 0, bulgeSide = 1) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const ang = Math.atan2(ny, nx);
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const ra = wa / 2, rb = wb / 2;
  const mw = (ra + rb) / 2;
  ctx.moveTo(a.x + nx * ra, a.y + ny * ra);
  const s1 = bulgeSide > 0 ? bulge : 0;
  ctx.quadraticCurveTo(m.x + nx * (mw + s1 * 2), m.y + ny * (mw + s1 * 2), b.x + nx * rb, b.y + ny * rb);
  ctx.arc(b.x, b.y, rb, ang, ang + Math.PI, true);
  const s2 = bulgeSide < 0 ? bulge : 0;
  ctx.quadraticCurveTo(m.x - nx * (mw + s2 * 2), m.y - ny * (mw + s2 * 2), a.x - nx * ra, a.y - ny * ra);
  ctx.arc(a.x, a.y, ra, ang + Math.PI, ang, true);
  ctx.closePath();
}

// A tapered band along a polyline with a width per point. Normals are
// averaged at inner points, so a bend is a smooth change of direction.
// From WfN character.js:410-431; capEnd (new) rounds the far end too.
export function taperedPath(ctx, pts, widths, capStart = true, capEnd = false) {
  pts = pts.map(P);
  const n = pts.length;
  const normals = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    return { x: -dy / len, y: dx / len };
  });
  const side = (s) => pts.map((p, i) => ({ x: p.x + normals[i].x * widths[i] * 0.5 * s, y: p.y + normals[i].y * widths[i] * 0.5 * s }));
  const L = side(1), R = side(-1);
  ctx.moveTo(L[0].x, L[0].y);
  for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(L[i].x, L[i].y, (L[i].x + L[i + 1].x) / 2, (L[i].y + L[i + 1].y) / 2);
  ctx.lineTo(L[n - 1].x, L[n - 1].y);
  if (capEnd) {
    const ang = Math.atan2(normals[n - 1].y, normals[n - 1].x);
    ctx.arc(pts[n - 1].x, pts[n - 1].y, widths[n - 1] / 2, ang, ang + Math.PI, true);
  } else ctx.lineTo(R[n - 1].x, R[n - 1].y);
  for (let i = n - 2; i > 0; i--) ctx.quadraticCurveTo(R[i].x, R[i].y, (R[i].x + R[i - 1].x) / 2, (R[i].y + R[i - 1].y) / 2);
  ctx.lineTo(R[0].x, R[0].y);
  if (capStart) {
    const ang = Math.atan2(normals[0].y, normals[0].x);
    ctx.arc(pts[0].x, pts[0].y, widths[0] / 2, ang + Math.PI, ang, true);
  }
  ctx.closePath();
}

// ---- light on shapes --------------------------------------------------------
// Rim light: a thin band along the edges of a shape that face the light.
// Fills shape minus (shape shifted away from the light), clipped to the shape.
// From WfN character.js:345-360, with the offset direction taken from the light.
// Rim widths are authored in local units; characters are ~100 units tall
// (WfN's man is ~260), so they are thinned to keep the rim a hairline.
const RIM_SCALE = 0.62;
export function rimLight(ctx, light, build, w = 3, k = 1) {
  const L = getLight(light);
  const rim = L.rim;
  if (!rim || rim.alpha * k < 0.02) return;
  if (Array.isArray(build)) { for (const b of build) rimLight(ctx, L, b, w, k); return; }
  w *= RIM_SCALE;
  ctx.save();
  ctx.beginPath();
  build();
  ctx.clip();
  ctx.beginPath();
  ctx.rect(-4000, -4000, 8000, 8000);
  ctx.translate(rim.dx * w, rim.dy * w);
  build();
  ctx.globalAlpha = clamp(rim.alpha * k, 0, 1);
  ctx.fillStyle = rim.color;
  ctx.fill('evenodd');
  ctx.restore();
}

// Shading clipped to a shape: a linear gradient of the light's ambient colour
// from (ax, ay) at full alpha to (bx, by) at none. WfN shades the back half of
// shapes at 0.35-0.5 alpha (character.js, the mundu at :530-539).
export function shadeGrad(ctx, light, build, ax, ay, bx, by, alpha = 0.42, color) {
  const L = getLight(light);
  ctx.save();
  ctx.beginPath();
  build();
  ctx.clip();
  const g = ctx.createLinearGradient(ax, ay, bx, by);
  const c = color || L.ambient;
  g.addColorStop(0, c);
  g.addColorStop(1, c + '00');
  ctx.globalAlpha = alpha * (L.ambientAlpha / 0.38);
  ctx.fillStyle = g;
  ctx.fillRect(Math.min(ax, bx) - 400, Math.min(ay, by) - 400, Math.abs(bx - ax) + 800, Math.abs(by - ay) + 800);
  ctx.restore();
}
// A soft round patch of shade or light inside a clip (cheek, haunch, belly).
export function softSpot(ctx, build, x, y, r, color, alpha) {
  ctx.save();
  ctx.beginPath();
  build();
  ctx.clip();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const rgb = Array.isArray(color) ? color : hexToRgb(color);
  g.addColorStop(0, css(rgb, 1));
  g.addColorStop(1, css(rgb, 0));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
// Fill a second colour inside a shape's clip (markings: saddles, bibs, stockings).
export function clipFill(ctx, build, color, inner, alpha = 1) {
  ctx.save();
  ctx.beginPath();
  build();
  ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  inner();
  ctx.fill();
  ctx.restore();
}

// Soft radial contact shadow on the ground. From WfN Scene.js:403-412.
export function contactShadow(ctx, light, x, y, rx, ry, k = 1) {
  const L = getLight(light);
  const col = hexToRgb(L.shadow);
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, css(col, L.shadowAlpha * k));
  g.addColorStop(0.55, css(col, L.shadowAlpha * k * 0.55));
  g.addColorStop(1, css(col, 0));
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
  ctx.fillStyle = g;
  ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
  ctx.restore();
}

// ---- eyes -----------------------------------------------------------------
// A dark eye, a little larger than nature (the cuter WfN), with a catch-light
// towards the light. blink: 0 open .. 1 closed. iris: optional coloured ring.
// A closed eye is a short soft crescent, never a hard line.
export function eye(ctx, x, y, r, o = {}) {
  const blink = clamp(o.blink || 0, 0, 1);
  const dark = o.dark || '#17120f';
  ctx.save();
  if (o.lid) { // a lid / socket tone just around the eye, gives it a soft setting
    ctx.fillStyle = o.lid;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.38, r * 1.3, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (blink > 0.82) {
    ctx.strokeStyle = dark;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(0.6, r * 0.42);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.95, y - r * 0.05);
    ctx.quadraticCurveTo(x, y + r * 0.6, x + r * 0.95, y - r * 0.05);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const ry = r * (1 - blink);
  ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  if (o.iris) {
    ctx.fillStyle = o.iris; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.ellipse(x + (o.look || 0) * r * 0.15, y, r * (o.pupil || 0.55), r * (o.pupilY || o.pupil || 0.55), 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else { ctx.fillStyle = dark; ctx.fill(); }
  if (blink < 0.5) {
    ctx.fillStyle = o.catchColor || 'rgba(255,255,255,0.92)';
    const cr = r * (o.catch || 0.34);
    ctx.beginPath(); ctx.arc(x + r * 0.32, y - ry * 0.36, cr, 0, Math.PI * 2); ctx.fill();
    if (r > 3 && !o.noSecond) {
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(x - r * 0.3, y + ry * 0.38, cr * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---- grain ----------------------------------------------------------------
// A fine noise over the character only (source-atop), like WfN's film grain.
let grainCanvas = null;
function makeGrain(size = 192) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const r = rng(77);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.round(r() * 255);
  }
  g.putImageData(img, 0, 0);
  return c;
}
export function applyGrain(ctx, w, h, amount = 0.07) {
  if (amount <= 0) return;
  if (!grainCanvas) grainCanvas = makeGrain();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = amount;
  ctx.fillStyle = ctx.createPattern(grainCanvas, 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// Run fn with a local transform (translate, rotate, scale) and restore.
export function within(ctx, x, y, a, sx, sy, fn) {
  ctx.save();
  ctx.translate(x, y);
  if (a) ctx.rotate(a);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy ?? sx);
  fn();
  ctx.restore();
}
