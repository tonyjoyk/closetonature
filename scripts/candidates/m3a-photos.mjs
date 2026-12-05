// M3a helper: runs the project's photo fetch (scripts/fetch/photos.mjs, unchanged) for the "More to spot"
// birds and mammals without touching data/curated/animals/. It builds a throw-away root with one minimal
// record per animal and a Wikidata report made from a plan file, calls run(), then copies the accepted WebP
// files into the repo's public/photos/ and writes the photo facts and the report to the output file.
// Usage: node scripts/candidates/m3a-photos.mjs <plan.json> <out.json> [slug,slug]
// plan.json: [{ slug, scientific_name, wikidata_id, wp_title, images: ["File name", ...] }]
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, ensureProxySupport } from '../fetch/lib/http.mjs';
import { run } from '../fetch/photos.mjs';
import { PHOTO_SIZES } from '../data/schema.mjs';
import { DEFAULT_ROOT } from '../fetch/lib/common.mjs';

ensureProxySupport();
const [planFile, outFile, onlyArg] = process.argv.slice(2);
const only = onlyArg ? new Set(onlyArg.split(',')) : null;
const plan = JSON.parse(readFileSync(planFile, 'utf8')).filter((p) => !only || only.has(p.slug));

const root = mkdtempSync(join(tmpdir(), 'ctn-m3a-'));
for (const d of ['data/curated/animals', 'data/curated/parks', 'data/sources', 'public/photos']) mkdirSync(join(root, d), { recursive: true });
const report = { animals: {} };
for (const p of plan) {
  writeFileSync(join(root, 'data/curated/animals', `${p.slug}.json`), JSON.stringify({ slug: p.slug, scientific_name: p.scientific_name, wikidata_id: p.wikidata_id }));
  report.animals[p.slug] = { status: 'resolved', wikidata_id: p.wikidata_id, enwiki: { title: p.wp_title }, images: p.images };
}
writeFileSync(join(root, 'data/sources/wikidata-report.json'), JSON.stringify(report));

const client = createClient({ minIntervalMs: { default: 2500, 'upload.wikimedia.org': 3000, 'thumb.wikimedia.org': 3000 }, log: console.log });
const result = await run({ root, only: null, client });
const photosDir = join(DEFAULT_ROOT, 'public', 'photos');
mkdirSync(photosDir, { recursive: true });
for (const slug of result.staged) for (const s of PHOTO_SIZES) copyFileSync(join(result.staging, `${slug}-${s}.webp`), join(photosDir, `${slug}-${s}.webp`));
rmSync(result.staging, { recursive: true, force: true });
rmSync(root, { recursive: true, force: true });
writeFileSync(outFile, JSON.stringify({ snapshot: result.snapshot, report: result.report }, null, 2));
const v = Object.entries(result.report.animals);
console.log(`accepted ${v.filter(([, r]) => r.status === 'accepted').length} of ${v.length}; downloaded ${result.staged.length}; ${client.requests} requests`);
for (const [slug, r] of v) if (r.status !== 'accepted') console.log(slug, r.status, r.reason ?? JSON.stringify(r.rejected));
