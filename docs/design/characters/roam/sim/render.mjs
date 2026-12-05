// Debug pictures of the simulation logs. Run after run.mjs: node sim/render.mjs
// Writes sim/out/state-zoom.png (zoom 7), state-zoom-7.5.png, park-zoom.png (zoom 9, Thattekad),
// park-zoom-periyar.png, park-zoom-10.png (four time slices each) and, with Pillow, two trail GIFs.
// Shows: the V1 base map (warped from the mockup projection to Web Mercator), pins and
// dots at final.py's positions, home rings, where a roamer may stand inside each ring
// (green tint), the UI rects (red) and roamers as labelled dots with heading arrows and trails.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { makeEnv, VIEWS } from './run.mjs';
import { mercator } from './mercator.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'out');
const W = 640, H = 668;
const base = fs.readFileSync(path.join(HERE, '..', '..', '..', 'branding', 'basemaps', 'kerala-relief-natural-640x668.webp')).toString('base64');
const JOBS = [['state-zoom', 'state', 'state-zoom'], ['state-zoom-7.5', 'state75', 'state-zoom-7.5'], ['park-zoom-thattekad', 'thattekad', 'park-zoom'], ['park-zoom-periyar', 'periyar', 'park-zoom-periyar'], ['park-zoom-10-thattekad', 'thattekad10', 'park-zoom-10']];

function pageFn({ log, walk, W, H, slices, trail, cols, title }) {
  const COLORS = { 'Asian elephant': '#5b5f66', 'Nilgiri tahr': '#7a4a22', 'Lion-tailed macaque': '#111111', 'Great hornbill': '#d99a00', 'Malabar giant squirrel': '#a03020', Gaur: '#3a2a20', 'Indian peafowl': '#1f5fa8', 'Purple frog': '#7a4fa0' };
  const g = log.geometry[0], img = document.getElementById('base');
  const world = 256 * 2 ** g.zoom, rad = Math.PI / 180;
  const X = (lon) => (lon + 180) / 360 * world, Y = (lat) => (1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2 * world;
  const cx = X(g.center[0]) - W / 2, cy = Y(g.center[1]) - H / 2;
  const lonAt = (x) => (x + cx) / world * 360 - 180, latAt = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + cy) / world))) / rad;
  // the base map picture is projector(640, 668, STATE, pad=14) from final.py
  const K = Math.cos(10.5 * rad), B = [74.80, 77.50, 8.10, 12.85], s = Math.min((640 - 28) / ((B[1] - B[0]) * K), (668 - 28) / (B[3] - B[2]));
  const ox = (640 - (B[1] - B[0]) * K * s) / 2, oy = (668 - (B[3] - B[2]) * s) / 2;
  const sx = (lon) => ox + (lon - B[0]) * K * s, sy = (lat) => oy + (B[3] - lat) * s;
  const map = document.createElement('canvas'); map.width = W; map.height = H;
  const m = map.getContext('2d');
  m.fillStyle = '#e9eef0'; m.fillRect(0, 0, W, H);
  const x0 = sx(lonAt(0)), x1 = sx(lonAt(W));
  for (let y = 0; y < H; y++) {
    const a = sy(latAt(y)), b = sy(latAt(y + 1));
    if (a < 0 || b > 668) continue;
    const l = Math.max(0, x0), r = Math.min(640, x1);
    m.drawImage(img, l, a, r - l, b - a, (l - x0) / (x1 - x0) * W, y, (r - l) / (x1 - x0) * W, 1);
  }
  // where a roamer may stand, inside the rings only
  const id = m.getImageData(0, 0, W, H), bin = atob(walk);
  for (const k in g.anchors) {
    const a = g.anchors[k];
    for (let y = Math.max(0, Math.floor(a.y - a.r)); y < Math.min(H, a.y + a.r); y++) for (let x = Math.max(0, Math.floor(a.x - a.r)); x < Math.min(W, a.x + a.r); x++) {
      if ((x + 0.5 - a.x) ** 2 + (y + 0.5 - a.y) ** 2 > a.r * a.r) continue;
      const i = (y * W + x) * 4, v = bin.charCodeAt(y * W + x);
      if (v === 5 || v === 7) { id.data[i] = id.data[i] * 0.55 + 40 * 0.45; id.data[i + 1] = id.data[i + 1] * 0.55 + 200 * 0.45; id.data[i + 2] = id.data[i + 2] * 0.55 + 90 * 0.45; }
      else { id.data[i] = id.data[i] * 0.8 + 255 * 0.2; id.data[i + 1] = id.data[i + 1] * 0.8 + 255 * 0.2; id.data[i + 2] = id.data[i + 2] * 0.8 + 255 * 0.2; }
    }
  }
  m.putImageData(id, 0, 0);
  const cv = document.getElementById('cv'); cv.width = W * cols; cv.height = H * Math.ceil(slices.length / cols);
  const c = cv.getContext('2d');
  c.font = '600 11px Arial'; c.textBaseline = 'middle';
  slices.forEach((T, n) => {
    c.save(); c.translate((n % cols) * W, Math.floor(n / cols) * H);
    c.beginPath(); c.rect(0, 0, W, H); c.clip();
    c.drawImage(map, 0, 0);
    // rings
    for (const k in g.anchors) {
      const a = g.anchors[k], pin = g.pins.find((p) => p.key === k);
      c.setLineDash([5, 4]); c.strokeStyle = '#0a7a3c'; c.lineWidth = 1.5; c.beginPath(); c.arc(a.x, a.y, a.r, 0, 7); c.stroke();
      c.setLineDash([2, 3]); c.strokeStyle = 'rgba(10,122,60,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(pin.x, pin.y); c.stroke();
      c.setLineDash([]);
    }
    // trails
    const fr = log.frames.filter((f) => f.t <= T + 1e-6 && f.t > T - trail);
    const now = fr[fr.length - 1];
    const byId = {};
    for (const f of fr) for (const r of f.roamers) (byId[r.id] = byId[r.id] || []).push(r);
    for (const k in byId) {
      const pts = byId[k]; c.strokeStyle = COLORS[pts[0].species]; c.globalAlpha = 0.55; c.lineWidth = 1.5; c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y - 20) : c.moveTo(p.x, p.y - 20))); c.stroke(); c.globalAlpha = 1;
    }
    // roamers (drawn under pins and labels, as on the site)
    for (const r of now.roamers) {
      const x = r.x, y = r.y - 20;
      c.globalAlpha = 0.25 + 0.75 * r.opacity;
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.strokeRect(r.x - 24, r.y - 40, 48, 40);
      c.fillStyle = COLORS[r.species]; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.stroke();
      c.strokeStyle = COLORS[r.species]; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(r.heading) * 17, y + Math.sin(r.heading) * 17); c.stroke();
      c.beginPath(); c.arc(x + Math.cos(r.heading) * 17, y + Math.sin(r.heading) * 17, 2.5, 0, 7); c.fillStyle = COLORS[r.species]; c.fill();
      const text = `${r.species.split(' ').pop()} · ${r.state}`;
      const tw = c.measureText(text).width + 8;
      c.fillStyle = 'rgba(255,255,255,.88)'; c.fillRect(x - tw / 2, r.y + 3, tw, 14); c.fillStyle = '#111'; c.textAlign = 'center'; c.fillText(text, x, r.y + 10.5);
      c.globalAlpha = 1;
    }
    // UI rects (red) and the pins themselves
    for (const p of g.pins) {
      if (p.ok) {
        c.fillStyle = '#111'; c.beginPath(); c.moveTo(p.x - 7, p.cy + p.r - 3); c.lineTo(p.x, p.y); c.lineTo(p.x + 7, p.cy + p.r - 3); c.fill();
        c.fillStyle = '#e4e4e4'; c.strokeStyle = '#111'; c.lineWidth = p.solid ? 4 : 2.5; c.beginPath(); c.arc(p.cx, p.cy, p.r, 0, 7); c.fill(); c.stroke();
        c.fillStyle = '#6b6b6b'; c.textAlign = 'center'; c.fillText(p.top, p.cx, p.cy + 1);
        if (p.badgeRect) { const [x, y, w, h] = p.badgeRect; c.fillStyle = p.solid ? '#111' : '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.stroke(); c.fillStyle = p.solid ? '#fff' : '#111'; c.fillText(p.badge, x + w / 2, y + 10.5); }
      } else { c.fillStyle = '#111'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); c.stroke(); }
      if (p.labelRect) { const [x, y, w, h] = p.labelRect; c.fillStyle = '#111'; c.beginPath(); c.roundRect(x, y, w, h, 12); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(p.name, x + w / 2, y + 12.5); }
      if (!p.labelRect) { c.fillStyle = 'rgba(0,0,0,.6)'; c.textAlign = 'left'; c.font = '10px Arial'; c.fillText(p.key, p.x + 9, p.y + 9); c.font = '600 11px Arial'; }
    }
    for (const r of g.rects) {
      if (r.kind === 'control' || r.kind === 'popover') { c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 10); c.fill(); c.stroke(); }
      c.strokeStyle = 'rgba(220,30,30,.9)'; c.lineWidth = 1; c.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      c.strokeStyle = 'rgba(220,30,30,.35)'; c.setLineDash([3, 3]); c.beginPath(); c.roundRect(r.x - 24, r.y - 24, r.w + 48, r.h + 48, 24); c.stroke(); c.setLineDash([]);
    }
    const head = `${title}   t = ${T.toFixed(0)} s   ${now.roamers.length} roamers`;
    c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(8, 8, c.measureText(head).width + 12, 20); c.fillStyle = '#111'; c.fillText(head, 14, 18.5);
    c.strokeStyle = '#111'; c.lineWidth = 1; c.strokeRect(0.5, 0.5, W - 1, H - 1);
    c.restore();
  });
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1336 }, deviceScaleFactor: 1 });
await page.setContent(`<body style="margin:0;background:#fff"><img id="base" src="data:image/webp;base64,${base}" style="display:none"><canvas id="cv" style="display:block"></canvas></body>`);
await page.waitForFunction(() => document.getElementById('base').complete);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roam-gif-'));
for (const [name, viewName, outName] of JOBS) {
  const log = JSON.parse(fs.readFileSync(path.join(OUT, name + '.json')));
  const env = makeEnv(viewName); env.world.step(1 / 30, env.context({}));
  const bytes = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) bytes[y * W + x] = env.world.walkable(x + 0.5, y + 0.5) ? (env.world.forestAt(x + 0.5, y + 0.5) ? 7 : 5) : 0;
  const walk = Buffer.from(bytes).toString('base64');
  const title = `${outName} · Web Mercator zoom ${VIEWS[viewName].zoom}`;
  await page.setViewportSize({ width: 1280, height: 1336 });
  await page.evaluate(pageFn, { log, walk, W, H, slices: [20, 50, 85, 119.8], trail: 20, cols: 2, title });
  await page.locator('#cv').screenshot({ path: path.join(OUT, outName + '.png') });
  if (outName === 'state-zoom-7.5' || outName === 'park-zoom') {
    const slices = []; for (let t = 4; t <= 120; t += 4) slices.push(Math.min(t, 119.8));
    await page.setViewportSize({ width: 640, height: 668 });
    for (let i = 0; i < slices.length; i++) {
      await page.evaluate(pageFn, { log, walk, W, H, slices: [slices[i]], trail: 15, cols: 1, title });
      await page.locator('#cv').screenshot({ path: path.join(tmp, `${outName}-${String(i).padStart(3, '0')}.png`) });
    }
    try {
      execFileSync('python3', ['-c', `
import glob, sys
from PIL import Image
fr = [Image.open(f).convert('RGB').quantize(colors=64, method=Image.MEDIANCUT, dither=Image.NONE) for f in sorted(glob.glob(sys.argv[1]))]
fr[0].save(sys.argv[2], save_all=True, append_images=fr[1:], duration=450, loop=0, optimize=True)
`, path.join(tmp, outName + '-*.png'), path.join(OUT, `trails-${outName}.gif`)]);
    } catch (e) { console.log('GIF skipped:', e.message.split('\n')[0]); }
  }
  console.log('wrote', outName + '.png');
}
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
