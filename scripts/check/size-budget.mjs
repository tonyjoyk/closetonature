// Performance budget on the built site (plan section 5). `npm run check:size`.
// Gzip sizes: first-view script, map library, roam chunk, home HTML and CSS, index JSON, first-view tiles.
// The first-view script line counts all the script a desktop first view loads: what the page loads by static
// import, plus the map library (MapLibre and its worker), which comes by a dynamic import after the list but
// on every desktop first view. Its budget is the plan's 500 KB gzip with the map library counted (owner,
// 6 Dec 2026; was 330 KB without it). The two parts are printed under the table so growth in either is seen.
// --skip-if-unbuilt: exit 0 with a note when dist/ does not exist (used by `npm run check` before a build).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const BASE = process.env.SITE_BASE ?? '/closetonature/';
const KB = 1024;

export const BUDGETS = {
  /** All first-view script, the map library counted (owner, 6 Dec 2026). */
  firstViewScript: 500 * KB,
  roamChunk: 40 * KB,
  /** One state's land mask for the roaming animals (G7), fetched by the roam chunk on that state's pages only. */
  roamMask: 40 * KB,
  htmlAndCss: 60 * KB,
  indexJson: 60 * KB,
  firstViewTiles: 400 * KB,
};
// The tile zoom of the first Kerala view. T08 sets the map's start zoom; keep the two in step. A state with
// deeper tiles (Goa: tile zoom 8 to 13) starts deeper by the same difference (zoomShift in src/lib/region.ts).
export const FIRST_VIEW_TILE_ZOOM = 7;
const firstViewZoom = (state) => FIRST_VIEW_TILE_ZOOM + (state.minzoom - 6);

/** The states in data/published/states.json, in registry order (G6b: every state is checked against the same budgets). */
export function publishedStates(root = ROOT) {
  const f = join(root, 'data', 'published', 'states.json');
  if (!existsSync(f)) return [{ slug: 'kerala', minzoom: 6 }];
  return JSON.parse(readFileSync(f, 'utf8')).states;
}

const gz = (buf) => gzipSync(buf, { level: 9 }).length;

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

/** Maps a URL path in the built HTML to a file in dist/. */
function distFile(dist, from, ref) {
  if (/^(https?:)?\/\//.test(ref) || ref.startsWith('data:')) return null;
  const clean = ref.split(/[?#]/)[0];
  if (clean.startsWith('/')) {
    if (!clean.startsWith(BASE)) return null;
    return join(dist, clean.slice(BASE.length));
  }
  return join(dirname(from), clean);
}

/** Static imports of a built ES module (not dynamic import()). */
const STATIC_IMPORT = /(?:^|[;\s}])(?:import|export)\s*(?:[\w$*{}\s,]+?\s*from\s*)?["']([^"']+\.m?js)["']/g;

export function firstViewScripts(dist, htmlFile) {
  const html = readFileSync(htmlFile, 'utf8');
  const entries = new Set();
  const refs = [
    ...[...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]),
    ...[...html.matchAll(/<link\b[^>]*\brel\s*=\s*["']modulepreload["'][^>]*\bhref\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]),
    ...[...html.matchAll(/\b(?:component-url|renderer-url|before-hydration-url)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]),
  ];
  for (const r of refs) {
    const f = distFile(dist, htmlFile, r);
    if (f && existsSync(f)) entries.add(f);
  }
  const seen = new Set();
  const queue = [...entries];
  while (queue.length) {
    const f = queue.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const code = readFileSync(f, 'utf8');
    for (const m of code.matchAll(STATIC_IMPORT)) {
      const ref = m[1];
      const next = ref.startsWith('/') ? distFile(dist, f, ref) : join(dirname(f), ref);
      if (next && existsSync(next) && !seen.has(next)) queue.push(next);
    }
  }
  const inline = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const files = [...seen].sort();
  const fileBytes = files.reduce((n, f) => n + gz(readFileSync(f)), 0);
  return { files, inlineBytes: inline ? gz(Buffer.from(inline)) : 0, bytes: fileBytes + (inline ? gz(Buffer.from(inline)) : 0) };
}

export function measure(root = ROOT, state = publishedStates(root)[0]) {
  const dist = join(root, 'dist');
  const home = join(dist, 'in', state.slug, 'index.html');
  const rows = [];

  const fv = firstViewScripts(dist, home);
  // MapLibre: the engine chunk (dynamic import in MapPane) and its worker. Loaded on every desktop first view.
  const map = walk(join(dist, '_astro')).filter((f) => /^(engine\.|maplibre-gl-worker\.)/.test(f.split(/[\\/]/).pop()) && /\.m?js$/.test(f));
  const mapBytes = map.reduce((n, f) => n + gz(readFileSync(f)), 0);
  rows.push({
    name: 'First-view script',
    bytes: fv.bytes + mapBytes,
    budget: BUDGETS.firstViewScript,
    note: 'map library counted',
    missing: map.length === 0,
    parts: [
      { name: 'page script', bytes: fv.bytes, note: `${fv.files.length} files plus inline scripts, by static import` },
      { name: 'map library', bytes: mapBytes, note: map.length ? `${map.map((f) => relative(dist, f)).join(', ')}; loaded after the list` : 'not built yet' },
    ],
  });

  // The roam chunk is the same file for every state; a state without roaming animals never loads it.
  const roam = walk(join(dist, '_astro')).filter((f) => /roam/i.test(f) && f.endsWith('.js'));
  rows.push({
    name: 'Roam chunk',
    bytes: roam.reduce((n, f) => n + gz(readFileSync(f)), 0),
    budget: BUDGETS.roamChunk,
    note: roam.length ? roam.map((f) => relative(dist, f)).join(', ') : 'not built yet',
  });

  // G7: each state has its own land mask; the roam chunk fetches only the one for the state shown.
  const masks = walk(join(dist, '_astro')).filter((f) => new RegExp(`^masks-${state.slug}\\.[\\w-]+\\.json$`).test(f.split(/[\\/]/).pop()));
  rows.push({
    name: 'Roam land mask',
    bytes: masks.reduce((n, f) => n + gz(readFileSync(f)), 0),
    budget: BUDGETS.roamMask,
    note: masks.length ? `${masks.map((f) => relative(dist, f)).join(', ')}; after the map's first view, this state only` : 'not built yet',
  });

  const html = readFileSync(home);
  const css = [...html.toString().matchAll(/<link\b[^>]*\brel\s*=\s*["']stylesheet["'][^>]*\bhref\s*=\s*["']([^"']+)["']/gi)]
    .map((m) => distFile(dist, home, m[1]))
    .filter((f) => f && existsSync(f));
  rows.push({
    name: 'Home HTML and CSS',
    bytes: gz(html) + css.reduce((n, f) => n + gz(readFileSync(f)), 0),
    budget: BUDGETS.htmlAndCss,
    note: `in/${state.slug}/index.html plus ${css.length} stylesheet(s)`,
  });

  const indexJson = join(dist, 'data', `${state.slug}.index.json`);
  rows.push({
    name: 'Index JSON',
    bytes: existsSync(indexJson) ? gz(readFileSync(indexJson)) : 0,
    budget: BUDGETS.indexJson,
    note: existsSync(indexJson) ? `data/${state.slug}.index.json` : 'missing',
    missing: !existsSync(indexJson),
  });

  const z = firstViewZoom(state);
  const tiles = walk(join(dist, 'tiles', state.slug, String(z))).filter((f) => f.endsWith('.webp'));
  rows.push({
    name: 'First-view tiles',
    bytes: tiles.reduce((n, f) => n + gz(readFileSync(f)), 0),
    budget: BUDGETS.firstViewTiles,
    note: tiles.length ? `${tiles.length} tiles at zoom ${z}` : 'not built yet',
  });
  return rows;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dist = join(ROOT, 'dist');
  if (!existsSync(join(dist, 'in', 'kerala', 'index.html'))) {
    if (process.argv.includes('--skip-if-unbuilt')) {
      console.log('Size budget skipped: dist/ is not built. Run npm run build, then npm run check:size.');
      process.exit(0);
    }
    console.error('dist/in/kerala/index.html not found. Run npm run build first.');
    process.exit(1);
  }
  let failed = 0;
  for (const state of publishedStates()) {
    if (!existsSync(join(dist, 'in', state.slug, 'index.html'))) {
      console.log(`FAIL  ${state.slug}: dist/in/${state.slug}/index.html not built`);
      failed++;
      continue;
    }
    console.log(`${state.slug}:`);
    const rows = measure(ROOT, state);
    for (const r of rows) {
      const over = r.bytes > r.budget || r.missing;
      if (over) failed++;
      console.log(`${over ? 'FAIL' : 'ok  '}  ${r.name.padEnd(20)} ${(r.bytes / KB).toFixed(1).padStart(7)} KB gzip  (budget ${(r.budget / KB).toFixed(0)} KB)  ${r.note}`);
    }
    // The two parts of the first-view script, so growth in either is seen (final review F14).
    for (const part of rows.find((r) => r.name === 'First-view script').parts) {
      console.log(`        ${('of which ' + part.name).padEnd(20)} ${(part.bytes / KB).toFixed(1).padStart(7)} KB gzip  ${part.note}`);
    }
  }
  if (failed) {
    console.error(`\nSize budget failed on ${failed} line(s).`);
    process.exit(1);
  }
  console.log('Size budget ok.');
}
