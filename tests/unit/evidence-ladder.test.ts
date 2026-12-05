// The evidence ladder for animal-to-park links (owner, 5 Dec 2026; species-locations README section 2).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parkLinkStatus, parseCommunityCount, rateSource, shortQuote } from '../../scripts/data/evidence-ladder.mjs';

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
const ladder = (e: unknown, g: Gbif = null, year = YEAR) => parkLinkStatus({ entry: e, gbif: g, catalogue, year });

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
