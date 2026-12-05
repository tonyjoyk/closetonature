// On-screen text for the animal panel (rule C-5). Owned by T10.
// Short, complete sentences in everyday words. No em dashes, no exclamation marks. Indian spelling.

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Score words (CH-20, CH-27, LR-S6, LR-S7). Used by src/lib/scores.ts, and by the list for tiles. */
export const scoreWords = {
  spot: {
    easy: 'Easy to spot',
    good: 'Good chance',
    hard: 'Hard to spot',
    'very-hard': 'Very hard to spot',
    none: 'No score yet',
  },
  risk: {
    LC: 'Low risk',
    NT: 'Near threatened',
    VU: 'Vulnerable',
    EN: 'Endangered',
    CR: 'Critically endangered',
    EW: 'Extinct in the wild',
    DD: 'Not assessed yet',
    NE: 'Not assessed yet',
    none: 'Not assessed yet',
  },
  trend: {
    rising: 'Rising',
    stable: 'Stable',
    falling: 'Falling',
    none: 'No trend yet',
  },
  trendScope: {
    worldwide: 'Worldwide',
    india: 'Across India',
  },
  outOfTen: (n: number) => `${n} out of 10`,
};

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const panelText = {
  region: 'Animal details',
  close: 'Close',
  closeGlyph: '✕',
  newTab: '(opens in a new tab)',
  loading: 'Loading this animal.',
  loadFailed: 'We could not load this animal. Please try again.',
  tryAgain: 'Try again',

  // Top of the panel (CH-26)
  photoCredit: (author: string, licence: string) => `Photo: ${author}, ${licence}`,
  photoAlt: (name: string) => `A ${name.toLowerCase()} in the wild`,
  noPhoto: 'No photo yet',
  morePhotos: 'More photos on Wikipedia',
  nameOnWikipedia: (name: string) => `${name} on Wikipedia`,
  copyLink: 'Copy link',
  linkCopied: 'Link copied.',
  copyFailed: 'We could not copy the link. You can copy it from the address bar.',
  moreActions: 'More actions',
  menu: {
    copyLink: 'Copy link',
    flag: 'Flag for review',
    sources: 'View sources',
  },

  // Section bar (CH-25)
  sectionsLabel: 'Sections',
  sections: {
    overview: 'Overview',
    places: 'Where',
    'how-to-spot': 'How to spot',
    trend: 'Trend',
    relatives: 'Relatives',
  },

  draft: 'Draft',
};

/** The three score cards (CH-27). Each (i) opens on click or Enter. */
export const scoreCards = {
  spot: {
    label: 'Chance of spotting',
    how: '(how?)',
    howLabel: 'How to spot it',
    infoLabel: 'About the chance of spotting',
    infoTitle: 'How we work out this score',
    info: [
      'This is our estimate. In this demo, an editor gave each animal a score from 1 to 10, based on how often visitors see it in its parks.',
      'It is not a promise. Wild animals move around, so you may not see one even on a good day.',
    ],
  },
  risk: {
    label: 'Risk of extinction',
    infoLabel: 'About the risk of extinction',
    infoTitle: 'What this means',
    info: [
      'This is the risk to the animal, not a danger to you. It comes from the IUCN Red List, the worldwide list of animals at risk.',
      'Each Red List group gets one number: Low risk 1, Near threatened 3, Vulnerable 5, Endangered 7, Critically endangered 9. A higher number means closer to dying out in the wild.',
    ],
    note: 'IUCN Red List, worldwide',
    draftNote: 'Our draft, not read from the Red List yet',
  },
  trend: {
    label: 'Population trend',
    infoLabel: 'About the population trend',
    infoTitle: 'Whose trend this is',
    info: [
      'This says whether the number of these animals is going up, staying the same or going down.',
      'The line under the word says whose trend it is: worldwide or across India. We do not have counts for Kerala yet, so there is no number and no chart.',
    ],
  },
  howWeScore: 'How we score',
};

/** Best chance line (CH-28). */
export const bestChance = {
  label: 'Best chance:',
  line: (park: string, months: string, time: string | null) => `${park}, ${months}${time ? `, ${time}` : ''}.`,
  allYear: 'all year',
  showOnMap: 'Show on map',
  showParkOnMap: (park: string) => ` (${park})`,
};

/** Months as words: "November to April", "June and August", "all year". */
export const monthWords = {
  range: (from: string, to: string) => `${from} to ${to}`,
  list: (items: string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`),
};

/**
 * Where in Kerala (CH-30, LR-S7). Each park says how sure we are, by the evidence ladder (owner, 5 Dec 2026):
 * confirmed links name their source with its year, likely links say "Probably here, not yet confirmed",
 * and links with no evidence yet say "Park not confirmed yet".
 */
export const places = {
  heading: 'Where in Kerala',
  intro: (n: number) => `Lives in ${plural(n, 'park', 'parks')} in Kerala.`,
  bestChance: 'Best chance',
  showOnMap: 'Show on map',
  showParkOnMap: (park: string) => ` (${park})`,
  /** before the first source of a confirmed link: a report or paper is "listed in", records are "recorded on" */
  listedIn: 'Listed in ',
  recordedOn: 'Recorded on ',
  /** between the two sources that confirm a link together */
  andThen: ', and ',
  andListedIn: 'listed in ',
  andRecordedOn: 'recorded on ',
  likely: 'Probably here, not yet confirmed.',
  basedOn: 'Based on ',
  unconfirmed: 'Park not confirmed yet.',
  /** after the source's name: its year, or what the records are */
  sourceYear: (year: number) => `, ${year}`,
  communityRecords: (people: number, since: number | null) => `, by ${plural(people, 'person', 'people')}${since ? ` since ${since}` : ''}`,
  gbifRecords: (records: number, since: number | null) => `, ${plural(records, 'record', 'records')} near the park${since ? ` since ${since}` : ''}`,
  end: '.',
  howWeConfirm: 'How we confirm a park',
};

/** How to spot it (CH-31). */
export const howToSpot = {
  heading: 'How to spot it',
  none: 'We have not written how to spot this animal yet.',
  waysHeading: 'Ways to see it',
  waysIntro: 'Visits with a guide or the Forest Department are listed first.',
  checkOpen: 'Check the park is open',
  checkOpenLabel: (park: string) => `Check the park is open, ${park}`,
  riskLabel: 'Riskier way to see it',
};

/** Population trend (CH-32, LR-S7). A sentence, never a number or a chart in the demo. */
export const trendSection = {
  heading: 'Population trend',
  lead: {
    rising: { worldwide: 'Rising worldwide.', india: 'Rising across India.' },
    stable: { worldwide: 'Stable worldwide.', india: 'Stable across India.' },
    falling: { worldwide: 'Falling worldwide.', india: 'Falling across India.' },
  },
  scope: {
    worldwide: 'This is the trend for the whole species, in every country where it lives.',
    india: 'This is the trend across India.',
  },
  noChart: 'We do not have counts for Kerala yet, so there is no chart.',
  noneLead: 'No trend yet.',
  none: 'We do not know yet whether numbers are going up or down.',
};

/** Favourite food (CH-34), relatives and places (CH-33). */
export const more = {
  foodHeading: 'Favourite food',
  relativesHeading: 'Close relatives',
  relativesHint: 'Names with an arrow are in this guide. Open one to read about it.',
  openRelative: (name: string) => `Open ${name}`,
  notInKerala: 'Not in Kerala',
  alsoHeading: 'Also found in',
};

/** The footer (plan 2.4, LR-S8). */
export const footer = {
  sources: (names: string[], date: string | null) => `Sources: ${monthWords.list(names)}.${date ? ` Read on ${date}.` : ''}`,
  noSources: 'No fact on this page comes from a named source yet.',
  draft: 'Draft. Not checked yet.',
  draftMore: 'Facts marked Draft were written for this demo from general knowledge. Nobody has checked them yet.',
  checked: (date: string, name: string) => `Checked ${date} by ${name}.`,
  sourcesLink: 'Sources and licences',
  flag: 'Spotted a mistake? Flag it for review.',
};

/** "5 Dec 2026", the same on the server and in the browser. */
export const formatDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
};
