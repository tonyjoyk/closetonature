// List slice (T09): the "You looked at" row (CH-19). The store in store.ts stays frozen; this file
// only reads openAnimal and keeps its own small state beside it.
//
// The last five opened animals are kept in this browser's localStorage, most recent first. The row
// shows only on a return visit: when the browser already remembered an animal as the page loaded.
import { computed, effect, signal } from '@preact/signals';
import { distanceKm } from '../lib/geo';
import type { IndexAnimal } from '../lib/types';
import { stateKey } from '../lib/region';
import type { Sort } from '../lib/url';
import { region } from './region';
import { getAnimal, getPark, group, openAnimal, query, queryScores, selectedPark, sort, userLocation, visibleAnimals } from './store';

/** The default state's key; every other state has its own (`ctn.list.recent.<state>`, G6b), so each row is that state's. */
export const RECENT_KEY = 'ctn.list.recent';
const recentKey = () => stateKey(RECENT_KEY, region.peek());
export const RECENT_MAX = 5;

/** Slugs of recently opened animals, most recent first. Empty on the server. */
export const recentAnimals = signal<string[]>([]);
/** True once the browser has shown that this is a return visit. */
export const returnVisit = signal(false);

/** Puts a slug at the front, without repeats, and keeps the first five. Pure, for tests. */
export function addRecent(list: readonly string[], slug: string, max = RECENT_MAX): string[] {
  return [slug, ...list.filter((s) => s !== slug)].slice(0, max);
}

/** Reads the saved list. Anything that is not a list of slugs is ignored. */
export function parseRecent(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter((s): s is string => typeof s === 'string' && /^[a-z0-9-]+$/.test(s)).slice(0, RECENT_MAX);
  } catch {
    return [];
  }
}

function save(list: string[]): void {
  try {
    window.localStorage.setItem(recentKey(), JSON.stringify(list));
  } catch {
    // storage blocked: the row lasts for this visit only
  }
}

/**
 * Browser only. Reads the saved list, then records every animal the visitor opens.
 * Returns a stop function. Call once, after the store has its data.
 */
export function startRecent(): () => void {
  if (typeof window === 'undefined') return () => {};
  let saved: string[] = [];
  try {
    saved = parseRecent(window.localStorage.getItem(recentKey()));
  } catch {
    saved = [];
  }
  // Animals no longer in the data are dropped.
  saved = saved.filter((s) => getAnimal(s));
  recentAnimals.value = saved;
  returnVisit.value = saved.length > 0;
  return effect(() => {
    const slug = openAnimal.value;
    if (!slug || recentAnimals.peek()[0] === slug) return;
    const next = addRecent(recentAnimals.peek(), slug);
    recentAnimals.value = next;
    save(next);
  });
}

// ---------------------------------------------------------------- two tiers ("More to spot")
//
// The more-animals plan (docs/research/2026-12-05-more-animals/README.md, section 3). In the default view
// (all groups, the default sort, no search, no park) the featured animals come first, as before, and the
// light "More to spot" animals follow under their own heading. With a group, another sort, a search or a
// park, both tiers merge into one sorted list, featured first on ties. The store's sort stays as it was;
// this slice only adds the tie rule and the kind chips.

/** The small second row of filter chips, shown only when reptiles or amphibians are chosen. */
export const KIND_CHIPS = {
  reptiles: ['snakes', 'lizards', 'turtles'],
  amphibians: ['frogs', 'toads'],
} as const;
export type KindChip = (typeof KIND_CHIPS)[keyof typeof KIND_CHIPS][number];
type KindGroup = keyof typeof KIND_CHIPS;
const hasKinds = (g: string): g is KindGroup => g in KIND_CHIPS;

/** The chosen kind; 'all' when none. Not in the URL. */
export const kind = signal<KindChip | 'all'>('all');
export function setKind(k: KindChip | 'all'): void {
  kind.value = k;
}

/** The kind in force: only a kind of the chosen group counts. */
export const activeKind = computed<KindChip | 'all'>(() => {
  const g = group.value;
  const k = kind.value;
  return k !== 'all' && hasKinds(g) && (KIND_CHIPS[g] as readonly string[]).includes(k) ? k : 'all';
});

/** True when the list shows the featured animals and the "More to spot" section apart. */
export const tiersApart = computed(
  () => group.value === 'all' && sort.value === 'spot' && !query.value.trim() && !selectedPark.value,
);

const TIER_RANK: Record<IndexAnimal['tier'], number> = { featured: 0, more: 1 };
const byName = (x: IndexAnimal, y: IndexAnimal) => x.name.localeCompare(y.name, 'en');
const desc = (x: number | null, y: number | null) => (y ?? -1) - (x ?? -1);

/**
 * Sorts as the store does, with one more rule: on a tie, a featured animal comes before a light one.
 * Pure, for tests. `distance` is used for the nearest sort only. `score`: with a search, the best
 * matches first (walkthrough item 5).
 */
export function sortWithTiers(list: readonly IndexAnimal[], s: Sort, distance?: (a: IndexAnimal) => number, score?: (a: IndexAnimal) => number): IndexAnimal[] {
  const key = (x: IndexAnimal, y: IndexAnimal): number => {
    if (score) {
      const d = score(y) - score(x);
      if (d) return d;
    }
    if (s === 'name') return byName(x, y);
    if (s === 'risk') return desc(x.risk.number, y.risk.number);
    if (s === 'nearest' && distance) {
      const d = distance(x) - distance(y);
      return Number.isNaN(d) ? 0 : d;
    }
    return desc(x.spot, y.spot);
  };
  return [...list].sort((x, y) => key(x, y) || TIER_RANK[x.tier] - TIER_RANK[y.tier] || byName(x, y));
}

function nearestKm(a: IndexAnimal, loc: { lon: number; lat: number }): number {
  let best = Infinity;
  for (const slug of a.parks) {
    const p = getPark(slug);
    if (p) best = Math.min(best, distanceKm(loc, p));
  }
  return best;
}

/** The visible animals with the kind filter and the tie rule applied. */
export const listAnimals = computed<IndexAnimal[]>(() => {
  const k = activeKind.value;
  const loc = userLocation.value;
  const filtered = visibleAnimals.value.filter((a) => k === 'all' || a.sub === k);
  const distance = typeof loc === 'object' && loc !== null ? (a: IndexAnimal) => nearestKm(a, loc) : undefined;
  const scores = queryScores.value;
  return sortWithTiers(filtered, sort.value, distance, scores ? (a) => scores.get(a.slug) ?? 0 : undefined);
});

/** Counts per kind chip, within the park, the search and the chosen group. */
export const kindCounts = computed<Partial<Record<KindChip, number>>>(() => {
  const g = group.value;
  if (!hasKinds(g)) return {};
  const c: Partial<Record<KindChip, number>> = {};
  for (const k of KIND_CHIPS[g]) c[k] = 0;
  for (const a of visibleAnimals.value) if (a.sub && a.sub in c) c[a.sub as KindChip]! += 1;
  return c;
});
