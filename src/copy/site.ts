// On-screen text for the page shell (rule C-5).
// Areas get their own files: map.ts, list.ts, panel.ts, flag.ts, pages.ts.

export const site = {
  name: 'close to nature',
  /** the state menu in the header (G6b): its unseen lead-in, like the sort menu's "Sort by" */
  stateMenu: 'Choose a state',
  description: (state: string) => `Find the animals that live in ${state}, and learn how to spot them.`,
  /** the description of a page that is not about one state (sources, how we score) */
  descriptionAll: 'Find the animals that live around you, and learn how to spot them.',
  skipToMain: 'Skip to the main content',
  skipToList: 'Skip to the animal list',
  howWeScore: 'How we score',
  sources: 'Sources and licences',
};

export const titles = {
  page: (title: string) => `${title} · Close to Nature`,
  home: (state: string) => `Animals in ${state}`,
  animal: (name: string, state: string) => `${name} in ${state}`,
  howWeScore: 'How we score',
  sources: 'Sources and licences',
  notFound: 'Page not found',
};
