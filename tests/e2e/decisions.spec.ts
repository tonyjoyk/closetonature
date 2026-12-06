// The owner's decisions of 6 Dec 2026, on the built site: "Best chance" never names a park with no source,
// the chosen park comes first in the panel, "Venomous" under a venomous snake's name, "one source only" on
// a likely row, and one card pattern for the ways to look. Animals are picked from the published data.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Status = 'confirmed' | 'likely' | 'unconfirmed';
type Ev = { records: number | null; observers: number | null } | null;
type Link = { park: string; status: Status; evidence: Ev; also: Ev };
type Pub = {
  slug: string;
  tier: 'featured' | 'more';
  name: { value: string };
  parks: Link[];
  best_chance: { value: { park: string } } | null;
  venomous: { value: true; status: string } | null;
  ways_to_see: { value: { park: string | null; link: unknown; risky: boolean; text: string }[] } | null;
};
const INDEX = JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8')) as {
  animals: { slug: string; name: string; tier: 'featured' | 'more'; parks: string[]; park_status: Status[]; venomous: boolean }[];
  parks: { slug: string; name: string; shortName: string; radiusKm: number | null }[];
};
const PUB = (slug: string) => JSON.parse(readFileSync(`data/published/kerala/animals/${slug}.json`, 'utf8')) as Pub;
const ALL = INDEX.animals.map((a) => PUB(a.slug));
const parkName = (slug: string) => INDEX.parks.find((p) => p.slug === slug)!;

const hydrated = (page: Page) => page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
const records = (l: Link) => Math.max(...[l.evidence, l.also].map((e) => (e ? (e.records ?? e.observers ?? 0) : 0)));

/** The rule, written again from the decision: confirmed first (the editor's pick wins), then the likely park with the most records. A tie that is left goes to the larger park, then the name. */
function expectedBest(a: Pub): string | null {
  const pick = a.best_chance?.value.park ?? null;
  const confirmed = a.parks.filter((l) => l.status === 'confirmed');
  if (confirmed.some((l) => l.park === pick)) return pick;
  for (const pool of [confirmed, a.parks.filter((l) => l.status === 'likely')]) {
    if (!pool.length) continue;
    const top = Math.max(...pool.map(records));
    const best = pool.filter((l) => records(l) === top);
    if (best.some((l) => l.park === pick)) return pick;
    return best.map((l) => l.park).sort((x, y) => (parkName(y).radiusKm ?? 0) - (parkName(x).radiusKm ?? 0) || parkName(x).name.localeCompare(parkName(y).name, 'en'))[0];
  }
  return null;
}

test.describe('best chance (owner, 6 Dec 2026)', () => {
  const featured = ALL.filter((a) => a.tier === 'featured');

  test('no featured animal names a park with no source as its best chance', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    for (const a of featured) {
      await page.goto(`${baseURL}in/kerala/${a.slug}/`);
      const box = page.locator('.ap-best');
      await expect(box, a.slug).toHaveCount(1);
      const want = expectedBest(a);
      if (want) {
        await expect(box, a.slug).toHaveAttribute('data-park', want);
        await expect(box, a.slug).not.toHaveAttribute('data-status', 'unconfirmed');
        await expect(box, a.slug).toContainText(parkName(want).shortName);
      } else {
        await expect(box, a.slug).toContainText('No best park yet.');
      }
    }
    await context.close();
  });

  test('an editor\'s pick with no source is replaced (the data still holds such a case)', () => {
    const swapped = featured.filter((a) => a.best_chance && a.parks.find((l) => l.park === a.best_chance!.value.park)?.status === 'unconfirmed');
    expect(swapped.length).toBeGreaterThan(0);
    for (const a of swapped) expect(expectedBest(a), a.slug).not.toBe(a.best_chance!.value.park);
  });

  test('a way at a park with no source never comes first', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    for (const a of featured.filter((x) => (x.ways_to_see?.value.length ?? 0) > 1)) {
      await page.goto(`${baseURL}in/kerala/${a.slug}/`);
      const first = (await page.locator('.ap-ways li .ap-way-title').first().textContent())?.trim();
      const way = a.ways_to_see!.value.find((w) => w.text === first)!;
      const status = way.park ? (a.parks.find((l) => l.park === way.park)?.status ?? 'unconfirmed') : null;
      const anySourced = a.ways_to_see!.value.some((w) => !w.risky && (!w.park || (a.parks.find((l) => l.park === w.park)?.status ?? 'unconfirmed') !== 'unconfirmed'));
      if (anySourced) expect(status, `${a.slug}: ${first}`).not.toBe('unconfirmed');
    }
    await context.close();
  });
});

test.describe('the chosen park in the panel', () => {
  test('with a park chosen, its row comes first in "Where in Kerala" and is marked', async ({ page }) => {
    const a = ALL.find((x) => x.tier === 'featured' && x.parks.length >= 3)!;
    // The park that would otherwise come last.
    const park = [...a.parks].sort((x, y) => records(x) - records(y)).find((l) => l.status === 'unconfirmed')?.park ?? a.parks[a.parks.length - 1].park;
    await page.goto(`in/kerala/${a.slug}/?park=${park}`);
    await hydrated(page);
    const first = page.locator('#places li[data-place]').first();
    await expect(first).toHaveAttribute('data-place', park);
    await expect(first).toHaveAttribute('data-chosen', 'true');
    await expect(first).toContainText('Your chosen park');
    await expect(page.locator('#places li[data-chosen="true"]')).toHaveCount(1);
  });

  test('a likely row says it rests on one source only', async ({ browser, baseURL }) => {
    const a = ALL.find((x) => x.parks.some((l) => l.status === 'likely'))!;
    const l = a.parks.find((x) => x.status === 'likely')!;
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${baseURL}in/kerala/${a.slug}/`);
    await expect(page.locator(`#places li[data-place="${l.park}"] .ap-place-evidence`)).toContainText('Probably here, not confirmed yet. Based on one source only:');
    await context.close();
  });
});

test.describe('Venomous (owner, 6 Dec 2026)', () => {
  const venomous = INDEX.animals.filter((a) => a.venomous);

  test('the data marks venomous snakes as a draft fact, and only snakes', () => {
    expect(venomous.length).toBeGreaterThanOrEqual(9);
    for (const a of venomous) {
      expect(PUB(a.slug).venomous?.status, a.slug).toBe('draft');
      expect(['king-cobra', 'malabar-pit-viper'].includes(a.slug) || a.tier === 'more', a.slug).toBe(true);
    }
  });

  test('a venomous snake carries the one word on its tile and under its name, and no other animal does', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${baseURL}in/kerala/`);
    await expect(page.locator('a.tile .tile-note')).toHaveCount(venomous.length);
    for (const a of venomous) await expect(page.locator(`a.tile[data-slug="${a.slug}"] .tile-note`)).toHaveText('Venomous');
    for (const a of venomous.slice(0, 3)) {
      await page.goto(`${baseURL}in/kerala/${a.slug}/`);
      await expect(page.locator('.ap-venom')).toHaveText('Venomous');
    }
    const plain = INDEX.animals.find((a) => !a.venomous)!;
    await page.goto(`${baseURL}in/kerala/${plain.slug}/`);
    await expect(page.locator('.ap-venom')).toHaveCount(0);
    await context.close();
  });

  test('the Draft note explains the word, and axe is clean on a venomous page', async ({ page }) => {
    const a = venomous.find((x) => x.tier === 'featured') ?? venomous[0];
    await page.goto(`in/kerala/${a.slug}/`);
    await hydrated(page);
    const note = page.getByRole('button', { name: 'Draft, not checked yet. What this means' });
    await note.click();
    const box = page.getByRole('group', { name: 'Draft, not checked yet. What this means' });
    await expect(box).toContainText('Venomous is a fact about the animal, not advice.');
    await expect(box).toContainText('the word Venomous');
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
});

test.describe('ways to look for it: one card pattern', () => {
  test('a way shows its park; only a way with a link is a card, and the others are plain text', async ({ browser, baseURL }) => {
    const a = ALL.find((x) => x.ways_to_see?.value.some((w) => !w.risky && !w.link) && x.ways_to_see?.value.some((w) => w.link));
    test.skip(!a, 'no animal with both kinds of way');
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${baseURL}in/kerala/${a!.slug}/`);
    const items = page.locator('.ap-ways > li');
    const n = await items.count();
    for (let i = 0; i < n; i++) {
      const li = items.nth(i);
      const risky = (await li.getAttribute('class'))!.includes('ap-way--risky');
      if (risky) continue;
      const hasLink = (await li.locator('a.ap-way-link').count()) > 0;
      await expect(li).toHaveClass(hasLink ? /ui-card/ : /ap-way--plain/);
    }
    for (const w of a!.ways_to_see!.value.filter((x) => x.park)) {
      await expect(page.locator('.ap-ways > li', { hasText: w.text }).locator('.ap-way-park')).toHaveText(parkName(w.park!).name);
    }
    await context.close();
  });
});
