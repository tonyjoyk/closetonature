// On-screen text for the page shell and the T02 placeholders (rule C-5).
// Areas get their own files: map.ts, list.ts, panel.ts, flag.ts, pages.ts.
// Placeholder strings below are replaced as each area is built.

export const site = {
  name: 'close to nature',
  region: 'Kerala',
  description: 'Find the animals that live in Kerala, and learn how to spot them.',
  skipToMain: 'Skip to the main content',
  skipToList: 'Skip to the animal list',
  howWeScore: 'How we score',
  sources: 'Sources and licences',
  demoLine: 'This is a demo. Facts marked Draft are not checked yet.',
  draftLine: 'Draft. Not checked yet.',
};

export const titles = {
  page: (title: string) => `${title} · Close to Nature`,
  home: 'Animals in Kerala',
  animal: (name: string) => `${name} in Kerala`,
  howWeScore: 'How we score',
  sources: 'Sources and licences',
  notFound: 'Page not found',
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const placeholders = {
  map: 'Map',
  panel: 'Animal panel',
  flag: 'Flag for review',
  close: 'Close',
  listHeading: (n: number) => `${plural(n, 'animal', 'animals')} in Kerala`,
  noPhoto: 'No photo yet',
  tileMeta: (group: string, parks: number, draft: boolean) =>
    [group, `Lives in ${plural(parks, 'park', 'parks')}`, draft ? 'Draft' : ''].filter(Boolean).join(' · '),
  groups: { mammals: 'Mammal', birds: 'Bird', reptiles: 'Reptile', amphibians: 'Amphibian' },
};

export const notFound = {
  heading: "We don't have this animal yet.",
  seeAll: 'See all animals',
};

export const sourcesPage = {
  heading: 'Sources and licences',
  factCounts: (draft: number, sourced: number, checked: number) =>
    `Facts so far: ${draft} draft, ${sourced} from a named source, ${checked} checked by a person.`,
};

export const howWeScorePage = {
  heading: 'How we score',
  intro: 'This page will explain the three scores.',
};
