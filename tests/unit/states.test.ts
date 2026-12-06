// G6a: the state registry, the per-state build, shared animals and animals with a place but no park.
// Fixture states are written to a temporary folder, so the tests never touch data/published/.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { alsoFoundFor, buildData, buildStates, loadInputs, writePublished } from '../../scripts/data/build-data.mjs';
import { CuratedAnimal, schemasFor } from '../../scripts/data/schema.mjs';
import { RegistryFile, getState, loadRegistry } from '../../scripts/data/states.mjs';
import { inState, loadOutline, parseArgs } from '../../scripts/fetch/lib/common.mjs';
import { stateSuggestions } from '../../scripts/fetch/wikidata.mjs';

// ---------------------------------------------------------------- fixture repo

const draft = (value: unknown) => ({ value, status: 'draft', basis: 'From general knowledge.' });
const photo = (file: string) => ({
  value: { file_page: `https://commons.wikimedia.org/wiki/File:${file}.jpg`, author: 'A. Photographer', licence: 'CC BY 4.0', licence_url: 'https://creativecommons.org/licenses/by/4.0' },
  status: 'sourced',
  basis: 'Fetched.',
  source: { name: 'Wikimedia Commons', url: `https://commons.wikimedia.org/wiki/File:${file}.jpg`, licence: 'CC BY 4.0', retrieved: '2026-12-05' },
});
const park = (slug: string, lon: number, lat: number) => ({
  slug,
  name: draft(`${slug} sanctuary`),
  short_name: draft(slug),
  kind: draft('wildlife-sanctuary'),
  position: draft({ lon, lat }),
  radius_km: draft(5),
});

const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const write = (file: string, data: unknown) => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
};

/**
 * A repo with two states. "alpha" lives at the root, as Kerala does; "beta" in states/beta, as Goa does.
 * shared-bird is in both; beta's record has another name and other places, and its own parks.
 * sea-turtle lives on beta's coast with no park.
 */
function fixtureRepo({ withBeta = true, betaFirst = false } = {}) {
  const repo = mkdtempSync(join(tmpdir(), 'ctn-states-'));
  dirs.push(repo);
  const alpha = { slug: 'alpha', id: 'IN-AA', name: 'Alpha', root: '.', tiles: 'tiles/alpha', outline: 'geo/alpha-outline.geojson' };
  const beta = { slug: 'beta', id: 'IN-BB', name: 'Beta', root: 'states/beta', tiles: 'tiles/beta', outline: 'geo/beta-outline.geojson' };
  const states = withBeta ? (betaFirst ? [beta, alpha] : [alpha, beta]) : [alpha];
  write(join(repo, 'states', 'registry.json'), { default: 'alpha', states });

  // Alpha: tiles where Kerala's are today (public/tiles/meta.json).
  write(join(repo, 'public', 'tiles', 'meta.json'), { minzoom: 6, maxzoom: 11, bounds: [75, 9, 77, 11] });
  write(join(repo, 'data', 'curated', 'parks', 'alpha-park.json'), park('alpha-park', 76, 10));
  write(join(repo, 'data', 'curated', 'parks', 'alpha-lake.json'), park('alpha-lake', 76.5, 10.5));
  write(join(repo, 'data', 'curated', 'animals', 'shared-bird.json'), {
    slug: 'shared-bird',
    group: 'birds',
    scientific_name: 'Avis communis',
    common_name: draft('Common bird'),
    photo: photo('Common_bird'),
    risk_category: draft('VU'),
    trend: draft({ direction: 'falling', scope: 'worldwide' }),
    parks: draft(['alpha-park']),
    favourite_food: draft('Figs.'),
    also_found_in: draft(['Sri Lanka']),
  });
  write(join(repo, 'data', 'curated', 'animals', 'alpha-frog.json'), {
    slug: 'alpha-frog',
    group: 'amphibians',
    kind: 'frog',
    scientific_name: 'Rana alpha',
    common_name: draft('Alpha frog'),
    photo: photo('Alpha_frog'),
    parks: draft(['alpha-park', 'alpha-lake']),
  });
  write(join(repo, 'data', 'audit', 'disputes.json'), { disputes: [{ animal: 'shared-bird', field: 'trend', reason: 'The audit read another trend.' }] });
  for (const slug of ['shared-bird', 'alpha-frog']) for (const s of [128, 480, 1200]) write(join(repo, 'public', 'photos', `${slug}-${s}.webp`), 'x');

  if (withBeta) {
    const b = join(repo, 'states', 'beta');
    write(join(b, 'public', 'tiles', 'meta.json'), { minzoom: 8, maxzoom: 13, bounds: [73, 14, 74, 16] });
    write(join(b, 'data', 'curated', 'parks', 'beta-hills.json'), park('beta-hills', 73.5, 15));
    write(join(b, 'data', 'curated', 'animals', 'shared-bird.json'), {
      slug: 'shared-bird',
      group: 'birds',
      scientific_name: 'Avis communis',
      common_name: draft('Beta bird'),
      risk_category: draft('VU'),
      spotting: draft({ score: 4, method_version: 'demo-1' }),
      parks: draft(['beta-hills']),
      park_notes: draft({ 'beta-hills': 'Listen at dawn.' }),
      also_found_in: draft(['Kerala']),
    });
    write(join(b, 'data', 'curated', 'animals', 'sea-turtle.json'), {
      slug: 'sea-turtle',
      group: 'reptiles',
      kind: 'turtle',
      scientific_name: 'Chelonia beta',
      common_name: draft('Sea turtle'),
      photo: photo('Sea_turtle'),
      parks: draft([]),
      place: draft('coast'),
    });
    // Beta's own photos live in its folder until G6b moves them; the shared bird's are alpha's.
    for (const s of [128, 480, 1200]) write(join(b, 'public', 'photos', `sea-turtle-${s}.webp`), 'x');
  }
  return repo;
}

/** The files writePublished would write, as text, by name. */
function published(result: ReturnType<typeof buildData>) {
  const out = mkdtempSync(join(tmpdir(), 'ctn-pub-'));
  dirs.push(out);
  writePublished(out, result);
  const dir = join(out, 'data', 'published', result.state.slug);
  const files: Record<string, string> = { 'index.json': readFileSync(join(dir, 'index.json'), 'utf8'), 'version.json': readFileSync(join(dir, 'version.json'), 'utf8') };
  for (const f of readdirSync(join(dir, 'animals')).sort()) files[`animals/${f}`] = readFileSync(join(dir, 'animals', f), 'utf8');
  return files;
}

/** Builds every state of a fixture repo in registry order, with the year fixed so the output is stable. */
function buildAll(repo: string) {
  const reg = loadRegistry(repo);
  const owners = new Map();
  const out: Record<string, ReturnType<typeof buildData>> = {};
  for (const s of reg.states) {
    const inputs = loadInputs(s.root, { state: s, repoRoot: repo, owners });
    inputs.year = 2026;
    const r = buildData(inputs);
    for (const [k, v] of r.records) if (!owners.has(k)) owners.set(k, v);
    out[s.slug] = r;
  }
  return out;
}

/** One published animal by slug, loosely typed for the checks below. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pick = (list: readonly any[], slug: string): any => list.find((x) => x.slug === slug);

const sha = (files: Record<string, string>) => createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 16);

// ---------------------------------------------------------------- the registry

describe('state registry (states/registry.json)', () => {
  it('lists Kerala first, at the repo root, and Goa in states/goa', () => {
    const reg = loadRegistry();
    expect(reg.default).toBe('kerala');
    expect(reg.states.map((s: { slug: string }) => s.slug)).toEqual(['kerala', 'goa']);
    expect(reg.entries[0]).toMatchObject({ id: 'IN-KL', name: 'Kerala', root: '.' });
    expect(reg.entries[1]).toMatchObject({ id: 'IN-GA', name: 'Goa', root: 'states/goa' });
  });

  it("takes bounds and zoom from each state's tiles/meta.json and parks from its park folder", () => {
    const kerala = getState('kerala')!;
    const goa = getState('goa')!;
    const meta = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
    expect(kerala.bounds).toEqual(meta(kerala.tilesMeta).bounds);
    expect([kerala.minzoom, kerala.maxzoom]).toEqual([meta(kerala.tilesMeta).minzoom, meta(kerala.tilesMeta).maxzoom]);
    expect([goa.minzoom, goa.maxzoom]).toEqual([meta(goa.tilesMeta).minzoom, meta(goa.tilesMeta).maxzoom]);
    expect(kerala.parks).toEqual(readdirSync('data/curated/parks').map((f) => f.replace(/\.json$/, '')).sort());
    expect(goa.parks).toEqual(readdirSync('states/goa/data/curated/parks').map((f) => f.replace(/\.json$/, '')).sort());
    expect(kerala.outlineFile).toMatch(/kerala-outline\.geojson$/);
    expect(goa.outlineFile).toMatch(/goa-outline\.geojson$/);
  });

  it('defaults to the default state and refuses an unknown one', () => {
    expect(getState()!.slug).toBe('kerala');
    expect(() => getState('atlantis')).toThrow(/Unknown state "atlantis"/);
  });

  it('rejects a registry with a repeated slug or a default that is not a state', () => {
    const entry = { slug: 'kerala', id: 'IN-KL', name: 'Kerala', root: '.', tiles: 'tiles/kerala', outline: 'geo/kerala-outline.geojson' };
    expect(RegistryFile.safeParse({ default: 'kerala', states: [entry] }).success).toBe(true);
    expect(RegistryFile.safeParse({ default: 'kerala', states: [entry, entry] }).success).toBe(false);
    expect(RegistryFile.safeParse({ default: 'goa', states: [entry] }).success).toBe(false);
  });

  it("checks park slugs and positions against the state's own parks and box", () => {
    const { CuratedAnimal: Kerala } = schemasFor(getState('kerala'));
    const { CuratedAnimal: Goa, Position: GoaPosition } = schemasFor(getState('goa'));
    const base = { slug: 'x', group: 'birds', scientific_name: 'X y', common_name: draft('X') };
    expect(Kerala.safeParse({ ...base, parks: draft(['periyar']) }).success).toBe(true);
    expect(Goa.safeParse({ ...base, parks: draft(['periyar']) }).success).toBe(false);
    expect(Goa.safeParse({ ...base, parks: draft(['mhadei']) }).success).toBe(true);
    expect(GoaPosition.safeParse({ lon: 74.0, lat: 15.4 }).success).toBe(true);
    expect(GoaPosition.safeParse({ lon: 76.5, lat: 10.0 }).success).toBe(false);
  });
});

// ---------------------------------------------------------------- the per-state build

describe('per-state build (fixture states)', () => {
  it('builds each state into data/published/<state>/ and lists them in states.json', () => {
    const repo = fixtureRepo();
    const logs: string[] = [];
    const { results, failed } = buildStates({ repoRoot: repo, log: (l: string) => logs.push(l), warn: () => {}, error: (e: string) => logs.push(e) });
    expect(failed).toEqual([]);
    expect(results.map((r: { state: { slug: string } }) => r.state.slug)).toEqual(['alpha', 'beta']);
    const pub = join(repo, 'data', 'published');
    expect(readdirSync(join(pub, 'alpha', 'animals')).sort()).toEqual(['alpha-frog.json', 'shared-bird.json']);
    expect(readdirSync(join(pub, 'beta', 'animals')).sort()).toEqual(['sea-turtle.json', 'shared-bird.json']);
    const betaIndex = JSON.parse(readFileSync(join(pub, 'beta', 'index.json'), 'utf8'));
    expect(betaIndex).toMatchObject({ region: 'IN-BB', name: 'Beta' });
    const states = JSON.parse(readFileSync(join(pub, 'states.json'), 'utf8'));
    expect(states).toEqual({
      default: 'alpha',
      states: [
        { slug: 'alpha', id: 'IN-AA', name: 'Alpha', animals: 2, parks: 2, bounds: [75, 9, 77, 11], minzoom: 6, maxzoom: 11, dataVersion: expect.any(String) },
        { slug: 'beta', id: 'IN-BB', name: 'Beta', animals: 2, parks: 1, bounds: [73, 14, 74, 16], minzoom: 8, maxzoom: 13, dataVersion: expect.any(String) },
      ],
    });
    // G6a kept a copy of the default state's animal files in the old folder; G6b points the panel at each
    // state's folder and removes the copy.
    expect(existsSync(join(pub, 'animals'))).toBe(false);
    expect(logs.join('\n')).toMatch(/Data build ok \(beta\): 2 animals/);
  });

  it('builds one state with --state and still takes its owners from the states before it', () => {
    const repo = fixtureRepo();
    const { results, failed } = buildStates({ slugs: ['beta'], repoRoot: repo, log: () => {}, warn: () => {}, error: () => {} });
    expect(failed).toEqual([]);
    expect(results.map((r: { state: { slug: string } }) => r.state.slug)).toEqual(['beta']);
    const bird = JSON.parse(readFileSync(join(repo, 'data', 'published', 'beta', 'animals', 'shared-bird.json'), 'utf8'));
    expect(bird.name.value).toBe('Common bird');
  });

  it("refuses a park slug from another state's park list", () => {
    const repo = fixtureRepo();
    const beta = getState('beta', { repoRoot: repo })!;
    const inputs = loadInputs(beta.root, { state: beta, repoRoot: repo });
    const turtle = inputs.animals.find((a: { data: { slug: string } }) => a.data.slug === 'sea-turtle')!;
    turtle.data = { ...turtle.data, parks: draft(['alpha-park']) };
    expect(buildData(inputs).errors.join('\n')).toMatch(/sea-turtle\.json: parks\.value\.0/);
  });

  it("keeps the first state's output the same, byte for byte, whatever states come after it (gate G6a-1)", () => {
    const alone = published(buildAll(fixtureRepo({ withBeta: false })).alpha);
    const withBeta = published(buildAll(fixtureRepo()).alpha);
    expect(withBeta).toEqual(alone);
    // A fixed fingerprint of the first state's files: a change to how a state's files are written fails here.
    expect(sha(alone)).toBe(FIRST_STATE_FINGERPRINT);
    expect(alone['animals/shared-bird.json']).not.toMatch(/"place"/);
  });
});

// Fingerprint of the fixture's first state (index.json, version.json and both animal files) as the build
// wrote them in G6a. Change it only with a reason that is written in the commit.
const FIRST_STATE_FINGERPRINT = '5fc674556b441e4d';

// ---------------------------------------------------------------- shared animals

describe('shared animals (G6 design section 2)', () => {
  it("takes the worldwide facts from the first state that has the animal, and the state parts from this one's record", () => {
    const { alpha, beta } = buildAll(fixtureRepo());
    expect(beta.errors).toEqual([]);
    const a = pick(alpha.animals, 'shared-bird');
    const b = pick(beta.animals, 'shared-bird');
    for (const f of ['name', 'photo', 'risk', 'favourite_food', 'wikipedia', 'kind', 'look_for', 'venomous', 'relatives']) expect(b[f], f).toEqual(a[f]);
    // "Also found in" is the owner's list, with the owner state first and the state shown left out (G6b item 8).
    expect(a.also_found_in).toEqual({ value: ['Sri Lanka'], status: 'draft' });
    expect(b.also_found_in).toEqual({ value: ['Alpha', 'Sri Lanka'], status: 'draft' });
    expect(b.photo.value.src.s128).toBe('photos/shared-bird-128.webp');
    expect(b.parks.map((l: { park: string }) => l.park)).toEqual(['beta-hills']);
    expect(b.parks[0].note).toBe('Listen at dawn.');
    expect(b.spotting.value.score).toBe(4);
    expect(a.spotting).toBeNull();
  });

  it('warns once per animal when the records disagree on a worldwide fact, and uses the owner state', () => {
    const { beta } = buildAll(fixtureRepo());
    const w = beta.warnings.filter((x: string) => x.startsWith('shared-bird:'));
    expect(w).toEqual(['shared-bird: Alpha owns this animal\'s worldwide facts; this record differs on common_name, also_found_in, so Alpha\'s values are used.']);
  });

  it("holds a worldwide fact the owner state's audit disputes, in every state", () => {
    const { alpha, beta } = buildAll(fixtureRepo());
    for (const r of [alpha, beta]) {
      const bird = pick(r.animals, 'shared-bird');
      expect(bird.trend).toBeNull();
      expect(bird.held).toEqual(['trend']);
    }
  });

  it('lets the registry order decide the owner', () => {
    const { alpha, beta } = buildAll(fixtureRepo({ betaFirst: true }));
    // Beta owns the bird now: its name wins in alpha. Beta's record has no photo, so beta does not publish
    // it, and alpha keeps its own photo, the one worldwide fact the owner does not have.
    const bird = pick(alpha.animals, 'shared-bird');
    expect(bird.name.value).toBe('Beta bird');
    expect(bird.photo.value.file_page).toMatch(/Common_bird/);
    expect(beta.version.unpublished).toEqual([{ slug: 'shared-bird', reason: 'no photo' }]);
  });
});

// ---------------------------------------------------------------- an animal with a place and no park

describe('an animal with no park and a place (owner\'s Goa decision 1)', () => {
  it('accepts estuary-river, coast or sea, and nothing else', () => {
    const base = { slug: 'x', group: 'reptiles', scientific_name: 'X y', common_name: draft('X'), parks: draft([]) };
    for (const p of ['estuary-river', 'coast', 'sea']) expect(CuratedAnimal.safeParse({ ...base, place: draft(p) }).success, p).toBe(true);
    expect(CuratedAnimal.safeParse({ ...base, place: draft('river') }).success).toBe(false);
    expect(CuratedAnimal.safeParse(base).success).toBe(false);
  });

  it('publishes the place in the animal and the index, and counts the animal on no pin', () => {
    const { beta } = buildAll(fixtureRepo());
    const turtle = pick(beta.animals, 'sea-turtle');
    expect(turtle.parks).toEqual([]);
    expect(turtle.place).toMatchObject({ value: 'coast', status: 'draft' });
    const row = pick(beta.index.animals, 'sea-turtle');
    expect(row).toMatchObject({ parks: [], place: 'coast', parks_confirmed: 0, park_status: [] });
    expect(beta.index.parks.map((p: { slug: string; count: number }) => [p.slug, p.count])).toEqual([['beta-hills', 1]]);
  });

  it('still fails a featured animal with no published park and no place', () => {
    const repo = fixtureRepo();
    const beta = getState('beta', { repoRoot: repo })!;
    const inputs = loadInputs(beta.root, { state: beta, repoRoot: repo });
    const turtle = inputs.animals.find((a: { data: { slug: string } }) => a.data.slug === 'sea-turtle')!;
    const { place: _p, ...noPlace } = turtle.data;
    turtle.data = noPlace;
    expect(buildData(inputs).errors.join('\n')).toMatch(/at least one park, or a place/);
  });

  it('leaves the place out of an animal that has none', () => {
    const { alpha } = buildAll(fixtureRepo());
    expect(alpha.animals.every((a: Record<string, unknown>) => !('place' in a))).toBe(true);
    expect(alpha.index.animals.every((a: Record<string, unknown>) => !('place' in a))).toBe(true);
  });
});

// ---------------------------------------------------------------- the real states

describe('the real states', () => {
  it('builds Goa with no error, taking shared animals from Kerala', () => {
    const goa = getState('goa')!;
    const owners = new Map();
    const kerala = getState('kerala')!;
    for (const [k, v] of buildData(loadInputs(kerala.root, { state: kerala })).records) owners.set(k, v);
    const r = buildData(loadInputs(goa.root, { state: goa, owners }));
    expect(r.errors).toEqual([]);
    expect(r.index.region).toBe('IN-GA');
    expect(r.animals.length + r.version.unpublished.length).toBe(readdirSync('states/goa/data/curated/animals').filter((f) => f.endsWith('.json')).length);
    expect(r.index.parks.length).toBe(goa.parks.length);
    const tiger = pick(r.animals, 'bengal-tiger');
    const keralaTiger = JSON.parse(readFileSync('data/published/kerala/animals/bengal-tiger.json', 'utf8'));
    expect(tiger.photo).toEqual(keralaTiger.photo);
    expect(tiger.name).toEqual(keralaTiger.name);
    expect(tiger.parks.map((l: { park: string }) => l.park)).not.toEqual(keralaTiger.parks.map((l: { park: string }) => l.park));
  });
});

// ---------------------------------------------------------------- the fetch scripts

describe('fetch scripts take a state', () => {
  it('read --state and default to Kerala at the repo root', () => {
    expect(parseArgs([]).state.slug).toBe('kerala');
    const goa = parseArgs(['--state', 'goa', '--only', 'gaur']);
    expect(goa.state.slug).toBe('goa');
    expect(goa.root).toMatch(/states[\\/]goa$/);
    expect([...goa.only!]).toEqual(['gaur']);
    expect(() => parseArgs(['--state'])).toThrow(/--state needs a state slug/);
  });

  it("test a position against the state's outline, or its box when there is no outline", () => {
    const goa = getState('goa')!;
    const panaji = { lon: 73.83, lat: 15.49 };
    const kochi = { lon: 76.27, lat: 9.93 };
    const outline = loadOutline(goa);
    expect(outline).not.toBeNull();
    expect(inState(outline, panaji.lon, panaji.lat, goa)).toBe(true);
    expect(inState(outline, kochi.lon, kochi.lat, goa)).toBe(false);
    expect(inState(null, panaji.lon, panaji.lat, goa)).toBe(true);
    expect(inState(null, kochi.lon, kochi.lat, goa)).toBe(false);
    expect(inState(null, kochi.lon, kochi.lat)).toBe(true); // Kerala by default
  });

  it("keep Wikidata suggestions whose description names the state", () => {
    const results = [
      { id: 'Q1', label: 'Bondla', description: 'wildlife sanctuary in Goa, India' },
      { id: 'Q2', label: 'Periyar', description: 'tiger reserve in Kerala, India' },
    ];
    expect(stateSuggestions(results, getState('goa')).map((r: { id: string }) => r.id)).toEqual(['Q1']);
    expect(stateSuggestions(results, getState('kerala')).map((r: { id: string }) => r.id)).toEqual(['Q2']);
  });
});

// ---------------------------------------------------------------- "also found in" in another state (G6b item 8)

describe('also found in, on the page of a state that does not own the animal', () => {
  const fact = (value: string[]) => ({ value, status: 'draft' as const });

  it('leaves out the state shown and puts the owner state first', () => {
    expect(alsoFoundFor(fact(['Karnataka', 'Goa', 'Sri Lanka']), 'Goa', 'Kerala').value).toEqual(['Kerala', 'Karnataka', 'Sri Lanka']);
  });

  it('moves the owner state to the front when the list names it already, without repeating it', () => {
    expect(alsoFoundFor(fact(['Karnataka', 'Kerala', 'Goa']), 'Goa', 'Kerala').value).toEqual(['Kerala', 'Karnataka']);
  });

  it('keeps at most five', () => {
    const out = alsoFoundFor(fact(['Karnataka', 'Madhya Pradesh', 'Gujarat', 'Sri Lanka', 'Nepal']), 'Goa', 'Kerala');
    expect(out.value).toEqual(['Kerala', 'Karnataka', 'Madhya Pradesh', 'Gujarat', 'Sri Lanka']);
    expect(out.status).toBe('draft');
  });

  it("leaves the owner state's own files unchanged (its fingerprint holds with a second state)", () => {
    const { alpha } = buildAll(fixtureRepo());
    expect(pick(alpha.animals, 'shared-bird').also_found_in).toEqual(fact(['Sri Lanka']));
  });
});
