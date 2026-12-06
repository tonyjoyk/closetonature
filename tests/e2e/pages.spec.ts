// The static pages, the not-found page and the phone layout (T11). Runs against the built site.
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const BASE = process.env.SITE_BASE ?? '/closetonature/';
const VERSION = JSON.parse(readFileSync('data/published/kerala/version.json', 'utf8'));
const ANIMALS = readdirSync('data/published/kerala/animals').map((f) => JSON.parse(readFileSync(`data/published/kerala/animals/${f}`, 'utf8')));

async function axeBad(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}
const hydrated = (page: Page) => page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('how we score', () => {
  test('says what goes into each score, and that spotting is an estimate in the demo', async ({ page }) => {
    await page.goto('how-we-score/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('How we score animals');
    for (const h of ['Chance of spotting', 'Risk of extinction', 'Population trend']) await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible();
    await expect(page.getByText("an editor's estimate from 1 to 10")).toBeVisible();
    await expect(page.getByText('Critically endangered')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sources and licences' })).toHaveAttribute('href', `${BASE}sources/`);
    await expect(page.getByRole('link', { name: '← Back to the map' })).toHaveAttribute('href', `${BASE}in/kerala/`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    expect(await axeBad(page)).toEqual([]);
  });
});

test.describe('sources and licences', () => {
  test('counts and fetch dates come from the published data', async ({ page }) => {
    await page.goto('sources/');
    const { draft, sourced, checked } = VERSION.facts;
    await expect(page.getByTestId('fact-counts')).toHaveText(`Facts so far: ${draft} draft, ${sourced} from a named source, ${checked} checked by a person.`);
    const wikidata = VERSION.sources.find((s: { name: string }) => /wikidata/i.test(s.name));
    // Dates read as words, "5 Dec 2026" (copy review C9).
    const words = (iso: string) => {
      const [y, m, d] = iso.split('-').map(Number);
      return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`;
    };
    if (wikidata) await expect(page.getByRole('row', { name: /Names and Wikipedia links/ })).toContainText(words(wikidata.retrieved));
    await expect(page.getByRole('row', { name: /Risk of extinction/ })).toContainText('CC0 1.0');
  });

  test('carries the full map credits', async ({ page }) => {
    await page.goto('sources/');
    const credits = page.getByTestId('map-credits');
    await expect(credits).toContainText('ESA WorldCover project 2021');
    await expect(credits).toContainText('Contains modified Copernicus Sentinel data (2021)');
    await expect(credits).toContainText('Terrain Tiles (Mapzen, AWS Open Data)');
    await expect(credits).toContainText('SRTM and GMTED2010');
    await expect(credits).toContainText('ETOPO1 from NOAA');
    await expect(credits).toContainText('geoBoundaries');
    await expect(credits).not.toContainText('OpenStreetMap');
    await expect(credits).not.toContainText('Protomaps');
  });

  test('lists a credit for every published photo', async ({ page }) => {
    const withPhoto = ANIMALS.filter((a) => a.photo);
    await page.goto('sources/');
    if (withPhoto.length === 0) {
      await expect(page.getByTestId('photo-none')).toBeVisible();
    } else {
      await expect(page.getByTestId('photo-credits').locator('li')).toHaveCount(withPhoto.length);
    }
    for (const a of withPhoto) {
      const item = page.locator(`[data-animal="${a.slug}"]`);
      await expect(item).toContainText(a.name.value);
      await expect(item).toContainText(a.photo.value.author);
      await expect(item).toContainText(a.photo.value.licence);
      // The link names the site it goes to (review F1).
      const label = new URL(a.photo.value.file_page).hostname.endsWith('inaturalist.org') ? 'Photo page on iNaturalist' : 'File page on Wikimedia Commons';
      await expect(item.getByRole('link', { name: label })).toHaveAttribute('href', a.photo.value.file_page);
    }
  });

  test('has no serious or critical axe violations, on desktop and on a phone', async ({ page }) => {
    await page.goto('sources/');
    expect(await axeBad(page)).toEqual([]);
    await page.setViewportSize({ width: 390, height: 800 });
    expect(await axeBad(page)).toEqual([]);
    expect(await noSideScroll(page)).toBe(true);
  });
});

test.describe('unknown link', () => {
  test('answers plainly, searches, and goes to the list', async ({ page }) => {
    const res = await page.goto('in/kerala/dodo/');
    expect(res?.status()).toBe(404);
    await hydrated(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("We don't have this animal yet.");
    await expect(page.getByText(`all ${ANIMALS.length} animals`)).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search animals' }).fill('elephant');
    await expect(page.getByRole('status')).toHaveText('1 animal matches.');
    await expect(page.getByRole('link', { name: 'Asian elephant' })).toHaveAttribute('href', `${BASE}in/kerala/asian-elephant/`);
    await page.getByRole('searchbox', { name: 'Search animals' }).fill('zzz');
    await expect(page.getByRole('status')).toHaveText('No animal matches that. Try another name.');
    await expect(page.getByRole('link', { name: 'See all animals' })).toHaveAttribute('href', `${BASE}in/kerala/`);
    expect(await axeBad(page)).toEqual([]);
  });
});

test.describe('phone layout', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test('an animal page: note on top with Copy link, the animal readable below it, no map', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('in/kerala/great-hornbill/');
    await hydrated(page);
    const note = page.locator('.phone-note');
    await expect(note).toBeVisible();
    await expect(note.getByRole('heading', { name: 'Best on a bigger screen' })).toBeVisible();
    await expect(note).toContainText('Open this link on a laptop to see where to find it.');
    await expect(page.locator('[data-area="map"]')).toBeHidden();
    await expect(page.locator('[data-area="list"]')).toBeHidden();
    await expect(page.locator('#panel-name')).toHaveText('Great hornbill');
    const noteBox = (await note.boundingBox())!;
    const nameBox = (await page.locator('#panel-name').boundingBox())!;
    expect(noteBox.y + noteBox.height).toBeLessThanOrEqual(nameBox.y);
    expect(await noSideScroll(page)).toBe(true);

    await note.getByRole('button', { name: 'Copy link' }).click();
    await expect(note).toContainText('Link copied.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/in\/kerala\/great-hornbill\/$/);
    expect(await axeBad(page)).toEqual([]);
  });

  test('without a clipboard the link is shown to copy by hand', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }));
    await page.goto('in/kerala/great-hornbill/');
    await hydrated(page);
    await page.locator('.phone-note').getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('textbox', { name: 'Link to this page' })).toHaveValue(/great-hornbill\/$/);
    await expect(page.locator('.phone-note')).toContainText('Select the link and copy it:');
  });

  test('the home page: note and the list, no map; tapping an animal opens its page without the list', async ({ page }) => {
    await page.goto('in/kerala/');
    await hydrated(page);
    await expect(page.locator('.phone-note')).toContainText('You can browse the animals below.');
    await expect(page.locator('[data-area="map"]')).toBeHidden();
    await expect(page.locator('[data-area="list"] a.tile').first()).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
    await page.locator('a.tile[data-slug="purple-frog"]').click();
    await expect(page.locator('#panel-name')).toHaveText('Purple frog');
    await expect(page.locator('[data-area="list"]')).toBeHidden();
  });

  test('how we score and not-found fit the phone', async ({ page }) => {
    for (const path of ['how-we-score/', 'in/kerala/dodo/']) {
      await page.goto(path);
      expect(await noSideScroll(page)).toBe(true);
      expect(await axeBad(page)).toEqual([]);
    }
  });
});

test.describe('desktop', () => {
  test('the phone note is not there at 1280 px', async ({ page }) => {
    await page.goto('in/kerala/great-hornbill/');
    await hydrated(page);
    await expect(page.locator('.phone-note')).toBeHidden();
    await expect(page.locator('[data-area="map"]')).toBeVisible();
  });
});

test.describe('park evidence on the static pages', () => {
  test('How we score explains the three park labels', async ({ page }) => {
    await page.goto('how-we-score/');
    const parks = page.getByRole('region', { name: 'Where each animal lives' });
    for (const label of ['Listed in a source', 'Probably here, not confirmed yet', 'No source for this park yet']) await expect(parks).toContainText(label);
    await expect(parks.getByRole('link', { name: 'The sources we use for parks' })).toHaveAttribute('href', `${BASE}sources/#evidence`);
    // Review F2: records are counted within a distance of the park, read from the park data, not "inside" it.
    const radii = (JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8')).parks as { radiusKm: number }[]).map((p) => p.radiusKm);
    await expect(parks).not.toContainText('inside the park');
    await expect(parks).toContainText(`from ${Math.min(...radii)} km for the smallest parks to ${Math.max(...radii)} km for the largest`);
  });

  test('both pages name iNaturalist beside Wikidata as a source of risk categories (review F6)', async ({ page }) => {
    await page.goto('how-we-score/');
    await expect(page.getByRole('region', { name: 'Risk of extinction' })).toContainText('Wikidata or, for a few animals, from iNaturalist');
    await page.goto('sources/');
    await expect(page.locator('main')).toContainText('Wikidata or, for a few animals, from iNaturalist');
  });

  test('Sources lists the evidence sources with their licences and link counts', async ({ page }) => {
    await page.goto('sources/');
    const { confirmed, likely, unconfirmed } = VERSION.links;
    await expect(page.locator('#evidence + p')).toContainText(`${confirmed} animal and park pairs are confirmed`);
    const rows = page.getByTestId('evidence-sources').locator('tbody tr');
    await expect(rows).toHaveCount(VERSION.evidence_sources.length);
    for (const s of VERSION.evidence_sources) {
      const row = rows.filter({ hasText: s.name });
      await expect(row).toContainText(s.licence);
      await expect(row.getByRole('link', { name: s.name })).toHaveAttribute('href', s.url);
    }
    expect(likely + unconfirmed).toBeGreaterThan(0);
  });
});
