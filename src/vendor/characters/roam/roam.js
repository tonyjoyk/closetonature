// VENDORED. Do not edit by hand. Copied by scripts/vendor-characters.mjs
// from docs/design/characters/roam/roam.js (commit 6408bfe).
// Close to Nature: roaming and crowding rules for the map animals.
// Plain ES module, no dependencies, deterministic for a given seed.
//
// Spec: docs/research/2026-12-05-character-study/plan.md section 4, with the
// numbered rules (ROAM-, BUD-, CTX-, INT-, ACC-) from the README beside it.
//
// Adapted from Walking for Nothing (the owner's project), with thanks:
//   rng, wobble          <- walking-for-nothing/src/scene/util.js
//   speed easing         <- walking-for-nothing/src/scene/dog.js:74
//                           (exponential; brakes faster than it speeds up)
//   phase from distance  <- walking-for-nothing/src/scene/Scene.js:249 and dog.js:83
//
// This module only decides where each roamer is and what it is doing. Drawing
// belongs to the character engine (docs/design/characters/v2). See README.md
// for the pose interface.
//
// Coordinates: a roamer's place is longitude and latitude. The masks are a
// lon/lat raster. Every pixel rule (ring, spacing, UI clearance, speed) is in
// screen pixels at the current zoom, through the project() and unproject()
// the caller passes in each step. The map is assumed north-up and not pitched.

// ---------------------------------------------------------------- helpers
// Deterministic PRNG (WfN util.js).
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (n) => Math.floor(next() * n);
  return next;
}
// Smooth 1D noise from incommensurate sines (WfN util.js), about -1..1.
function wobble(t, seed) {
  return Math.sin(t * 0.71 + seed * 1.3) * 0.5 + Math.sin(t * 1.37 + seed * 2.1) * 0.3 + Math.sin(t * 2.93 + seed * 0.7) * 0.2;
}
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a <= -Math.PI) a += TAU; return a; };

// ---------------------------------------------------------------- data
// Walk speed and stride are in screen pixels at map size (48 x 40 px box).
// months: when the species shows at all (1 = January). forest: prefers forest pixels.
export const SPECIES = {
  'Asian elephant':         { id: 'elephant', group: 'Mammals',    speed: 6,  stride: 26, pause: [3, 7],   idle: [5, 9],  idles: ['dust-flick', 'ear-fan'] },
  'Nilgiri tahr':           { id: 'tahr',     group: 'Mammals',    speed: 9,  stride: 16, pause: [2.5, 6], idle: [4, 8],  idles: ['look-up'] },
  'Lion-tailed macaque':    { id: 'macaque',  group: 'Mammals',    speed: 8,  stride: 13, pause: [2.5, 6], idle: [5, 10], idles: ['sit-groom'], forest: true },
  'Great hornbill':         { id: 'hornbill', group: 'Birds',      speed: 7,  stride: 9,  pause: [2.5, 6], idle: [4, 8],  idles: ['casque-turn'] },
  'Malabar giant squirrel': { id: 'squirrel', group: 'Mammals',    speed: 10, stride: 9,  pause: [2, 5],   idle: [3, 6],  idles: ['tail-flick'] },
  'Gaur':                   { id: 'gaur',     group: 'Mammals',    speed: 5,  stride: 24, pause: [3, 7],   idle: [5, 9],  idles: ['head-toss'] },
  'Indian peafowl':         { id: 'peafowl',  group: 'Birds',      speed: 7,  stride: 12, pause: [2.5, 6], idle: [5, 10], idles: ['look', 'look', 'look', 'tail-fan'] },
  'Purple frog':            { id: 'frog',     group: 'Amphibians', speed: 4,  stride: 10, pause: [3, 7],   idle: [5, 10], idles: ['sit'], forest: true, months: [6, 7, 8, 9] },
};
// Each park's roamer species, most iconic first (a proposal: README OQ-5 is open).
// Every pair here is in the species' park list in final.py's example data.
export const PARK_SPECIES = {
  Periyar: ['Asian elephant', 'Gaur', 'Purple frog', 'Great hornbill', 'Lion-tailed macaque', 'Malabar giant squirrel'],
  Parambikulam: ['Gaur', 'Asian elephant', 'Great hornbill', 'Lion-tailed macaque'],
  Thattekad: ['Great hornbill', 'Malabar giant squirrel'],
  'Silent Valley': ['Lion-tailed macaque', 'Malabar giant squirrel'],
  Wayanad: ['Asian elephant', 'Gaur', 'Malabar giant squirrel'],
  Athirappilly: ['Great hornbill'],
  Chinnar: ['Asian elephant', 'Indian peafowl'],
  Aralam: ['Asian elephant'],
  Eravikulam: ['Nilgiri tahr', 'Gaur'],
  Shendurney: ['Lion-tailed macaque'],
  Peechi: ['Indian peafowl'],
  Chulannur: ['Indian peafowl'],
};
export const DEFAULTS = {
  boxW: 48, boxH: 40,            // roamer box at map size; feet at the bottom centre
  ringState: 28, ringPark: 70,   // home ring radius, px (ROAM-2)
  zoomState: 7, zoomPark: 9,     // 256 px tile zooms (world = 256 * 2^zoom px); the ring grows linearly between them.
                                 // Measured from project(), so MapLibre's own zoom number (512 px world, one lower) does not matter.
  anchorMax: 80,                 // px at state zoom; grows with the ring (ROAM-3, see README)
  minWalkable: 0.15,             // share of the ring a roamer must be able to stand on
  capState: 6, capPark: 10,      // BUD-1
  perParkState: 1, perParkPark: 3, // BUD-2
  spacing: 64,                   // BUD-6, centre to centre
  uiGap: 24,                     // BUD-7
  clearance: 'centre',           // 'centre': body centre to rect (plan.md); 'box': whole box to rect (README BUD-7)
  ownRing: false,                // README ROAM-3: also keep the whole ring uiGap clear of the park's own pin
  turnRate: 90 * DEG,            // ROAM-8, per second
  cone: 35 * DEG,                // ROAM-9
  accel: 1.6, brake: 3.1,        // exponential rates per second (dog.js:74 uses 1.6 and 4)
  fade: 0.8,                     // seconds
  resume: 0.5,                   // CTX-2
  rotate: [25, 40],              // BUD-9
  budgetEvery: 1,
  maxDt: 0.1,                    // CTX-3
  dim: 0.4,                      // CTX-5
};

// Masks: decode data/masks.json (run-length encoded lon/lat raster) into byte arrays.
export function decodeMasks(json) {
  const unrle = (runs) => {
    const a = new Uint8Array(json.w * json.h); let i = 0, v = 0;
    for (const n of runs) { if (v) a.fill(1, i, i + n); i += n; v ^= 1; }
    return a;
  };
  return { w: json.w, h: json.h, west: json.west, north: json.north, res: json.res, land: unrle(json.land), forest: unrle(json.forest) };
}
// 1 = land, 2 = forest (bit flags) at a lon/lat.
export function maskAt(m, lon, lat) {
  const x = Math.floor((lon - m.west) / m.res), y = Math.floor((m.north - lat) / m.res);
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return 0;
  const i = y * m.w + x;
  return m.land[i] | (m.forest[i] << 1);
}
// The species a park may show: its iconic order, cut down to one group ('All' keeps every group).
// The app does this from published data; the simulation uses it with PARK_SPECIES.
export function speciesFor(names, group = 'All', species = SPECIES) {
  return names.filter((n) => species[n] && (group === 'All' || species[n].group === group));
}
// Gap between a roamer's box (feet at x, y) and a rect; 0 when they touch or overlap.
export function boxGap(x, y, r, boxW = DEFAULTS.boxW, boxH = DEFAULTS.boxH) {
  const dx = Math.max(r.x - (x + boxW / 2), (x - boxW / 2) - (r.x + r.w), 0);
  const dy = Math.max(r.y - y, (y - boxH) - (r.y + r.h), 0);
  return Math.hypot(dx, dy);
}
export function pointGap(x, y, r) {
  return Math.hypot(Math.max(r.x - x, x - (r.x + r.w), 0), Math.max(r.y - y, y - (r.y + r.h), 0));
}

// ---------------------------------------------------------------- world
// masks: decodeMasks(...)       rng: a function returning 0..1 (or pass seed)
// Everything about the map arrives in step(dt, context); see step() below.
export function createRoamWorld({ masks, rng, seed = 1, species = SPECIES, config = {} }) {
  const C = { ...DEFAULTS, ...config };
  const rand = rng || makeRng(seed);
  let parks = [], parkByKey = new Map();
  const roamers = [];
  const stats = { targets: 0, forestTargets: 0, forestWanted: 0, hardStops: 0, spawnFails: 0, rotations: [], events: [] };
  const world = { roamers, stats, config: C, time: 0, frozen: false, band: 'state', ring: C.ringState, anchors: new Map(), order: [] };

  let grid = null;            // per screen pixel: 1 land, 2 forest, 4 clear of UI
  let rects = [], rectsRef = null, rectsSum = NaN, parksRef = null, parksSum = '';
  const view = { W: 0, H: 0, x0: 0, y0: 0, west: NaN, south: NaN, east: NaN, north: NaN, scale: 0, zoom: 0 };
  let dirty = true;
  let settle = 0;
  let budgetTimer = C.budgetEvery, budgetDue = true;
  let rotateTimer = rand() * (C.rotate[1] - C.rotate[0]) + C.rotate[0];
  let nextId = 1, rotateTried = false;
  const queue = new Map();    // park -> species to bring in after a rotation
  const prev = { panel: undefined, month: null, still: null, band: null };
  let ctx = null, month = 1;

  // ---- geometry for the current view
  function rebuild() {
    const W = view.W, H = view.H, m = masks;
    const t = clamp((view.zoom - C.zoomState) / (C.zoomPark - C.zoomState), 0, 1);
    world.band = t >= 0.5 ? 'park' : 'state';
    world.ring = C.ringState + (C.ringPark - C.ringState) * t;
    grid = new Uint8Array(W * H);
    // mask cell at each pixel edge (north-up map: longitude depends on x only, latitude on y only)
    const col = new Int32Array(W + 1), row = new Int32Array(H + 1);
    for (let i = 0; i <= W; i++) col[i] = Math.floor((ctx.unproject(view.x0 + i, view.y0 + H / 2).lon - m.west) / m.res);
    for (let j = 0; j <= H; j++) row[j] = Math.floor((m.north - ctx.unproject(view.x0 + W / 2, view.y0 + j).lat) / m.res);
    const edge = 2, land = m.land, forest = m.forest, mw = m.w;
    for (let y = C.boxH + edge; y < H - edge; y++) {
      const r0 = row[y], r1 = row[y + 1];
      if (r0 < 0 || r1 >= m.h) continue;
      for (let x = C.boxW / 2 + edge; x < W - C.boxW / 2 - edge; x++) {
        const c0 = col[x], c1 = col[x + 1];
        if (c0 < 0 || c1 >= mw) continue;
        // land only if every mask cell the screen pixel touches is land
        let ok = 1;
        for (let rr = r0; rr <= r1 && ok; rr++) for (let cc = c0; cc <= c1; cc++) if (!land[rr * mw + cc]) { ok = 0; break; }
        if (ok) grid[y * W + x] = 1 | (forest[((r0 + r1) >> 1) * mw + ((c0 + c1) >> 1)] << 1) | 4;
      }
    }
    // clear the pixels whose box would come within uiGap of a rect (1 px spare for rounding)
    const gap = C.uiGap + 1;
    for (const r of rects) {
      const rx = r.x - view.x0, ry = r.y - view.y0;
      const x0 = Math.max(0, Math.floor(rx - C.boxW / 2 - gap) - 1), x1 = Math.min(W - 1, Math.ceil(rx + r.w + C.boxW / 2 + gap) + 1);
      const y0 = Math.max(0, Math.floor(ry - gap) - 1), y1 = Math.min(H - 1, Math.ceil(ry + r.h + C.boxH + gap) + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + view.x0, Y = y + view.y0;
        if ((grid[y * W + x] & 4) && Math.min(gapTo(X, Y, r), gapTo(X + 1, Y + 1, r), gapTo(X + 1, Y, r), gapTo(X, Y + 1, r)) < gap) grid[y * W + x] &= ~4;
      }
    }
    world.anchors = new Map();
    // parks choose in pin rank order; ring centres keep `spacing` apart, so neighbours never share one patch
    for (const p of parks) { if (!p.all.length) continue; const a = findAnchor(p); if (a) world.anchors.set(p.key, a); }
    dirty = false;
  }
  const gapTo = C.clearance === 'box' ? (x, y, r) => boxGap(x, y, r, C.boxW, C.boxH) : (x, y, r) => pointGap(x, y - C.boxH / 2, r);
  const cell = (x, y) => { const xi = Math.floor(x - view.x0), yi = Math.floor(y - view.y0); return xi >= 0 && yi >= 0 && xi < view.W && yi < view.H ? grid[yi * view.W + xi] : 0; };
  const walkable = (x, y) => (cell(x, y) & 5) === 5;
  const isForest = (x, y) => (cell(x, y) & 2) !== 0;

  // ROAM-3: the nearest point to the park whose whole ring is uiGap clear of the
  // park's own pin, badge and label, and where enough of the ring can be stood on.
  function findAnchor(p) {
    const pp = ctx.project(p.lon, p.lat), px = pp.x, py = pp.y;
    if (!(px > view.x0 && px < view.x0 + view.W && py > view.y0 && py < view.y0 + view.H)) return null;       // the park is out of view
    const R = world.ring, maxD = C.anchorMax * R / C.ringState;
    const own = rects.filter((r) => r.park === p.key);
    const step = R > 40 ? 4 : 2, n = Math.ceil(maxD / step);
    const cand = [];
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const d = Math.hypot(i, j) * step;
      if (d <= maxD) cand.push([d, px + i * step, py + j * step]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    const ss = Math.max(2, R / 9);
    // a park with a forest-loving species first looks for a ring that is mostly forest (ROAM-5)
    const passes = p.all.some((n) => species[n].forest) ? [0.5, 0] : [0];
    for (const needForest of passes) for (const [d, x, y] of cand) {
      if (!walkable(x, y)) continue;
      let clear = true;
      for (const o of world.anchors.values()) if (Math.hypot(o.x - x, o.y - y) < C.spacing) { clear = false; break; }
      if (!clear) continue;
      if (C.ownRing) for (const r of own) if (pointGap(x, y, r) < R + C.uiGap) { clear = false; break; }
      if (!clear) continue;
      let all = 0, ok = 0, green = 0;
      for (let v = -R; v <= R; v += ss) for (let u = -R; u <= R; u += ss) {
        if (u * u + v * v > R * R) continue;
        all++; if (walkable(x + u, y + v)) { ok++; if (isForest(x + u, y + v)) green++; }
      }
      if (ok / all >= C.minWalkable && green >= needForest * ok) return { x, y, r: R, dist: d, walkable: ok / all, forest: green / ok, px, py };
    }
    return null;
  }

  // ---- validity of a feet point for one roamer
  function spaced(r, x, y, d) {
    for (let i = 0; i < roamers.length; i++) {
      const o = roamers[i];
      if (o !== r && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < d * d) return false;
    }
    return true;
  }
  const inRing = (r, x, y) => (x - r._ax) * (x - r._ax) + (y - r._ay) * (y - r._ay) <= r._R * r._R;
  const valid = (r, x, y, d) => inRing(r, x, y) && walkable(x, y) && spaced(r, x, y, d);
  function clearPath(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 2);
    for (let i = 1; i <= n; i++) if (!walkable(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    return true;
  }
  // A target the roamer can walk to in a straight, nearly level line (ROAM-9).
  function pickTarget(r, rimOnly) {
    const sp = r._sp, R = r._R, slope = Math.tan(28 * DEG), rr = r._rng;
    const far = C.spacing + 8;
    for (let k = 0; k < 72; k++) {
      const wantForest = sp.forest && !rimOnly && (k < 60 || (r._green && r._misses < 3));   // where the ring has forest, wait (three tries) for a forest target
      const a = rr() * TAU, q = rimOnly ? R * (0.72 + 0.25 * rr()) : R * 0.96 * Math.sqrt(rr());
      const tx = r._ax + Math.cos(a) * q, ty = r._ay + Math.sin(a) * q;
      const dx = tx - r.x, dy = ty - r.y;
      if (dx * dx + dy * dy < (rimOnly ? 36 : 64) || Math.abs(dy) > slope * Math.abs(dx)) continue;
      if (rimOnly && dx * r.facing < 0 && k < 36) continue;          // leave the way it faces, if it can
      if (!walkable(tx, ty) || (wantForest && !isForest(tx, ty))) continue;
      let ok = true;
      for (let i = 0; i < roamers.length && ok; i++) {
        const o = roamers[i];
        if (o === r) continue;
        if (Math.hypot(o.x - tx, o.y - ty) < far || (o._hasT && Math.hypot(o._tx - tx, o._ty - ty) < far)) ok = false;
      }
      if (!ok || !clearPath(r.x, r.y, tx, ty)) continue;
      r._tx = tx; r._ty = ty; r._hasT = true; if (!rimOnly) r._misses = 0;
      if (!rimOnly) { stats.targets++; if (sp.forest) { stats.forestWanted++; if (isForest(tx, ty)) stats.forestTargets++; } }
      return true;
    }
    if (!rimOnly) r._misses++;
    return false;
  }

  // ---- the budget (BUD-1 to BUD-5, BUD-9)
  function allowedAt(p) {
    if (!world.anchors.has(p.key)) return [];
    const out = [];
    for (const name of p.all) {
      const sp = species[name];
      if (ctx.openAnimal && name !== ctx.openAnimal) continue;                    // CTX-1
      if (sp.months && !sp.months.includes(month)) continue;
      out.push(name);
    }
    return out;
  }
  function leave(r, how) {
    if (r.state === 'leave') return;
    r.state = 'leave'; r.stateTime = 0; r._hasT = false; r._fading = true; r._walk = 0;
    if (how === 'walk' && !still() && pickTarget(r, true)) {
      r._fading = false;
      r._walk = Math.min(Math.hypot(r._tx - r.x, r._ty - r.y) / r._sp.speed + 0.6, 2.5);
    }
    stats.events.push({ t: +world.time.toFixed(3), type: 'leave', how, id: r.id, park: r.park, species: r.species });
  }
  const still = () => !!(ctx.paused || ctx.reducedMotion);
  function spawn(p, name) {
    const a = world.anchors.get(p.key), sp = species[name], inPlace = still();
    const r = {
      id: `${sp.id}-${String(p.key).toLowerCase().replace(/\W+/g, '-')}-${nextId++}`,
      species: name, speciesId: sp.id, park: p.key, parkName: p.name, name, label: `${name} at ${p.name}`,
      lon: 0, lat: 0, x: 0, y: 0, heading: 0, speed: 0, phase: 0, distance: 0, stride: sp.stride,
      state: 'enter', stateTime: 0, idleKind: null, opacity: 0, facing: 1, faceBlend: 1,
      hitRect: { x: 0, y: 0, w: C.boxW, h: C.boxH }, tabOrder: 0, focused: false, displaced: false, born: world.time,
      _sp: sp, _ax: a.x, _ay: a.y, _R: a.r, _tx: 0, _ty: 0, _hasT: false, _timer: 0, _fading: false, _walk: 0,
      _green: a.forest >= 0.05, _misses: 0, _rng: makeRng(Math.floor(rand() * 0xffffffff)), _seed: rand() * 100, _dead: false,
    };
    for (let k = 0; k < 120; k++) {
      // it walks in from the rim; if the rim has no free place, it may start anywhere in the ring
      const ang = r._rng() * TAU, q = inPlace || k >= 70 ? a.r * 0.95 * Math.sqrt(r._rng()) : a.r * (0.7 + 0.27 * r._rng());
      r.x = a.x + Math.cos(ang) * q; r.y = a.y + Math.sin(ang) * q;
      if (!walkable(r.x, r.y) || !spaced(r, r.x, r.y, C.spacing + 4)) continue;
      if (sp.forest && k < 100 && !isForest(r.x, r.y)) continue;
      if (inPlace) {
        r.state = 'idle'; r.idleKind = 'stand'; r._timer = r._rng.range(sp.idle[0], sp.idle[1]);
        r.facing = r._rng() < 0.5 ? -1 : 1;
      } else {
        if (!pickTarget(r, false)) continue;
        r.facing = r._tx >= r.x ? 1 : -1;
      }
      r.heading = r.facing > 0 ? 0 : Math.PI;
      if (!inPlace) r.heading = Math.atan2(r._ty - r.y, r._tx - r.x);
      r.faceBlend = r.facing; r.phase = r._rng();
      r.hitRect.x = r.x - C.boxW / 2; r.hitRect.y = r.y - C.boxH;
      const ll = ctx.unproject(r.x, r.y); r.lon = ll.lon; r.lat = ll.lat;
      roamers.push(r);
      stats.events.push({ t: +world.time.toFixed(3), type: 'enter', id: r.id, park: r.park, species: name });
      return r;
    }
    stats.spawnFails++;
    return null;
  }
  function runBudget() {
    budgetTimer = 0; budgetDue = false;
    const capAll = world.band === 'park' ? C.capPark : C.capState, capPark = world.band === 'park' ? C.perParkPark : C.perParkState;
    // BUD-4: parksInView is already in pin rank order
    const list = parks.map((p) => ({ p, allowed: allowedAt(p), quota: 0 })).filter((e) => e.allowed.length);
    let left = capAll;
    for (let level = 0; level < capPark && left > 0; level++) for (const e of list) if (left > 0 && e.allowed.length > level) { e.quota++; left--; }
    const byPark = new Map(list.map((e) => [e.p.key, e]));
    world.order = list.map((e) => e.p.key);
    // out: roamers that no longer fit the context, then any above their park's quota
    const live = new Map();
    for (const r of roamers) {
      const e = byPark.get(r.park);
      if (!e || !e.allowed.includes(r.species)) { if (r.state === 'leave') r._fading = true; else leave(r, 'fade'); continue; }
      if (r.state === 'leave') continue;
      live.set(r.park, (live.get(r.park) || 0) + 1);
    }
    for (const e of list) {
      let extra = (live.get(e.p.key) || 0) - e.quota;
      for (let i = roamers.length - 1; i >= 0 && extra > 0; i--) {
        const r = roamers[i];
        if (r.park === e.p.key && r.state !== 'leave' && !r.focused) { leave(r, 'fade'); extra--; live.set(r.park, live.get(r.park) - 1); }
      }
    }
    // in: fill free places; a fading roamer still holds its place, so the caps hold in every frame
    for (const e of list) {
      const key = e.p.key;
      for (;;) {
        let here = 0, liveHere = 0;
        for (const r of roamers) if (r.park === key) { here++; if (r.state !== 'leave') liveHere++; }
        if (roamers.length >= capAll || here >= capPark || liveHere >= e.quota) break;
        const free = e.allowed.filter((n) => !roamers.some((r) => r.park === key && r.species === n));
        if (!free.length) break;
        // after a rotation the park waits (up to 12 s) for the species whose turn it is
        const q = queue.get(key);
        const name = q && world.time < q.until && free.includes(q.name) ? q.name : free[0];
        if (!spawn(e.p, name)) break;
        queue.delete(key);
      }
    }
    // BUD-9: one roamer walks out; another species from the same park walks in when it has gone
    if (rotateTimer <= 0 && !still()) {
      let pick = null, next = null;
      for (const r of roamers) {
        if (r.state === 'leave' || r.state === 'enter' || r.focused) continue;
        const e = byPark.get(r.park);
        const free = e.allowed.filter((n) => !roamers.some((o) => o.park === r.park && o.species === n));
        if (!free.length || (pick && pick.born <= r.born)) continue;
        const i = e.allowed.indexOf(r.species);
        pick = r; next = free.find((n) => e.allowed.indexOf(n) > i) || free[0];
      }
      if (pick) {
        queue.set(pick.park, { name: next, until: world.time + 15 });
        leave(pick, 'walk');
        stats.rotations.push({ t: +world.time.toFixed(3), park: pick.park, out: pick.species, in: next, id: pick.id });
        rotateTimer = rand() * (C.rotate[1] - C.rotate[0]) + C.rotate[0]; rotateTried = false;
      }
    }
    // INT-4: keyboard order after the pins: park order, then most iconic first
    const rank = (r) => (world.order.indexOf(r.park) + 1 || 999) * 100 + (parkByKey.has(r.park) ? parkByKey.get(r.park).all.indexOf(r.species) : 0);
    [...roamers].sort((a, b) => rank(a) - rank(b)).forEach((r, i) => { r.tabOrder = i; });
  }

  // After the view or the UI rects change: a roamer that no longer fits fades out where it stands.
  function revalidate() {
    for (const r of roamers) {
      const a = world.anchors.get(r.park);
      if (a) { r._ax = a.x; r._ay = a.y; r._R = a.r; r._green = a.forest >= 0.05; }
      const ok = a && valid(r, r.x, r.y, 0);
      let near = false;
      for (const o of roamers) { if (o === r) break; if (!o.displaced && Math.hypot(o.x - r.x, o.y - r.y) < C.spacing) near = true; }
      if (!ok || near) { if (!r.displaced) { r.displaced = true; leave(r, 'fade'); } } else if (r._hasT && r.state !== 'leave') { arrive(r, true); }
    }
    budgetDue = true;
  }

  // ---- one roamer, one frame
  function arrive(r, brief) {
    r._hasT = false;
    if (r.state === 'leave') { r._fading = true; return; }
    const sp = r._sp, rr = r._rng;
    if (brief || rr() < 0.55) { r.state = 'pause'; r.idleKind = null; r._timer = brief ? rr.range(0.8, 2) : rr.range(sp.pause[0], sp.pause[1]); }
    else { r.state = 'idle'; r.idleKind = sp.idles[rr.int(sp.idles.length)]; r._timer = rr.range(sp.idle[0], sp.idle[1]); }
    r.stateTime = 0;
  }
  function update(r, dt, frozen, isStill) {
    // opacity: every fade takes C.fade seconds (also while the map moves)
    const pk = parkByKey.get(r.park), ft = ctx.focusedTile;      // CTX-5: fade with the park's pin
    const dim = pk && (pk.faded === true || (pk.faded == null && ft && !ctx.openAnimal && species[ft] && !pk.all.includes(ft)));
    const goal = r.state === 'leave' && r._fading ? 0 : (dim ? C.dim : 1);
    const dOp = dt / C.fade;
    r.opacity = r.opacity < goal ? Math.min(goal, r.opacity + dOp) : Math.max(goal, r.opacity - dOp);
    if (r.state === 'leave' && r._fading && r.opacity <= 0) { r._dead = true; return; }
    if (frozen) return;
    r.stateTime += dt;
    r.focused = ctx.focusId === r.id;
    const hold = isStill || r.focused || r.displaced;      // ACC-1, ACC-3, INT-3
    let want = 0;
    if (r.state === 'enter' && r.opacity >= goal) { r.state = 'wander'; r.stateTime = 0; }
    if (r.state === 'pause' || r.state === 'idle') {
      if (!hold) r._timer -= dt;
      if (r._timer <= 0) {
        if (pickTarget(r, false)) { r.state = 'wander'; r.idleKind = null; r.stateTime = 0; } else r._timer = r._rng.range(1, 2);
      }
    } else if (hold) {
      if (r.state === 'leave') r._fading = true;
      if (r.speed === 0 && r.state === 'wander') { r._hasT = false; r.state = 'idle'; r.idleKind = 'stand'; r.stateTime = 0; r._timer = r._rng.range(1, 3); }
    } else if (r._hasT) {
      // Reynolds seek with a little wander jitter, inside the side-on cone
      const dx = r._tx - r.x, dy = r._ty - r.y, dist = Math.hypot(dx, dy);
      const face = dx >= 0 ? 1 : -1, axis = face > 0 ? 0 : Math.PI;
      const off = wrap(r.heading - axis);
      let desired = wrap(Math.atan2(dy, dx) - axis) + 9 * DEG * wobble(world.time * 0.9, r._seed);
      desired = clamp(desired, -C.cone + 3 * DEG, C.cone - 3 * DEG);
      const maxTurn = C.turnRate * dt * 0.98;
      if (Math.abs(off) > C.cone) {
        // facing the wrong way: stop, then turn on the spot (through vertical) at the turn rate
        if (r.speed === 0) r.heading = wrap(r.heading + clamp(wrap(axis + desired - r.heading), -maxTurn, maxTurn));
      } else {
        r.heading = wrap(axis + clamp(off + clamp(desired - off, -maxTurn, maxTurn), -C.cone, C.cone));
        const ahead = dx * Math.cos(r.heading) + dy * Math.sin(r.heading);
        if (dist < 2.5 || ahead <= 0) arrive(r, false);
        else want = r._sp.speed * Math.min(1, 0.12 + dist / 9) * (Math.abs(desired - off) > 25 * DEG ? 0.5 : 1);
      }
      if (r.state === 'leave' && r.stateTime >= r._walk) r._fading = true;
    } else if (r.state === 'leave') r._fading = true;
    else if (r.state === 'wander' || r.state === 'enter') arrive(r, true);
    // speed eases exponentially and brakes faster than it speeds up (WfN dog.js:74)
    r.speed += (want - r.speed) * (1 - Math.exp(-dt * (want < r.speed ? C.brake : C.accel)));
    if (want === 0 && r.speed < 0.9) r.speed = 0;
    if (r.speed > 0) {
      const c = Math.cos(r.heading), s = Math.sin(r.heading);
      if (want > 0) {
        // every point up to where it would stop if it braked now must be allowed
        const la = r.speed / C.brake + 1.5;
        for (let q = la; q > 0.2; q -= 0.5) {
          const fx = r.x + c * q, fy = r.y + s * q;   // a corridor 1.4 px wide, so a slow turn cannot graze a corner
          if (!valid(r, fx, fy, C.spacing + 5) || !walkable(fx - s * 0.7, fy + c * 0.7) || !walkable(fx + s * 0.7, fy - c * 0.7)) { arrive(r, true); break; }
        }
      }
      const d = r.speed * dt, nx = r.x + c * d, ny = r.y + s * d;
      if (r.displaced ? (cell(nx, ny) & 1) && spaced(r, nx, ny, C.spacing) : valid(r, nx, ny, C.spacing)) {
        r.x = nx; r.y = ny; r.distance += d;
        const ll = ctx.unproject(nx, ny); r.lon = ll.lon; r.lat = ll.lat;
        r.phase = (r.phase + d / r.stride) % 1;   // gait by distance, never by time
      } else { r.speed = 0; stats.hardStops++; if (r._hasT) arrive(r, true); }
    }
    r.facing = Math.cos(r.heading) >= 0 ? 1 : -1;
    const dF = 2 * dt / C.fade;                    // a change of facing shows over 0.8 s
    r.faceBlend = r.faceBlend < r.facing ? Math.min(r.facing, r.faceBlend + dF) : Math.max(r.facing, r.faceBlend - dF);
    r.hitRect.x = r.x - C.boxW / 2; r.hitRect.y = r.y - C.boxH;
  }

  // ---- public
  // context (built by the app once a second and on map events; the same object may be passed every frame):
  //   zoom, bounds ([west, south, east, north] or {west, south, east, north}),
  //   project(lon, lat) -> {x, y}, unproject(x, y) -> {lon, lat}       screen pixels of the map container
  //   parksInView: [{ park (key), name, lon, lat, species: [names, most iconic first], faded? }] in pin rank order;
  //                species already cut down to the published data and the active filter
  //   openAnimal: animal name or null (CTX-1)     focusedTile: animal name or null (CTX-5)
  //   uiRects: [{ x, y, w, h, kind?, park? }] boxes of every pin, dot, badge, label, control and card;
  //            `park` marks a park's own pin, badge and label (used only when config.ownRing is on)
  //   paused, reducedMotion
  //   optional: moving (map is panning or zooming; a change of bounds also counts), hidden (tab hidden),
  //             month (1..12, default today's), focusId (hovered or focused roamer id)
  // Returns the live roamers (objects are reused between steps; read, do not write):
  //   [{ id, species, park, lon, lat, x, y, heading, speed, phase, state, opacity, hitRect, ... }]
  function readView() {
    const b = ctx.bounds, west = b.west ?? b[0], south = b.south ?? b[1], east = b.east ?? b[2], north = b.north ?? b[3];
    if (west === view.west && south === view.south && east === view.east && north === view.north) return false;
    const nw = ctx.project(west, north), se = ctx.project(east, south);
    const first = Number.isNaN(view.west);
    Object.assign(view, { west, south, east, north, x0: Math.round(nw.x), y0: Math.round(nw.y), W: Math.round(se.x - nw.x), H: Math.round(se.y - nw.y) });
    view.scale = (se.x - nw.x) / (east - west);                 // px per degree of longitude
    view.zoom = Math.log2(view.scale * 360 / 256);
    for (const r of roamers) {                                   // roamers stay fixed to the map
      const q = ctx.project(r.lon, r.lat);
      r.x = q.x; r.y = q.y; r._hasT = false;
      r.hitRect.x = r.x - C.boxW / 2; r.hitRect.y = r.y - C.boxH;
    }
    dirty = true;
    return !first;
  }
  function readLists() {
    if (ctx.uiRects !== rectsRef) {
      rectsRef = ctx.uiRects; rects = rectsRef || [];
      let sum = rects.length;
      for (const r of rects) sum = sum * 31 + r.x * 7 + r.y * 13 + r.w * 17 + r.h * 19;
      if (sum !== rectsSum) { rectsSum = sum; dirty = true; }
    }
    if (ctx.parksInView !== parksRef) {
      parksRef = ctx.parksInView;
      parks = (parksRef || []).map((p) => ({ key: p.park ?? p.key, name: p.name ?? p.park ?? p.key, lon: p.lon, lat: p.lat, faded: p.faded, all: (p.species || []).filter((n) => species[n]) }));
      parkByKey = new Map(parks.map((p) => [p.key, p]));
      const sum = parks.map((p) => `${p.key}:${p.lon},${p.lat}:${p.all.join('|')}`).join(';');
      if (sum !== parksSum) { parksSum = sum; dirty = true; budgetDue = true; }
    }
  }
  function step(dt, context) {
    ctx = context;
    if (ctx.hidden) return roamers;                         // CTX-3: the loop stops
    month = ctx.month ?? new Date().getMonth() + 1;
    dt = Math.min(Math.max(dt, 0), C.maxDt);
    const viewMoved = readView();
    readLists();
    if (ctx.moving || viewMoved) {                          // CTX-2: freeze while the map moves
      if (!world.frozen) for (const r of roamers) r.speed = 0;
      world.frozen = true; settle = C.resume;
    } else if (world.frozen) {
      settle -= dt;
      if (settle <= 1e-9) world.frozen = false;
    }
    const frozen = world.frozen, isStill = still();
    if (!frozen) {
      if (dirty) { rebuild(); revalidate(); }
      world.time += dt; budgetTimer += dt;
      if (!isStill) rotateTimer -= dt;
      if (rotateTimer <= 0 && !rotateTried) { rotateTried = true; budgetDue = true; }   // on time; later tries wait for the 1 s tick
      if (prev.panel !== ctx.openAnimal || prev.month !== month || prev.still !== isStill || prev.band !== world.band) budgetDue = true;
      prev.panel = ctx.openAnimal; prev.month = month; prev.still = isStill; prev.band = world.band;
      if (budgetDue || budgetTimer >= C.budgetEvery - 1e-9) runBudget();
    }
    let dead = false;
    for (let i = 0; i < roamers.length; i++) { update(roamers[i], dt, frozen, isStill); if (roamers[i]._dead) dead = true; }
    if (dead) {
      for (let i = roamers.length - 1; i >= 0; i--) if (roamers[i]._dead) {
        stats.events.push({ t: +world.time.toFixed(3), type: 'gone', id: roamers[i].id, park: roamers[i].park, species: roamers[i].species });
        roamers.splice(i, 1);
      }
      budgetDue = true;
    }
    return roamers;
  }
  world.step = step;
  world.view = view;
  world.tabOrder = () => [...roamers].sort((a, b) => a.tabOrder - b.tabOrder).map((r) => r.id);
  // for tests and debug drawing, after at least one step
  world.walkable = (x, y) => walkable(x, y);
  world.forestAt = (x, y) => isForest(x, y);
  return world;
}
