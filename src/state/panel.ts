// Panel slice (plan 2.8: new state goes in a slice file beside the store). Owned by T10.
// Holds the full published record of each animal the visitor opens. The index in the store has
// only what the list and map need; the panel's data is fetched from the state's records (animalDataPath in src/lib/url.ts).
import { signal } from '@preact/signals';
import type { PublishedAnimal } from '../lib/types';
import { animalDataPath, url } from '../lib/url';
import { region } from './region';

export type DetailState = { status: 'ready'; animal: PublishedAnimal } | { status: 'loading' } | { status: 'error' };

/** Loaded animals and requests in flight, by slug. */
export const details = signal<Record<string, DetailState>>({});

/** id of the element that holds the open animal's record in the page, so hydration needs no request. */
export const EMBED_ID = 'panel-data';

function put(slug: string, state: DetailState): void {
  details.value = { ...details.value, [slug]: state };
}

/** Adds a record that is already at hand (from the page, or on the server). */
export function primeDetail(animal: PublishedAnimal): void {
  if (details.peek()[animal.slug]?.status !== 'ready') put(animal.slug, { status: 'ready', animal });
}

/** Reads the record the server wrote into the page for this slug, if it is there. Browser only. */
export function readEmbedded(slug: string): PublishedAnimal | null {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById(EMBED_ID);
  if (!el || el.getAttribute('data-slug') !== slug) return null;
  try {
    const a = JSON.parse(el.textContent ?? '') as PublishedAnimal;
    return a && a.slug === slug ? a : null;
  } catch {
    return null;
  }
}

/** Fetches an animal's record once. A failed request can be tried again. */
export async function loadDetail(slug: string): Promise<void> {
  const now = details.peek()[slug];
  if (now && now.status !== 'error') return;
  const embedded = readEmbedded(slug);
  if (embedded) {
    primeDetail(embedded);
    return;
  }
  put(slug, { status: 'loading' });
  try {
    const r = region.peek();
    const res = await fetch(url(animalDataPath(slug, r.slug, r.default)));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const animal = (await res.json()) as PublishedAnimal;
    if (animal.slug !== slug) throw new Error('Wrong animal');
    put(slug, { status: 'ready', animal });
  } catch {
    put(slug, { status: 'error' });
  }
}
