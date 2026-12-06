// Shared helpers for the fetch scripts: arguments, files, curated data, the state's outline and the
// "never replace a good snapshot with one that breaks the build" guard. Every helper takes the state
// (states/registry.json through scripts/data/states.mjs); a fetch works on one state, Kerala by default.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, buildData, loadInputs, ownersBefore, stateForRoot } from '../../data/build-data.mjs';
import { getState, inBox, stateArg } from '../../data/states.mjs';
import { insideOutline, outlinePolygons } from '../../data/validate.mjs';

export { DEFAULT_ROOT, stateForRoot };

/** The state a root belongs to, or the state itself when one is given. */
const asState = (rootOrState) => (rootOrState && typeof rootOrState === 'object' ? rootOrState : stateForRoot(rootOrState ?? DEFAULT_ROOT));

/** True when the module at `metaUrl` is the script node was asked to run. */
export const isMain = (metaUrl) => !!process.argv[1] && resolve(process.argv[1]) === fileURLToPath(metaUrl);

/**
 * --state <slug> (default: the registry's default state, Kerala), --root <dir> (default: the state's root,
 * which is the repo for Kerala and states/goa for Goa) and --only slug,slug (limits animals, parks and towns).
 */
export function parseArgs(argv = process.argv.slice(2)) {
  const get = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null;
  };
  const only = get('--only');
  const rootArg = get('--root');
  const state = getState(stateArg(argv), rootArg ? { root: rootArg } : {});
  return {
    state,
    root: state.root,
    only: only ? new Set(only.split(',').map((s) => s.trim()).filter(Boolean)) : null,
    steps: get('--steps'),
  };
}

/** Today's date in UTC as YYYY-MM-DD. */
export const today = (now = new Date()) => now.toISOString().slice(0, 10);

export function readJson(file, fallback = null) {
  if (!existsSync(file)) return fallback;
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** Writes pretty JSON through a temporary file, so a crash never leaves half a file. */
export function writeJsonAtomic(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  renameSync(tmp, file);
}

export const sourcesDir = (root) => join(root, 'data', 'sources');

/**
 * The curated animals, parks and towns, read loosely: a file another task is still writing may be
 * invalid, and the fetch scripts only need a few fields from each.
 */
export function loadCurated(root, only = null, state = null) {
  const inputs = loadInputs(root, { state: state ?? stateForRoot(root) });
  const keep = (slug) => typeof slug === 'string' && (!only || only.has(slug));
  const val = (f) => (f && typeof f === 'object' ? f.value : undefined);
  const animals = inputs.animals
    .map(({ data }) => data)
    .filter((a) => a && keep(a.slug) && typeof a.scientific_name === 'string')
    .map((a) => ({
      slug: a.slug,
      scientific_name: a.scientific_name.trim(),
      wikidata_id: a.wikidata_id,
      common_name: val(a.common_name),
      risk_category: val(a.risk_category),
      risk_status: a.risk_category?.status,
      parks: Array.isArray(val(a.parks)) ? val(a.parks) : [],
    }));
  const parks = inputs.parks
    .map(({ data }) => data)
    .filter((p) => p && keep(p.slug))
    .map((p) => ({
      slug: p.slug,
      wikidata_id: p.wikidata_id,
      name: val(p.name),
      short_name: val(p.short_name),
      position: val(p.position),
      radius_km: val(p.radius_km),
    }));
  const towns = (inputs.towns?.towns ?? [])
    .filter((t) => t && keep(t.slug))
    .map((t) => ({ slug: t.slug, wikidata_id: t.wikidata_id, name: val(t.name), position: val(t.position) }));
  return { animals, parks, towns };
}

/**
 * Polygons of the state's outline, or null if no outline file exists.
 * @param {string | object} rootOrState a data root or a resolved state
 */
export function loadOutline(rootOrState) {
  const file = asState(rootOrState).outlineFile;
  if (!file || !existsSync(file)) return null;
  const polygons = outlinePolygons(JSON.parse(readFileSync(file, 'utf8')));
  return polygons.length ? polygons : null;
}

/**
 * Same rule as validate.mjs, so a position the fetch accepts also passes `check:data`. With no outline, the
 * state's loose box (its tile bounds) decides. `state` defaults to the registry's default state.
 * @param {any} polygons
 * @param {number} lon
 * @param {number} lat
 * @param {import('../../data/states.mjs').State | null} [state]
 */
export function inState(polygons, lon, lat, state = null) {
  if (!polygons) return inBox(state ?? getState(), lon, lat);
  return insideOutline(lon, lat, polygons);
}

/**
 * Runs the data build with a candidate snapshot in place of the current one and returns the
 * errors the candidate adds. An empty list means the snapshot is safe to write.
 * @param {string} root
 * @param {{ snapshots?: Record<string, unknown>, gbif?: unknown, photoExists?: (slug: string, size: number) => boolean }} candidate
 *   snapshots: file name in data/sources -> data; photoExists: where staged photos count as present
 */
export function newBuildErrors(root, candidate, state = null) {
  const st = state ?? stateForRoot(root);
  const owners = ownersBefore(st.slug);
  const before = buildData(loadInputs(root, { state: st, owners })).errors;
  const inputs = loadInputs(root, { state: st, owners });
  for (const [name, data] of Object.entries(candidate.snapshots ?? {})) {
    const file = `data/sources/${name}`;
    inputs.snapshots = [...inputs.snapshots.filter((s) => s.file !== file), { file, data }];
  }
  if ('gbif' in candidate) inputs.gbif = candidate.gbif;
  if (candidate.photoExists) inputs.photoExists = candidate.photoExists;
  const after = buildData(inputs).errors;
  const old = new Set(before);
  return after.filter((e) => !old.has(e));
}

/** Prints a readable "network is blocked" message and exits with code 2. */
export function exitUnreachable(error, what) {
  console.error(`\n${what}: ${error.message}.`);
  console.error('The network may be blocked here. Nothing in data/sources/ or public/photos/ was changed.');
  console.error('Run this where the network is open, for example in the Refresh data workflow.');
  process.exit(2);
}

/** Lower case, single spaces, plain hyphens: for comparing names, never for display. */
export function sameName(a, b) {
  const norm = (s) =>
    String(s ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[‐-―]/g, '-')
      .replace(/\s*-\s*/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/[.]$/, '')
      .trim();
  return norm(a) !== '' && norm(a) === norm(b);
}
