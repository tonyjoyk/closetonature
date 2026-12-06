// Smoke set (plan section 5: J1, J5 and J9 in CI). Runs against the built site under the base path.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const BASE = process.env.SITE_BASE ?? '/closetonature/';

// The tile count follows the published data, so the test holds as the dataset grows.
const INDEX = JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8'));
const ANIMAL_COUNT: number = INDEX.animals.length;
const AMPHIBIANS: { slug: string; name: string }[] = INDEX.animals.filter((a: { group: string }) => a.group === 'amphibians');

/** Records every request the page makes. */
function recordRequests(page: Page): URL[] {
  const seen: URL[] = [];
  page.on('request', (r) => seen.push(new URL(r.url())));
  return seen;
}

test.describe('smoke @smoke', () => {
  test('home renders every published animal tile before and after scripts run', async ({ page, baseURL }) => {
    await page.goto('./');
    const tiles = page.locator('[data-area="list"] a.tile');
    await expect(tiles).toHaveCount(ANIMAL_COUNT);
    await expect(tiles.first()).toHaveAttribute('href', new RegExp(`^${BASE}in/kerala/[a-z0-9-]+/$`));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/closetonature\/in\/kerala\/$/);

    // The same tiles are in the HTML itself, with no script.
    const html = await (await page.request.get(baseURL!)).text();
    expect(html.match(/class="tile"/g)?.length).toBe(ANIMAL_COUNT);
  });

  test('opening an animal changes the URL, and Back restores it', async ({ page }) => {
    await page.goto('in/kerala/');
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]')); // hydrated
    await page.locator('a.tile[data-slug="great-hornbill"]').click();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/great-hornbill/$`));
    await expect(page.locator('#panel-name')).toHaveText('Great hornbill');
    await expect(page).toHaveTitle(/Kerala/);

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
    await expect(page.locator('#panel-name')).toHaveCount(0);

    await page.goForward();
    await expect(page.locator('#panel-name')).toHaveText('Great hornbill');
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
  });

  test('a deep link opens the animal, and Close goes to the home page', async ({ page }) => {
    const frog = AMPHIBIANS[0];
    await page.goto(`in/kerala/${frog.slug}/?group=amphibians`);
    await expect(page.locator('#panel-name')).toHaveText(frog.name);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    await expect(page.locator('[data-area="list"] a.tile')).toHaveCount(AMPHIBIANS.length);
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/\\?group=amphibians$`));
  });

  test('no request leaves the base path or goes to another host', async ({ page, baseURL }) => {
    const requests = recordRequests(page);
    const origin = new URL(baseURL!).origin;
    for (const path of ['./', 'in/kerala/', 'in/kerala/asian-elephant/', 'how-we-score/', 'sources/', 'no-such-page/']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
    }
    await page.goto('in/kerala/');
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    await page.locator('a.tile[data-slug="purple-frog"]').click();
    await page.waitForLoadState('networkidle');

    expect(requests.length).toBeGreaterThan(0);
    const outside = requests.filter((u) => u.protocol !== 'data:' && (u.origin !== origin || !u.pathname.startsWith(BASE)));
    expect(outside.map(String)).toEqual([]);
  });

  test('an unknown link shows the not-found page', async ({ page }) => {
    const res = await page.goto('in/kerala/dodo/');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("We don't have this animal yet.");
  });
});
