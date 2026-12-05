// Fetch step 3 (GBIF): species matching, the count rules and inclusion-exclusion, on recorded-shape fixtures.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GbifEvidence, PARK_SLUGS } from '../../scripts/data/schema.mjs';
import { EXCLUDE, baseParams, combosToAsk, countRecords, keptCount, parkPositions, readSpeciesMatch } from '../../scripts/fetch/gbif.mjs';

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
    expect(EXCLUDE.uncertain).toEqual([['coordinateUncertaintyInMeters', '10000.001,*']]);
  });

  it('leaves out captive, managed and imprecise records once each', () => {
    expect(keptCount(73, { captive: 0, managed: 0, uncertain: 70 })).toBe(3);
    const counts = { captive: 10, managed: 5, uncertain: 20, 'captive+managed': 5, 'captive+uncertain': 2, 'managed+uncertain': 1, 'captive+managed+uncertain': 1 };
    expect(keptCount(100, counts)).toBe(72);
    expect(keptCount(0, {})).toBe(0);
  });

  it('only asks for overlaps between sets that are not empty', () => {
    expect(combosToAsk({ captive: 0, managed: 0, uncertain: 70 })).toEqual([]);
    expect(combosToAsk({ captive: 2, managed: 0, uncertain: 70 })).toEqual([['captive', 'uncertain']]);
  });

  it('counts with a stub client and skips the rest when there are no records', async () => {
    const asked: string[] = [];
    const client = {
      json: async (url: string) => {
        asked.push(url);
        const q = new URL(url).searchParams;
        if (q.get('taxonKey') === '1') return { count: 0 };
        if (q.has('coordinateUncertaintyInMeters')) return { count: 70 };
        if (q.has('degreeOfEstablishment') || q.has('establishmentMeans')) return { count: 0 };
        return fixture('gbif-occurrence-count.json');
      },
    };
    const park = { lon: 77.16, lat: 9.47, radius_km: 15 };
    expect(await countRecords(client, 5219461, park)).toEqual({ total: 73, captive: 0, managed: 0, uncertain: 70, kept: 3 });
    expect(asked).toHaveLength(4);
    expect(await countRecords(client, 1, park)).toEqual({ total: 0, kept: 0 });
    expect(asked).toHaveLength(5);
  });

  it('uses the sourced park position when there is one', () => {
    const parks = [{ slug: 'periyar', position: { lon: 77.16, lat: 9.47 }, radius_km: 15 }, { slug: 'thattekad', position: { lon: 76.7, lat: 10.13 }, radius_km: 3 }];
    const m = parkPositions(parks as never, { parks: { periyar: { position: { value: { lon: 77.18, lat: 9.5775 } } } } });
    expect(m.get('periyar')).toEqual({ lon: 77.18, lat: 9.5775, radius_km: 15, from: 'wikidata' });
    expect(m.get('thattekad')?.from).toBe('curated');
  });

  it('writes a snapshot the schema accepts, which needs a count for every park', () => {
    const all = Object.fromEntries(PARK_SLUGS.map((p: string) => [p, p === 'periyar' ? 3 : 0]));
    const snap = { source: 'GBIF.org', retrieved: '2026-12-05', licence: 'Counts only.', citation: 'GBIF.org (2026-12-05) GBIF Occurrence Search', since: 2015, records: { 'asian-elephant': all } };
    expect(GbifEvidence.safeParse(snap).success).toBe(true);
    expect(GbifEvidence.safeParse({ ...snap, records: { 'asian-elephant': { periyar: 3 } } }).success).toBe(false);
  });
});
