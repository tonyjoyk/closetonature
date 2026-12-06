// Data validation (build plan section 5, `npm run check:data`). Run after build-data.mjs.
// Checks the curated inputs again, then the published files on disk:
// schema, links, limits of 5, photo licences, no URL on a draft, no scientific name in published
// display fields, pin count equals linked animals, published files up to date, parks and towns inside the
// state's outline. Once per state in states/registry.json (or --state <slug>); files in data/published/<state>/.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, buildData, loadInputs, ownersBefore, stateForRoot, statesSummary } from './build-data.mjs';
import { PublishedStates, schemasFor } from './schema.mjs';
import { REPO_ROOT, getState, loadRegistry, stateArg } from './states.mjs';

// ---------------------------------------------------------------- geometry

/** Ray casting on one ring of [lon, lat] points. */
function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance in degrees from a point to the nearest edge of any ring. */
function distanceToEdges(lon, lat, polygons) {
  let best = Infinity;
  for (const poly of polygons) {
    for (const ring of poly) {
      for (let i = 1; i < ring.length; i++) {
        const [x1, y1] = ring[i - 1];
        const [x2, y2] = ring[i];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const t = dx || dy ? Math.max(0, Math.min(1, ((lon - x1) * dx + (lat - y1) * dy) / (dx * dx + dy * dy))) : 0;
        best = Math.min(best, Math.hypot(lon - (x1 + t * dx), lat - (y1 + t * dy)));
      }
    }
  }
  return best;
}

/** @returns {number[][][][]} list of polygons, each a list of rings */
export function outlinePolygons(geojson) {
  const geoms = [];
  const walk = (g) => {
    if (!g) return;
    if (g.type === 'FeatureCollection') g.features.forEach((f) => walk(f.geometry));
    else if (g.type === 'Feature') walk(g.geometry);
    else if (g.type === 'Polygon') geoms.push(g.coordinates);
    else if (g.type === 'MultiPolygon') geoms.push(...g.coordinates);
  };
  walk(geojson);
  return geoms;
}

/** Inside the outline, or within `tolerance` degrees of its edge (coarse outlines clip coastal parks). */
export function insideOutline(lon, lat, polygons, tolerance = 0.03) {
  for (const poly of polygons) {
    if (inRing(lon, lat, poly[0]) && !poly.slice(1).some((hole) => inRing(lon, lat, hole))) return true;
  }
  return distanceToEdges(lon, lat, polygons) <= tolerance;
}

// ---------------------------------------------------------------- checks

/** Every string value in a published object, with its path, skipping URLs and internal fields. */
function* displayStrings(value, path = '') {
  if (typeof value === 'string') {
    if (!/^https?:\/\//.test(value)) yield [path, value];
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) yield* displayStrings(value[i], `${path}[${i}]`);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (['url', 'file_page', 'licence_url', 'officialUrl', 'src', 's128', 's480', 's1200', 'slug', 'park', 'dataVersion'].includes(k)) continue;
      yield* displayStrings(v, path ? `${path}.${k}` : k);
    }
  }
}

/**
 * Validates one state.
 * @param {string} [root] the state's data root
 * @param {{ state?: any, outRoot?: string, owners?: Map<string, any> | null }} [opts]
 *   outRoot: where data/published/ is (default: the repo; with --root, the root itself)
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function validate(root = DEFAULT_ROOT, opts = {}) {
  const errors = [];
  const state = opts.state ?? stateForRoot(root);
  const { PublishedAnimal, StateIndex, Version } = schemasFor(state);
  const owners = opts.owners ?? ownersBefore(state.slug);
  const fresh = buildData(loadInputs(root, { state, owners }));
  const warnings = [...fresh.warnings];
  errors.push(...fresh.errors);
  if (errors.length) return { errors, warnings };

  // Published files must exist and match a fresh build.
  const rel = `data/published/${state.slug}`;
  const pub = join(opts.outRoot ?? REPO_ROOT, 'data', 'published', state.slug);
  const indexFile = join(pub, 'index.json');
  if (!existsSync(indexFile)) return { errors: [...errors, `${rel}/index.json is missing. Run npm run data:build.`], warnings };
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  const version = JSON.parse(readFileSync(join(pub, 'version.json'), 'utf8'));
  const ri = StateIndex.safeParse(index);
  if (!ri.success) errors.push(...ri.error.issues.map((i) => `${rel}/index.json: ${i.path.join('.')}: ${i.message}`));
  const rv = Version.safeParse(version);
  if (!rv.success) errors.push(...rv.error.issues.map((i) => `${rel}/version.json: ${i.path.join('.')}: ${i.message}`));
  if (index.dataVersion !== fresh.version.dataVersion) errors.push(`${rel}/ is out of date. Run npm run data:build.`);

  const detailFiles = readdirSync(join(pub, 'animals')).filter((f) => f.endsWith('.json')).sort();
  const indexSlugs = index.animals.map((a) => a.slug).sort();
  if (JSON.stringify(detailFiles.map((f) => f.replace(/\.json$/, ''))) !== JSON.stringify(indexSlugs)) {
    errors.push(`Animal detail files do not match the animals in ${rel}/index.json.`);
  }

  const details = [];
  for (const f of detailFiles) {
    const d = JSON.parse(readFileSync(join(pub, 'animals', f), 'utf8'));
    const r = PublishedAnimal.safeParse(d);
    if (!r.success) errors.push(...r.error.issues.map((i) => `${rel}/animals/${f}: ${i.path.join('.')}: ${i.message}`));
    details.push(d);
  }

  // No scientific name in any published display field (scope lock: none on screen).
  const sci = fresh.scientificNames.map((n) => n.toLowerCase());
  for (const [label, obj] of [[`${rel}/index.json`, index], ...details.map((d) => [`${rel}/animals/${d.slug}.json`, d])]) {
    for (const [path, s] of displayStrings(obj)) {
      const hit = sci.find((n) => s.toLowerCase().includes(n));
      if (hit) errors.push(`${label}: ${path} contains the scientific name "${hit}".`);
    }
  }

  // Pin count equals the number of animals linked to the park.
  for (const p of index.parks) {
    const linked = index.animals.filter((a) => a.parks.includes(p.slug)).length;
    if (p.count !== linked) errors.push(`${rel}/index.json: park ${p.slug} has count ${p.count} but ${linked} linked animals.`);
  }

  // An animal with no park must say where it lives (owner's Goa decision 1); a place never adds to a pin.
  for (const a of index.animals) {
    if (a.tier === 'featured' && a.parks.length === 0 && !a.place) errors.push(`${rel}/index.json: ${a.slug} has no park and no place.`);
  }

  // Index parks per animal equal detail parks per animal.
  for (const d of details) {
    const ia = index.animals.find((a) => a.slug === d.slug);
    if (ia && JSON.stringify(ia.parks) !== JSON.stringify(d.parks.map((l) => l.park))) {
      errors.push(`${rel}/animals/${d.slug}.json: parks differ from index.json.`);
    }
  }

  // Parks and towns inside the state's outline.
  const outlineFile = state.outlineFile;
  if (!outlineFile) {
    warnings.push(`No ${state.name} outline found; skipped the inside-${state.name} check.`);
  } else {
    const polygons = outlinePolygons(JSON.parse(readFileSync(outlineFile, 'utf8')));
    if (polygons.length === 0) warnings.push(`${outlineFile}: no polygons; skipped the inside-${state.name} check.`);
    else {
      for (const p of index.parks) if (!insideOutline(p.lon, p.lat, polygons)) errors.push(`Park ${p.slug} (${p.lon}, ${p.lat}) is outside ${state.name}'s outline.`);
      for (const t of index.towns) if (!insideOutline(t.lon, t.lat, polygons)) errors.push(`Town ${t.slug} (${t.lon}, ${t.lat}) is outside ${state.name}'s outline.`);
    }
  }

  return { errors, warnings };
}

/**
 * Validates every state in the registry (or the ones named), then data/published/states.json.
 * @param {{ slugs?: string[] | null, repoRoot?: string }} [opts]
 */
export function validateStates({ slugs = null, repoRoot = REPO_ROOT } = {}) {
  const registry = loadRegistry(repoRoot);
  const out = [];
  const owners = new Map();
  for (const s of registry.states) {
    const wanted = !slugs || slugs.includes(s.slug);
    if (wanted) out.push({ slug: s.slug, ...validate(s.root, { state: s, outRoot: repoRoot, owners: new Map(owners) }) });
    for (const [k, v] of buildData(loadInputs(s.root, { state: s, repoRoot, owners })).records) if (!owners.has(k)) owners.set(k, v);
  }
  // The state menu's list must match the published states.
  const errors = [];
  const file = join(repoRoot, 'data', 'published', 'states.json');
  if (!existsSync(file)) errors.push('data/published/states.json is missing. Run npm run data:build.');
  else {
    const onDisk = JSON.parse(readFileSync(file, 'utf8'));
    const r = PublishedStates.safeParse(onDisk);
    if (!r.success) errors.push(...r.error.issues.map((i) => `data/published/states.json: ${i.path.join('.')}: ${i.message}`));
    else if (JSON.stringify(onDisk) !== JSON.stringify(statesSummary(repoRoot, registry))) errors.push('data/published/states.json is out of date. Run npm run data:build.');
  }
  out.push({ slug: 'states.json', errors, warnings: [] });
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const slug = stateArg();
  let results;
  if (i > 0) {
    const root = resolve(process.argv[i + 1]);
    const state = slug ? getState(slug, { root }) : stateForRoot(root);
    results = [{ slug: state.slug, ...validate(root, { state, outRoot: root }) }];
  } else {
    results = validateStates({ slugs: slug ? [slug] : null });
  }
  let failed = 0;
  for (const r of results) {
    for (const w of r.warnings) console.warn(`warning (${r.slug}): ${w}`);
    for (const e of r.errors) console.error(`error (${r.slug}): ${e}`);
    failed += r.errors.length;
  }
  if (failed) {
    console.error(`\nData validation failed with ${failed} error(s).`);
    process.exit(1);
  }
  console.log(`Data validation ok: ${results.filter((r) => r.slug !== 'states.json').map((r) => r.slug).join(', ')}.`);
}
