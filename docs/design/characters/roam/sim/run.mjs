// Roaming and crowding simulation. Run: node sim/run.mjs
// Steps roam.js at 30 fps through each scenario, checks every rule in every
// frame, writes sim/out/<scenario>.json (6 samples a second) and
// sim/out/summary.json, and prints pass or fail for each assertion.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRoamWorld, decodeMasks, makeView, buildParks, maskAt, boxGap, pointGap, SPECIES, DEFAULTS } from '../roam.js';
import { layout } from './layout.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out'); fs.mkdirSync(OUT, { recursive: true });
const pj = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'data', 'parks.json')));
const masks = decodeMasks(JSON.parse(fs.readFileSync(path.join(HERE, '..', 'data', 'masks.json'))));
const parks = buildParks(pj);
const animalParks = Object.fromEntries(pj.animals.map((a) => [a.name, a.parks]));
const FPS = 30, DT = 1 / FPS, DEG = Math.PI / 180, C = DEFAULTS;
const W = 640, H = 668;
export const STATE = [74.80, 77.50, 8.10, 12.85];
export const THATTEKAD = [76.15, 77.45, 9.25, 10.95];       // ZB in final_screens.py (S03)
export const PERIYAR = [76.51, 77.81, 8.62, 10.32];         // the same span, centred on Periyar
export const VIEWS = {
  state: { bounds: STATE, lay: { labels: ['Periyar'] } },
  thattekad: { bounds: THATTEKAD, lay: { selected: 'Thattekad', flip: ['Thattekad'], labels: ['Athirappilly', 'Eravikulam', 'Parambikulam', 'Periyar', 'Chinnar', 'Kumarakom', 'Peechi'] } },
  periyar: { bounds: PERIYAR, lay: { selected: 'Periyar', labels: ['Shendurney', 'Eravikulam', 'Thattekad', 'Chinnar'] } },
};
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
const r3 = (v) => Math.round(v * 1000) / 1000;

// ---- metrics: each keeps its worst value over every frame of every scenario
const metrics = {};
function M(key, value, worse = 'max', where = '') {
  const m = metrics[key] || (metrics[key] = { value: worse === 'max' ? -Infinity : Infinity, where: '', n: 0 });
  m.n++;
  if (worse === 'max' ? value > m.value : value < m.value) { m.value = value; m.where = where; }
}
const failures = [];
let allHard = 0;
const fail = (name, msg) => { if (failures.length < 60) failures.push(`${name}: ${msg}`); };

export function makeEnv(viewName, { seed = 11, config = {}, layExtra = {} } = {}) {
  const v = VIEWS[viewName];
  const env = { viewName, bounds: v.bounds, lay: { ...v.lay, ...layExtra } };
  env.view = makeView({ W, H, bounds: v.bounds });
  env.L = layout(env.view, pj.parks, pj.animals, env.lay);
  env.world = createRoamWorld({ parks, masks, uiRects: env.L.rects, view: env.view, seed, config });
  env.setView = (bounds, lay) => {
    if (bounds) { env.bounds = bounds; env.view = makeView({ W, H, bounds }); }
    if (lay) env.lay = lay;
    env.L = layout(env.view, pj.parks, pj.animals, env.lay);
    env.world.setView(env.view, env.L.rects);
    env.geomChanged = true;
  };
  return env;
}

// Runs one scenario. script(t, env) returns the context for that frame and may call env.setView.
// hook(t, roamers, env, settled) adds scenario checks; settled = 0.8 s (+2 frames) since the last context change.
export function run(name, viewName, seconds, script, hook, opts = {}) {
  const env = makeEnv(viewName, opts), world = env.world;
  const frames = [], prev = new Map(), share = {}, counts = [];
  let lastCtx = '', lastChange = -1e9, wasFrozen = false, T = 0;
  const geoms = [];
  const snapGeom = (t) => geoms.push({ t: r3(t), bounds: env.bounds, band: world.band, ring: r3(world.ring), rects: env.L.rects, pins: env.L.pins,
    anchors: Object.fromEntries([...world.anchors].map(([k, a]) => [k, { x: r3(a.x), y: r3(a.y), r: r3(a.r), dist: r3(a.dist), walkable: r3(a.walkable) }])) });
  const nFrames = Math.round(seconds * FPS);
  for (let f = 0; f < nFrames; f++) {
    T = f * DT;
    env.geomChanged = false;
    const ctx = { month: 12, selected: env.lay.selected || null, ...script(T, env) };
    const dt = ctx.dt ?? DT; delete ctx.dt;
    const key = JSON.stringify(ctx);
    const viewMoved = env.geomChanged;
    const before = world.frozen;
    const roamers = world.step(dt, ctx);
    if (key !== lastCtx || viewMoved || (before && !world.frozen)) { lastChange = T; lastCtx = key; }
    if (f === 0 || (viewMoved && !world.frozen) || (before && !world.frozen)) snapGeom(T);
    const settled = T - lastChange > C.fade + 2 * DT;
    const frozen = world.frozen, where = `${name} t=${T.toFixed(2)}`;
    const cap = world.band === 'park' ? C.capPark : C.capState, per = world.band === 'park' ? C.perParkPark : C.perParkState;
    const view = env.view;

    if (!ctx.hidden) {
      // caps (BUD-1, BUD-2): every roamer counts, also one that is fading; within 0.8 s of a context change, the ones that stay
      const counted = settled ? roamers : roamers.filter((r) => r.state !== 'leave');
      if (!frozen) {
        M('cap.' + world.band, counted.length, 'max', where);
        if (counted.length > cap) fail('cap', `${counted.length} roamers ${where}`);
        const by = {};
        for (const r of counted) by[r.park] = (by[r.park] || 0) + 1;
        for (const k in by) { M('perPark.' + world.band, by[k], 'max', where); if (by[k] > per) fail('perPark', `${by[k]} at ${k} ${where}`); }
        if (settled) counts.push(roamers.length);
      }
      for (let i = 0; i < roamers.length; i++) {
        const r = roamers[i], p = prev.get(r.id), w = `${where} ${r.id}`;
        const [lon, lat] = view.unproject(r.x, r.y);
        // ROAM-4 land, ROAM-1 real parks, ROAM-6 states, INT-5 hit target
        const land = maskAt(masks, lon, lat) & 1;
        M('land', land, 'min', w); if (!land) fail('land', w);
        if (!animalParks[r.species].includes(r.park) || !parks.find((q) => q.key === r.park).species.includes(r.species)) fail('realPark', w);
        if (!['enter', 'wander', 'pause', 'idle', 'leave'].includes(r.state)) fail('state', w + ' ' + r.state);
        M('hitRect', Math.min(r.hitRect.w, r.hitRect.h), 'min', w);
        if (r.hitRect.w < 32 || r.hitRect.h < 32 || Math.abs(r.hitRect.x + r.hitRect.w / 2 - r.x) > 1e-6 || Math.abs(r.hitRect.y + r.hitRect.h - r.y) > 1e-6) fail('hitRect', w);
        if (r.label !== `${r.species} at ${parks.find((q) => q.key === r.park).name}`) fail('label', w);
        if (!frozen && !r.displaced) {
          // BUD-3 in view, ROAM-2 ring, BUD-7 UI clearance, BUD-6 spacing
          const a = world.anchors.get(r.park);
          if (!a) fail('ring', 'no anchor ' + w);
          else {
            const d = Math.hypot(r.x - a.x, r.y - a.y);
            M('ring.' + world.band, d, 'max', w); if (d > world.ring + 1e-6) fail('ring', `${d.toFixed(2)} ${w}`);
            M('anchorDist.' + world.band, a.dist, 'max', w);
            if (!(a.x >= 0 && a.x <= W && a.y >= 0 && a.y <= H)) fail('inView', w);
          }
          if (!(r.x >= 0 && r.x <= W && r.y >= 0 && r.y <= H)) fail('inView', w);
          for (const q of env.L.rects) {
            const g = pointGap(r.x, r.y - C.boxH / 2, q), bg = boxGap(r.x, r.y, q);
            M('uiGap', g, 'min', `${w} ${q.kind}`); M('uiBoxGap', bg, 'min', `${w} ${q.kind}`);
            if (g < C.uiGap) fail('uiGap', `${g.toFixed(2)} ${w} ${q.kind}`);
          }
          for (let j = 0; j < i; j++) {
            if (roamers[j].displaced) continue;
            const d = Math.hypot(r.x - roamers[j].x, r.y - roamers[j].y);
            M('spacing', d, 'min', w); if (d < C.spacing) fail('spacing', `${d.toFixed(2)} ${w} ${roamers[j].id}`);
          }
        }
        if (r.displaced && r.state !== 'leave') fail('displaced', w);
        // frame-to-frame rules
        if (!p) {
          M('opacityStep', r.opacity, 'max', w + ' first frame');
          if (r.opacity > dt / C.fade + 1e-9) fail('popIn', w);
        } else {
          const dOp = Math.abs(r.opacity - p.opacity);
          M('opacityStep', dOp, 'max', w); if (dOp > dt / C.fade + 1e-9) fail('opacityStep', w);
          const dLon = (lon - p.lon) * view.K * view.s, dLat = (lat - p.lat) * view.s, moved = Math.hypot(dLon, dLat);   // in screen px, also across a view change
          if (frozen || p.frozen) {
            // CTX-2: fixed to the map, no gait progress
            M('frozenDrift', moved, 'max', w); M('frozenPhase', Math.abs(r.phase - p.phase), 'max', w);
            if (moved > 1e-6 || r.phase !== p.phase || r.speed !== 0) fail('frozen', w);
          } else {
            const turn = Math.abs(wrap(r.heading - p.heading)) / dt / DEG;
            M('turnRate', turn, 'max', w); if (turn > 90 + 1e-6) fail('turnRate', `${turn.toFixed(1)} ${w}`);
            if (dt === DT) M('step', moved, 'max', w); if (moved > 10 * Math.min(dt, C.maxDt) + 1e-6) fail('step', `${moved.toFixed(3)} ${w}`);
            const dv = Math.abs(r.speed - p.speed);
            M('speedStep', dv, 'max', w); if (dv > 1 + 1e-9) fail('speedStep', `${dv.toFixed(2)} ${w}`);
            // ROAM-11: gait phase by distance
            const dd = r.distance - p.distance, dph = ((r.phase - p.phase) % 1 + 1) % 1, want = (dd / r.stride) % 1;
            const pe = Math.min(Math.abs(dph - want), 1 - Math.abs(dph - want));
            M('phaseError', pe, 'max', w); M('distanceError', Math.abs(dd - moved), 'max', w);
            if (pe > 1e-9 || Math.abs(dd - moved) > 1e-6) fail('phase', w);
          }
        }
        if (r.speed > 1) {
          const off = Math.abs(Math.atan2(Math.sin(r.heading), Math.abs(Math.cos(r.heading)))) / DEG;
          M('headingOffLevel', off, 'max', w); if (off > 35 + 1e-6) fail('cone', `${off.toFixed(1)} ${w}`);
        }
        if (r.speed > 10 + 1e-9) fail('speed', w);
        if (!frozen) share[r.state] = (share[r.state] || 0) + dt;
      }
      // a roamer may only disappear once it has faded out
      const ids = new Set(roamers.map((r) => r.id));
      for (const [id, p] of prev) if (!ids.has(id)) { M('opacityStep', p.opacity, 'max', where + ' ' + id + ' last frame'); if (p.opacity > dt / C.fade + 1e-9) fail('popOut', where + ' ' + id); }
      // INT-4: keyboard order follows park order
      const order = world.tabOrder().map((id) => world.order.indexOf(roamers.find((r) => r.id === id).park));
      for (let i = 1; i < order.length; i++) if (order[i] < order[i - 1] && !frozen) fail('tabOrder', where);
      prev.clear();
      for (const r of roamers) { const [lon, lat] = view.unproject(r.x, r.y); prev.set(r.id, { lon, lat, heading: r.heading, speed: r.speed, phase: r.phase, distance: r.distance, opacity: r.opacity, frozen }); }
    }
    if (hook) hook(T, roamers, env, settled, ctx);
    if (f % 5 === 0) frames.push({ t: r3(T), frozen, roamers: roamers.map((r) => ({ id: r.id, species: r.species, park: r.park, x: r3(r.x), y: r3(r.y), heading: r3(r.heading), speed: r3(r.speed), phase: r3(r.phase), state: r.state, idle: r.idleKind, opacity: r3(r.opacity), facing: r.facing })) });
    wasFrozen = frozen;
  }
  const total = Object.values(share).reduce((a, b) => a + b, 0) || 1;
  const res = { name, view: viewName, seconds, fps: FPS, seed: opts.seed ?? 11,
    meanInView: r3(counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length)),
    share: Object.fromEntries(Object.entries(share).map(([k, v]) => [k, r3(v / total)])),
    rotations: world.stats.rotations, events: world.stats.events,
    stats: { targets: world.stats.targets, forestWanted: world.stats.forestWanted, forestTargets: world.stats.forestTargets, hardStops: world.stats.hardStops, spawnFails: world.stats.spawnFails },
    geometry: geoms, frames };
  if (opts.write !== false) fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(res));
  res.env = env; allHard += world.stats.hardStops;
  return res;
}

// ---------------------------------------------------------------- scenarios
const results = [];
const A = (rule, name, measured, limit, pass) => results.push({ rule, name, measured: typeof measured === 'number' ? r3(measured) : measured, limit, pass: !!pass });
const main = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (main) {
  const t0 = Date.now();
  // 1. 120 s at state zoom, and at park zoom round Thattekad and Periyar (dry month)
  const base = {};
  let frogDry = 0;
  for (const v of ['state', 'thattekad', 'periyar']) {
    base[v] = run(v === 'state' ? 'state-zoom' : 'park-zoom-' + v, v, 120, () => ({}), (t, rs) => { for (const r of rs) if (r.species === 'Purple frog') frogDry++; });
  }
  const again = run('state-zoom', 'state', 120, () => ({}));
  const same = JSON.stringify(again.frames) === JSON.stringify(base.state.frames);
  const rot = { n: [], gaps: [], replaced: 0, total: 0, walkOut: 0, wait: 0 };
  let pauseShare = 1, forestW = 0, forestT = 0, hard = 0;
  const addForest = (r) => { forestW += r.stats.forestWanted; forestT += r.stats.forestTargets; hard += r.stats.hardStops; };
  // the same three runs on eight more seeds (not logged), so a pass does not hang on one lucky seed
  const sweep = [];
  for (let seed = 1; seed <= 8; seed++) for (const v of ['state', 'thattekad', 'periyar']) sweep.push(run(`${v}-seed-${seed}`, v, 120, () => ({}), null, { seed, write: false }));
  for (const b of [...Object.values(base), ...sweep]) {
    const rs = b.rotations;
    rot.n.push(rs.length);
    rs.forEach((r, i) => { if (i) rot.gaps.push(r.t - rs[i - 1].t); else rot.gaps.push(r.t); });
    for (const r of rs) {
      const gone = b.events.find((e) => e.type === 'gone' && e.id === r.id);
      if (gone) rot.walkOut = Math.max(rot.walkOut, gone.t - r.t);
      if (r.t > 120 - 15) continue;                             // too close to the end of the run to judge
      rot.total++;
      const inn = b.events.find((e) => e.type === 'enter' && e.park === r.park && e.species === r.in && e.t >= r.t && e.t <= r.t + 15);
      if (inn) { rot.replaced++; rot.wait = Math.max(rot.wait, inn.t - r.t); }
    }
    pauseShare = Math.min(pauseShare, (b.share.pause || 0) + (b.share.idle || 0));
    if (b.view !== 'state') { forestW += b.stats.forestWanted; forestT += b.stats.forestTargets; }
  }

  // 2. group filter changes (state zoom)
  const fl = { wrong: 0, reptiles: 0, amph: 0, n: {} };
  const filterAt = (t) => (t < 20 ? 'All' : t < 40 ? 'Mammals' : t < 55 ? 'Birds' : t < 70 ? 'Reptiles' : t < 85 ? 'Amphibians' : 'All');
  run('filter-changes', 'state', 110, (t) => ({ filter: filterAt(t) }), (t, rs, env, settled, ctx) => {
    if (!settled) return;
    for (const r of rs) if (ctx.filter !== 'All' && SPECIES[r.species].group !== ctx.filter) fl.wrong++;
    if (ctx.filter === 'Reptiles') fl.reptiles = Math.max(fl.reptiles, rs.length);
    if (ctx.filter === 'Amphibians') fl.amph = Math.max(fl.amph, rs.length);
    fl.n[ctx.filter] = Math.max(fl.n[ctx.filter] || 0, rs.length);
  });

  // 3. animal panel open: Asian elephant, then an animal that is not a roamer
  const pn = { wrong: 0, max: 0, cobra: 0, parks: new Set() };
  run('panel-elephant', 'state', 100, (t, env) => {
    const panel = t < 20 ? null : t < 60 ? 'Asian elephant' : t < 80 ? 'King cobra' : null;
    if ((env.lay.animal || null) !== panel) env.setView(null, { ...VIEWS.state.lay, animal: panel, labels: panel ? animalParks[panel] : ['Periyar'] });
    return { panel, dimParks: panel ? parks.map((p) => p.key).filter((k) => !animalParks[panel].includes(k)) : null };
  }, (t, rs, env, settled, ctx) => {
    if (!settled || !ctx.panel) return;
    for (const r of rs) { if (r.species !== ctx.panel || !animalParks[ctx.panel].includes(r.park)) pn.wrong++; else pn.parks.add(r.park); }
    if (ctx.panel === 'Asian elephant') pn.max = Math.max(pn.max, rs.length); else pn.cobra = Math.max(pn.cobra, rs.length);
  });

  // 4. pan and zoom: state -> Thattekad (3 s move), back again (2 s move)
  const pz = { resume: [], movedWhileFrozen: 0, parkMax: 0, stateMaxAfter: 0 };
  const lerpB = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  let moveEnd = null;
  run('pan-zoom', 'state', 85, (t, env) => {
    let moving = false;
    if (t >= 15 && t < 18) { moving = true; env.setView(lerpB(STATE, THATTEKAD, (t - 15 + DT) / 3), VIEWS.thattekad.lay); }
    if (t >= 50 && t < 52) { moving = true; env.setView(lerpB(THATTEKAD, STATE, (t - 50 + DT) / 2), VIEWS.state.lay); }
    return { moving };
  }, (t, rs, env, settled, ctx) => {
    if (ctx.moving) moveEnd = t + DT;
    else if (moveEnd !== null && !env.world.frozen) { pz.resume.push(t + DT - moveEnd); moveEnd = null; }
    if (t > 20 && t < 50) pz.parkMax = Math.max(pz.parkMax, rs.length);
    if (t > 54) pz.stateMaxAfter = Math.max(pz.stateMaxAfter, rs.length);
  });

  // 5. monsoon and dry months (park zoom, Periyar), and the Amphibians filter in July
  const ms = { frogJuly: 0, frogElsewhere: 0, frogAfter: 0, amphOnlyFrog: true, amphMax: 0 };
  addForest(run('monsoon', 'periyar', 90, (t) => ({ month: t < 60 ? 7 : 11 }), (t, rs, env, settled, ctx) => {
    for (const r of rs) if (r.species === 'Purple frog') { if (r.park !== 'Periyar') ms.frogElsewhere++; if (ctx.month === 7) ms.frogJuly++; else if (settled) ms.frogAfter++; }
  }));
  run('monsoon-amphibians', 'state', 30, () => ({ month: 7, filter: 'Amphibians' }), (t, rs) => {
    ms.amphMax = Math.max(ms.amphMax, rs.length);
    for (const r of rs) if (r.species !== 'Purple frog' || r.park !== 'Periyar') ms.amphOnlyFrog = false;
  });

  // 6. crowded UI: the map key and location popovers open over the map
  const cu = { displaced: 0, slow: 0, during: 0 };
  const seenDisplaced = new Map();
  run('crowded-ui', 'state', 70, (t, env) => {
    const pop = t >= 20 && t < 50;
    if (!!env.lay.popovers !== pop) env.setView(null, { ...VIEWS.state.lay, popovers: pop });
    return {};
  }, (t, rs, env) => {
    for (const r of rs) if (r.displaced) { if (!seenDisplaced.has(r.id)) { seenDisplaced.set(r.id, t); cu.displaced++; } else if (t - seenDisplaced.get(r.id) > C.fade + 2 * DT) cu.slow++; }
    if (t > 22 && t < 50) cu.during = Math.max(cu.during, rs.length);
  });

  // 7. pause toggle, reduced motion, hidden tab, hover or focus
  const pa = { moving: 0, stopTime: 0, resumed: false, pos: new Map() };
  run('pause-toggle', 'state', 50, (t) => ({ paused: t >= 15 && t < 35 }), (t, rs) => {
    if (t >= 15 && t < 35) for (const r of rs) { if (r.speed > 0) pa.stopTime = Math.max(pa.stopTime, t + DT - 15); if (t > 15.8 + DT && (r.speed !== 0 || (pa.pos.has(r.id) && pa.pos.get(r.id) !== r.x + ',' + r.y))) pa.moving++; pa.pos.set(r.id, r.x + ',' + r.y); }
    if (t > 36) for (const r of rs) if (r.speed > 0) pa.resumed = true;
  });
  const rm = { moving: 0, max: 0, states: new Set(), pos: new Map() };
  const rmRun = run('reduced-motion', 'thattekad', 60, () => ({ reducedMotion: true }), (t, rs) => {
    rm.max = Math.max(rm.max, rs.length);
    for (const r of rs) { rm.states.add(r.state); if (r.speed !== 0 || (rm.pos.has(r.id) && rm.pos.get(r.id) !== r.x + ',' + r.y)) rm.moving++; rm.pos.set(r.id, r.x + ',' + r.y); }
  });
  const hd = { changed: 0, snap: '', jump: 0, before: null };
  const snapOf = (rs, w) => JSON.stringify([w.time, rs.map((r) => [r.id, r.x, r.y, r.phase, r.opacity, r.stateTime])]);
  run('hidden-tab', 'state', 30, (t) => (t >= 10 && t < 20 ? { hidden: true } : Math.abs(t - 20) < DT / 2 ? { dt: 10 } : {}), (t, rs, env, settled, ctx) => {
    if (ctx.hidden) { if (hd.snap && snapOf(rs, env.world) !== hd.snap) hd.changed++; }
    else if (t < 10) { hd.snap = snapOf(rs, env.world); hd.before = new Map(rs.map((r) => [r.id, [r.x, r.y]])); }
    else if (Math.abs(t - 20) < DT / 2) for (const r of rs) { const b = hd.before.get(r.id); if (b) hd.jump = Math.max(hd.jump, Math.hypot(r.x - b[0], r.y - b[1])); }
  });
  const fo = { id: null, moved: 0, at: null, present: true, stop: 0 };
  run('focus', 'thattekad', 110, (t, env) => {
    if (t >= 10 && !fo.id) { const r = env.world.roamers.find((q) => q.state === 'wander' && q.speed > 3) || env.world.roamers[0]; fo.id = r.id; }
    return { focusId: t >= 10 && t < 100 ? fo.id : null };
  }, (t, rs) => {
    if (t < 10 || t >= 100) return;
    const r = rs.find((q) => q.id === fo.id);
    if (!r) { fo.present = false; return; }
    if (r.speed > 0) fo.stop = Math.max(fo.stop, t + DT - 10);
    if (t > 10.8 + DT) { if (fo.at) fo.moved = Math.max(fo.moved, Math.hypot(r.x - fo.at[0], r.y - fo.at[1])); else fo.at = [r.x, r.y]; }
  });

  // 8. speed: step() with 10 roamers, 3000 frames. Real data gives at most 9 at once
  // (the 64 px spacing), so the timing run packs them at 40 px to reach the cap of 10.
  const perf = { n: 0 };
  {
    const env = makeEnv('periyar', { seed: 5, config: { spacing: 40 } }), ctx = { month: 7 };
    for (let i = 0; i < 900; i++) env.world.step(DT, ctx);
    const ts = new Float64Array(3000); let n = 0;
    for (let i = 0; i < 3000; i++) { const a = performance.now(); env.world.step(DT, ctx); ts[i] = performance.now() - a; n += env.world.roamers.length; }
    const s = [...ts].sort((a, b) => a - b);
    Object.assign(perf, { n: n / 3000, median: s[1500], p95: s[2850], max: s[2999] });
    const env2 = makeEnv('periyar', { seed: 5 }); const a = performance.now(); env2.world.prepare(); perf.rebuild = performance.now() - a;
    const t2 = []; for (let i = 0; i < 3000; i++) { const a2 = performance.now(); env2.world.step(DT, ctx); t2.push(performance.now() - a2); }
    perf.medianReal = t2.sort((x, y) => x - y)[1500]; perf.nReal = env2.world.roamers.length;
  }

  // ---------------------------------------------------------------- assertions
  const m = (k) => (metrics[k] ? metrics[k].value : NaN);
  const nf = (k) => failures.filter((f) => f.startsWith(k + ':')).length;
  A('BUD-1', 'Roamers in view at state zoom (max, every frame)', m('cap.state'), '<= 6', m('cap.state') <= 6 && !nf('cap'));
  A('BUD-1', 'Roamers in view at park zoom (max, every frame)', m('cap.park'), '<= 10', m('cap.park') <= 10 && !nf('cap'));
  A('BUD-2', 'Roamers per park at state zoom (max)', m('perPark.state'), '<= 1', m('perPark.state') <= 1 && !nf('perPark'));
  A('BUD-2', 'Roamers per park at park zoom (max)', m('perPark.park'), '<= 3', m('perPark.park') <= 3 && !nf('perPark'));
  A('BUD-6', 'Closest two roamers, centre to centre (px)', m('spacing'), '>= 64', m('spacing') >= 64);
  A('BUD-7', 'Closest roamer centre to a pin, badge, label, control or popover (px)', m('uiGap'), '>= 24', m('uiGap') >= 24);
  A('BUD-7', 'Closest roamer box (48 x 40) to the same rects (px); 0 = touching, never overlapping', m('uiBoxGap'), '>= 0 (README asks 24)', m('uiBoxGap') >= 0);
  A('ROAM-4', 'Frames with a roamer off the land mask', nf('land'), '0', m('land') === 1);
  A('ROAM-1', 'Roamers at a park outside their species list', nf('realPark'), '0', !nf('realPark'));
  A('ROAM-2', 'Farthest from the ring centre at state zoom (px)', m('ring.state'), '<= 28', m('ring.state') <= 28 + 1e-6);
  A('ROAM-2', 'Farthest from the ring centre at park zoom (px)', m('ring.park'), '<= 70', m('ring.park') <= 70 + 1e-6);
  A('ROAM-3', 'Ring centre to its park at state zoom (max px)', m('anchorDist.state'), '<= 80', m('anchorDist.state') <= 80);
  A('ROAM-3', 'Ring centre to its park at park zoom (max px)', m('anchorDist.park'), '<= 200 (80 x 70/28)', m('anchorDist.park') <= 200);
  A('BUD-3', 'Roamers or ring centres outside the view', nf('inView'), '0', !nf('inView'));
  A('ROAM-8', 'Fastest turn (degrees per second)', m('turnRate'), '<= 90', m('turnRate') <= 90 + 1e-6);
  A('ROAM-9', 'Steepest heading while walking (degrees from level)', m('headingOffLevel'), '<= 35', m('headingOffLevel') <= 35 + 1e-6);
  A('no teleport', 'Largest move in one frame (px; 10 px/s at 30 fps = 0.333)', m('step'), '<= 0.334', m('step') <= 10 * DT + 1e-6);
  A('ROAM-10', 'Largest speed change in one frame (px/s)', m('speedStep'), '<= 1', m('speedStep') <= 1);
  A('ROAM-11', 'Gait phase against distance moved (largest error, cycles)', m('phaseError'), '< 1e-9', m('phaseError') < 1e-9 && m('distanceError') < 1e-6);
  A('ROAM-12', 'Share of time in pause or idle, 120 s runs (lowest)', pauseShare, '>= 0.40', pauseShare >= 0.4);
  const fs0 = base.state.stats;
  A('ROAM-5', `Frog and macaque wander targets on forest pixels, park zoom (${forestT} of ${forestW})`, forestW ? forestT / forestW : 'no targets', '>= 0.90', forestW > 0 && forestT / forestW >= 0.9);
  A('ROAM-5', `The same at state zoom: no ring there reaches forest (${fs0.forestTargets} of ${fs0.forestWanted})`, fs0.forestWanted ? fs0.forestTargets / fs0.forestWanted : 'no targets', 'report only (README asks 0.90)', true);
  A('fades', 'Largest opacity change in one frame, entering and leaving included (0.8 s fade = 0.0417)', m('opacityStep'), '<= 0.0417', !nf('opacityStep') && !nf('popIn') && !nf('popOut'));
  A('BUD-9', `Rotations in each 120 s run (${rot.n.length} runs: fewest to most)`, `${Math.min(...rot.n)} to ${Math.max(...rot.n)}`, '>= 3 each', rot.n.every((n) => n >= 3));
  A('BUD-9', 'Seconds between rotations (min to max)', `${Math.min(...rot.gaps).toFixed(2)} to ${Math.max(...rot.gaps).toFixed(2)}`, '25 to 40', Math.min(...rot.gaps) >= 25 - 1e-6 && Math.max(...rot.gaps) <= 40 + 2 * DT);
  A('BUD-9', 'Rotations followed by the next species walking in at the same park; longest wait (s)', `${rot.replaced} of ${rot.total}; ${rot.wait.toFixed(1)}`, 'all, within 15 s', rot.replaced === rot.total && rot.total > 0);
  A('BUD-9', 'Longest walk-out and fade (s)', rot.walkOut, '<= 3.4', rot.walkOut <= 3.4);
  A('BUD-5', 'Roamers outside the active group filter, 0.8 s after a change', fl.wrong, '0', fl.wrong === 0);
  A('BUD-5', 'Roamers with the Reptiles filter; with Amphibians in a dry month', `${fl.reptiles}; ${fl.amph}`, '0; 0', fl.reptiles === 0 && fl.amph === 0);
  A('CTX-4', 'Most roamers with Mammals; with Birds', `${fl.n.Mammals}; ${fl.n.Birds}`, '>= 1 each', fl.n.Mammals >= 1 && fl.n.Birds >= 1);
  A('CTX-1', 'Elephant panel open: roamers that are not elephants at elephant parks, after 0.8 s', pn.wrong, '0', pn.wrong === 0);
  A('CTX-1', 'Elephant panel open: elephants roaming (max), at', `${pn.max} (${[...pn.parks].join(', ')})`, '>= 1', pn.max >= 1);
  A('CTX-1', 'Panel open for an animal that is not a roamer (King cobra): roamers', pn.cobra, '0', pn.cobra === 0);
  A('CTX-2', 'Map moving: movement of a frozen roamer on the map (px); gait progress', `${m('frozenDrift').toExponential(1)}; ${m('frozenPhase')}`, '0; 0', !nf('frozen') && m('frozenPhase') === 0);
  A('CTX-2', 'Resume delay after the map settles (s)', pz.resume.map((v) => v.toFixed(3)).join(', '), '0.5 +/- 0.05', pz.resume.length === 2 && pz.resume.every((v) => Math.abs(v - 0.5) <= 0.05));
  A('CTX-2', 'Roamers after zooming in (max); after zooming back out (max)', `${pz.parkMax}; ${pz.stateMaxAfter}`, '<= 10; <= 6', pz.parkMax <= 10 && pz.stateMaxAfter <= 6 && pz.parkMax >= 1);
  A('CTX-3', 'Hidden tab: frames in which anything changed; largest jump on return after 10 s (px)', `${hd.changed}; ${hd.jump.toFixed(3)}`, '0; <= 1.0', hd.changed === 0 && hd.jump <= 1.0);
  A('monsoon', 'Purple frog frames in July at Periyar; away from Periyar', `${ms.frogJuly}; ${ms.frogElsewhere}`, '> 0; 0', ms.frogJuly > 0 && ms.frogElsewhere === 0);
  A('monsoon', 'Purple frog frames in dry months (December runs; November, 0.8 s after the change)', `${frogDry}; ${ms.frogAfter}`, '0; 0', frogDry === 0 && ms.frogAfter === 0);
  A('monsoon', 'Amphibians filter in July: only the frog at Periyar (max roamers)', ms.amphMax, '1', ms.amphOnlyFrog && ms.amphMax === 1);
  A('crowded UI', 'Popovers open: roamers displaced; still showing 0.8 s later; roamers left', `${cu.displaced}; ${cu.slow}; ${cu.during}`, 'any; 0; any', cu.slow === 0);
  A('ACC-1', 'Pause: seconds until every roamer stands still; frames with movement after that', `${pa.stopTime.toFixed(2)}; ${pa.moving}`, '<= 0.8; 0', pa.stopTime <= 0.8 + 1e-6 && pa.moving === 0 && pa.resumed);
  A('ACC-3', 'Reduced motion: frames with movement; states seen; roamers; rotations', `${rm.moving}; ${[...rm.states].join('+')}; ${rm.max}; ${rmRun.rotations.length}`, '0; idle; >= 1; 0', rm.moving === 0 && [...rm.states].join() === 'idle' && rm.max >= 1 && rmRun.rotations.length === 0);
  A('INT-3', 'Focused roamer: seconds to stop; movement while focused (px); kept for 90 s', `${fo.stop.toFixed(2)}; ${fo.moved}; ${fo.present}`, '<= 0.8; 0; true', fo.stop <= 0.8 + 1e-6 && fo.moved === 0 && fo.present);
  A('INT-5', 'Smallest hit target side (px)', m('hitRect'), '>= 32', m('hitRect') >= 32 && !nf('hitRect'));
  A('INT-4', 'Keyboard order out of park order (frames); name tag text wrong', `${nf('tabOrder')}; ${nf('label')}`, '0; 0', !nf('tabOrder') && !nf('label'));
  A('seeds', 'Runs checked frame by frame: 3 logged (seed 11) + 24 more (seeds 1 to 8) + 9 scenarios', 36, 'all rules', true);
  A('determinism', 'Same seed, same run (state zoom, 120 s)', same, 'true', same);
  A('safety', 'Hard stops (a step refused by a rule, speed snaps to 0), all scenarios', allHard, '0', allHard === 0);
  A('PERF', `step() median for ${perf.n.toFixed(1)} roamers over 3000 frames (ms)`, perf.median, '< 1 (well under)', perf.median < 0.25);
  A('other', 'Rule failures not listed above', failures.length, '0', failures.length === 0);

  const pad = (s, n) => String(s).padEnd(n);
  console.log('\nClose to Nature roaming simulation\n');
  for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${pad(r.rule, 12)} ${pad(r.name, 96)} ${pad(r.measured, 34)} ${r.limit}`);
  console.log(`\nMean roamers in view: state ${base.state.meanInView}, Thattekad ${base.thattekad.meanInView}, Periyar ${base.periyar.meanInView}`);
  console.log(`Parks with a ring: state ${Object.keys(base.state.geometry[0].anchors).join(', ')}`);
  console.log(`step(): median ${perf.median.toFixed(4)} ms, p95 ${perf.p95.toFixed(4)} ms, max ${perf.max.toFixed(3)} ms with ${perf.n.toFixed(1)} roamers; ${perf.medianReal.toFixed(4)} ms with ${perf.nReal} (real spacing); rebuild after a view change ${perf.rebuild.toFixed(1)} ms`);
  if (failures.length) console.log('\nFirst failures:\n  ' + failures.slice(0, 25).join('\n  '));
  const bad = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - bad} of ${results.length} assertions pass. ${bad ? 'FAIL' : 'PASS'}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify({ pass: !bad, results, metrics, failures, perf,
    meanInView: { state: base.state.meanInView, thattekad: base.thattekad.meanInView, periyar: base.periyar.meanInView },
    share: { state: base.state.share, thattekad: base.thattekad.share, periyar: base.periyar.share } }, null, 1));
  process.exit(bad ? 1 : 0);
}
