import { describe, expect, it } from 'vitest';
import { buildData, ladderLinks, loadInputs, mergeFields, plainCredit } from '../../scripts/data/build-data.mjs';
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
    inputs.animals = [{ file: 'data/curated/animals/x.json', data: { slug: 'x', group: 'birds', scientific_name: 'X x', common_name: draft('X'), parks: draft(['periyar']) } }];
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
