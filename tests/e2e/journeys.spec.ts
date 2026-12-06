// T14 gap tests: the parts of J1 to J9 and of the newer features that the area files did not cover.
// Park labels on tiles (exact words from the data), the 17th park (Idukki), J3 with Back and a deep link,
// J4 by keyboard on a tile with a park label, J9 across park, search and flag flows, and the phone home.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

type Animal = { slug: string; name: string; parks: string[]; parks_confirmed: number; park_status: ('confirmed' | 'likely' | 'unconfirmed')[] };
type Park = { slug: string; name: string; shortName: string };
const INDEX = JSON.parse(readFileSync('data/published/kerala.index.json', 'utf8')) as { animals: Animal[]; parks: Park[] };
const BASE = process.env.SITE_BASE ?? '/closetonature/';

const hydrated = (page: Page) => page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
const map = (page: Page) => page.locator('[data-area="map"]');
const tile = (page: Page, slug: string) => page.locator(`[data-area="list"] a.tile[data-slug="${slug}"]`);
async function ready(page: Page, path = 'in/kerala/') {
  await page.goto(path);
  await hydrated(page);
  await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
}

/** The words the tile must carry on the all-Kerala list, from the published counts (owner, 6 Dec 2026: only the count). */
function parkLine(parks: number): string {
  // A light ("More to spot") animal with no park source yet says so in words.
  if (parks === 0) return 'No park source yet';
  return `${parks} ${parks === 1 ? 'park' : 'parks'}`;
}

const HERE = { confirmed: 'Here: confirmed', likely: 'Here: probably', unconfirmed: 'Here: no source yet' } as const;

test.describe('park labels on tiles', () => {
  test('on the all-Kerala list every tile says only its park count, in the server HTML', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${baseURL}in/kerala/`);
    for (const a of INDEX.animals) {
      await expect(tile(page, a.slug).locator('.tile-meta'), a.slug).toHaveText(parkLine(a.parks.length));
    }
    await context.close();
  });

  test('with a park chosen, each tile says how sure we are for that park', async ({ page }) => {
    // The park with links of all three kinds, read from the published data.
    const parkOf = (slug: string) => INDEX.animals.filter((a) => a.parks.includes(slug)).map((a) => a.park_status[a.parks.indexOf(slug)]);
    const park = INDEX.parks.map((p) => p.slug).find((slug) => new Set(parkOf(slug)).size === 3);
    expect(park, 'a park with confirmed, likely and unconfirmed links').toBeTruthy();
    await page.goto(`in/kerala/?park=${park}`);
    await hydrated(page);
    for (const a of INDEX.animals.filter((x) => x.parks.includes(park!))) {
      await expect(tile(page, a.slug).locator('.tile-meta'), a.slug).toHaveText(HERE[a.park_status[a.parks.indexOf(park!)]]);
    }
  });

  test('the data holds every kind of park line, so the words above are all exercised', () => {
    const kinds = new Set(INDEX.animals.map((a) => (a.parks.length === 0 ? 'none' : a.parks.length === 1 ? 'one' : 'many')));
    expect([...kinds].sort()).toEqual(['many', 'none', 'one']);
  });
});

test.describe('the 17th park, Idukki', () => {
  const idukki = INDEX.parks.find((p) => p.slug === 'idukki');

  test('there are 17 parks and each is a pin or a dot with a name', async ({ page }) => {
    expect(INDEX.parks).toHaveLength(17);
    expect(idukki).toBeTruthy();
    await ready(page);
    await expect(map(page).locator('[data-park]')).toHaveCount(INDEX.parks.length);
    const n = INDEX.animals.filter((a) => a.parks.includes('idukki')).length;
    await expect(map(page).locator('[data-park="idukki"]')).toHaveAttribute('aria-label', new RegExp(`^${idukki!.name}, ${n} animals?$`));
  });

  test('search finds it, and choosing it scopes the list and the URL', async ({ page }) => {
    await ready(page);
    const box = page.getByRole('combobox', { name: 'Search animals or parks' });
    await box.fill('idukki');
    await page.getByRole('listbox', { name: 'Parks' }).getByRole('option', { name: new RegExp(idukki!.name) }).click();
    await expect(page).toHaveURL(/\?park=idukki$/);
    const n = INDEX.animals.filter((a) => a.parks.includes('idukki')).length;
    await expect(page.locator('#list-heading')).toHaveText(`${n} ${n === 1 ? 'animal' : 'animals'} at ${idukki!.name}`);
  });
});

test.describe('J3 and J4', () => {
  test('choosing a park adds a Back step; filters and sort add none (owner, 6 Dec 2026)', async ({ page }) => {
    await ready(page, 'in/kerala/?group=birds');
    const park = INDEX.parks.find((p) => INDEX.animals.some((a) => a.parks.includes(p.slug)))!;
    const box = page.getByRole('combobox', { name: 'Search animals or parks' });
    await box.fill(park.name);
    await page.getByRole('listbox', { name: 'Parks' }).getByRole('option', { name: new RegExp(park.name) }).first().click();
    await expect(page).toHaveURL(new RegExp(`park=${park.slug}`));
    // A filter after the park replaces the entry, so one Back undoes the park and keeps the view before it.
    await page.locator('[data-group="mammals"]').click();
    await expect(page).toHaveURL(/group=mammals/);
    await page.goBack();
    await expect(page).not.toHaveURL(/park=/);
    await expect(page).toHaveURL(/group=birds/);
    await expect(page.locator('#list-heading')).toContainText('in Kerala');
  });

  test('a park chosen from the panel: Back undoes the park, Close still returns to the list', async ({ page }) => {
    await ready(page);
    const a = INDEX.animals.find((x) => x.parks.length >= 2)!;
    await tile(page, a.slug).click();
    await expect(page.locator('#panel-name')).toBeVisible();
    await page.locator(`#places li[data-place="${a.parks[1]}"]`).getByRole('button', { name: /Show on map/ }).click();
    await expect(page).toHaveURL(new RegExp(`${a.slug}/\\?park=${a.parks[1]}$`));
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${a.slug}/$`));
    await expect(page.locator('#panel-name')).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`park=${a.parks[1]}$`));
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
    await expect(page.locator('#panel-name')).toHaveCount(0);
  });

  test('a park in the link opens scoped, and the chip clears it', async ({ page }) => {
    await ready(page, 'in/kerala/?park=periyar');
    await expect(map(page).locator('[data-park="periyar"]')).toHaveAttribute('aria-pressed', 'true');
    const n = INDEX.animals.filter((a) => a.parks.includes('periyar')).length;
    await expect(page.locator('[data-area="list"] a.tile')).toHaveCount(n);
    await page.getByRole('button', { name: /\. Show all of Kerala$/ }).click();
    await expect(page).not.toHaveURL(/park=/);
    await expect(page.locator('[data-area="list"] a.tile')).toHaveCount(INDEX.animals.length);
  });

  test('focus on a tile rings exactly its parks, and focus elsewhere clears the rings', async ({ page }) => {
    await ready(page);
    await page.getByRole('button', { name: 'Got it' }).click();
    const a = INDEX.animals.find((x) => x.parks.length >= 2)!;
    await tile(page, a.slug).focus();
    await expect(map(page).locator('[data-park][data-ring="true"]')).toHaveCount(a.parks.length);
    for (const slug of a.parks) await expect(map(page).locator(`[data-park="${slug}"]`)).toHaveAttribute('data-ring', 'true');
    await page.getByRole('combobox', { name: 'Search animals or parks' }).focus(); // Tab would land on the next tile, which rings its own parks
    await expect(map(page).locator('[data-park][data-ring="true"]')).toHaveCount(0);
  });
});

test.describe('J9 across the whole journey', () => {
  test('park, search, panel, flag (mocked) and the static pages make no request outside the base path', async ({ page, baseURL }) => {
    const seen: URL[] = [];
    page.on('request', (r) => seen.push(new URL(r.url())));
    await page.addInitScript(() => {
      (window as unknown as { __CTN_FLAG_ENDPOINT__: string }).__CTN_FLAG_ENDPOINT__ = 'https://flags.test/exec';
    });
    await page.route('https://flags.test/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }),
    );
    await ready(page);
    await map(page).locator('[data-park]').first().click();
    await page.getByRole('combobox', { name: 'Search animals or parks' }).fill('frog');
    await page.keyboard.press('Escape');
    await page.goto('in/kerala/great-hornbill/');
    await hydrated(page);
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Flag for review' }).click();
    await page.getByLabel('Add a note').fill('Test note.');
    await page.getByRole('dialog').getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Thanks. We got your flag.')).toBeVisible();
    for (const p of ['how-we-score/', 'sources/']) await page.goto(p);
    await page.waitForLoadState('networkidle');
    const origin = new URL(baseURL!).origin;
    const outside = seen.filter((u) => u.protocol !== 'data:' && u.protocol !== 'blob:' && u.host !== 'flags.test' && (u.origin !== origin || !u.pathname.startsWith(BASE)));
    expect(outside.map(String)).toEqual([]);
    expect(seen.filter((u) => u.host === 'flags.test').length).toBeGreaterThan(0);
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  test('the animal page at 390 px: no "Show on map", stacked score cards, a one-line section bar (walkthrough item 12)', async ({ page }) => {
    await page.goto('in/kerala/great-hornbill/');
    await hydrated(page);
    await expect(page.locator('#places .ap-showmap').first()).toBeHidden();
    await expect(page.locator('.ap-best .ap-showmap')).toBeHidden();
    const cards = await page.locator('.ap-scores .ui-score').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
    expect(new Set(cards.map((x) => Math.round(x))).size).toBe(1);
    const bar = (await page.locator('.ap-bar').boundingBox())!;
    expect(bar.height).toBeLessThan(80);
    const links = await page.locator('.ap-bar .ui-sectionbar a').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(links).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
  test('a flag can be sent from the phone animal page without a map', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __CTN_FLAG_ENDPOINT__: string }).__CTN_FLAG_ENDPOINT__ = 'https://flags.test/exec';
    });
    await page.route('https://flags.test/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }),
    );
    await page.goto('in/kerala/great-hornbill/');
    await hydrated(page);
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Flag for review' }).click();
    await page.getByLabel('Add a note').fill('Phone note.');
    await page.getByRole('dialog').getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Thanks. We got your flag.')).toBeVisible();
    await expect(page.locator('[data-area="map"]')).toBeHidden();
  });
});
