// Visual snapshots, T14 (plan section 5): seven screens at 1280 x 720 and the home page at 1440 x 900.
// Local only (CI renders differ). Motion is off (the visual project sets reduced motion) and the roaming
// animals are switched off with the documented link switch ?animals=off, so no moving figure sits in a picture.
// First run: npx playwright test --project=visual tests/visual/screens.spec.ts --update-snapshots
// A changed snapshot needs a sentence in the task report.
import { expect, test, type Page } from '@playwright/test';

const OFF = '?animals=off';
const hydrated = (page: Page) => page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
const map = (page: Page) => page.locator('[data-area="map"]');

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  // Only the photos on screen: tiles far down a long list load lazily and are never complete.
  await page.waitForFunction(() =>
    [...document.images].every((i) => {
      if (i.complete) return true;
      const r = i.getBoundingClientRect();
      return r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth;
    }),
  );
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400); // map tiles finish painting
}
async function open(page: Page, path: string, { waitMap = true } = {}) {
  await page.goto(path);
  await hydrated(page);
  if (waitMap) await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
}
async function clearHelp(page: Page) {
  // A first visit has one help card, the key, which also asks for the location (walkthrough item 2).
  await page.getByRole('button', { name: 'Got it' }).click();
}
const shot = (page: Page, name: string) =>
  expect(page).toHaveScreenshot(`${name}.png`, { animations: 'disabled', maxDiffPixelRatio: 0.015, caret: 'hide' });

test.describe('screens', () => {
  test('1 first visit: the map key is open', async ({ page }) => {
    await open(page, `in/kerala/${OFF}`);
    await expect(page.getByRole('group', { name: 'Map key' })).toBeVisible();
    await settle(page);
    await shot(page, 'key-open');
  });

  test('2 home', async ({ page }) => {
    await open(page, `in/kerala/${OFF}`);
    await clearHelp(page);
    await settle(page);
    await shot(page, 'home');
  });

  test('3 a park selected', async ({ page }) => {
    await open(page, `in/kerala/${OFF}`);
    await clearHelp(page);
    await map(page).locator('[data-park="thattekad"]').click();
    await expect(page.locator('#list-heading')).toContainText('Thattekad');
    await settle(page);
    await shot(page, 'park-selected');
  });

  test('4 an animal open', async ({ page }) => {
    await open(page, `in/kerala/great-hornbill/${OFF}`);
    await expect(page.locator('#panel-name')).toHaveText('Great hornbill');
    await settle(page);
    await shot(page, 'panel-open');
  });

  test('5 an animal open, at where it lives', async ({ page }) => {
    await open(page, `in/kerala/great-hornbill/${OFF}#places`);
    await expect(page.locator('#places')).toBeVisible();
    await settle(page);
    await shot(page, 'panel-places');
  });

  test('6 the flag form', async ({ page }) => {
    await open(page, `in/kerala/great-hornbill/${OFF}`);
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Flag for review' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);
    await shot(page, 'flag-form');
  });

  test('7 how we score', async ({ page }) => {
    await open(page, 'how-we-score/', { waitMap: false });
    await settle(page);
    await shot(page, 'how-we-score');
  });

  test.describe('1440 x 900', () => {
    test.use({ viewport: { width: 1440, height: 900 } });
    test('home', async ({ page }) => {
      await open(page, `in/kerala/${OFF}`);
      await clearHelp(page);
      await settle(page);
      await shot(page, 'home-1440');
    });
  });
});

// Goa (G6b): home, one Goa-only animal open, and an animal with a place and no park.
test.describe('Goa', () => {
  test('home', async ({ page }) => {
    await open(page, `in/goa/${OFF}`);
    await clearHelp(page);
    await settle(page);
    await shot(page, 'goa-home');
  });

  test('a Goa-only animal open', async ({ page }) => {
    await open(page, `in/goa/indian-pangolin/${OFF}`);
    await expect(page.locator('#panel-name')).toHaveText('Indian pangolin');
    await settle(page);
    await shot(page, 'goa-animal');
  });

  test('an animal with a place and no park, at where it lives', async ({ page }) => {
    await open(page, `in/goa/olive-ridley-turtle/${OFF}#places`);
    await expect(page.locator('#places [data-place-line]')).toBeVisible();
    await settle(page);
    await shot(page, 'goa-coast-animal');
  });
});
