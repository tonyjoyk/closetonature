// Which animal's photo each photo pin shows (G7). A pure function, no DOM: unit tests in tests/unit/pin-photos.test.ts.
//
// Before G7 every pin showed its park's top-ranked animal, so neighbouring pins often showed one photo
// (on Kerala's first view several peafowl; on Goa's two langurs). Now the parks go in the map's own rank
// order (most animals first); each park takes its highest-ranked animal whose photo no pin before it has
// taken; a park whose animals are all taken keeps its top-ranked one. An open or hovered animal on its own
// parks still wins over this (MapPane), and the pin's name and count do not change.

/** The least an animal needs for the choice: its slug and its photo. */
export interface PinAnimal {
  slug: string;
  photo?: { s128: string } | null;
}

/** Two animals with the same picture count as one photo; an animal with no photo is its own. */
const photoKey = (a: PinAnimal): string => a.photo?.s128 ?? `slug:${a.slug}`;

/**
 * @param pins    the parks shown as photo pins, in the map's rank order (most animals first)
 * @param ranked  every park's animals in the current filter, best first (the order of `rankedAt`)
 * @returns       the animal for each pin; a park with no animal is left out
 */
export function choosePinAnimals<A extends PinAnimal>(pins: readonly string[], ranked: ReadonlyMap<string, readonly A[]>): Map<string, A> {
  const taken = new Set<string>();
  const out = new Map<string, A>();
  for (const park of pins) {
    const list = ranked.get(park);
    if (!list || list.length === 0 || out.has(park)) continue;
    const pick = list.find((a) => !taken.has(photoKey(a))) ?? list[0];
    taken.add(photoKey(pick));
    out.set(park, pick);
  }
  return out;
}
