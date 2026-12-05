// Map slice (T08; plan 2.8: new state goes in a slice file beside the store).
// The store keeps ui.keySeen, ui.locationCard and userLocation; this file adds what only the map needs,
// and the two small things other areas may read: mapHandle (for the roaming animals, T13) and
// parkCounts / easiestAt (the numbers and photos on the pins).
import { computed, signal } from '@preact/signals';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { inGeometry } from '../lib/geo';
import type { IndexAnimal } from '../lib/types';
import { url } from '../lib/url';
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
/** What the location card says after a request that did not give a place in Kerala. */
export const locationNote = signal<null | 'outside' | 'failed'>(null);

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

/** The easiest animal to see at each park in the current filter (the photo on the pin, CH-8). */
export const easiestAt = computed<Map<string, IndexAnimal>>(() => {
  const m = new Map<string, IndexAnimal>();
  for (const a of groupAnimals.value) {
    for (const p of a.parks) {
      const best = m.get(p);
      // On a tie, a featured animal (full guide) wins over a light one, then the name decides.
      const tie = (a.spot ?? 0) === (best?.spot ?? 0);
      const tierFirst = best && tie && a.tier !== best.tier ? a.tier === 'featured' : null;
      if (!best || (a.spot ?? 0) > (best.spot ?? 0) || tierFirst === true || (tie && tierFirst === null && a.name.localeCompare(best.name, 'en') < 0)) m.set(p, a);
    }
  }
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

let outline: Promise<unknown> | null = null;
function loadOutline(): Promise<{ features: { properties?: { part?: string }; geometry: { type: string; coordinates?: unknown } }[] } | null> {
  outline ??= fetch(url('geo/kerala-outline.geojson'))
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return outline as Promise<never>;
}

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) reject({ code: 2 });
    else navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  });
}

/**
 * Asks the browser for the visitor's place once. Inside Kerala, the list can sort by the nearest park.
 * The place stays in memory for this visit only. It is never stored and never sent.
 */
export async function requestLocation(): Promise<void> {
  if (locating.peek()) return;
  locating.value = true;
  locationNote.value = null;
  try {
    const [pos, geo] = await Promise.all([currentPosition(), loadOutline()]);
    const here = { lon: pos.coords.longitude, lat: pos.coords.latitude };
    const state = geo?.features.find((f) => f.properties?.part === 'state');
    // Without the outline, fall back to a generous box around the state.
    const inside = state ? inGeometry(here, state.geometry) : here.lon > 74.8 && here.lon < 77.5 && here.lat > 8.2 && here.lat < 12.85;
    if (inside) {
      setUserLocation(here);
      setSort('nearest');
      setUi({ locationCard: 'done' });
    } else {
      setUserLocation('outside');
      locationNote.value = 'outside';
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
