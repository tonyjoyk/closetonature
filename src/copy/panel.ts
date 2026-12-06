// On-screen text for the animal panel (rule C-5). Owned by T10.
// Short, complete sentences in everyday words. No em dashes, no exclamation marks. Indian spelling.

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Score words (CH-20, CH-27, LR-S6, LR-S7). Used by src/lib/scores.ts, and by the list for tiles. */
export const scoreWords = {
  spot: {
    easy: 'Easy to spot',
    good: 'Fairly easy to spot',
    hard: 'Hard to spot',
    'very-hard': 'Very hard to spot',
    none: 'No score yet',
    held: 'Being checked',
  },
  risk: {
    LC: 'Not threatened',
    NT: 'Near threatened',
    VU: 'Vulnerable',
    EN: 'Endangered',
    CR: 'Critically endangered',
    EW: 'Extinct in the wild',
    DD: 'Not assessed yet',
    NE: 'Not assessed yet',
    /** no category found on Wikidata or iNaturalist: a statement about our sources, not about the Red List (review F4) */
    none: 'No risk category yet',
    held: 'Being checked',
  },
  trend: {
    rising: 'Rising',
    stable: 'Stable',
    falling: 'Falling',
    none: 'No trend yet',
    held: 'Being checked',
  },
  trendScope: {
    worldwide: 'Worldwide',
    india: 'Across India',
  },
  outOfTen: (n: number) => `${n} out of 10`,
  /** the quiet line under "Being checked": why a disputed fact is hidden (copy review M2) */
  heldNote: {
    spot: 'Our two estimates disagree.',
    risk: 'The category we found may not fit this animal.',
    trend: 'Our sources disagree.',
  },
};

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const panelText = {
  region: 'Animal details',
  close: 'Close',
  closeGlyph: '✕',
  newTab: '(opens in a new tab)',
  loading: 'Loading this animal.',
  tryAgain: 'Try again',

  // Top of the panel (CH-26)
  photoCredit: (author: string, licence: string) => `Photo: ${author}, ${licence}`,
  /** the short credit (author name and licence, already joined); the full credit is on the Sources page */
  photoCreditShort: (credit: string) => `Photo: ${credit}`,
  photoAlt: (name: string) => name,
  /** under the name of a venomous snake: one word, a fact, no advice (owner, 6 Dec 2026) */
  venomous: 'Venomous',
  noPhoto: 'No photo yet',
  morePhotos: 'More photos on Wikipedia',
  nameOnWikipedia: (name: string) => `${name} on Wikipedia`,
  copyLink: 'Copy link',
  linkCopied: 'Link copied.',
  copyFailed: "We couldn't copy the link. You can copy it from the address bar.",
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
    'look-for': 'Look for',
  },

  draft: 'Draft',
  /**
   * The one Draft line of the panel (copy review, "How much Draft is on a screen"): a tag in the sticky
   * section bar that opens a note. The tag's name starts with its visible word (WCAG 2.5.3).
   */
  draftStatus: {
    /** the visible word; the arrow says it opens, like the sort menu */
    tag: 'Draft ▾',
    label: 'Draft, not checked yet. What this means',
    title: 'Draft, not checked yet',
    lead: 'Facts marked Draft were written for this demo from general knowledge. Nobody has checked them yet.',
    draftParts: (parts: string[]) => `Draft on this page: ${monthWords.list(parts)}.`,
    sourcedParts: (parts: string[]) => `Read from a named source: ${monthWords.list(parts)}.`,
    places: (state: string) => `Where in ${state}: each park says how sure we are.`,
    venomous: 'Venomous is a fact about the animal, not advice. Like the others, it is a draft from general knowledge.',
    parts: {
      name: 'the name',
      photo: 'the photo',
      spotting: 'chance of spotting',
      risk: 'risk of extinction',
      trend: 'population trend',
      best_chance: 'best chance',
      how_to_spot: 'how to spot it',
      ways_to_see: 'ways to look for it',
      favourite_food: 'favourite food',
      relatives: 'close relatives',
      also_found_in: 'also found in',
      look_for: 'what to look for',
      venomous: 'the word Venomous',
    },
  },
};

/** The three score cards (CH-27). Each (i) opens on click or Enter. */
export const scoreCards = {
  spot: {
    label: 'Chance of spotting',
    how: '(how to spot it)',
    howLabel: 'How to spot it',
    infoLabel: 'About the chance of spotting',
    infoTitle: 'How we work out this score',
    info: [
      'This is our estimate. In this demo, an editor gave each animal a score from 1 to 10. It is a guess at how often visitors see the animal. Nobody has checked it yet.',
      'It is not a promise. Wild animals move around, so you may not see one even on a good day.',
    ],
  },
  risk: {
    label: 'Risk of extinction',
    infoLabel: 'About the risk of extinction',
    infoTitle: 'What this means',
    info: [
      'This is the risk to the animal, not a danger to you. It comes from the IUCN Red List, the worldwide list of animals at risk.',
      'Each Red List group gets one number: Not threatened 1, Near threatened 3, Vulnerable 5, Endangered 7, Critically endangered 9. A higher number means closer to dying out in the wild.',
    ],
    note: 'IUCN Red List, worldwide',
    draftNote: 'Our draft, not read from the Red List yet',
  },
  trend: {
    label: 'Population trend',
    infoLabel: 'About the population trend',
    infoTitle: 'Whose trend this is',
    info: (state: string) => [
      'This says whether the number of these animals is going up, staying the same or going down.',
      `The line under the word says whose trend it is: worldwide or across India. We don't have counts for ${state} yet, so there is no number and no chart.`,
    ],
  },
  howWeScore: 'How we score',
};

/** Best chance line (CH-28). */
export const bestChance = {
  label: 'Best chance:',
  /** "Mangalavanam. All year, around dusk." (copy review M13) */
  line: (park: string, months: string, time: string | null) => {
    const when = `${months}${time ? `, ${time}` : ''}`;
    return `${park}. ${when.charAt(0).toUpperCase()}${when.slice(1)}.`;
  },
  /** after the line, when the park itself is not confirmed by a source (copy review M8) */
  likely: 'This park is probably right, but not confirmed yet.',
  unconfirmed: 'We have no source for this park yet.',
  /** "Periyar." when we have no months for it */
  parkOnly: (park: string) => `${park}.`,
  /** no park with a source: we never name a park with none (owner, 6 Dec 2026) */
  none: 'No best park yet.',
  noneMore: 'No source names a park for it so far.',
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
 * confirmed links name their source with its year, likely links say "Probably here, not confirmed yet",
 * and links with no evidence yet say "No source for this park yet" (copy review C4, M7).
 */
export const places = {
  heading: (state: string) => `Where in ${state}`,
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
  likely: 'Probably here, not confirmed yet.',
  basedOn: 'Based on ',
  /** a likely row: the ladder needs two independent sources to confirm, and this park has one (decision 5) */
  basedOnOne: 'Based on one source only: ',
  /** the park the visitor chose on the map comes first and says so */
  chosen: 'Your chosen park',
  unconfirmed: 'No source for this park yet.',
  /** after the source's name: its year, or what the records are */
  sourceYear: (year: number) => `, ${year}`,
  communityRecords: (people: number, since: number | null) => `, by ${plural(people, 'person', 'people')}${since ? ` since ${since}` : ''}`,
  /** the park's counting distance comes from the data (review F3); without it, "near the park" */
  gbifRecords: (records: number, since: number | null, radiusKm: number | null) =>
    `, ${plural(records, 'record', 'records')} ${radiusKm ? `within ${radiusKm} km of` : 'near'} the park${since ? ` since ${since}` : ''}`,
  /**
   * eBird (step E1): the recent checklists at the park's own hotspots. Alone and confirmed: "Recorded here. On 39
   * of the 68 most recent eBird checklists at the park's hotspots, by 26 observers, 2019 to 2026." Likely:
   * "... Based on one source only: on 3 of the 40 most recent eBird checklists ...". Park level only.
   */
  ebirdHere: 'Recorded here. On ',
  ebirdOn: 'on ',
  ebirdCount: (records: number, sampled: number) => `${records} of the ${sampled} most recent `,
  ebirdTail: (observers: number, from: number | null, until: number | null) =>
    ` checklists at the park's hotspots, by ${plural(observers, 'observer', 'observers')}${
      from && until ? (from === until ? `, in ${from}` : `, ${from} to ${until}`) : ''
    }`,
  end: '.',
  howWeConfirm: 'How we confirm a park',
  /** a light entry with no park link: sightings are blurred and no source names a park yet */
  noPark: (state: string) => `Lives in ${state}. No source names a park for it yet.`,
  /**
   * An animal of the estuaries, the coast or the sea (owner's Goa decision 1): where it lives, in words,
   * before any parks. With no park, the line also says no sanctuary is named for it.
   */
  place: (place: 'estuary-river' | 'coast' | 'sea', state: string, parks: boolean) => {
    const where = {
      'estuary-river': `Found in ${state}'s estuaries and rivers.`,
      coast: `Found along ${state}'s coast.`,
      sea: `Found in the sea off ${state}.`,
    }[place];
    return parks ? where : `${where} No sanctuary is named for it yet.`;
  },
};

/** A light entry, "More to spot" (more-animals plan, section 3). */
export const lightEntry = {
  shortEntry: (state: string) => `This is a short entry: where it lives in ${state} and what to look for.`,
  lookForHeading: 'What to look for',
  readMore: 'Read more on Wikipedia',
};

/** How to spot it (CH-31). */
export const howToSpot = {
  heading: 'How to spot it',
  none: 'We have not written how to spot this animal yet.',
  waysHeading: 'Ways to look for it',
  waysIntro: 'Visits with a guide or the Forest Department are listed first.',
  /** under the heading when the rows are drafts (review F10) */
  waysDraft: 'Draft, not checked yet: ideas from general knowledge, not from a source.',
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
  noChart: (state: string) => `We don't have counts for ${state} yet, so there is no chart.`,
  noneLead: 'No trend yet.',
  none: "We don't know yet whether numbers are going up or down.",
  heldLead: 'Being checked.',
  held: 'Our sources disagree about this trend, so we show none until a person checks it.',
};

/** Favourite food (CH-34), relatives and places (CH-33). */
export const more = {
  foodHeading: 'Favourite food',
  relativesHeading: 'Close relatives',
  relativesHint: 'Names with an arrow are in this guide. Open one to read about it.',
  openRelative: (name: string) => `Open ${name}`,
  notIn: (state: string) => `Not in ${state}`,
  alsoHeading: 'Also found in',
};

/** The footer (plan 2.4, LR-S8). */
export const footer = {
  sources: (names: string[], date: string | null) => `Sources: ${monthWords.list(names)}.${date ? ` Read on ${date}.` : ''}`,
  noSources: 'No fact on this page comes from a named source yet.',
  draft: 'Draft, not checked yet.',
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
