// Region slice (G6b): the state this page shows. Set once by initStore from the page's prop.
import { signal } from '@preact/signals';
import type { Region } from '../lib/region';
import type { StateIndex } from '../lib/types';

/**
 * A region from the index alone, for unit tests and any caller that has no registry facts: the slug is
 * the state's name in lower case, and the state is its own default.
 */
export function regionFromIndex(index: Pick<StateIndex, 'name'>): Region {
  const slug = index.name.toLowerCase().replace(/[^a-z]+/g, '-');
  return { slug, name: index.name, default: slug, tiles: `tiles/${slug}`, outline: `geo/${slug}-outline.geojson`, view: [0, 0, 0, 0], bounds: [0, 0, 0, 0], minzoom: 6, maxzoom: 11, labels: [], roam: false, states: [{ slug, name: index.name, view: [0, 0, 0, 0] }] };
}

export const region = signal<Region>(regionFromIndex({ name: '' }));
