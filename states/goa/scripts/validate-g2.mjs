// G2 validation: checks the Goa birds, amphibians and towns against scripts/data/schema.mjs.
// schema.mjs hard-codes Kerala park slugs (PARK_SLUGS) and a Kerala bounding box (Position), so the
// park-keyed and position fields are re-declared here with Goa values; every other field uses the
// shared building blocks unchanged. Run: node states/goa/scripts/validate-g2.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import * as S from '../../../scripts/data/schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const curated = path.join(here, '..', 'data', 'curated');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const parkSlugs = fs.readdirSync(path.join(curated, 'parks')).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const GoaPark = z.enum(parkSlugs);
const GOA_BBOX = { west: 73.6, south: 14.8, east: 74.4, north: 15.9 };
const GoaPosition = z.strictObject({ lon: z.number().min(GOA_BBOX.west).max(GOA_BBOX.east), lat: z.number().min(GOA_BBOX.south).max(GOA_BBOX.north) });

const GoaWayToSee = z
  .strictObject({ kind: z.enum(S.WAY_KINDS), text: S.Text, park: GoaPark.optional(), risky: z.boolean().default(false), risk_note: S.Text.optional() })
  .refine((w) => !w.risky || !!w.risk_note, { message: 'A risky way to see needs a risk note.', path: ['risk_note'] });

const GoaAnimal = S.CuratedAnimal.extend({
  best_chance: S.fact(z.strictObject({ park: GoaPark, months: S.MonthList, time_of_day: S.Text.optional() })).optional(),
  ways_to_see: S.fact(z.array(GoaWayToSee).min(1).max(8)).optional(),
  parks: S.fact(z.array(GoaPark).min(1)),
  park_notes: S.fact(z.partialRecord(GoaPark, S.Text.max(300))).optional(),
});
const GoaTowns = z.strictObject({
  towns: z.array(z.strictObject({ slug: S.Slug, wikidata_id: z.string().regex(/^Q\d+$/).optional(), name: S.fact(S.Text), position: S.fact(GoaPosition) })).max(10),
});

let errors = 0;
const fail = (where, msg) => { errors++; console.log(`FAIL ${where}: ${msg}`); };

const dir = path.join(curated, 'animals');
const shared = new Set(fs.readdirSync(path.join(here, '..', '..', '..', 'data', 'curated', 'animals')));
const mine = null;
const files = (mine || fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''))).map((s) => s + '.json');
let n = 0;
const stat = {};
for (const f of files) {
  const a = readJson(path.join(dir, f));
  if (!['birds', 'amphibians'].includes(a.group) && !mine) continue; // G1 files are out of scope for this script
  n++;
  const r = GoaAnimal.safeParse(a);
  if (!r.success) for (const i of r.error.issues) fail(f, `${i.path.join('.')}: ${i.message}`);
  if (a.slug + '.json' !== f) fail(f, 'slug does not match file name');
  if ((a.relatives?.value || []).length > S.MAX_RELATIVES) fail(f, 'too many relatives');
  const text = JSON.stringify(a);
  if (/—|!/.test(text.replace(/"basis":"[^"]*"/g, ''))) fail(f, 'em dash or exclamation mark in a value');
  if ((a.how_to_spot?.value || []).some((row) => !/^[A-Z][A-Za-z ]+: .+/.test(row))) fail(f, 'a how_to_spot row is not in the "Label: text" form');
  if (a.parks && a.best_chance && !a.parks.value.includes(a.best_chance.value.park)) fail(f, 'best_chance park is not in parks');
  for (const w of a.ways_to_see?.value || []) if (w.park && !a.parks.value.includes(w.park)) fail(f, `ways_to_see park ${w.park} is not in parks`);
  for (const [k, v] of Object.entries(a)) if (v && typeof v === 'object' && 'status' in v) stat[`${k}:${v.status}`] = (stat[`${k}:${v.status}`] || 0) + 1;
}
console.log(`animals checked: ${n}`);

const t = GoaTowns.safeParse(readJson(path.join(curated, 'towns.json')));
if (!t.success) for (const i of t.error.issues) fail('towns.json', `${i.path.join('.')}: ${i.message}`);
else console.log(`towns checked: ${t.data.towns.length}`);

console.log('fact status counts by field:');
for (const k of Object.keys(stat).sort()) console.log(`  ${k} = ${stat[k]}`);
console.log(errors ? `${errors} problem(s)` : 'OK');
process.exit(errors ? 1 : 0);
