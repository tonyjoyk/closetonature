// The panel's data on the server (T10). Each animal page is rendered with its panel open, so a shared
// link reads before any script runs (plan 2.3). The records are read at build time only: in the browser
// bundle import.meta.env.SSR is false, the glob is dropped, and the panel fetches each record instead.
import type { PublishedAnimal } from '../../lib/types';

const files: Record<string, PublishedAnimal> = import.meta.env.SSR
  ? import.meta.glob<PublishedAnimal>('../../../data/published/animals/*.json', { eager: true, import: 'default' })
  : {};

let bySlug: Map<string, PublishedAnimal> | null = null;

/** The published record for a slug, on the server. Always undefined in the browser. */
export function serverDetail(slug: string): PublishedAnimal | undefined {
  if (!import.meta.env.SSR) return undefined;
  bySlug ??= new Map(Object.values(files).map((a) => [a.slug, a]));
  return bySlug.get(slug);
}
