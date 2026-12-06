// Fetch step 1 of 4 (build plan T06): Wikidata.
// For each animal: the one taxon whose taxon name (P225) equals the curated scientific name; its English
// label, English Wikipedia sitelink, IUCN Red List status (P141) with the IUCN taxon ID (P627), and image (P18).
// For each park and town: the item whose English label or alias equals the curated name, of the right kind
// (protected area or human settlement) and inside the state (--state, default Kerala); its coordinates (P625) and, for parks, official website (P856).
// Zero or several matches are recorded as unresolved, never guessed. A person resolves them by setting
// `wikidata_id` in the curated file.
//
// Writes data/sources/wikidata.json (the snapshot the build merges) and data/sources/wikidata-report.json
// (everything else: images for photos.mjs, mismatches and unresolved items for the refresh summary).
// Usage: node scripts/fetch/wikidata.mjs [--root <dir>] [--only slug,slug]
import { join } from 'node:path';
import { SourceSnapshot } from '../data/schema.mjs';
import { getState } from '../data/states.mjs';
import {
  exitUnreachable,
  inState,
  isMain,
  loadCurated,
  loadOutline,
  newBuildErrors,
  parseArgs,
  readJson,
  sameName,
  sourcesDir,
  today,
  writeJsonAtomic,
  stateForRoot,
} from './lib/common.mjs';
import { NetworkError, createClient, ensureProxySupport } from './lib/http.mjs';

export const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
export const SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
export const ITEM_URL = 'https://www.wikidata.org/wiki/';
export const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';

export const PROTECTED_AREA = 'Q473972';
export const HUMAN_SETTLEMENT = 'Q486972';

/**
 * Values allowed for P141 (IUCN conservation status), read from the property's "one-of" constraint
 * on 5 Dec 2026. Q11394 ("endangered species") is the older value for Endangered and still appears.
 */
export const RED_LIST = Object.freeze({
  Q211005: 'LC',
  Q719675: 'NT',
  Q278113: 'VU',
  Q96377276: 'EN',
  Q11394: 'EN',
  Q219127: 'CR',
  Q239509: 'EW',
  Q237350: 'EX',
  Q3245245: 'DD',
  Q3350324: 'NE',
});

const SNAPSHOT_META = { source: 'Wikidata', licence: 'CC0 1.0' };
const POSITION_SPREAD_DEG = 0.05; // several coordinates further apart than this are "several", not one place

// ---------------------------------------------------------------- queries

export const sparqlString = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/** Items whose taxon name is one of `names`. */
export function taxonQuery(names) {
  return `SELECT ?item ?name WHERE { VALUES ?name { ${names.map(sparqlString).join(' ')} } ?item wdt:P225 ?name . }`;
}

/** Items of class `classId` (or a subclass) whose English label or alias is one of `names`. */
export function placeQuery(names, classId) {
  return (
    `SELECT DISTINCT ?item ?name WHERE { VALUES ?name { ${names.map((n) => `${sparqlString(n)}@en`).join(' ')} } ` +
    `?item rdfs:label|skos:altLabel ?name . ?item wdt:P31/wdt:P279* wd:${classId} . }`
  );
}

/** SPARQL JSON -> Map(name -> unique item ids, in answer order). */
export function parseNameMatches(json) {
  const out = new Map();
  for (const b of json?.results?.bindings ?? []) {
    const id = String(b.item?.value ?? '').split('/').pop();
    const name = b.name?.value;
    if (!/^Q\d+$/.test(id) || typeof name !== 'string') continue;
    const list = out.get(name) ?? [];
    if (!list.includes(id)) list.push(id);
    out.set(name, list);
  }
  return out;
}

// ---------------------------------------------------------------- reading entities

/** Statements of the best rank: preferred if there are any, else normal. Deprecated never count. */
export function bestStatements(entity, prop) {
  const all = (entity?.claims?.[prop] ?? []).filter((s) => s?.mainsnak?.snaktype === 'value' && s.rank !== 'deprecated');
  const preferred = all.filter((s) => s.rank === 'preferred');
  return preferred.length ? preferred : all;
}

const value = (st) => st?.mainsnak?.datavalue?.value;
const uniq = (xs) => [...new Set(xs)];

/** "https://www.iucnredlist.org/details/$1/0" from P627's formatter URL statements. */
export function readFormatter(propertyEntity) {
  const urls = bestStatements(propertyEntity, 'P1630').map(value).filter((v) => typeof v === 'string' && v.startsWith('https://') && v.includes('$1'));
  return urls[0] ?? null;
}

/** @param {any} entity @param {string|null} [iucnFormatter] */
export function readTaxon(entity, iucnFormatter = null) {
  const label = entity?.labels?.en?.value ?? null;
  const site = entity?.sitelinks?.enwiki;
  const enwiki = site?.title ? { title: site.title, url: site.url ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(site.title.replace(/ /g, '_'))}` } : null;

  let risk = null;
  const statusStatements = bestStatements(entity, 'P141');
  const statusIds = uniq(statusStatements.map((s) => value(s)?.id).filter(Boolean));
  if (statusIds.length > 1) risk = { error: `several Red List statuses at the same rank (${statusIds.join(', ')})` };
  else if (statusIds.length === 1) {
    const code = RED_LIST[statusIds[0]];
    if (!code) risk = { error: `unknown Red List status item ${statusIds[0]}` };
    else if (code === 'EX') risk = { error: 'Wikidata gives the status Extinct, which the demo does not show' };
    else risk = { code, item: statusIds[0] };
  }

  let iucnIds = uniq(bestStatements(entity, 'P627').map(value).filter((v) => typeof v === 'string'));
  if (iucnIds.length === 0) {
    // Some items carry the IUCN taxon ID only in the reference of the status statement.
    const fromRefs = statusStatements.flatMap((s) => (s.references ?? []).flatMap((r) => (r.snaks?.P627 ?? []).map((sn) => sn?.datavalue?.value)));
    iucnIds = uniq(fromRefs.filter((v) => typeof v === 'string'));
  }
  const iucnId = iucnIds.length === 1 ? iucnIds[0] : null;
  const iucnUrl = iucnId && iucnFormatter ? iucnFormatter.replace('$1', encodeURIComponent(iucnId)) : null;

  const images = uniq(bestStatements(entity, 'P18').map(value).filter((v) => typeof v === 'string'));
  const taxonNames = uniq(bestStatements(entity, 'P225').map(value).filter((v) => typeof v === 'string'));
  return { label, enwiki, risk, iucnId, iucnUrl, images, taxonNames };
}

export const wikipediaUrl = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%2F/g, '/')}`;

/** Wikipedia query answer (redirects=1) -> Map(requested title -> final title). */
export function parseRedirects(json, requested) {
  const q = json?.query ?? {};
  const norm = new Map((q.normalized ?? []).map((n) => [n.from, n.to]));
  const redir = new Map((q.redirects ?? []).map((n) => [n.from, n.to]));
  const present = new Set((q.pages ?? []).filter((p) => !p.missing && !p.invalid).map((p) => p.title));
  const out = new Map();
  for (const t of requested) {
    let k = norm.get(t) ?? t;
    for (let i = 0; i < 5 && redir.has(k); i++) k = redir.get(k);
    if (present.has(k)) out.set(t, k);
  }
  return out;
}

const round = (x, dp = 4) => Math.round(x * 10 ** dp) / 10 ** dp;

export function readPlace(entity) {
  const label = entity?.labels?.en?.value ?? null;
  const aliases = (entity?.aliases?.en ?? []).map((a) => a.value);
  const coords = bestStatements(entity, 'P625')
    .map(value)
    .filter((v) => v && typeof v.latitude === 'number' && typeof v.longitude === 'number' && (!v.globe || v.globe.endsWith('/Q2')))
    .map((v) => ({ lon: v.longitude, lat: v.latitude }));
  let position = null;
  let positionError = null;
  if (coords.length === 0) positionError = 'no coordinates';
  else {
    const spread = Math.max(...coords.map((c) => Math.hypot(c.lon - coords[0].lon, c.lat - coords[0].lat)));
    if (spread > POSITION_SPREAD_DEG) positionError = `several coordinates up to ${spread.toFixed(2)} degrees apart`;
    else position = { lon: round(coords[0].lon), lat: round(coords[0].lat) };
  }
  const sites = uniq(bestStatements(entity, 'P856').map(value).filter((v) => typeof v === 'string'));
  let website = null;
  let websiteError = null;
  if (sites.length > 1) websiteError = `several official websites (${sites.join(', ')})`;
  else if (sites.length === 1) {
    if (/^https:\/\//i.test(sites[0])) website = sites[0];
    else websiteError = `official website is not https (${sites[0]})`;
  }
  return { label, aliases, coords, position, positionError, website, websiteError };
}

// ---------------------------------------------------------------- matching

/**
 * Picks the one taxon for a scientific name. Never guesses: zero or several is unresolved,
 * unless the curated file names one of them with wikidata_id.
 */
export function resolveTaxon(ids, curatedId) {
  // A person's explicit choice wins. Whether its taxon name matches is recorded, not enforced.
  if (curatedId) return { status: 'resolved', id: curatedId, via: ids.includes(curatedId) ? 'curated wikidata_id (taxon name matches)' : 'curated wikidata_id', taxonNameMatches: ids.includes(curatedId) };
  if (ids.length === 1) return { status: 'resolved', id: ids[0], via: 'taxon name' };
  if (ids.length === 0) return { status: 'unresolved', reason: 'no Wikidata item has this taxon name', candidates: [] };
  return { status: 'unresolved', reason: `several items have this taxon name (${ids.join(', ')}); set wikidata_id in the curated file`, candidates: ids };
}

/**
 * Picks the one place for a curated park or town. Tries the full name, then the short name.
 * A candidate counts only if one of its coordinates lies inside the state. If several remain, the one
 * whose English label (not alias) equals the name wins; otherwise the place is unresolved.
 */
export function resolvePlace({ curatedId, names, matches, entities, polygons, state = null }) {
  const st = state ?? getState();
  const insideState = (id) => readPlace(entities[id]).coords.some((c) => inState(polygons, c.lon, c.lat, st));
  if (curatedId) {
    if (!entities[curatedId]) return { status: 'unresolved', reason: `the curated wikidata_id ${curatedId} was not found on Wikidata`, candidates: [] };
    return { status: 'resolved', id: curatedId, via: 'curated wikidata_id' };
  }
  for (const name of names.filter(Boolean)) {
    const ids = (matches.get(name) ?? []).filter((id) => entities[id]);
    const inside = ids.filter(insideState);
    if (inside.length === 1) return { status: 'resolved', id: inside[0], via: `name "${name}"` };
    if (inside.length > 1) {
      const byLabel = inside.filter((id) => sameName(entities[id]?.labels?.en?.value, name));
      if (byLabel.length === 1) return { status: 'resolved', id: byLabel[0], via: `label "${name}" (one of ${inside.length} matches)` };
      return { status: 'unresolved', reason: `several items in ${st.name} match "${name}" (${inside.join(', ')}); set wikidata_id in the curated file`, candidates: inside };
    }
  }
  return { status: 'unresolved', reason: `no item of the right kind inside ${st.name} has this English name or alias; set wikidata_id in the curated file`, candidates: [] };
}

// ---------------------------------------------------------------- snapshot

const sourced = (val, basis, id, retrieved, extra = {}) => ({
  value: val,
  status: 'sourced',
  basis,
  source: { name: 'Wikidata', url: `${ITEM_URL}${id}`, licence: 'CC0 1.0', retrieved, ...extra },
});

/**
 * Pure: curated data and fetched Wikidata answers in, snapshot and report out.
 * @param {{ curated: ReturnType<typeof loadCurated>, taxonMatches: Map<string,string[]>, parkMatches: Map<string,string[]>,
 *   townMatches: Map<string,string[]>, entities: Record<string, any>, iucnFormatter: string|null, polygons: any, retrieved: string,
 *   suggestions?: Record<string, {id: string, label: string, description: string}[]>, enwikiFinal?: Map<string, string> }} input
 *   enwikiFinal: sitelink title -> final title after Wikipedia redirects
 */
export function buildWikidataSnapshot({ curated, taxonMatches, parkMatches, townMatches, entities, iucnFormatter, polygons, retrieved, suggestions = {}, enwikiFinal = new Map(), state = null }) {
  const st = state ?? getState();
  /** @type {any} */
  const snapshot = { ...SNAPSHOT_META, retrieved, animals: {}, parks: {}, towns: {} };
  /** @type {any} */
  const report = { retrieved, iucn_formatter: iucnFormatter, position_conflict_km: POSITION_CONFLICT_KM, position_conflicts: [], animals: {}, parks: {}, towns: {} };

  for (const a of curated.animals) {
    const r = resolveTaxon(taxonMatches.get(a.scientific_name) ?? [], a.wikidata_id);
    const rep = { scientific_name: a.scientific_name, status: r.status, ...(r.status === 'resolved' ? { via: r.via } : { reason: r.reason, candidates: r.candidates }) };
    if (r.taxonNameMatches === false) rep.note = `the curated wikidata_id has a different taxon name (${readTaxon(entities[r.id]).taxonNames.join(', ') || 'none'})`;
    report.animals[a.slug] = rep;
    if (r.status !== 'resolved') continue;
    const entity = entities[r.id];
    if (!entity) {
      Object.assign(rep, { status: 'unresolved', reason: `item ${r.id} could not be read` });
      continue;
    }
    const t = readTaxon(entity, iucnFormatter);
    const finalTitle = t.enwiki ? enwikiFinal.get(t.enwiki.title) : null;
    if (t.enwiki && finalTitle && finalTitle !== t.enwiki.title) {
      t.enwiki = { title: finalTitle, url: wikipediaUrl(finalTitle), redirected_from: t.enwiki.title };
    }
    const entry = { wikidata_id: r.id };
    const nameMatches = sameName(t.label, a.common_name);
    if (nameMatches) entry.common_name = sourced(a.common_name, `The English label of Wikidata item ${r.id} matches this name.`, r.id, retrieved);
    if (t.enwiki) entry.wikipedia = sourced(t.enwiki.url, `English Wikipedia sitelink of Wikidata item ${r.id}.`, r.id, retrieved);
    if (t.risk?.code) {
      entry.risk_category = {
        value: t.risk.code,
        status: 'sourced',
        basis: `IUCN Red List category on Wikidata item ${r.id} (property P141).`,
        source: { name: 'IUCN Red List category, read from Wikidata', ...(t.iucnUrl ? { url: t.iucnUrl } : {}), licence: 'CC0 1.0 (Wikidata statement)', retrieved },
      };
    }
    snapshot.animals[a.slug] = entry;
    Object.assign(rep, {
      wikidata_id: r.id,
      label: t.label,
      name_matches: nameMatches,
      curated_name: a.common_name ?? null,
      enwiki: t.enwiki,
      risk: t.risk?.code ?? null,
      ...(t.risk?.error ? { risk_error: t.risk.error } : {}),
      draft_risk: a.risk_category ?? null,
      risk_mismatch: !!(t.risk?.code && a.risk_category && t.risk.code !== a.risk_category),
      iucn_id: t.iucnId,
      iucn_url: t.iucnUrl,
      images: t.images,
    });
  }

  const places = [
    ['parks', curated.parks, parkMatches, true],
    ['towns', curated.towns, townMatches, false],
  ];
  for (const [kind, list, matches, withWebsite] of places) {
    for (const p of list) {
      const names = [p.name, kind === 'parks' ? p.short_name : null].filter((n, i, xs) => n && xs.indexOf(n) === i);
      const r = resolvePlace({ curatedId: p.wikidata_id, names, matches, entities, polygons, state: st });
      const rep = { names, status: r.status, ...(r.status === 'resolved' ? { via: r.via } : { reason: r.reason, candidates: r.candidates }) };
      if (r.status !== 'resolved' && suggestions[p.slug]?.length) rep.suggestions = suggestions[p.slug];
      report[kind][p.slug] = rep;
      if (r.status !== 'resolved') continue;
      const pl = readPlace(entities[r.id]);
      const entry = { wikidata_id: r.id };
      if (sameName(pl.label, p.name)) entry.name = sourced(p.name, `The English label of Wikidata item ${r.id} matches this name.`, r.id, retrieved);
      let positionNote = pl.positionError;
      if (pl.position) {
        const limit = POSITION_CONFLICT_KM;
        const apart = p.position ? distanceKm(p.position, pl.position) : 0;
        if (!inState(polygons, pl.position.lon, pl.position.lat, st)) positionNote = `coordinates ${pl.position.lon}, ${pl.position.lat} are outside ${st.name}'s outline`;
        else if (apart > limit) {
          // The two sources disagree: keep the curated value and ask a person. Never replace it silently.
          positionNote = `Wikidata puts it ${apart.toFixed(1)} km from the curated position (limit ${limit} km); kept the curated position for a person to check`;
          report.position_conflicts.push({ kind, slug: p.slug, wikidata_id: r.id, curated: p.position, wikidata: pl.position, km: Math.round(apart * 10) / 10 });
        } else entry.position = sourced(pl.position, `Coordinate location (P625) of Wikidata item ${r.id}.`, r.id, retrieved);
      }
      if (withWebsite && pl.website) entry.official_url = sourced(pl.website, `Official website (P856) of Wikidata item ${r.id}.`, r.id, retrieved);
      snapshot[kind][p.slug] = entry;
      Object.assign(rep, {
        wikidata_id: r.id,
        label: pl.label,
        name_matches: sameName(pl.label, p.name),
        position: entry.position?.value ?? null,
        ...(positionNote ? { position_note: positionNote } : {}),
        curated_position: p.position ?? null,
        wikidata_position: pl.position,
        moved_km: pl.position && p.position ? Math.round(distanceKm(p.position, pl.position) * 10) / 10 : null,
        ...(withWebsite ? { official_url: pl.website, ...(pl.websiteError ? { website_note: pl.websiteError } : {}) } : {}),
      });
    }
  }
  return { snapshot, report };
}

/**
 * Wikidata and curated positions further apart than this are a conflict for a person, not a correction
 * (coordinator, 5 Dec 2026: Wikidata had Thattekad about 49 km off, and Kumarakom and Neyyar wrong too).
 * The curated value is kept and the disagreement is logged in wikidata-report.json.
 */
export const POSITION_CONFLICT_KM = 5;

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// ---------------------------------------------------------------- fetching

const chunks = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

async function sparql(client, query) {
  return client.json(SPARQL_ENDPOINT, {
    method: 'POST',
    accept: 'application/sparql-results+json',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ query }).toString(),
  });
}

async function matchesFor(client, names, build) {
  const all = new Map();
  for (const part of chunks(uniq(names.filter(Boolean)), 40)) {
    for (const [k, v] of parseNameMatches(await sparql(client, build(part)))) all.set(k, v);
  }
  return all;
}

async function getEntities(client, ids) {
  const out = {};
  for (const part of chunks(uniq(ids), 25)) {
    const params = new URLSearchParams({
      action: 'wbgetentities',
      format: 'json',
      formatversion: '2',
      ids: part.join('|'),
      props: 'labels|aliases|claims|sitelinks/urls',
      languages: 'en',
      sitefilter: 'enwiki',
    });
    const res = await client.json(`${WIKIDATA_API}?${params}`);
    for (const [id, e] of Object.entries(res.entities ?? {})) if (!e.missing) out[id] = e;
  }
  return out;
}

/**
 * Wikidata search suggestions whose description names the state (a person picks one).
 * @param {{ id: string, label?: string, description?: string }[] | undefined} results
 * @param {{ name: string }} state
 */
export function stateSuggestions(results, state) {
  const named = new RegExp(state.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return (results ?? [])
    .filter((s) => named.test(s.description ?? ''))
    .slice(0, 5)
    .map((s) => ({ id: s.id, label: s.label ?? '', description: s.description ?? '' }));
}

async function suggest(client, name, state) {
  const params = new URLSearchParams({ action: 'wbsearchentities', format: 'json', search: name, language: 'en', type: 'item', limit: '10' });
  const res = await client.json(`${WIKIDATA_API}?${params}`);
  return stateSuggestions(res.search, state);
}

export async function run({ root, only, client, state = null, log = console.log }) {
  const st = state ?? stateForRoot(root);
  const curated = loadCurated(root, only, st);
  const polygons = loadOutline(st);
  const retrieved = today();
  log(`Wikidata: ${curated.animals.length} animals, ${curated.parks.length} parks, ${curated.towns.length} towns.`);

  const prop = await getEntities(client, ['P627']);
  const iucnFormatter = readFormatter(prop.P627);
  const taxonMatches = await matchesFor(client, curated.animals.map((a) => a.scientific_name), taxonQuery);
  const parkMatches = await matchesFor(client, curated.parks.flatMap((p) => [p.name, p.short_name]), (n) => placeQuery(n, PROTECTED_AREA));
  const townMatches = curated.towns.length ? await matchesFor(client, curated.towns.map((t) => t.name), (n) => placeQuery(n, HUMAN_SETTLEMENT)) : new Map();

  const ids = [
    ...[...taxonMatches.values()].flat(),
    ...[...parkMatches.values()].flat(),
    ...[...townMatches.values()].flat(),
    ...[...curated.animals, ...curated.parks, ...curated.towns].map((x) => x.wikidata_id).filter(Boolean),
  ];
  const entities = await getEntities(client, ids);

  // Follow Wikipedia redirects (an article can be renamed after the sitelink was set) and keep the final title.
  const titles = Object.values(entities).map((e) => e.sitelinks?.enwiki?.title).filter(Boolean);
  const enwikiFinal = new Map();
  for (const part of chunks(uniq(titles), 50)) {
    const params = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', titles: part.join('|') });
    for (const [k, v] of parseRedirects(await client.json(`${WIKIPEDIA_API}?${params}`), part)) enwikiFinal.set(k, v);
  }

  const args = { curated, taxonMatches, parkMatches, townMatches, entities, iucnFormatter, polygons, retrieved, enwikiFinal, state: st };
  let { snapshot, report } = buildWikidataSnapshot(args);
  // Suggestions help a person pick the right item for an unresolved park or town.
  const suggestions = {};
  for (const [kind, list] of [['parks', curated.parks], ['towns', curated.towns]]) {
    for (const p of list) {
      if (report[kind][p.slug]?.status !== 'resolved' && !p.wikidata_id) suggestions[p.slug] = await suggest(client, kind === 'parks' ? (p.short_name ?? p.name) : p.name, st);
    }
  }
  if (Object.keys(suggestions).length) {
    ({ snapshot, report } = buildWikidataSnapshot({ ...args, suggestions }));
  }
  return { snapshot, report };
}

/** Keeps entries of the previous snapshot for slugs this run did not cover (with --only). */
export function mergeWithPrevious(previous, next, only) {
  if (!only || !previous) return next;
  const out = { ...next };
  for (const kind of ['animals', 'parks', 'towns']) {
    out[kind] = { ...(previous[kind] ?? {}) };
    for (const [slug, v] of Object.entries(next[kind] ?? {})) out[kind][slug] = v;
    for (const slug of only) if (!(slug in (next[kind] ?? {}))) delete out[kind][slug];
  }
  return out;
}

if (isMain(import.meta.url)) {
  ensureProxySupport();
  const { root, only, state } = parseArgs();
  const client = createClient({ minIntervalMs: { 'www.wikidata.org': 1000, 'query.wikidata.org': 2000, 'en.wikipedia.org': 1000, default: 1000 }, log: console.log });
  const dir = sourcesDir(root);
  let result;
  try {
    result = await run({ root, only, client, state });
  } catch (e) {
    if (e instanceof NetworkError) exitUnreachable(e, 'Wikidata step stopped');
    console.error(`Wikidata step failed: ${e.message}. Nothing in data/sources/ was changed.`);
    process.exit(1);
  }
  const snapshot = mergeWithPrevious(readJson(join(dir, 'wikidata.json')), result.snapshot, only);
  const report = mergeWithPrevious(readJson(join(dir, 'wikidata-report.json')), result.report, only);
  const parsed = SourceSnapshot.safeParse(snapshot);
  if (!parsed.success) {
    console.error('The new Wikidata snapshot does not match the schema; the old one was kept:');
    for (const i of parsed.error.issues) console.error(`  ${i.path.join('.')}: ${i.message}`);
    process.exit(1);
  }
  const added = newBuildErrors(root, { snapshots: { 'wikidata.json': snapshot } }, state);
  if (added.length) {
    console.error('The new Wikidata snapshot would break the data build; the old one was kept:');
    for (const e of added) console.error(`  ${e}`);
    process.exit(1);
  }
  writeJsonAtomic(join(dir, 'wikidata.json'), snapshot);
  writeJsonAtomic(join(dir, 'wikidata-report.json'), report);

  const count = (kind) => {
    const v = Object.values(result.report[kind]);
    return `${v.filter((x) => x.status === 'resolved').length} of ${v.length}`;
  };
  console.log(`Resolved: animals ${count('animals')}, parks ${count('parks')}, towns ${count('towns')}. ${client.requests} requests.`);
  for (const kind of ['animals', 'parks', 'towns']) {
    for (const [slug, r] of Object.entries(result.report[kind])) {
      if (r.status !== 'resolved') console.log(`  unresolved ${kind.slice(0, -1)} ${slug}: ${r.reason}`);
      if (r.risk_mismatch) console.log(`  category mismatch ${slug}: draft ${r.draft_risk}, Wikidata ${r.risk}`);
      if (r.position_note) console.log(`  position not used for ${slug}: ${r.position_note}`);
      if (r.status === 'resolved' && r.name_matches === false) console.log(`  name differs for ${slug}: curated "${r.curated_name ?? (r.names ?? [])[0]}", Wikidata "${r.label}"`);
    }
  }
  console.log('Wrote data/sources/wikidata.json and wikidata-report.json.');
}
