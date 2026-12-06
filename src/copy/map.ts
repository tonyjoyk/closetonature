// On-screen text for the map area (rule C-5). Owned by T08.
// Short, complete sentences. Indian spelling. Every number has a word next to it.

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "About 45 km from you". Under 10 km to the nearest kilometre, then to the nearest 5. */
export function aboutKm(km: number): string {
  const n = km < 10 ? Math.max(1, Math.round(km)) : Math.round(km / 5) * 5;
  return `About ${n} km from you`;
}

export const map = {
  region: (state: string) => `Map of parks in ${state}`,
  group: 'Parks on the map',
  groupHint: 'Use the arrow keys to move between parks. Press Enter to choose a park. Press Esc to leave the map.',
  loading: 'Loading the map',
  failed: 'The map did not load. The animal list still works.',

  /** Accessible name of a pin or dot. It holds the count as shown on the badge (DESIGN.md MAP-1). */
  parkName: (name: string, count: number, km?: number | null) =>
    [name, count === 0 ? '0 animals listed yet' : plural(count, 'animal', 'animals'), km != null ? aboutKm(km).toLowerCase() : '']
      .filter(Boolean)
      .join(', '),
  /** Text on the label beside a pin or dot */
  parkLabel: (name: string, km?: number | null) => (km != null ? `${name} · ${aboutKm(km)}` : name),

  controls: {
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    allOf: (state: string) => `All of ${state}`,
    allOfTip: (state: string) => `Show all of ${state}`,
  },

  empty: {
    text: 'No parks in this part of the map.',
    action: (state: string) => `Show all of ${state}`,
  },

  you: 'You',

  credit: {
    text: 'Map: ESA WorldCover, Mapzen terrain.',
    link: 'Sources',
    linkName: 'Map sources and licences',
  },

  places: {
    karnataka: 'Karnataka',
    tamilNadu: 'Tamil Nadu',
    maharashtra: 'Maharashtra',
    sea: 'Arabian Sea',
  },

  key: {
    button: 'Map key',
    title: 'Map key',
    pin: 'Each pin is a park or sanctuary. The photo shows one of the animals you can see there.',
    count: 'The number is how many animals we list there.',
    dot: 'Small dots are parks too. Zoom in or choose one to see it.',
    ring: 'A dashed ring marks the parks of the animal you are looking at.',
    /** the roaming animals (owner, 6 Dec 2026: they show from the first zoom step in) */
    roam: 'Animals that walk on the map live in a park close by. Zoom in to see them, and choose one to read about it.',
    you: 'The dot with a white ring is you.',
    locationOff: 'Location is off.',
    outside: (state: string) => `You're outside ${state}.`,
    useLocation: 'Use my location',
    done: 'Got it',
  },

  location: {
    title: 'See which parks are near you?',
    body: "We use your location to show the closest parks. We don't store it.",
    use: 'Use my location',
    finding: 'Finding you',
    notNow: 'Not now',
    outside: (state: string) => `You're outside ${state}. We're starting with ${state}, so here is what lives there.`,
    /** the visitor's place is inside another state we have (G6b): one link, no automatic jump */
    inOther: (state: string) => `You are in ${state}.`,
    seeOther: (state: string) => `See animals in ${state}`,
    failed: "We couldn't find your location. The list stays sorted as it was.",
    close: 'Close',
  },
};
