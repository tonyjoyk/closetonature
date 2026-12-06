// Map (T08): pins, dots, park selection, map key, location card, keyboard and failure.
// Runs against the built site under the base path. Counts come from the published data.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Animal = { slug: string; name: string; group: string; parks: string[] };
type Park = { slug: string; name: string; shortName: string; lon: number; lat: number };
const INDEX = JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8')) as { animals: Animal[]; parks: Park[] };
const countAt = (slug: string) => INDEX.animals.filter((a) => a.parks.includes(slug)).length;
const PARKS_BY_COUNT = [...INDEX.parks].sort((a, b) => countAt(b.slug) - countAt(a.slug));
const TOP = PARKS_BY_COUNT[0];
// An animal that lives in more than one park, for the dashed rings.
const SPREAD = [...INDEX.animals].sort((a, b) => b.parks.length - a.parks.length)[0];

const map = (page: Page) => page.locator('[data-area="map"]');
const parkButtons = (page: Page) => map(page).locator('[data-park]');
const heading = (page: Page) => page.locator('#list-heading');

async function ready(page: Page, path = 'in/kerala/', { closeHelp = true } = {}) {
  await page.goto(path);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  // A first visit has one help card, the key, which also asks for the location (walkthrough item 2).
  if (closeHelp) await page.getByRole('button', { name: 'Got it' }).click();
}

/** A return visit: the key was seen before, so it stays shut and the location card asks once instead. */
async function returning(page: Page) {
  await page.addInitScript(() => localStorage.setItem('ctn.map.keySeen', '1'));
}

test.describe('map', () => {
  test('MapLibre is not in the first script chunk', async ({ page, request, baseURL }) => {
    await page.goto('in/kerala/');
    const html = await (await request.get(`${baseURL}in/kerala/`)).text();
    // The app's island (the header's state menu is a small island of its own, G6b).
    const island = /component-url="([^"]*App[^"]*)"/.exec(html)?.[1];
    expect(island).toBeTruthy();
    const origin = new URL(baseURL!).origin;
    const first = await (await request.get(origin + island!)).text();
    expect(first).not.toContain('Marker.Title');
    expect(html).not.toMatch(/engine\.[\w-]+\.js/);
    // ...and it does load, later, by dynamic import.
    await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  });

  test('every park is a pin or a dot at the first view, with its count in the name', async ({ page }) => {
    await ready(page);
    await expect(parkButtons(page)).toHaveCount(INDEX.parks.length);
    const pins = await map(page).locator('.ui-pin').count();
    const dots = await map(page).locator('.ui-dot').count();
    expect(pins + dots).toBe(INDEX.parks.length);
    expect(pins).toBeGreaterThanOrEqual(6);
    expect(dots).toBeGreaterThanOrEqual(3);
    const n = countAt(TOP.slug);
    await expect(map(page).locator(`[data-park="${TOP.slug}"]`)).toHaveAccessibleName(`${TOP.name}, ${n} ${n === 1 ? 'animal' : 'animals'}`);
  });

  test('a park with no animals in the filter is a plain dot, never a pin with "0"', async ({ page }) => {
    await ready(page, 'in/kerala/?group=amphibians');
    const amphibians = INDEX.animals.filter((a) => a.group === 'amphibians');
    const empty = INDEX.parks.filter((p) => !amphibians.some((a) => a.parks.includes(p.slug)));
    expect(empty.length).toBeGreaterThan(0);
    for (const p of empty) {
      const mark = map(page).locator(`[data-park="${p.slug}"]`);
      await expect(mark).toHaveAccessibleName(new RegExp(`^${p.name}, 0 animals`));
      expect(await mark.evaluate((el) => el.classList.contains('ui-dot') || el.getAttribute('data-empty') === 'true')).toBe(true);
      expect(await mark.evaluate((el) => (el as HTMLElement).innerText.trim())).toBe('');
    }
  });

  test('a pin selects its park, zooms in and filters the list; a second click clears it', async ({ page }) => {
    await ready(page);
    const pin = map(page).locator('.ui-pin').first();
    const slug = (await pin.getAttribute('data-park'))!;
    const park = INDEX.parks.find((p) => p.slug === slug)!;
    await pin.click();
    const chosen = map(page).locator(`[data-park="${slug}"]`);
    await expect(chosen).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(new RegExp(`park=${slug}`));
    await expect(heading(page)).toContainText(park.name);
    // Selected: the park's full name shows beside it.
    await expect(map(page).locator('.ui-maplabel--park[data-selected="true"]')).toHaveText(park.name);
    await chosen.click();
    await expect(page).not.toHaveURL(/park=/);
    await expect(heading(page)).toHaveText(`${INDEX.animals.length} animals in Kerala`);
  });

  test('a dot selects its park and the map zooms in until it is a pin', async ({ page }) => {
    await ready(page);
    const dot = map(page).locator('.ui-dot').first();
    const slug = (await dot.getAttribute('data-park'))!;
    await dot.click();
    await expect(page).toHaveURL(new RegExp(`park=${slug}`));
    await expect(map(page).locator(`.ui-pin[data-park="${slug}"]`)).toHaveAttribute('aria-pressed', 'true');
  });

  test('the three controls zoom and show all of Kerala again', async ({ page }) => {
    await ready(page);
    const before = await map(page).locator('.ui-pin').count();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(async () => map(page).locator('.ui-dot').count()).toBeLessThan(INDEX.parks.length - before);
    await page.getByRole('button', { name: 'All of Kerala' }).click();
    await expect.poll(async () => map(page).locator('.ui-pin').count()).toBe(before);
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeVisible();
  });

  test('focus on a tile rings the animal’s parks and turns the others to outlines', async ({ page }) => {
    await ready(page);
    await page.locator(`[data-area="list"] a.tile[data-slug="${SPREAD.slug}"]`).focus();
    await expect(map(page).locator('[data-park][data-ring="true"]')).toHaveCount(SPREAD.parks.length);
    const others = INDEX.parks.length - SPREAD.parks.length;
    await expect(map(page).locator('[data-park][data-state="faded"]')).toHaveCount(others);
  });

  test('opening an animal fits the map to its parks', async ({ page }) => {
    test.slow(); // the map eases for a moment, and software WebGL on a busy machine is slow to settle
    await ready(page);
    await page.locator(`[data-area="list"] a.tile[data-slug="${SPREAD.slug}"]`).click();
    await expect(page).toHaveURL(new RegExp(`in/kerala/${SPREAD.slug}/`));
    const box = (await map(page).boundingBox())!;
    for (const slug of SPREAD.parks) {
      const mark = map(page).locator(`[data-park="${slug}"]`);
      await expect(mark).toHaveAttribute('data-ring', 'true');
      await expect
        .poll(async () => {
          const b = await mark.boundingBox();
          return !!b && b.x >= box.x && b.x + b.width <= box.x + box.width && b.y >= box.y && b.y + b.height <= box.y + box.height;
        }, { timeout: 15_000 })
        .toBe(true);
    }
  });
});

test.describe('map key', () => {
  test('opens by itself on the first visit only, then from its button', async ({ page }) => {
    test.slow(); // two map loads and a 4 s wall-clock wait for the location card: close to the 30 s limit on a busy machine
    await ready(page, 'in/kerala/', { closeHelp: false });
    const key = page.getByRole('group', { name: 'Map key' });
    await expect(key).toBeVisible();
    await expect(key).toContainText('Each pin is a park or sanctuary.');
    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(key).toBeHidden();

    await ready(page, 'in/kerala/', { closeHelp: false });
    await expect(key).toBeHidden();
    // The location card comes after a few seconds when the key was seen before (LR-S4).
    await expect(page.getByRole('region', { name: 'See which parks are near you?' })).toBeVisible({ timeout: 15_000 });
    const button = page.getByRole('button', { name: 'Map key' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect(key).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(key).toBeHidden();
  });

  test('a click on the map closes the key', async ({ page }) => {
    await ready(page, 'in/kerala/', { closeHelp: false });
    await expect(page.getByRole('group', { name: 'Map key' })).toBeVisible();
    await map(page).locator('.map-canvas').click({ position: { x: 560, y: 120 } });
    await expect(page.getByRole('group', { name: 'Map key' })).toBeHidden();
  });

  test('has no serious or critical axe violations with the key open', async ({ page }) => {
    await ready(page, 'in/kerala/', { closeHelp: false });
    await expect(page.getByRole('group', { name: 'Map key' })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)).toEqual([]);
  });

  test('a panel opening, or a click in the list, closes the key (walkthrough item 2)', async ({ page }) => {
    const key = page.getByRole('group', { name: 'Map key' });
    await ready(page, 'in/kerala/', { closeHelp: false });
    await expect(key).toBeVisible();
    await page.locator('[data-area="list"] .list-groups [data-group="birds"]').click();
    await expect(key).toBeHidden();

    await page.getByRole('button', { name: 'Map key' }).click();
    await expect(key).toBeVisible();
    await page.locator('[data-area="list"] a.tile').first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#panel-name')).toBeFocused();
    await expect(key).toBeHidden();
  });

  test('a first visit asks for the location once: in the key, with no second card after it', async ({ page }) => {
    await ready(page, 'in/kerala/', { closeHelp: false });
    await expect(page.getByRole('group', { name: 'Map key' }).getByRole('button', { name: 'Use my location' })).toBeVisible();
    await page.getByRole('button', { name: 'Got it' }).click();
    await page.waitForTimeout(4500);
    await expect(page.getByRole('region', { name: 'See which parks are near you?' })).toHaveCount(0);
  });

  test('has no serious or critical axe violations with the location card open', async ({ page }) => {
    await returning(page);
    await ready(page, 'in/kerala/', { closeHelp: false });
    await expect(page.getByRole('region', { name: 'See which parks are near you?' })).toBeVisible({ timeout: 15_000 });
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)).toEqual([]);
  });
});

test.describe('location', () => {
  const card = (page: Page) => page.getByRole('region', { name: 'See which parks are near you?' });

  async function askLocation(page: Page) {
    await returning(page);
    await ready(page, 'in/kerala/', { closeHelp: false });
    await expect(card(page)).toBeVisible({ timeout: 15_000 });
    await card(page).getByRole('button', { name: 'Use my location' }).click();
  }

  test.describe('allowed, inside Kerala', () => {
    test.use({ geolocation: { latitude: 9.97, longitude: 76.28 }, permissions: ['geolocation'] });
    test('shows the visitor, sorts by the nearest park, and names distances', async ({ page }) => {
      await askLocation(page);
      await expect(card(page)).toBeHidden();
      await expect(map(page).locator('.map-you')).toContainText('You');
      await expect(page).toHaveURL(/sort=nearest/);
      await map(page).locator(`[data-park="${TOP.slug}"]`).click();
      await expect(map(page).locator(`[data-park="${TOP.slug}"]`)).toHaveAccessibleName(/, about \d+ km from you$/);
      await expect(map(page).locator('.ui-maplabel--park[data-selected="true"]')).toContainText(/About \d+ km from you/);
      // Never stored.
      const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
      expect(stored).not.toMatch(/9\.97|76\.28/);
    });
  });

  test.describe('denied', () => {
    test.use({ permissions: [] });
    test('closes the card and the key says location is off', async ({ page }) => {
      await askLocation(page);
      await expect(card(page)).toBeHidden();
      await page.getByRole('button', { name: 'Map key' }).click();
      await expect(page.getByRole('group', { name: 'Map key' })).toContainText('Location is off.');
      await expect(page).not.toHaveURL(/sort=nearest/);
    });
  });

  test.describe('outside Kerala', () => {
    test.use({ geolocation: { latitude: 12.97, longitude: 77.59 }, permissions: ['geolocation'] });
    test('says so and keeps the list as it was', async ({ page }) => {
      await askLocation(page);
      await expect(card(page)).toContainText("You're outside Kerala.");
      await expect(page).not.toHaveURL(/sort=nearest/);
      await expect(map(page).locator('.map-you')).toHaveCount(0);
      await card(page).getByRole('button', { name: 'Close' }).click();
      await expect(card(page)).toBeHidden();
    });
  });

  test('"Not now" closes the card for the visit', async ({ page }) => {
    await returning(page);
    await ready(page, 'in/kerala/', { closeHelp: false });
    await card(page).getByRole('button', { name: 'Not now' }).click({ timeout: 15_000 });
    await expect(card(page)).toBeHidden();
    await page.waitForTimeout(4500);
    await expect(card(page)).toBeHidden();
  });

  test('waits on a visit that starts on an animal’s page', async ({ page }) => {
    await ready(page, `in/kerala/${SPREAD.slug}/`, { closeHelp: false });
    await page.waitForTimeout(1000);
    await expect(page.getByRole('group', { name: 'Map key' })).toBeHidden();
    await expect(card(page)).toBeHidden();
  });
});

test.describe('map keyboard', () => {
  test('the parks are one Tab stop; arrows move, Enter chooses, Esc leaves', async ({ page }) => {
    await ready(page);
    // One Tab stop for all parks.
    await expect(map(page).locator('[data-park][tabindex="0"]')).toHaveCount(1);
    const stop = map(page).locator('[data-park][tabindex="0"]');
    const first = (await stop.getAttribute('data-park'))!;
    // The stop is the first park in rank order: the one with the most animals.
    expect(first).toBe(TOP.slug);
    await stop.focus();
    await expect(stop).toBeFocused();

    await page.keyboard.press('ArrowRight');
    const second = await page.evaluate(() => document.activeElement?.getAttribute('data-park'));
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);
    await expect(map(page).locator('[data-park][tabindex="0"]')).toHaveCount(1);
    await expect(map(page).locator(`[data-park="${second}"]`)).toHaveAttribute('tabindex', '0');
    // The park in focus is named beside its mark.
    await expect(map(page).locator('.map-label')).not.toHaveCount(0);

    await page.keyboard.press('ArrowLeft');
    await expect(map(page).locator(`[data-park="${first}"]`)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`park=${first}`));
    await expect(map(page).locator(`[data-park="${first}"]`)).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Zoom in' })).toBeFocused();

    // Tab from the controls goes on, and Shift+Tab comes back to the one park stop.
    await page.keyboard.press('Shift+Tab');
    await expect(map(page).locator(`[data-park="${first}"]`)).toBeFocused();
  });
});

test.describe('map failure', () => {
  test('without WebGL the map says so and the list still works', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (/webgl/.test(type)) return null;
        return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof orig;
    });
    await page.goto('in/kerala/');
    await expect(map(page)).toHaveAttribute('data-state', 'failed', { timeout: 20_000 });
    await expect(map(page)).toContainText('The map did not load. The animal list still works.');
    const list = (await page.locator('[data-area="list"]').boundingBox())!;
    expect(list.width).toBeGreaterThan(1000);
  });
});
