// Check: load the tiles and the outline in MapLibre, as the app will, and save screenshots.
// Serves public/ and MapLibre from node_modules on a local port; nothing is fetched from another host.
// Run: node scripts/tiles/maplibre-shot.mjs [outdir]   (default: $TILES_CHECK or ~/.cache/closetonature-tiles/check)
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { chromium } from '@playwright/test';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OUT = process.argv[2] ?? process.env.TILES_CHECK ?? join(homedir(), '.cache', 'closetonature-tiles', 'check');
mkdirSync(OUT, { recursive: true });
const meta = JSON.parse(readFileSync(join(ROOT, 'public', 'tiles', 'kerala', 'meta.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/json', '.webp': 'image/webp' };

const page = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/maplibre/maplibre-gl.css">
<style>html,body{margin:0}#map{width:640px;height:668px}</style></head><body><div id="map"></div>
<script type="module">
import * as m from '/maplibre/maplibre-gl.mjs';
const maplibregl = m.default ?? m;
const b = ${JSON.stringify(meta.bounds)};
const map = new maplibregl.Map({
  container: 'map', attributionControl: false, minZoom: 5, maxZoom: 11, maxBounds: [[b[0], b[1]], [b[2], b[3]]],
  bounds: [[74.86, 8.29], [77.42, 12.8]], fitBoundsOptions: { padding: 14 },
  style: { version: 8, sources: {
      base: { type: 'raster', tiles: [location.origin + '/closetonature/tiles/kerala/{z}/{x}/{y}.webp'], tileSize: 256, minzoom: 6, maxzoom: 11, bounds: b },
      outline: { type: 'geojson', data: '/closetonature/geo/kerala-outline.geojson' } },
    layers: [ { id: 'base', type: 'raster', source: 'base' },
      { id: 'border', type: 'line', source: 'outline', filter: ['==', ['get', 'part'], 'land-border'], paint: { 'line-color': '#1E2B2F', 'line-width': 1.1 } } ] },
});
window.map = map;
window.ready = new Promise((r) => map.once('idle', r));
</script></body></html>`;

const server = createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = null;
  if (u === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page); }
  if (u.startsWith('/maplibre/')) f = join(ROOT, 'node_modules', 'maplibre-gl', 'dist', u.slice(10));
  if (u.startsWith('/closetonature/')) f = join(ROOT, 'public', u.slice(15));
  if (!f || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await browser.newPage({ viewport: { width: 640, height: 668 }, deviceScaleFactor: 1 });
const failed = [];
p.on('requestfailed', (r) => failed.push(r.url()));
p.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
p.on('pageerror', (e) => failed.push(`pageerror ${e.message}`));
await p.goto(origin + '/');
await p.evaluate(() => window.ready);
// MapLibre zoom = tile zoom - 1 for 256 px raster tiles (MapLibre's zoom counts 512 px tiles).
const views = [
  ['maplibre-first-view', null],
  ['maplibre-tz9-periyar', { center: [77.1, 9.55], zoom: 8 }],
  ['maplibre-tz11-kumarakom', { center: [76.40, 9.62], zoom: 10 }],
  ['maplibre-tz11-north-edge', { center: [74.9, 12.7], zoom: 10 }],
  ['maplibre-overzoom-munnar', { center: [77.06, 10.09], zoom: 11 }],
];
for (const [name, v] of views) {
  if (v) {
    await p.evaluate((v) => { window.map.jumpTo(v); return new Promise((r) => window.map.once('idle', r)); }, v);
  }
  const z = await p.evaluate(() => window.map.getZoom());
  await p.screenshot({ path: join(OUT, `${name}.png`) });
  console.log(name, 'zoom', z.toFixed(2));
}
console.log(failed.length ? `failed requests: ${failed.join(', ')}` : 'no failed requests');
await browser.close();
server.close();
process.exit(failed.length ? 1 : 0);
