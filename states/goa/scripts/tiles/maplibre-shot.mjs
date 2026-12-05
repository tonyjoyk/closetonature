// Check: load the tiles and the outline in MapLibre, as the app will, and save screenshots.
// Serves the state's tiles and outline (config out_tiles, out_geo) and MapLibre from node_modules on a
// local port; nothing is fetched from another host. The state comes from TILES_STATE (default goa) or TILES_CONFIG.
// Run: node states/goa/scripts/tiles/maplibre-shot.mjs [outdir]   (default: $TILES_CHECK or <config cache>/check)
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { chromium } from '@playwright/test';

const HERE = dirname(fileURLToPath(import.meta.url));
let ROOT = process.env.TILES_REPO ? resolve(process.env.TILES_REPO) : HERE;
while (!process.env.TILES_REPO && !(existsSync(join(ROOT, 'package.json')) && existsSync(join(ROOT, 'CLAUDE.md')))) {
  if (dirname(ROOT) === ROOT) throw new Error('repo root not found; set TILES_REPO');
  ROOT = dirname(ROOT);
}
const CFG = JSON.parse(readFileSync(process.env.TILES_CONFIG ?? join(HERE, 'config', `${process.env.TILES_STATE ?? 'goa'}.json`), 'utf8'));
const TILES_DIR = process.env.TILES_OUT ?? join(ROOT, CFG.out_tiles);
const GEO_DIR = process.env.TILES_GEO_OUT ?? join(ROOT, CFG.out_geo);
const CACHE = process.env.TILES_CACHE ?? CFG.cache.replace(/^~/, homedir());
const OUT = process.argv[2] ?? process.env.TILES_CHECK ?? join(CACHE, 'check');
mkdirSync(OUT, { recursive: true });
const meta = JSON.parse(readFileSync(join(TILES_DIR, 'meta.json'), 'utf8'));
const ML = CFG.maplibre;
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/json', '.webp': 'image/webp' };

const page = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/maplibre/maplibre-gl.css">
<style>html,body{margin:0}#map{width:${ML.pane[0]}px;height:${ML.pane[1]}px}</style></head><body><div id="map"></div>
<script type="module">
import * as m from '/maplibre/maplibre-gl.mjs';
const maplibregl = m.default ?? m;
const b = ${JSON.stringify(meta.bounds)};
const map = new maplibregl.Map({
  container: 'map', attributionControl: false, minZoom: ${ML.minZoom}, maxZoom: ${ML.maxZoom}, maxBounds: [[b[0], b[1]], [b[2], b[3]]],
  bounds: ${JSON.stringify(ML.fit)}, fitBoundsOptions: { padding: 14 },
  style: { version: 8, sources: {
      base: { type: 'raster', tiles: [location.origin + '/closetonature/tiles/{z}/{x}/{y}.webp'], tileSize: 256, minzoom: ${meta.minzoom}, maxzoom: ${meta.maxzoom}, bounds: b },
      outline: { type: 'geojson', data: '/closetonature/geo/${CFG.outline_file}' } },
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
  if (u.startsWith('/closetonature/tiles/')) f = join(TILES_DIR, u.slice(21));
  if (u.startsWith('/closetonature/geo/')) f = join(GEO_DIR, u.slice(19));
  if (!f || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await browser.newPage({ viewport: { width: ML.pane[0], height: ML.pane[1] }, deviceScaleFactor: 1 });
const failed = [];
p.on('requestfailed', (r) => failed.push(r.url()));
p.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
p.on('pageerror', (e) => failed.push(`pageerror ${e.message}`));
await p.goto(origin + '/');
await p.evaluate(() => window.ready);
// MapLibre zoom = tile zoom - 1 for 256 px raster tiles (MapLibre's zoom counts 512 px tiles).
const views = ML.views;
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
