// List, filters, sort, search, scope line and return-visit row (T09). Runs against the built site
// under the base path. Expected counts come from the published data, so the tests hold as it grows.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Animal = { slug: string; name: string; group: string; tier: 'featured' | 'more'; spot: number | null; risk: { number: number | null }; parks: string[]; look_for: string | null };
type Park = { slug: string; name: string; shortName: string };
const INDEX = JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8')) as { animals: Animal[]; parks: Park[] };
const ANIMALS = INDEX.animals;
const byName = (a: Animal, b: Animal) => a.name.localeCompare(b.name, 'en');
// On a tie, a featured animal comes before a "More to spot" one (more-animals plan, section 3).
const tierRank = (a: Animal) => (a.tier === 'featured' ? 0 : 1);
const BIRDS = ANIMALS.filter((a) => a.group === 'birds');
// The park with the most animals, so the scope tests do not depend on one park's data.
const PARK = [...INDEX.parks].sort((a, b) => ANIMALS.filter((x) => x.parks.includes(b.slug)).length - ANIMALS.filter((x) => x.parks.includes(a.slug)).length)[0];
const IN_PARK = ANIMALS.filter((a) => a.parks.includes(PARK.slug));

/** The search rule for one plain word (walkthrough item 5): part of the name, or a word start in a light entry's "look for" line. */
const finds = (a: Animal, w: string) => new RegExp(w, 'i').test(a.name) || new RegExp(`\\b${w}`, 'i').test(a.look_for ?? '');

const tiles = (page: Page) => page.locator('[data-area="list"] a.tile');
const heading = (page: Page) => page.locator('#list-heading');
const search = (page: Page) => page.getByRole('combobox', { name: 'Search animals or parks' });

async function ready(page: Page, path = 'in/kerala/') {
  await page.goto(path);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await expect(search(page)).toBeVisible();
}

test.describe('list', () => {
  test('tiles show words, not numbers, and are in the HTML before any script runs', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${baseURL}in/kerala/`);
    await expect(tiles(page)).toHaveCount(ANIMALS.length);
    await expect(heading(page)).toHaveText(`${ANIMALS.length} animals in Kerala`);
    const first = tiles(page).first();
    await expect(first.locator('.tile-words')).toHaveText(/^(Easy to spot|Fairly easy to spot|Hard to spot|Very hard to spot) · /);
    await expect(first.locator('.tile-meta')).toHaveText(/^\d+ parks?(Draft)?$/);
    await expect(first.locator('.tile-words')).not.toHaveText(/\d/);
    await context.close();
  });

  test('group chips filter the list and show counts', async ({ page }) => {
    await ready(page);
    const birds = page.getByRole('button', { name: `Birds ${BIRDS.length}` });
    await expect(birds).toHaveAttribute('aria-pressed', 'false');
    await birds.click();
    await expect(birds).toHaveAttribute('aria-pressed', 'true');
    await expect(tiles(page)).toHaveCount(BIRDS.length);
    await expect(heading(page)).toHaveText(`${BIRDS.length} birds in Kerala`);
    await expect(page).toHaveURL(/\?group=birds$/);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(tiles(page)).toHaveCount(ANIMALS.length);
  });

  test('the sort menu orders the tiles', async ({ page }) => {
    await ready(page);
    const easiest = [...ANIMALS].sort((a, b) => (b.spot ?? -1) - (a.spot ?? -1) || tierRank(a) - tierRank(b) || byName(a, b));
    await expect(tiles(page).first()).toHaveAttribute('data-slug', easiest[0].slug);

    await page.getByRole('button', { name: /Sort by/ }).click();
    await page.getByRole('menuitemradio', { name: 'Name, A to Z' }).click();
    await expect(page).toHaveURL(/\?sort=name$/);
    const names = await tiles(page).locator('.tile-name').allTextContents();
    expect(names).toEqual([...ANIMALS].sort(byName).map((a) => a.name));

    await page.getByRole('button', { name: /Sort by/ }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Name, A to Z' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('menuitemradio', { name: 'Nearest to you' })).toHaveCount(0); // location unknown
    await page.getByRole('menuitemradio', { name: 'Most at risk first' }).click();
    const risky = [...ANIMALS].sort((a, b) => (b.risk.number ?? -1) - (a.risk.number ?? -1) || tierRank(a) - tierRank(b) || byName(a, b));
    await expect(tiles(page).first()).toHaveAttribute('data-slug', risky[0].slug);
  });

  test('search shows animals and parks, filters the list, and opens what is chosen', async ({ page }) => {
    await ready(page);
    const box = search(page);
    await box.fill('horn');
    await expect(box).toHaveAttribute('aria-expanded', 'true');
    const hornbills = ANIMALS.filter((a) => finds(a, 'horn'));
    await expect(page.getByRole('listbox', { name: 'Animals' }).getByRole('option')).toHaveCount(Math.min(5, hornbills.length));
    // Names first: the dropdown leads with an animal whose name has the word.
    await expect(page.getByRole('listbox', { name: 'Animals' }).getByRole('option').first()).toContainText(/horn/i);
    await expect(page.getByText('No parks match "horn"')).toBeVisible();
    await expect(tiles(page)).toHaveCount(hornbills.length);
    await expect(heading(page)).toHaveText(`${hornbills.length} animals match "horn"`);

    // Parks by part of a name.
    const part = PARK.shortName.slice(0, 5).toLowerCase();
    await box.fill(part);
    const parkOption = page.getByRole('listbox', { name: 'Parks' }).getByRole('option', { name: new RegExp(PARK.name) });
    await expect(parkOption).toBeVisible();
    await parkOption.click();
    await expect(page).toHaveURL(new RegExp(`\\?park=${PARK.slug}$`));
    await expect(box).toHaveValue('');
    await expect(heading(page)).toHaveText(`${IN_PARK.length} animals at ${PARK.name}`);

    // An animal by keyboard: Down, then Enter.
    await box.fill(hornbills[0].name.slice(0, 6));
    await box.press('ArrowDown');
    const active = await box.getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    const chosen = await page.locator(`[id="${active}"]`).getAttribute('data-slug');
    await box.press('Enter');
    await expect(page).toHaveURL(new RegExp(`in/kerala/${chosen}/`));
    await expect(page.locator('#panel-name')).toBeVisible();
  });

  test('search with the visitor\'s own words: any word, one slip, and a park found by name (walkthrough item 5)', async ({ page }) => {
    await ready(page);
    const squirrels = ANIMALS.filter((a) => /squirrel/i.test(a.name));
    test.skip(squirrels.length === 0, 'no squirrel in the data');
    // "black squirrel": the squirrels come first in the list, though no name has both words.
    await search(page).fill('black squirrel');
    await search(page).press('Escape');
    const first = await tiles(page).evaluateAll((els, n) => els.slice(0, n).map((e) => e.getAttribute('data-slug')), squirrels.length);
    expect(first.sort()).toEqual(squirrels.map((a) => a.slug).sort());
    // "squirel": one letter missing still finds them, and only them.
    await search(page).fill('squirel');
    await search(page).press('Escape');
    await expect(tiles(page)).toHaveCount(squirrels.length);
    // A park's name: no "We couldn't find" above the park it found.
    const park = INDEX.parks.find((p) => !ANIMALS.some((a) => finds(a, p.shortName.toLowerCase())))!;
    await search(page).fill(park.shortName.toLowerCase());
    await search(page).press('Escape');
    await expect(page.locator('.list-empty')).not.toContainText("We couldn't find");
    await expect(page.locator('.list-empty-title')).toHaveText(new RegExp(`^"${park.shortName.toLowerCase()}" is the name of (a park|some parks)\\. Choose one to see its animals\\.$`));
    await page.locator('.list-empty').getByRole('button', { name: park.name }).click();
    await expect(page).toHaveURL(new RegExp(`park=${park.slug}`));
  });

  test('Esc closes the results first, then empties the box', async ({ page }) => {
    await ready(page);
    const box = search(page);
    await box.fill('frog');
    await box.press('Escape');
    await expect(box).toHaveAttribute('aria-expanded', 'false');
    await expect(box).toHaveValue('frog');
    await box.press('Escape');
    await expect(box).toHaveValue('');
    await expect(tiles(page)).toHaveCount(ANIMALS.length);
  });

  test('a search with no results says so and offers a way back', async ({ page }) => {
    await ready(page);
    await search(page).fill('xyzzy');
    await expect(page.getByText('No animals match "xyzzy"')).toBeVisible();
    await search(page).press('Escape');
    await expect(tiles(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'We couldn\'t find "xyzzy".' })).toBeVisible();
    await expect(page.getByText('Try a shorter word, or browse by group.')).toBeVisible();
    await page.locator('.list-empty').getByRole('button', { name: 'Birds' }).click();
    await expect(tiles(page)).toHaveCount(BIRDS.length);
    await expect(search(page)).toHaveValue('');

    await search(page).fill('xyzzy');
    await search(page).press('Escape');
    await page.locator('.list-empty').getByRole('button', { name: 'Show all of Kerala' }).click();
    await expect(tiles(page)).toHaveCount(ANIMALS.length);
    await expect(heading(page)).toBeFocused();
  });

  test('the scope line names the park, and its chip shows all of Kerala again', async ({ page }) => {
    await ready(page, `in/kerala/?park=${PARK.slug}`);
    await expect(heading(page)).toHaveText(`${IN_PARK.length} animals at ${PARK.name}`);
    await expect(tiles(page)).toHaveCount(IN_PARK.length);
    const chip = page.getByRole('button', { name: `${PARK.shortName}. Show all of Kerala` });
    await expect(chip).toHaveText(new RegExp(PARK.shortName));
    // Group counts follow the scope.
    const birdsHere = IN_PARK.filter((a) => a.group === 'birds').length;
    await expect(page.locator('[data-group="birds"]')).toHaveText(`Birds${birdsHere}`);
    await chip.click();
    await expect(page).toHaveURL(/in\/kerala\/$/);
    await expect(heading(page)).toHaveText(`${ANIMALS.length} animals in Kerala`);
    await expect(heading(page)).toBeFocused();
  });

  test('a group with nothing at the park explains why', async ({ page }) => {
    const groups = ['mammals', 'birds', 'reptiles', 'amphibians'];
    const pair = INDEX.parks
      .flatMap((p) => groups.map((g) => ({ p, g, n: ANIMALS.filter((a) => a.parks.includes(p.slug)).length, m: ANIMALS.filter((a) => a.group === g && a.parks.includes(p.slug)).length })))
      .find((x) => x.n > 0 && x.m === 0);
    test.skip(!pair, 'every park has every group in this data');
    await ready(page, `in/kerala/?park=${pair!.p.slug}&group=${pair!.g}`);
    await expect(page.getByRole('heading', { name: `No ${pair!.g} at ${pair!.p.name}.` })).toBeVisible();
    await page.locator('.list-empty').getByRole('button', { name: 'Show all of Kerala' }).click();
    await expect(tiles(page)).toHaveCount(ANIMALS.filter((a) => a.group === pair!.g).length);
  });

  test('"You looked at" shows on a return visit, newest first, at most five', async ({ page }) => {
    await ready(page);
    await expect(page.getByText('You looked at')).toHaveCount(0); // first visit
    const opened = ANIMALS.slice(0, 6).map((a) => a.slug);
    for (const slug of opened) {
      await page.locator(`a.tile[data-slug="${slug}"]`).click();
      await expect(page.locator('#panel-name')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#panel-name')).toHaveCount(0);
    }
    await page.reload();
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    const row = page.getByRole('group', { name: 'You looked at' });
    await expect(row.getByRole('link')).toHaveCount(5);
    const shown = await row.getByRole('link').evaluateAll((els) => els.map((e) => e.getAttribute('data-slug')));
    expect(shown).toEqual(opened.slice(1).reverse());
    await row.getByRole('link').first().click();
    await expect(page).toHaveURL(new RegExp(`in/kerala/${opened[5]}/$`));
  });

  test('the sidebar keeps the active filter and sort when a panel is open', async ({ page }) => {
    const bird = BIRDS[0];
    await ready(page, `in/kerala/${bird.slug}/?group=birds&sort=name`);
    await expect(page.locator('[data-area="list"]')).toHaveAttribute('data-compact', 'true');
    await expect(tiles(page)).toHaveCount(BIRDS.length);
    await expect(page.locator(`a.tile[data-slug="${bird.slug}"]`)).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('button', { name: 'Birds. Show all groups' })).toHaveText(/Birds/);
    await expect(page.getByRole('button', { name: /Sort by/ })).toHaveText(/A to Z/);
    await page.getByRole('button', { name: 'Birds. Show all groups' }).click();
    await expect(tiles(page)).toHaveCount(ANIMALS.length);
  });

  test('focus or a resting pointer on a tile marks it for the map', async ({ page }) => {
    await ready(page);
    const a = tiles(page).nth(1);
    await a.hover();
    await expect(a).toHaveAttribute('data-active', 'true');
    const b = tiles(page).nth(2);
    await b.focus();
    await expect(b).toHaveAttribute('data-active', 'true');
    await expect(a).not.toHaveAttribute('data-active', 'true');
  });

  test('a hover preview ends when the pointer leaves the tile', async ({ page }) => {
    await ready(page);
    const a = tiles(page).nth(1);
    await a.hover();
    await expect(a).toHaveAttribute('data-active', 'true');
    // Move to the list heading: still inside the list, but off every tile.
    await page.locator('#list-heading').hover();
    await expect(a).not.toHaveAttribute('data-active', 'true');
    await expect(page.locator('a.tile[data-active="true"]')).toHaveCount(0);
    // Moving from a tile straight onto the map also ends it.
    await a.hover();
    await expect(a).toHaveAttribute('data-active', 'true');
    await page.mouse.move(200, 400);
    await expect(page.locator('a.tile[data-active="true"]')).toHaveCount(0);
  });

  test('works with the keyboard only', async ({ page }) => {
    await ready(page);
    // Tab from the top of the page reaches the search box before "How we score".
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // wordmark
    await page.keyboard.press('Tab'); // the state menu (G6b)
    await expect(page.getByRole('button', { name: /Choose a state/ })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(search(page)).toBeFocused();
    await page.keyboard.type('frog');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Escape');
    await expect(tiles(page)).toHaveCount(ANIMALS.filter((a) => finds(a, 'frog')).length);

    // Into the list: the search chip, then the sort menu, then the groups.
    await page.locator('[data-scope="search"]').focus();
    await page.keyboard.press('Enter');
    await expect(heading(page)).toBeFocused();
    await expect(tiles(page)).toHaveCount(ANIMALS.length);

    await page.keyboard.press('Tab'); // sort menu
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitemradio', { name: 'Easiest to spot' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\?sort=name$/);

    await page.locator('[data-group="birds"]').focus();
    await page.keyboard.press('Enter');
    await expect(tiles(page)).toHaveCount(BIRDS.length);

    // Tab on to the first tile and open it with Enter.
    await page.locator('[data-group="amphibians"]').focus();
    await page.keyboard.press('Tab');
    const first = tiles(page).first();
    await expect(first).toBeFocused();
    await expect(first).toHaveAttribute('data-active', 'true');
    const slug = await first.getAttribute('data-slug');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`in/kerala/${slug}/`));
  });

  test('has no serious or critical axe violations in the list states', async ({ page }) => {
    const check = async (state: string) => {
      const results = await new AxeBuilder({ page }).include('[data-area="list"]').include('.site-header').analyze();
      const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${state}: ${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)).toEqual([]);
    };
    await ready(page);
    await page.locator(`a.tile[data-slug="${ANIMALS[0].slug}"]`).click(); // for the return row
    await expect(page).toHaveURL(new RegExp(`in/kerala/${ANIMALS[0].slug}/`));
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/in\/kerala\/$/); // closing is not instant; a reload before it lands stays on the animal page
    await page.reload();
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    await expect(page.getByText('You looked at')).toBeVisible();
    await check('home with return row');
    await search(page).fill('a');
    await search(page).press('ArrowDown');
    await check('search open');
    await search(page).fill('xyzzy');
    await check('search with no results');
    await search(page).press('Escape');
    await check('empty list');
    await page.getByRole('button', { name: /Sort by/ }).click();
    await check('sort menu open');
    await ready(page, `in/kerala/${BIRDS[0].slug}/?group=birds&park=${PARK.slug}`);
    await check('sidebar');
  });
});
