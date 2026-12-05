// On-screen text for the page shell (rule C-5).
// Areas get their own files: map.ts, list.ts, panel.ts, flag.ts, pages.ts.

export const site = {
  name: 'close to nature',
  region: 'Kerala',
  description: 'Find the animals that live in Kerala, and learn how to spot them.',
  skipToMain: 'Skip to the main content',
  skipToList: 'Skip to the animal list',
  howWeScore: 'How we score',
  sources: 'Sources and licences',
};

export const titles = {
  page: (title: string) => `${title} · Close to Nature`,
  home: 'Animals in Kerala',
  animal: (name: string) => `${name} in Kerala`,
  howWeScore: 'How we score',
  sources: 'Sources and licences',
  notFound: 'Page not found',
};
