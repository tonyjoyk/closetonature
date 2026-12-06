// The one place that builds site URLs (build plan 2.3, rule C-4).
// Every link, fetch and asset path in src/ goes through url(). No other file may hold a string that
// starts with "/" and names a site path; scripts/check/no-external.mjs enforces this.

export type Group = 'all' | 'mammals' | 'birds' | 'reptiles' | 'amphibians';
export type Sort = 'spot' | 'name' | 'risk' | 'nearest';

export const GROUPS: readonly Group[] = ['all', 'mammals', 'birds', 'reptiles', 'amphibians'];
export const SORTS: readonly Sort[] = ['spot', 'name', 'risk', 'nearest'];
export const SECTIONS = ['places', 'how-to-spot', 'trend', 'relatives'] as const;
export type Section = (typeof SECTIONS)[number];

/** Home path of a state, relative to the base: "in/<state>/". */
export function regionPath(state: string): string {
  return `in/${state}/`;
}

/** Joins a base such as "/closetonature/" (or "/closetonature") with a relative path. */
export function joinBase(base: string, path = ''): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  const p = path.replace(/^\/+/, '');
  return `${b}${p}`;
}

/** Site URL for a path relative to the base, for example url(regionPath(state)) or url('photos/x-128.webp'). */
export function url(path = ''): string {
  return joinBase(import.meta.env.BASE_URL, path);
}

/** Pretty animal page path, relative to the base. */
export function animalPath(slug: string, state: string): string {
  return `${regionPath(state)}${slug}/`;
}

export function animalUrl(slug: string, state: string): string {
  return url(animalPath(slug, state));
}

/**
 * The panel's record of an animal, relative to the base. The default state keeps the address it had before
 * there were states (data/animals/<slug>.json); another state has its own folder, because a shared slug has
 * other parks there.
 */
export function animalDataPath(slug: string, state: string, defaultState: string): string {
  return state === defaultState ? `data/animals/${slug}.json` : `data/${state}/animals/${slug}.json`;
}

export interface UrlState {
  /** animal slug from the path, or null on a home page */
  animal: string | null;
  /** true if the path is a home page: the base itself or in/<state>/ */
  home: boolean;
  /** the state slug in the path (in/<state>/...), or null at the base */
  state: string | null;
  park: string | null;
  group: Group;
  sort: Sort;
  section: Section | null;
}

/**
 * Reads the parts of a URL the app cares about. `pathname` includes the base.
 * Values are not checked against the data here; the store does that.
 */
export function parseLocation(base: string, pathname: string, search = '', hash = ''): UrlState {
  const b = joinBase(base);
  const rel = pathname.startsWith(b) ? pathname.slice(b.length) : pathname.replace(/^\/+/, '');
  const parts = rel.split('/').filter(Boolean);
  let animal: string | null = null;
  let home = false;
  const state = parts[0] === 'in' && parts.length >= 2 && /^[a-z]+(-[a-z]+)*$/.test(parts[1]) ? parts[1] : null;
  if (parts.length === 0) home = true;
  else if (parts.length === 2 && state) home = true;
  else if (parts.length === 3 && state && /^[a-z0-9-]+$/.test(parts[2])) animal = parts[2];

  const q = new URLSearchParams(search);
  const g = q.get('group') as Group | null;
  const s = q.get('sort') as Sort | null;
  const park = q.get('park');
  const h = hash.replace(/^#/, '') as Section;
  return {
    animal,
    home,
    state,
    park: park && /^[a-z0-9-]+$/.test(park) ? park : null,
    group: g && GROUPS.includes(g) ? g : 'all',
    sort: s && SORTS.includes(s) ? s : 'spot',
    section: SECTIONS.includes(h) ? h : null,
  };
}

/** Builds a URL (with base) from state. Defaults are left out so links stay short. */
export function formatLocation(
  base: string,
  state: { state: string; animal: string | null; park: string | null; group: Group; sort: Sort; homePath?: string },
): string {
  const path = state.animal ? animalPath(state.animal, state.state) : (state.homePath ?? regionPath(state.state));
  const q = new URLSearchParams();
  if (state.park) q.set('park', state.park);
  if (state.group !== 'all') q.set('group', state.group);
  if (state.sort !== 'spot') q.set('sort', state.sort);
  const qs = q.toString();
  return joinBase(base, path) + (qs ? `?${qs}` : '');
}
