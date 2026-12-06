// The evidence ladder for animal-to-park links (owner, 5 Dec 2026; species-locations README section 2).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ebirdSource, parkLinkStatus, parseCommunityCount, rateSource, shortQuote } from '../../scripts/data/evidence-ladder.mjs';

const catalogue = JSON.parse(readFileSync('data/evidence/sources.json', 'utf8')).sources;
const YEAR = 2026;

const NTCA = 'https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf';
const MEE = 'https://ntca.gov.in/assets/uploads/Reports/MEE/MEE_TR_Report_2023.pdf';
const NCF = 'https://zenodo.org/records/3965815';
const JOTT = 'https://threatenedtaxa.org/index.php/JoTT/article/download/2311/3769';
const INAT = 'https://api.inaturalist.org/v1/observations?taxon_id=1&place_id=2';
const AMNH = 'https://amphibiansoftheworld.amnh.org/Amphibia/Anura/x';

const row = (url: string, tier: string | number | null, year: number | null, quote = 'A line from the source.') => ({
  source_title: `Title of ${url}`,
  url,
  tier,
  year,
  quote,
  checked_on: '2026-12-05',
});
const entry = (main: ReturnType<typeof row> | null, others: ReturnType<typeof row>[] = [], verdict = 'likely') => ({
  animal: 'x',
  park: 'periyar',
  verdict,
  ...(main ?? { source_title: null, url: null, tier: null, year: null, quote: null, checked_on: '2026-12-05' }),
  other_sources: others,
});
const gbif = (precise: number, extra: Record<string, number> = {}) => ({
  precise,
  ...extra,
  since: 2015,
  title: 'GBIF.org (2026-12-05) GBIF Occurrence Search',
  url: 'https://www.gbif.org/occurrence/search',
  year: 2026,
  checked_on: '2026-12-05',
  licence: 'Counts only.',
});
const inat = (records: number, observers: number, since = 2016) =>
  row(INAT, '2', 2026, `${records} research-grade records since ${since}; ${records} with true coordinates, from ${observers} observers`);
type Gbif = Parameters<typeof parkLinkStatus>[0]['gbif'];
type Ebird = ReturnType<typeof ebirdSource>;
const ladder = (e: unknown, g: Gbif = null, year = YEAR, eb: Ebird = null) => parkLinkStatus({ entry: e, gbif: g, catalogue, year, ebird: eb });
// eBird (step E1): a park's sample of recent checklists at its own hotspots, and one bird's counts in it.
const EB_META = { licence: 'Counts of checklists only.', citation: 'eBird. Available: https://www.ebird.org.' };
const ebPark = (checklists = 40, from = '2024-03-01', to = '2026-11-30') => ({
  read_on: '2026-12-06',
  checklists,
  from,
  to,
  hotspots: [{ id: 'L3789514', name: 'Thattekkad Bird Sanctuary--General Area' }, { id: 'L2726505', name: 'Thattekad Bird Sanctuary--Urulanthanni' }],
});
const eb = (checklists: number, observers: number, latest = '2026-11-30', park = ebPark()) =>
  ebirdSource({ checklists, observers, latest }, park, EB_META, YEAR);

describe('tier 1: an official report or paper that names the animal in the park', () => {
  it('confirms on its own, and names the source with its year', () => {
    const r = ladder(entry(row(NTCA, '1', 2023), [], 'confirmed'));
    expect(r.status).toBe('confirmed');
    expect(r.evidence).toMatchObject({ tier: 1, kind: 'report', name: 'the national tiger survey report', url: NTCA, year: 2023, checked_on: '2026-12-05' });
    expect(r.also).toBeNull();
  });

  it('confirms at exactly 15 years old', () => {
    expect(ladder(entry(row(JOTT, '1', 2011))).status).toBe('confirmed');
  });

  it('drops to tier 3 when older than 15 years: alone it is only likely', () => {
    const r = ladder(entry(row(JOTT, '1', 2010)));
    expect(r.status).toBe('likely');
    expect(r.evidence?.tier).toBe(3);
  });

  it('is ignored when older than 30 years', () => {
    expect(ladder(entry(row(JOTT, '1', 1995))).status).toBe('unconfirmed');
  });
});

describe('tier 2: community records with true coordinates', () => {
  it('confirms with 5 or more records from 3 or more people in the last 10 years', () => {
    const r = ladder(entry(inat(16, 13), [], 'confirmed'));
    expect(r.status).toBe('confirmed');
    expect(r.evidence).toMatchObject({ tier: 2, kind: 'community', name: 'iNaturalist', records: 16, observers: 13, since: 2016, quote: null });
  });

  it('needs 3 people and 5 records: fewer is a supporting source only', () => {
    expect(ladder(entry(inat(9, 2))).evidence?.tier).toBe(3);
    expect(ladder(entry(inat(4, 4))).status).toBe('likely');
  });

  it('counts only records from the last 10 years as tier 2', () => {
    expect(ladder(entry(inat(20, 10, 2015))).evidence?.tier).toBe(3);
    expect(ladder(entry(inat(20, 10, 2016))).evidence?.tier).toBe(2);
  });

  it('never counts blurred records', () => {
    const blurred = row(INAT, null, 2026, '24 research-grade records since 2016; 0 with true coordinates, from 0 observers; all blurred');
    expect(ladder(entry(null, [blurred], 'not found')).status).toBe('unconfirmed');
    expect(parseCommunityCount('0 records in the place')).toEqual({ records: 0, since: null, precise: 0, observers: 0 });
  });
});

describe('tier 3: supporting sources', () => {
  it('one supporting source makes a link likely', () => {
    const r = ladder(entry(row(NTCA, '3', 2023)));
    expect(r.status).toBe('likely');
    expect(r.evidence?.name).toBe('the national tiger survey report');
  });

  it('two independent supporting sources confirm it, and both are named', () => {
    const r = ladder(entry(row(NCF, '3', 2006)), gbif(5));
    expect(r.status).toBe('confirmed');
    expect(r.evidence?.kind).toBe('survey');
    expect(r.also).toMatchObject({ kind: 'gbif', records: 5, since: 2015 });
  });

  it('counts GBIF and iNaturalist once together, as they are not independent', () => {
    const r = ladder(entry(inat(2, 2)), gbif(40));
    expect(r.status).toBe('likely');
    expect(r.evidence?.kind).toBe('community');
  });

  it('counts two reports from one body (NTCA) once', () => {
    expect(ladder(entry(row(NTCA, '3', 2023), [row(MEE, '3', 2023)])).status).toBe('likely');
  });

  it('takes GBIF only from precise records, at 3 or more', () => {
    expect(ladder(null, gbif(3)).status).toBe('likely');
    expect(ladder(null, gbif(2)).status).toBe('unconfirmed');
  });

  it('never counts obscured or unknown-precision GBIF records', () => {
    expect(ladder(null, gbif(0, { obscured: 300, unknown_precision: 40 })).status).toBe('unconfirmed');
    expect(ladder(entry(row(NCF, '3', 2006)), gbif(0, { obscured: 300 })).status).toBe('likely');
  });
});

describe('eBird checklists at the park\'s own hotspots (coordinator, 6 Dec 2026, by the owner\'s ladder)', () => {
  it('confirms alone at 5 or more sampled checklists from 3 or more observers (tier 2)', () => {
    const r = ladder(null, null, YEAR, eb(39, 26, '2026-11-14', ebPark(68, '2019-05-17', '2026-11-14')));
    expect(r.status).toBe('confirmed');
    expect(r.also).toBeNull();
    expect(r.evidence).toMatchObject({ tier: 2, kind: 'ebird', name: 'eBird', records: 39, observers: 26, sampled: 68, since: 2019, until: 2026, url: 'https://ebird.org/hotspot/L3789514', checked_on: '2026-12-06', quote: null });
    expect(r.evidence).not.toHaveProperty('group');
  });

  it('is only supporting (tier 3) with 1 to 4 checklists, or fewer than 3 observers', () => {
    expect(eb(4, 4)?.tier).toBe(3);
    expect(eb(5, 3)?.tier).toBe(2);
    expect(eb(30, 2)?.tier).toBe(3);
    expect(eb(1, 1)?.tier).toBe(3);
    const r = ladder(null, null, YEAR, eb(3, 1));
    expect(r.status).toBe('likely');
    expect(r.evidence).toMatchObject({ kind: 'ebird', records: 3, observers: 1, sampled: 40 });
  });

  it('never counts a bird on no sampled checklist (an all-time hotspot list is not enough)', () => {
    expect(ebirdSource({ checklists: 0, observers: 0, latest: '2026-11-30' }, ebPark(), EB_META, YEAR)).toBeNull();
    expect(ebirdSource(undefined, ebPark(), EB_META, YEAR)).toBeNull();
    expect(ebirdSource({ checklists: 3, observers: 2, latest: '2026-11-30' }, null, EB_META, YEAR)).toBeNull();
    expect(ladder(null, null, YEAR, null).status).toBe('unconfirmed');
  });

  it('counts only checklists from the last 10 years', () => {
    expect(eb(20, 10, '2016-06-01')?.tier).toBe(2);
    expect(eb(20, 10, '2015-06-01')).toBeNull();
  });

  it('counts eBird, iNaturalist and GBIF once together: a tier 3 eBird count with GBIF stays likely', () => {
    expect(ladder(null, gbif(40), YEAR, eb(3, 2)).status).toBe('likely');
    expect(ladder(entry(inat(2, 2)), null, YEAR, eb(4, 3)).status).toBe('likely');
    expect(ladder(entry(inat(2, 2)), gbif(9), YEAR, eb(4, 3)).status).toBe('likely');
  });

  it('confirms on its own at tier 2, whatever GBIF says', () => {
    const r = ladder(null, gbif(3), YEAR, eb(12, 8));
    expect(r.status).toBe('confirmed');
    expect(r.evidence?.kind).toBe('ebird');
    expect(r.also).toBeNull();
  });

  it('with an independent report, a tier 3 count confirms, the report named first', () => {
    const r = ladder(entry(row(NCF, '3', 2006)), gbif(10), YEAR, eb(2, 2));
    expect(r.status).toBe('confirmed');
    expect(r.evidence?.kind).toBe('survey');
    expect(r.also?.kind).toBe('ebird'); // eBird is named before GBIF as the second source
  });

  it('as a lone supporting source, is named after a report but before GBIF', () => {
    expect(ladder(null, gbif(50), YEAR, eb(2, 1)).evidence?.kind).toBe('ebird');
    expect(ladder(entry(row(NTCA, '3', 2023)), null, YEAR, eb(2, 1)).evidence?.kind).toBe('report');
  });

  it('a tier 1 report still decides over a tier 2 count', () => {
    expect(ladder(entry(row(NTCA, '1', 2023)), null, YEAR, eb(30, 20)).evidence?.kind).toBe('report');
  });
});

describe('tier 4 and the rest', () => {
  it('never counts range statements, unrated rows or sources missing from the list', () => {
    const r = ladder(entry(row(AMNH, '4', 2026), [row(NCF, null, 2006)], 'not found'));
    expect(r.status).toBe('unconfirmed');
    expect(r.evidence).toBeNull();
  });

  it('reports a rated source that is not in data/evidence/sources.json', () => {
    const r = ladder(entry(row('https://example.org/report.pdf', '1', 2024)));
    expect(r.status).toBe('unconfirmed');
    expect(r.unrated).toEqual(['https://example.org/report.pdf']);
  });

  it('marks a contradicted link, which the build leaves out', () => {
    const r = ladder(entry(row(NTCA, '1', 2023), [], 'contradicted'), gbif(50));
    expect(r.status).toBe('contradicted');
  });

  it('measures age from the year it is applied in', () => {
    const e = entry(row(NTCA, '1', 2023));
    expect(ladder(e, null, 2038).status).toBe('confirmed');
    expect(ladder(e, null, 2039).status).toBe('likely');
    expect(rateSource({ url: NTCA, year: 2023, quote: null, tier: 1 }, catalogue[0], 2054)).toBeNull();
  });

  it('shortens long quotes at a word', () => {
    const q = shortQuote('word '.repeat(80));
    expect(q!.length).toBeLessThanOrEqual(224);
    expect(q!.endsWith('word ...')).toBe(true);
    expect(shortQuote('  ')).toBeNull();
  });
});
