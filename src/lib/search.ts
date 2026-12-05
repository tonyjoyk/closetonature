// Search matching (T09). Pure functions, no DOM, so they are unit-tested without a browser.
// The store calls matchesQuery(name, query) to filter the list; the header search calls searchIndex()
// for its two groups of results, Animals and Parks (CH-3).
//
// The rule: every word the visitor types must be found in the name, as part of a word ("horn" finds
// "Great hornbill"). Case, accents, hyphens and spaces do not matter. A plural is matched by its
// singular ("hornbills"), and the US spelling "gray" finds "grey". Names that start with the words
// come first, then names with a word that starts with them, then the rest, then A to Z.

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

/**
 * How well a name matches a query: 0 the name starts with the query, 1 every word starts a word in
 * the name, 2 every word is somewhere in the name. -1 means no match. An empty query scores 2.
 */
export function matchRank(name: string, query: string): number {
  const words = queryWords(query);
  if (words.length === 0) return 2;
  const n = normalise(name);
  const nameWords = n.split(' ');
  let rank = 1;
  for (const w of words) {
    const forms = variants(w);
    if (!forms.some((f) => n.includes(f))) return -1;
    if (!forms.some((f) => nameWords.some((nw) => nw.startsWith(f)))) rank = 2;
  }
  if (rank === 1 && n.startsWith(words.join(' '))) return 0;
  return rank;
}

/** True if every word of the query is found in the name. An empty query matches everything. */
export function matchesQuery(name: string, query: string): boolean {
  return matchRank(name, query) >= 0;
}

export interface Searchable {
  slug: string;
  name: string;
  /** other names that also match, such as a park's short name; not shown */
  alsoKnownAs?: readonly string[];
}

/** Ranks items by how well any of their names match, then by name. Items that do not match are left out. */
export function rankMatches<T extends Searchable>(items: readonly T[], query: string, limit = Infinity): T[] {
  if (queryWords(query).length === 0) return [];
  const scored: { item: T; rank: number }[] = [];
  for (const item of items) {
    const ranks = [item.name, ...(item.alsoKnownAs ?? [])].map((n) => matchRank(n, query)).filter((r) => r >= 0);
    if (ranks.length) scored.push({ item, rank: Math.min(...ranks) });
  }
  scored.sort((a, b) => a.rank - b.rank || a.item.name.localeCompare(b.item.name, 'en'));
  return scored.slice(0, limit).map((s) => s.item);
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
