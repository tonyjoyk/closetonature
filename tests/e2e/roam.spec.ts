// Roaming animals on the real map (T13; test plan row "Roam integration"), for every state whose
// registry entry has "roam": true (G7: Kerala and Goa).
// Never over a pin or control, stay on the state's land, stop on focus, 0 frames when paused, still under
// reduced motion, names in the accessibility tree. Plus the switch, the keyboard, the panel, the
// filter and the month override. Rules: docs/research/2026-12-05-character-study/README.md.
//
// Every test asks for the animals with ?animals=on, so the file passes on a build with
// PUBLIC_ROAMERS=on or query. On a build with PUBLIC_ROAMERS=off there are no animals and the tests skip.
// The page hands the tests a small read-only object, window.__ctnRoam (src/components/roam/runtime.ts).
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Animal = { slug: string; name: string; group: string; parks: string[]; park_status?: string[] };
type Park = { slug: string; name: string; lon: number; lat: number };
type Entry = { slug: string; name: string; outline: string; roam?: boolean; roamLinks?: string[] };
const REGISTRY = JSON.parse(readFileSync('states/registry.json', 'utf8')) as { states: Entry[] };

// The eight species that have a character. Their parks are read from the published data, never listed here.
const ROAMER_SLUGS = ['asian-elephant', 'gaur', 'nilgiri-tahr', 'lion-tailed-macaque', 'malabar-giant-squirrel', 'indian-peafowl', 'great-hornbill', 'purple-frog'];

/** Everything a test needs to know about one state, all read from the registry and the published data. */
interface State {
  slug: string;
  name: string;
  animals: Animal[];
  bySlug: Map<string, Animal>;
  parkBySlug: Map<string, Park>;
  polys: number[][][][];
  /** the parks an animal may roam at: every linked park, or only links of the registry's roamLinks statuses */
  roamParks(slug: string): string[];
  /** the park with the most roamer species outside the monsoon: the best place to see several at once */
  busy: Park;
  /** animals at once at the busy park's zoom: Kerala's parks are close enough for 2 or more; Goa's busy
   * park (Mollem) fills the view at park zoom, and its neighbours are off screen, so one */
  atBusy: number;
}
function loadState(e: Entry): State {
  const index = JSON.parse(readFileSync(`data/published/${e.slug}/index.json`, 'utf8')) as { animals: Animal[]; parks: Park[] };
  const outline = JSON.parse(readFileSync(`public/${e.outline}`, 'utf8')) as {
    features: { properties: { part?: string }; geometry: { type: string; coordinates: number[][][][] } }[];
  };
  const bySlug = new Map(index.animals.map((a) => [a.slug, a]));
  const roamParks = (slug: string) => {
    const a = bySlug.get(slug);
    if (!a) return [];
    return a.parks.filter((_, i) => !e.roamLinks || e.roamLinks.includes(a.park_status?.[i] ?? 'unconfirmed'));
  };
  const roamers = index.animals.filter((a) => ROAMER_SLUGS.includes(a.slug) && a.slug !== 'purple-frog');
  const count = (park: string) => roamers.filter((a) => roamParks(a.slug).includes(park)).length;
  const busy = [...index.parks].sort((x, y) => count(y.slug) - count(x.slug))[0];
  const near = index.parks.filter((p) => p.slug !== busy.slug && Math.hypot(p.lon - busy.lon, p.lat - busy.lat) < 0.6 && count(p.slug) > 0);
  return {
    slug: e.slug,
    name: e.name,
    animals: index.animals,
    bySlug,
    parkBySlug: new Map(index.parks.map((p) => [p.slug, p])),
    polys: outline.features.find((f) => f.properties.part === 'state')!.geometry.coordinates,
    roamParks,
    busy,
    // Kerala's parks are about 0.3 degrees apart and its park zoom is two steps lower than Goa's
    atBusy: e.roamLinks ? 1 : near.length > 0 ? 2 : 1,
  };
}
const STATES = REGISTRY.states.filter((e) => e.roam).map(loadState);

interface Roamer {
  id: string;
  slug: string;
  park: string;
  lon: number;
  lat: number;
  x: number;
  y: number;
  state: string;
  opacity: number;
  speed: number;
  pose: string;
  /** what must stay clear and on land: the body, or the whole drawing of a signature clip or a glide */
  box: { x: number; y: number; w: number; h: number };
  /** the corners of that box as [longitude, latitude] */
  corners: [number, number][];
}
interface Stats {
  frames: number;
  running: boolean;
  still: boolean;
  frameAt: number[];
  frameMs: number[];
  medianMs: number;
  month: number;
}
type Debug = { roamers(): Roamer[]; stats(): Stats };
declare global {
  interface Window {
    __ctnRoam?: Debug;
  }
}

const map = (page: Page) => page.locator('[data-area="map"]');
const proxies = (page: Page) => map(page).locator('button[data-roamer]');
const roamers = (page: Page) => page.evaluate(() => window.__ctnRoam!.roamers());
const stats = (page: Page) => page.evaluate(() => window.__ctnRoam!.stats());
const shown = (list: Roamer[]) => list.filter((r) => r.state !== 'leave' && r.opacity > 0.05);

function inState(st: State, lon: number, lat: number): boolean {
  let inside = false;
  for (const poly of st.polys) {
    for (const ring of poly) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[j];
        if (y1 > lat !== y2 > lat && lon < x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1)) inside = !inside;
      }
    }
  }
  return inside;
}

/** Opens the state's home page with the animals asked for. Returns false on a build without them. */
async function open(page: Page, st: State, query = '', { closeHelp = true } = {}): Promise<boolean> {
  await page.goto(`in/${st.slug}/?animals=on${query ? `&${query}` : ''}`);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  if ((await page.locator('.roam-pause').count()) === 0) return false;
  if (closeHelp) {
    // A first visit has one help card, the key; a return visit has the location card instead (walkthrough item 2).
    if (await page.evaluate(() => localStorage.getItem('ctn.map.keySeen') !== '1')) await page.getByRole('button', { name: 'Got it' }).click();
    else await page.getByRole('button', { name: 'Not now' }).click();
  }
  await page.waitForFunction(() => !!window.__ctnRoam, null, { timeout: 20_000 });
  return true;
}

/** Waits until at least `n` roamers are fully shown. */
async function waitForRoamers(page: Page, n = 1): Promise<void> {
  await page.waitForFunction((n) => window.__ctnRoam!.roamers().filter((r) => r.state !== 'leave' && r.opacity > 0.9).length >= n, n, { timeout: 30_000 });
}

/**
 * Chooses a park, which flies the map to park zoom, and waits for the animals to settle in the new
 * view. While the map moves, roamers stay fixed to the ground (CTX-2); half a second after it stops,
 * those that no longer fit fade out over 0.8 s and new ones walk in.
 */
async function zoomTo(page: Page, park: string): Promise<void> {
  await map(page).locator(`[data-park="${park}"]`).click();
  await expect(page).toHaveURL(new RegExp(`park=${park}`));
  await page.waitForTimeout(2500);
}

/**
 * One step in with "Zoom in". The animals do not show at the view of the whole state (owner, 6 Dec 2026);
 * they appear from the first zoom step in.
 */
async function stepIn(page: Page): Promise<void> {
  await map(page).getByRole('button', { name: 'Zoom in' }).click();
  await page.waitForTimeout(2500);
}

/**
 * A view with at least two animals. In Kerala that is the busy park's zoom. In Goa it is one step in:
 * the busy park's zoom shows Mollem alone, and one step in shows Mhadei and Bondla together.
 */
async function crowd(page: Page, st: State): Promise<void> {
  if (st.atBusy >= 2) await zoomTo(page, st.busy.slug);
  else await stepIn(page);
  await waitForRoamers(page, 2);
}

/** Boxes of everything a roamer must keep off, in map pixels. */
async function uiBoxes(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector('[data-area="map"]')!;
    const o = root.querySelector('.map-canvas')!.getBoundingClientRect();
    // every pin, dot and label, every button of the map controls and the corner, and every open card
    return [...root.querySelectorAll('.ui-pin, .ui-dot, .ui-maplabel, .map-controls > *, .map-corner > *, .map-card:not([hidden])')]
      .map((el) => ({ el: `${el.className} ${el.getAttribute('data-park') ?? el.textContent?.slice(0, 20) ?? ''}`, r: el.getBoundingClientRect() }))
      .filter((b) => b.r.width > 0 && b.r.height > 0)
      .map((b) => ({ el: b.el, x: b.r.left - o.left, y: b.r.top - o.top, w: b.r.width, h: b.r.height }));
  });
}

/** Watches the map for a while and lists every time a shown roamer was over a control, off the map or off the state's land. */
async function watch(page: Page, st: State, ms: number): Promise<{ problems: string[]; seen: number }> {
  const problems: string[] = [];
  let seen = 0;
  const size = (await map(page).locator('.map-canvas').boundingBox())!;
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const [list, boxes] = await Promise.all([roamers(page), uiBoxes(page)]);
    for (const r of shown(list)) {
      seen++;
      const b = r.box;
      for (const u of boxes) {
        if (b.x < u.x + u.w && b.x + b.w > u.x && b.y < u.y + u.h && b.y + b.h > u.y) problems.push(`${r.slug} at ${r.park} (${r.pose}) is over "${u.el.trim()}"`);
      }
      if (b.x < 0 || b.y < 0 || b.x + b.w > size.width || b.y + b.h > size.height) problems.push(`${r.slug} at ${r.park} is cut by the map's edge`);
      if (!inState(st, r.lon, r.lat)) problems.push(`${r.slug} at ${r.park} stands outside ${st.name} (${r.lon.toFixed(4)}, ${r.lat.toFixed(4)})`);
      // the whole body box is on the state's ground, not only the feet: no corner over the sea or a neighbouring state
      if (r.pose === 'base' && !r.corners.every(([lon, lat]) => inState(st, lon, lat))) problems.push(`${r.slug} at ${r.park} has part of its body outside ${st.name}`);
      // ROAM-1, and in Goa only at a park whose link is confirmed or likely (registry roamLinks)
      if (!st.roamParks(r.slug).includes(r.park)) problems.push(`${r.slug} roams at ${r.park}, which the published data does not link it to (or not with a source)`);
    }
    await page.waitForTimeout(200);
  }
  return { problems: [...new Set(problems)], seen };
}

/** Does this build have roamers at all? Asked once for each worker. */
let built: boolean | undefined;
async function hasRoamers(page: Page): Promise<boolean> {
  if (built === undefined) {
    await page.goto('in/kerala/?animals=on');
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    built = (await page.locator('.roam-pause').count()) > 0;
  }
  return built;
}

for (const st of STATES) test.describe(`roaming animals: ${st.name}`, () => {
  test.beforeEach(async ({ page }, info) => {
    info.setTimeout(120_000);
    test.skip(!(await hasRoamers(page)), 'This build has PUBLIC_ROAMERS=off.');
  });

  test('the switch: ?animals=off shows no animals, no Pause control and loads no roam chunk', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => asked.push(r.url()));
    await page.goto(`in/${st.slug}/?animals=off`);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    await page.waitForTimeout(3000);
    await expect(page.locator('.roam-pause')).toHaveCount(0);
    await expect(page.locator('.map-key [data-key="roam"]')).toHaveCount(0);
    await expect(page.locator('.roam-canvas')).toHaveCount(0);
    expect(asked.filter((u) => /RoamLayer|masks-[\w]+\.[\w-]+\.json/.test(u))).toEqual([]);
  });

  test("the land mask: this state's own, fetched after the list, and no other state's", async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => asked.push(new URL(r.url()).pathname));
    expect(await open(page, st)).toBe(true);
    await page.waitForFunction(() => window.__ctnRoam!.stats().frames > 0, null, { timeout: 20_000 });
    const masks = asked.filter((u) => /\/masks-[\w]+\.[\w-]+\.json$/.test(u));
    expect(masks.map((u) => u.split('/').pop()!.split('.')[0])).toEqual([`masks-${st.slug}`]);
    // The list is in the page's HTML. The mask comes after the map library and the roam chunk, which
    // both come after the map's first view.
    const engine = asked.findIndex((u) => /engine\.[\w-]+\.js$/.test(u));
    const layer = asked.findIndex((u) => /RoamLayer/.test(u));
    const mask = asked.indexOf(masks[0]);
    expect(engine).toBeGreaterThan(-1);
    expect(layer).toBeGreaterThan(engine);
    expect(mask).toBeGreaterThan(layer);
  });

  test('the roam chunk loads after the map, from this site only, and draws on a hidden canvas under the pins', async ({ page, baseURL }) => {
    const asked: string[] = [];
    page.on('request', (r) => asked.push(r.url()));
    expect(await open(page, st)).toBe(true);
    await stepIn(page);
    await waitForRoamers(page);
    const layer = asked.findIndex((u) => /RoamLayer/.test(u));
    const engine = asked.findIndex((u) => /engine\.[\w-]+\.js/.test(u));
    expect(engine).toBeGreaterThan(-1);
    expect(layer).toBeGreaterThan(engine);
    // not in the page's HTML: it comes by dynamic import
    const html = await page.content();
    expect(html).not.toMatch(/<script[^>]+RoamLayer/);
    for (const u of asked) expect(u.startsWith(baseURL!) || u.startsWith('data:') || u.startsWith('blob:'), u).toBe(true);

    const canvas = page.locator('.roam-canvas');
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(await canvas.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
    // BUD-8: after the map's own canvas, before every marker
    const order = await page.evaluate(() => {
      const layer = document.querySelector('.map-roam-layer')!;
      const gl = document.querySelector('.maplibregl-canvas')!;
      const pin = document.querySelector('.map-mark')!;
      return [!!(gl.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING), !!(layer.compareDocumentPosition(pin) & Node.DOCUMENT_POSITION_FOLLOWING)];
    });
    expect(order).toEqual([true, true]);
    // device pixel ratio is capped at 2
    const ratio = await canvas.evaluate((el: HTMLCanvasElement) => el.width / el.clientWidth);
    expect(ratio).toBeLessThanOrEqual(2);
  });

  test('never over a pin, label or control; always inside the state; only at parks the data links (one step in from the state view)', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await stepIn(page);
    await waitForRoamers(page);
    const { problems, seen } = await watch(page, st, 12_000);
    expect(problems).toEqual([]);
    expect(seen).toBeGreaterThan(0);
    // BUD-1, BUD-2: at most 6 in view and 1 for each park near state zoom
    const list = shown(await roamers(page));
    expect(list.length).toBeLessThanOrEqual(6);
    expect(new Set(list.map((r) => r.park)).size).toBe(list.length);
  });

  test('no animal at the view of the whole state; one zoom step in shows them (owner, 6 Dec 2026)', async ({ page }, info) => {
    expect(await open(page, st)).toBe(true);
    // The state view: the runtime is there, but no animal shows in 6 s, and none has a button.
    const end = Date.now() + 6000;
    while (Date.now() < end) {
      expect(shown(await roamers(page))).toEqual([]);
      await page.waitForTimeout(300);
    }
    await expect(proxies(page)).toHaveCount(0);
    // The Pause control stays in place at the state view, so the controls never shift and the choice can be made first.
    await expect(page.locator('.roam-pause')).toBeVisible();

    await stepIn(page);
    await waitForRoamers(page);
    // The most fully shown at once over 10 s, for the report.
    let most = 0;
    let which: string[] = [];
    const until = Date.now() + 10_000;
    while (Date.now() < until) {
      const now = (await roamers(page)).filter((r) => r.state !== 'leave' && r.opacity > 0.9);
      if (now.length > most) {
        most = now.length;
        which = now.map((r) => `${r.slug} at ${r.park}`);
      }
      await page.waitForTimeout(250);
    }
    info.annotations.push({ type: 'animals one step in', description: `${st.name}: ${most} (${which.join(', ')})` });
    console.log(`${st.name}: animals one step in (most at once, 10 s): ${most} (${which.join(', ')})`);
    expect(most).toBeGreaterThanOrEqual(1);

    // Back to the state view with "All of <state>": the animals leave again.
    await map(page).getByRole('button', { name: `All of ${st.name}` }).click();
    await page.waitForFunction(() => window.__ctnRoam!.roamers().filter((r) => r.state !== 'leave' && r.opacity > 0.05).length === 0, null, { timeout: 10_000 });
  });

  test('first visit: no animal under the map key, and none after it closes', async ({ page }) => {
    expect(await open(page, st, '', { closeHelp: false })).toBe(true);
    // The key opens by itself on a first visit, and says where the animals live and when they show.
    await expect(page.locator('.map-key')).toBeVisible();
    await expect(page.locator('.map-key [data-key="roam"]')).toHaveText(
      'Animals that walk on the map live in a park close by. Zoom in to see them, and choose one to read about it.',
    );
    // One step in, where the animals show.
    await stepIn(page);
    await expect(page.locator('.map-key')).toBeVisible();
    const withKey = await watch(page, st, 3000);
    expect(withKey.problems).toEqual([]);
    // Closing the key brings no second card: the key asked for the location already.
    await page.getByRole('button', { name: 'Got it' }).click();
    await page.waitForTimeout(1500);
    await expect(page.locator('.map-location')).toHaveCount(0);
    await waitForRoamers(page);
    expect((await watch(page, st, 2000)).problems).toEqual([]);
  });

  test('never over a pin, label or control; always inside the state (park zoom, labels on every pin)', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page, st.atBusy);
    const { problems, seen } = await watch(page, st, 20_000);
    expect(problems).toEqual([]);
    expect(seen).toBeGreaterThan(20);
    // BUD-1, BUD-2: at most 10 in view and 3 for each park at park zoom
    const list = shown(await roamers(page));
    expect(list.length).toBeLessThanOrEqual(10);
    for (const p of new Set(list.map((r) => r.park))) expect(list.filter((r) => r.park === p).length).toBeLessThanOrEqual(3);
    // BUD-6: two animals never stand on each other
    for (const a of list) for (const b of list) if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(64);
  });

  test('each animal is a real button named for the animal and its park', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await crowd(page, st);
    // Animals come and go, so each button is looked up by its own id.
    const ids = await proxies(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-roamer')!));
    expect(ids.length).toBeGreaterThanOrEqual(2);
    let checked = 0;
    for (const id of ids) {
      const b = map(page).locator(`button[data-roamer="${id}"]`);
      const attrs = await b.evaluateAll((els) => els.map((el) => [el.getAttribute('data-animal')!, el.getAttribute('data-at')!, el.getAttribute('tabindex')!]));
      if (attrs.length === 0) continue; // it has walked out
      const [slug, park, tabindex] = attrs[0];
      const animal = st.bySlug.get(slug)!;
      // ROAM-1: only at a park the published data links the animal to (in Goa, with a source)
      expect(st.roamParks(slug)).toContain(park);
      // reached by the arrow keys, not by Tab (plan 2.8)
      expect(tabindex).toBe('-1');
      if ((await b.count()) === 0) continue;
      // ACC-5: for example "Asian elephant at Periyar Tiger Reserve"
      await expect(b).toHaveAccessibleName(`${animal.name} at ${st.parkBySlug.get(park)!.name}`);
      await expect(b).toHaveRole('button');
      // INT-5: the target is at least 32 by 32 px
      const box = await b.boundingBox();
      if (!box) continue;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(32);
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(2);
    // The button sits on the drawing: its box holds the animal's feet.
    const list = shown(await roamers(page));
    const origin = (await map(page).locator('.map-canvas').boundingBox())!;
    for (const r of list) {
      const box = await map(page).locator(`button[data-roamer="${r.id}"]`).boundingBox();
      if (!box) continue;
      expect(Math.abs(box.x + box.width / 2 - origin.x - r.x)).toBeLessThan(40);
      expect(Math.abs(box.y + box.height - origin.y - r.y)).toBeLessThan(30);
    }
  });

  test('the map group stays one Tab stop; the arrow keys reach the animals after the parks', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await crowd(page, st);
    await expect(map(page).locator('[data-park][tabindex="0"]')).toHaveCount(1);
    await expect(map(page).locator('.map-canvas [tabindex="0"]')).toHaveCount(1);

    // Tab order after the group: the map controls, with "Pause animals" last.
    await map(page).locator('[data-park][tabindex="0"]').focus();
    // ("All of <state>" shows its tooltip while in focus, and the tooltip's words join its name.)
    for (const name of [/^Zoom in$/, /^Zoom out$/, new RegExp(`^All of ${st.name}`), /^Pause animals$/]) {
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name })).toBeFocused();
    }

    // End goes to the last park; the next arrow goes on to the first animal.
    await map(page).locator('[data-park][tabindex="0"]').focus();
    await page.keyboard.press('End');
    const lastPark = await page.evaluate(() => document.activeElement?.getAttribute('data-park'));
    expect(lastPark).toBeTruthy();
    await page.keyboard.press('ArrowRight');
    await expect(proxies(page).first()).toBeFocused();
    // INT-1: the name tag shows on focus, with the same words as the button's name.
    const first = proxies(page).first();
    const tag = first.locator('.roam-tag');
    await expect(tag).toBeVisible();
    const tagBox = (await tag.boundingBox())!;
    const mapBox = (await map(page).locator('.map-canvas').boundingBox())!;
    expect(tagBox.width).toBeGreaterThan(60);
    // ACC-8: the tag stays 8 px inside the map
    expect(tagBox.x).toBeGreaterThanOrEqual(mapBox.x + 8 - 0.5);
    expect(tagBox.x + tagBox.width).toBeLessThanOrEqual(mapBox.x + mapBox.width - 8 + 0.5);
    expect(tagBox.y).toBeGreaterThanOrEqual(mapBox.y);

    await page.keyboard.press('ArrowRight');
    await expect(proxies(page).nth(1)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(proxies(page).first()).toBeFocused();
    // Back from the first animal to the last park.
    await page.keyboard.press('ArrowLeft');
    await expect(map(page).locator(`[data-park="${lastPark}"]`)).toBeFocused();

    // Esc leaves the group for the controls, as it does from a park.
    await page.keyboard.press('ArrowRight');
    await expect(proxies(page).first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Zoom in' })).toBeFocused();
    await expect(page).not.toHaveURL(new RegExp(`in/${st.slug}/[a-z-]+/`));
  });

  test('an animal in focus stops within a second and stays where it is', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page, st.atBusy);
    // wait for one that is walking
    await page.waitForFunction(() => window.__ctnRoam!.roamers().some((r) => r.speed > 2 && r.state === 'wander'), null, { timeout: 60_000 });
    const walker = (await roamers(page)).find((r) => r.speed > 2 && r.state === 'wander')!;
    await map(page).locator(`button[data-roamer="${walker.id}"]`).focus();
    await page.waitForTimeout(1000); // INT-3: within 0.8 s
    const a = (await roamers(page)).find((r) => r.id === walker.id)!;
    expect(a.speed).toBe(0);
    await page.waitForTimeout(2500);
    const b = (await roamers(page)).find((r) => r.id === walker.id)!;
    expect(b).toBeTruthy(); // BUD-9: not rotated out while in focus
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.01);
    // The same under the pointer.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await map(page).locator(`button[data-roamer="${walker.id}"]`).hover();
    await expect(map(page).locator(`button[data-roamer="${walker.id}"] .roam-tag`)).toBeVisible();
  });

  test('Enter on an animal opens its panel; with a panel open only that animal roams, at its parks', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page, st.atBusy);
    const first = proxies(page).first();
    const slug = (await first.getAttribute('data-animal'))!;
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`in/${st.slug}/${slug}/`));
    await expect(page.locator('#panel-name')).toBeFocused();
    // CTX-1: every other animal has faded out 0.8 s after the map settles
    await page.waitForTimeout(3500);
    const list = shown(await roamers(page));
    for (const r of list) {
      expect(r.slug).toBe(slug);
      expect(st.roamParks(slug)).toContain(r.park);
    }
    const { problems } = await watch(page, st, 4000);
    expect(problems).toEqual([]);
  });

  test('an animal that has no character shows no roamers while its panel is open', async ({ page }) => {
    const plain = st.animals.find((a) => !ROAMER_SLUGS.includes(a.slug) && a.parks.length > 1)!;
    await page.goto(`in/${st.slug}/${plain.slug}/?animals=on`);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    await expect(map(page)).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    await page.waitForFunction(() => !!window.__ctnRoam, null, { timeout: 20_000 });
    await page.waitForTimeout(4000);
    expect(shown(await roamers(page))).toEqual([]);
    await expect(proxies(page)).toHaveCount(0);
  });

  test('the group filter: only matching animals roam, and none under Reptiles', async ({ page }) => {
    expect(await open(page, st, 'group=reptiles')).toBe(true);
    await zoomTo(page, st.busy.slug);
    await page.waitForTimeout(5000);
    expect(shown(await roamers(page))).toEqual([]); // BUD-5

    expect(await open(page, st, 'group=birds')).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page);
    await page.waitForTimeout(2000);
    for (const r of shown(await roamers(page))) expect(st.bySlug.get(r.slug)!.group).toBe('birds');
  });

  test('Pause animals: every animal stands still, no frame is drawn, and the choice is remembered', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page, st.atBusy);
    const moving = await stats(page);
    await page.waitForTimeout(1000);
    expect((await stats(page)).frames).toBeGreaterThan(moving.frames);

    await page.getByRole('button', { name: 'Pause animals', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Play animals', exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('ctn.animals.paused'))).toBe('1');
    // ACC-1: they ease to a stop (0.8 s; a bird in the air lands first), then nothing is drawn.
    await page.waitForFunction(() => !window.__ctnRoam!.stats().running, null, { timeout: 8000 });
    const a = await stats(page);
    const before = await roamers(page);
    expect(before.length).toBeGreaterThan(0);
    await page.waitForTimeout(2500);
    const b = await stats(page);
    expect(b.frames - a.frames).toBe(0);
    const after = await roamers(page);
    for (const r of before) {
      const s = after.find((q) => q.id === r.id)!;
      expect(s.speed).toBe(0);
      expect(Math.hypot(s.x - r.x, s.y - r.y)).toBe(0);
    }
    // paused animals keep off the controls too
    expect((await watch(page, st, 600)).problems).toEqual([]);

    // ACC-2: the next visit starts paused, with the animals standing on the map
    await page.reload();
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    await expect(page.getByRole('button', { name: 'Play animals', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Not now' }).click(); // the location card comes back on every visit
    await page.waitForFunction(() => !!window.__ctnRoam && window.__ctnRoam.roamers().some((r) => r.opacity > 0.9), null, { timeout: 30_000 });
    await page.waitForFunction(() => !window.__ctnRoam!.stats().running, null, { timeout: 8000 });
    const c = await stats(page);
    await page.waitForTimeout(1500);
    expect((await stats(page)).frames - c.frames).toBe(0);

    // Play starts them again.
    await page.getByRole('button', { name: 'Play animals', exact: true }).click();
    expect(await page.evaluate(() => localStorage.getItem('ctn.animals.paused'))).toBe('0');
    await page.waitForTimeout(1000);
    expect((await stats(page)).frames).toBeGreaterThan(c.frames + 10);
  });

  test('at most 30 frames a second, and no frame while the tab is hidden', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page, st.atBusy);
    await page.waitForTimeout(4000);
    const s = await stats(page);
    const gaps = s.frameAt.slice(-60).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1);
    expect(gaps.length).toBeGreaterThan(30);
    // PERF-2: never two frames closer than a 30th of a second (a small allowance for timer rounding)
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(31);

    // CTX-3: a hidden tab draws nothing; on return nothing jumps
    const before = await roamers(page);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(300);
    const a = await stats(page);
    await page.waitForTimeout(2000);
    expect((await stats(page)).frames - a.frames).toBe(0);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(400);
    expect((await stats(page)).frames).toBeGreaterThan(a.frames);
    const after = await roamers(page);
    for (const r of before) {
      const q = after.find((x) => x.id === r.id);
      // 2.3 s hidden would be 23 px at full speed; the time step is capped at 0.1 s, so a few px at most
      if (q) expect(Math.hypot(q.x - r.x, q.y - r.y)).toBeLessThan(8);
    }
  });

  test('while the map moves the animals stay fixed to it', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page, st.atBusy);
    await page.getByRole('button', { name: 'Pause animals', exact: true }).click();
    await page.waitForFunction(() => !window.__ctnRoam!.stats().running, null, { timeout: 8000 });
    const before = shown(await roamers(page));
    const box = (await map(page).locator('.map-canvas').boundingBox())!;
    // drag the map 60 px to the right from a clear spot of sea or land
    const from = { x: box.x + 30, y: box.y + box.height - 120 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 30, from.y, { steps: 4 });
    await page.mouse.move(from.x + 60, from.y, { steps: 4 });
    const during = await roamers(page);
    await page.mouse.up();
    let checked = 0;
    for (const r of before) {
      const q = during.find((x) => x.id === r.id);
      if (!q) continue;
      checked++;
      // CTX-2: the same place on the ground, so the same shift on the screen as the map
      expect(Math.abs(q.lon - r.lon)).toBeLessThan(1e-9);
      expect(Math.abs(q.x - r.x - 60)).toBeLessThan(2);
      expect(Math.abs(q.y - r.y)).toBeLessThan(2);
    }
    expect(checked).toBeGreaterThan(0);
  });

  test('the purple frog roams only in the monsoon; ?month=7 shows it for a demo', async ({ page }) => {
    test.skip(st.roamParks('purple-frog').length === 0, `The published data has no park for the purple frog in ${st.name}.`);
    const park = st.roamParks('purple-frog')[0];
    // The tests run in December (or any month): pin the month so the test holds all year.
    expect(await open(page, st, 'month=12')).toBe(true);
    await zoomTo(page, park);
    await page.waitForTimeout(6000);
    expect((await stats(page)).month).toBe(12);
    expect((await roamers(page)).filter((r) => r.slug === 'purple-frog')).toEqual([]);

    expect(await open(page, st, 'month=7')).toBe(true);
    await zoomTo(page, park);
    await page.waitForFunction(() => window.__ctnRoam!.roamers().some((r) => r.slug === 'purple-frog' && r.opacity > 0.9), null, { timeout: 30_000 });
    const frog = (await roamers(page)).find((r) => r.slug === 'purple-frog')!;
    expect(st.roamParks('purple-frog')).toContain(frog.park);
    await expect(map(page).locator('button[data-animal="purple-frog"]')).toHaveAccessibleName(`Purple frog at ${st.parkBySlug.get(frog.park)!.name}`);
    expect((await watch(page, st, 3000)).problems).toEqual([]);
  });

  test('no serious or critical axe violations with animals on the map and one in focus', async ({ page }) => {
    expect(await open(page, st)).toBe(true);
    await zoomTo(page, st.busy.slug);
    await waitForRoamers(page, st.atBusy);
    await proxies(page).first().focus();
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
});

for (const st of STATES) test.describe(`roaming animals under reduced motion: ${st.name}`, () => {
  test.use({ reducedMotion: 'reduce' });

  test('they start paused and stand still as small pictures; Play is still there', async ({ page }) => {
    test.setTimeout(120_000);
    test.skip(!(await hasRoamers(page)), 'This build has PUBLIC_ROAMERS=off.');
    expect(await open(page, st)).toBe(true);
    // ACC-3: the control starts as paused and can still be pressed
    await expect(page.getByRole('button', { name: 'Play animals', exact: true })).toBeVisible();
    await zoomTo(page, st.busy.slug);
    await page.waitForFunction(() => window.__ctnRoam!.roamers().some((r) => r.opacity > 0.9), null, { timeout: 30_000 });
    await page.waitForFunction(() => !window.__ctnRoam!.stats().running, null, { timeout: 8000 });
    const a = await stats(page);
    const before = await roamers(page);
    expect(before.length).toBeGreaterThan(0);
    await page.waitForTimeout(2500);
    expect((await stats(page)).frames - a.frames).toBe(0);
    const after = await roamers(page);
    for (const r of before) {
      const s = after.find((q) => q.id === r.id)!;
      expect(s).toBeTruthy(); // they do not leave or rotate
      expect(Math.hypot(s.x - r.x, s.y - r.y)).toBe(0);
      expect(['idle', 'pause']).toContain(s.state);
    }
    expect((await watch(page, st, 600)).problems).toEqual([]);
  });
});
