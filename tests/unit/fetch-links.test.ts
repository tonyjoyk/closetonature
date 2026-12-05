// Fetch step 4 (links), the shared HTTP client and the refresh runner.
import { describe, expect, it } from 'vitest';
import { checkLink, classifyStatus, collectLinks, pruneDead } from '../../scripts/fetch/links.mjs';
import { NetworkError, USER_AGENT, createClient, describeFetchError, retryAfterMs } from '../../scripts/fetch/lib/http.mjs';
import { chooseSteps } from '../../scripts/fetch/refresh.mjs';
import { summarise } from '../../scripts/fetch/summary.mjs';

const src = (url?: string) => ({ name: 'Wikidata', ...(url ? { url } : {}), licence: 'CC0 1.0', retrieved: '2026-12-05' });
const snapshot = () => ({
  source: 'Wikidata',
  retrieved: '2026-12-05',
  licence: 'CC0 1.0',
  animals: {
    'asian-elephant': {
      wikipedia: { value: 'https://en.wikipedia.org/wiki/Asian_elephant', status: 'sourced', basis: 'b', source: src('https://www.wikidata.org/wiki/Q133006') },
      risk_category: { value: 'EN', status: 'sourced', basis: 'b', source: { ...src('https://www.iucnredlist.org/details/7140/0') } },
      photo: { value: { file_page: 'https://commons.wikimedia.org/wiki/File:X.jpg', author: 'A', licence: 'CC BY 4.0', licence_url: 'https://creativecommons.org/licenses/by/4.0' }, status: 'sourced', basis: 'b', source: src('https://commons.wikimedia.org/wiki/File:X.jpg') },
    },
  },
  parks: { periyar: { official_url: { value: 'https://example.org/periyar', status: 'sourced', basis: 'b', source: src('https://www.wikidata.org/wiki/Q548153') } } },
});

const response = (status: number, url = '') => {
  const r = new Response(status === 204 ? null : 'x', { status });
  if (url) Object.defineProperty(r, 'url', { value: url });
  return r;
};
const noSleep = async () => {};

describe('collecting and pruning links', () => {
  it('finds every link with its path', () => {
    const links = collectLinks(snapshot());
    expect(links.map((l: { url: string }) => l.url)).toContain('https://example.org/periyar');
    expect(links.map((l: { url: string }) => l.url)).toContain('https://creativecommons.org/licenses/by/4.0');
    expect(links.find((l: { url: string }) => l.url === 'https://example.org/periyar')?.path).toEqual(['parks', 'periyar', 'official_url', 'value']);
  });

  it('removes a dead official website, Wikipedia link, photo or source link, and nothing else', () => {
    const s = snapshot();
    expect(pruneDead(s, ['parks', 'periyar', 'official_url', 'value'])).toBe('removed official_url');
    expect(s.parks.periyar).toEqual({});
    expect(pruneDead(s, ['animals', 'asian-elephant', 'risk_category', 'source', 'url'])).toMatch(/source link/);
    expect(s.animals['asian-elephant'].risk_category.value).toBe('EN');
    expect('url' in s.animals['asian-elephant'].risk_category.source).toBe(false);
    expect(pruneDead(s, ['animals', 'asian-elephant', 'photo', 'value', 'licence_url'])).toBeNull();
    expect(pruneDead(s, ['animals', 'asian-elephant', 'photo', 'value', 'file_page'])).toBe('removed photo');
    expect('photo' in s.animals['asian-elephant']).toBe(false);
  });

  it('classifies statuses: only 404 and 410 are dead', () => {
    expect(classifyStatus(200)).toBe('ok');
    expect(classifyStatus(301)).toBe('ok');
    expect(classifyStatus(404)).toBe('dead');
    expect(classifyStatus(410)).toBe('dead');
    expect(classifyStatus(403)).toBe('blocked');
    expect(classifyStatus(500)).toBe('unknown');
  });

  it('asks again with GET when HEAD is refused, and treats an unknown host as dead', async () => {
    const calls: string[] = [];
    const fetchImpl = async (url: string, init: RequestInit) => {
      calls.push(`${init.method} ${url}`);
      if (url.includes('head-refused')) return init.method === 'HEAD' ? response(405) : response(200);
      if (url.includes('gone')) return response(404);
      if (url.includes('nohost')) throw new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } });
      throw new TypeError('fetch failed', { cause: { code: 0, message: 'Request was cancelled.' } });
    };
    const client = createClient({ fetchImpl: fetchImpl as never, sleep: noSleep, retries: 1, minIntervalMs: { default: 0 } });
    expect(await checkLink(client, 'https://a.example/head-refused')).toMatchObject({ result: 'ok', status: 200 });
    expect(calls.filter((c) => c.includes('head-refused'))).toEqual(['HEAD https://a.example/head-refused', 'GET https://a.example/head-refused']);
    expect(await checkLink(client, 'https://a.example/gone')).toMatchObject({ result: 'dead', status: 404 });
    expect(await checkLink(client, 'https://nohost.example/')).toMatchObject({ result: 'dead' });
    expect(await checkLink(client, 'https://blocked.example/')).toMatchObject({ result: 'unreachable', detail: expect.stringMatching(/proxy refused/) });
  });
});

describe('HTTP client', () => {
  it('sends a generic User-Agent with the repo address and no personal details', async () => {
    let ua = '';
    const client = createClient({ fetchImpl: (async (_u: string, init: RequestInit) => {
      ua = (init.headers as Record<string, string>)['user-agent'];
      return response(200);
    }) as never, sleep: noSleep });
    await client.raw('https://www.wikidata.org/');
    expect(ua).toBe(USER_AGENT);
    expect(ua).toMatch(/^CloseToNatureDataBot\/\d/);
    expect(ua).toContain('https://github.com/tonyjoyk/closetonature');
    expect(ua).not.toMatch(/@/);
  });

  it('retries a 429 three times at most, waiting as Retry-After asks (capped)', async () => {
    const waits: number[] = [];
    let n = 0;
    const fetchImpl = async () => {
      n += 1;
      if (n <= 2) return new Response('slow down', { status: 429, headers: { 'retry-after': n === 1 ? '40' : '900' } });
      return Response.json({ ok: 1 });
    };
    const client = createClient({ fetchImpl: fetchImpl as never, sleep: async (ms: number) => void waits.push(ms), minIntervalMs: { default: 0 }, maxWaitMs: 60_000 });
    expect(await client.json('https://www.wikidata.org/w/api.php')).toEqual({ ok: 1 });
    expect(waits.filter((w) => w >= 1000)).toEqual([40_000, 60_000]);
  });

  it('does not retry a 404, and gives up after three retries on network errors with a readable reason', async () => {
    let n = 0;
    const notFound = createClient({ fetchImpl: (async () => (n++, response(404))) as never, sleep: noSleep });
    await expect(notFound.json('https://api.gbif.org/v1/x')).rejects.toThrow(/HTTP 404/);
    expect(n).toBe(1);
    let m = 0;
    const down = createClient({
      fetchImpl: (async () => {
        m += 1;
        throw new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } });
      }) as never,
      sleep: noSleep,
    });
    const err = await down.json('https://api.gbif.org/v1/x').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(NetworkError);
    expect((err as Error).message).toBe('cannot reach api.gbif.org: the host name did not resolve (ENOTFOUND)');
    expect(m).toBe(4);
  });

  it('reads Retry-After in seconds or as a date', () => {
    expect(retryAfterMs('40')).toBe(40_000);
    expect(retryAfterMs('Sat, 05 Dec 2026 10:00:10 GMT', Date.parse('Sat, 05 Dec 2026 10:00:00 GMT'))).toBe(10_000);
    expect(retryAfterMs(null)).toBeNull();
    expect(describeFetchError({ name: 'TimeoutError' })).toBe('timed out');
  });
});

describe('refresh runner and summary', () => {
  it('runs the steps in a fixed order and refuses unknown ones', () => {
    expect(chooseSteps('', undefined)).toEqual(['wikidata', 'photos', 'gbif', 'links']);
    expect(chooseSteps('links, wikidata', undefined)).toEqual(['wikidata', 'links']);
    expect(chooseSteps(null, ['gbif'])).toEqual(['gbif']);
    expect(chooseSteps('all', undefined)).toHaveLength(4);
    expect(() => chooseSteps('wikidata; rm -rf /', undefined)).toThrow(/unknown step/);
  });

  it('summarises resolved animals, photos, mismatches, evidence and dead links', () => {
    const md = summarise({
      wikidata: {
        retrieved: '2026-12-05',
        position_conflict_km: 5,
        position_conflicts: [{ slug: 'thattekad', wikidata_id: 'Q6772512', km: 48.9, curated: { lon: 76.7, lat: 10.13 }, wikidata: { lon: 76.71, lat: 10.57 } }],
        animals: { a: { status: 'resolved', risk: 'NT', draft_risk: 'EN', risk_mismatch: true }, b: { status: 'unresolved', reason: 'no Wikidata item has this taxon name' } },
        parks: {},
        towns: {},
      },
      commons: { animals: { a: { status: 'accepted', rejected: [{ file: 'File:X.jpg', reason: 'licence "CC BY-NC 4.0" is not allowed' }] } } },
      gbif: { since: 2015, max_uncertainty_m: 10000, taxa: { a: { status: 'resolved' } }, counts: { a: { periyar: { kept: 25 } } }, errors: [] },
      links: { checked: '2026-12-05', counts: { ok: 3, dead: 1 }, links: [{ url: 'https://gone.example/', result: 'dead', found_in: ['x'] }], removed: [], dead_in_curated_files: [] },
      steps: [{ name: 'wikidata', ok: true, code: 0 }, { name: 'photos', ok: false, code: 2 }],
    });
    expect(md).toContain('Animals resolved: 1 of 2');
    expect(md).toContain('| `a` | EN | NT |');
    expect(md).toContain('`thattekad` (Q6772512): 48.9 km apart');
    expect(md).toContain('CC BY-NC 4.0');
    expect(md).toContain('Seen often (20 or more): 1');
    expect(md).toContain('https://gone.example/');
    expect(md).toContain('| photos | failed (exit 2) |');
  });
});
