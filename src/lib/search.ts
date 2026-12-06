// Search matching (T09). Pure functions, no DOM, so they are unit-tested without a browser.
// The store calls searchScores() to filter and order the list; the header search calls searchIndex()
// for its two groups of results, Animals and Parks (CH-3).
//
// The rule (walkthrough item 5): any word the visitor types may match. A word matches a name as part of
// a word ("horn" finds "Great hornbill"), or a whole word with one wrong, missing, extra or swapped letter
// ("squirel" finds "squirrel") when the word as typed is found nowhere. A light entry's "look for" line counts too, more quietly. Case, accents,
// hyphens and spaces do not matter; a plural is matched by its singular, and "gray" finds "grey". Small
// words such as "a" and "with" are skipped. Each word counts for more when fewer animals have it, so in
// "black squirrel" the squirrels come before the many black animals. Ties: a word start before the inside
// of a word, then A to Z.

/** Lower case, no accents, single spaces. */
export function normalise(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Other spellings a visitor may type for the same word. */
const SPELLINGS: Record<string, string> = { gray: 'grey', colored: 'coloured', bicolored: 'bicoloured' };

/** The forms of one typed word that may appear in a name. */
function variants(word: string): string[] {
  const out = [word];
  const spelt = SPELLINGS[word];
  if (spelt) out.push(spelt);
  if (word.length > 4 && /(s|x|z|ch|sh)es$/.test(word)) out.push(word.slice(0, -2)); // foxes, finches
  else if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) out.push(word.slice(0, -1)); // frogs
  return out;
}

/** Words of a query, normalised. Empty for an empty or blank query. */
export function queryWords(query: string): string[] {
  const q = normalise(query);
  return q ? q.split(' ') : [];
}

/** Words too small to search on. Used only when the query has other words too. */
const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'with', 'of', 'in', 'on', 'at', 'to', 'its', 'it', 'is', 'that', 'very', 'some', 'has']);

/** The words to search on: the query's words without the small ones, unless that leaves none. */
export function searchWords(query: string): string[] {
  const all = queryWords(query);
  const kept = all.filter((w) => !STOP.has(w));
  return kept.length ? kept : all;
}

/** True when a and b differ by at most one letter: one changed, missing, extra, or two side by side swapped. */
export function nearWord(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true; // one changed
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // two swapped
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); // one extra or missing
}

/** Typo tolerance starts at this word length, so short words do not match everything. */
const NEAR_MIN = 4;

/**
 * How well one typed word matches a text: 3 starts a word, 2 inside a word or (with `near`) one letter
 * off, 0 no match.
 */
function hit(word: string, text: string, words: readonly string[], near: boolean): number {
  const forms = variants(word);
  if (forms.some((f) => words.some((w) => w.startsWith(f)))) return 3;
  if (text && forms.some((f) => text.includes(f))) return 2;
  if (near && word.length >= NEAR_MIN && words.some((w) => nearWord(word, w))) return 2;
  return 0;
}

export interface Searchable {
  slug: string;
  name: string;
  /** other names that also match, such as a park's short name; not shown */
  alsoKnownAs?: readonly string[];
  /** a light entry's "look for" line: its words match too, with less weight than a name */
  look_for?: string | null;
}

interface Prepared {
  names: { text: string; words: string[] }[];
  look: { text: string; words: string[] } | null;
}
const prep = (s: string) => {
  const text = normalise(s);
  return { text, words: text.split(' ') };
};
function prepare(item: Searchable): Prepared {
  return { names: [item.name, ...(item.alsoKnownAs ?? [])].map(prep), look: item.look_for ? prep(item.look_for) : null };
}

/** One typed word in one item: a name match as 2 or 3, a "look for" match as 1 (a word start or one letter off). */
function wordHit(p: Prepared, word: string, near: boolean): number {
  const name = Math.max(0, ...p.names.map((n) => hit(word, n.text, n.words, near)));
  if (name) return name;
  if (!p.look) return 0;
  // Not inside a word of a sentence: too loose ("red" in "covered").
  return hit(word, '', p.look.words, near) ? 1 : 0;
}

/** A word's hits in every item. One letter off is tried only when the word, as typed, is found nowhere ("back" is a word, "squirel" is a slip). */
function hitsFor(prepared: readonly Prepared[], word: string): number[] {
  const exact = prepared.map((p) => wordHit(p, word, false));
  return exact.some((x) => x > 0) ? exact : prepared.map((p) => wordHit(p, word, true));
}

/**
 * Scores every item for a query: higher is a better match, and items that match no word are left out.
 * A word's weight grows as fewer items have it. A name that starts with the whole query gets a small lift.
 */
export function searchScores<T extends Searchable>(items: readonly T[], query: string): Map<string, number> {
  const words = searchWords(query);
  const out = new Map<string, number>();
  if (words.length === 0) return out;
  const prepared = items.map(prepare);
  const hits = words.map((w) => hitsFor(prepared, w));
  const weight = hits.map((h) => {
    const df = h.filter((x) => x > 0).length;
    return df ? Math.log(1 + items.length / df) : 0;
  });
  const whole = queryWords(query).join(' ');
  items.forEach((item, i) => {
    let score = 0;
    for (let k = 0; k < words.length; k++) score += hits[k][i] * weight[k];
    if (score <= 0) return;
    if (prepared[i].names.some((n) => n.text.startsWith(whole))) score += 0.5;
    out.set(item.slug, score);
  });
  return out;
}

/** True if any word of the query matches the name. An empty query matches everything. */
export function matchesQuery(name: string, query: string): boolean {
  if (searchWords(query).length === 0) return true;
  return searchScores([{ slug: '', name }], query).has('');
}

/** Ranks items by score, then by name. Items that do not match are left out. */
export function rankMatches<T extends Searchable>(items: readonly T[], query: string, limit = Infinity): T[] {
  const scores = searchScores(items, query);
  return items
    .filter((x) => scores.has(x.slug))
    .sort((a, b) => scores.get(b.slug)! - scores.get(a.slug)! || a.name.localeCompare(b.name, 'en'))
    .slice(0, limit);
}

export const RESULTS_PER_GROUP = 5;

/** Results for the header search: up to five animals and five parks (CH-3). */
export function searchIndex<A extends Searchable, P extends { slug: string; name: string; shortName?: string }>(
  animals: readonly A[],
  parks: readonly P[],
  query: string,
  limit = RESULTS_PER_GROUP,
): { animals: A[]; parks: P[] } {
  const parkItems = parks.map((p) => ({ ...p, alsoKnownAs: p.shortName ? [p.shortName] : [] }));
  const parkResults = rankMatches(parkItems, query, limit);
  const bySlug = new Map(parks.map((p) => [p.slug, p]));
  return { animals: rankMatches(animals, query, limit), parks: parkResults.map((p) => bySlug.get(p.slug)!) };
}

/**
 * Splits a name into plain and matched parts, so the matched letters can be shown in bold (S11).
 * Each typed word marks its first place in the name. Returns one plain part when nothing matches.
 */
export function highlightParts(name: string, query: string): { text: string; match: boolean }[] {
  const words = queryWords(query);
  // Same length as the name, so positions line up: lower case, and every other character a space.
  const folded = name.toLowerCase().replace(/[^a-z0-9]/g, ' ');
  if (words.length === 0 || folded.length !== name.length) return [{ text: name, match: false }];
  const marked = new Array<boolean>(name.length).fill(false);
  for (const w of words) {
    for (const f of variants(w)) {
      const at = folded.indexOf(f);
      if (at >= 0) {
        for (let i = at; i < at + f.length; i++) marked[i] = true;
        break;
      }
    }
  }
  const parts: { text: string; match: boolean }[] = [];
  for (let i = 0; i < name.length; i++) {
    const last = parts[parts.length - 1];
    if (last && last.match === marked[i]) last.text += name[i];
    else parts.push({ text: name[i], match: marked[i] });
  }
  return parts;
}
