// Fetch step E1 (eBird): taxonomy matching, which hotspots count for a park, reuse, pacing and refusals,
// and the counts, on recorded-shape fixtures. No network: every request goes to a fake.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EBIRD, schemasFor } from '../../scripts/data/schema.mjs';
import { getState } from '../../scripts/data/states.mjs';
import { createClient } from '../../scripts/fetch/lib/http.mjs';
import {
  EBIRD_GAP_MS,
  REFUSAL_WAIT_MS,
  RefusedError,
  canReuse,
  checklistDate,
  citation,
  ebirdGet,
  hotspotLimitKm,
  importScratch,
  matchTaxa,
  normName,
  pickHotspots,
  recentChecklists,
  run,
  suggestions,
  tally,
} from '../../scripts/fetch/ebird.mjs';

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const KERALA = getState('kerala')!;
const KUMARAKOM = { lat: 9.62, lon: 76.43, radius_km: 0.2 };

describe('matching a bird to eBird\'s taxonomy', () => {
  const tax = fixture('ebird-taxonomy.json');
  it('matches by scientific name, else by English name with case, hyphens and spaces ignored', () => {
    expect(normName('White-bellied Sea-Eagle')).toBe(normName('White-bellied sea eagle'));
    const { matches, unmatched } = matchTaxa(
      [
        { slug: 'indian-peafowl', scientific_name: 'Pavo cristatus', common_name: 'Indian peafowl' },
        { slug: 'white-bellied-sea-eagle', scientific_name: 'Haliaeetus leucogaster', common_name: 'White-bellied sea eagle' },
        { slug: 'malabar-grey-hornbill', scientific_name: 'Ocyceros griseus', common_name: 'Malabar grey hornbill' },
        { slug: 'made-up-bird', scientific_name: 'Avis inventa', common_name: 'Made-up bird' },
      ],
      tax,
    );
    expect(matches['indian-peafowl']).toEqual({ code: 'inpeaf1', ebird_name: 'Indian Peafowl', matched_by: 'scientific name' });
    expect(matches['white-bellied-sea-eagle']).toEqual({ code: 'wbseag1', ebird_name: 'White-bellied Sea-Eagle', matched_by: 'English name' });
    expect(matches['malabar-grey-hornbill'].matched_by).toBe('scientific name'); // "grey" and "Gray" differ; the scientific name decides
    expect(unmatched).toEqual([{ slug: 'made-up-bird', scientific_name: 'Avis inventa', common_name: 'Made-up bird' }]);
  });

  it('counts a subspecies group reported on a checklist for its species', () => {
    const { codeToSlug } = matchTaxa([{ slug: 'purple-heron', scientific_name: 'Ardea purpurea', common_name: 'Purple heron' }], tax);
    expect(codeToSlug.get('purher1')).toBe('purple-heron');
    expect(codeToSlug.get('purher2')).toBe('purple-heron');
  });
});

describe('which hotspots count for a park', () => {
  const near = fixture('ebird-hotspots-geo.json');
  it('reaches the park radius or 3 km, whichever is larger', () => {
    expect(hotspotLimitKm(0.2)).toBe(3);
    expect(hotspotLimitKm(10)).toBe(10);
    expect(EBIRD.hotspotMinKm).toBe(3);
  });

  it('needs the park\'s name in the hotspot name AND a place within the distance (Kumarakom: no village hotspots)', () => {
    const loose = pickHotspots(near, KUMARAKOM, ['Kumarakom']);
    expect(loose.chosen.map((h: { id: string }) => h.id)).toEqual(['L2955671']);
    const why = Object.fromEntries(loose.left.map((h: { id: string; reason: string }) => [h.id, h.reason]));
    expect(why.L3066378).toMatch(/km from the park's point, more than 3 km/);
    expect(why.L6174190).toMatch(/more than 3 km/);
    expect(why.L9000002).toMatch(/outside the park/); // "Tamil Nadu side"
    expect(why.L9000003).toMatch(/outside the park/); // "Outside ..."
    expect(why.L9000004).toBeUndefined(); // not named for the park at all
  });

  it('takes an id as an exact hotspot, and stores id, name, position and distance', () => {
    const { chosen } = pickHotspots(near, KUMARAKOM, ['Vembanad Wetlands--KTDC', 'L2955671']);
    expect(chosen.map((h: { id: string }) => h.id)).toEqual(['L2955671', 'L9000001']);
    expect(chosen[0]).toEqual({ id: 'L2955671', name: 'Kumarakom', lat: 9.6215, lon: 76.4285, km: expect.any(Number), species_all_time: 144 });
    expect(chosen[0].km).toBeLessThan(1);
    expect(chosen[1].km).toBeLessThan(1);
  });

  it('keeps at most four, by species count', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ locId: `L${i + 1}`, locName: `Kumarakom ${i}`, lat: 9.62, lng: 76.43, numSpeciesAllTime: 10 * i }));
    const { chosen, left } = pickHotspots(many, KUMARAKOM, ['Kumarakom']);
    expect(chosen.map((h: { id: string }) => h.id)).toEqual(['L6', 'L5', 'L4', 'L3']);
    expect(left.map((h: { id: string }) => h.id)).toEqual(['L2', 'L1']);
  });
});

describe('reuse, to spare the API', () => {
  const prev = { read_on: '2026-12-06', hotspots: [{ id: 'L2' }, { id: 'L1' }] };
  it('keeps the counts when the hotspot set is the same and less than 30 days old', () => {
    expect(canReuse(prev, [{ id: 'L1' }, { id: 'L2' }], '2026-12-20')).toBe(true);
    expect(canReuse(prev, [{ id: 'L1' }, { id: 'L2' }], '2027-01-05')).toBe(false); // 30 days
    expect(canReuse(prev, [{ id: 'L1' }, { id: 'L3' }], '2026-12-07')).toBe(false);
    expect(canReuse(prev, [{ id: 'L1' }], '2026-12-07')).toBe(false);
    expect(canReuse(null, [{ id: 'L1' }], '2026-12-07')).toBe(false);
  });
});

describe('the checklists and the counts', () => {
  it('takes the most recent checklists from the last 10 years, newest first, each once, at most 40', () => {
    const lists = fixture('ebird-lists.json');
    const recent = recentChecklists([lists, lists.slice(0, 1)], '2026-12-06');
    expect(recent.map((c: { subId: string }) => c.subId)).toEqual(['S1000005', 'S1000004', 'S1000003', 'S1000002']);
    expect(recentChecklists([lists], '2026-12-06', 2)).toHaveLength(2);
    expect(EBIRD.maxChecklists).toBe(40);
    expect(checklistDate({ obsDt: '3 Dec 2026' })).toBe('2026-12-03');
  });

  it('counts checklists and distinct observers per bird, and keeps no observer name', () => {
    const { codeToSlug } = matchTaxa(
      [
        { slug: 'purple-heron', scientific_name: 'Ardea purpurea' },
        { slug: 'black-crowned-night-heron', scientific_name: 'Nycticorax nycticorax' },
      ],
      fixture('ebird-taxonomy.json'),
    );
    const view = fixture('ebird-checklist.json');
    const read = [
      { date: '2026-12-03', who: 'Observer A', obs: view.obs },
      { date: '2026-12-01', who: 'Observer B', obs: [{ speciesCode: 'bcnher' }] },
      { date: '2025-03-12', who: 'Observer A', obs: [{ speciesCode: 'bcnher' }] },
      { date: '2017-01-02', who: 'Observer C', obs: null }, // could not be read: not counted
    ];
    const t = tally(read, codeToSlug);
    expect(t).toEqual({
      checklists: 3,
      observers: 2,
      from: '2025-03-12',
      to: '2026-12-03',
      birds: {
        'black-crowned-night-heron': { checklists: 3, observers: 2, latest: '2026-12-03' },
        'purple-heron': { checklists: 1, observers: 1, latest: '2026-12-03' },
      },
    });
    expect(JSON.stringify(t)).not.toMatch(/Observer|S100/);
  });

  it('lists birds counted at parks their record does not list, as suggestions only', () => {
    const snap = {
      licence: 'x',
      citation: 'y',
      parks: {
        thattekad: { read_on: '2026-12-06', checklists: 40, from: '2025-01-01', to: '2026-12-01', hotspots: [{ id: 'L1', name: 'T' }], birds: { a: { checklists: 9, observers: 5, latest: '2026-12-01' } } },
        periyar: { read_on: '2026-12-06', checklists: 40, from: '2025-01-01', to: '2026-12-01', hotspots: [{ id: 'L2', name: 'P' }], birds: { a: { checklists: 2, observers: 1, latest: '2026-12-01' } } },
      },
    };
    expect(suggestions(snap, [{ slug: 'a', parks: ['periyar'] }], 2026)).toEqual({ a: [{ park: 'thattekad', tier: 2, checklists: 9, observers: 5, sampled: 40 }] });
  });
});

/** A fake fetch: answers by path, records each request and its headers. */
function fakeFetch(answer: (path: string) => { status: number; body?: unknown }) {
  const calls: { path: string; headers: Record<string, string> }[] = [];
  const impl = async (url: string, init: { headers: Record<string, string> }) => {
    const path = url.replace('https://api.ebird.org/v2', '');
    calls.push({ path, headers: init.headers });
    const a = answer(path);
    return new Response(a.body === undefined ? '' : JSON.stringify(a.body), { status: a.status, headers: { 'content-type': 'application/json' } });
  };
  return { impl: impl as unknown as typeof fetch, calls };
}

describe('pacing and refusals', () => {
  it('spaces requests at least 5 seconds apart and sends the project User-Agent and no key', async () => {
    const waits: number[] = [];
    const f = fakeFetch(() => ({ status: 200, body: [] }));
    const client = createClient({ minIntervalMs: { 'api.ebird.org': EBIRD_GAP_MS }, retries: 0, fetchImpl: f.impl, sleep: async (ms) => void waits.push(ms) });
    await ebirdGet(client, '/ref/hotspot/geo?lat=1&lng=2');
    await ebirdGet(client, '/ref/hotspot/geo?lat=1&lng=2');
    expect(EBIRD_GAP_MS).toBeGreaterThanOrEqual(5000);
    expect(Math.max(...waits)).toBeGreaterThan(4900);
    for (const c of f.calls) {
      expect(c.headers['user-agent']).toBe('CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)');
      expect(Object.keys(c.headers).map((k) => k.toLowerCase())).not.toContain('x-ebirdapitoken');
    }
  });

  it('on 429, 401 or 403 waits 60 seconds and tries once more', async () => {
    let n = 0;
    const waits: number[] = [];
    const f = fakeFetch(() => (n++ === 0 ? { status: 429 } : { status: 200, body: { ok: 1 } }));
    const client = createClient({ minIntervalMs: { default: 0 }, retries: 0, fetchImpl: f.impl, sleep: async () => {} });
    expect(await ebirdGet(client, '/x', { sleep: async (ms: number) => void waits.push(ms) })).toEqual({ ok: 1 });
    expect(waits).toEqual([REFUSAL_WAIT_MS]);
    expect(REFUSAL_WAIT_MS).toBe(60_000);
    expect(f.calls).toHaveLength(2);
  });

  it('stops when refused twice, and never tries a third time', async () => {
    for (const status of [401, 403, 429]) {
      const f = fakeFetch(() => ({ status }));
      const client = createClient({ minIntervalMs: { default: 0 }, retries: 0, fetchImpl: f.impl, sleep: async () => {} });
      await expect(ebirdGet(client, '/x', { sleep: async () => {} })).rejects.toBeInstanceOf(RefusedError);
      expect(f.calls).toHaveLength(2);
    }
  });

  it('gives null for a 404', async () => {
    const f = fakeFetch(() => ({ status: 404 }));
    const client = createClient({ minIntervalMs: { default: 0 }, retries: 0, fetchImpl: f.impl, sleep: async () => {} });
    expect(await ebirdGet(client, '/x')).toBeNull();
  });
});

describe('a run on Kerala\'s parks, with a fake eBird', () => {
  // Thattekad's point and two hotspots named for it, inside its 10 km radius.
  const near = [
    { locId: 'L3789514', locName: 'Thattekkad Bird Sanctuary--General Area', lat: 10.13, lng: 76.69, numSpeciesAllTime: 277 },
    { locId: 'L2726505', locName: 'Thattekad Bird Sanctuary--Urulanthanni', lat: 10.17, lng: 76.7, numSpeciesAllTime: 250 },
  ];
  const answer = (path: string) => {
    if (path.startsWith('/ref/taxonomy')) return { status: 200, body: fixture('ebird-taxonomy.json') };
    if (path.startsWith('/ref/hotspot/geo')) return { status: 200, body: near };
    if (path.startsWith('/product/lists/')) return { status: 200, body: fixture('ebird-lists.json') };
    if (path.startsWith('/product/checklist/view/')) return { status: 200, body: fixture('ebird-checklist.json') };
    return { status: 404 };
  };
  const clientFor = (f: ReturnType<typeof fakeFetch>) => createClient({ minIntervalMs: { default: 0 }, retries: 0, fetchImpl: f.impl, sleep: async () => {} });
  const prevThattekad = {
    read_on: '2026-12-06',
    hotspots: near.map((h) => ({ id: h.locId, name: h.locName, lat: null, lon: null, km: null, species_all_time: h.numSpeciesAllTime })),
    checklists: 40,
    observers: 26,
    from: '2026-11-23',
    to: '2026-12-06',
    birds: { 'malabar-grey-hornbill': { checklists: 30, observers: 20, latest: '2026-12-06' } },
  };

  it('keeps a park\'s counts with no checklist request when its hotspots are unchanged and recent', async () => {
    const f = fakeFetch(answer);
    const previous = { parks: { thattekad: prevThattekad } };
    const { snapshot, report } = await run({ root: KERALA.root, state: KERALA, only: new Set(['thattekad']), client: clientFor(f), previous, now: new Date('2026-12-10T00:00:00Z'), log: () => {} });
    expect(f.calls.filter((c) => c.path.startsWith('/product/'))).toEqual([]);
    expect(f.calls.map((c) => c.path.split('?')[0])).toEqual(['/ref/taxonomy/ebird', '/ref/hotspot/geo']);
    expect(report.parks.thattekad.action).toBe('reused');
    expect(snapshot.parks.thattekad.birds).toEqual(prevThattekad.birds);
    // The run fills in the hotspot positions and distances the previous snapshot lacked.
    expect(snapshot.parks.thattekad.hotspots[0]).toMatchObject({ id: 'L3789514', lat: 10.13, lon: 76.69, km: expect.any(Number) });
    expect(schemasFor(KERALA).EbirdEvidence.safeParse(snapshot).success).toBe(true);
  });

  it('reads the checklists again when the hotspot set changed, and stores counts only', async () => {
    const f = fakeFetch(answer);
    const previous = { parks: { thattekad: { ...prevThattekad, hotspots: prevThattekad.hotspots.slice(0, 1) } } };
    const { snapshot, report } = await run({ root: KERALA.root, state: KERALA, only: new Set(['thattekad']), client: clientFor(f), previous, now: new Date('2026-12-10T00:00:00Z'), log: () => {} });
    expect(report.parks.thattekad.action).toBe('fetched');
    // two hotspot feeds, then each recent checklist once (the same ids in both feeds count once)
    expect(f.calls.filter((c) => c.path.startsWith('/product/lists/'))).toHaveLength(2);
    expect(f.calls.filter((c) => c.path.startsWith('/product/checklist/view/'))).toHaveLength(4);
    const t = snapshot.parks.thattekad;
    expect(t.checklists).toBe(4);
    expect(t.read_on).toBe('2026-12-10');
    expect(JSON.stringify(snapshot)).not.toMatch(/Observer|S100/);
    expect(schemasFor(KERALA).EbirdEvidence.safeParse(snapshot).success).toBe(true);
    expect(snapshot.citation).toBe(citation('2026-12-10'));
  });

  it('stops the whole run on a second refusal, so nothing is written', async () => {
    const f = fakeFetch((p) => (p.startsWith('/ref/hotspot/geo') ? { status: 403 } : answer(p)));
    await expect(
      run({ root: KERALA.root, state: KERALA, only: new Set(['thattekad']), client: clientFor(f), previous: null, sleep: async () => {}, log: () => {} }),
    ).rejects.toBeInstanceOf(RefusedError);
  });
});

describe('importing the scratch snapshot (one-off)', () => {
  const scratch = {
    retrieved: '2026-12-06',
    years: 10,
    states: {
      kerala: {
        birds: {},
        unmatched: [],
        parks: {
          thattekad: {
            done: true,
            hotspots: [{ id: 'L3789514', name: 'Thattekkad Bird Sanctuary--General Area', species_all_time: 277 }],
            checklists: 40,
            observers: 26,
            from: '2026-11-23',
            to: '2026-12-06',
            species: {
              'malabar-grey-hornbill': { checklists: 30, observers: 20, latest: '2026-12-06', ever: true },
              'great-hornbill': { checklists: 0, observers: 0, latest: null, ever: true },
            },
          },
          kumarakom: { done: true, hotspots: [{ id: 'L2955671', name: 'Kumarakom', species_all_time: 144 }], checklists: 40, observers: 17, from: '2026-01-31', to: '2026-12-03', species: {} },
        },
      },
    },
  };
  it('keeps the counts, drops all-time-only birds, leaves positions empty and leaves Kumarakom out', () => {
    const { snapshot, notes } = importScratch(scratch, 'kerala', { leaveOut: ['kumarakom'] });
    expect(Object.keys(snapshot.parks)).toEqual(['thattekad']);
    expect(snapshot.parks.thattekad.birds).toEqual({ 'malabar-grey-hornbill': { checklists: 30, observers: 20, latest: '2026-12-06' } });
    expect(snapshot.parks.thattekad.hotspots[0]).toMatchObject({ lat: null, lon: null, km: null });
    expect(notes.join('\n')).toMatch(/kumarakom: left out/);
    expect(schemasFor(KERALA).EbirdEvidence.safeParse(snapshot).success).toBe(true);
  });
});

describe('the refresh runner and summary', () => {
  it('runs eBird only when it is named, between GBIF and links', async () => {
    const { chooseSteps } = await import('../../scripts/fetch/refresh.mjs');
    expect(chooseSteps('all', undefined)).not.toContain('ebird');
    expect(chooseSteps('links,ebird,gbif', undefined)).toEqual(['gbif', 'ebird', 'links']);
    expect(chooseSteps(null, ['ebird'])).toEqual(['ebird']);
  });

  it('summarises the eBird report, with its suggestions and unmatched birds', async () => {
    const { summarise } = await import('../../scripts/fetch/summary.mjs');
    const md = summarise({
      wikidata: null,
      commons: null,
      gbif: null,
      links: null,
      ebird: {
        retrieved: '2026-12-06',
        requests: 31,
        taxa: { a: {} },
        unmatched: [{ slug: 'b' }],
        parks: { thattekad: { action: 'reused' }, kumarakom: { action: 'fetched' } },
        suggestions: { a: [{ park: 'thattekad', checklists: 9, sampled: 40, tier: 2 }] },
        errors: [],
      },
    });
    expect(md).toContain('### eBird evidence');
    expect(md).toContain('Read on 2026-12-06: 31 requests.');
    expect(md).toContain('Parks read: 1; counts kept (same hotspots, less than 30 days old): 1');
    expect(md).toContain('- `a`: thattekad (9 of 40, tier 2)');
    expect(md).toContain('- Unmatched `b`');
    expect(summarise({ wikidata: null, commons: null, gbif: null, links: null })).not.toContain('eBird');
  });
});
