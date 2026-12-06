// Fetch step (E1, 6 Dec 2026): eBird checklist counts as evidence that a bird lives in a park.
// For each park: the eBird hotspots named for the park (the park file's `ebird_hotspots`) that lie within the
// park's radius or EBIRD.hotspotMinKm of its point, whichever is larger; the most recent checklists there (at
// most EBIRD.maxChecklists, from the last EBIRD.years years); and for each curated bird, how many of those
// checklists include it and how many different observers made them.
//
// What is stored (data/sources/ebird-evidence.json): counts, dates, and each hotspot's public id, name and
// position. Never an observer's name, a checklist id or a finer place: names are counted in memory and
// dropped. What the build does with it: scripts/data/evidence-ladder.mjs (ebirdSource), for the parks the
// record's author listed only. Counts at other parks are suggestions for a person (ebird-report.json).
//
// Terms (owner confirmed, 6 Dec 2026): non-commercial, credited, counts only, no republished lists.
// The API key is never in the repo or the environment: in the sandbox the network proxy adds it to requests
// to api.ebird.org. This script sends no key header. Elsewhere (GitHub Actions) a key would have to be added
// by the workflow; see the E1 report.
//
// Sparing the API: one request at a time, at least 5 seconds apart. A park whose chosen hotspots are the
// same as in the previous snapshot, read less than EBIRD.reuseDays days ago, keeps its counts and costs only
// the hotspot lookup. On 401, 403 or 429 the script waits 60 seconds and tries once more; refused again, it
// stops and writes nothing, so the previous snapshot stays. It never retries in another guise.
//
// Usage: node scripts/fetch/ebird.mjs [--state <slug>] [--root <dir>] [--only park,park] [--import <scratch.json>]
//   --only    read only these parks; the others keep their previous counts
//   --import  one-off: convert the scratch snapshot of 6 Dec 2026 (all states in one file) into this state's
//             snapshot, with no network request. Hotspot positions are left empty for the next run to fill.
import { join } from 'node:path';
import { buildData, loadInputs, ownersBefore } from '../data/build-data.mjs';
import { ebirdSource } from '../data/evidence-ladder.mjs';
import { EBIRD, LADDER, schemasFor } from '../data/schema.mjs';
import { exitUnreachable, isMain, parseArgs, readJson, sourcesDir, today, writeJsonAtomic } from './lib/common.mjs';
import { HttpError, NetworkError, createClient, ensureProxySupport } from './lib/http.mjs';
import { parkPositions } from './gbif.mjs';

export const EBIRD_API = 'https://api.ebird.org/v2';
export const EBIRD_GAP_MS = 5_000;
export const REFUSAL_WAIT_MS = 60_000;
export const MAX_HOTSPOTS = 4;
const REFUSED = new Set([401, 403, 429]);

export const SNAPSHOT_META = Object.freeze({
  source: 'eBird',
  licence: 'Counts of checklists only, under the eBird API terms of use: non-commercial, credited, no lists republished.',
  url: 'https://ebird.org',
});
/** The credit line eBird asks for, with the date read. */
export const citation = (date) =>
  `eBird. An online database of bird distribution and abundance. eBird, Cornell Lab of Ornithology, Ithaca, New York. Available: https://www.ebird.org. (Accessed: ${date}).`;

/** Hotspot names that say they are not in the park. */
const NOT_THE_PARK = [/tamil nadu side/i, /karnataka side/i, /^outside\b/i];

// ---------------------------------------------------------------- pure parts

/** For comparing English names: case, hyphens and spaces ignored ("White-bellied Sea-Eagle" = "White-bellied sea eagle"). */
export const normName = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\s\-‐-―'’]+/g, '');

/**
 * Matches the curated birds to eBird's taxonomy: by scientific name (species rows), else by English name.
 * A subspecies group or form reported on a checklist counts for its species (`reportAs`).
 * @param {{ slug: string, scientific_name: string, common_name?: string }[]} birds
 * @param {{ speciesCode: string, sciName: string, comName: string, category: string, reportAs?: string }[]} taxonomy
 */
export function matchTaxa(birds, taxonomy) {
  const species = taxonomy.filter((t) => t.category === 'species');
  const bySci = new Map(species.map((t) => [t.sciName.toLowerCase(), t]));
  const byCom = new Map(species.map((t) => [normName(t.comName), t]));
  /** @type {Record<string, { code: string, ebird_name: string, matched_by: string }>} */
  const matches = {};
  /** @type {{ slug: string, scientific_name: string, common_name: string | null }[]} */
  const unmatched = [];
  /** @type {Map<string, string>} */
  const codeToSlug = new Map();
  for (const b of birds) {
    const sci = bySci.get(String(b.scientific_name).trim().toLowerCase());
    const t = sci ?? byCom.get(normName(b.common_name));
    if (!t) {
      unmatched.push({ slug: b.slug, scientific_name: b.scientific_name, common_name: b.common_name ?? null });
      continue;
    }
    matches[b.slug] = { code: t.speciesCode, ebird_name: t.comName, matched_by: sci ? 'scientific name' : 'English name' };
    codeToSlug.set(t.speciesCode, b.slug);
  }
  for (const t of taxonomy) if (t.reportAs && codeToSlug.has(t.reportAs)) codeToSlug.set(t.speciesCode, codeToSlug.get(t.reportAs));
  return { matches, unmatched, codeToSlug };
}

/** Great-circle distance in km. */
export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** How far from the park's point a hotspot may lie: the park's radius or EBIRD.hotspotMinKm, whichever is larger. */
export const hotspotLimitKm = (radiusKm) => Math.max(radiusKm ?? 0, EBIRD.hotspotMinKm);

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * The park's own hotspots from the hotspots near it. A hotspot counts when its name contains one of the
 * aliases (case ignored), or an alias is its id; when its name does not say it lies outside the park or on a
 * neighbouring state's side; and when it lies within hotspotLimitKm. At most MAX_HOTSPOTS, by species count.
 * @param {{ locId: string, locName: string, lat: number, lng: number, numSpeciesAllTime?: number }[]} near
 * @param {{ lat: number, lon: number, radius_km: number }} park
 * @param {string[]} aliases
 */
export function pickHotspots(near, park, aliases) {
  const limit = hotspotLimitKm(park.radius_km);
  const lower = aliases.map((a) => a.toLowerCase());
  const chosen = [];
  const left = [];
  for (const h of near ?? []) {
    const name = String(h.locName ?? '');
    const named = lower.some((a) => a === String(h.locId).toLowerCase() || (!/^l\d+$/.test(a) && name.toLowerCase().includes(a)));
    if (!named) continue;
    const km = typeof h.lat === 'number' && typeof h.lng === 'number' ? round2(distanceKm(park, { lat: h.lat, lon: h.lng })) : null;
    const row = { id: h.locId, name, lat: h.lat ?? null, lon: h.lng ?? null, km, species_all_time: h.numSpeciesAllTime ?? null };
    if (NOT_THE_PARK.some((re) => re.test(name))) left.push({ ...row, reason: 'its name says it is outside the park' });
    else if (km === null) left.push({ ...row, reason: 'no position' });
    else if (km > limit) left.push({ ...row, reason: `${km} km from the park's point, more than ${limit} km` });
    else chosen.push(row);
  }
  chosen.sort((a, b) => (b.species_all_time ?? 0) - (a.species_all_time ?? 0) || a.km - b.km || a.id.localeCompare(b.id));
  for (const h of chosen.slice(MAX_HOTSPOTS)) left.push({ ...h, reason: `more than ${MAX_HOTSPOTS} hotspots; fewer species` });
  return { chosen: chosen.slice(0, MAX_HOTSPOTS), left, limit_km: limit };
}

const ids = (hs) => (hs ?? []).map((h) => h.id).sort().join(',');
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** True when a park's previous counts can be kept: the same hotspots, read less than EBIRD.reuseDays ago. */
export function canReuse(prev, chosen, date) {
  if (!prev || !chosen.length || ids(prev.hotspots) !== ids(chosen)) return false;
  return daysBetween(prev.read_on, date) < EBIRD.reuseDays;
}

/** A checklist's date as YYYY-MM-DD, or null. */
export function checklistDate(c) {
  const iso = /^\d{4}-\d{2}-\d{2}/.exec(String(c?.isoObsDate ?? ''));
  if (iso) return iso[0];
  const t = Date.parse(String(c?.obsDt ?? ''));
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null;
}

/**
 * The most recent checklists across the park's hotspots, from the last `years` years, newest first, at
 * most `max`. Each keeps only what the count needs: its id (to read it, never stored), date and observer
 * (in memory only).
 * @param {any[][]} feeds @param {string} date @param {number} [max] @param {number} [years]
 */
export function recentChecklists(feeds, date, max = EBIRD.maxChecklists, years = EBIRD.years) {
  const cutoff = `${Number(date.slice(0, 4)) - years}${date.slice(4)}`;
  const seen = new Set();
  const out = [];
  for (const c of feeds.flat()) {
    const d = checklistDate(c);
    if (!c?.subId || !d || d < cutoff || seen.has(c.subId)) continue;
    seen.add(c.subId);
    out.push({ subId: c.subId, date: d, who: c.userDisplayName ?? c.subId });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.subId.localeCompare(b.subId))).slice(0, max);
}

/**
 * Counts for one park from the checklists read: per bird, how many checklists include it and how many
 * different observers made those. Observer names stay in this function.
 * @param {{ date: string, who: string, obs: { speciesCode: string }[] | null }[]} read
 * @param {Map<string, string>} codeToSlug
 */
export function tally(read, codeToSlug) {
  const everyone = new Set();
  const per = new Map();
  let checklists = 0;
  let from = null;
  let to = null;
  for (const c of read) {
    if (!Array.isArray(c.obs)) continue;
    checklists += 1;
    everyone.add(c.who);
    if (!from || c.date < from) from = c.date;
    if (!to || c.date > to) to = c.date;
    const slugs = new Set(c.obs.map((o) => codeToSlug.get(o?.speciesCode)).filter(Boolean));
    for (const slug of slugs) {
      const e = per.get(slug) ?? { checklists: 0, who: new Set(), latest: c.date };
      e.checklists += 1;
      e.who.add(c.who);
      if (c.date > e.latest) e.latest = c.date;
      per.set(slug, e);
    }
  }
  const birds = {};
  for (const slug of [...per.keys()].sort()) {
    const e = per.get(slug);
    birds[slug] = { checklists: e.checklists, observers: e.who.size, latest: e.latest };
  }
  return { checklists, observers: everyone.size, from, to, birds };
}

/**
 * Birds counted at parks their record does not list: suggestions for a person, never published links.
 * @param {any} snapshot @param {{ slug: string, parks: string[] }[]} birds @param {number} year
 */
export function suggestions(snapshot, birds, year) {
  const out = {};
  for (const b of birds) {
    for (const [park, p] of Object.entries(snapshot.parks ?? {})) {
      if (b.parks.includes(park)) continue;
      const s = ebirdSource(p.birds[b.slug], p, snapshot, year);
      if (!s) continue;
      (out[b.slug] ??= []).push({ park, tier: s.tier, checklists: s.records, observers: s.observers, sampled: s.sampled });
    }
  }
  return out;
}

/**
 * One-off: the scratch snapshot of 6 Dec 2026 (all states in one file, `states.<state>.parks`) as this state's
 * snapshot. Birds on no sampled checklist are dropped (an all-time list does not count). Parks in `leaveOut`
 * (Kumarakom: its scratch hotspot set took village hotspots) are not imported.
 * @param {any} scratch @param {string} stateSlug @param {{ leaveOut?: string[] }} [opts]
 * @returns {{ snapshot: any, notes: string[], taxa: any, unmatched: any[] }}
 */
export function importScratch(scratch, stateSlug, { leaveOut = [] } = {}) {
  const st = scratch?.states?.[stateSlug];
  if (!st) throw new Error(`the scratch snapshot has no state "${stateSlug}"`);
  const parks = {};
  const notes = [];
  for (const [slug, p] of Object.entries(st.parks ?? {})) {
    if (!p.done) {
      notes.push(`${slug}: not finished in the scratch run; not imported.`);
      continue;
    }
    if (leaveOut.includes(slug)) {
      notes.push(`${slug}: left out; its scratch hotspots are not the park's own.`);
      continue;
    }
    if (!p.hotspots?.length) {
      notes.push(`${slug}: no hotspot named for the park; not imported.`);
      continue;
    }
    const birds = {};
    for (const [b, c] of Object.entries(p.species ?? {}).sort(([x], [y]) => x.localeCompare(y))) {
      if (c.checklists >= 1) birds[b] = { checklists: c.checklists, observers: c.observers, latest: c.latest };
    }
    parks[slug] = {
      read_on: scratch.retrieved,
      hotspots: p.hotspots.map((h) => ({ id: h.id, name: h.name, lat: null, lon: null, km: null, species_all_time: h.species_all_time ?? null })),
      checklists: p.checklists,
      observers: p.observers,
      from: p.from,
      to: p.to,
      birds,
    };
    if (p.checklists > EBIRD.maxChecklists) notes.push(`${slug}: ${p.checklists} checklists read (the scratch run read up to 120 for its first parks); kept as read.`);
  }
  const snapshot = {
    ...SNAPSHOT_META,
    retrieved: scratch.retrieved,
    citation: citation(scratch.retrieved),
    years: scratch.years ?? EBIRD.years,
    max_checklists: EBIRD.maxChecklists,
    parks,
  };
  return { snapshot, notes, taxa: st.birds ?? {}, unmatched: st.unmatched ?? [] };
}

// ---------------------------------------------------------------- fetching

export class RefusedError extends Error {
  constructor(status, path) {
    super(`eBird refused the request twice (HTTP ${status} on ${path})`);
    this.name = 'RefusedError';
    this.status = status;
    this.path = path;
  }
}

/**
 * One GET to the eBird API through the shared client (which spaces requests). 404 gives null. On 401, 403
 * or 429: wait REFUSAL_WAIT_MS, try once more, then throw RefusedError. No key header is ever sent.
 */
export async function ebirdGet(client, path, { sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} } = {}) {
  const url = `${EBIRD_API}${path}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await client.raw(url, { accept: 'application/json' });
    if (res.ok) return res.json();
    await res.body?.cancel?.().catch(() => {});
    if (res.status === 404) return null;
    if (REFUSED.has(res.status)) {
      if (attempt === 0) {
        log(`  HTTP ${res.status} on ${path}; waiting ${REFUSAL_WAIT_MS / 1000} s, one more try`);
        await sleep(REFUSAL_WAIT_MS);
        continue;
      }
      throw new RefusedError(res.status, path);
    }
    throw new HttpError(url, res.status);
  }
  return null;
}

/** The curated birds of the state, with their parks and the parks' hotspot names. */
export function loadBirdsAndParks(root, state) {
  const inputs = loadInputs(root, { state });
  const val = (f) => (f && typeof f === 'object' ? f.value : undefined);
  const birds = inputs.animals
    .map(({ data }) => data)
    .filter((a) => a?.group === 'birds' && typeof a.slug === 'string' && typeof a.scientific_name === 'string')
    .map((a) => ({ slug: a.slug, scientific_name: a.scientific_name, common_name: val(a.common_name), parks: Array.isArray(val(a.parks)) ? val(a.parks) : [] }));
  const aliases = new Map(inputs.parks.map(({ data }) => [data?.slug, Array.isArray(data?.ebird_hotspots) ? data.ebird_hotspots : []]));
  const curatedParks = inputs.parks.map(({ data }) => ({ slug: data?.slug, position: val(data?.position), radius_km: val(data?.radius_km) }));
  return { birds, aliases, curatedParks };
}

/**
 * Reads eBird for the state. Throws RefusedError or NetworkError to stop the run (the caller then writes
 * nothing). Returns the new snapshot and the report.
 * @param {{ root: string, state: any, only?: Set<string> | null, client: any, previous?: any,
 *   now?: Date, sleep?: (ms: number) => Promise<void>, log?: (msg: string) => void }} p
 * @returns {Promise<{ snapshot: any, report: any }>}
 */
export async function run({ root, state, only = null, client, previous = null, now = new Date(), sleep, log = console.log }) {
  const date = today(now);
  const year = now.getUTCFullYear();
  const { birds, aliases, curatedParks } = loadBirdsAndParks(root, state);
  const positions = parkPositions(curatedParks, readJson(join(sourcesDir(root), 'wikidata.json')));
  const get = (path) => ebirdGet(client, path, { sleep, log });

  const taxonomy = (await get('/ref/taxonomy/ebird?fmt=json&cat=species,issf,form')) ?? [];
  const { matches, unmatched, codeToSlug } = matchTaxa(birds, taxonomy);
  log(`${state.slug}: ${Object.keys(matches).length} of ${birds.length} birds matched to eBird's taxonomy${unmatched.length ? `; unmatched ${unmatched.map((u) => u.slug).join(', ')}` : ''}`);

  const report = { retrieved: date, state: state.slug, taxa: matches, unmatched, parks: {}, suggestions: {}, errors: [], requests: 0, refused: null, imported: null };
  const parks = {};
  for (const slug of state.parks) {
    const prev = previous?.parks?.[slug] ?? null;
    if (only && !only.has(slug)) {
      if (prev) parks[slug] = prev;
      report.parks[slug] = { action: prev ? 'kept-previous (not in --only)' : 'not read (not in --only)' };
      continue;
    }
    const park = positions.get(slug);
    const names = aliases.get(slug) ?? [];
    if (!park || names.length === 0) {
      report.parks[slug] = { action: 'none', why: !park ? 'the park has no position and radius' : 'the park file names no eBird hotspot (ebird_hotspots)' };
      continue;
    }
    const limit = hotspotLimitKm(park.radius_km);
    let near;
    try {
      near = (await get(`/ref/hotspot/geo?lat=${park.lat}&lng=${park.lon}&dist=${Math.ceil(limit) + 1}&fmt=json`)) ?? [];
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      report.errors.push(`${slug}: hotspot lookup failed (${e.message})${prev ? '; kept the previous counts' : ''}.`);
      if (prev) parks[slug] = prev;
      report.parks[slug] = { action: prev ? 'kept-previous (lookup failed)' : 'none (lookup failed)' };
      continue;
    }
    const { chosen, left, limit_km } = pickHotspots(near, park, names);
    const entry = { limit_km, hotspots: chosen, left_out: left };
    if (chosen.length === 0) {
      report.parks[slug] = { ...entry, action: 'none', why: 'no hotspot named for the park within the distance' };
      log(`  ${slug}: no hotspot named for the park within ${limit_km} km`);
      continue;
    }
    if (canReuse(prev, chosen, date)) {
      parks[slug] = { ...prev, hotspots: chosen };
      report.parks[slug] = { ...entry, action: 'reused', read_on: prev.read_on, checklists: prev.checklists, observers: prev.observers };
      log(`  ${slug}: same hotspots as on ${prev.read_on}; counts kept (${prev.checklists} checklists)`);
      continue;
    }
    const feeds = [];
    for (const h of chosen) feeds.push((await get(`/product/lists/${h.id}?maxResults=200`)) ?? []);
    const recent = recentChecklists(feeds, date);
    const read = [];
    for (const c of recent) {
      try {
        const view = await get(`/product/checklist/view/${c.subId}`);
        read.push({ date: c.date, who: c.who, obs: Array.isArray(view?.obs) ? view.obs : null });
      } catch (e) {
        if (!(e instanceof HttpError)) throw e;
        report.errors.push(`${slug}: one checklist could not be read (HTTP ${e.status}); left out of the count.`);
      }
    }
    const counts = tally(read, codeToSlug);
    if (counts.checklists === 0) {
      report.parks[slug] = { ...entry, action: 'none', why: 'no checklist from the last 10 years at these hotspots' };
      continue;
    }
    parks[slug] = { read_on: date, hotspots: chosen, ...counts };
    report.parks[slug] = { ...entry, action: 'fetched', checklists: counts.checklists, observers: counts.observers };
    log(`  ${slug}: ${chosen.map((h) => `${h.name} (${h.km} km)`).join(' | ')}; ${counts.checklists} checklists, ${counts.observers} observers, ${Object.keys(counts.birds).length} curated birds`);
  }
  const snapshot = { ...SNAPSHOT_META, retrieved: date, citation: citation(date), years: EBIRD.years, max_checklists: EBIRD.maxChecklists, parks };
  report.suggestions = suggestions(snapshot, birds, year);
  report.requests = client.requests;
  return { snapshot, report };
}

/** Errors the candidate snapshot adds to the data build (an empty list means it is safe to write). */
export function newEbirdBuildErrors(root, state, candidate) {
  const owners = ownersBefore(state.slug);
  const before = new Set(buildData(loadInputs(root, { state, owners })).errors);
  const inputs = loadInputs(root, { state, owners });
  inputs.ebird = candidate;
  return buildData(inputs).errors.filter((e) => !before.has(e));
}

function writeChecked(root, state, snapshot, report) {
  const parsed = schemasFor(state).EbirdEvidence.safeParse(snapshot);
  if (!parsed.success) {
    console.error('The new eBird snapshot does not match the schema; the old one was kept:');
    for (const i of parsed.error.issues) console.error(`  ${i.path.join('.')}: ${i.message}`);
    process.exit(1);
  }
  const added = newEbirdBuildErrors(root, state, snapshot);
  if (added.length) {
    console.error('The new eBird snapshot would break the data build; the old one was kept:');
    for (const e of added) console.error(`  ${e}`);
    process.exit(1);
  }
  const dir = sourcesDir(root);
  writeJsonAtomic(join(dir, 'ebird-evidence.json'), snapshot);
  writeJsonAtomic(join(dir, 'ebird-report.json'), report);
}

if (isMain(import.meta.url)) {
  const argv = process.argv.slice(2);
  const imp = argv.indexOf('--import');
  const { root, only, state } = parseArgs();
  const dir = sourcesDir(root);
  const previous = readJson(join(dir, 'ebird-evidence.json'));

  if (imp >= 0) {
    const file = argv[imp + 1];
    const scratch = readJson(file);
    if (!scratch) {
      console.error(`--import: cannot read ${file}`);
      process.exit(1);
    }
    const { snapshot, notes, taxa, unmatched } = importScratch(scratch, state.slug, { leaveOut: state.slug === 'kerala' ? ['kumarakom'] : [] });
    const { birds } = loadBirdsAndParks(root, state);
    const report = {
      retrieved: snapshot.retrieved,
      state: state.slug,
      imported: { from: 'the scratch eBird run of 6 Dec 2026 (one file for every state)', on: today(), notes },
      taxa,
      unmatched,
      parks: Object.fromEntries(Object.entries(snapshot.parks).map(([s, p]) => [s, { action: 'imported', hotspots: p.hotspots, checklists: p.checklists, observers: p.observers }])),
      suggestions: suggestions(snapshot, birds, new Date().getUTCFullYear()),
      errors: [],
      requests: 0,
      refused: null,
    };
    writeChecked(root, state, snapshot, report);
    console.log(`eBird (${state.slug}): imported ${Object.keys(snapshot.parks).length} parks from ${file}, no request made.`);
    for (const n of notes) console.log(`  ${n}`);
    process.exit(0);
  }

  ensureProxySupport();
  // retries: 0, because refusals get their own single, slow retry in ebirdGet and nothing else is retried.
  const client = createClient({ minIntervalMs: { 'api.ebird.org': EBIRD_GAP_MS, default: EBIRD_GAP_MS }, retries: 0, log: console.log });
  let result;
  try {
    result = await run({ root, state, only, client, previous });
  } catch (e) {
    if (e instanceof RefusedError) {
      console.error(`\neBird step stopped: ${e.message}. ${client.requests} requests made.`);
      console.error('The previous snapshot in data/sources/ebird-evidence.json was kept. Nothing was written.');
      process.exit(3);
    }
    if (e instanceof NetworkError) exitUnreachable(e, 'eBird step stopped');
    console.error(`eBird step failed: ${e.message}. Nothing in data/sources/ was changed.`);
    process.exit(1);
  }
  const { snapshot, report } = result;
  writeChecked(root, state, snapshot, report);
  const acts = Object.values(report.parks).map((p) => p.action);
  const n = (a) => acts.filter((x) => x === a).length;
  console.log(
    `eBird (${state.slug}): ${Object.keys(report.taxa).length} birds matched, ${report.unmatched.length} unmatched; parks fetched ${n('fetched')}, reused ${n('reused')}, ` +
      `with no hotspot ${n('none')}. ${report.requests} requests. Tier 2 needs ${LADDER.ebirdTier2MinChecklists} checklists from ${LADDER.ebirdTier2MinObservers} observers.`,
  );
  for (const e of report.errors) console.log(`  ${e}`);
  console.log('Wrote data/sources/ebird-evidence.json and ebird-report.json.');
}
