// Fetch step 3 (GBIF): species matching, the count rules and inclusion-exclusion, on recorded-shape fixtures.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { schemasFor } from '../../scripts/data/schema.mjs';
import { getState } from '../../scripts/data/states.mjs';

// Kerala's schema: its parks are the files in data/curated/parks/ (states/registry.json).
const KERALA = getState('kerala')!;
const { GbifEvidence } = schemasFor(KERALA);
const PARK_SLUGS = KERALA.parks;
import { baseParams, countRecords, parkPositions, preciseLimitM, precisionParams, readSpeciesMatch, splitPrecision } from '../../scripts/fetch/gbif.mjs';

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));

describe('species match', () => {
  it('takes an exact species match', () => {
    expect(readSpeciesMatch(fixture('gbif-match-exact.json'), 'Elephas maximus')).toMatchObject({ status: 'resolved', key: 5219461, rank: 'SPECIES' });
  });

  it('never guesses: no match or a higher-rank match is unresolved', () => {
    expect(readSpeciesMatch(fixture('gbif-match-fuzzy.json'), 'Elephas maximuss')).toMatchObject({ status: 'unresolved' });
    expect(readSpeciesMatch(fixture('gbif-match-genus.json'), 'Buceros')).toMatchObject({ status: 'unresolved', reason: expect.stringMatching(/HIGHERRANK/) });
    expect(readSpeciesMatch({ ...fixture('gbif-match-exact.json'), matchType: 'FUZZY' }, 'x')).toMatchObject({ status: 'unresolved' });
  });

  it('follows a synonym to its accepted name', () => {
    const syn = { ...fixture('gbif-match-exact.json'), status: 'SYNONYM', synonym: true, usageKey: 1, acceptedUsageKey: 5219461 };
    expect(readSpeciesMatch(syn, 'x')).toMatchObject({ status: 'resolved', key: 5219461 });
  });
});

describe('counting', () => {
  it('asks for records since 2015 within the radius, with coordinates, present and without geospatial issues', () => {
    const p = new URLSearchParams(baseParams(5219461, { lon: 77.16, lat: 9.47, radius_km: 15 }, { until: 2026 }));
    expect(Object.fromEntries(p)).toEqual({
      taxonKey: '5219461',
      geoDistance: '9.47,77.16,15km',
      year: '2015,2026',
      hasCoordinate: 'true',
      hasGeospatialIssue: 'false',
      occurrenceStatus: 'PRESENT',
      limit: '0',
    });
  });

  it('counts a record as evidence only when its precision is known and finer than the park radius and 5 km', () => {
    expect(preciseLimitM(15)).toBe(5000);
    expect(preciseLimitM(3)).toBe(3000);
    expect(precisionParams(5000)).toEqual({
      precise: [['coordinateUncertaintyInMeters', '0,4999.999']],
      obscured: [['coordinateUncertaintyInMeters', '5000,*']],
    });
  });

  it('splits records into precise, obscured and unknown precision', () => {
    // Elephants at Periyar: 65 records, 62 with hidden coordinates (about 31 km), none captive.
    expect(splitPrecision({ all: 65, precise: 1, obscured: 62 })).toEqual({ precise: 1, obscured: 62, unknown_precision: 2 });
    expect(splitPrecision({ all: 69, precise: 0, obscured: 69 })).toEqual({ precise: 0, obscured: 69, unknown_precision: 0 });
    expect(splitPrecision({ all: 10, precise: 0, obscured: 0 })).toEqual({ precise: 0, obscured: 0, unknown_precision: 10 });
  });

  it('never lets obscured or unknown-precision records confirm a link', async () => {
    const asked: string[] = [];
    const client = {
      json: async (url: string) => {
        asked.push(url);
        const q = new URL(url).searchParams;
        if (q.get('taxonKey') === '1') return { count: 0 };
        if (q.has('degreeOfEstablishment') || q.has('establishmentMeans')) return { count: 0 };
        const u = q.get('coordinateUncertaintyInMeters');
        if (u === '0,4999.999') return { count: 1 };
        if (u === '5000,*') return { count: 62 };
        return fixture('gbif-occurrence-count.json'); // 73
      },
    };
    const park = { lon: 77.16, lat: 9.47, radius_km: 15 };
    const c = await countRecords(client, 5219461, park);
    expect(c).toEqual({ total: 73, captive: 0, managed: 0, precise: 1, obscured: 62, unknown_precision: 10, precise_limit_m: 5000, kept: 1 });
    expect(asked).toHaveLength(5);
    expect(await countRecords(client, 1, park)).toMatchObject({ total: 0, kept: 0 });
  });

  it('subtracts captive records inside each band', async () => {
    const client = {
      json: async (url: string) => {
        const q = new URL(url).searchParams;
        const captive = q.has('degreeOfEstablishment');
        const managed = q.has('establishmentMeans');
        const band = q.get('coordinateUncertaintyInMeters');
        const table: Record<string, number> = { all: 40, precise: 30, obscured: 5 };
        const n = table[band === '0,2999.999' ? 'precise' : band === '3000,*' ? 'obscured' : 'all'];
        if (captive && managed) return { count: band ? 1 : 2 };
        if (captive) return { count: band === '0,2999.999' ? 4 : band ? 0 : 6 };
        if (managed) return { count: band === '0,2999.999' ? 2 : band ? 0 : 3 };
        return { count: n };
      },
    };
    const c = await countRecords(client, 9, { lon: 76.7, lat: 10.13, radius_km: 3 });
    // all 40-6-3+2 = 33; precise 30-4-2+1 = 25; obscured 5-0-0+1 = 6; unknown 33-25-6 = 2
    expect(c).toMatchObject({ precise: 25, obscured: 6, unknown_precision: 2, kept: 25, precise_limit_m: 3000 });
  });

  it('uses the sourced park position when there is one', () => {
    const parks = [{ slug: 'periyar', position: { lon: 77.16, lat: 9.47 }, radius_km: 15 }, { slug: 'thattekad', position: { lon: 76.7, lat: 10.13 }, radius_km: 3 }];
    const m = parkPositions(parks as never, { parks: { periyar: { position: { value: { lon: 77.18, lat: 9.5775 } } } } });
    expect(m.get('periyar')).toEqual({ lon: 77.18, lat: 9.5775, radius_km: 15, from: 'wikidata' });
    expect(m.get('thattekad')?.from).toBe('curated');
  });

  it('writes a snapshot the schema accepts, with counts for any subset of the known parks', () => {
    const all = Object.fromEntries(PARK_SLUGS.map((p: string) => [p, p === 'periyar' ? 3 : 0]));
    const snap = { source: 'GBIF.org', retrieved: '2026-12-05', licence: 'Counts only.', citation: 'GBIF.org (2026-12-05) GBIF Occurrence Search', since: 2015, records: { 'asian-elephant': all } };
    expect(GbifEvidence.safeParse(snap).success).toBe(true);
    // T12: the schema is a partial record, so a snapshot may count the curated parks only.
    expect(GbifEvidence.safeParse({ ...snap, records: { 'asian-elephant': { periyar: 3 } } }).success).toBe(true);
    expect(GbifEvidence.safeParse({ ...snap, records: { 'asian-elephant': { 'not-a-park': 3 } } }).success).toBe(false);
  });
});
