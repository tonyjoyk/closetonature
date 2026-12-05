// M3b helper: checks data/curated/animals-more/*.json for the reptiles and amphibians (parses, fact shapes,
// park slugs exist, photo files exist, look_for rules). Does not edit the schema; builds its own light shape.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { z } from 'zod';
import { RISK_CATEGORIES, Photo, Slug, Text, fact, linkFact } from '../data/schema.mjs';

const parks = new Set(readdirSync('data/curated/parks').map((f) => f.replace('.json', '')));
const KINDS = ['viper', 'cobra or krait', 'rat snake', 'vine or tree snake', 'keelback', 'earth snake', 'other snake', 'lizard', 'turtle', 'tree or bush frog', 'night frog', 'dancing frog', 'stream frog', 'toad', 'other frog'];
const Light = z.strictObject({
  slug: Slug, group: z.enum(['reptiles', 'amphibians']), scientific_name: Text, tier: z.literal('more'), wikidata_id: z.string().regex(/^Q\d+$/),
  kind: fact(z.enum(KINDS)), common_name: fact(Text), risk_category: fact(z.enum(RISK_CATEGORIES)).optional(), wikipedia: linkFact().optional(),
  parks: fact(z.array(z.string())), look_for: fact(Text), photo: fact(Photo),
});
let bad = 0; const counts = {};
for (const f of readdirSync('data/curated/animals-more').filter((f) => f.endsWith('.json') && !f.startsWith('NOTES'))) {
  const a = JSON.parse(readFileSync(`data/curated/animals-more/${f}`, 'utf8'));
  if (!['reptiles', 'amphibians'].includes(a.group)) continue;
  const errs = [];
  const r = Light.safeParse(a); if (!r.success) errs.push(...r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
  if (f !== `${a.slug}.json`) errs.push('file name differs from slug');
  for (const p of a.parks?.value ?? []) if (!parks.has(p)) errs.push(`unknown park ${p}`);
  for (const w of [128, 480, 1200]) if (!existsSync(`public/photos/${a.slug}-${w}.webp`)) errs.push(`photo ${w} missing`);
  const lf = a.look_for?.value ?? '';
  if (/[—–!\d]/.test(lf) || (lf.match(/\./g) ?? []).length !== 1 || /venom|danger|harmless|safe|poison|bite|deadly/i.test(lf) || lf.toLowerCase().includes(a.scientific_name.toLowerCase())) errs.push(`look_for breaks a rule: ${lf}`);
  if (/[—–]/.test(JSON.stringify(a))) errs.push('dash in record');
  if (a.parks.value.length ? a.parks.basis !== 'exact-location sightings near this park' : a.parks.basis !== 'sightings of this animal are blurred to protect it; no park source yet') errs.push('parks basis');
  if (errs.length) { bad++; console.log(f, errs); }
  counts[a.kind?.value] = (counts[a.kind?.value] ?? 0) + 1;
}
console.log(bad ? `${bad} files with problems` : 'all valid', counts);
