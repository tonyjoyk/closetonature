// The state a page shows (G6b). The page builds it at build time (loadRegion in published.ts) and passes it
// to the island as a prop; the store keeps it in `region` (src/state/region.ts). Nothing reads a global.
import type { Bbox } from './geo';

export interface PlaceLabel {
  /** key of the words in copy/map.ts, places */
  id: string;
  kind: 'region' | 'sea';
  lon: number;
  lat: number;
}

export interface Region {
  slug: string;
  name: string;
  /** slug of the registry's default state: the base address shows it, and it keeps the old storage keys */
  default: string;
  /** tile folder under public/, such as "tiles/goa" */
  tiles: string;
  /** outline file under public/, such as "geo/goa-outline.geojson" */
  outline: string;
  /** the state itself: the first view and the "All of" view */
  view: Bbox;
  /** the tiles' bounds: the map cannot pan past them */
  bounds: Bbox;
  /** tile zoom range (MapLibre zoom is tile zoom minus 1) */
  minzoom: number;
  maxzoom: number;
  labels: PlaceLabel[];
  /** roaming animals on this state's map */
  roam: boolean;
  /** the park links a roaming animal may stand at, by status (G7); absent: every link */
  roamLinks?: readonly ('confirmed' | 'likely' | 'unconfirmed')[];
  /** every state, in registry order, for the state menu and the location card */
  states: { slug: string; name: string; view: Bbox }[];
}

/** Kerala's tiles start at tile zoom 6; every zoom rule written for it moves up by this much in a state with deeper tiles. */
export const zoomShift = (r: Pick<Region, 'minzoom'>): number => r.minzoom - 6;

/** A storage key that belongs to one state. The default state keeps the key it had before there were states. */
export const stateKey = (key: string, r: Pick<Region, 'slug' | 'default'>): string => (r.slug === r.default ? key : `${key}.${r.slug}`);

/** The state whose own box holds the point, other than the one shown; null if none. */
export function otherStateAt(r: Pick<Region, 'slug' | 'states'>, p: { lon: number; lat: number }): { slug: string; name: string } | null {
  for (const s of r.states) {
    if (s.slug === r.slug) continue;
    const [w, so, e, n] = s.view;
    if (p.lon >= w && p.lon <= e && p.lat >= so && p.lat <= n) return { slug: s.slug, name: s.name };
  }
  return null;
}
