// Copies the character engine (v2) and the roam world into src/vendor/characters/ (plan 2.6, task T13).
//
//   node scripts/vendor-characters.mjs           write src/vendor/characters/
//   node scripts/vendor-characters.mjs --check   exit 1 if the copy is older than the source
//
// Nothing under docs/design/characters/ is changed. Nothing under src/vendor/characters/ is edited by
// hand: run this script again after the character work changes. What it writes:
//
//   engine/*.js        docs/design/characters/v2/engine, byte for byte under a header
//   roam/roam.js       docs/design/characters/roam/roam.js, byte for byte under a header
//   data/<id>.json     docs/design/characters/v2/data, without whitespace and "about" notes
//   roam/masks-<state>.json   for every state in states/registry.json (G7): the roam world's land and
//                      forest masks, cut to the state's outline (public/<outline>), so no roamer stands
//                      outside it, plus a territory mask (land with small waters closed) for the body box.
//                      Kerala's grid is the roam world's own; another state's is read from its map tiles
//   extents.json       how far each species is drawn from its feet point at map size, measured by
//                      running the engine here (walk, every idle, the special, the glide)
//   engine/index.d.ts, roam/roam.d.ts   types for the two interfaces the app uses
//   VENDOR.json        source commit and a hash of every source file
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SRC = join(ROOT, 'docs', 'design', 'characters');
const OUT = join(ROOT, 'src', 'vendor', 'characters');
const REGISTRY = JSON.parse(readFileSync(join(ROOT, 'states', 'registry.json'), 'utf8'));
/** Every state gets a mask set, whether its roam flag is on or not, so turning it on needs no rebuild. */
const STATES = REGISTRY.states;
const CHECK = process.argv.includes('--check');
/** Tile zoom read for a mask built from a state's tiles (Goa: tile zoom 8 to 13; 12 is about 37 m a pixel). */
const MASK_TILE_ZOOM = 12;

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const rel = (p) => relative(ROOT, p).split('\\').join('/');

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------- sources
const engineFiles = readdirSync(join(SRC, 'v2', 'engine')).filter((f) => f.endsWith('.js')).sort();
const dataFiles = readdirSync(join(SRC, 'v2', 'data')).filter((f) => f.endsWith('.json')).sort();
const sources = [
  ...engineFiles.map((f) => join(SRC, 'v2', 'engine', f)),
  ...dataFiles.map((f) => join(SRC, 'v2', 'data', f)),
  join(SRC, 'roam', 'roam.js'),
  join(SRC, 'roam', 'data', 'masks.json'),
  ...STATES.map((s) => join(ROOT, 'public', s.outline)),
];
const hashes = Object.fromEntries(sources.map((p) => [rel(p), sha(readFileSync(p))]));
// A state whose mask comes from its tiles: one hash over the tiles that are read.
for (const s of STATES) {
  if (s.slug === 'kerala') continue;
  const dir = join(ROOT, 'public', s.tiles, String(MASK_TILE_ZOOM));
  const h = createHash('sha256');
  for (const x of readdirSync(dir).sort()) for (const y of readdirSync(join(dir, x)).sort()) h.update(`${x}/${y}`).update(readFileSync(join(dir, x, y)));
  hashes[`public/${s.tiles}/${MASK_TILE_ZOOM}/*`] = h.digest('hex');
}
const scriptHash = sha(readFileSync(fileURLToPath(import.meta.url)));

if (CHECK) {
  const file = join(OUT, 'VENDOR.json');
  const have = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const stale = !have || have.script !== scriptHash || JSON.stringify(have.sources) !== JSON.stringify(hashes);
  if (stale) {
    console.error('src/vendor/characters/ is older than its source. Run: node scripts/vendor-characters.mjs');
    process.exit(1);
  }
  console.log('src/vendor/characters/ matches its source.');
  process.exit(0);
}

const commit = git(['log', '-1', '--format=%h', '--', 'docs/design/characters/v2', 'docs/design/characters/roam']) || 'unknown';
const dirty = git(['status', '--porcelain', '--', 'docs/design/characters/v2', 'docs/design/characters/roam']) !== '';
const stamp = `commit ${commit}${dirty ? ' plus uncommitted changes' : ''}`;
const header = (from) =>
  `// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs\n// from ${from} (${stamp}).\n`;

rmSync(OUT, { recursive: true, force: true });
const put = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

// ---------------------------------------------------------------- engine and roam world
for (const f of engineFiles) {
  const from = join(SRC, 'v2', 'engine', f);
  put(join(OUT, 'engine', f), header(rel(from)) + readFileSync(from, 'utf8'));
}
{
  const from = join(SRC, 'roam', 'roam.js');
  put(join(OUT, 'roam', 'roam.js'), header(rel(from)) + readFileSync(from, 'utf8'));
}

// ---------------------------------------------------------------- species files
/** Drops the "about" notes (documentation for people who edit the source file). */
function strip(v) {
  if (Array.isArray(v)) return v.map(strip);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'about').map(([k, x]) => [k, strip(x)]));
  return v;
}
const species = {};
for (const f of dataFiles) {
  const data = strip(JSON.parse(readFileSync(join(SRC, 'v2', 'data', f), 'utf8')));
  species[f.replace(/\.json$/, '')] = data;
  put(join(OUT, 'data', f), JSON.stringify(data));
}

// ---------------------------------------------------------------- masks, one set per state (G7)
// Each state in states/registry.json gets its own file, roam/masks-<state>.json, so a page downloads only
// the mask of the state it shows. The source grid differs:
//   kerala  docs/design/characters/roam/data/masks.json (WorldCover, 1/375 degree cells), as before G7
//   others  the state's own map tiles (public/<tiles>/, tile zoom MASK_TILE_ZOOM), read colour by colour:
//           the tiles were drawn from the same WorldCover land cover, and they are in the repo
// Both are then cut to the state's outline and given a territory mask, by the same code.
/** Cells per degree of the mask grid built from tiles. 1/750 degree (about 150 m) keeps a coast or an
 * estuary within 2 to 8 px at Goa's zooms; Kerala's 1/375 would be 4 to 16 px there. */
const TILE_MASK_CELLS = 750;
const unrleTo = (runs, n) => {
  const a = new Uint8Array(n);
  let i = 0;
  let v = 0;
  for (const k of runs) {
    if (v) a.fill(1, i, i + k);
    i += k;
    v ^= 1;
  }
  return a;
};
const rle = (a) => {
  const runs = [];
  let v = 0;
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === v) n++;
    else {
      runs.push(n);
      v ^= 1;
      n = 1;
    }
  }
  runs.push(n);
  return runs;
};
/** Square window of radius r: all cells set (erode) or any cell set (dilate), in two passes. Past the
 * mask's edge counts as not set. */
const boxFilter = (src, w, h, r, all) => {
  const pass = (a, horizontal) => {
    const o = new Uint8Array(a.length);
    const n = horizontal ? w : h;
    const lines = horizontal ? h : w;
    const P = new Int32Array(n + 1);
    for (let l = 0; l < lines; l++) {
      for (let i = 0; i < n; i++) P[i + 1] = P[i] + a[horizontal ? l * w + i : i * w + l];
      for (let i = 0; i < n; i++) {
        const lo = Math.max(0, i - r);
        const hi = Math.min(n, i + r + 1);
        const count = P[hi] - P[lo];
        const v = all ? (count === 2 * r + 1 ? 1 : 0) : count > 0 ? 1 : 0;
        o[horizontal ? l * w + i : i * w + l] = v;
      }
    }
    return o;
  };
  return pass(pass(src, true), false);
};
const outlinePolys = (file) => {
  const geo = JSON.parse(readFileSync(file, 'utf8'));
  const state = geo.features.find((f) => f.properties?.part === 'state');
  if (!state) throw new Error(`${rel(file)} has no feature with part "state"`);
  return state.geometry.type === 'MultiPolygon' ? state.geometry.coordinates : [state.geometry.coordinates];
};

/** Kerala's source grid: the roam world's own masks. */
function keralaSource() {
  const m = JSON.parse(readFileSync(join(SRC, 'roam', 'data', 'masks.json'), 'utf8'));
  return { note: m.note, west: m.west, north: m.north, res: m.res, w: m.w, h: m.h, land: unrleTo(m.land, m.w * m.h), forest: unrleTo(m.forest, m.w * m.h), close: 4 };
}

/**
 * Another state's source grid, from its map tiles. Each cell takes nine samples of the tile pixels under
 * it and a majority vote:
 *   wet     the sea, an estuary, a lake or a river: blue above red (sea E3ECEE, water AFCFDB, river 8CB6C8;
 *           every land colour has red at or above blue, and the hill shade scales all three alike)
 *   forest  a strong green (forest 5E9A57, mangrove 3E7A56); the light lowland greens are not forest
 * land is "not wide water": wet cells that are at least WIDE cells across in both directions are out, so
 * narrow rivers stay land, as in Kerala's source. The neighbouring states are cut by the outline below.
 */
async function tileSource(state) {
  const { default: sharp } = await import('sharp');
  const dir = join(ROOT, 'public', state.tiles);
  const polys = outlinePolys(join(ROOT, 'public', state.outline));
  let [W, S, E, N] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const poly of polys) for (const [x, y] of poly[0]) {
    W = Math.min(W, x); E = Math.max(E, x); S = Math.min(S, y); N = Math.max(N, y);
  }
  const res = 1 / TILE_MASK_CELLS;
  const west = Math.floor((W - 0.02) * TILE_MASK_CELLS) / TILE_MASK_CELLS;
  const north = Math.ceil((N + 0.02) * TILE_MASK_CELLS) / TILE_MASK_CELLS;
  const w = Math.ceil((E + 0.02 - west) / res);
  const h = Math.ceil((north - (S - 0.02)) / res);
  const z = MASK_TILE_ZOOM;
  const world = 256 * 2 ** z;
  const px = (lon) => ((lon + 180) / 360) * world;
  const py = (lat) => {
    const r = (lat * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * world;
  };
  const tiles = new Map();
  const tile = async (tx, ty) => {
    const k = `${tx}/${ty}`;
    if (!tiles.has(k)) {
      const f = join(dir, String(z), String(tx), `${ty}.webp`);
      tiles.set(k, existsSync(f) ? (await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data : null);
    }
    return tiles.get(k);
  };
  const wet = new Uint8Array(w * h);
  const forest = new Uint8Array(w * h);
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      let nWet = 0;
      let nForest = 0;
      let n = 0;
      for (const fy of [0.2, 0.5, 0.8]) {
        for (const fx of [0.2, 0.5, 0.8]) {
          const x = Math.floor(px(west + (col + fx) * res));
          const y = Math.floor(py(north - (row + fy) * res));
          const data = await tile(x >> 8, y >> 8);
          if (!data) continue;
          const o = ((y & 255) * 256 + (x & 255)) * 3;
          const [r, g, b] = [data[o], data[o + 1], data[o + 2]];
          n++;
          if (b >= r + 5) nWet++;
          else if (g >= r + 30 && g >= b + 15) nForest++;
        }
      }
      // no tile here: off the map, so not land
      wet[row * w + col] = n === 0 || nWet * 2 > n ? 1 : 0;
      forest[row * w + col] = n > 0 && nForest * 2 > n ? 1 : 0;
    }
  }
  const WIDE = 3; // cells: water about 450 m across or more is not land
  const wide = boxFilter(boxFilter(wet, w, h, (WIDE - 1) / 2, true), w, h, (WIDE - 1) / 2, false);
  const land = new Uint8Array(w * h);
  let wetCount = 0;
  for (let i = 0; i < land.length; i++) {
    land[i] = wide[i] & wet[i] ? 0 : 1;
    forest[i] &= land[i];
    wetCount += wet[i];
  }
  const note = `Built by scripts/vendor-characters.mjs from the map tiles public/${state.tiles}/ at tile zoom ${z} (drawn from ESA WorldCover 2021, CC BY 4.0): nine samples a cell, a majority vote; wet = blue above red (${wetCount} cells), land = not water ${WIDE} cells across or more, forest = strong green. Cell (col, row) covers lon west + col*res .. +res, lat north - row*res .. -res.`;
  return { note, west, north, res, w, h, land, forest, close: 4 };
}

/** Cuts a source grid to the state's outline and adds the territory mask. */
function cutMasks(state, m) {
  const outline = join(ROOT, 'public', state.outline);
  const polys = outlinePolys(outline);
  // Even-odd scanline fill of the outline at each row's middle latitude; a cell is inside when its
  // centre is inside.
  const inside = new Uint8Array(m.w * m.h);
  for (let row = 0; row < m.h; row++) {
    const lat = m.north - (row + 0.5) * m.res;
    const xs = [];
    for (const poly of polys) {
      for (const ring of poly) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [x1, y1] = ring[i];
          const [x2, y2] = ring[j];
          if (y1 > lat !== y2 > lat) xs.push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil((xs[k] - m.west) / m.res - 0.5));
      const c1 = Math.min(m.w - 1, Math.floor((xs[k + 1] - m.west) / m.res - 0.5));
      if (c1 >= c0) inside.fill(1, row * m.w + c0, row * m.w + c1 + 1);
    }
  }
  const { land, forest } = m;
  let before = 0;
  let after = 0;
  for (let i = 0; i < land.length; i++) {
    before += land[i];
    land[i] &= inside[i];
    forest[i] &= inside[i];
    after += land[i];
  }
  // Territory: the ground an animal's whole body may be drawn over. It is the land with its rivers,
  // reservoirs and other small gaps closed (up to 2 * close cells wide: about 2.4 km in Kerala's grid,
  // 1.2 km in a grid built from tiles), still inside the outline. The sea, the wide backwaters and
  // estuaries and the neighbouring states stay out. The app wears this mask down by the body box at
  // each zoom, so no animal hangs over the coast or the border.
  const CLOSE = m.close;
  const territory = boxFilter(boxFilter(land, m.w, m.h, CLOSE, false), m.w, m.h, CLOSE, true);
  let filled = 0;
  for (let i = 0; i < territory.length; i++) {
    territory[i] = (territory[i] | land[i]) & inside[i];
    filled += territory[i] - land[i];
  }
  const out = {
    note: `${m.note} Cut to public/${state.outline} by scripts/vendor-characters.mjs: ${before - after} of ${before} land cells fell outside it. territory: land with gaps up to ${2 * CLOSE} cells wide closed (${filled} cells), same encoding.`,
    west: m.west,
    north: m.north,
    res: m.res,
    w: m.w,
    h: m.h,
    land: rle(land),
    forest: rle(forest),
    territory: rle(territory),
  };
  put(join(OUT, 'roam', `masks-${state.slug}.json`), JSON.stringify(out));
  console.log(`masks ${state.slug}: ${m.w} x ${m.h} cells; ${before - after} of ${before} land cells were outside the app's outline and are now off.`);
}

for (const state of STATES) cutMasks(state, state.slug === 'kerala' ? keralaSource() : await tileSource(state));

// ---------------------------------------------------------------- drawn extents at map size
// How far the drawing reaches from the feet point: forward, back, up and down, in screen pixels at the
// species' map size. The app keeps this whole box clear of pins, labels and controls (BUD-7, NEV-4).
{
  const { createCharacter } = await import(pathToFileURL(join(OUT, 'engine', 'index.js')).href);
  const DT = 1 / 30;
  const extents = {};
  for (const [id, data] of Object.entries(species)) {
    const size = data.sizes.map;
    const scale = size / data.height;
    const box = () => ({ fwd: 0, back: 0, up: 0, down: 0 });
    const grow = (c, b) => {
      for (const pts of c.pts) {
        for (let i = 0; i < pts.length; i += 2) {
          const x = pts[i] * scale;
          const y = pts[i + 1] * scale;
          if (x > b.fwd) b.fwd = x;
          if (-x > b.back) b.back = -x;
          if (-y > b.up) b.up = -y;
          if (y > b.down) b.down = y;
        }
      }
      // the contact shadow lies on the ground under the body
      const sh = data.shadow;
      if (sh) {
        const bx = (sh.x + (c.bodyX || 0)) * scale;
        b.fwd = Math.max(b.fwd, bx + sh.rx * scale);
        b.back = Math.max(b.back, -(bx - sh.rx * scale));
        b.down = Math.max(b.down, sh.ry * scale);
      }
    };
    const make = (seed) => createCharacter(data, { size, seed, bake: false });
    const round = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.ceil(v)]));
    const walkSpeed = Math.min(10, data.gait.speed * scale);

    const base = box();
    for (const seed of [1, 2, 3]) {
      const c = make(seed);
      for (let i = 0; i < 60; i++) { c.update(DT, { speed: 0, heading: 0, state: 'pause' }); grow(c, base); }
      for (let i = 0; i < 600; i++) { c.update(DT, { speed: walkSpeed, heading: 0 }); grow(c, base); }
      // braking, then every idle clip in turn
      for (let i = 0; i < 90; i++) { c.update(DT, { speed: 0, heading: 0, state: 'pause' }); grow(c, base); }
      for (const [name, clip] of Object.entries(data.clips)) {
        if (clip.kind !== 'idle') continue;
        c.play(name);
        const frames = Math.ceil((clip.keys[clip.keys.length - 1].t + 2) / DT);
        for (let i = 0; i < frames; i++) { c.update(DT, { speed: 0, heading: 0, state: 'pause' }); grow(c, base); }
      }
      // walking off in the middle of an idle
      c.play(Object.keys(data.clips)[0]);
      for (let i = 0; i < 20; i++) { c.update(DT, { speed: 0, heading: 0, state: 'pause' }); grow(c, base); }
      for (let i = 0; i < 120; i++) { c.update(DT, { speed: walkSpeed, heading: 0 }); grow(c, base); }
    }

    // The body alone, without tail, trunk or train: standing and walking.
    const loose = new Set((data.chains || []).map((c) => c.id));
    const isBody = data.parts.map((p) => {
      const bone = typeof p.bind === 'string' ? p.bind.split('.')[0] : p.bind && p.bind.chain;
      return !(loose.has(bone) || bone === 'tail');
    });
    const body = box();
    {
      const c = make(6);
      const growBody = () => {
        c.pts.forEach((pts, pi) => {
          if (!isBody[pi]) return;
          for (let i = 0; i < pts.length; i += 2) {
            const x = pts[i] * scale;
            const y = pts[i + 1] * scale;
            if (x > body.fwd) body.fwd = x;
            if (-x > body.back) body.back = -x;
            if (-y > body.up) body.up = -y;
          }
        });
      };
      for (let i = 0; i < 60; i++) { c.update(DT, { speed: 0, heading: 0, state: 'pause' }); growBody(); }
      for (let i = 0; i < 600; i++) { c.update(DT, { speed: walkSpeed, heading: 0 }); growBody(); }
    }

    const special = box();
    {
      const c = make(4);
      const clip = data.clips[data.special];
      const frames = Math.ceil((clip.keys[clip.keys.length - 1].t + 3) / DT);
      for (let i = 0; i < frames; i++) { c.update(DT, { speed: 0, heading: 0, state: i < frames - 60 ? 'special' : 'pause' }); grow(c, special); }
    }

    let glide = null;
    if (data.glide) {
      glide = box();
      const c = make(5);
      const N = 240;
      for (let i = 0; i <= N; i++) { c.update(DT, { speed: 6, heading: 0, state: 'glide', glide: i / N }); grow(c, glide); }
      for (let i = 0; i < 60; i++) { c.update(DT, { speed: 0, heading: 0, state: 'pause' }); grow(c, glide); }
    }
    const clipSeconds = Object.fromEntries(Object.entries(data.clips).map(([name, clip]) => [name, clip.keys[clip.keys.length - 1].t]));
    extents[id] = { size, special: data.special, specialSeconds: clipSeconds[data.special], base: round(base), body: round(body), specialBox: round(special), ...(glide ? { glideBox: round(glide) } : {}) };
  }
  put(join(OUT, 'extents.json'), JSON.stringify(extents, null, 1) + '\n');
  for (const [id, e] of Object.entries(extents)) console.log(`extents ${id.padEnd(11)} body ${JSON.stringify(e.body)} base ${JSON.stringify(e.base)} special ${JSON.stringify(e.specialBox)}${e.glideBox ? ` glide ${JSON.stringify(e.glideBox)}` : ''}`);
}

// ---------------------------------------------------------------- types for the two interfaces
put(
  join(OUT, 'engine', 'index.d.ts'),
  `${header('docs/design/characters/v2/README.md, "Use it (the pose interface)"')}
export type CharacterState = 'walk' | 'pause' | 'idle' | 'special' | 'leave' | 'glide';
export interface CharacterInput {
  /** ground speed in screen px per second */
  speed?: number;
  /** px moved this frame, instead of speed * dt */
  moved?: number;
  /** radians on screen, 0 = right */
  heading?: number;
  state?: CharacterState;
  /** share of a flight done, 0 to 1 (state 'glide') */
  glide?: number;
  special?: string;
  scale?: number;
}
export interface Character {
  update(dt: number, input?: CharacterInput): void;
  draw(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, x: number, y: number, scale?: number, light?: 'day' | 'dusk'): void;
  scaleFor(heightPx: number): number;
  play(name: string): boolean;
  /** the special clip has finished */
  done: boolean;
  /** a clip is playing or waiting to play */
  clip: unknown;
  pending: unknown;
  /** 0 standing, 1 walking */
  walk: number;
  walkT: number;
  /** 1 faces right, -1 faces left */
  face: number;
  faceT: number;
  faceWant: number;
  /** height above the ground while flying, local units */
  alt: number;
  air: number;
  hop: { t: number } | null;
  scale: number;
  state: CharacterState;
}
export interface CharacterOptions {
  size?: number;
  scale?: number;
  seed?: number;
  phase?: number;
  blink?: boolean;
  pixelRatio?: number;
  bake?: boolean;
}
export function createCharacter(data: unknown, opts?: CharacterOptions): Character;
export function easeSpeed(speed: number, desired: number, dt: number): number;
`,
);
put(
  join(OUT, 'roam', 'roam.d.ts'),
  `${header('docs/design/characters/roam/README.md, "API"')}
export interface RoamSpecies {
  id: string;
  group: string;
  /** walk speed, px per second at map size */
  speed: number;
  stride: number;
  pause: [number, number];
  idle: [number, number];
  idles: string[];
  forest?: boolean;
  months?: number[];
}
export interface RoamMasks {
  w: number;
  h: number;
  west: number;
  north: number;
  res: number;
  land: Uint8Array;
  forest: Uint8Array;
}
export interface RoamRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: string;
  park?: string;
}
export interface RoamPark {
  park: string;
  name: string;
  lon: number;
  lat: number;
  /** what the park may show, most iconic first */
  species: string[];
  faded?: boolean;
}
export interface RoamContext {
  zoom: number;
  bounds: [number, number, number, number];
  project(lon: number, lat: number): { x: number; y: number };
  unproject(x: number, y: number): { lon: number; lat: number };
  parksInView: RoamPark[];
  openAnimal: string | null;
  focusedTile: string | null;
  uiRects: RoamRect[];
  paused: boolean;
  reducedMotion: boolean;
  moving?: boolean;
  hidden?: boolean;
  month?: number;
  focusId?: string | null;
}
export type RoamState = 'enter' | 'wander' | 'pause' | 'idle' | 'leave';
/** One roamer. The world reuses these objects: read, do not write. */
export interface Roamer {
  id: string;
  species: string;
  speciesId: string;
  park: string;
  parkName: string;
  lon: number;
  lat: number;
  x: number;
  y: number;
  heading: number;
  speed: number;
  phase: number;
  distance: number;
  state: RoamState;
  stateTime: number;
  idleKind: string | null;
  opacity: number;
  facing: 1 | -1;
  tabOrder: number;
  focused: boolean;
  displaced: boolean;
  /** not part of the documented interface; read with care (see src/components/roam/README.md) */
  _tx?: number;
  _ty?: number;
  _hasT?: boolean;
  _timer?: number;
}
export interface RoamConfig {
  boxW: number;
  boxH: number;
  ringState: number;
  ringPark: number;
  zoomState: number;
  zoomPark: number;
  anchorMax: number;
  minWalkable: number;
  capState: number;
  capPark: number;
  perParkState: number;
  perParkPark: number;
  spacing: number;
  uiGap: number;
  clearance: 'centre' | 'box';
  ownRing: boolean;
  turnRate: number;
  cone: number;
  accel: number;
  brake: number;
  fade: number;
  resume: number;
  rotate: [number, number];
  budgetEvery: number;
  maxDt: number;
  dim: number;
}
export interface RoamWorld {
  roamers: Roamer[];
  config: RoamConfig;
  time: number;
  frozen: boolean;
  band: 'state' | 'park';
  ring: number;
  anchors: Map<string, { x: number; y: number; r: number }>;
  order: string[];
  view: { zoom: number; W: number; H: number };
  stats: { rotations: unknown[]; hardStops: number; spawnFails: number };
  step(dt: number, context: RoamContext): Roamer[];
  walkable(x: number, y: number): boolean;
}
export const DEFAULTS: RoamConfig;
export const SPECIES: Record<string, RoamSpecies>;
export function decodeMasks(json: unknown): RoamMasks;
export function maskAt(masks: RoamMasks, lon: number, lat: number): number;
export function createRoamWorld(opts: { masks: RoamMasks; seed?: number; rng?: () => number; species?: Record<string, RoamSpecies>; config?: Partial<RoamConfig> }): RoamWorld;
`,
);

put(
  join(OUT, 'VENDOR.json'),
  JSON.stringify({ note: 'Written by scripts/vendor-characters.mjs. Do not edit by hand.', source: stamp, script: scriptHash, sources: hashes }, null, 1) + '\n',
);
console.log(`Vendored ${engineFiles.length} engine files, the roam world, ${dataFiles.length} species and the masks from ${stamp}.`);
