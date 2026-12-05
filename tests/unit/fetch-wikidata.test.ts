// Fetch step 1 (Wikidata): parsing and the "never guess" rules, on recorded-shape fixtures.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SourceSnapshot } from '../../scripts/data/schema.mjs';
import {
  POSITION_CONFLICT_KM,
  bestStatements,
  buildWikidataSnapshot,
  parseNameMatches,
  parseRedirects,
  placeQuery,
  readPlace,
  readTaxon,
  resolvePlace,
  resolveTaxon,
  taxonQuery,
} from '../../scripts/fetch/wikidata.mjs';

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const taxa = fixture('wikidata-entities-taxa.json').entities;
const places = fixture('wikidata-entities-places.json').entities;
const entities = { ...taxa, ...places };
const IUCN = 'https://www.iucnredlist.org/details/$1/0';

describe('queries', () => {
  it('escapes quotes in names', () => {
    expect(taxonQuery(['Elephas maximus', 'Odd "name"'])).toContain('"Odd \\"name\\""');
    expect(placeQuery(['Kochi'], 'Q486972')).toContain('"Kochi"@en');
    expect(placeQuery(['Kochi'], 'Q486972')).toContain('wd:Q486972');
  });

  it('reads SPARQL answers into name -> item ids', () => {
    const m = parseNameMatches(fixture('wikidata-sparql-taxa.json'));
    expect(m.get('Elephas maximus')).toEqual(['Q133006']);
    expect(m.get('Nasikabatrachus sahyadrensis')).toEqual(['Q311152']);
    expect(m.has('Notarealus speciesus')).toBe(false);
  });
});

describe('reading a taxon', () => {
  it('reads label, Wikipedia link, Red List category, IUCN link and images', () => {
    const t = readTaxon(taxa.Q133006, IUCN);
    expect(t.label).toBe('Asian elephant');
    expect(t.enwiki).toEqual({ title: 'Asian elephant', url: 'https://en.wikipedia.org/wiki/Asian_elephant' });
    expect(t.risk).toEqual({ code: 'EN', item: 'Q96377276' });
    expect(t.iucnId).toBe('7140');
    expect(t.iucnUrl).toBe('https://www.iucnredlist.org/details/7140/0');
    expect(t.images[0]).toBe('Elephas maximus (Bandipur).jpg');
    expect(readTaxon(taxa.Q311152, IUCN).risk?.code).toBe('NT');
    expect(readTaxon(taxa.Q232768, IUCN).risk?.code).toBe('VU');
  });

  it('uses preferred statements over normal ones and never deprecated ones', () => {
    const e = structuredClone(taxa.Q133006);
    const st = e.claims.P141[0];
    e.claims.P141 = [
      { ...st, rank: 'deprecated', mainsnak: { ...st.mainsnak, datavalue: { type: 'wikibase-entityid', value: { id: 'Q219127' } } } },
      { ...st, rank: 'normal', mainsnak: { ...st.mainsnak, datavalue: { type: 'wikibase-entityid', value: { id: 'Q278113' } } } },
      { ...st, rank: 'preferred' },
    ];
    expect(bestStatements(e, 'P141')).toHaveLength(1);
    expect(readTaxon(e).risk?.code).toBe('EN');
  });

  it('does not pick between two statuses of the same rank', () => {
    const e = structuredClone(taxa.Q133006);
    const st = e.claims.P141[0];
    e.claims.P141 = [st, { ...st, mainsnak: { ...st.mainsnak, datavalue: { type: 'wikibase-entityid', value: { id: 'Q278113' } } } }];
    const t = readTaxon(e);
    expect(t.risk).toMatchObject({ error: expect.stringMatching(/several Red List statuses/) });
  });
});

describe('never guess', () => {
  it('leaves zero or several taxon matches unresolved', () => {
    expect(resolveTaxon([], undefined)).toMatchObject({ status: 'unresolved', reason: expect.stringMatching(/no Wikidata item/) });
    expect(resolveTaxon(['Q1', 'Q2'], undefined)).toMatchObject({ status: 'unresolved', candidates: ['Q1', 'Q2'] });
    expect(resolveTaxon(['Q1'], undefined)).toMatchObject({ status: 'resolved', id: 'Q1' });
  });

  it('uses an explicit wikidata_id from the curated file without searching', () => {
    expect(resolveTaxon(['Q1', 'Q2'], 'Q2')).toMatchObject({ status: 'resolved', id: 'Q2' });
    expect(resolveTaxon([], 'Q19939')).toMatchObject({ status: 'resolved', id: 'Q19939', taxonNameMatches: false });
    const r = resolvePlace({ curatedId: 'Q548153', names: ['Periyar Tiger Reserve'], matches: new Map(), entities, polygons: null });
    expect(r).toMatchObject({ status: 'resolved', id: 'Q548153', via: 'curated wikidata_id' });
  });

  it('leaves a park with no exact name match unresolved', () => {
    const matches = parseNameMatches(fixture('wikidata-sparql-parks.json'));
    const r = resolvePlace({ curatedId: undefined, names: ['Periyar Tiger Reserve', 'Periyar'], matches, entities, polygons: null });
    expect(r.status).toBe('unresolved');
  });

  it('picks between several places only by an exact label, else leaves them unresolved', () => {
    const matches = new Map([['Kochi', ['Q1800', 'Q548153']]]);
    expect(resolvePlace({ curatedId: undefined, names: ['Kochi'], matches, entities, polygons: null })).toMatchObject({ status: 'resolved', id: 'Q1800' });
    const two = structuredClone(entities);
    two.Q548153.labels.en.value = 'Kochi';
    expect(resolvePlace({ curatedId: undefined, names: ['Kochi'], matches, entities: two, polygons: null })).toMatchObject({ status: 'unresolved' });
  });

  it('ignores candidates outside Kerala', () => {
    const far = structuredClone(entities);
    far.Q1800.claims.P625[0].mainsnak.datavalue.value.latitude = 35.0;
    const r = resolvePlace({ curatedId: undefined, names: ['Kochi'], matches: new Map([['Kochi', ['Q1800']]]), entities: far, polygons: null });
    expect(r.status).toBe('unresolved');
  });
});

describe('reading a place', () => {
  it('reads coordinates and an https official website, and refuses http', () => {
    const p = readPlace(places.Q548153);
    expect(p.position).toEqual({ lon: 77.18, lat: 9.5775 });
    expect(p.website).toBe('https://www.keralatourism.org/periyar/periyar-tiger-reserve.php');
    const t = readPlace(places.Q6772512);
    expect(t.website).toBeNull();
    expect(t.websiteError).toMatch(/not https/);
  });
});

describe('Wikipedia redirects', () => {
  it('follows a redirect to the final title and drops missing pages', () => {
    const titles = ['Aralam Wildlife Sanctuary', 'Asian elephant', 'Indian purple frog', 'Not a real page xyz'];
    const m = parseRedirects(fixture('wikipedia-redirects.json'), titles);
    expect(m.get('Aralam Wildlife Sanctuary')).toBe('Aralam Butterfly Sanctuary');
    expect(m.get('Indian purple frog')).toBe('Purple frog');
    expect(m.get('Asian elephant')).toBe('Asian elephant');
    expect(m.has('Not a real page xyz')).toBe(false);
  });
});

describe('snapshot', () => {
  const curated = {
    animals: [
      { slug: 'asian-elephant', scientific_name: 'Elephas maximus', common_name: 'Asian elephant', risk_category: 'EN', parks: ['periyar'] },
      { slug: 'purple-frog', scientific_name: 'Nasikabatrachus sahyadrensis', common_name: 'Purple frog', risk_category: 'EN', parks: ['periyar'] },
      { slug: 'nothing', scientific_name: 'Notarealus speciesus', common_name: 'Nothing', parks: ['periyar'] },
    ],
    parks: [
      { slug: 'periyar', wikidata_id: 'Q548153', name: 'Periyar Tiger Reserve', short_name: 'Periyar', position: { lon: 77.17, lat: 9.56 }, radius_km: 15 },
      { slug: 'thattekad', name: 'Thattekad Bird Sanctuary', short_name: 'Thattekad', position: { lon: 76.7, lat: 10.13 }, radius_km: 3 },
      { slug: 'wayanad', name: 'Wayanad Wildlife Sanctuary', short_name: 'Wayanad', position: { lon: 76.25, lat: 11.7 }, radius_km: 10 },
    ],
    towns: [],
  };
  const build = (extra = {}) =>
    buildWikidataSnapshot({
      curated: curated as never,
      taxonMatches: parseNameMatches(fixture('wikidata-sparql-taxa.json')),
      parkMatches: parseNameMatches(fixture('wikidata-sparql-parks.json')),
      townMatches: new Map(),
      entities,
      iucnFormatter: IUCN,
      polygons: null,
      retrieved: '2026-12-05',
      ...extra,
    });

  it('writes sourced facts that match the schema, and reports mismatches', () => {
    const { snapshot, report } = build();
    expect(SourceSnapshot.safeParse(snapshot).success).toBe(true);
    const el = snapshot.animals['asian-elephant'];
    expect(el.wikidata_id).toBe('Q133006');
    expect(el.common_name).toMatchObject({ value: 'Asian elephant', status: 'sourced' });
    expect(el.risk_category).toMatchObject({ value: 'EN', source: { name: 'IUCN Red List category, read from Wikidata', url: 'https://www.iucnredlist.org/details/7140/0', retrieved: '2026-12-05' } });
    expect(el.wikipedia.value).toBe('https://en.wikipedia.org/wiki/Asian_elephant');
    expect(report.animals['purple-frog']).toMatchObject({ risk: 'NT', draft_risk: 'EN', risk_mismatch: true });
    expect(report.animals.nothing.status).toBe('unresolved');
    expect(snapshot.animals.nothing).toBeUndefined();
  });

  it('keeps the curated name when the label differs, and keeps the curated casing when it matches', () => {
    const { snapshot } = build();
    expect(snapshot.animals['purple-frog'].common_name.value).toBe('Purple frog'); // label is "Purple Frog"
    expect(snapshot.parks.periyar.name).toBeUndefined(); // label is "Periyar National Park"
  });

  it(`keeps the curated position when Wikidata is more than ${POSITION_CONFLICT_KM} km away, and logs it`, () => {
    const { snapshot, report } = build();
    expect(snapshot.parks.thattekad.position).toBeUndefined(); // Wikidata is about 49 km off
    expect(snapshot.parks.wayanad.position).toBeUndefined(); // about 14 km off
    expect(snapshot.parks.periyar.position?.value).toEqual({ lon: 77.18, lat: 9.5775 }); // under 5 km
    expect(report.position_conflicts.map((c: { slug: string }) => c.slug).sort()).toEqual(['thattekad', 'wayanad']);
    expect(report.parks.thattekad.position_note).toMatch(/kept the curated position/);
  });

  it('takes an https official website only', () => {
    const { snapshot } = build();
    expect(snapshot.parks.periyar.official_url?.value).toBe('https://www.keralatourism.org/periyar/periyar-tiger-reserve.php');
    expect(snapshot.parks.thattekad.official_url).toBeUndefined();
  });

  it('records the final Wikipedia title after a redirect', () => {
    const { snapshot, report } = build({ enwikiFinal: new Map([['Purple frog', 'Indian purple frog']]) });
    expect(snapshot.animals['purple-frog'].wikipedia.value).toBe('https://en.wikipedia.org/wiki/Indian_purple_frog');
    expect(report.animals['purple-frog'].enwiki).toMatchObject({ title: 'Indian purple frog', redirected_from: 'Purple frog' });
  });
});
