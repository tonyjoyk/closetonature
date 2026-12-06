// Which roamer species each park may show, and in what order. Everything comes from the published
// data at run time (ROAM-1): no park, count or link is written here. Pure functions, no DOM.
import type { IndexAnimal, IndexPark } from '../../lib/types';

/** A link's status in the published data: `park_status[i]` belongs to `parks[i]`. */
export type LinkStatus = 'confirmed' | 'likely' | 'unconfirmed';

/**
 * Park slugs an animal is linked to in the published data. With `statuses`, only links of those
 * statuses (G7: a state may let animals roam only at confirmed and likely parks, never at one with
 * "no source yet"); a link with no status counts as unconfirmed. Without it, every link, whatever its
 * status. Accepts plain slugs or objects that carry one.
 */
export function linkedParks(animal: Pick<IndexAnimal, 'parks'>, statuses?: readonly LinkStatus[]): string[] {
  const raw = (animal as { parks?: unknown }).parks;
  if (!Array.isArray(raw)) return [];
  const status = (animal as { park_status?: unknown }).park_status;
  const out: string[] = [];
  raw.forEach((p, i) => {
    let slug: string | null = null;
    if (typeof p === 'string') slug = p;
    else if (p && typeof p === 'object') {
      const o = p as { slug?: unknown; park?: unknown };
      slug = typeof o.slug === 'string' ? o.slug : typeof o.park === 'string' ? o.park : null;
    }
    if (!slug) return;
    if (statuses) {
      const s = Array.isArray(status) && typeof status[i] === 'string' ? (status[i] as string) : 'unconfirmed';
      if (!statuses.includes(s as LinkStatus)) return;
    }
    out.push(slug);
  });
  return out;
}

/**
 * For every park, its roamer species, the one to show first at the front (BUD-5).
 *
 * The published data has no "most iconic" rank yet (character study OQ-5), so the order is worked
 * out from the links themselves:
 *   1. A species that lives in fewer parks comes before one that lives in many (the Nilgiri tahr
 *      before the elephant), then the one that is easier to spot, then by name.
 *   2. Parks choose their first species in turn, the park with the most animals first. A park
 *      prefers a species that fewer parks before it have put first, so the state view shows a mix
 *      and not the same animal at every park.
 * The order does not depend on the filter, the zoom or the visit, so a park keeps its animals.
 */
export function speciesByPark(
  animals: readonly IndexAnimal[],
  parks: readonly IndexPark[],
  isRoamer: (slug: string) => boolean,
  statuses?: readonly LinkStatus[],
): Map<string, string[]> {
  const roamers = animals.filter((a) => isRoamer(a.slug));
  const parksOf = new Map<string, string[]>(roamers.map((a) => [a.slug, linkedParks(a, statuses)]));
  const bySlug = new Map(roamers.map((a) => [a.slug, a]));
  const rarity = (slug: string) => parksOf.get(slug)?.length ?? 0;
  const plain = (x: string, y: string) => {
    const a = bySlug.get(x)!;
    const b = bySlug.get(y)!;
    return rarity(x) - rarity(y) || (b.spot ?? 0) - (a.spot ?? 0) || a.name.localeCompare(b.name, 'en');
  };

  const out = new Map<string, string[]>();
  const led = new Map<string, number>();
  const turn = [...parks].sort((x, y) => (y.count ?? 0) - (x.count ?? 0) || x.slug.localeCompare(y.slug, 'en'));
  for (const park of turn) {
    const here = roamers.filter((a) => parksOf.get(a.slug)!.includes(park.slug)).map((a) => a.slug);
    if (here.length === 0) continue;
    here.sort(plain);
    const first = [...here].sort((x, y) => (led.get(x) ?? 0) - (led.get(y) ?? 0) || plain(x, y))[0];
    led.set(first, (led.get(first) ?? 0) + 1);
    out.set(park.slug, [first, ...here.filter((s) => s !== first)]);
  }
  return out;
}
