// Search matching (T09 owns this file and may replace the matching rule).
// The store calls matchesQuery(); keep its signature.

/** Lower case, no accents, single spaces. */
export function normalise(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** True if every word of the query is found in the name. An empty query matches everything. */
export function matchesQuery(name: string, query: string): boolean {
  const q = normalise(query);
  if (!q) return true;
  const n = normalise(name);
  return q.split(' ').every((w) => n.includes(w));
}
