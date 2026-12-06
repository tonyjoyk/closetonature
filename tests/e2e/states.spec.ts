// More than one state (G6b, design section 5): the state menu by mouse and keyboard with axe, a Goa animal
// page without script, a shared animal in both states, an animal with a place and no park, the location
// card for a visitor in Goa, and Goa's map without roaming animals. Every count and name comes from
// data/published/<state>/, so the tests hold as the data grows.
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const BASE = process.env.SITE_BASE ?? '/closetonature/';
type Summary = { slug: string; name: string; animals: number };
type IndexAnimal = { slug: string; name: string; parks: string[]; place?: string };
type Animal = { slug: string; name: { value: string }; risk: unknown; photo?: { value: { src: { s480: string } } }; parks: { park: string }[]; place?: { value: string }; also_found_in: { value: string[] } | null };

const PUBLISHED = JSON.parse(readFileSync('data/published/states.json', 'utf8')) as { default: string; states: Summary[] };
const STATES = PUBLISHED.states;
const indexOf = (slug: string) => JSON.parse(readFileSync(`data/published/${slug}/index.json`, 'utf8')) as { animals: IndexAnimal[]; parks: { slug: string; name: string; statusNote?: string }[] };
const animalOf = (state: string, slug: string) => JSON.parse(readFileSync(`data/published/${state}/animals/${slug}.json`, 'utf8')) as Animal;
const slugsOf = (state: string) => readdirSync(`data/published/${state}/animals`).map((f) => f.replace(/\.json$/, ''));

const KERALA = STATES.find((s) => s.slug === 'kerala')!;
const GOA = STATES.find((s) => s.slug === 'goa')!;
const GOA_INDEX = indexOf('goa');
const keralaSlugs = new Set(slugsOf('kerala'));
/** A Goa animal Kerala does not have, with a park. */
const GOA_ONLY = GOA_INDEX.animals.find((a) => !keralaSlugs.has(a.slug) && a.parks.length > 0)!;
/** An animal of both states whose parks differ. */
const SHARED = GOA_INDEX.animals.find((a) => keralaSlugs.has(a.slug) && a.parks.length > 0)!;
/** An animal with a place and no park, and one with a place and parks. */
const PLACE_ONLY = GOA_INDEX.animals.find((a) => a.place && a.parks.length === 0)!;
const PLACE_AND_PARKS = GOA_INDEX.animals.find((a) => a.place && a.parks.length > 0)!;

const hydrated = (page: Page) => page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
const map = (page: Page) => page.locator('[data-area="map"]');
async function axeBad(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}
const stateButton = (page: Page) => page.locator('.site-header').getByRole('button', { name: /Choose a state/ });

test.describe('every state has its pages', () => {
  for (const st of STATES) {
    test(`${st.name}: home lists ${st.animals} animals and says the state's name`, async ({ page }) => {
      await page.goto(`in/${st.slug}/`);
      await expect(page.locator('[data-area="list"] a.tile')).toHaveCount(st.animals);
      await expect(page.locator('#list-heading')).toHaveText(`${st.animals} animals in ${st.name}`);
      await expect(page).toHaveTitle(`Animals in ${st.name} · Close to Nature`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${BASE}in/${st.slug}/$`));
      await expect(page.locator('[data-area="list"] a.tile').first()).toHaveAttribute('href', new RegExp(`^${BASE}in/${st.slug}/[a-z0-9-]+/$`));
    });
  }

  test('Kerala keeps its addresses: the base, its index and its animal records', async ({ request, baseURL }) => {
    for (const path of ['', 'in/kerala/', 'data/kerala.index.json', `data/animals/${[...keralaSlugs][0]}.json`, 'data/goa.index.json', `data/goa/animals/${GOA_ONLY.slug}.json`]) {
      expect((await request.get(`${baseURL}${path}`)).status(), path).toBe(200);
    }
    const goa = await (await request.get(`${baseURL}data/goa.index.json`)).json();
    expect(goa.animals).toHaveLength(GOA.animals);
  });
});

test.describe('the state menu', () => {
  test('by mouse: opens, ticks the current state, and goes to the chosen state', async ({ page }) => {
    await page.goto('in/kerala/');
    await hydrated(page);
    await expect(stateButton(page)).toHaveText(new RegExp(KERALA.name));
    await stateButton(page).click();
    const menu = page.getByRole('menu', { name: 'Choose a state' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio')).toHaveText(STATES.map((s) => new RegExp(s.name)));
    await expect(menu.getByRole('menuitemradio', { name: KERALA.name })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: GOA.name })).toHaveAttribute('aria-checked', 'false');
    expect(await axeBad(page)).toEqual([]);
    await menu.getByRole('menuitemradio', { name: GOA.name }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/goa/$`));
    await hydrated(page);
    await expect(stateButton(page)).toHaveText(new RegExp(GOA.name));
  });

  test('by keyboard: Enter opens on the ticked state, arrows move, Esc closes and returns focus, Enter goes', async ({ page }) => {
    await page.goto('in/goa/');
    await hydrated(page);
    await stateButton(page).focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu', { name: 'Choose a state' });
    await expect(menu.getByRole('menuitemradio', { name: GOA.name })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(stateButton(page)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitemradio', { name: GOA.name })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(menu.getByRole('menuitemradio', { name: KERALA.name })).toBeFocused();
    expect(await axeBad(page)).toEqual([]);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
  });

  test('without script it is plain links to every state', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(`${baseURL}in/goa/`);
    const links = page.locator('.site-header').getByRole('navigation', { name: 'Choose a state' }).getByRole('link');
    await expect(links).toHaveText(STATES.map((s) => s.name));
    await expect(links.filter({ hasText: GOA.name })).toHaveAttribute('aria-current', 'page');
    await expect(links.filter({ hasText: KERALA.name })).toHaveAttribute('href', `${BASE}in/kerala/`);
    await ctx.close();
  });
});

test.describe('Goa animals', () => {
  test('a Goa animal page reads without script: name, its Goa parks, and the state in the title', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(`${baseURL}in/goa/${GOA_ONLY.slug}/`);
    await expect(page.locator('#panel-name')).toHaveText(GOA_ONLY.name);
    await expect(page).toHaveTitle(`${GOA_ONLY.name} in ${GOA.name} · Close to Nature`);
    await expect(page.locator('#places-h')).toHaveText(`Where in ${GOA.name}`);
    const parkNames = new Map(GOA_INDEX.parks.map((p) => [p.slug, p.name]));
    for (const p of GOA_ONLY.parks) await expect(page.locator(`#places li[data-place="${p}"]`)).toContainText(parkNames.get(p)!);
    await ctx.close();
  });

  test('a shared animal has the same photo and risk in both states, and each state its own parks', async ({ page }) => {
    const k = animalOf('kerala', SHARED.slug);
    const g = animalOf('goa', SHARED.slug);
    expect(g.photo).toEqual(k.photo);
    expect(g.risk).toEqual(k.risk);
    expect(g.parks.map((l) => l.park)).not.toEqual(k.parks.map((l) => l.park));
    // "Also found in" never names the state shown, and names the owner state first (G6b item 8).
    if (g.also_found_in) {
      expect(g.also_found_in.value).not.toContain(GOA.name);
      expect(g.also_found_in.value[0]).toBe(KERALA.name);
    }
    const srcs: string[] = [];
    for (const st of [KERALA, GOA]) {
      await page.goto(`in/${st.slug}/${SHARED.slug}/`);
      await hydrated(page);
      srcs.push((await page.locator('.animal-panel img').first().getAttribute('src'))!);
      const parks = (st.slug === 'kerala' ? k : g).parks.map((l) => l.park);
      await expect(page.locator('#places li[data-place]')).toHaveCount(parks.length);
      for (const p of parks) await expect(page.locator(`#places li[data-place="${p}"]`)).toHaveCount(1);
    }
    expect(srcs[0]).toBe(srcs[1]);
  });

  test('an animal with a place and no park says where it lives, and its tile says the short form', async ({ page }) => {
    const words: Record<string, [string, string]> = {
      'estuary-river': [`Found in ${GOA.name}'s estuaries and rivers. No sanctuary is named for it yet.`, 'Estuaries and rivers'],
      coast: [`Found along ${GOA.name}'s coast. No sanctuary is named for it yet.`, 'Coast'],
      sea: [`Found in the sea off ${GOA.name}. No sanctuary is named for it yet.`, 'Sea'],
    };
    const [line, short] = words[PLACE_ONLY.place!];
    await page.goto(`in/goa/${PLACE_ONLY.slug}/`);
    await hydrated(page);
    await expect(page.locator('#places [data-place-line]')).toHaveText(line);
    await expect(page.locator('#places li[data-place]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator(`a.tile[data-slug="${PLACE_ONLY.slug}"]`)).toContainText(short);
  });

  test('an animal with a place and parks shows the place line first, then its parks with their labels', async ({ page }) => {
    const first: Record<string, string> = {
      'estuary-river': `Found in ${GOA.name}'s estuaries and rivers.`,
      coast: `Found along ${GOA.name}'s coast.`,
      sea: `Found in the sea off ${GOA.name}.`,
    };
    await page.goto(`in/goa/${PLACE_AND_PARKS.slug}/`);
    await hydrated(page);
    const line = page.locator('#places [data-place-line]');
    await expect(line).toHaveText(first[PLACE_AND_PARKS.place!]);
    await expect(page.locator('#places li[data-place]')).toHaveCount(PLACE_AND_PARKS.parks.length);
    // The line comes before the park rows, and each row says how sure we are.
    const order = await page.locator('#places').evaluate((el) => {
      const l = el.querySelector('[data-place-line]')!;
      const row = el.querySelector('li[data-place]')!;
      return !!(l.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(order).toBe(true);
    for (const row of await page.locator('#places li[data-place]').all()) await expect(row.locator('.ap-place-evidence')).toHaveCount(1);
  });

  test('a park with a status note shows it with the park (Mhadei)', async ({ page }) => {
    const park = GOA_INDEX.parks.find((p) => p.statusNote)!;
    expect(park.statusNote).toBe('Proposed tiger reserve. Not notified yet.');
    const animal = GOA_INDEX.animals.find((a) => a.parks.includes(park.slug))!;
    await page.goto(`in/goa/${animal.slug}/`);
    await hydrated(page);
    await expect(page.locator(`#places li[data-place="${park.slug}"] .ap-place-name`)).toContainText(park.statusNote!);
    await page.goto(`in/goa/?park=${park.slug}`);
    await hydrated(page);
    await expect(page.locator('.list-park-note')).toHaveText(park.statusNote!);
  });

  test("Goa's map has roaming animals (G7): the Pause control, and animals one step in, with no error", async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto('in/goa/');
    await hydrated(page);
    await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    await page.getByRole('button', { name: 'Got it' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(page.getByRole('button', { name: 'Pause animals', exact: true })).toBeVisible();
    await expect(map(page).locator('button[data-roamer]').first()).toBeAttached({ timeout: 30_000 });
    await expect(map(page).getByRole('button', { name: `All of ${GOA.name}` })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('each state keeps its own "You looked at" row; Kerala keeps its old key', async ({ page }) => {
    await page.goto(`in/goa/${GOA_ONLY.slug}/`);
    await hydrated(page);
    const keys = await page.evaluate(() => ({ goa: localStorage.getItem('ctn.list.recent.goa'), kerala: localStorage.getItem('ctn.list.recent') }));
    expect(JSON.parse(keys.goa!)).toEqual([GOA_ONLY.slug]);
    expect(keys.kerala).toBeNull();
  });
});

test.describe('location card for a visitor in Goa', () => {
  test.use({ geolocation: { latitude: 15.49, longitude: 73.83 }, permissions: ['geolocation'] });

  test('on Kerala it says "You are in Goa." with one link, and does not jump', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ctn.map.keySeen', '1'));
    await page.goto('in/kerala/');
    await hydrated(page);
    await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    const card = page.getByRole('region', { name: 'See which parks are near you?' });
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.getByRole('button', { name: 'Use my location' }).click();
    await expect(card).toContainText(`You are in ${GOA.name}.`);
    await expect(card.getByRole('link')).toHaveCount(1);
    await expect(card.getByRole('link', { name: `See animals in ${GOA.name}` })).toHaveAttribute('href', `${BASE}in/goa/`);
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
    await expect(page.locator('.list-outside')).toHaveCount(0);
    expect(await axeBad(page)).toEqual([]);
  });
});
