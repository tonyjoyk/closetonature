// Animal panel (T10): open, deep link, Back, Esc, Close, section jumps, popovers and the menu by
// keyboard, empty fields, the page without script, and axe with a popover and the menu open.
// Runs against the built site under the base path. Animals are picked from the published data.
import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const BASE = process.env.SITE_BASE ?? '/closetonature/';
const INDEX = JSON.parse(readFileSync('data/published/kerala/index.json', 'utf8')) as {
  animals: { slug: string; name: string; tier: 'featured' | 'more'; trend: string | null }[];
};
const PUB = (slug: string) => JSON.parse(readFileSync(`data/published/kerala/animals/${slug}.json`, 'utf8'));
const SCIENTIFIC = readdirSync('data/curated/animals').map((f) => JSON.parse(readFileSync(`data/curated/animals/${f}`, 'utf8')).scientific_name.toLowerCase() as string);

const nameKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const byName = new Map(INDEX.animals.map((a) => [nameKey(a.name), a]));
const MAIN = INDEX.animals.find((a) => a.slug === 'great-hornbill') ?? INDEX.animals[0];
// A featured animal with no trend: a light "More to spot" page has no trend row at all.
const NO_TREND = INDEX.animals.find((a) => a.tier === 'featured' && a.trend === null);
const NO_RELATIVES = INDEX.animals.find((a) => { const p = PUB(a.slug); return !p.relatives && !p.also_found_in; });
const WITH_RELATIVE = INDEX.animals
  .map((a) => ({ a, rel: ((PUB(a.slug).relatives?.value ?? []) as string[]).map((n) => byName.get(nameKey(n))).find((r) => r && r.slug !== a.slug) }))
  .find((x) => x.rel);

const hydrated = (page: Page) => page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
const panel = (page: Page) => page.locator('[data-area="panel"]');

async function openFromTile(page: Page, slug: string) {
  await page.goto('in/kerala/');
  await hydrated(page);
  const tile = page.locator(`a.tile[data-slug="${slug}"]`).first();
  await tile.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/${slug}/`));
}

test.describe('animal panel', () => {
  test('opens from a tile with focus on the name; Esc closes and focus returns to the tile', async ({ page }) => {
    await openFromTile(page, MAIN.slug);
    await expect(page.locator('#panel-name')).toHaveText(MAIN.name);
    await expect(page.locator('#panel-name')).toBeFocused();
    await expect(page.getByRole('region', { name: 'Animal details' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
    await expect(panel(page)).toHaveCount(0);
    await expect(page.locator(`a.tile[data-slug="${MAIN.slug}"]`).first()).toBeFocused();
  });

  test('Back and Close both close the panel', async ({ page }) => {
    await openFromTile(page, MAIN.slug);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
    await expect(panel(page)).toHaveCount(0);

    await page.goForward();
    await expect(page.locator('#panel-name')).toHaveText(MAIN.name);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
    await expect(panel(page)).toHaveCount(0);
  });

  test('a deep link opens the panel and needs no request for its data', async ({ page }) => {
    const fetched: string[] = [];
    page.on('request', (r) => r.url().includes('/data/animals/') && fetched.push(r.url()));
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    await expect(page.locator('#panel-name')).toHaveText(MAIN.name);
    await expect(page.getByText('Chance of spotting')).toBeVisible();
    expect(fetched).toEqual([]);
  });

  test('the page reads without script, with no scientific name', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await ctx.newPage();
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await expect(page.locator('#panel-name')).toHaveText(MAIN.name);
    for (const text of ['Chance of spotting', 'Risk of extinction', 'Population trend', 'Where in Kerala', 'How to spot it']) {
      await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
    }
    const pub = PUB(MAIN.slug);
    if (pub.draft) await expect(page.getByText('Draft, not checked yet.')).toBeVisible();
    const body = ((await page.locator('body').innerText()) + (await page.title())).toLowerCase();
    expect(SCIENTIFIC.filter((s) => body.includes(s))).toEqual([]);
    await ctx.close();
  });

  test('the section bar and "(how to spot it)" jump to sections and update the hash', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    const bar = page.getByRole('navigation', { name: 'Sections' });
    await bar.getByRole('link', { name: 'Where' }).click();
    await expect(page).toHaveURL(/#places$/);
    await expect(page.locator('#places-h')).toBeFocused();
    await expect(bar.getByRole('link', { name: 'Where' })).toHaveAttribute('aria-current', 'location');

    await bar.getByRole('link', { name: 'Overview' }).click();
    await page.getByRole('link', { name: '(how to spot it)', exact: true }).click();
    await expect(page).toHaveURL(/#how-to-spot$/);
    await expect(page.locator('#how-to-spot-h')).toBeFocused();
    await expect(page.locator('#how-to-spot-h')).toBeInViewport();

    // Jumps replace the URL, so Back still leaves the animal.
    await page.goBack();
    await expect(page).not.toHaveURL(new RegExp(`${MAIN.slug}/#`));
  });

  test('an (i) box near the bottom of the window opens upward and fits (walkthrough item 8)', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    const button = page.getByRole('button', { name: 'About the chance of spotting' });
    // Put the button low in the window, as on a 720 px laptop screen.
    await page.locator('#animal-panel').evaluate((el, y) => {
      const b = el.querySelector('[aria-label="About the chance of spotting"]')!.getBoundingClientRect();
      el.scrollTop += b.top - (y - 120);
    }, 720);
    expect((await button.boundingBox())!.y).toBeGreaterThan(450);
    await button.click();
    const box = page.getByRole('group', { name: 'About the chance of spotting' });
    await expect(box).toBeVisible();
    await expect(page.locator('.ui-pop', { has: box })).toHaveAttribute('data-side', 'top');
    const r = (await box.boundingBox())!;
    expect(r.y + r.height).toBeLessThanOrEqual(720);
    expect(r.y).toBeGreaterThanOrEqual(0);
    await expect(box.getByRole('link', { name: 'How we score' })).toBeInViewport();
  });

  test('a deep link with a section hash shows that section', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/#how-to-spot`);
    await hydrated(page);
    await expect(page.locator('#how-to-spot-h')).toBeInViewport();
  });

  test('each (i) popover opens with Enter and closes with Esc, leaving the panel open', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    for (const name of ['About the chance of spotting', 'About the risk of extinction', 'About the population trend']) {
      const button = page.getByRole('button', { name });
      await button.focus();
      await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('group', { name })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(button).toBeFocused();
      await expect(panel(page)).toHaveCount(1);
    }
  });

  test('the ⋯ menu works by keyboard and Flag for review opens the form', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    const more = page.getByRole('button', { name: 'More actions' });
    await more.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu', { name: 'More actions' });
    await expect(menu.getByRole('menuitem')).toHaveText(['Copy link', 'Flag for review', 'View sources']);
    await expect(menu.getByRole('menuitem', { name: 'Copy link' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: 'Flag for review' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(more).toBeFocused();
    await expect(panel(page)).toHaveCount(1);

    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('Copy link copies the animal page address', async ({ page, context, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`in/kerala/${MAIN.slug}/?group=birds`);
    await hydrated(page);
    await page.getByRole('button', { name: 'Copy link', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Link copied.' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL(`in/kerala/${MAIN.slug}/`, baseURL).href);
  });

  test('"Show on map" selects the park', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    await page.locator('#places').getByRole('button', { name: /Show on map/ }).first().click();
    await expect(page).toHaveURL(/[?&]park=[a-z-]+/);
    await expect(page.locator('#panel-name')).toHaveText(MAIN.name);
  });

  test('empty fields show their empty states', async ({ page }) => {
    test.skip(!NO_TREND && !NO_RELATIVES, 'no animal with empty fields in the published data');
    if (NO_TREND) {
      await page.goto(`in/kerala/${NO_TREND.slug}/`);
      await hydrated(page);
      await expect(page.locator('#score-trend-label').locator('..').locator('..')).toContainText('No trend yet');
      await expect(page.locator('#trend')).toContainText('No trend yet.');
    }
    if (NO_RELATIVES) {
      await page.goto(`in/kerala/${NO_RELATIVES.slug}/`);
      await hydrated(page);
      await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Relatives' })).toHaveCount(0);
      await expect(page.locator('#relatives')).toHaveCount(0);
    }
    // No photo in the data yet shows the missing-photo state, never a broken image.
    const photo = PUB(MAIN.slug).photo;
    if (!photo) {
      await page.goto(`in/kerala/${MAIN.slug}/`);
      await expect(panel(page).getByText('No photo yet')).toBeVisible();
    }
  });

  test('a relative in the guide opens its own panel', async ({ page }) => {
    test.skip(!WITH_RELATIVE, 'no relative in the guide');
    const { a, rel } = WITH_RELATIVE!;
    await page.goto(`in/kerala/${a.slug}/`);
    await hydrated(page);
    await page.locator('#relatives').getByRole('link', { name: new RegExp(rel!.name) }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/${rel!.slug}/$`));
    await expect(page.locator('#panel-name')).toHaveText(rel!.name);
    await expect(page.locator('#panel-name')).toBeFocused();
  });

  test('a relative adds a history step: Back returns to the animal you were reading, Close to the list (review F9)', async ({ page }) => {
    test.skip(!WITH_RELATIVE, 'no relative in the guide');
    const { a, rel } = WITH_RELATIVE!;
    await openFromTile(page, a.slug);
    await page.locator('#relatives').getByRole('link', { name: new RegExp(rel!.name) }).click();
    await expect(page.locator('#panel-name')).toHaveText(rel!.name);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/${a.slug}/$`));
    await expect(page.locator('#panel-name')).toHaveText(a.name);

    await page.goForward();
    await expect(page.locator('#panel-name')).toHaveText(rel!.name);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${BASE}in/kerala/$`));
    await expect(panel(page)).toHaveCount(0);
  });

  test('Draft shows once, in the section bar, and its note opens by keyboard (copy review)', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    const panel = page.locator('#animal-panel');
    // No section heading carries a Draft tag; only the bar and the score cards do.
    await expect(panel.locator('h3 .ui-tag, h4 .ui-tag')).toHaveCount(0);
    const note = panel.getByRole('button', { name: 'Draft, not checked yet. What this means' });
    await expect(note).toHaveAttribute('aria-expanded', 'false');
    await note.focus();
    await page.keyboard.press('Enter');
    await expect(note).toHaveAttribute('aria-expanded', 'true');
    const box = panel.getByRole('group', { name: 'Draft, not checked yet. What this means' });
    await expect(box).toContainText('Nobody has checked them yet.');
    await expect(box).toContainText('Draft on this page:');
    await page.keyboard.press('Escape');
    await expect(note).toHaveAttribute('aria-expanded', 'false');
    await expect(note).toBeFocused();
  });

  test('draft ways to look for it say they are drafts, under their heading (review F10)', async ({ page }) => {
    const withWays = INDEX.animals.find((a) => PUB(a.slug).ways_to_see?.status === 'draft' && PUB(a.slug).ways_to_see.value.length > 0);
    test.skip(!withWays, 'no draft ways in the data');
    await page.goto(`in/kerala/${withWays!.slug}/#how-to-spot`);
    await expect(page.locator('#ways-h + .ap-ways-draft')).toHaveText('Draft, not checked yet: ideas from general knowledge, not from a source.');
  });

  test('a fact the audit holds back says "Being checked", not "Not assessed yet" (copy review M2)', async ({ page }) => {
    const held = INDEX.animals.find((a) => (a as { held?: string[] }).held?.includes('risk'));
    test.skip(!held, 'no held risk category in the data');
    await page.goto(`in/kerala/${held!.slug}/`);
    await expect(page.locator('#score-risk-label').locator('xpath=ancestor::section[1]')).toContainText('Being checked');
    await page.goto('in/kerala/');
    await hydrated(page);
    await expect(page.locator(`a.tile[data-slug="${held!.slug}"] .tile-words`)).toContainText('Risk being checked');
  });

  test('axe finds no serious issue with a popover open, or with the menu open', async ({ page }) => {
    await page.goto(`in/kerala/${MAIN.slug}/`);
    await hydrated(page);
    const serious = async () =>
      (await new AxeBuilder({ page }).include('[data-area="panel"]').analyze()).violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);

    await page.getByRole('button', { name: 'About the chance of spotting' }).click();
    expect(await serious()).toEqual([]);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'More actions' }).click();
    await expect(page.getByRole('menu', { name: 'More actions' })).toBeVisible();
    expect(await serious()).toEqual([]);
  });
});

// The evidence ladder on screen (owner's decisions, 5 Dec 2026): each park says how sure we are.
test.describe('where in Kerala: link labels', () => {
  type Link = { park: string; status: string; evidence: { name: string; year: number; url: string; kind: string } | null; note: string | null };
  const ALL = INDEX.animals.map((a) => ({ slug: a.slug, name: a.name, parks: PUB(a.slug).parks as Link[] }));
  const pick = (status: string, kinds = ['report', 'paper']) =>
    ALL.flatMap((a) => a.parks.map((l) => ({ a, l }))).find(({ l }) => l.status === status && (status === 'unconfirmed' || kinds.includes(l.evidence!.kind)))!;

  test('a confirmed park names its source, with its year and a link', async ({ page }) => {
    const { a, l } = pick('confirmed');
    await page.goto(`in/kerala/${a.slug}/#places`);
    const row = page.locator(`#places li[data-place="${l.park}"]`);
    const name = l.evidence!.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // The link also says "(opens in a new tab)" to screen readers, after the name.
    await expect(row.locator('.ap-place-evidence')).toHaveText(new RegExp(`^Listed in ${name}.*, ${l.evidence!.year}\\.$`));
    await expect(row.getByRole('link', { name: new RegExp(`^${name}`) })).toHaveAttribute('href', l.evidence!.url);
  });

  test('a likely park says "Probably here, not confirmed yet", and an unconfirmed park says so', async ({ page }) => {
    const likely = pick('likely', ['report', 'paper', 'survey', 'gbif', 'community']);
    await page.goto(`in/kerala/${likely.a.slug}/#places`);
    await expect(page.locator(`#places li[data-place="${likely.l.park}"] .ap-place-evidence`)).toContainText('Probably here, not confirmed yet. Based on');

    const none = pick('unconfirmed');
    await page.goto(`in/kerala/${none.a.slug}/#places`);
    await expect(page.locator(`#places li[data-place="${none.l.park}"] .ap-place-evidence`)).toHaveText('No source for this park yet.');
  });

  test('a park that rests on GBIF records says how far the count reaches, from the park data (review F3)', async ({ page }) => {
    const { a, l } = pick('likely', ['gbif']);
    const radius = (INDEX as unknown as { parks: { slug: string; radiusKm: number }[] }).parks.find((p) => p.slug === l.park)!.radiusKm;
    await page.goto(`in/kerala/${a.slug}/#places`);
    await expect(page.locator(`#places li[data-place="${l.park}"] .ap-place-evidence`)).toContainText(new RegExp(`records? within ${radius} km of the park`));
  });

  test('a park eBird confirms says what the count is, and links eBird to the park\'s hotspot in a new tab (E1)', async ({ page }) => {
    type Eb = { kind: string; records: number; sampled: number; observers: number; since: number; until: number; url: string };
    const found = ALL.flatMap((a) => a.parks.map((l) => ({ a, l: l as unknown as Link & { evidence: Eb | null; also: Eb | null } }))).find(
      ({ l }) => l.status === 'confirmed' && l.evidence?.kind === 'ebird' && !l.also,
    );
    test.skip(!found, 'no park rests on eBird alone in this build');
    const { a, l } = found!;
    const e = l.evidence!;
    await page.goto(`in/kerala/${a.slug}/#places`);
    const line = page.locator(`#places li[data-place="${l.park}"] .ap-place-evidence`);
    const years = e.since === e.until ? `in ${e.until}` : `${e.since} to ${e.until}`;
    const people = `${e.observers} ${e.observers === 1 ? 'observer' : 'observers'}`;
    await expect(line).toHaveText(`Recorded here. On ${e.records} of the ${e.sampled} most recent eBird (opens in a new tab) checklists at the park's hotspots, by ${people}, ${years}.`);
    const link = line.getByRole('link', { name: /^eBird/ });
    await expect(link).toHaveAttribute('href', /^https:\/\/ebird\.org\/hotspot\/L\d+$/);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('a park eBird only supports says so, with its count (E1)', async ({ page }) => {
    const found = ALL.flatMap((a) => a.parks.map((l) => ({ a, l }))).find(({ l }) => l.status === 'likely' && l.evidence?.kind === 'ebird');
    test.skip(!found, 'no likely park rests on eBird in this build');
    const { a, l } = found!;
    await page.goto(`in/kerala/${a.slug}/#places`);
    await expect(page.locator(`#places li[data-place="${l.park}"] .ap-place-evidence`)).toContainText(
      /^Probably here, not confirmed yet\. Based on one source only: on \d+ of the \d+ most recent eBird.* checklists at the park's hotspots, by \d+ observers?/,
    );
  });

  test('the purple frog is at Idukki Wildlife Sanctuary, probably, with an honest note', async ({ page }) => {
    await page.goto('in/kerala/purple-frog/#places');
    const rows = page.locator('#places li[data-place]');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Idukki Wildlife Sanctuary');
    await expect(rows.first()).toContainText('Probably here, not confirmed yet.');
    await expect(rows.first().locator('.ap-place-note')).toContainText('unlikely to see one');
    await page.goto('in/kerala/');
    await hydrated(page);
    await expect(page.locator('a.tile[data-slug="purple-frog"] .tile-meta')).toHaveText('1 park');
  });
});
