// Roaming animals: the performance gates (T13; plan section 2.6 and test plan row "Performance budget").
//   PERF-3  one frame for 10 roamers takes less than 4 ms (median of 300 frames)
//   size    the roam chunk is 40 KB gzip or less
// Skips on a build with PUBLIC_ROAMERS=off. Numbers are printed, so the task report can quote them.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';

// The park with the most roamer species: choosing it shows the most animals at once.
const INDEX = JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8')) as { animals: { slug: string; parks: string[] }[]; parks: { slug: string }[] };
const ROAMER_SLUGS = ['asian-elephant', 'gaur', 'nilgiri-tahr', 'lion-tailed-macaque', 'malabar-giant-squirrel', 'indian-peafowl', 'great-hornbill'];
const roamersAt = (park: string) => INDEX.animals.filter((a) => ROAMER_SLUGS.includes(a.slug) && a.parks.includes(park)).length;
const BUSY = [...INDEX.parks].sort((x, y) => roamersAt(y.slug) - roamersAt(x.slug))[0].slug;

const FRAME_BUDGET_MS = 4;
const CHUNK_BUDGET_BYTES = 40 * 1024;

type Bench = { medianMs: number; p95Ms: number; count: number; frames: number; species: string[] };
type Debug = {
  bench(count: number, frames?: number): Bench;
  roamers(): { opacity: number; state: string }[];
  stats(): { frames: number; frameMs: number[]; loaded: string[] };
};
const debug = (page: Page) => page.evaluateHandle(() => (window as unknown as { __ctnRoam: Debug }).__ctnRoam);

async function open(page: Page): Promise<boolean> {
  await page.goto('in/kerala/?animals=on');
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await expect(page.locator('[data-area="map"]')).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  if ((await page.locator('.roam-pause').count()) === 0) return false;
  // A first visit has one help card, the key, which also asks for the location (walkthrough item 2).
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.waitForFunction(() => !!(window as unknown as { __ctnRoam?: Debug }).__ctnRoam, null, { timeout: 20_000 });
  return true;
}

test.describe('roam performance', () => {
  test.describe.configure({ mode: 'serial' }); // timings: one at a time

  test('one frame for 10 roamers: median under 4 ms', async ({ page }) => {
    test.setTimeout(120_000);
    test.skip(!(await open(page)), 'This build has PUBLIC_ROAMERS=off.');
    // No animal at the state view (owner, 6 Dec 2026), so one step in, then every species file that
    // view needs is in, so the bench mixes the species.
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.waitForFunction(() => (window as unknown as { __ctnRoam: Debug }).__ctnRoam.stats().loaded.length >= 5, null, { timeout: 30_000 });
    const d = await debug(page);
    await d.evaluate((d) => d.bench(10, 60)); // warm up
    const bench = await d.evaluate((d) => d.bench(10, 300));
    console.log(`roam bench: ${bench.count} roamers (${[...new Set(bench.species)].join(', ')}), ${bench.frames} frames, median ${bench.medianMs.toFixed(2)} ms, p95 ${bench.p95Ms.toFixed(2)} ms`);
    expect(bench.count).toBe(10);
    expect(bench.medianMs).toBeLessThan(FRAME_BUDGET_MS);
  });

  test('live frames at park zoom: median under 4 ms', async ({ page }) => {
    test.setTimeout(120_000);
    test.skip(!(await open(page)), 'This build has PUBLIC_ROAMERS=off.');
    await page.locator(`[data-area="map"] [data-park="${BUSY}"]`).click();
    await page.waitForFunction(() => (window as unknown as { __ctnRoam: Debug }).__ctnRoam.roamers().filter((r) => r.opacity > 0.9).length >= 2, null, { timeout: 30_000 });
    const d = await debug(page);
    const start = (await d.evaluate((d) => d.stats())).frames;
    await page.waitForFunction((start) => (window as unknown as { __ctnRoam: Debug }).__ctnRoam.stats().frames >= start + 300, start, { timeout: 60_000 });
    const s = await d.evaluate((d) => ({ ms: d.stats().frameMs, n: d.roamers().length }));
    const sorted = [...s.ms].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    console.log(`roam live: ${s.n} roamers on screen, ${sorted.length} frames, median ${median.toFixed(2)} ms, p95 ${sorted[Math.floor(sorted.length * 0.95)].toFixed(2)} ms, longest ${sorted[sorted.length - 1].toFixed(1)} ms`);
    expect(sorted.length).toBe(300);
    expect(median).toBeLessThan(FRAME_BUDGET_MS);
  });

  test('the roam chunk is 40 KB gzip or less', async ({ page, request }) => {
    test.setTimeout(60_000);
    const scripts: string[] = [];
    page.on('request', (r) => {
      if (/roam/i.test(new URL(r.url()).pathname) && r.url().split('?')[0].endsWith('.js')) scripts.push(r.url());
    });
    test.skip(!(await open(page)), 'This build has PUBLIC_ROAMERS=off.');
    let bytes = 0;
    const parts: string[] = [];
    for (const u of [...new Set(scripts)]) {
      const size = gzipSync(await (await request.get(u)).body(), { level: 9 }).length;
      bytes += size;
      parts.push(`${u.split('/').pop()} ${(size / 1024).toFixed(1)} KB`);
    }
    console.log(`roam chunk: ${(bytes / 1024).toFixed(1)} KB gzip (${parts.join(', ')})`);
    expect(parts.some((p) => /RoamLayer/.test(p))).toBe(true);
    expect(bytes).toBeLessThanOrEqual(CHUNK_BUDGET_BYTES);
  });
});
