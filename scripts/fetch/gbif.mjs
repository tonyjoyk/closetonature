// Fetch step 3 of 4 (build plan T06): GBIF evidence that an animal is seen in a park.
// For each animal and each park: GBIF occurrence records since 2015 within the park's radius,
// leaving out records marked captive (degree of establishment captive or cultivated, or establishment
// means managed). Only records whose coordinate uncertainty is known and smaller than the park radius,
// and under 5 km, count as evidence: many records (iNaturalist's hidden coordinates for sensitive species)
// are uncertain by 30 km or more and cannot place an animal inside a park. Those are reported as
// "obscured", and records with no uncertainty value as "unknown precision"; neither confirms a link.
// Counts only are stored, in data/sources/gbif-evidence.json. Taxon matches and the parts of each count
// go to data/sources/gbif-report.json.
//
// Why every park and not only the curated ones: counts at parks the author did not list are suggestions
// for a person, listed in the report as "gbif_only". The build never publishes them as links. For the
// author's parks, the build's evidence ladder (scripts/data/evidence-ladder.mjs) counts GBIF_MIN_RECORDS or
// more precise records as one supporting (tier 3) source, counted once together with iNaturalist.
// The GbifEvidence schema accepts counts for any subset of parks.
//
// The species is matched by its scientific name, exactly; a fuzzy or higher-rank match is unresolved.
// An HTTP error on one count keeps the previous count for that animal and park. Losing the network
// stops the step and keeps the last snapshot.
// --listed-parks counts only the parks each animal's record lists. It is about five times faster and is
// meant for the light "More to spot" records, whose other parks were already counted when they were chosen
// (data/candidates/). Without it every park is counted, which also gives the "gbif_only" suggestions.
// The parks are the state's own (its park folder, states/registry.json); --state picks the state (default Kerala).
// Usage: node scripts/fetch/gbif.mjs [--state <slug>] [--root <dir>] [--only slug,slug] [--listed-parks]
import { join } from 'node:path';
import { GBIF_MIN_RECORDS, GBIF_SINCE, schemasFor } from '../data/schema.mjs';
import {
  exitUnreachable,
  isMain,
  loadCurated,
  newBuildErrors,
  parseArgs,
  readJson,
  sourcesDir,
  stateForRoot,
  today,
  writeJsonAtomic,
} from './lib/common.mjs';
import { NetworkError, createClient, ensureProxySupport } from './lib/http.mjs';

export const GBIF_API = 'https://api.gbif.org/v1';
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

/** Above this, a record cannot place an animal inside even a large park (coordinator, 5 Dec 2026). */
export const MAX_PRECISE_M = 5_000;

/** A record is park evidence only if its uncertainty is known and smaller than this. */
export const preciseLimitM = (radiusKm) => Math.min(MAX_PRECISE_M, Math.round(radiusKm * 1000));

/** Captive records are left out of every count. GBIF joins repeated values of one parameter with OR. */
export const CAPTIVE = Object.freeze([['degreeOfEstablishment', 'CAPTIVE'], ['degreeOfEstablishment', 'CULTIVATED']]);
export const MANAGED = Object.freeze([['establishmentMeans', 'MANAGED']]);

/** Parameters for the two precision bands. Records with no uncertainty value fall in neither. */
export function precisionParams(limitM) {
  return {
    precise: [['coordinateUncertaintyInMeters', `0,${limitM - 0.001}`]],
    obscured: [['coordinateUncertaintyInMeters', `${limitM},*`]],
  };
}

/**
 * Splits the records that are not captive into three counts:
 * precise (uncertainty known and under the limit: the only park evidence),
 * obscured (uncertainty known and at or over the limit, such as iNaturalist's hidden coordinates),
 * unknown_precision (no uncertainty value: everything else).
 */
export function splitPrecision({ all, precise, obscured }) {
  return { precise, obscured, unknown_precision: Math.max(0, all - precise - obscured) };
}

// ---------------------------------------------------------------- fetching

const url = (path, params) => `${GBIF_API}${path}?${new URLSearchParams(params)}`;

async function count(client, params) {
  const res = await client.json(url('/occurrence/search', params));
  if (!Number.isInteger(res?.count)) throw new Error('GBIF returned no count');
  return res.count;
}

/**
 * Counts for one taxon and park. Captive records are subtracted by inclusion and exclusion; the captive
 * sets are asked for again inside a band only when they are not empty overall.
 */
export async function countRecords(client, taxonKey, park, opts) {
  const base = baseParams(taxonKey, park, opts);
  const total = await count(client, base);
  const limitM = preciseLimitM(park.radius_km);
  if (total === 0) return { total: 0, captive: 0, managed: 0, precise: 0, obscured: 0, unknown_precision: 0, precise_limit_m: limitM, kept: 0 };
  const captive = await count(client, [...base, ...CAPTIVE]);
  const managed = await count(client, [...base, ...MANAGED]);
  const notCaptive = async (extra) => {
    const p = [...base, ...extra];
    let n = extra.length ? await count(client, p) : total;
    if (captive > 0) n -= await count(client, [...p, ...CAPTIVE]);
    if (managed > 0) n -= await count(client, [...p, ...MANAGED]);
    if (captive > 0 && managed > 0) n += await count(client, [...p, ...CAPTIVE, ...MANAGED]);
    return Math.max(0, n);
  };
  const bands = precisionParams(limitM);
  const all = await notCaptive([]);
  const split = splitPrecision({ all, precise: await notCaptive(bands.precise), obscured: await notCaptive(bands.obscured) });
  return { total, captive, managed, ...split, precise_limit_m: limitM, kept: split.precise };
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

export async function run({ root, only, client, listedParksOnly = false, state = null, log = console.log }) {
  const st = state ?? stateForRoot(root);
  const dir = sourcesDir(root);
  const curated = loadCurated(root, only, st);
  const allParks = loadCurated(root, null, st).parks; // every park, even with --only
  const parks = parkPositions(allParks, readJson(join(dir, 'wikidata.json')));
  const previous = readJson(join(dir, 'gbif-evidence.json'));
  const retrieved = today();

  const records = {};
  const report = { retrieved, since: GBIF_SINCE, max_precise_m: MAX_PRECISE_M, taxa: {}, counts: {}, gbif_only: {}, errors: [] };
  for (const a of curated.animals) {
    const match = readSpeciesMatch(await client.json(url('/species/match', { name: a.scientific_name, strict: 'true' })), a.scientific_name);
    report.taxa[a.slug] = { scientific_name: a.scientific_name, ...match };
    if (match.status !== 'resolved') continue;
    records[a.slug] = {};
    report.counts[a.slug] = {};
    for (const slug of st.parks) {
      if (listedParksOnly && !a.parks.includes(slug)) continue;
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
  const { root, only, state } = parseArgs();
  const dir = sourcesDir(root);
  const client = createClient({ minIntervalMs: { 'api.gbif.org': 300, default: 1000 }, log: console.log });
  let result;
  try {
    result = await run({ root, only, client, state, listedParksOnly: process.argv.includes('--listed-parks') });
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
  const parsed = schemasFor(state).GbifEvidence.safeParse(snapshot);
  if (!parsed.success) {
    console.error('The new GBIF snapshot does not match the schema; the old one was kept:');
    for (const i of parsed.error.issues) console.error(`  ${i.path.join('.')}: ${i.message}`);
    process.exit(1);
  }
  const added = newBuildErrors(root, { gbif: snapshot }, state);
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
