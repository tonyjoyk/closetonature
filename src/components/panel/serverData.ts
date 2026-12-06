// The panel's data on the server (T10). Each animal page is rendered with its panel open, so a shared
// link reads before any script runs (plan 2.3). The records are read at build time only: in the browser
// bundle import.meta.env.SSR is false, the glob is dropped, and the panel fetches each record instead.
// Each state has its own records (data/published/<state>/animals/), because a shared slug has other parks.
import type { PublishedAnimal } from '../../lib/types';

const files: Record<string, PublishedAnimal> = import.meta.env.SSR
  ? import.meta.glob<PublishedAnimal>('../../../data/published/*/animals/*.json', { eager: true, import: 'default' })
  : {};

let byKey: Map<string, PublishedAnimal> | null = null;

/** The published record for a slug in a state, on the server. Always undefined in the browser. */
export function serverDetail(slug: string, state: string): PublishedAnimal | undefined {
  if (!import.meta.env.SSR) return undefined;
  byKey ??= new Map(Object.entries(files).map(([path, a]) => [`${path.split('published/')[1].split('/')[0]}/${a.slug}`, a]));
  return byKey.get(`${state}/${slug}`);
}
