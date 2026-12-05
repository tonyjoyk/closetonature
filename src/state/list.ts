// List slice (T09): the "You looked at" row (CH-19). The store in store.ts stays frozen; this file
// only reads openAnimal and keeps its own small state beside it.
//
// The last five opened animals are kept in this browser's localStorage, most recent first. The row
// shows only on a return visit: when the browser already remembered an animal as the page loaded.
import { effect, signal } from '@preact/signals';
import { getAnimal, openAnimal } from './store';

export const RECENT_KEY = 'ctn.list.recent';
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
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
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
    saved = parseRecent(window.localStorage.getItem(RECENT_KEY));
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
