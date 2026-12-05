// Data validation (build plan section 5, `npm run check:data`). Run after build-data.mjs.
// Checks the curated inputs again, then the published files on disk:
// schema, links, limits of 5, photo licences, no URL on a draft, no scientific name in published
// display fields, pin count equals linked animals, published files up to date, parks and towns inside Kerala.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, buildData, loadInputs } from './build-data.mjs';
import { KeralaIndex, PublishedAnimal, Version } from './schema.mjs';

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
 * @param {string} root
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function validate(root = DEFAULT_ROOT) {
  const errors = [];
  const fresh = buildData(loadInputs(root));
  const warnings = [...fresh.warnings];
  errors.push(...fresh.errors);
  if (errors.length) return { errors, warnings };

  // Published files must exist and match a fresh build.
  const pub = join(root, 'data', 'published');
  const indexFile = join(pub, 'kerala.index.json');
  if (!existsSync(indexFile)) return { errors: [...errors, 'data/published/kerala.index.json is missing. Run npm run data:build.'], warnings };
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  const version = JSON.parse(readFileSync(join(pub, 'version.json'), 'utf8'));
  const ri = KeralaIndex.safeParse(index);
  if (!ri.success) errors.push(...ri.error.issues.map((i) => `kerala.index.json: ${i.path.join('.')}: ${i.message}`));
  const rv = Version.safeParse(version);
  if (!rv.success) errors.push(...rv.error.issues.map((i) => `version.json: ${i.path.join('.')}: ${i.message}`));
  if (index.dataVersion !== fresh.version.dataVersion) errors.push('data/published/ is out of date. Run npm run data:build.');

  const detailFiles = readdirSync(join(pub, 'animals')).filter((f) => f.endsWith('.json')).sort();
  const indexSlugs = index.animals.map((a) => a.slug).sort();
  if (JSON.stringify(detailFiles.map((f) => f.replace(/\.json$/, ''))) !== JSON.stringify(indexSlugs)) {
    errors.push('Animal detail files do not match the animals in kerala.index.json.');
  }

  const details = [];
  for (const f of detailFiles) {
    const d = JSON.parse(readFileSync(join(pub, 'animals', f), 'utf8'));
    const r = PublishedAnimal.safeParse(d);
    if (!r.success) errors.push(...r.error.issues.map((i) => `animals/${f}: ${i.path.join('.')}: ${i.message}`));
    details.push(d);
  }

  // No scientific name in any published display field (scope lock: none on screen).
  const sci = fresh.scientificNames.map((n) => n.toLowerCase());
  for (const [label, obj] of [['kerala.index.json', index], ...details.map((d) => [`animals/${d.slug}.json`, d])]) {
    for (const [path, s] of displayStrings(obj)) {
      const hit = sci.find((n) => s.toLowerCase().includes(n));
      if (hit) errors.push(`${label}: ${path} contains the scientific name "${hit}".`);
    }
  }

  // Pin count equals the number of animals linked to the park.
  for (const p of index.parks) {
    const linked = index.animals.filter((a) => a.parks.includes(p.slug)).length;
    if (p.count !== linked) errors.push(`kerala.index.json: park ${p.slug} has count ${p.count} but ${linked} linked animals.`);
  }

  // Index parks per animal equal detail parks per animal.
  for (const d of details) {
    const ia = index.animals.find((a) => a.slug === d.slug);
    if (ia && JSON.stringify(ia.parks) !== JSON.stringify(d.parks.map((l) => l.park))) {
      errors.push(`animals/${d.slug}.json: parks differ from kerala.index.json.`);
    }
  }

  // Parks and towns inside Kerala's outline.
  const outlineFile = [join(root, 'public', 'geo', 'kerala-outline.geojson'), join(root, 'docs', 'ideation', 'geo', 'kerala.json')].find(existsSync);
  if (!outlineFile) {
    warnings.push('No Kerala outline found; skipped the inside-Kerala check.');
  } else {
    const polygons = outlinePolygons(JSON.parse(readFileSync(outlineFile, 'utf8')));
    if (polygons.length === 0) warnings.push(`${outlineFile}: no polygons; skipped the inside-Kerala check.`);
    else {
      for (const p of index.parks) if (!insideOutline(p.lon, p.lat, polygons)) errors.push(`Park ${p.slug} (${p.lon}, ${p.lat}) is outside Kerala's outline.`);
      for (const t of index.towns) if (!insideOutline(t.lon, t.lat, polygons)) errors.push(`Town ${t.slug} (${t.lon}, ${t.lat}) is outside Kerala's outline.`);
    }
  }

  return { errors, warnings };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const root = i > 0 ? resolve(process.argv[i + 1]) : DEFAULT_ROOT;
  const { errors, warnings } = validate(root);
  for (const w of warnings) console.warn(`warning: ${w}`);
  for (const e of errors) console.error(`error: ${e}`);
  if (errors.length) {
    console.error(`\nData validation failed with ${errors.length} error(s).`);
    process.exit(1);
  }
  console.log('Data validation ok.');
}
