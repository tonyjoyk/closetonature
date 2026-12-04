// Step 4b: hand-drawn (roughMaps-like) base map with rough.js.
// Reads WORK/rough-640x668.json, writes ../kerala-hand-drawn-640x668.svg and
// ../kerala-hand-drawn-420x668.svg (same drawing, cropped with the viewBox),
// then renders both to PNG in WORK with Playwright (NODE_PATH=$(npm root -g)).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

// require() (not import) so NODE_PATH works for both rough.js and the global Playwright
const require = createRequire(import.meta.url);
const rough = require('roughjs');

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.resolve(HERE, '..');
const WORK = process.env.BASEMAP_WORK || path.join(HERE, 'work');
const RELIEF = process.env.RELIEF || 'hachure';            // 'hachure' or 'contour'
const G = JSON.parse(fs.readFileSync(path.join(WORK, 'rough-640x668.json'), 'utf8'));
const [W, H] = G.size;

const C = {
  paper: '#F6F4EE', land: '#EFEBDF', ink: '#2E2C28', coast: '#A29E92',
  forestLine: '#2F6B33', forestHatch: '#54A04E', canopy: '#A9CF8F', trunk: '#5B4A36',
  relief: '#5E4A36', river: '#4B8DB6', lakeFill: '#9DC4DB', wave: '#A9BEC8',
};
// a seeded random so every build draws the same wobbles
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gen = rough.generator();
const r1 = (d) => d.replace(/-?\d+\.\d+/g, (m) => (+m).toFixed(1)).replace(/\.0(?=[^\d])/g, '');

function paths(drawable, extra = '') {
  return gen.toPaths(drawable).map((p) => {
    const fill = p.fill && p.fill !== 'none' ? p.fill : 'none';
    return `<path d="${r1(p.d)}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}" fill="${fill}"${extra}/>`;
  }).join('');
}
const ringD = (pts) => 'M' + pts.map(([x, y]) => `${x},${y}`).join('L') + 'Z';
const lineD = (pts) => 'M' + pts.map(([x, y]) => `${x},${y}`).join('L');

const svg = [];
// sea and land wash
svg.push(`<rect width="${W}" height="${H}" fill="${C.paper}"/>`);
const keralaD = G.kerala.map((r) => ringD(r.pts)).join('');
svg.push(`<path d="${keralaD}" fill="${C.land}" fill-rule="evenodd"/>`);

// neighbouring coastline: thin, faint
svg.push('<g opacity="0.8">');
for (const l of G.coast) svg.push(paths(gen.linearPath(l, { stroke: C.coast, strokeWidth: 0.8, roughness: 0.8, bowing: 0.6, seed: 1 + Math.floor(rnd() * 1e6) })));
svg.push('</g>');

// waves in the open sea
svg.push(`<g fill="none" stroke="${C.wave}" stroke-width="0.9" stroke-linecap="round">`);
for (const [x, y, s] of G.waves) {
  const w = 7 * s;
  svg.push(`<path d="M${(x - w).toFixed(1)},${y} q${(w / 2).toFixed(1)},-3 ${w.toFixed(1)},0 t${w.toFixed(1)},0"/>`);
}
svg.push('</g>');

// forest: green hachure fill with a wobbly edge (holes kept with even-odd)
for (const r of G.forest.filter((r) => r.area > 0)) {
  const holes = G.forest.filter((h) => h.area < 0 && inside(h.pts[0], r.pts));
  const d = ringD(r.pts) + holes.map((h) => ringD(h.pts)).join('');
  svg.push(paths(gen.path(d, {
    stroke: C.forestLine, strokeWidth: 1.1, roughness: 1.1, bowing: 0.8,
    fill: C.forestHatch, fillStyle: 'hachure', hachureAngle: -41, hachureGap: 3.5, fillWeight: 0.8,
    seed: 1 + Math.floor(rnd() * 1e6),
  })));
}
function inside([x, y], pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// relief: hachures (short downhill strokes) or a few contour lines
if (RELIEF === 'hachure') {
  svg.push(`<g stroke="${C.relief}" stroke-linecap="round" fill="none">`);
  for (const [x, y, dx, dy, dark] of G.hachures) {
    const bend = (rnd() - 0.5) * 0.8;
    const mx = x + dx / 2 - dy * bend * 0.2, my = y + dy / 2 + dx * bend * 0.2;
    svg.push(`<path d="M${x},${y}Q${mx.toFixed(1)},${my.toFixed(1)} ${(x + dx).toFixed(1)},${(y + dy).toFixed(1)}" stroke-width="${(0.6 + 0.7 * dark).toFixed(2)}" opacity="${(0.3 + 0.65 * dark).toFixed(2)}"/>`);
  }
  svg.push('</g>');
} else {
  svg.push('<g opacity="0.9">');
  for (const [lv, ls] of Object.entries(G.contours).filter(([lv]) => lv !== '300')) {
    for (const l of ls) svg.push(paths(gen.curve(l, { stroke: C.relief, strokeWidth: 0.9, roughness: 0.7, bowing: 0.4, disableMultiStroke: true, seed: 1 + Math.floor(rnd() * 1e6) })));
  }
  svg.push('</g>');
}


// little trees scattered in the woods
for (const [x, y, s] of G.trees) {
  const d = 6.2 * s;
  svg.push(`<path d="M${x},${(y + 1).toFixed(1)}l0,${(3.6 * s).toFixed(1)}" stroke="${C.trunk}" stroke-width="1" stroke-linecap="round"/>`);
  svg.push(paths(gen.ellipse(x, y - 1.2 * s, d, d * 1.1, {
    stroke: C.forestLine, strokeWidth: 0.9, roughness: 0.9, fill: C.canopy, fillStyle: 'solid',
    seed: 1 + Math.floor(rnd() * 1e6), curveStepCount: 7,
  })));
}

// lakes and backwaters
for (const r of G.lakes.filter((r) => r.area > 0)) {
  svg.push(paths(gen.polygon(r.pts, {
    stroke: C.river, strokeWidth: 0.8, roughness: 0.7, fill: C.lakeFill, fillStyle: 'hachure', hachureGap: 2.4,
    hachureAngle: 20, fillWeight: 0.7, seed: 1 + Math.floor(rnd() * 1e6), disableMultiStroke: true,
  })));
}

// rivers: wobbly blue lines, thicker downstream
for (const r of G.rivers.filter((r) => r.area >= 1000)) {
  const w = Math.min(1.5, 0.5 + Math.sqrt(r.area / 5000));
  svg.push(paths(gen.curve(r.pts, {
    stroke: C.river, strokeWidth: +w.toFixed(2), roughness: 0.7, bowing: 0.5, preserveVertices: true,
    disableMultiStroke: r.area < 2500, seed: 1 + Math.floor(rnd() * 1e6),
  }), ' stroke-linecap="round" stroke-linejoin="round"'));
}

// Kerala outline: a pen line, drawn twice as rough.js does
svg.push(paths(gen.path(keralaD, { stroke: C.ink, strokeWidth: 1.5, roughness: 1.0, bowing: 0.6, seed: 42 }), ' stroke-linejoin="round"'));

const body = svg.join('\n');
const head = (vb, w) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="${vb}">\n`;
const files = [];
for (const [w, x0] of [[640, 0], [420, 110]]) {
  // 420 px: same scale as 640 px, frame shifted by (640-420)/2 = 110 px (see common.py)
  const f = path.join(OUT, `kerala-hand-drawn-${w}x${H}.svg`);
  const clip = x0 ? `<defs><clipPath id="c"><rect x="${x0}" width="${w}" height="${H}"/></clipPath></defs><g clip-path="url(#c)">` : '<g>';
  fs.writeFileSync(f, head(`${x0} 0 ${w} ${H}`, w) + clip + body + '\n</g></svg>\n');
  files.push([f, w]);
  console.log(f, Math.round(fs.statSync(f).size / 1024), 'KB');
}

// render to PNG
const { chromium } = require('playwright');
const browser = await chromium.launch();
for (const [f, w] of files) {
  const page = await browser.newPage({ viewport: { width: w, height: H }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0">${fs.readFileSync(f, 'utf8')}</body></html>`);
  const png = path.join(WORK, path.basename(f).replace('.svg', '.png'));
  await page.screenshot({ path: png, clip: { x: 0, y: 0, width: w, height: H } });
  console.log(png);
}
await browser.close();
