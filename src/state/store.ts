// The one store (build plan 2.8). Written in T02 and frozen (rule C-3); G6b added the state (region).
// New state goes in a slice file beside this one: src/state/<area>.ts.
//
// The URL mirrors openAnimal (path), selectedPark, group and sort (query string).
// query, focusAnimal, userLocation and ui never go into the URL. userLocation is never stored or sent.
import { batch, computed, signal } from '@preact/signals';
import { distanceKm } from '../lib/geo';
import { searchScores } from '../lib/search';
import type { Region } from '../lib/region';
import type { IndexAnimal, IndexPark, StateIndex } from '../lib/types';
import { formatLocation, joinBase, parseLocation, regionPath, type Group, type Sort } from '../lib/url';
import { region, regionFromIndex } from './region';

export { region };

export type { Group, Sort };
export type AnimalGroup = Exclude<Group, 'all'>;
export type UserLocation = null | 'denied' | 'outside' | { lon: number; lat: number };
export interface UiState {
  keySeen: boolean;
  locationCard: 'waiting' | 'shown' | 'done';
  flagOpen: boolean;
  animalsPaused: boolean;
}
export type GroupCounts = Record<Group, number>;

export const PAUSED_KEY = 'ctn.animals.paused';
const HISTORY_MARK = 'ctn-animal';

// ---------------------------------------------------------------- data

/** Published index for the region. Set once by initStore. */
export const data = signal<StateIndex | null>(null);

const animalsBySlug = computed(() => new Map<string, IndexAnimal>((data.value?.animals ?? []).map((a) => [a.slug, a])));
const parksBySlug = computed(() => new Map<string, IndexPark>((data.value?.parks ?? []).map((p) => [p.slug, p])));
const livesIn = (a: IndexAnimal, park: string) => (a.parks as readonly string[]).includes(park);

// ---------------------------------------------------------------- state (contract)

export const group = signal<Group>('all');
export const sort = signal<Sort>('spot'); // 'nearest' only when location is known
export const query = signal<string>('');
export const selectedPark = signal<string | null>(null); // park slug; the list follows this, not the map view
export const openAnimal = signal<string | null>(null); // animal slug; mirrors the URL
export const focusAnimal = signal<string | null>(null); // tile under focus, tap or hover: highlights its parks
export const userLocation = signal<UserLocation>(null); // never stored, never sent
export const ui = signal<UiState>({ keySeen: false, locationCard: 'waiting', flagOpen: false, animalsPaused: false });

// ---------------------------------------------------------------- computed (contract)

const locationKnown = (loc: UserLocation): loc is { lon: number; lat: number } => typeof loc === 'object' && loc !== null;

/** Search scores for the query, over every animal (names, and the "look for" line of light entries). Null with no query. */
export const queryScores = computed<Map<string, number> | null>(() => {
  const q = query.value;
  return q.trim() ? searchScores(data.value?.animals ?? [], q) : null;
});

/** Animals in scope before the group filter: selected park and search query. */
const scoped = computed(() => {
  const park = selectedPark.value;
  const scores = queryScores.value;
  return (data.value?.animals ?? []).filter((a) => (!park || livesIn(a, park)) && (!scores || scores.has(a.slug)));
});

const byName = (x: IndexAnimal, y: IndexAnimal) => x.name.localeCompare(y.name, 'en');
const desc = (x: number | null, y: number | null) => (y ?? -1) - (x ?? -1);

/** Distance from the visitor to the animal's nearest park, in kilometres. */
function nearestKm(a: IndexAnimal, loc: { lon: number; lat: number }): number {
  let best = Infinity;
  for (const slug of a.parks) {
    const p = parksBySlug.value.get(slug);
    if (p) best = Math.min(best, distanceKm(loc, p));
  }
  return best;
}

export const visibleAnimals = computed<IndexAnimal[]>(() => {
  const g = group.value;
  const list = scoped.value.filter((a) => g === 'all' || a.group === g);
  const s = sort.value;
  const loc = userLocation.value;
  // With a search, the best matches come first (walkthrough item 5); the chosen sort orders the rest.
  const scores = queryScores.value;
  const byScore = (x: IndexAnimal, y: IndexAnimal) => (scores ? scores.get(y.slug)! - scores.get(x.slug)! : 0);
  if (s === 'name') return list.sort((x, y) => byScore(x, y) || byName(x, y));
  if (s === 'risk') return list.sort((x, y) => byScore(x, y) || desc(x.risk.number, y.risk.number) || byName(x, y));
  if (s === 'nearest' && locationKnown(loc)) {
    const d = new Map(list.map((a) => [a.slug, nearestKm(a, loc)]));
    return list.sort((x, y) => byScore(x, y) || d.get(x.slug)! - d.get(y.slug)! || byName(x, y));
  }
  return list.sort((x, y) => byScore(x, y) || desc(x.spot, y.spot) || byName(x, y));
});

/** Counts per group within the selected park and query. */
export const counts = computed<GroupCounts>(() => {
  const c: GroupCounts = { all: 0, mammals: 0, birds: 0, reptiles: 0, amphibians: 0 };
  for (const a of scoped.value) {
    c.all += 1;
    c[a.group] += 1;
  }
  return c;
});

/**
 * Park slugs in pin rank order (audit README section 3): the open animal's parks first, then the
 * selected park, then the parks with the most animals in the current group filter, then by name.
 */
export const parkRank = computed<string[]>(() => {
  const parks = data.value?.parks ?? [];
  const g = group.value;
  const inFilter = new Map<string, number>(parks.map((p) => [p.slug, 0]));
  for (const a of data.value?.animals ?? []) {
    if (g !== 'all' && a.group !== g) continue;
    for (const p of a.parks) inFilter.set(p, (inFilter.get(p) ?? 0) + 1);
  }
  const open = openAnimal.value ? (animalsBySlug.value.get(openAnimal.value)?.parks ?? []) : [];
  const tier = (p: IndexPark) => ((open as readonly string[]).includes(p.slug) ? 0 : p.slug === selectedPark.value ? 1 : 2);
  return [...parks]
    .sort((x, y) => tier(x) - tier(y) || inFilter.get(y.slug)! - inFilter.get(x.slug)! || x.name.localeCompare(y.name, 'en'))
    .map((p) => p.slug);
});

// ---------------------------------------------------------------- URL sync

let base = import.meta.env.BASE_URL ?? '/';
let homePath: string | undefined; // '' when the visitor came in at the base, so the URL stays the same; else the state's home

const hasWindow = () => typeof window !== 'undefined' && typeof history !== 'undefined';

function currentUrl(): string {
  return formatLocation(base, {
    state: region.value.slug,
    animal: openAnimal.value,
    park: selectedPark.value,
    group: group.value,
    sort: sort.value,
    homePath,
  });
}

function writeUrl(mode: 'push' | 'replace', state: unknown = hasWindow() ? history.state : null): void {
  if (!hasWindow()) return;
  const next = currentUrl();
  if (next === window.location.pathname + window.location.search && mode === 'replace') return;
  if (mode === 'push') history.pushState(state, '', next);
  else history.replaceState(state, '', next);
}

/** Sets state from a location. Unknown animals and parks are ignored. */
export function applyLocation(loc: { pathname: string; search?: string; hash?: string }): void {
  const s = parseLocation(base, loc.pathname, loc.search ?? '', loc.hash ?? '');
  if (s.home) {
    const rel = loc.pathname.startsWith(joinBase(base)) ? loc.pathname.slice(joinBase(base).length) : '';
    homePath = rel === '' ? '' : regionPath(region.value.slug);
  }
  batch(() => {
    openAnimal.value = s.animal && animalsBySlug.value.has(s.animal) ? s.animal : null;
    selectedPark.value = s.park && parksBySlug.value.has(s.park) ? s.park : null;
    group.value = s.group;
    sort.value = s.sort === 'nearest' && !locationKnown(userLocation.value) ? 'spot' : s.sort;
  });
}

/**
 * Loads the data and the starting location. Called on the server for each page and again in the browser.
 * `opts.base` is for tests; the site uses import.meta.env.BASE_URL.
 */
export function initStore(
  index: StateIndex,
  loc: { pathname: string; search?: string; hash?: string },
  opts: { base?: string; region?: Region } = {},
): void {
  if (opts.base) base = opts.base;
  homePath = undefined;
  batch(() => {
    region.value = opts.region ?? regionFromIndex(index);
    data.value = index;
    query.value = '';
    focusAnimal.value = null;
    userLocation.value = null;
    ui.value = { keySeen: false, locationCard: 'waiting', flagOpen: false, animalsPaused: false };
  });
  applyLocation(loc);
}

/** Browser only: follows Back and Forward, and reads the saved pause setting. Returns a stop function. */
export function startUrlSync(): () => void {
  if (!hasWindow()) return () => {};
  applyLocation(window.location);
  let paused = false;
  try {
    const saved = window.localStorage.getItem(PAUSED_KEY);
    paused = saved === '1' || (saved === null && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  } catch {
    paused = true; // storage blocked: start still
  }
  ui.value = { ...ui.value, animalsPaused: paused };
  const onPop = () => applyLocation(window.location);
  window.addEventListener('popstate', onPop);
  return () => window.removeEventListener('popstate', onPop);
}

// ---------------------------------------------------------------- actions (contract)

type HistoryMark = { mark?: string; depth?: number } | null;

/**
 * Opens an animal and pushes its page URL. Returns false for an unknown slug.
 * `step`: a link inside the panel (a relative) adds a history step, so Back returns to the animal
 * the visitor was reading (final review F9). The entry counts its animal steps, so Close still
 * returns to where the panel was opened.
 */
export function openAnimalBySlug(slug: string, opts: { step?: boolean } = {}): boolean {
  if (!animalsBySlug.value.has(slug)) return false;
  if (openAnimal.value === slug) return true;
  const wasOpen = openAnimal.value !== null;
  openAnimal.value = slug;
  focusAnimal.value = null;
  if (wasOpen && opts.step) {
    const st = (hasWindow() ? history.state : null) as HistoryMark;
    // Came in on an animal's own page (no mark): Close goes to the home page, as before.
    writeUrl('push', st?.mark === HISTORY_MARK ? { mark: HISTORY_MARK, depth: (st.depth ?? 1) + 1 } : null);
  } else if (wasOpen) {
    // Switching animals from the list replaces the entry, so Back and Close return to where the panel was opened.
    writeUrl('replace');
  } else writeUrl('push', { mark: HISTORY_MARK, depth: 1 });
  return true;
}

/** Closes the panel and returns to the previous URL (plan 2.3), past any steps between animals. */
export function closePanel(): void {
  if (openAnimal.value === null) return;
  const st = (hasWindow() ? history.state : null) as HistoryMark;
  const opened = st?.mark === HISTORY_MARK;
  openAnimal.value = null;
  if (opened) history.go(-(st.depth ?? 1));
  else writeUrl('push'); // came in on the animal's page: go to the home page
}

/**
 * Chooses a park. It adds a history step (owner, 6 Dec 2026), so Back returns to the view before the park
 * was chosen; filters, sort and tabs still replace the entry. With the panel open, the step counts as one of
 * the panel's steps, so Close still returns to where the panel was opened.
 */
export function selectPark(slug: string): void {
  if (!parksBySlug.value.has(slug)) return;
  if (selectedPark.value === slug) return;
  selectedPark.value = slug;
  const st = (hasWindow() ? history.state : null) as HistoryMark;
  const inPanel = openAnimal.value !== null && st?.mark === HISTORY_MARK;
  writeUrl('push', inPanel ? { mark: HISTORY_MARK, depth: (st.depth ?? 1) + 1 } : null);
}

export function clearPark(): void {
  selectedPark.value = null;
  writeUrl('replace');
}

export function setGroup(g: Group): void {
  group.value = g;
  writeUrl('replace');
}

/** 'nearest' is ignored until the visitor's location is known. */
export function setSort(s: Sort): void {
  if (s === 'nearest' && !locationKnown(userLocation.value)) return;
  sort.value = s;
  writeUrl('replace');
}

export function setQuery(q: string): void {
  query.value = q;
}

// ---------------------------------------------------------------- small helpers for other areas

export function setUi(patch: Partial<UiState>): void {
  ui.value = { ...ui.value, ...patch };
}

/** Pause or resume the roaming animals and remember the choice in this browser. */
export function setAnimalsPaused(paused: boolean): void {
  setUi({ animalsPaused: paused });
  try {
    window.localStorage.setItem(PAUSED_KEY, paused ? '1' : '0');
  } catch {
    // storage blocked: the setting lasts for this visit only
  }
}

/** Sets the visitor's location. A sort of 'nearest' falls back to 'spot' when the location is lost. */
export function setUserLocation(loc: UserLocation): void {
  batch(() => {
    userLocation.value = loc;
    if (!locationKnown(loc) && sort.value === 'nearest') sort.value = 'spot';
  });
  if (!locationKnown(loc)) writeUrl('replace');
}

export const getAnimal = (slug: string): IndexAnimal | undefined => animalsBySlug.value.get(slug);
export const getPark = (slug: string): IndexPark | undefined => parksBySlug.value.get(slug);
