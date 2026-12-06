// On-screen text for the list area and the header search (rule C-5). Owned by T09.
// Words follow ux-audit CH-2, CH-3, CH-17 to CH-20, CH-23 and CH-38.
import type { AnimalGroup, IndexAnimal } from '../lib/types';
import type { Group, Sort } from '../lib/url';
import { riskWord, spotBand, spotWord } from '../lib/scores';

type RiskCategory = IndexAnimal['risk']['category'];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Singular and plural of each group, in lower case for sentences. */
const nouns: Record<Group, [string, string]> = {
  all: ['animal', 'animals'],
  mammals: ['mammal', 'mammals'],
  birds: ['bird', 'birds'],
  reptiles: ['reptile', 'reptiles'],
  amphibians: ['amphibian', 'amphibians'],
};
/** Kinds within a group, for the second row of chips (reptiles and amphibians). */
type Kind = 'snakes' | 'lizards' | 'turtles' | 'frogs' | 'toads';
const kindNouns: Record<Kind, [string, string]> = {
  snakes: ['snake', 'snakes'],
  lizards: ['lizard', 'lizards'],
  turtles: ['turtle or tortoise', 'turtles and tortoises'],
  frogs: ['frog', 'frogs'],
  toads: ['toad', 'toads'],
};
const count = (n: number, g: Group, kind: Kind | 'all' = 'all') =>
  kind === 'all' ? plural(n, nouns[g][0], nouns[g][1]) : plural(n, kindNouns[kind][0], kindNouns[kind][1]);
const quoted = (q: string) => `"${q.trim()}"`;

export const list = {
  /** the list heading, by scope (CH-17); the list follows the park, the group and the search (LR-S17) */
  heading: (state: string, n: number, g: Group, park: string | null, query: string, kind: Kind | 'all' = 'all') => {
    const where = park ? `at ${park}` : query.trim() ? '' : `in ${state}`;
    const match = query.trim() ? `match ${quoted(query)}` : '';
    return [count(n, g, kind), where, match].filter(Boolean).join(' ');
  },

  /**
   * The second part of the list (more-animals plan, section 3): animals with a short entry. A real
   * heading, with its count in words.
   */
  moreHeading: 'More to spot',
  moreCount: (n: number) => plural(n, 'animal', 'animals'),
  moreIntro: 'Shorter entries: a photo, where each one lives and what to look for.',
  /** a light tile whose sightings are blurred and no source names a park yet */
  noParkYet: 'No park source yet',
  /** the last line of a tile for an animal of the estuaries, the coast or the sea with no park */
  placeShort: { 'estuary-river': 'Estuaries and rivers', coast: 'Coast', sea: 'Sea' } as Record<'estuary-river' | 'coast' | 'sea', string>,

  /** the small second row of chips, shown only for reptiles and amphibians */
  kindsLabel: 'Show a kind',
  allKinds: (g: 'reptiles' | 'amphibians') => `All ${nouns[g][1]}`,
  kinds: { snakes: 'Snakes', lizards: 'Lizards', turtles: 'Turtles and tortoises', frogs: 'Frogs', toads: 'Toads' } satisfies Record<Kind, string>,
  clearKind: (kindName: string) => `${kindName}. Show all kinds`,
  /** "viper" on a light tile reads "Viper" */
  kindWord: (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1),
  /**
   * Names of the scope chips. Each starts with the chip's visible text (WCAG 2.5.3), then says what
   * pressing it does.
   */
  clearPark: (shortName: string, state: string) => `${shortName}. Show all of ${state}`,
  clearSearch: (q: string) => `${quoted(q)}. Clear the search`,
  /** visible text of the search chip */
  searchChip: (q: string) => quoted(q),
  clearGroup: (groupName: string) => `${groupName}. Show all groups`,

  groupsLabel: 'Show a group',
  groups: { all: 'All', mammals: 'Mammals', birds: 'Birds', reptiles: 'Reptiles', amphibians: 'Amphibians' } satisfies Record<Group, string>,

  sortLabel: 'Sort by',
  sorts: {
    spot: 'Easiest to spot',
    name: 'Name, A to Z',
    risk: 'Most at risk first',
    nearest: 'Nearest to you',
  } satisfies Record<Sort, string>,
  /** shorter words for the 240 px sidebar */
  sortsShort: { spot: 'Easiest', name: 'A to Z', risk: 'Most at risk', nearest: 'Nearest' } satisfies Record<Sort, string>,

  tilesLabel: 'Animals',
  noPhoto: 'No photo yet',
  draft: 'Draft',
  /**
   * The line above the tiles. While every animal is a draft, it says so once and the tiles carry no tag
   * (copy review, "How much Draft is on a screen"). When checking starts, the drafts get a tag again.
   */
  demoLine: (allDraft: boolean) =>
    allDraft ? 'This is a demo. Every animal here is a draft. Nobody has checked the facts yet.' : 'This is a demo. Facts marked Draft are not checked yet.',
  /** The tile on the whole state's list, calmer (owner, 6 Dec 2026): only the park count. The status is said for a chosen park. */
  parkCount: (parks: number) => plural(parks, 'park', 'parks'),
  /** With a park chosen, the tile says how sure we are for that park, in the panel's words. */
  here: {
    confirmed: 'Here: confirmed',
    likely: 'Here: probably',
    unconfirmed: 'Here: no source yet',
  },
  /** under the name of a venomous snake (owner, 6 Dec 2026) */
  venomous: 'Venomous',
  /** CH-20: tile words come from the one source the panel uses (src/lib/scores.ts, words in copy/panel.ts). */
  spotWord: (spot: number | null) => (spotBand(spot) ? spotWord(spot) : null),
  /** A tile has no label, so a held category names what is being checked. */
  riskWord: (category: RiskCategory, held = false) => (held ? 'Risk being checked' : riskWord(category)),
  tileWords: (spot: number | null, category: RiskCategory, held = false) =>
    [list.spotWord(spot), list.riskWord(category, held)].filter(Boolean).join(' · '),
  /** A light tile: the kind word for snakes and frogs (it helps scanning), then the risk word. No spotting score. */
  lightWords: (kind: string | null, category: RiskCategory, held = false) =>
    [kind ? list.kindWord(kind) : null, list.riskWord(category, held)].filter(Boolean).join(' · '),

  /** CH-5: one line at the top of the list when the visitor's place is outside the state */
  outside: (state: string) => `You're outside ${state}. We're starting with ${state}, so here is what lives there.`,
  /** CH-19: the return-visit row */
  recentHeading: 'You looked at',

  /** CH-38 and S12: nothing to show */
  emptySearch: (q: string) => `We couldn't find ${quoted(q)}.`,
  emptySearchHint: 'Try a shorter word, or browse by group.',
  /** a park's name found a park (walkthrough item 5): never "We couldn't find" above the park it found */
  emptySearchIsPark: (q: string, n: number) => `${quoted(q)} is the name of ${n === 1 ? 'a park' : 'some parks'}. Choose one to see its animals.`,
  emptySearchOrGroup: 'Or browse by group.',
  emptyGroupAtPark: (g: AnimalGroup, park: string) => `No ${nouns[g][1]} at ${park}.`,
  emptyGroupAtParkHint: (g: AnimalGroup, state: string) => `See every ${nouns[g][0]} in ${state}.`,
  emptyGroupSearch: (g: AnimalGroup, q: string) => `No ${nouns[g][1]} match ${quoted(q)}.`,
  emptyGroup: (g: AnimalGroup, state: string) => `No ${nouns[g][1]} in ${state} yet.`,
  emptyAll: 'No animals to show yet.',
  emptyPark: (park: string) => `No animals at ${park} yet.`,
  emptyParkHint: 'We have not linked any animals to this park yet.',
  showAllOf: (state: string) => `Show all of ${state}`,
  showAllGroups: 'Show all groups',
};

export const search = {
  placeholder: 'Search animals or parks',
  label: 'Search animals or parks',
  animals: 'Animals',
  parks: 'Parks',
  noAnimals: (q: string) => `No animals match ${quoted(q)}`,
  noParks: (q: string) => `No parks match ${quoted(q)}`,
  parkCount: (n: number) => plural(n, 'animal', 'animals'),
  /** read by screen readers as the results change */
  resultsStatus: (animals: number, parks: number) =>
    animals + parks === 0
      ? 'No matches.'
      : `${plural(animals, 'animal', 'animals')} and ${plural(parks, 'park', 'parks')} match. Use the up and down arrows to choose.`,
};
