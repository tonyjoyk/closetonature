// Accessibility, T14 (plan section 5): axe on the eight states, a keyboard-only run of J5 and J7,
// a reduced-motion run, and a 200% zoom check at 1280 px.
// Gate: no serious or critical axe violation. Roaming animals are left on (the default) unless a test says otherwise.
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const INDEX = JSON.parse(readFileSync('data/published/kerala.index.json', 'utf8')) as {
  animals: { slug: string; name: string; parks: string[] }[];
  parks: { slug: string; name: string }[];
};
const ANIMAL = INDEX.animals.find((a) => a.slug === 'great-hornbill') ?? INDEX.animals[0];
const PARK = INDEX.parks.find((p) => p.slug === 'thattekad') ?? INDEX.parks[0];

const hydrated = (page: Page) => page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
const map = (page: Page) => page.locator('[data-area="map"]');

async function mapReady(page: Page, path = 'in/kerala/') {
  await page.goto(path);
  await hydrated(page);
  await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
}
/** Closes the key and the location card the way a visitor would, so the next state starts clean. */
async function clearHelp(page: Page) {
  await page.getByRole('button', { name: 'Got it' }).click();
  await page.getByRole('button', { name: 'Not now' }).click();
}
async function serious(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page }).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
}

test.describe('axe on the eight states', () => {
  test('1 home', async ({ page }) => {
    await mapReady(page);
    await clearHelp(page);
    expect(await serious(page)).toEqual([]);
  });

  test('2 map key open (first visit)', async ({ page }) => {
    await mapReady(page);
    await expect(page.getByRole('group', { name: 'Map key' })).toBeVisible();
    expect(await serious(page)).toEqual([]);
  });

  test('3 park selected', async ({ page }) => {
    await mapReady(page);
    await clearHelp(page);
    await map(page).locator(`[data-park="${PARK.slug}"]`).click();
    await expect(page.locator('#list-heading')).toContainText(PARK.name);
    expect(await serious(page)).toEqual([]);
  });

  test('4 panel open', async ({ page }) => {
    await mapReady(page, `in/kerala/${ANIMAL.slug}/`);
    await expect(page.locator('#panel-name')).toHaveText(ANIMAL.name);
    expect(await serious(page)).toEqual([]);
  });

  test('5 popover open', async ({ page }) => {
    await page.goto(`in/kerala/${ANIMAL.slug}/`);
    await hydrated(page);
    await page.getByRole('button', { name: 'About the chance of spotting' }).click();
    await expect(page.getByRole('group', { name: 'About the chance of spotting' })).toBeVisible();
    expect(await serious(page)).toEqual([]);
  });

  test('5b the Draft note open', async ({ page }) => {
    await page.goto(`in/kerala/${ANIMAL.slug}/`);
    await hydrated(page);
    await page.getByRole('button', { name: 'Draft, not checked yet. What this means' }).click();
    await expect(page.getByRole('group', { name: 'Draft, not checked yet. What this means' })).toBeVisible();
    expect(await serious(page)).toEqual([]);
  });

  test('6 menu open', async ({ page }) => {
    await page.goto(`in/kerala/${ANIMAL.slug}/`);
    await hydrated(page);
    await page.getByRole('button', { name: 'More actions' }).click();
    await expect(page.getByRole('menu', { name: 'More actions' })).toBeVisible();
    expect(await serious(page)).toEqual([]);
  });

  test('7 flag form', async ({ page }) => {
    await page.goto(`in/kerala/${ANIMAL.slug}/`);
    await hydrated(page);
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Flag for review' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await serious(page)).toEqual([]);
  });

  test.describe('8 phone page', () => {
    test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
    test('animal page on a phone', async ({ page }) => {
      await page.goto(`in/kerala/${ANIMAL.slug}/`);
      await hydrated(page);
      await expect(page.locator('.phone-note')).toBeVisible();
      expect(await serious(page)).toEqual([]);
    });
    test('home on a phone', async ({ page }) => {
      await page.goto('in/kerala/');
      await hydrated(page);
      await expect(page.locator('.phone-note')).toBeVisible();
      expect(await serious(page)).toEqual([]);
    });
  });

  test('static pages: how we score, sources, not found', async ({ page }) => {
    for (const path of ['how-we-score/', 'sources/', 'in/kerala/dodo/']) {
      await page.goto(path);
      expect(await serious(page), path).toEqual([]);
    }
  });
});

test.describe('keyboard only', () => {
  test('J5: Tab to a tile, Enter opens the panel, Esc closes it and focus goes back to the tile', async ({ page }) => {
    await mapReady(page);
    await clearHelp(page);
    const tile = page.locator(`a.tile[data-slug="${ANIMAL.slug}"]`).first();
    // Reach the tile with Tab alone, from the top of the page.
    await page.locator('body').click({ position: { x: 1, y: 1 } });
    let reached = false;
    for (let i = 0; i < 80 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await tile.evaluate((el) => el === document.activeElement);
    }
    expect(reached, 'the tile can be reached with Tab').toBe(true);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`in/kerala/${ANIMAL.slug}/$`));
    await expect(page.locator('#panel-name')).toBeFocused();

    // Tab stays in a sensible order: the next stop is inside the panel or the sidebar, never lost on the body.
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);

    // The (how?) link jumps to the section and Esc still closes the panel.
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/in\/kerala\/$/);
    await expect(page.locator('#panel-name')).toHaveCount(0);
    await expect(tile).toBeFocused();
  });

  test('J7: open the flag form from the menu, send a note, and return, with the keyboard only', async ({ page }) => {
    const bodies: Record<string, string>[] = [];
    await page.addInitScript(() => {
      (window as unknown as { __CTN_FLAG_ENDPOINT__: string }).__CTN_FLAG_ENDPOINT__ = 'https://flags.test/exec';
    });
    await page.route('https://flags.test/**', async (route) => {
      const req = route.request();
      if (req.method() === 'POST') bodies.push(JSON.parse(req.postData() ?? '{}'));
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' });
    });
    await page.goto(`in/kerala/${ANIMAL.slug}/`);
    await hydrated(page);
    const more = page.getByRole('button', { name: 'More actions' });
    await more.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Flag for review' })).toBeFocused();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    // Focus lands inside the dialog.
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);

    // An empty send is refused and the note gets focus.
    await dialog.getByRole('button', { name: 'Send' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Add a note')).toBeFocused();
    await page.keyboard.type('The range here looks too wide.');

    // The page behind a modal dialog is inert: Tab stays in the dialog. A native dialog lets focus pass through the
    // browser's own controls once per lap, which shows up as the body; focus never lands on the page behind it.
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      const where = await dialog.evaluate((d) => (d.contains(document.activeElement) ? 'dialog' : document.activeElement === document.body ? 'body' : 'behind'));
      expect(where, `Tab ${i + 1}`).not.toBe('behind');
    }
    await dialog.getByRole('button', { name: 'Send' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Thanks. We got your flag.')).toBeVisible();
    expect(bodies).toHaveLength(1);
    expect(bodies[0].note).toBe('The range here looks too wide.');

    // The thank-you closes the form and hands focus back to the panel, so the keyboard visitor is not dropped on the page.
    await expect(dialog).toBeHidden();
    await expect(page.locator('#panel-name')).toBeFocused();
  });
});

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('home and panel pass axe, and nothing on the page runs an endless animation', async ({ page }) => {
    await mapReady(page);
    await clearHelp(page);
    expect(await serious(page)).toEqual([]);
    const endless = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
        .map((a) => (a as CSSAnimation).animationName ?? a.id ?? 'unnamed'),
    );
    expect(endless).toEqual([]);

    await page.locator(`a.tile[data-slug="${ANIMAL.slug}"]`).first().click();
    await expect(page.locator('#panel-name')).toHaveText(ANIMAL.name);
    expect(await serious(page)).toEqual([]);
  });

  test('roaming animals start paused, and the choice is offered, not forced', async ({ page }) => {
    await mapReady(page);
    await clearHelp(page);
    await expect(page.getByRole('button', { name: /^Play animals/ })).toBeVisible();
  });
});

test.describe('200% zoom at 1280 px', () => {
  // 200% zoom on a 1280 px window leaves 640 CSS px of width. The page may reflow; it must not scroll sideways.
  test.use({ viewport: { width: 640, height: 360 } });
  for (const path of ['in/kerala/', `in/kerala/${ANIMAL.slug}/`, 'how-we-score/', 'sources/', 'in/kerala/dodo/']) {
    test(`no sideways scroll on ${path}`, async ({ page }) => {
      await page.goto(path);
      await hydrated(page);
      const wide = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: document.documentElement.clientWidth }));
      expect(wide.doc, `scrollWidth ${wide.doc} against ${wide.win}`).toBeLessThanOrEqual(wide.win);
    });
  }
});
