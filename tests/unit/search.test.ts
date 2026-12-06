// Search matching (T09, CH-3), plus the small pure helpers of the list area.
import { describe, expect, it } from 'vitest';
import { list } from '../../src/copy/list';
import { highlightParts, matchesQuery, nearWord, normalise, rankMatches, searchIndex, searchScores } from '../../src/lib/search';
import { addRecent, parseRecent } from '../../src/state/list';

const animals = [
  { slug: 'great-hornbill', name: 'Great hornbill' },
  { slug: 'malabar-grey-hornbill', name: 'Malabar grey hornbill' },
  { slug: 'malabar-pied-hornbill', name: 'Malabar pied hornbill' },
  { slug: 'lion-tailed-macaque', name: 'Lion-tailed macaque' },
  { slug: 'asian-elephant', name: 'Asian elephant' },
  { slug: 'purple-frog', name: 'Purple frog' },
  { slug: 'malabar-gliding-frog', name: 'Malabar gliding frog' },
  { slug: 'indian-bullfrog', name: 'Indian bullfrog' },
  { slug: 'bicoloured-frog', name: 'Bicoloured frog' },
  { slug: 'black-crowned-night-heron', name: 'Black-crowned night heron' },
  { slug: 'purple-heron', name: 'Purple heron' },
];
const parks = [
  { slug: 'thattekad', name: 'Thattekad Bird Sanctuary', shortName: 'Thattekad' },
  { slug: 'periyar', name: 'Periyar Tiger Reserve', shortName: 'Periyar' },
  { slug: 'vazhachal-athirappilly', name: 'Vazhachal forests, Athirappilly', shortName: 'Athirappilly' },
  { slug: 'kumarakom', name: 'Kumarakom Bird Sanctuary', shortName: 'Kumarakom' },
  { slug: 'peechi-vazhani', name: 'Peechi-Vazhani Wildlife Sanctuary', shortName: 'Peechi' },
];
const slugs = (xs: { slug: string }[]) => xs.map((x) => x.slug);

describe('normalise', () => {
  it('drops case, accents, hyphens and extra spaces', () => {
    expect(normalise('  Lion-Tailed   Macaque ')).toBe('lion tailed macaque');
    expect(normalise('Café')).toBe('cafe');
  });
});

describe('matchesQuery', () => {
  it('matches part of a word', () => {
    expect(matchesQuery('Great hornbill', 'horn')).toBe(true);
    expect(matchesQuery('Great hornbill', 'bill')).toBe(true);
    expect(matchesQuery('Asian elephant', 'horn')).toBe(false);
  });

  it('matches any word, in any order (walkthrough item 5)', () => {
    expect(matchesQuery('Malabar grey hornbill', 'hornbill malabar')).toBe(true);
    expect(matchesQuery('Malabar grey hornbill', 'malabar pied')).toBe(true);
    expect(matchesQuery('Asian elephant', 'malabar pied')).toBe(false);
  });

  it('tolerates one wrong letter in a word of four letters or more', () => {
    expect(matchesQuery('Malabar giant squirrel', 'squirel')).toBe(true);
    expect(matchesQuery('Great hornbill', 'hornbil')).toBe(true);
    expect(matchesQuery('Asian elephant', 'elepahnt')).toBe(true);
    expect(matchesQuery('Purple frog', 'frig')).toBe(true);
    expect(matchesQuery('Purple frog', 'fro')).toBe(true); // part of a word, as before
    expect(matchesQuery('Purple heron', 'hen')).toBe(false); // short words are not stretched
    expect(matchesQuery('Malabar giant squirrel', 'sqirel')).toBe(false); // two letters off
  });

  it('ignores case, hyphens and spaces', () => {
    expect(matchesQuery('Lion-tailed macaque', 'LION TAILED')).toBe(true);
    expect(matchesQuery('Lion-tailed macaque', 'lion-tailed')).toBe(true);
  });

  it('matches a plural and the US spelling', () => {
    expect(matchesQuery('Great hornbill', 'hornbills')).toBe(true);
    expect(matchesQuery('Purple frog', 'frogs')).toBe(true);
    expect(matchesQuery('Malabar grey hornbill', 'gray')).toBe(true);
    expect(matchesQuery('Bicoloured frog', 'bicolored')).toBe(true);
  });

  it('does not stretch a plural too far', () => {
    expect(matchesQuery('Bengal monitor', 'bees')).toBe(false);
    expect(matchesQuery('Purple heron', 'grass')).toBe(false);
  });

  it('matches everything for an empty or blank query', () => {
    expect(matchesQuery('Purple frog', '')).toBe(true);
    expect(matchesQuery('Purple frog', '   ')).toBe(true);
  });
});

describe('ranking', () => {
  it('orders results by how well they match, then A to Z: a word start before the inside of a word', () => {
    expect(slugs(rankMatches(animals, 'frog'))).toEqual(['bicoloured-frog', 'malabar-gliding-frog', 'purple-frog', 'indian-bullfrog']);
    expect(slugs(rankMatches(animals, 'heron'))).toEqual(['black-crowned-night-heron', 'purple-heron']);
  });

  it('puts an animal that matches more of the words first', () => {
    expect(slugs(rankMatches(animals, 'malabar pied')).slice(0, 1)).toEqual(['malabar-pied-hornbill']);
  });

  it('returns nothing for an empty query', () => {
    expect(rankMatches(animals, '')).toEqual([]);
  });

  it('nearWord allows one changed, missing, extra or swapped letter', () => {
    expect(nearWord('squirel', 'squirrel')).toBe(true);
    expect(nearWord('squirrrel', 'squirrel')).toBe(true);
    expect(nearWord('sqiurrel', 'squirrel')).toBe(true);
    expect(nearWord('squarrel', 'squirrel')).toBe(true);
    expect(nearWord('sqarrel', 'squirrel')).toBe(false);
  });
});

describe('search with the visitor\'s own words (walkthrough item 5)', () => {
  const list = [
    { slug: 'malabar-giant-squirrel', name: 'Malabar giant squirrel', look_for: null },
    { slug: 'grizzled-giant-squirrel', name: 'Grizzled giant squirrel', look_for: null },
    { slug: 'jungle-palm-squirrel', name: 'Jungle palm squirrel', look_for: 'A small, quick squirrel with pale stripes along its back.' },
    { slug: 'black-crowned-night-heron', name: 'Black-crowned night heron', look_for: null },
    { slug: 'black-coral-snake', name: 'Black coral snake', look_for: 'A thin, shiny black snake with a red belly.' },
    { slug: 'indian-cobra', name: 'Indian cobra', look_for: 'A large snake, brown to black, that spreads a hood.' },
    { slug: 'hill-myna', name: 'Southern hill myna', look_for: 'A glossy black bird with yellow wattles.' },
    { slug: 'asian-elephant', name: 'Asian elephant', look_for: null },
  ];

  it('"black squirrel" finds the squirrels first, then black animals', () => {
    const r = slugs(rankMatches(list, 'black squirrel'));
    expect(r.slice(0, 3).sort()).toEqual(['grizzled-giant-squirrel', 'jungle-palm-squirrel', 'malabar-giant-squirrel']);
    expect(r).toContain('black-coral-snake');
    expect(r).not.toContain('asian-elephant');
  });

  it('"squirel" finds the squirrels', () => {
    expect(slugs(rankMatches(list, 'squirel')).sort()).toEqual(['grizzled-giant-squirrel', 'jungle-palm-squirrel', 'malabar-giant-squirrel']);
  });

  it('reads the "look for" line of a light entry, more quietly than a name', () => {
    const scores = searchScores(list, 'hood');
    expect([...scores.keys()]).toEqual(['indian-cobra']);
    const black = searchScores(list, 'black');
    expect(black.get('black-coral-snake')!).toBeGreaterThan(black.get('hill-myna')!);
  });

  it('skips small words, and a long sentence still finds the animal', () => {
    const r = slugs(rankMatches(list, 'a big black squirrel with a red-brown back'));
    expect(r[0]).toMatch(/squirrel/);
  });
});

describe('searchIndex', () => {
  it('returns two groups, up to five each', () => {
    const r = searchIndex(animals, parks, 'a');
    expect(r.animals.length).toBe(5);
    expect(r.parks.length).toBe(5);
  });

  it('finds animals and no parks for "horn" (S11)', () => {
    const r = searchIndex(animals, parks, 'horn');
    expect(slugs(r.animals)).toEqual(['great-hornbill', 'malabar-grey-hornbill', 'malabar-pied-hornbill']);
    expect(r.parks).toEqual([]);
  });

  it('finds parks by full name, short name and part of a word', () => {
    expect(slugs(searchIndex(animals, parks, 'bird sanctuary').parks).slice(0, 2)).toEqual(['kumarakom', 'thattekad']);
    expect(slugs(searchIndex(animals, parks, 'athira').parks)).toEqual(['vazhachal-athirappilly']);
    expect(slugs(searchIndex(animals, parks, 'peechi vazhani').parks)).toEqual(['peechi-vazhani']);
    expect(slugs(searchIndex(animals, parks, 'tiger').parks)).toEqual(['periyar']);
  });

  it('returns the original park objects', () => {
    expect(searchIndex(animals, parks, 'periyar').parks[0]).toBe(parks[1]);
  });
});

describe('highlightParts', () => {
  const bold = (name: string, q: string) =>
    highlightParts(name, q)
      .map((p) => (p.match ? `[${p.text}]` : p.text))
      .join('');

  it('marks the matched letters of each word', () => {
    expect(bold('Great hornbill', 'horn')).toBe('Great [horn]bill');
    expect(bold('Malabar grey hornbill', 'grey horn')).toBe('Malabar [grey] [horn]bill');
    expect(bold('Lion-tailed macaque', 'lion tailed')).toBe('[Lion]-[tailed] macaque');
  });

  it('keeps the name whole when nothing matches', () => {
    expect(highlightParts('Purple frog', '')).toEqual([{ text: 'Purple frog', match: false }]);
    expect(bold('Purple frog', 'xyz')).toBe('Purple frog');
  });
});

describe('list words (CH-20)', () => {
  it('turns the spotting score into words', () => {
    expect([10, 8, 7, 5, 4, 3, 2, 1].map(list.spotWord)).toEqual([
      'Easy to spot',
      'Easy to spot',
      'Fairly easy to spot',
      'Fairly easy to spot',
      'Hard to spot',
      'Hard to spot',
      'Very hard to spot',
      'Very hard to spot',
    ]);
    expect(list.spotWord(null)).toBeNull();
  });

  it('turns the Red List category into words, never a number', () => {
    expect(list.tileWords(9, 'LC')).toBe('Easy to spot · Not threatened');
    expect(list.tileWords(4, 'EN')).toBe('Hard to spot · Endangered');
    expect(list.tileWords(null, null)).toBe('No risk category yet');
    // T12: one source for score words (lib/scores.ts). CH-37 and the How we score page say "Not assessed yet" for data deficient.
    expect(list.riskWord('DD')).toBe('Not assessed yet');
    // Copy review M2: a category the audit holds back is being checked, not unassessed.
    expect(list.tileWords(1, 'VU', true)).toBe('Very hard to spot · Risk being checked');
  });

  it('says only the park count on the all-Kerala tile, and the status for a chosen park (owner, 6 Dec 2026)', () => {
    expect(list.parkCount(5)).toBe('5 parks');
    expect(list.parkCount(1)).toBe('1 park');
    expect(list.here).toEqual({ confirmed: 'Here: confirmed', likely: 'Here: probably', unconfirmed: 'Here: no source yet' });
  });

  it('writes the heading by scope', () => {
    expect(list.heading('Kerala', 40, 'all', null, '')).toBe('40 animals in Kerala');
    expect(list.heading('Kerala', 1, 'birds', null, '')).toBe('1 bird in Kerala');
    expect(list.heading('Kerala', 17, 'all', 'Thattekad Bird Sanctuary', '')).toBe('17 animals at Thattekad Bird Sanctuary');
    expect(list.heading('Kerala', 3, 'all', null, ' horn ')).toBe('3 animals match "horn"');
    expect(list.heading('Kerala', 2, 'birds', 'Periyar Tiger Reserve', 'horn')).toBe('2 birds at Periyar Tiger Reserve match "horn"');
    // Every state's own name (G6b)
    expect(list.heading('Goa', 39, 'all', null, '')).toBe('39 animals in Goa');
  });
});

describe('recently viewed', () => {
  it('keeps the last five, most recent first, without repeats', () => {
    let l: string[] = [];
    for (const s of ['a', 'b', 'c', 'b', 'd', 'e', 'f']) l = addRecent(l, s);
    expect(l).toEqual(['f', 'e', 'd', 'b', 'c']);
  });

  it('ignores a damaged saved value', () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent('not json')).toEqual([]);
    expect(parseRecent('{"a":1}')).toEqual([]);
    expect(parseRecent('["purple-frog", 3, "<b>", "great-hornbill"]')).toEqual(['purple-frog', 'great-hornbill']);
  });
});
