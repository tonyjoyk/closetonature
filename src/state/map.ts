// Map slice (T08; plan 2.8: new state goes in a slice file beside the store).
// The store keeps ui.keySeen, ui.locationCard and userLocation; this file adds what only the map needs,
// and the two small things other areas may read: mapHandle (for the roaming animals, T13) and
// parkCounts / easiestAt (the numbers and photos on the pins).
import { computed, signal } from '@preact/signals';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { inGeometry } from '../lib/geo';
import { otherStateAt } from '../lib/region';
import type { IndexAnimal } from '../lib/types';
import { url } from '../lib/url';
import { region } from './region';
import { data, group, setSort, setUi, setUserLocation, ui } from './store';

export const KEY_SEEN_KEY = 'ctn.map.keySeen';

export type MapStatus = 'loading' | 'ready' | 'failed';
export const mapStatus = signal<MapStatus>('loading');

/** The map key card is open. */
export const keyOpen = signal(false);
/** The key opened by itself on this visit (first visit, CH-7). */
export const keyAutoOpened = signal(false);
/** A location request is in flight. */
export const locating = signal(false);
/** What the location card says after a request that did not give a place in the state shown. */
export const locationNote = signal<null | 'outside' | 'other' | 'failed'>(null);
/** The other state the visitor is in, when the location card says "You are in <State>." (G6b item 7). */
export const locationOther = signal<{ slug: string; name: string } | null>(null);

/**
 * For the roaming animals (plan 2.6, task T13). Set once the map has loaded, null before and after.
 * `roamLayer` is an empty element between the map's canvas and the markers: put the roam canvas in it.
 * `obstacles()` gives the boxes of every pin, dot, label, control and card, in map pane pixels (BUD-7).
 */
export interface MapHandle {
  map: MapLibreMap;
  roamLayer: HTMLElement;
  obstacles: () => DOMRect[];
}
export const mapHandle = signal<MapHandle | null>(null);

// ---------------------------------------------------------------- numbers on the pins

const groupAnimals = computed<IndexAnimal[]>(() => {
  const g = group.value;
  return (data.value?.animals ?? []).filter((a) => g === 'all' || a.group === g);
});

/** Animals per park in the current group filter (the number on the badge). */
export const parkCounts = computed<Map<string, number>>(() => {
  const m = new Map<string, number>((data.value?.parks ?? []).map((p) => [p.slug, 0]));
  for (const a of groupAnimals.value) for (const p of a.parks) m.set(p, (m.get(p) ?? 0) + 1);
  return m;
});

/**
 * Order of the animals at a park: the easiest to see first; on a tie, a featured animal (full guide)
 * before a light one, then the name.
 */
export function easierFirst(a: IndexAnimal, b: IndexAnimal): number {
  return (b.spot ?? 0) - (a.spot ?? 0) || (a.tier !== b.tier ? (a.tier === 'featured' ? -1 : b.tier === 'featured' ? 1 : 0) : 0) || a.name.localeCompare(b.name, 'en');
}

/** Each park's animals in the current filter, easiest to see first (the candidates for its pin photo, G7). */
export const rankedAt = computed<Map<string, IndexAnimal[]>>(() => {
  const m = new Map<string, IndexAnimal[]>();
  for (const a of groupAnimals.value) {
    for (const p of a.parks) {
      const list = m.get(p);
      if (list) list.push(a);
      else m.set(p, [a]);
    }
  }
  for (const list of m.values()) list.sort(easierFirst);
  return m;
});

/** The easiest animal to see at each park in the current filter (CH-8): the first of `rankedAt`. */
export const easiestAt = computed<Map<string, IndexAnimal>>(() => {
  const m = new Map<string, IndexAnimal>();
  for (const [p, list] of rankedAt.value) m.set(p, list[0]);
  return m;
});

// ---------------------------------------------------------------- map key, remembered in this browser

export function readKeySeen(): boolean {
  try {
    return window.localStorage.getItem(KEY_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

/** Closes the key. The first close is remembered, so the key does not open by itself again. */
export function closeKey(): void {
  if (!keyOpen.peek()) return;
  keyOpen.value = false;
  if (!ui.peek().keySeen) {
    setUi({ keySeen: true });
    try {
      window.localStorage.setItem(KEY_SEEN_KEY, '1');
    } catch {
      // storage blocked: the key opens again on the next visit
    }
  }
}

// ---------------------------------------------------------------- location (CH-4, CH-5)

let outline: { file: string; data: Promise<unknown> } | null = null;
function loadOutline(): Promise<{ features: { properties?: { part?: string }; geometry: { type: string; coordinates?: unknown } }[] } | null> {
  const file = region.peek().outline;
  if (outline?.file !== file) {
    outline = {
      file,
      data: fetch(url(file))
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    };
  }
  return outline.data as Promise<never>;
}

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) reject({ code: 2 });
    else navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  });
}

/**
 * Asks the browser for the visitor's place once. Inside the state shown, the list can sort by the nearest park.
 * Inside another state we have, the card says so and offers that state's page; it never jumps there by itself.
 * The place stays in memory for this visit only. It is never stored and never sent.
 */
export async function requestLocation(): Promise<void> {
  if (locating.peek()) return;
  locating.value = true;
  locationNote.value = null;
  locationOther.value = null;
  try {
    const [pos, geo] = await Promise.all([currentPosition(), loadOutline()]);
    const here = { lon: pos.coords.longitude, lat: pos.coords.latitude };
    const state = geo?.features.find((f) => f.properties?.part === 'state');
    // Without the outline, fall back to the state's own box, a little wider.
    const [w, s, e, n] = region.peek().view;
    const inside = state ? inGeometry(here, state.geometry) : here.lon > w - 0.05 && here.lon < e + 0.05 && here.lat > s - 0.05 && here.lat < n + 0.05;
    if (inside) {
      setUserLocation(here);
      setSort('nearest');
      setUi({ locationCard: 'done' });
    } else {
      setUserLocation('outside');
      const other = otherStateAt(region.peek(), here);
      locationOther.value = other;
      locationNote.value = other ? 'other' : 'outside';
    }
  } catch (e) {
    const denied = (e as { code?: number })?.code === 1;
    setUserLocation('denied');
    if (denied) setUi({ locationCard: 'done' });
    else locationNote.value = 'failed';
  } finally {
    locating.value = false;
  }
}

/** "Not now", or Close after a note: the card does not come back this visit. */
export function dismissLocationCard(): void {
  locationNote.value = null;
  setUi({ locationCard: 'done' });
}
