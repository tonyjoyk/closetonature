// On-screen text for the static pages, the states and the phone note (rule C-5). Owned by T11.
import { scoreWords } from './panel';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const listWords = (items: string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** Each state's outline: who made it and its licence, by state slug. */
const boundaries: Record<string, { source: string; licence: string }> = {
  kerala: { source: 'geoBoundaries, from the DataMeet India community', licence: 'CC BY' },
  goa: { source: 'geoBoundaries gbOpen India, from the DataMeet India community', licence: 'CC BY 2.5 India' },
  other: { source: 'geoBoundaries, from the DataMeet India community', licence: 'CC BY' },
};

export const phone = {
  heading: 'Best on a bigger screen',
  body: 'The map needs a bigger screen. You can read about this animal below. Open this link on a laptop to see where to find it.',
  bodyHome: 'The map needs a bigger screen. You can browse the animals below. Open this link on a laptop to see where to find them.',
  copy: 'Copy link',
  copied: 'Link copied.',
  copyFailed: 'Select the link and copy it:',
  linkLabel: 'Link to this page',
};

export const states = {
  listLoading: 'Loading the animals.',
  listError: { heading: "We couldn't load the animals.", body: 'Please check your connection and try again.' },
  panelLoading: 'Loading this animal.',
  panelError: { heading: "We couldn't load this animal.", body: 'Please check your connection and try again.' },
  retry: 'Try again',
};

export const notFound = {
  heading: "We don't have this animal yet.",
  body: (total: number) => `It may have a different name here. Try searching, or look through all ${plural(total, 'animal', 'animals')}.`,
  searchLabel: 'Search animals',
  searchPlaceholder: 'Search animals',
  results: (n: number) => (n === 0 ? 'No animal matches that. Try another name.' : `${plural(n, 'animal matches', 'animals match')}.`),
  seeAll: 'See all animals',
};

export const pageShell = {
  back: '← Back to the map',
};

export const howWeScore = {
  heading: 'How we score animals',
  intro: 'Every animal has two scores and a trend. Each one has a word next to it. Here is what goes into each and where the data comes from.',
  demoNote: 'This is a demo. Facts marked Draft are not checked yet, and that includes the scores.',
  spotting: {
    heading: 'Chance of spotting',
    lead: 'This is our best guess at how likely you are to see the animal on a visit. It is not a promise.',
    demo: "In this demo, the score is an editor's estimate from 1 to 10. It is marked Draft on every animal.",
    laterLead: 'Later we want to work it out from:',
    later: [
      'How often people report seeing it in the state',
      'How easy it is to see: size, shyness, day or night',
      'How easy its parks are to visit',
      'Whether it is around all year',
    ],
    // Same bands as spotBand() in src/lib/scores.ts, with the same words.
    bands: `${scoreWords.spot.easy} 8 to 10 · ${scoreWords.spot.good} 5 to 7 · ${scoreWords.spot.hard} 3 to 4 · ${scoreWords.spot['very-hard']} 1 to 2`,
  },
  risk: {
    heading: 'Risk of extinction',
    lead: 'This is how close the animal is to dying out worldwide. It comes from the IUCN Red List category, which we read from Wikidata or, for a few animals, from iNaturalist. Each category has one number.',
    rows: [
      [scoreWords.risk.LC, '1'],
      ['Near threatened', '3'],
      ['Vulnerable', '5'],
      ['Endangered', '7'],
      ['Critically endangered', '9'],
      ['Extinct in the wild', '10'],
    ] as const,
    unknown: 'If the Red List has not assessed the animal, or has too little data, we say "Not assessed yet" and show no number.',
    noCategory: 'If we have not found a category for the animal yet, we say "No risk category yet" and show no number. It may still have one.',
    held: 'If the category we found may not fit the animal, we say "Being checked" and show no number until a person checks it. The king cobra is an example: in 2024 the king cobras of the Western Ghats were named a species of their own, and the category we found is for the older, wider species.',
    note: '"Risk" is about the animal, not about danger to you.',
  },
  trend: {
    heading: 'Population trend',
    lead: 'This says whether the number of animals is going up or down. We show a direction, and whose trend it is: worldwide or across India.',
    rows: [
      ['Rising', 'More animals than before.'],
      ['Stable', 'About the same as before.'],
      ['Falling', 'Fewer animals than before.'],
    ] as const,
    unknown: 'If we do not know, we say "No trend yet". The directions you see are drafts until a person checks them. We show no number until we have real counts.',
    held: 'If our sources disagree, we say "Being checked" and show no direction until a person checks it.',
  },
  parks: {
    heading: 'Where each animal lives',
    lead: 'We show where an animal lives by park only. We never show a more exact place. Each park on an animal says how sure we are.',
    labels: [
      [
        'Listed in a source, Recorded on a source, or Recorded here',
        'An official report or a study names the animal in this park, or several people have recorded it there. Two weaker sources that agree also count. We name each source and its year.',
      ],
      [
        'Probably here, not confirmed yet',
        'A few people have recorded the animal near this park, or one report points to it, such as a report on the wider forest around it. That is not enough on its own. Each park says what the evidence is.',
      ],
      ['No source for this park yet', 'We have not found a source that names the animal in this park. It is on our draft list, so we show it with this label.'],
    ] as const,
    about: 'These labels are about our sources. "Probably here" does not mean the animal is rare there.',
    /** smallest and largest counting distance, read from the parks in the data */
    gbif: (smallestKm: string, largestKm: string) =>
      `GBIF is a worldwide database of wildlife records. We count records within a set distance of each park, from ${smallestKm} km for the smallest parks to ${largestKm} km for the largest. So a record we count may lie outside the park.`,
    /** eBird (step E1): the rule in plain words; counts come from the data */
    ebird: (usual: number) =>
      `For birds we also use eBird, an online database of bird checklists. For each park we read recent checklists, usually the ${usual} most recent, at the eBird hotspots named for that park, within the park's counting distance or 3 km for the smallest parks. A bird on 5 or more of them, from 3 or more people, in the last 10 years, counts as recorded here. Fewer counts as one weaker source. A bird only on a hotspot's long-term list does not count. Many GBIF records come from eBird and iNaturalist, so the three count as one source together, never as two.`,
    note: 'Records with hidden or rough locations never count. If a source says the animal is not in a park, we leave that park out.',
    checked: 'A research pass matched the sources to the parks. A person has not checked the matches yet. We opened every source on 5 Dec 2026.',
    sourcesLink: 'The sources we use for parks',
  },
  footer: "Each animal lists its sources at the bottom of its panel. If something looks wrong, choose Flag for review from the ⋯ menu on the animal and we'll look at it.",
  sourcesLink: 'Sources and licences',
};

export const sources = {
  heading: 'Sources and licences',
  intro: 'Where each piece of information comes from, and what licence it is under. Everything on this site is a demo.',
  countsHeading: 'How much has been checked',
  counts: (draft: number, sourced: number, checked: number) =>
    `Facts so far: ${draft} draft, ${sourced} from a named source, ${checked} checked by a person.`,
  countsExplain: [
    ['Draft', 'Written from general knowledge. Nobody has checked it. It carries a Draft tag.'],
    ['From a named source', 'Read automatically from the source named on this page, on the date shown.'],
    ['Checked', 'A named person compared it with a source. It says who and when.'],
  ] as const,
  tableHeading: 'Where the information comes from',
  columns: { what: 'What', source: 'Source', licence: 'Licence', date: 'Fetched' },
  notFetched: 'Not fetched yet',
  draftDate: 'Draft',
  rows: {
    names: { what: 'Names and Wikipedia links', source: 'Wikidata' },
    risk: { what: 'Risk of extinction', source: 'IUCN Red List category, which we read from Wikidata or, for a few animals, from iNaturalist. We keep no IUCN files.' },
    places: {
      what: 'Where animals live',
      source: 'Our own draft lists of parks, compared with the evidence sources listed below. A person has not checked the matches yet.',
      licence: 'Our own text, CC BY 4.0. Each source keeps its own licence.',
    },
    guides: {
      what: 'Chance of spotting, trend, best time and how to spot',
      source: 'Written by the project from general knowledge',
      licence: 'Our own text, CC BY 4.0',
    },
    photos: { what: 'Photos', source: 'Wikimedia Commons and iNaturalist, one per animal. Credits are listed below.', licence: 'CC0, public domain, CC BY or CC BY-SA, shown with each photo' },
    map: {
      what: 'Map',
      source: 'ESA WorldCover land cover and Terrain Tiles elevation. Credits are listed below.',
      licence: 'CC BY 4.0 for WorldCover; attribution required for the elevation data',
    },
    /** one row per state: its outline's credit differs (Goa's is CC BY 2.5 India, states/goa/README.md) */
    boundary: (state: string, slug: string) => ({ what: `${state} boundary`, ...(boundaries[slug] ?? boundaries.other) }),
  },
  /** the state's own part of the page: its name as a heading */
  stateHeading: (state: string) => state,
  evidenceHeading: 'Evidence for parks',
  evidenceIntro: (confirmed: number, likely: number, unconfirmed: number) =>
    `These sources tell us which parks an animal lives in. So far, ${plural(confirmed, 'animal and park pair is', 'animal and park pairs are')} confirmed, ${plural(likely, 'is', 'are')} probable and ${plural(unconfirmed, 'has', 'have')} no source yet. GBIF is a worldwide database of wildlife records.`,
  evidenceColumns: { source: 'Source', publisher: 'Who made it', licence: 'Licence', links: 'Pairs it backs' },
  evidenceLinks: (n: number) => plural(n, 'animal and park pair', 'animal and park pairs'),
  evidenceChecked: (date: string) => `We opened every source on ${date}.`,
  /** eBird, per state (step E1): what we took and the date read, then eBird's own credit line */
  ebirdTook: (date: string) =>
    `eBird: we took counts only. For each park, how many of the most recent checklists at the park's own eBird hotspots include each bird, and how many people made them. We keep no checklist and no person's name. The only places we keep are the names and positions of those public hotspots, so anyone can see which ones we counted. Read on ${date}.`,
  ebirdCredit: (date: string) =>
    `eBird. An online database of bird distribution and abundance. eBird, Cornell Lab of Ornithology, Ithaca, New York. Available: https://www.ebird.org. (Accessed: ${date}).`,
  howWeConfirm: 'How we confirm a park',
  mapHeading: 'Map credits',
  mapCredits: [
    '© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0.',
    'Elevation: Terrain Tiles (Mapzen, AWS Open Data), with SRTM and GMTED2010 from the U.S. Geological Survey and ETOPO1 from NOAA.',
  ],
  /** one line per state, after the two lines above */
  mapBoundary: (state: string, slug: string) =>
    `${state} boundary: geoBoundaries (William & Mary geoLab), from DataMeet India community and the Election Commission of India, ${(boundaries[slug] ?? boundaries.other).licence}.`,
  mapChanged: (states: string[]) => `We changed the data: we drew it as a relief map and faded the land outside ${listWords(states)}.`,
  photoHeading: 'Photo credits',
  photoIntro: "The photo in each animal's panel and on its pin. We made each photo smaller. Tiles and pins show part of it.",
  photoNone: (animals: number) =>
    animals === 0 ? 'There are no animals yet.' : `No animal has a photo yet. ${plural(animals, 'animal shows', 'animals show')} "No photo yet".`,
  photoMissing: (n: number) => `${plural(n, 'animal has', 'animals have')} no photo yet.`,
  photoBy: (author: string, licence: string) => `Photo by ${author}, ${licence}`,
  photoFile: 'File page on Wikimedia Commons',
  photoINat: 'Photo page on iNaturalist',
  photoLicence: 'Licence',
  softwareHeading: 'Software and fonts',
  software:
    'Made with Astro and Preact (MIT) and MapLibre GL JS (BSD-3-Clause). Fonts: Fraunces, Instrument Sans and DM Mono, SIL OFL 1.1.',
  footer: "Close to Nature is a non-commercial, open-source project. Found something wrong? Use Flag for review on the animal's page.",
  contentLicence: 'Our text and data: CC BY 4.0. Code: MIT.',
};
