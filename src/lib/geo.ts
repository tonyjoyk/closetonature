// Geography helpers (T08 owns this file and may add to it).
// The store calls distanceKm(); keep its signature.

const EARTH_RADIUS_KM = 6371;

export interface LonLat {
  lon: number;
  lat: number;
}

/** Great-circle distance in kilometres between two points in longitude and latitude. */
export function distanceKm(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** [west, south, east, north] */
export type Bbox = [number, number, number, number];

/** Kerala's own extent: the "All of Kerala" view and the first view. */
export const KERALA_VIEW: Bbox = [74.86, 8.29, 77.42, 12.8];

/** Text on the map that is not a park: neighbours and the sea (plan 2.5). */
export const PLACE_LABELS = [
  { id: 'karnataka', kind: 'region', lon: 75.95, lat: 12.62 },
  { id: 'tamilNadu', kind: 'region', lon: 77.62, lat: 10.95 },
  { id: 'sea', kind: 'sea', lon: 75.05, lat: 9.75 },
] as const;

/** Smallest box around the points, or null for none. */
export function bboxOf(points: readonly LonLat[]): Bbox | null {
  if (points.length === 0) return null;
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const p of points) {
    w = Math.min(w, p.lon);
    e = Math.max(e, p.lon);
    s = Math.min(s, p.lat);
    n = Math.max(n, p.lat);
  }
  return [w, s, e, n];
}

/**
 * Web Mercator pixel position at a MapLibre zoom (512 px world at zoom 0).
 * Used by the unit tests and anywhere a projection is needed without a map.
 */
export function mercatorPx(p: LonLat, zoom: number): { x: number; y: number } {
  const size = 512 * 2 ** zoom;
  const x = ((p.lon + 180) / 360) * size;
  const sin = Math.sin((p.lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size;
  return { x, y };
}

/** Even-odd test for one polygon ring list (first ring outer, the rest holes). */
function inPolygon(lon: number, lat: number, rings: readonly (readonly (readonly number[])[])[]): boolean {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

type Geometry = { type: 'Polygon'; coordinates: number[][][] } | { type: 'MultiPolygon'; coordinates: number[][][][] } | { type: string; coordinates?: unknown };

/** True if the point is inside a Polygon or MultiPolygon geometry. */
export function inGeometry(p: LonLat, g: Geometry): boolean {
  if (g.type === 'Polygon') return inPolygon(p.lon, p.lat, g.coordinates as number[][][]);
  if (g.type === 'MultiPolygon') return (g.coordinates as number[][][][]).some((poly) => inPolygon(p.lon, p.lat, poly));
  return false;
}
