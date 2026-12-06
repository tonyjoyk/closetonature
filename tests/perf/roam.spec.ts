// Roaming animals: the performance gates (T13; plan section 2.6 and test plan row "Performance budget").
//   PERF-3  one frame for 10 roamers takes less than 4 ms (median of 300 frames)
//   size    the roam chunk is 40 KB gzip or less
// Skips on a build with PUBLIC_ROAMERS=off. Numbers are printed, so the task report can quote them.
// Runs for every state whose registry entry has "roam": true (G7: Kerala and Goa).
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';

type Entry = { slug: string; name: string; roam?: boolean; roamLinks?: string[] };
type Animal = { slug: string; parks: string[]; park_status?: string[] };
const REGISTRY = JSON.parse(readFileSync('states/registry.json', 'utf8')) as { states: Entry[] };
const ROAMER_SLUGS = ['asian-elephant', 'gaur', 'nilgiri-tahr', 'lion-tailed-macaque', 'malabar-giant-squirrel', 'indian-peafowl', 'great-hornbill'];

/** Per state: the park with the most roamer species (choosing it shows the most animals at once), and how
 * many species the state has at all (Goa: 3, so the bench mixes those 3). */
const STATES = REGISTRY.states
  .filter((e) => e.roam)
  .map((e) => {
    const index = JSON.parse(readFileSync(`data/published/${e.slug}/index.json`, 'utf8')) as { animals: Animal[]; parks: { slug: string }[] };
    const parksOf = (a: Animal) => a.parks.filter((_, i) => !e.roamLinks || e.roamLinks.includes(a.park_status?.[i] ?? 'unconfirmed'));
    const roamers = index.animals.filter((a) => ROAMER_SLUGS.includes(a.slug) && parksOf(a).length > 0);
    const roamersAt = (park: string) => roamers.filter((a) => parksOf(a).includes(park)).length;
    const busy = [...index.parks].sort((x, y) => roamersAt(y.slug) - roamersAt(x.slug))[0].slug;
    // Kerala: one step in loads five species or more. Goa: its busy park (Mollem) has all three, and
    // only one animal at a time shows at its park zoom.
    const deep = roamers.length < 5;
    return { slug: e.slug, name: e.name, busy, species: Math.min(5, roamers.length), deep, live: deep ? 1 : 2 };
  });

const FRAME_BUDGET_MS = 4;
const CHUNK_BUDGET_BYTES = 40 * 1024;

type Bench = { medianMs: number; p95Ms: number; count: number; frames: number; species: string[] };
type Debug = {
  bench(count: number, frames?: number): Bench;
  roamers(): { opacity: number; state: string }[];
  stats(): { frames: number; frameMs: number[]; loaded: string[] };
};
const debug = (page: Page) => page.evaluateHandle(() => (window as unknown as { __ctnRoam: Debug }).__ctnRoam);

async function open(page: Page, slug: string): Promise<boolean> {
  await page.goto(`in/${slug}/?animals=on`);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await expect(page.locator('[data-area="map"]')).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  if ((await page.locator('.roam-pause').count()) === 0) return false;
  // A first visit has one help card, the key, which also asks for the location (walkthrough item 2).
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.waitForFunction(() => !!(window as unknown as { __ctnRoam?: Debug }).__ctnRoam, null, { timeout: 20_000 });
  return true;
}

for (const st of STATES) test.describe(`roam performance: ${st.name}`, () => {
  test.describe.configure({ mode: 'serial' }); // timings: one at a time

  test('one frame for 10 roamers: median under 4 ms', async ({ page }) => {
    test.setTimeout(120_000);
    test.skip(!(await open(page, st.slug)), 'This build has PUBLIC_ROAMERS=off.');
    // No animal at the state view (owner, 6 Dec 2026), so one step in, then every species file that
    // view needs is in, so the bench mixes the species.
    if (st.deep) await page.locator(`[data-area="map"] [data-park="${st.busy}"]`).click();
    else await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.waitForFunction((n) => (window as unknown as { __ctnRoam: Debug }).__ctnRoam.stats().loaded.length >= n, st.species, { timeout: 30_000 });
    const d = await debug(page);
    await d.evaluate((d) => d.bench(10, 60)); // warm up
    const bench = await d.evaluate((d) => d.bench(10, 300));
    console.log(`${st.name} roam bench: ${bench.count} roamers (${[...new Set(bench.species)].join(', ')}), ${bench.frames} frames, median ${bench.medianMs.toFixed(2)} ms, p95 ${bench.p95Ms.toFixed(2)} ms`);
    expect(bench.count).toBe(10);
    expect(bench.medianMs).toBeLessThan(FRAME_BUDGET_MS);
  });

  test('live frames at park zoom: median under 4 ms', async ({ page }) => {
    test.setTimeout(120_000);
    test.skip(!(await open(page, st.slug)), 'This build has PUBLIC_ROAMERS=off.');
    await page.locator(`[data-area="map"] [data-park="${st.busy}"]`).click();
    await page.waitForFunction((n) => (window as unknown as { __ctnRoam: Debug }).__ctnRoam.roamers().filter((r) => r.opacity > 0.9).length >= n, st.live, { timeout: 30_000 });
    const d = await debug(page);
    const start = (await d.evaluate((d) => d.stats())).frames;
    await page.waitForFunction((start) => (window as unknown as { __ctnRoam: Debug }).__ctnRoam.stats().frames >= start + 300, start, { timeout: 60_000 });
    const s = await d.evaluate((d) => ({ ms: d.stats().frameMs, n: d.roamers().length }));
    const sorted = [...s.ms].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    console.log(`${st.name} roam live: ${s.n} roamers on screen, ${sorted.length} frames, median ${median.toFixed(2)} ms, p95 ${sorted[Math.floor(sorted.length * 0.95)].toFixed(2)} ms, longest ${sorted[sorted.length - 1].toFixed(1)} ms`);
    expect(sorted.length).toBe(300);
    expect(median).toBeLessThan(FRAME_BUDGET_MS);
  });

  test('the roam chunk is 40 KB gzip or less', async ({ page, request }) => {
    test.setTimeout(60_000);
    const scripts: string[] = [];
    page.on('request', (r) => {
      if (/roam/i.test(new URL(r.url()).pathname) && r.url().split('?')[0].endsWith('.js')) scripts.push(r.url());
    });
    test.skip(!(await open(page, st.slug)), 'This build has PUBLIC_ROAMERS=off.');
    let bytes = 0;
    const parts: string[] = [];
    for (const u of [...new Set(scripts)]) {
      const size = gzipSync(await (await request.get(u)).body(), { level: 9 }).length;
      bytes += size;
      parts.push(`${u.split('/').pop()} ${(size / 1024).toFixed(1)} KB`);
    }
    console.log(`${st.name} roam chunk: ${(bytes / 1024).toFixed(1)} KB gzip (${parts.join(', ')})`);
    expect(parts.some((p) => /RoamLayer/.test(p))).toBe(true);
    expect(bytes).toBeLessThanOrEqual(CHUNK_BUDGET_BYTES);
  });
});
