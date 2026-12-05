// Fetch step 3 of 4 (build plan T06): GBIF evidence that an animal is seen in a park.
// For each animal and each of the 16 parks: the number of GBIF occurrence records since 2015 within
// the park's radius, leaving out records marked captive (degree of establishment captive or cultivated,
// or establishment means managed) and records with a coordinate uncertainty above 10 km.
// Counts only are stored, in data/sources/gbif-evidence.json. Taxon matches and the parts of each count
// go to data/sources/gbif-report.json.
//
// Why every park and not only the curated ones: the GbifEvidence schema keys each animal's counts by the
// park enum, and in Zod 4 a record keyed by an enum needs every key. Writing 0 for a park we did not count
// would be false, so every park is counted. The build then also publishes a park the author did not list
// when GBIF has 3 or more records there (plan 2.4, rule b); the report lists those as "gbif_only".
//
// The species is matched by its scientific name, exactly; a fuzzy or higher-rank match is unresolved.
// An HTTP error on one count keeps the previous count for that animal and park. Losing the network
// stops the step and keeps the last snapshot.
// Usage: node scripts/fetch/gbif.mjs [--root <dir>] [--only slug,slug]
import { join } from 'node:path';
import { GBIF_MIN_RECORDS, GBIF_SINCE, GbifEvidence, PARK_SLUGS } from '../data/schema.mjs';
import {
  exitUnreachable,
  isMain,
  loadCurated,
  newBuildErrors,
  parseArgs,
  readJson,
  sourcesDir,
  today,
  writeJsonAtomic,
} from './lib/common.mjs';
import { NetworkError, createClient, ensureProxySupport } from './lib/http.mjs';

export const GBIF_API = 'https://api.gbif.org/v1';
export const MAX_UNCERTAINTY_M = 10_000;
const ACCEPTED_RANKS = ['SPECIES', 'SUBSPECIES'];

// ---------------------------------------------------------------- parsing

/**
 * GBIF species match -> the taxon key to count, or why there is none. Only an exact match at species or
 * subspecies rank counts; a synonym is followed to its accepted name.
 */
export function readSpeciesMatch(json, scientificName) {
  if (!json || json.matchType !== 'EXACT') return { status: 'unresolved', reason: `GBIF has no exact match for "${scientificName}" (match type ${json?.matchType ?? 'none'})` };
  if (!ACCEPTED_RANKS.includes(json.rank)) return { status: 'unresolved', reason: `GBIF matched "${scientificName}" at rank ${json.rank}` };
  const key = json.status === 'SYNONYM' || json.synonym === true ? json.acceptedUsageKey : json.usageKey;
  if (!Number.isInteger(key)) return { status: 'unresolved', reason: `GBIF gave no usable taxon key for "${scientificName}"` };
  return { status: 'resolved', key, name: json.canonicalName ?? json.scientificName ?? scientificName, rank: json.rank, matchStatus: json.status };
}

/** Query parameters shared by every count for one animal and park. */
export function baseParams(taxonKey, park, { since = GBIF_SINCE, until = new Date().getUTCFullYear() } = {}) {
  return [
    ['taxonKey', String(taxonKey)],
    ['geoDistance', `${park.lat},${park.lon},${park.radius_km}km`],
    ['year', `${since},${until}`],
    ['hasCoordinate', 'true'],
    ['hasGeospatialIssue', 'false'],
    ['occurrenceStatus', 'PRESENT'],
    ['limit', '0'],
  ];
}

/** The three sets of records to leave out. GBIF joins repeated values of one parameter with OR. */
export const EXCLUDE = Object.freeze({
  captive: [['degreeOfEstablishment', 'CAPTIVE'], ['degreeOfEstablishment', 'CULTIVATED']],
  managed: [['establishmentMeans', 'MANAGED']],
  uncertain: [['coordinateUncertaintyInMeters', `${MAX_UNCERTAINTY_M + 0.001},*`]],
});

/**
 * Kept = total minus the union of the left-out sets, by inclusion and exclusion.
 * `counts` maps a "+"-joined, sorted list of set names to the count of records in all of them.
 */
export function keptCount(total, counts) {
  const names = Object.keys(EXCLUDE);
  let excluded = 0;
  for (let mask = 1; mask < 1 << names.length; mask++) {
    const combo = names.filter((_, i) => mask & (1 << i));
    const c = counts[combo.join('+')] ?? 0;
    excluded += combo.length % 2 === 1 ? c : -c;
  }
  return Math.max(0, total - excluded);
}

/** Which combinations need a request, given the single-set counts (any set with 0 makes its combos 0). */
export function combosToAsk(singles) {
  const names = Object.keys(EXCLUDE).filter((n) => (singles[n] ?? 0) > 0);
  const out = [];
  for (let mask = 1; mask < 1 << names.length; mask++) {
    const combo = names.filter((_, i) => mask & (1 << i));
    if (combo.length > 1) out.push(combo);
  }
  return out;
}

// ---------------------------------------------------------------- fetching

const url = (path, params) => `${GBIF_API}${path}?${new URLSearchParams(params)}`;

async function count(client, params) {
  const res = await client.json(url('/occurrence/search', params));
  if (!Number.isInteger(res?.count)) throw new Error('GBIF returned no count');
  return res.count;
}

/** Counts for one taxon and park: the total, each left-out set, and what is kept. */
export async function countRecords(client, taxonKey, park, opts) {
  const base = baseParams(taxonKey, park, opts);
  const total = await count(client, base);
  const parts = {};
  if (total > 0) {
    for (const [name, extra] of Object.entries(EXCLUDE)) parts[name] = await count(client, [...base, ...extra]);
    for (const combo of combosToAsk(parts)) parts[combo.join('+')] = await count(client, [...base, ...combo.flatMap((n) => EXCLUDE[n])]);
  }
  return { total, ...parts, kept: keptCount(total, parts) };
}

/** Park positions as the build will publish them: a sourced Wikidata position if there is one, else curated. */
export function parkPositions(curatedParks, wikidataSnapshot) {
  const out = new Map();
  for (const p of curatedParks) {
    const src = wikidataSnapshot?.parks?.[p.slug]?.position?.value;
    const pos = src ?? p.position;
    if (pos && typeof pos.lon === 'number' && typeof pos.lat === 'number' && typeof p.radius_km === 'number') {
      out.set(p.slug, { lon: pos.lon, lat: pos.lat, radius_km: p.radius_km, from: src ? 'wikidata' : 'curated' });
    }
  }
  return out;
}

export async function run({ root, only, client, log = console.log }) {
  const dir = sourcesDir(root);
  const curated = loadCurated(root, only);
  const allParks = loadCurated(root).parks; // every park, even with --only
  const parks = parkPositions(allParks, readJson(join(dir, 'wikidata.json')));
  const previous = readJson(join(dir, 'gbif-evidence.json'));
  const retrieved = today();

  const records = {};
  const report = { retrieved, since: GBIF_SINCE, max_uncertainty_m: MAX_UNCERTAINTY_M, taxa: {}, counts: {}, gbif_only: {}, errors: [] };
  for (const a of curated.animals) {
    const match = readSpeciesMatch(await client.json(url('/species/match', { name: a.scientific_name, strict: 'true' })), a.scientific_name);
    report.taxa[a.slug] = { scientific_name: a.scientific_name, ...match };
    if (match.status !== 'resolved') continue;
    records[a.slug] = {};
    report.counts[a.slug] = {};
    for (const slug of PARK_SLUGS) {
      const park = parks.get(slug);
      if (!park) {
        report.errors.push(`${a.slug}: park "${slug}" has no curated file with a position and radius; not counted.`);
        continue;
      }
      try {
        const c = await countRecords(client, match.key, park);
        records[a.slug][slug] = c.kept;
        report.counts[a.slug][slug] = { ...c, curated: a.parks.includes(slug), position_from: park.from, radius_km: park.radius_km };
      } catch (e) {
        if (e instanceof NetworkError) throw e; // the host went away: stop and keep the last snapshot
        const prev = previous?.records?.[a.slug]?.[slug];
        report.errors.push(`${a.slug} in ${slug}: ${e.message}${prev !== undefined ? '; kept the previous count' : ''}.`);
        if (prev !== undefined) records[a.slug][slug] = prev;
      }
    }
    const gbifOnly = Object.entries(records[a.slug]).filter(([p, n]) => !a.parks.includes(p) && n >= GBIF_MIN_RECORDS).map(([p]) => p);
    if (gbifOnly.length) report.gbif_only[a.slug] = gbifOnly;
    log(`  ${a.slug}: ${a.parks.map((p) => `${p} ${records[a.slug][p] ?? '-'}`).join(', ') || 'no curated parks'}${gbifOnly.length ? `; also ${gbifOnly.join(', ')}` : ''}`);
  }

  const snapshot = {
    source: 'GBIF.org',
    retrieved,
    licence: 'Counts of occurrence records only. The records are CC0, CC BY or CC BY-NC.',
    citation: `GBIF.org (${retrieved}) GBIF Occurrence Search https://www.gbif.org/occurrence/search`,
    since: GBIF_SINCE,
    records,
  };
  return { snapshot, report };
}

if (isMain(import.meta.url)) {
  ensureProxySupport();
  const { root, only } = parseArgs();
  const dir = sourcesDir(root);
  const client = createClient({ minIntervalMs: { 'api.gbif.org': 300, default: 1000 }, log: console.log });
  let result;
  try {
    result = await run({ root, only, client });
  } catch (e) {
    if (e instanceof NetworkError) exitUnreachable(e, 'GBIF step stopped');
    console.error(`GBIF step failed: ${e.message}. Nothing in data/sources/ was changed.`);
    process.exit(1);
  }
  let { snapshot, report } = result;
  const prev = readJson(join(dir, 'gbif-evidence.json'));
  if (only && prev) {
    snapshot = { ...snapshot, records: { ...prev.records, ...snapshot.records } };
    for (const slug of only) if (!(slug in result.snapshot.records)) delete snapshot.records[slug];
    const prevReport = readJson(join(dir, 'gbif-report.json'));
    report = { ...report, taxa: { ...(prevReport?.taxa ?? {}), ...report.taxa }, counts: { ...(prevReport?.counts ?? {}), ...report.counts } };
  }
  const parsed = GbifEvidence.safeParse(snapshot);
  if (!parsed.success) {
    console.error('The new GBIF snapshot does not match the schema; the old one was kept:');
    for (const i of parsed.error.issues) console.error(`  ${i.path.join('.')}: ${i.message}`);
    process.exit(1);
  }
  const added = newBuildErrors(root, { gbif: snapshot });
  if (added.length) {
    console.error('The new GBIF snapshot would break the data build; the old one was kept:');
    for (const e of added) console.error(`  ${e}`);
    process.exit(1);
  }
  writeJsonAtomic(join(dir, 'gbif-evidence.json'), snapshot);
  writeJsonAtomic(join(dir, 'gbif-report.json'), report);
  const taxa = Object.values(result.report.taxa);
  const pairs = Object.values(result.report.counts).flatMap((r) => Object.values(r)).filter((c) => c.curated).map((c) => c.kept);
  console.log(
    `GBIF: ${taxa.filter((t) => t.status === 'resolved').length} of ${taxa.length} species matched; ${pairs.length} curated animal-park pairs, ` +
      `${pairs.filter((n) => n >= 20).length} with 20 or more records, ${pairs.filter((n) => n >= 3 && n < 20).length} with 3 to 19. ${client.requests} requests.`,
  );
  for (const [slug, t] of Object.entries(result.report.taxa)) if (t.status !== 'resolved') console.log(`  unresolved ${slug}: ${t.reason}`);
  for (const [slug, ps] of Object.entries(result.report.gbif_only)) console.log(`  ${slug}: 3 or more records in parks the author did not list: ${ps.join(', ')}`);
  for (const e of result.report.errors) console.log(`  ${e}`);
  console.log('Wrote data/sources/gbif-evidence.json and gbif-report.json.');
}
