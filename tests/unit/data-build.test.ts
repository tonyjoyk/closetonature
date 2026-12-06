import { describe, expect, it } from 'vitest';
import { buildData, ladderLinks, loadInputs, mergeFields, plainCredit } from '../../scripts/data/build-data.mjs';
import { CuratedAnimal, CuratedLightAnimal, RISK_NUMBER, fact, kindGroup, linkFact } from '../../scripts/data/schema.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

const draft = (value: unknown) => ({ value, status: 'draft', basis: 'From general knowledge.' });
const sourced = (value: unknown) => ({ value, status: 'sourced', basis: 'Fetched.', source: { name: 'Wikidata', retrieved: '2026-12-05', licence: 'CC0' } });
// Every published animal has a photo (more-animals plan, section 4). Test animals get one, with its files.
const photo = () => ({
  value: { file_page: 'https://commons.wikimedia.org/wiki/File:X.jpg', author: 'A. Person', credit_short: 'A. Person, CC BY 4.0', licence: 'CC BY 4.0', licence_url: 'https://creativecommons.org/licenses/by/4.0' },
  status: 'sourced',
  basis: 'Fetched.',
  source: { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:X.jpg', licence: 'CC BY 4.0', retrieved: '2026-12-05' },
});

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
});

describe('park links by the evidence ladder (owner, 5 Dec 2026)', () => {
  const catalogue = loadInputs().evidenceSources.sources;
  const gbifFile = (records: Record<string, Record<string, number>>) => ({
    source: 'GBIF.org',
    retrieved: '2026-12-05',
    licence: 'Counts only.',
    citation: 'GBIF.org (2026-12-05) GBIF Occurrence Search https://www.gbif.org/occurrence/search',
    since: 2015,
    records,
  });
  const ntca = {
    animal: 'x',
    park: 'periyar',
    verdict: 'confirmed',
    tier: 1,
    source_title: 'Status of Tigers 2022',
    url: 'https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf',
    year: 2023,
    quote: 'PERIYAR TIGER RESERVE ... tigers were identified',
    checked_on: '2026-12-05',
  };
  const run = (author: string[], pairs: Record<string, unknown>, gbif: unknown = null, notes: Record<string, string> = {}) => {
    const warnings: string[] = [];
    const links = ladderLinks({ slug: 'x', author, notes, evidenceByPair: new Map(Object.entries(pairs)), gbif, catalogue, year: 2026, warnings });
    return { links, warnings };
  };

  it('keeps every author park, each with a status: confirmed, likely or unconfirmed', () => {
    const { links } = run(['wayanad', 'periyar', 'thattekad'], { 'x|periyar': ntca }, gbifFile({ x: { thattekad: 25, wayanad: 2 } }));
    expect(links.map((l: { park: string; status: string }) => [l.park, l.status])).toEqual([
      ['periyar', 'confirmed'],
      ['thattekad', 'likely'],
      ['wayanad', 'unconfirmed'],
    ]);
    expect(links[0].evidence).toMatchObject({ tier: 1, year: 2023, name: 'the national tiger survey report' });
    expect(links[1].evidence).toMatchObject({ kind: 'gbif', records: 25 });
    expect(links[2].evidence).toBeNull();
  });

  it('never adds a park the author did not list, however strong the evidence', () => {
    const { links } = run(['periyar'], { 'x|chinnar': { ...ntca, park: 'chinnar' } }, gbifFile({ x: { chinnar: 40, aralam: 3 } }));
    expect(links.map((l: { park: string }) => l.park)).toEqual(['periyar']);
  });

  it('leaves out a link the evidence contradicts, with a warning', () => {
    const { links, warnings } = run(['periyar', 'wayanad'], { 'x|wayanad': { ...ntca, park: 'wayanad', verdict: 'contradicted' } });
    expect(links.map((l: { park: string }) => l.park)).toEqual(['periyar']);
    expect(warnings.join('\n')).toMatch(/x at wayanad: the evidence contradicts this link/);
  });

  // eBird (step E1): read for the author's parks only, like GBIF.
  const ebirdFile = (parks: Record<string, Record<string, [number, number]>>, checklists = 40) => ({
    source: 'eBird',
    retrieved: '2026-12-06',
    licence: 'Counts of checklists only.',
    citation: 'eBird. Available: https://www.ebird.org.',
    url: 'https://ebird.org',
    years: 10,
    max_checklists: 40,
    parks: Object.fromEntries(
      Object.entries(parks).map(([park, birds]) => [
        park,
        {
          read_on: '2026-12-06',
          hotspots: [{ id: 'L1', name: `${park} hotspot`, lat: null, lon: null, km: null, species_all_time: null }],
          checklists,
          observers: 30,
          from: '2025-01-01',
          to: '2026-12-01',
          birds: Object.fromEntries(Object.entries(birds).map(([b, [c, o]]) => [b, { checklists: c, observers: o, latest: '2026-12-01' }])),
        },
      ]),
    ),
  });
  const runEbird = (author: string[], ebird: unknown, gbif: unknown = null) =>
    ladderLinks({ slug: 'x', author, notes: {}, evidenceByPair: new Map(), gbif, ebird, catalogue, year: 2026, warnings: [] });

  it('confirms a bird from eBird at a listed park, and never adds an unlisted one', () => {
    const links = runEbird(['thattekad', 'periyar'], ebirdFile({ thattekad: { x: [39, 26] }, periyar: { x: [3, 1] }, chinnar: { x: [40, 30] } }));
    expect(links.map((l: { park: string; status: string }) => [l.park, l.status])).toEqual([
      ['periyar', 'likely'],
      ['thattekad', 'confirmed'],
    ]);
    expect(links[1].evidence).toMatchObject({ kind: 'ebird', records: 39, observers: 26, sampled: 40, url: 'https://ebird.org/hotspot/L1' });
  });

  it('keeps a tier 3 eBird count and GBIF as one supporting source together', () => {
    const links = runEbird(['periyar'], ebirdFile({ periyar: { x: [2, 2] } }), gbifFile({ x: { periyar: 30 } }));
    expect(links[0].status).toBe('likely');
  });

  it('rejects an eBird snapshot with a bird on more checklists than the park, or with any extra field', () => {
    const inputs = loadInputs();
    inputs.ebird = ebirdFile({ periyar: { 'malabar-grey-hornbill': [50, 3] } });
    expect(buildData(inputs).errors.join('\n')).toMatch(/ebird-evidence\.json: parks\.periyar: A bird cannot be on more checklists/);
    const extra = ebirdFile({ periyar: { 'malabar-grey-hornbill': [5, 3] } }) as { parks: Record<string, Record<string, unknown>> };
    extra.parks.periyar.observer_names = ['someone'];
    inputs.ebird = extra;
    expect(buildData(inputs).errors.join('\n')).toMatch(/ebird-evidence\.json/);
  });

  it('carries a park note onto its link', () => {
    const { links } = run(['periyar'], {}, null, { periyar: 'You may hear it call.' });
    expect(links[0]).toMatchObject({ park: 'periyar', status: 'unconfirmed', note: 'You may hear it call.' });
  });

  it('accepts GBIF counts for some parks only, and ignores counts at parks the author did not list', () => {
    const inputs = loadInputs();
    inputs.gbif = gbifFile({ 'asian-elephant': { kumarakom: 50 } });
    const r = buildData(inputs);
    expect(r.errors).toEqual([]);
    const el = r.animals.find((a: { slug: string }) => a.slug === 'asian-elephant');
    expect(el?.parks.map((l: { park: string }) => l.park)).not.toContain('kumarakom');
  });

  it('shows author links the blind audit disputes, labelled by the ladder', () => {
    const inputs = loadInputs();
    inputs.disputes = { disputes: [{ animal: 'x', field: 'parks', park: 'periyar', reason: 'Author list only.' }] };
    inputs.evidence = { checked_on: '2026-12-05', links: [] };
    inputs.gbif = null;
    inputs.animals = [{ file: 'data/curated/animals/x.json', data: { slug: 'x', group: 'birds', scientific_name: 'X x', common_name: draft('X'), parks: draft(['periyar']), photo: photo() } }];
    inputs.photoExists = () => true;
    const r = buildData(inputs);
    expect(r.errors).toEqual([]);
    expect(r.animals[0].parks).toEqual([{ park: 'periyar', status: 'unconfirmed', evidence: null, also: null, note: null }]);
    expect(r.index.animals[0]).toMatchObject({ parks: ['periyar'], parks_confirmed: 0, draft: true });
    expect(r.warnings.join('\n')).toMatch(/x at periyar: the blind audit disputes this link/);
  });

  it('fails on a park note for a park the animal is not linked to', () => {
    const inputs = loadInputs();
    inputs.animals = [
      { file: 'data/curated/animals/x.json', data: { slug: 'x', group: 'birds', scientific_name: 'X x', common_name: draft('X'), parks: draft(['periyar']), park_notes: draft({ wayanad: 'Note.' }) } },
    ];
    expect(buildData(inputs).errors.join('\n')).toMatch(/park_notes names "wayanad"/);
  });
});

describe('build on the repo data', () => {
  it('builds without errors, with pin counts equal to linked animals and no scientific names published', () => {
    const r = buildData(loadInputs());
    expect(r.errors).toEqual([]);
    for (const a of r.index.animals) expect(a.parks_confirmed).toBeLessThanOrEqual(a.parks.length);
    for (const p of r.index.parks) {
      expect(p.count).toBe(r.index.animals.filter((a: { parks: string[] }) => a.parks.includes(p.slug)).length);
    }
    const published = JSON.stringify([r.index, r.animals]).toLowerCase();
    for (const n of r.scientificNames) expect(published).not.toContain(n.toLowerCase());
  });

  it("publishes the owner's park decisions of 5 Dec 2026", () => {
    const r = buildData(loadInputs());
    expect(r.index.parks).toHaveLength(17);
    const linkOf = (animal: string, park: string) => r.animals.find((a: { slug: string }) => a.slug === animal)?.parks.find((l: { park: string }) => l.park === park);
    // Decision 3: the purple frog at Idukki only, worded as no more than "likely", with its note.
    const frog = r.animals.find((a: { slug: string }) => a.slug === 'purple-frog')!;
    expect(frog.parks.map((l: { park: string }) => l.park)).toEqual(['idukki']);
    expect(frog.parks[0]).toMatchObject({ status: 'likely', evidence: { year: 2014, kind: 'paper' } });
    expect(frog.parks[0].note).toMatch(/underground/);
    // Decision 4: the extra parks, each confirmed by its source.
    for (const [animal, park] of [['bengal-tiger', 'eravikulam'], ['bengal-tiger', 'vazhachal-athirappilly'], ['leopard', 'eravikulam'], ['leopard', 'vazhachal-athirappilly'], ['smooth-coated-otter', 'parambikulam']]) {
      expect(linkOf(animal, park)?.status, `${animal} at ${park}`).toBe('confirmed');
    }
    expect(r.version.links.confirmed + r.version.links.likely + r.version.links.unconfirmed).toBe(r.animals.reduce((n: number, a: { parks: unknown[] }) => n + a.parks.length, 0));
  });

  it('counts every GBIF link at the radius the index publishes, so the panel line "within N km" is true (review F3)', () => {
    const r = buildData(loadInputs());
    const report = JSON.parse(readFileSync(join('data', 'sources', 'gbif-report.json'), 'utf8')) as { counts: Record<string, Record<string, { radius_km?: number }>> };
    const radius = new Map(r.index.parks.map((p: { slug: string; radiusKm: number }) => [p.slug, p.radiusKm]));
    let seen = 0;
    for (const a of r.animals as { slug: string; parks: { park: string; evidence: { kind: string } | null; also: { kind: string } | null }[] }[]) {
      for (const l of a.parks) {
        if (l.evidence?.kind !== 'gbif' && l.also?.kind !== 'gbif') continue;
        seen++;
        expect(report.counts[a.slug]?.[l.park]?.radius_km, `${a.slug} at ${l.park}`).toBe(radius.get(l.park));
      }
    }
    expect(seen).toBeGreaterThan(0);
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

describe('hardening, 5 Dec 2026 (copy review and data audit)', () => {
  it('turns Commons machine text into plain photo credits (copy review M11)', () => {
    expect(plainCredit('No machine-readable author provided. M.arunprasad assumed (based on copyright claims).')).toBe('M.arunprasad');
    expect(plainCredit('derivative work: Snowmanradio (talk) Ocyceros_griseus_-India-6.jpg: Lip Kee Yap')).toBe('Lip Kee Yap, edited by Snowmanradio');
    expect(plainCredit('Male_Malabar_Trogon.jpg: Cks3976 (Subramanya CK) derivative work: Praveenp (Uploaded with derivativeFX)')).toBe('Cks3976 (Subramanya CK), edited by Praveenp');
    expect(plainCredit('Steve Garvie from Dunfermline, Fife, Scotland')).toBe('Steve Garvie from Dunfermline, Fife, Scotland');
    // Review F8: a photographer's notice becomes the name alone.
    expect(plainCredit('This Photo was taken by A. B. Person. Feel free to use my photos, but please mention me as the author.')).toBe('A. B. Person');
  });

  it('marks facts hidden by a dispute as held, in the detail and the index (copy review M2)', () => {
    const r = buildData(loadInputs());
    const cobra = r.animals.find((a: { slug: string }) => a.slug === 'king-cobra')!;
    expect(cobra.risk).toBeNull();
    expect(cobra.held).toEqual(['risk']);
    expect(r.index.animals.find((a: { slug: string }) => a.slug === 'king-cobra')!.held).toEqual(['risk']);
    // An animal with nothing hidden carries no held list.
    expect(r.animals.find((a: { slug: string }) => a.slug === 'gaur')!.held).toBeUndefined();
  });

  it('gives the four small sanctuaries a radius near their real size (data audit, fact 2)', () => {
    const r = buildData(loadInputs());
    const radius = (slug: string) => r.index.parks.find((p: { slug: string }) => p.slug === slug)!.radiusKm;
    for (const slug of ['mangalavanam', 'kumarakom']) expect(radius(slug)).toBeLessThanOrEqual(0.5);
    for (const slug of ['kadalundi', 'chulannur']) expect(radius(slug)).toBeLessThanOrEqual(2);
  });

  it('names no Parambikulam safari or boat ride that nobody has confirmed (data audit, facts 4 and 5)', () => {
    const r = buildData(loadInputs());
    for (const a of r.animals) {
      for (const w of a.ways_to_see?.value ?? []) {
        if (w.park === 'parambikulam') expect(['jeep-safari', 'boat'], `${a.slug}: ${w.text}`).not.toContain(w.kind);
      }
    }
  });
});

describe('tiers: featured and "More to spot" (more-animals plan, sections 1, 4 and 5)', () => {
  const fixtureDir = 'tests/unit/fixtures/animals-more';
  const fixture = (slug: string) => JSON.parse(readFileSync(join(fixtureDir, `${slug}.json`), 'utf8'));
  const light = (slugs: string[]) => slugs.map((s) => ({ file: `data/curated/animals-more/${s}.json`, data: fixture(s) }));
  /** The repo data plus light records; photo files exist for every animal except those named. */
  const build = (records: { file: string; data: any }[], noFiles: string[] = []) => {
    const inputs = loadInputs();
    inputs.animals = [...inputs.animals, ...records];
    const real = inputs.photoExists;
    inputs.photoExists = (slug: string, size: number) => (slug.startsWith('fixture-') ? !noFiles.includes(slug) : real(slug, size));
    return buildData(inputs);
  };

  it('makes featured the default tier for the files in data/curated/animals/', () => {
    const inputs = loadInputs();
    const r = buildData(inputs);
    expect(r.errors).toEqual([]);
    const featured = new Set(inputs.animals.filter((f: { file: string }) => f.file.startsWith('data/curated/animals/')).map((f: { data: { slug: string } }) => f.data.slug));
    for (const a of r.index.animals) expect(a.tier, a.slug).toBe(featured.has(a.slug) ? 'featured' : 'more');
    expect(r.version.tiers.featured).toBe(r.index.animals.filter((a: { tier: string }) => a.tier === 'featured').length);
  });

  it('publishes a light record with only what it has, and its parks through the evidence ladder', () => {
    const r = build(light(['fixture-kingfisher', 'fixture-viper']));
    expect(r.errors).toEqual([]);
    const k = r.animals.find((a: { slug: string }) => a.slug === 'fixture-kingfisher')!;
    expect(k).toMatchObject({ tier: 'more', kind: null, spotting: null, trend: null, how_to_spot: null, ways_to_see: null, best_chance: null, relatives: null, draft: true });
    expect(k.look_for).toMatchObject({ value: expect.stringMatching(/^Look for/), status: 'draft' });
    expect(k.parks.map((l: { park: string; status: string }) => l.park)).toEqual(['periyar', 'thattekad']);
    for (const l of k.parks) expect(['confirmed', 'likely', 'unconfirmed']).toContain(l.status);
    const ik = r.index.animals.find((a: { slug: string }) => a.slug === 'fixture-kingfisher')!;
    expect(ik).toMatchObject({ tier: 'more', spot: null, trend: null, parks: ['periyar', 'thattekad'], risk: { category: 'LC', number: 1 } });
    const base = buildData(loadInputs());
    expect(r.version.tiers).toEqual({ featured: base.version.tiers.featured, more: base.version.tiers.more + 2 });
  });

  it('publishes a light record with no park, and counts it on no pin', () => {
    const base = buildData(loadInputs());
    const r = build(light(['fixture-viper']));
    expect(r.errors).toEqual([]);
    const v = r.index.animals.find((a: { slug: string }) => a.slug === 'fixture-viper')!;
    expect(v).toMatchObject({ parks: [], parks_confirmed: 0, kind: 'viper', sub: 'snakes' });
    expect(r.animals.find((a: { slug: string }) => a.slug === 'fixture-viper')!.parks).toEqual([]);
    expect(r.index.parks.map((p: { count: number }) => p.count)).toEqual(base.index.parks.map((p: { count: number }) => p.count));
  });

  it('adds a light record to the pin count of each park it is linked to, and no other', () => {
    const base = buildData(loadInputs());
    const r = build(light(['fixture-kingfisher']));
    const count = (x: typeof r, slug: string) => x.index.parks.find((p: { slug: string }) => p.slug === slug)!.count;
    for (const p of base.index.parks) {
      const plus = ['periyar', 'thattekad'].includes(p.slug) ? 1 : 0;
      expect(count(r, p.slug), p.slug).toBe(p.count + plus);
    }
  });

  it('does not publish an animal with no photo or missing photo files, and says why', () => {
    const r = build(light(['fixture-tree-frog', 'fixture-viper']), ['fixture-viper']);
    expect(r.errors).toEqual([]);
    expect(r.index.animals.map((a: { slug: string }) => a.slug)).not.toContain('fixture-tree-frog');
    expect(r.index.animals.map((a: { slug: string }) => a.slug)).not.toContain('fixture-viper');
    expect(r.version.unpublished).toEqual([
      { slug: 'fixture-tree-frog', reason: 'no photo' },
      { slug: 'fixture-viper', reason: 'photo files missing' },
    ]);
  });

  it('needs a name, park list and "look for" line on a light record, and refuses scores and guides', () => {
    const k = fixture('fixture-kingfisher');
    const { look_for: _drop, ...noLook } = k;
    expect(CuratedLightAnimal.safeParse(noLook).success).toBe(false);
    expect(CuratedLightAnimal.safeParse({ ...k, spotting: draft({ score: 5, method_version: 'demo-1' }) }).success).toBe(false);
    expect(CuratedLightAnimal.safeParse({ ...k, how_to_spot: draft(['x']) }).success).toBe(false);
    expect(CuratedLightAnimal.safeParse(k).success).toBe(true);
    // A featured record still needs at least one park in its list; a light one may have none.
    expect(CuratedLightAnimal.safeParse({ ...k, parks: draft([]) }).success).toBe(true);
  });

  it('keeps each tier in its own folder', () => {
    const wrongFolder = build([{ file: 'data/curated/animals/fixture-viper.json', data: fixture('fixture-viper') }]);
    expect(wrongFolder.errors.join('\n')).toMatch(/tier "more" belongs in data\/curated\/animals-more/);
    const { tier: _t, ...noTier } = fixture('fixture-viper');
    const noTierHere = build([{ file: 'data/curated/animals-more/fixture-viper.json', data: noTier }]);
    expect(noTierHere.errors.join('\n')).toMatch(/needs tier "more"/);
  });

  it('still fails a featured animal with no published park', () => {
    const inputs = loadInputs();
    const elephant = inputs.animals.find((a: { data: { slug: string } }) => a.data.slug === 'asian-elephant')!;
    elephant.data = { ...elephant.data, parks: draft([]) };
    expect(buildData(inputs).errors.length).toBeGreaterThan(0);
  });

  it('maps kind words to the kind chips', () => {
    expect(kindGroup('viper')).toBe('snakes');
    expect(kindGroup('rat snake')).toBe('snakes');
    expect(kindGroup('tree or bush frog')).toBe('frogs');
    expect(kindGroup('toad')).toBe('toads');
    expect(kindGroup('monitor lizard')).toBe('lizards');
    expect(kindGroup('tortoise')).toBe('turtles');
    expect(kindGroup('kingfisher')).toBeNull();
    expect(kindGroup(undefined)).toBeNull();
  });
});
