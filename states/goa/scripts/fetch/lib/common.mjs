// GOA COPY of scripts/fetch/lib/common.mjs (task G4). Changes from the Kerala original, and only these:
//  - DEFAULT_ROOT is states/goa, so the scripts read and write states/goa/data/ without --root.
//  - The state's settings come from states/goa/scripts/tiles/config/goa.json (name, outline path).
//  - loadOutline reads Goa's outline; inKerala is now inState.
//  - newBuildErrors cannot run the Kerala data build (its schema hard-codes Kerala's parks and bounding box),
//    so it checks the candidate snapshot with Goa checks instead (see goaCandidateErrors).
//  - sharedPhotosDir: photos of animals shared with Kerala are read from the repo's public/photos.
// Shared helpers for the fetch scripts: arguments, files, curated data, the state outline and the
// "never replace a good snapshot with one that breaks the build" guard.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadInputs } from '../../../../../scripts/data/build-data.mjs';
import { insideOutline, outlinePolygons } from '../../../../../scripts/data/validate.mjs';
import { PHOTO_LICENCE_PATTERN, PHOTO_SIZES, Photo } from '../../../../../scripts/data/schema.mjs';

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
export const DEFAULT_ROOT = join(REPO_ROOT, 'states', 'goa');
/** Photos of animals shared with Kerala live here, by slug (do not fetch them again). */
export const sharedPhotosDir = join(REPO_ROOT, 'public', 'photos');
export const keralaSourcesDir = join(REPO_ROOT, 'data', 'sources');

/** The state's settings: one small config file, reused from the tile pipeline. */
export const CONFIG_FILE = join(REPO_ROOT, 'states', 'goa', 'scripts', 'tiles', 'config', 'goa.json');
export const stateConfig = () => JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
/** Loose box around Goa (the same box G2 used for towns). The outline check is the strict one. */
export const STATE_BBOX = Object.freeze({ west: 73.6, south: 14.8, east: 74.4, north: 15.9 });

/** True when the module at `metaUrl` is the script node was asked to run. */
export const isMain = (metaUrl) => !!process.argv[1] && resolve(process.argv[1]) === fileURLToPath(metaUrl);

/** --root <dir> (defaults to the repo) and --only slug,slug (limits animals, parks and towns). */
export function parseArgs(argv = process.argv.slice(2)) {
  const get = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null;
  };
  const only = get('--only');
  return {
    root: resolve(get('--root') ?? DEFAULT_ROOT),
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
export function loadCurated(root, only = null) {
  const inputs = loadInputs(root);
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

/** Polygons of the state's outline, or null if no outline file exists. */
export function loadOutline(root) {
  const cfg = stateConfig();
  const file = [join(root, 'public', 'geo', cfg.outline_file), join(REPO_ROOT, cfg.outline_src)].find(existsSync);
  if (!file) return null;
  const polygons = outlinePolygons(JSON.parse(readFileSync(file, 'utf8')));
  return polygons.length ? polygons : null;
}

/** Same rule as validate.mjs, so a position the fetch accepts also passes `check:data`. */
export function inState(polygons, lon, lat) {
  if (!polygons) return lon >= STATE_BBOX.west && lon <= STATE_BBOX.east && lat >= STATE_BBOX.south && lat <= STATE_BBOX.north;
  return insideOutline(lon, lat, polygons);
}

/**
 * Goa version of the "would this snapshot break the build" guard. The Kerala data build cannot read Goa files
 * (its schema hard-codes Kerala's park slugs and bounding box), so this checks what the build would check for
 * the snapshots these scripts write: positions inside Goa's box, photo facts that match the Photo schema and
 * licence rule, no scientific name in a credit, and the three photo sizes present. Returns error strings.
 * @param {string} root
 * @param {{ snapshots?: Record<string, any>, photoExists?: (slug: string, size: number) => boolean }} candidate
 */
export function newBuildErrors(root, candidate) {
  const errors = [];
  const names = loadCurated(root).animals.map((a) => a.scientific_name.toLowerCase());
  for (const [file, snap] of Object.entries(candidate.snapshots ?? {})) {
    for (const kind of ['parks', 'towns']) {
      for (const [slug, e] of Object.entries(snap[kind] ?? {})) {
        const pos = e.position?.value;
        if (pos && !(pos.lon >= STATE_BBOX.west && pos.lon <= STATE_BBOX.east && pos.lat >= STATE_BBOX.south && pos.lat <= STATE_BBOX.north)) errors.push(`${file}: ${kind}.${slug}: position is outside Goa's box`);
      }
    }
    for (const [slug, e] of Object.entries(snap.animals ?? {})) {
      if (!e.photo) continue;
      const r = Photo.safeParse(e.photo.value);
      if (!r.success) errors.push(...r.error.issues.map((i) => `${file}: animals.${slug}.photo: ${i.path.join('.')}: ${i.message}`));
      if (!PHOTO_LICENCE_PATTERN.test(e.photo.value?.licence ?? '')) errors.push(`${file}: animals.${slug}.photo: licence not accepted`);
      const credit = `${e.photo.value?.author ?? ''} ${e.photo.value?.credit_short ?? ''}`.toLowerCase();
      if (names.some((n) => credit.includes(n))) errors.push(`${file}: animals.${slug}.photo: credit contains a scientific name`);
      if (/@/.test(credit)) errors.push(`${file}: animals.${slug}.photo: credit contains an email address`);
      if (candidate.photoExists) for (const size of PHOTO_SIZES) if (!candidate.photoExists(slug, size)) errors.push(`${file}: animals.${slug}.photo: ${slug}-${size}.webp is missing`);
    }
  }
  return errors;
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
