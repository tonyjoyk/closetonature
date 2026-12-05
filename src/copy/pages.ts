// On-screen text for the static pages, the states and the phone note (rule C-5). Owned by T11.
import { scoreWords } from './panel';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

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
  intro: 'Every animal has three scores. Each one has a word next to it. Here is what goes into each score and where the data comes from.',
  demoNote: 'This is a demo. Facts marked Draft are not checked yet, and that includes the scores.',
  spotting: {
    heading: 'Chance of spotting',
    lead: 'Our best guess at how likely you are to see the animal on a visit. It is not a promise.',
    demo: 'In this demo, the score is an editor’s estimate from 1 to 10. It is marked Draft on every animal.',
    laterLead: 'Later we want to work it out from:',
    later: [
      'How often people report seeing it in Kerala',
      'How easy it is to see: size, shyness, day or night',
      'How easy its parks are to visit',
      'Whether it is around all year',
    ],
    // Same bands as spotBand() in src/lib/scores.ts, with the same words.
    bands: `${scoreWords.spot.easy} 8 to 10 · ${scoreWords.spot.good} 5 to 7 · ${scoreWords.spot.hard} 3 to 4 · ${scoreWords.spot['very-hard']} 1 to 2`,
  },
  risk: {
    heading: 'Risk of extinction',
    lead: 'How close the animal is to dying out worldwide. It comes from the IUCN Red List category, read through Wikidata. Each category has one number.',
    rows: [
      ['Least concern', '1'],
      ['Near threatened', '3'],
      ['Vulnerable', '5'],
      ['Endangered', '7'],
      ['Critically endangered', '9'],
      ['Extinct in the wild', '10'],
    ] as const,
    unknown: 'If the animal has not been assessed, or there is too little data, we say "Not assessed yet" and show no number.',
    note: '"Risk" is about the animal, not about danger to you.',
  },
  trend: {
    heading: 'Population trend',
    lead: 'Whether the number of animals is going up or down. We show a direction, and whose trend it is: worldwide or India-wide.',
    rows: [
      ['Rising', 'More animals than before.'],
      ['Stable', 'About the same as before.'],
      ['Falling', 'Fewer animals than before.'],
    ] as const,
    unknown: 'If there is not enough data, we say "No trend yet". We never guess, and we show no number until it comes from a counted series that a person has checked.',
  },
  parks: {
    heading: 'Where each animal lives',
    lead: 'We show every park at park level only, never a closer place. Each park on an animal says how sure we are.',
    labels: [
      ['Listed in a source', 'An official report or a study names the animal in this park, or many people have recorded it there. We name the source and its year.'],
      ['Probably here, not yet confirmed', 'One source points to this park, such as a report on the wider forest around it, but that is not enough on its own.'],
      ['Park not confirmed yet', 'We have not found a source yet. We show the park so you can still find the animal.'],
    ] as const,
    note: 'Records with hidden or rough locations never count. If a source says the animal is not in a park, we leave that park out.',
    sourcesLink: 'The sources we use for parks',
  },
  footer: 'Every score and guide lists its sources. If something looks wrong, choose Flag for review from the ⋯ menu on the animal and we will check it.',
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
    ['From a named source', 'Fetched by a script from the source named on this page, on the date shown.'],
    ['Checked', 'A named person compared it with a source. It says who and when.'],
  ] as const,
  tableHeading: 'Where the information comes from',
  columns: { what: 'What', source: 'Source', licence: 'Licence', date: 'Fetched' },
  notFetched: 'Not fetched yet',
  draftDate: 'Draft',
  rows: {
    names: { what: 'Names and Wikipedia links', source: 'Wikidata' },
    risk: { what: 'Risk of extinction', source: 'IUCN Red List category, read through Wikidata. No IUCN files are kept.' },
    places: {
      what: 'Where animals live',
      source: 'Our own lists of parks, each checked against the evidence sources listed below.',
      licence: 'Our own text, CC BY 4.0. Each source keeps its own licence.',
    },
    guides: {
      what: 'Chance of spotting, trend, best time and how to spot',
      source: 'Written by the project from general knowledge',
      licence: 'Our own text, CC BY 4.0',
    },
    photos: { what: 'Photos', source: 'Wikimedia Commons, one per animal. Credits are listed below.', licence: 'CC0, public domain, CC BY or CC BY-SA, shown with each photo' },
    map: {
      what: 'Map',
      source: 'ESA WorldCover land cover and Terrain Tiles elevation. Credits are listed below.',
      licence: 'CC BY 4.0 for WorldCover; attribution required for the elevation data',
    },
    boundary: { what: 'Kerala boundary', source: 'geoBoundaries, from the DataMeet India community', licence: 'CC BY' },
  },
  evidenceHeading: 'Evidence for parks',
  evidenceIntro: (confirmed: number, likely: number, unconfirmed: number) =>
    `These sources tell us which parks an animal lives in. So far, ${plural(confirmed, 'park link is', 'park links are')} confirmed, ${plural(likely, 'is', 'are')} probable and ${plural(unconfirmed, 'is', 'are')} not confirmed yet.`,
  evidenceColumns: { source: 'Source', publisher: 'Who made it', licence: 'Licence', links: 'Parks it backs' },
  evidenceLinks: (n: number) => plural(n, 'park link', 'park links'),
  evidenceChecked: (date: string) => `Every source was opened on ${date}.`,
  howWeConfirm: 'How we confirm a park',
  mapHeading: 'Map credits',
  mapCredits: [
    '© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0.',
    'Elevation: Terrain Tiles (Mapzen, AWS Open Data), with SRTM and GMTED2010 from the U.S. Geological Survey and ETOPO1 from NOAA.',
    'Kerala boundary: geoBoundaries (William & Mary geoLab), from DataMeet India community and the Election Commission of India, CC BY.',
    'We changed the data: we drew it as a relief map and faded the land outside Kerala.',
  ],
  photoHeading: 'Photo credits',
  photoIntro: 'The photo in each animal’s panel and on its pin.',
  photoNone: (animals: number) =>
    animals === 0 ? 'There are no animals yet.' : `No animal has a photo yet. ${plural(animals, 'animal shows', 'animals show')} "No photo yet".`,
  photoMissing: (n: number) => `${plural(n, 'animal has', 'animals have')} no photo yet.`,
  photoBy: (author: string, licence: string) => `Photo by ${author}, ${licence}`,
  photoFile: 'File page on Wikimedia Commons',
  photoLicence: 'Licence',
  softwareHeading: 'Software and fonts',
  software:
    'Made with Astro and Preact (MIT) and MapLibre GL JS (BSD-3-Clause). Fonts: Fraunces, Instrument Sans and DM Mono, SIL OFL 1.1.',
  footer: 'Close to Nature is a non-commercial, open-source project. Found something wrong? Use Flag for review on the animal’s page.',
  contentLicence: 'Our text and data: CC BY 4.0. Code: MIT.',
};
