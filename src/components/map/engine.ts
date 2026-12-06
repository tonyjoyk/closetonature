// The MapLibre part of the map (plan 2.5). Loaded by dynamic import from MapPane, so MapLibre is never
// in the first script chunk. One raster source and one line layer; no glyphs, sprites or vector
// tiles, so nothing is fetched from another host. Everything on top (pins, dots, labels) is DOM.
import * as maplibregl from 'maplibre-gl';
import type { LngLatBoundsLike, Map as MapLibreMap, PointLike } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { bboxOf, type Bbox, type LonLat } from '../../lib/geo';
import { zoomShift, type Region } from '../../lib/region';
import { url } from '../../lib/url';

/** Each state's tiles/meta.json (bounds, zoom range, tile size), by tile folder. */
const metas = import.meta.glob<{ bounds: number[]; minzoom: number; maxzoom: number; tileSize: number }>('../../../public/tiles/*/meta.json', {
  eager: true,
  import: 'default',
});
const metaFor = (r: Region) => {
  const m = Object.entries(metas).find(([p]) => p.endsWith(`public/${r.tiles}/meta.json`))?.[1];
  return m ?? { bounds: r.bounds, minzoom: r.minzoom, maxzoom: r.maxzoom, tileSize: 256 };
};

// MapLibre counts zoom in 512 px tiles. Our tiles are 256 px. Kerala's run from tile zoom 6 to 11, so
// MapLibre zoom 5 to 10 shows them at full size and 11 is one level of overzoom (scripts/tiles/README.md).
// A state with deeper tiles (Goa: 8 to 13) moves every zoom up by the difference (zoomShift).
/** Zoom range of a state's map: half a step below its first tile zoom, up to one step of overzoom. */
export const zoomLimits = (r: Region): [number, number] => {
  const m = metaFor(r);
  return [m.minzoom - 0.5, m.maxzoom];
};
/** Zoom for one park. Labels show on every pin from park zoom (MapPane). */
export const parkZoom = (r: Region): number => 8.6 + zoomShift(r);
/** Padding when fitting parks: room for a pin above its point, a label beside it, and the controls
 * at the bottom right (zoom buttons and "All of" the state). */
const FIT_PAD = { top: 76, bottom: 56, left: 64, right: 150 };

export interface Mark {
  el: HTMLElement;
  remove(): void;
}

export interface Engine {
  map: MapLibreMap;
  roamLayer: HTMLElement;
  addMark(p: LonLat, anchor: 'bottom' | 'center', offset?: [number, number], className?: string): Mark;
  project(p: LonLat): { x: number; y: number };
  zoom(): number;
  zoomBy(delta: number, animate: boolean): void;
  fitState(animate: boolean): void;
  fitParks(points: LonLat[], animate: boolean, maxZoom?: number): void;
  showPark(p: LonLat, animate: boolean): void;
  resize(): void;
  destroy(): void;
}

/** True if this browser can draw WebGL. */
export function canDrawWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const bounds = (b: Bbox): LngLatBoundsLike => [
  [b[0], b[1]],
  [b[2], b[3]],
];

/** Makes the map. Resolves once the style is in, rejects if WebGL or the map fails. */
export function createEngine(container: HTMLElement, opts: { motionMs: () => number; region: Region }): Promise<Engine> {
  if (!canDrawWebGL()) return Promise.reject(new Error('WebGL is not available'));
  maplibregl.setWorkerUrl(workerUrl);
  const r = opts.region;
  const meta = metaFor(r);
  const tileBounds = meta.bounds as Bbox;
  const view = r.view;
  const [minZoom, maxZoom] = zoomLimits(r);
  const PARK_ZOOM = parkZoom(r);
  // Tile URLs must be absolute for the worker. The base path comes from url() (rule C-4).
  const tiles = `${location.origin}${url(`${r.tiles}/`)}{z}/{x}/{y}.webp`;
  // Colours come from the tokens (DESIGN.md DS-1).
  const css = getComputedStyle(container);
  const paper = css.getPropertyValue('--paper').trim() || 'white';
  const ink = css.getPropertyValue('--ink').trim() || 'black';

  return new Promise((resolve, reject) => {
    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: {
          version: 8,
          sources: {
            base: { type: 'raster', tiles: [tiles], tileSize: meta.tileSize, minzoom: meta.minzoom, maxzoom: meta.maxzoom, bounds: tileBounds },
            outline: { type: 'geojson', data: `${location.origin}${url(r.outline)}` },
          },
          layers: [
            { id: 'paper', type: 'background', paint: { 'background-color': paper } },
            { id: 'base', type: 'raster', source: 'base', paint: { 'raster-fade-duration': 0 } },
            // Only the border with neighbouring land: the tiles' own coast is finer than the outline's.
            {
              id: 'border',
              type: 'line',
              source: 'outline',
              filter: ['==', ['get', 'part'], 'land-border'],
              paint: { 'line-color': ink, 'line-width': 1.1 },
            },
          ],
        },
        bounds: bounds(view),
        fitBoundsOptions: { padding: 14 },
        maxBounds: bounds(tileBounds),
        minZoom,
        maxZoom,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        keyboard: false, // the map group has its own arrow keys (plan 2.8)
        renderWorldCopies: false,
        fadeDuration: 0,
      });
    } catch (e) {
      reject(e);
      return;
    }
    map.touchZoomRotate.disableRotation();

    // The canvas is not a Tab stop and not a second region: the park buttons carry the map's meaning.
    const canvas = map.getCanvas();
    canvas.setAttribute('tabindex', '-1');
    canvas.removeAttribute('role');
    canvas.removeAttribute('aria-label');
    canvas.setAttribute('aria-hidden', 'true');

    // A clean place for the roaming animals' canvas: after the map canvas, before every marker (plan 2.6).
    const roamLayer = document.createElement('div');
    roamLayer.className = 'map-roam-layer';
    roamLayer.setAttribute('aria-hidden', 'true');
    canvas.after(roamLayer);

    let settled = false;
    map.on('error', (e) => {
      if (!settled && /webgl/i.test(String(e.error?.message ?? ''))) {
        settled = true;
        map.remove();
        reject(e.error);
      }
    });

    const duration = () => opts.motionMs();
    const engine: Engine = {
      map,
      roamLayer,
      addMark(p, anchor, offset = [0, 0], className) {
        const el = document.createElement('div');
        if (className) el.className = className;
        const m = new maplibregl.Marker({ element: el, anchor, offset }).setLngLat([p.lon, p.lat]).addTo(map);
        return { el, remove: () => m.remove() };
      },
      project(p) {
        const pt = map.project([p.lon, p.lat]);
        return { x: pt.x, y: pt.y };
      },
      zoom: () => map.getZoom(),
      zoomBy(delta, animate) {
        map.easeTo({ zoom: map.getZoom() + delta, duration: animate ? duration() : 0 });
      },
      fitState(animate) {
        map.fitBounds(bounds(view), { padding: 14, duration: animate ? duration() : 0 });
      },
      fitParks(points, animate, maxZoom = PARK_ZOOM) {
        const b = bboxOf(points);
        if (!b) return;
        const c = map.getContainer();
        const pad = { ...FIT_PAD };
        // A narrow pane (panel open) keeps less padding on the left.
        if (c.clientWidth < 520) pad.left = 40;
        const cam = map.cameraForBounds(bounds(b), { padding: pad, maxZoom });
        if (!cam) return;
        map.easeTo({ ...cam, duration: animate ? duration() : 0 });
      },
      showPark(p, animate) {
        const zoom = Math.max(map.getZoom(), PARK_ZOOM);
        // Lift the point a little so the pin above it sits in the middle of the pane.
        map.easeTo({ center: [p.lon, p.lat], zoom, offset: [0, 24] as PointLike, duration: animate ? duration() : 0 });
      },
      resize: () => map.resize(),
      destroy: () => map.remove(),
    };

    map.once('load', () => {
      if (settled) return;
      settled = true;
      resolve(engine);
    });
  });
}
