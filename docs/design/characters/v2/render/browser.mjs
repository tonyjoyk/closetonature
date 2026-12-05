// A tiny static server rooted at docs/design and a Chromium page with the
// engine loaded (window.V2). Used by the render and test scripts.
// (Pattern from the v1 renderer, docs/design/characters/render/browser.mjs.)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
export const DESIGN = path.resolve(here, '../../..'); // docs/design
export const V2 = path.resolve(here, '..');           // docs/design/characters/v2

const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };

export async function open({ width = 1400, height = 900, page: pagePath = '/characters/v2/render/page.html', ready = 'V2_READY' } = {}) {
  const server = http.createServer((req, res) => {
    const p = path.join(DESIGN, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(DESIGN) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(base + pagePath);
  await page.waitForFunction((k) => window[k] === true, ready, { timeout: 30000 });
  return { page, browser, base, close: async () => { await browser.close(); server.close(); } };
}

export function writeDataURL(file, dataURL) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(dataURL.split(',')[1], 'base64'));
}
