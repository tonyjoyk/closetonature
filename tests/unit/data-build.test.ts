import { describe, expect, it } from 'vitest';
import { buildData, decideLinks, loadInputs, mergeFields, unconfirmedLinks } from '../../scripts/data/build-data.mjs';
import { CuratedAnimal, RISK_NUMBER, fact, linkFact } from '../../scripts/data/schema.mjs';
import { z } from 'zod';

const draft = (value: unknown) => ({ value, status: 'draft', basis: 'From general knowledge.' });
const sourced = (value: unknown) => ({ value, status: 'sourced', basis: 'Fetched.', source: { name: 'Wikidata', retrieved: '2026-12-05', licence: 'CC0' } });

describe('risk number (LR-S6)', () => {
  it('has one number per category and none for data deficient or not evaluated', () => {
    expect(RISK_NUMBER).toEqual({ LC: 1, NT: 3, VU: 5, EN: 7, CR: 9, EW: 10, DD: null, NE: null });
  });
});

describe('fact schema', () => {
  it('rejects a source URL on a draft fact (rule C-6)', () => {
    const r = fact(z.string()).safeParse({ ...draft('x'), source: { name: 'Somewhere', url: 'https://example.org/' } });
    expect(r.success).toBe(false);
  });

  it('rejects a draft link', () => {
    expect(linkFact().safeParse(draft('https://en.wikipedia.org/wiki/Elephant')).success).toBe(false);
    expect(linkFact().safeParse(sourced('https://en.wikipedia.org/wiki/Elephant')).success).toBe(true);
  });

  it('needs a source and date on a sourced fact, and a name and date on a checked fact', () => {
    expect(fact(z.string()).safeParse({ value: 'x', status: 'sourced', basis: 'b' }).success).toBe(false);
    expect(fact(z.string()).safeParse({ value: 'x', status: 'checked', basis: 'b' }).success).toBe(false);
    expect(fact(z.string()).safeParse({ value: 'x', status: 'checked', basis: 'b', checked_by: 'A. Person', checked_on: '2026-12-05' }).success).toBe(true);
  });

  it('limits relatives to five and puts risky ways last', () => {
    const base = { slug: 'x', group: 'birds', scientific_name: 'X y', common_name: draft('X'), parks: draft(['periyar']) };
    expect(CuratedAnimal.safeParse({ ...base, relatives: draft(['a', 'b', 'c', 'd', 'e', 'f']) }).success).toBe(false);
    const ways = [
      { kind: 'road-drive', text: 'Drive', risky: true, risk_note: 'Careful.' },
      { kind: 'boat', text: 'Boat', risky: false },
    ];
    expect(CuratedAnimal.safeParse({ ...base, ways_to_see: draft(ways) }).success).toBe(false);
    expect(CuratedAnimal.safeParse({ ...base, ways_to_see: draft([...ways].reverse()) }).success).toBe(true);
  });
});

describe('merge rules (plan 2.4)', () => {
  it('lets a source beat a draft, and a checked value beat both', () => {
    const warnings: string[] = [];
    const curated = { risk_category: draft('VU'), common_name: { ...draft('Hornbill'), status: 'checked', checked_by: 'A', checked_on: '2026-12-05' } };
    const out = mergeFields(curated, { risk_category: sourced('EN'), common_name: sourced('Great hornbill') }, ['risk_category', 'common_name'], warnings, 't');
    expect(out.risk_category.value).toBe('EN');
    expect(out.risk_category.status).toBe('sourced');
    expect(out.common_name.value).toBe('Hornbill');
  });

  it('ignores fields a source may not set', () => {
    const warnings: string[] = [];
    const out = mergeFields({ spotting: draft(5) }, { spotting: sourced(9) }, ['risk_category'], warnings, 't');
    expect(out.spotting.value).toBe(5);
    expect(warnings).toHaveLength(1);
  });

  it('publishes author links by audit agreement or GBIF records', () => {
    const links = decideLinks({
      author: ['periyar', 'thattekad', 'wayanad'],
      authorStatus: 'draft',
      blindParks: ['periyar'],
      gbifRecords: { thattekad: 25, wayanad: 2 },
      disputedParks: new Set<string>(),
    });
    expect(links.map((l) => [l.park, l.evidence])).toEqual([
      ['periyar', 'listed'],
      ['thattekad', 'seen-often'],
    ]);
  });

  it('never publishes a park the author did not list, however many GBIF records it has', () => {
    const links = decideLinks({
      author: ['periyar'],
      authorStatus: 'draft',
      blindParks: ['periyar'],
      gbifRecords: { periyar: 4, chinnar: 40, aralam: 3 },
      disputedParks: new Set<string>(),
    });
    expect(links.map((l) => [l.park, l.evidence])).toEqual([['periyar', 'seen-sometimes']]);
  });

  it('accepts GBIF counts for some parks only, and the build ignores counts at parks the author did not list', () => {
    const inputs = loadInputs();
    inputs.gbif = { source: 'GBIF.org', retrieved: '2026-12-05', licence: 'Counts only.', since: 2015, records: { 'asian-elephant': { kumarakom: 50 } } };
    const r = buildData(inputs);
    expect(r.errors).toEqual([]);
    const el = r.animals.find((a: { slug: string }) => a.slug === 'asian-elephant');
    expect(el?.parks.map((l: { park: string }) => l.park)).not.toContain('kumarakom');
  });

  it('drops disputed links, and publishes author links before the blind audit exists', () => {
    const links = decideLinks({ author: ['periyar', 'wayanad'], authorStatus: 'draft', blindParks: null, gbifRecords: null, disputedParks: new Set(['wayanad']) });
    expect(links.map((l) => l.park)).toEqual(['periyar']);
  });
});

describe('interim unconfirmed park rule (owner, 5 Dec 2026)', () => {
  it('publishes the author parks the blind audit marked unsure, and none it contradicts', () => {
    const links = unconfirmedLinks({
      author: ['silent-valley', 'parambikulam', 'periyar'],
      authorStatus: 'draft',
      blindEntry: { parks: [], parks_unsure: ['parambikulam', 'periyar', 'thattekad'] },
      gbifRecords: { parambikulam: 2 },
    });
    expect(links.map((l) => [l.park, l.evidence, l.status, l.records])).toEqual([
      ['parambikulam', 'listed', 'draft', 2],
      ['periyar', 'listed', 'draft', null],
    ]);
  });

  it('publishes the author parks when the audit has no entry for the animal', () => {
    const links = unconfirmedLinks({ author: ['periyar'], authorStatus: 'draft', blindEntry: undefined, gbifRecords: null });
    expect(links.map((l) => l.park)).toEqual(['periyar']);
  });

  it('leaves confirmed animals alone and marks the fallback in the published data', () => {
    const inputs = loadInputs();
    inputs.blind = {
      animals: {
        x: { parks: [], parks_unsure: ['periyar'] },
        y: { parks: ['wayanad'] },
        z: { parks: ['wayanad'], parks_unsure: [] },
      },
    };
    inputs.disputes = { disputes: [{ animal: 'x', field: 'parks', park: 'periyar', reason: 'Author list only; the audit is unsure.' }] };
    inputs.gbif = null;
    const mk = (slug: string, parks: string[]) => ({ file: `data/curated/animals/${slug}.json`, data: { slug, group: 'birds', scientific_name: `X ${slug}`, common_name: draft(slug.toUpperCase()), parks: draft(parks) } });
    inputs.animals = [mk('x', ['periyar']), mk('y', ['wayanad', 'periyar']), mk('z', ['periyar'])];
    const r = buildData(inputs);
    // z: the audit named its parks and left periyar out, so the fallback does not apply.
    expect(r.errors.join('\n')).toMatch(/z\.json: no published park/);
    expect(r.errors.join('\n')).not.toMatch(/x\.json|y\.json/);
    expect(r.warnings.join('\n')).toMatch(/x: no park passed the link rule; publishing periyar as "unconfirmed"/);
  });
});

describe('build on the repo data', () => {
  it('builds without errors, with pin counts equal to linked animals and no scientific names published', () => {
    const r = buildData(loadInputs());
    expect(r.errors).toEqual([]);
    for (const a of r.index.animals) expect(['confirmed', 'unconfirmed']).toContain(a.parks_status);
    for (const p of r.index.parks) {
      expect(p.count).toBe(r.index.animals.filter((a: { parks: string[] }) => a.parks.includes(p.slug)).length);
    }
    const published = JSON.stringify([r.index, r.animals]).toLowerCase();
    for (const n of r.scientificNames) expect(published).not.toContain(n.toLowerCase());
  });

  it('fails on an animal with no published park', () => {
    const inputs = loadInputs();
    // Remove one park file so the animal points at a park that is not published.
    inputs.parks = inputs.parks.filter((p: { data: { slug: string } }) => p.data.slug !== 'kumarakom');
    inputs.animals = [{ file: 'data/curated/animals/x.json', data: { slug: 'x', group: 'birds', scientific_name: 'X y', common_name: draft('X'), parks: draft(['kumarakom']) } }];
    const r = buildData(inputs);
    expect(r.errors.join('\n')).toMatch(/unknown park "kumarakom"/);
    expect(r.errors.join('\n')).toMatch(/no published park/);
  });
});
