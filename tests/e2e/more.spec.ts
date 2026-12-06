// "More to spot" (more-animals plan, sections 3 and 4): the two-part list, merging under a filter, a sort
// and a search, the kind chips, a light animal's page, an animal with no park, and the short photo credit.
// Every expectation comes from the published data, so the tests hold as the dataset grows.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

type Animal = {
  slug: string;
  name: string;
  group: string;
  tier: 'featured' | 'more';
  kind: string | null;
  sub: string | null;
  spot: number | null;
  risk: { number: number | null };
  parks: string[];
};
type Detail = {
  slug: string;
  tier: string;
  look_for: { value: string } | null;
  wikipedia: { value: string } | null;
  photo: { value: { author: string; credit_short?: string; licence: string } } | null;
};
const INDEX = JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8')) as { animals: Animal[] };
const ANIMALS = INDEX.animals;
const DETAILS = readdirSync('data/published/kerala/animals').map((f) => JSON.parse(readFileSync(`data/published/kerala/animals/${f}`, 'utf8')) as Detail);
const detail = (slug: string) => DETAILS.find((d) => d.slug === slug)!;
const FEATURED = ANIMALS.filter((a) => a.tier === 'featured');
const MORE = ANIMALS.filter((a) => a.tier === 'more');
const byName = (a: Animal, b: Animal) => a.name.localeCompare(b.name, 'en');
const rank = (a: Animal) => (a.tier === 'featured' ? 0 : 1);
// The default sort: easiest to spot first, featured first on ties, then by name.
const easiest = (list: Animal[]) => [...list].sort((a, b) => (b.spot ?? -1) - (a.spot ?? -1) || rank(a) - rank(b) || byName(a, b));

const LIGHT = MORE.find((a) => a.parks.length > 0 && detail(a.slug).look_for);
const NO_PARK = MORE.find((a) => a.parks.length === 0);
const SHORT_CREDIT = DETAILS.find((d) => d.photo?.value.credit_short && d.photo.value.author.length > 120);

const tiles = (page: Page) => page.locator('[data-area="list"] a.tile');
const heading = (page: Page) => page.locator('#list-heading');
const search = (page: Page) => page.getByRole('combobox', { name: 'Search animals or parks' });

async function ready(page: Page, path = 'in/kerala/') {
  await page.goto(path);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await expect(search(page)).toBeVisible();
}

test.describe('More to spot', () => {
  test.skip(MORE.length === 0, 'No "More to spot" animals are published yet.');

  test('the first view is the featured animals, then a real "More to spot" heading with its count', async ({ browser, baseURL }) => {
    // In the server HTML, before any script runs.
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${baseURL}in/kerala/`);
    await expect(heading(page)).toHaveText(`${ANIMALS.length} animals in Kerala`);
    const first = page.locator('[data-area="list"] ul.tiles').first().locator('a.tile');
    await expect(first).toHaveCount(FEATURED.length);
    expect(await first.evaluateAll((els) => els.map((e) => e.getAttribute('data-slug')))).toEqual(easiest(FEATURED).map((a) => a.slug));
    const more = page.getByRole('heading', { level: 2, name: `More to spot ${MORE.length} ${MORE.length === 1 ? 'animal' : 'animals'}` });
    await expect(more).toBeVisible();
    const moreTiles = page.locator('ul.tiles--more a.tile');
    await expect(moreTiles).toHaveCount(MORE.length);
    // Light photos load lazily.
    for (const loading of await moreTiles.locator('img').evaluateAll((els) => els.map((e) => e.getAttribute('loading')))) expect(loading).toBe('lazy');
    await context.close();
  });

  test('a light tile carries only what it has: name, risk word and parks line, with no spotting word', async ({ page }) => {
    await ready(page);
    for (const a of MORE.slice(0, 12)) {
      const t = page.locator(`ul.tiles--more a.tile[data-slug="${a.slug}"]`);
      await expect(t.locator('.tile-name')).toHaveText(a.name);
      await expect(t.locator('.tile-words')).not.toHaveText(/to spot|No score/);
      await expect(t.locator('.tile-meta')).toHaveText(a.parks.length ? /parks?/ : /^No park source yet/);
    }
  });

  test('a group filter merges both tiers into one list, featured first on ties', async ({ page }) => {
    const group = ['reptiles', 'amphibians', 'birds', 'mammals'].find((g) => MORE.some((a) => a.group === g) && FEATURED.some((a) => a.group === g))!;
    const inGroup = ANIMALS.filter((a) => a.group === group);
    await ready(page, `in/kerala/?group=${group}`);
    await expect(page.locator('#more-heading')).toHaveCount(0);
    await expect(tiles(page)).toHaveCount(inGroup.length);
    expect(await tiles(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-slug')))).toEqual(easiest(inGroup).map((a) => a.slug));
  });

  test('another sort merges the tiers too', async ({ page }) => {
    await ready(page, 'in/kerala/?sort=name');
    await expect(page.locator('#more-heading')).toHaveCount(0);
    const names = await tiles(page).locator('.tile-name').allTextContents();
    expect(names).toEqual([...ANIMALS].sort(byName).map((a) => a.name));
  });

  test('a search finds light animals and merges the tiers', async ({ page }) => {
    const target = MORE[0];
    const q = target.name.split(' ').at(-1)!.slice(0, 5);
    const hits = ANIMALS.filter((a) => a.name.toLowerCase().includes(q.toLowerCase()));
    await ready(page);
    await search(page).fill(q);
    await search(page).press('Escape');
    await expect(tiles(page)).toHaveCount(hits.length);
    await expect(page.locator(`[data-area="list"] a.tile[data-slug="${target.slug}"]`)).toBeVisible();
    await expect(page.locator('#more-heading')).toHaveCount(0);
  });

  test('a light animal opens the same panel with only the sections it has', async ({ page }) => {
    test.skip(!LIGHT, 'No light animal with a park.');
    const a = LIGHT!;
    const d = detail(a.slug);
    await ready(page);
    await page.locator(`a.tile[data-slug="${a.slug}"]`).click();
    await expect(page).toHaveURL(new RegExp(`in/kerala/${a.slug}/`));
    const panel = page.locator('[data-area="panel"]');
    await expect(panel.locator('#panel-name')).toHaveText(a.name);
    await expect(panel.getByText('This is a short entry: where it lives in Kerala and what to look for.')).toBeVisible();
    const bar = panel.getByRole('navigation', { name: 'Sections' });
    await expect(bar.getByRole('link')).toHaveText(['Overview', 'Where', 'Look for']);
    await expect(panel.getByRole('heading', { name: 'Where in Kerala' })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'What to look for' })).toBeVisible();
    await expect(panel.getByText(d.look_for!.value)).toBeVisible();
    for (const missing of ['How to spot it', 'Population trend', 'Close relatives', 'Favourite food']) {
      await expect(panel.getByRole('heading', { name: missing })).toHaveCount(0);
    }
    await expect(panel.getByText('Chance of spotting')).toHaveCount(0);
    await expect(panel.locator('[data-place]')).toHaveCount(a.parks.length);
    for (const el of await panel.locator('.ap-place-evidence').all()) await expect(el).toHaveAttribute('data-status', /confirmed|likely|unconfirmed/);
    if (d.wikipedia) await expect(panel.getByRole('link', { name: /Read more on Wikipedia/ })).toHaveAttribute('href', d.wikipedia.value);
  });

  test('an animal with no park says so in words, in the list and on its page', async ({ page }) => {
    test.skip(!NO_PARK, 'Every light animal has a park.');
    const a = NO_PARK!;
    await ready(page);
    await expect(page.locator(`a.tile[data-slug="${a.slug}"] .tile-meta`)).toHaveText(/^No park source yet/);
    await page.goto(`in/kerala/${a.slug}/`);
    const panel = page.locator('[data-area="panel"]');
    await expect(panel.getByText('Lives in Kerala. No source names a park for it yet.')).toBeVisible();
    await expect(panel.locator('[data-place]')).toHaveCount(0);
  });

  test('kind chips narrow reptiles or amphibians, by keyboard', async ({ page }) => {
    const group = (['reptiles', 'amphibians'] as const).find((g) => new Set(ANIMALS.filter((a) => a.group === g && a.sub).map((a) => a.sub)).size > 1);
    test.skip(!group, 'No group has two kinds yet.');
    const sub = ANIMALS.find((a) => a.group === group && a.sub)!.sub!;
    const label = { snakes: 'Snakes', lizards: 'Lizards', turtles: 'Turtles and tortoises', frogs: 'Frogs', toads: 'Toads' }[sub]!;
    const want = ANIMALS.filter((a) => a.group === group && a.sub === sub);
    await ready(page, `in/kerala/?group=${group}`);
    const row = page.getByRole('group', { name: 'Show a kind' });
    await expect(row).toBeVisible();
    const chip = row.getByRole('button', { name: `${label} ${want.length}` });
    await chip.focus();
    await page.keyboard.press('Enter');
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(tiles(page)).toHaveCount(want.length);
    await row.getByRole('button', { name: /^All / }).focus();
    await page.keyboard.press('Space');
    await expect(tiles(page)).toHaveCount(ANIMALS.filter((a) => a.group === group).length);
    // Other groups have no kind row.
    await page.getByRole('button', { name: /^Birds/ }).click();
    await expect(page.getByRole('group', { name: 'Show a kind' })).toHaveCount(0);
  });
});

test.describe('photo credit', () => {
  test.skip(!SHORT_CREDIT, 'No photo has a long credit.');

  test('the panel shows the short credit; the Sources page shows the full one', async ({ page }) => {
    const d = SHORT_CREDIT!;
    await page.goto(`in/kerala/${d.slug}/`);
    const credit = page.locator('.ap-credit');
    await expect(credit).toContainText(`Photo: ${d.photo!.value.credit_short}`);
    await expect(credit).not.toContainText(d.photo!.value.author.slice(0, 120));
    await page.goto('sources/');
    await expect(page.locator(`[data-testid="photo-credits"] li[data-animal="${d.slug}"]`)).toContainText(d.photo!.value.author.replace(/\s+/g, ' ').trim().slice(0, 200));
  });
});
