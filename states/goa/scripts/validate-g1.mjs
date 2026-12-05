// Validates states/goa/data/curated/ with the Kerala schema (scripts/data/schema.mjs, imported, not changed).
// The schema hard-codes Kerala: ParkSlug is an enum of Kerala slugs, and Position is boxed to Kerala.
// So each Goa copy is mapped before parsing: Goa park slugs -> six Kerala slugs, positions shifted into the
// Kerala box. Every other rule (fact shape, status, URLs, text, counts, risky-last) is the real schema's.
// Goa-specific checks (slugs, Goa box, park references) are done here.
import { readFileSync, readdirSync } from 'node:fs';
import { CuratedAnimal, CuratedPark } from '../../../scripts/data/schema.mjs';

const ROOT = new URL('../data/curated/', import.meta.url).pathname;
const GOA_PARKS = ['mhadei', 'bhagwan-mahaveer-mollem', 'netravali', 'cotigao', 'bondla', 'salim-ali'];
const MAP = Object.fromEntries(GOA_PARKS.map((p, i) => [p, ['periyar', 'parambikulam', 'thattekad', 'silent-valley', 'wayanad', 'chinnar'][i]]));
const GOA_BOX = { west: 73.6, east: 74.4, south: 14.85, north: 15.85 };
const rd = (f) => JSON.parse(readFileSync(f, 'utf8'));
let bad = 0;
const fail = (where, msg) => { bad++; console.log('FAIL', where, msg); };
const mapSlugs = (v) => (Array.isArray(v) ? v.map((x) => MAP[x] ?? x) : v);

const parkFiles = readdirSync(ROOT + 'parks').filter((f) => f.endsWith('.json'));
for (const f of parkFiles) {
  const p = rd(ROOT + 'parks/' + f);
  if (!GOA_PARKS.includes(p.slug) || f !== p.slug + '.json') fail(f, 'slug');
  const { lon, lat } = p.position.value;
  if (lon < GOA_BOX.west || lon > GOA_BOX.east || lat < GOA_BOX.south || lat > GOA_BOX.north) fail(f, 'outside Goa box');
  const m = structuredClone(p);
  m.slug = MAP[p.slug];
  m.position.value = { lon: lon + 1.5, lat: lat - 3 };
  const r = CuratedPark.safeParse(m);
  if (!r.success) fail(f, JSON.stringify(r.error.issues.map((i) => [i.path.join('.'), i.message])));
}
const animalFiles = readdirSync(ROOT + 'animals').filter((f) => f.endsWith('.json'));
const counts = {};
let animals = 0;
for (const f of animalFiles) {
  const a = rd(ROOT + 'animals/' + f);
  animals++;
  if (f !== a.slug + '.json') fail(f, 'file name');
  if (!['mammals', 'reptiles'].includes(a.group)) fail(f, 'group');
  const m = structuredClone(a);
  const refs = [...a.parks.value, a.best_chance?.value.park, ...(a.ways_to_see?.value.map((w) => w.park) ?? []), ...Object.keys(a.park_notes?.value ?? {})].filter(Boolean);
  for (const x of refs) if (!GOA_PARKS.includes(x)) fail(f, 'unknown Goa park ' + x);
  m.parks.value = mapSlugs(a.parks.value);
  if (m.best_chance) m.best_chance.value.park = MAP[a.best_chance.value.park];
  if (m.ways_to_see) for (const w of m.ways_to_see.value) if (w.park) w.park = MAP[w.park];
  if (m.park_notes) m.park_notes.value = Object.fromEntries(Object.entries(a.park_notes.value).map(([k, v]) => [MAP[k], v]));
  const r = CuratedAnimal.safeParse(m);
  if (!r.success) fail(f, JSON.stringify(r.error.issues.map((i) => [i.path.join('.'), i.message])));
  // house rules from the brief: no em dash, no exclamation mark, "Label: text" rows
  const text = JSON.stringify(a);
  if (/[—!]/.test(text)) fail(f, 'em dash or exclamation mark');
  for (const row of a.how_to_spot.value) if (!/^[A-Z][A-Za-z ]+: .+/.test(row)) fail(f, 'how_to_spot row form: ' + row);
  for (const [k, v] of Object.entries(a)) if (v && typeof v === 'object' && 'status' in v) { counts[k] ??= { draft: 0, sourced: 0, checked: 0 }; counts[k][v.status]++; }
}
for (const f of parkFiles) {
  const p = rd(ROOT + 'parks/' + f);
  for (const [k, v] of Object.entries(p)) if (v && typeof v === 'object' && 'status' in v) { counts['park.' + k] ??= { draft: 0, sourced: 0, checked: 0 }; counts['park.' + k][v.status]++; }
}
console.log(`${parkFiles.length} parks, ${animals} animals, ${bad} failures`);
console.table(counts);
process.exit(bad ? 1 : 0);
