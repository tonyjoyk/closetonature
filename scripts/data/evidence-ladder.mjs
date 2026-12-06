// The evidence ladder for animal-to-park links (owner's decision, 5 Dec 2026).
// Rule: docs/research/2026-12-05-species-locations/README.md, section 2. Inputs: one entry of
// data/evidence/park-evidence.json, the precise GBIF count for the pair (data/sources/gbif-evidence.json)
// and the source list in data/evidence/sources.json.
//
// Tiers, checked from the top; the first that applies decides:
//   1  An official report or a peer-reviewed paper that names the animal in this park, at most 15 years
//      old. Confirms on its own. Older ones drop to tier 3.
//   2  Community records: 5 or more research-grade records with true coordinates inside the park, from
//      3 or more people, in the last 10 years. Confirms on its own.
//   3  Supporting: tier 1 kinds older than 15 years, landscape statements, secondary citations, survey
//      data, 1 to 4 community records with true coordinates, GBIF records with small uncertainty inside
//      the park radius. At most 30 years old. Two independent ones confirm; one gives "likely".
//   4  Never counts: blurred or obscured records, records of unknown precision, range statements,
//      Wikipedia, Wikidata and anything not rated. Not used.
//   eBird (coordinator, 6 Dec 2026, by this ladder; owner confirmed eBird's terms): the recent checklists
//      at the park's own hotspots. Tier 2 when the bird is on 5 or more of them, from 3 or more observers, in
//      the last 10 years; tier 3 when it is on 1 to 4, or from fewer than 3 observers. A bird only on a
//      hotspot's all-time list, with no sampled checklist, does not count.
// Independence: GBIF records come mostly from iNaturalist and eBird, so GBIF, iNaturalist and eBird count
// once together (group "community"). Sources from one body (the three NTCA reports) also count once.
// Contradicted: only when the evidence file says so. The link is then not published.
import { EBIRD, GBIF_MIN_RECORDS, LADDER } from './schema.mjs';

const QUOTE_MAX = 220;

/** A quote short enough for the screen, cut at a word, never mid-word. */
export function shortQuote(text) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (t.length <= QUOTE_MAX) return t;
  const cut = t.slice(0, QUOTE_MAX);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 40)).replace(/[\s,;:.]+$/, '')} ...`;
}

/**
 * Reads an iNaturalist count line from the research file:
 * "16 research-grade records since 2016; 16 with true coordinates, from 13 observers" or "0 records in the place".
 * @returns {{ records: number, precise: number, observers: number, since: number | null } | null}
 */
export function parseCommunityCount(quote) {
  const q = String(quote ?? '');
  const full = /(\d+) research-grade records? since (\d{4}); (\d+) with true coordinates, from (\d+) observers?/.exec(q);
  if (full) return { records: Number(full[1]), since: Number(full[2]), precise: Number(full[3]), observers: Number(full[4]) };
  const none = /^\s*0 records\b/.exec(q);
  if (none) return { records: 0, since: null, precise: 0, observers: 0 };
  return null;
}

/** The researcher's tier for a row: 1 to 4, or null. The file writes tiers as strings. */
const tierOf = (row) => (row?.tier === null || row?.tier === undefined ? null : Number(row.tier));

/** The catalogue entry whose URL prefix matches, or null. */
export function catalogueFor(url, catalogue) {
  if (!url) return null;
  return catalogue.find((c) => url.startsWith(c.url_prefix)) ?? null;
}

/**
 * Rates one source on the ladder: its tier (1, 2 or 3) at `year`, or null when it does not count.
 * @param {{ url: string|null, year: number|null, quote: string|null, tier?: number|null }} row
 * @param {{ kind: string } | null} cat
 * @param {number} year the year the ladder is applied in
 */
export function rateSource(row, cat, year) {
  if (!row?.url || !cat) return null;
  if (cat.kind === 'community') {
    const c = parseCommunityCount(row.quote);
    if (!c || c.precise === 0) return null; // no records, or only blurred ones (tier 4)
    const since = c.since ?? row.year;
    if (since === null || year - since > LADDER.tier3MaxAge) return null;
    const tier2 = c.precise >= LADDER.tier2MinRecords && c.observers >= LADDER.tier2MinObservers && year - since <= LADDER.tier2MaxAge;
    return { tier: tier2 ? 2 : 3, counts: c };
  }
  if (row.year === null || row.year === undefined) return null;
  const age = year - row.year;
  const claimed = tierOf(row);
  if (claimed === 1) {
    if (age <= LADDER.tier1MaxAge) return { tier: 1 };
    return age <= LADDER.tier3MaxAge ? { tier: 3 } : null;
  }
  if (claimed === 3) return age <= LADDER.tier3MaxAge ? { tier: 3 } : null;
  return null; // tier 4, unrated, or a tier only community records can have
}

const toSource = (row, cat, rated) => ({
  tier: rated.tier,
  kind: cat.kind,
  name: cat.name,
  title: row.source_title,
  url: row.url,
  year: row.year,
  quote: cat.kind === 'community' ? null : shortQuote(row.quote),
  checked_on: row.checked_on,
  licence: cat.licence,
  records: rated.counts ? rated.counts.precise : null,
  observers: rated.counts ? rated.counts.observers : null,
  since: rated.counts ? rated.counts.since : null,
  group: cat.group,
});

/** GBIF precise records as one supporting source, or null. Obscured and unknown-precision records never count. */
export function gbifSource(gbif, year) {
  if (!gbif || !(gbif.precise >= GBIF_MIN_RECORDS)) return null;
  if (gbif.since !== null && gbif.since !== undefined && year - gbif.since > LADDER.tier3MaxAge) return null;
  return {
    tier: 3,
    kind: 'gbif',
    name: 'GBIF',
    title: gbif.title,
    url: gbif.url,
    year: gbif.year,
    quote: null,
    checked_on: gbif.checked_on,
    licence: gbif.licence,
    records: gbif.precise,
    observers: null,
    since: gbif.since ?? null,
    group: 'community',
  };
}

/**
 * eBird checklists for one bird at one park as a source, or null when they do not count.
 * @param {{ checklists: number, observers: number, latest: string } | null | undefined} bird the bird's counts
 * @param {{ checklists: number, from: string | null, to: string | null, read_on: string,
 *   hotspots: { id: string, name: string }[] } | null | undefined} park the park's sample
 * @param {{ licence: string, citation: string }} meta the snapshot's licence and citation
 * @param {number} year the year the ladder is applied in
 */
export function ebirdSource(bird, park, meta, year) {
  if (!bird || !park || !(bird.checklists >= 1) || !(park.checklists >= bird.checklists) || !park.hotspots?.length) return null;
  const latestYear = Number(String(bird.latest).slice(0, 4));
  if (!Number.isFinite(latestYear) || year - latestYear > EBIRD.years) return null; // older than the sample window
  const tier2 = bird.checklists >= LADDER.ebirdTier2MinChecklists && bird.observers >= LADDER.ebirdTier2MinObservers;
  const first = park.hotspots[0];
  const fromYear = park.from ? Number(park.from.slice(0, 4)) : latestYear;
  const toYear = park.to ? Number(park.to.slice(0, 4)) : latestYear;
  return {
    tier: tier2 ? 2 : 3,
    kind: 'ebird',
    name: 'eBird',
    title: `eBird checklists at ${park.hotspots.map((h) => h.name).join('; ')}`,
    url: `https://ebird.org/hotspot/${first.id}`,
    year: Number(park.read_on.slice(0, 4)),
    quote: null,
    checked_on: park.read_on,
    licence: meta.licence,
    records: bird.checklists,
    observers: bird.observers,
    since: fromYear,
    sampled: park.checklists,
    until: toYear,
    group: 'community',
  };
}

const newestFirst = (a, b) => b.year - a.year;
const strongerCommunity = (a, b) => b.records - a.records || newestFirst(a, b);
/** For a lone supporting source: a named report or paper first, then community records, eBird, GBIF; then the newest. */
const SUPPORT_RANK = { community: 1, ebird: 2, gbif: 3 };
const betterSupport = (a, b) => (SUPPORT_RANK[a.kind] ?? 0) - (SUPPORT_RANK[b.kind] ?? 0) || newestFirst(a, b);
const strip = ({ group, ...s }) => s; // eslint-disable-line no-unused-vars

/**
 * The evidence ladder for one animal-to-park link.
 * @param {{
 *   entry: any | null,                       // the park-evidence.json entry for this animal and park, if any
 *   gbif: { precise: number, obscured?: number, unknown_precision?: number, since?: number|null,
 *           title: string, url: string, year: number, checked_on: string, licence: string } | null,
 *   catalogue: any[],                        // data/evidence/sources.json "sources"
 *   year: number,                            // the year to measure ages from
 *   ebird?: ReturnType<typeof ebirdSource>,  // the eBird source for this pair (ebirdSource), if any
 * }} p
 * @returns {{ status: 'confirmed'|'likely'|'unconfirmed'|'contradicted', evidence: any|null, also: any|null, unrated: string[] }}
 */
export function parkLinkStatus({ entry, gbif, catalogue, year, ebird = null }) {
  const unrated = [];
  if (entry?.verdict === 'contradicted') return { status: 'contradicted', evidence: null, also: null, unrated };

  const found = [];
  const rows = entry ? [entry, ...(entry.other_sources ?? [])] : [];
  for (const row of rows) {
    if (!row?.url) continue;
    const cat = catalogueFor(row.url, catalogue);
    if (!cat) {
      if ([1, 2, 3].includes(tierOf(row))) unrated.push(row.url);
      continue;
    }
    const rated = rateSource(row, cat, year);
    if (rated) found.push(toSource(row, cat, rated));
  }
  const g = gbifSource(gbif, year);
  if (g) found.push(g);
  if (ebird) found.push(ebird);

  const t1 = found.filter((s) => s.tier === 1).sort(newestFirst);
  if (t1.length) return { status: 'confirmed', evidence: strip(t1[0]), also: null, unrated };
  const t2 = found.filter((s) => s.tier === 2).sort(strongerCommunity);
  if (t2.length) return { status: 'confirmed', evidence: strip(t2[0]), also: null, unrated };

  const t3 = found.filter((s) => s.tier === 3).sort(betterSupport);
  if (t3.length === 0) return { status: 'unconfirmed', evidence: null, also: null, unrated };
  const first = t3[0];
  const second = t3.find((s) => s.group !== first.group);
  if (second) return { status: 'confirmed', evidence: strip(first), also: strip(second), unrated };
  return { status: 'likely', evidence: strip(first), also: null, unrated };
}
