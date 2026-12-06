// Pure helpers for the animal panel (T10). No state and no text of their own: words come from
// src/copy/panel.ts. Tested in tests/unit/scores.test.ts.
import { MONTHS, formatDate, monthWords } from '../../copy/panel';
import type { PublishedAnimal } from '../../lib/types';

type Fact = { status: 'draft' | 'sourced' | 'checked'; source?: { name: string; retrieved?: string }; checked_by?: string; checked_on?: string };

/**
 * Months as words. Runs of months that follow each other, wrapping over the new year, become a range:
 * [11, 12, 1, 2, 3, 4] reads "November to April". Every month reads "all year" (passed in).
 */
export function monthsText(months: readonly number[], allYear: string): string {
  const set = [...new Set(months.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12))].sort((a, b) => a - b);
  if (set.length === 0) return '';
  if (set.length === 12) return allYear;
  const has = (m: number) => set.includes(((m - 1 + 12) % 12) + 1);
  // Start each run at a month whose previous month is not in the set.
  const runs: number[][] = [];
  for (const m of set) {
    if (has(m - 1)) continue;
    const run = [m];
    let next = (m % 12) + 1;
    while (has(next) && next !== m) {
      run.push(next);
      next = (next % 12) + 1;
    }
    runs.push(run);
  }
  const words = runs.map((r) =>
    r.length === 1 ? MONTHS[r[0] - 1] : r.length === 2 ? monthWords.list([MONTHS[r[0] - 1], MONTHS[r[1] - 1]]) : monthWords.range(MONTHS[r[0] - 1], MONTHS[r[r.length - 1] - 1]),
  );
  return monthWords.list(words);
}

/** A How to spot row is "Label: text". Splits on the first colon. A row without a label keeps its text. */
export function splitRow(row: string): { label: string | null; text: string } {
  const i = row.indexOf(':');
  if (i <= 0) return { label: null, text: row.trim() };
  const label = row.slice(0, i).trim();
  const text = row.slice(i + 1).trim();
  if (!label || !text || label.length > 40) return { label: null, text: row.trim() };
  return { label, text };
}

const STATUS_RANK = { confirmed: 0, likely: 1, unconfirmed: 2 } as const;

/**
 * Parks best first (CH-30): the chosen park (the one the visitor picked on the map), then the best-chance
 * park, then confirmed, likely and unconfirmed, then by name.
 */
export function orderParks<T extends { park: string; status: keyof typeof STATUS_RANK }>(
  parks: readonly T[],
  best: string | null,
  nameOf: (slug: string) => string,
  chosen: string | null = null,
): T[] {
  return [...parks].sort(
    (a, b) =>
      Number(b.park === chosen) - Number(a.park === chosen) ||
      Number(b.park === best) - Number(a.park === best) ||
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      nameOf(a.park).localeCompare(nameOf(b.park), 'en'),
  );
}

type Evidence = { records?: number | null; observers?: number | null } | null | undefined;
type RankedLink = { park: string; status: keyof typeof STATUS_RANK; evidence?: Evidence; also?: Evidence };

/**
 * How many records a link rests on (GBIF or community records, or for eBird the sampled checklists that include
 * the bird; else the people behind them), the larger of its two sources.
 */
export function recordsOf(l: RankedLink): number {
  const n = (e: Evidence) => (e ? (e.records ?? e.observers ?? 0) : 0);
  return Math.max(n(l.evidence), n(l.also));
}

/**
 * The "Best chance" park (owner, 6 Dec 2026): never a park with no source. A confirmed park first (the
 * editor's pick if it is confirmed, else the one with the most records); then the "probably here" park
 * with the most records (the editor's pick wins a tie); else null, and the panel says "No best park yet".
 * A tie that is left goes to the larger park (`sizeOf`, its radius), then to the name: an official report
 * gives no record count, and without this the tiger's best park was the first one in the alphabet.
 */
export function bestPark<T extends RankedLink>(
  links: readonly T[],
  editorsPick: string | null,
  nameOf: (slug: string) => string,
  sizeOf: (slug: string) => number = () => 0,
): T | null {
  for (const status of ['confirmed', 'likely'] as const) {
    const pool = links.filter((l) => l.status === status);
    if (pool.length === 0) continue;
    return [...pool].sort(
      (a, b) =>
        (status === 'confirmed' ? Number(b.park === editorsPick) - Number(a.park === editorsPick) : 0) ||
        recordsOf(b) - recordsOf(a) ||
        Number(b.park === editorsPick) - Number(a.park === editorsPick) ||
        sizeOf(b.park) - sizeOf(a.park) ||
        nameOf(a.park).localeCompare(nameOf(b.park), 'en'),
    )[0];
  }
  return null;
}

/**
 * Ways to see it: official options (those with the park's own page) first, riskier ways last. A way at a
 * park with no source (`unsourced` says which) never comes first (owner, 6 Dec 2026). Stable otherwise.
 */
export function orderWays<T extends { risky: boolean; link: unknown; park?: string | null }>(
  ways: readonly T[],
  unsourced: (park: string) => boolean = () => false,
): T[] {
  const rank = (w: T) => (w.risky ? 3 : w.park && unsourced(w.park) ? 2 : w.link ? 0 : 1);
  return ways.map((w, i) => ({ w, i })).sort((a, b) => rank(a.w) - rank(b.w) || a.i - b.i).map((x) => x.w);
}

/** Every fact of an animal, for the footer. */
function facts(a: PublishedAnimal): Fact[] {
  const list: (Fact | null)[] = [
    a.name,
    a.wikipedia,
    a.photo,
    a.risk,
    a.trend,
    a.spotting,
    a.best_chance,
    a.how_to_spot,
    a.ways_to_see,
    a.favourite_food,
    a.relatives,
    a.also_found_in,
    a.look_for,
    a.venomous,
    // A park link counts as sourced once the evidence ladder confirms it; its source is named in the section.
    ...a.parks.map((l): Fact => ({ status: l.status === 'confirmed' ? 'sourced' : 'draft' })),
  ];
  return list.filter((f): f is Fact => !!f);
}

/** Named sources of the sourced and checked facts, in first-seen order, with the latest read date. */
export function sourcesOf(a: PublishedAnimal): { names: string[]; date: string | null } {
  const names: string[] = [];
  let date: string | null = null;
  for (const f of facts(a)) {
    if (f.status === 'draft' || !f.source?.name) continue;
    if (!names.includes(f.source.name)) names.push(f.source.name);
    if (f.source.retrieved && (!date || f.source.retrieved > date)) date = f.source.retrieved;
  }
  return { names, date: date ? formatDate(date) : null };
}

/** The latest check by a person, for "Checked [date] by [name]." Null when nothing was checked. */
export function lastCheck(a: PublishedAnimal): { date: string; by: string } | null {
  let best: { date: string; by: string } | null = null;
  for (const f of facts(a)) {
    if (f.status !== 'checked' || !f.checked_on || !f.checked_by) continue;
    if (!best || f.checked_on > best.date) best = { date: f.checked_on, by: f.checked_by };
  }
  return best ? { date: formatDate(best.date), by: best.by } : null;
}

/** True when any of the given facts is a draft. */
export const anyDraft = (...fs: (Fact | null | undefined)[]): boolean => fs.some((f) => f?.status === 'draft');

/** Normalised name, to match a relative's name with an animal in the guide. */
export const nameKey = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The parts of an animal's page, for the one Draft note in the section bar. Order follows the page. */
export const PART_KEYS = [
  'name',
  'photo',
  'spotting',
  'risk',
  'trend',
  'best_chance',
  'how_to_spot',
  'ways_to_see',
  'favourite_food',
  'relatives',
  'also_found_in',
  'look_for',
  'venomous',
] as const;
export type PartKey = (typeof PART_KEYS)[number];

/** Which parts are drafts and which come from a named source or a check. Park links are left out: each row says how sure we are. */
export function partsByStatus(a: PublishedAnimal): { draft: PartKey[]; sourced: PartKey[] } {
  const draft: PartKey[] = [];
  const sourced: PartKey[] = [];
  for (const k of PART_KEYS) {
    const f = a[k] as Fact | null | undefined;
    if (!f) continue;
    (f.status === 'draft' ? draft : sourced).push(k);
  }
  return { draft, sourced };
}
