// M3b helper: one openly licensed Commons photo per animal in scripts/candidates/m3b-table.json, using the
// functions of scripts/fetch/photos.mjs (licence check, author and credit reading, email stripping, WebP sizes).
// Candidates in order: an override file (m3b-photo-overrides.json), the images on the Wikidata item, then the
// lead image of the English Wikipedia article. Writes public/photos/<slug>-{128,480,1200}.webp and a report.
// Usage: node scripts/candidates/m3b-photos.mjs <report.json> [slug,slug]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { COMMONS_API, WIKIPEDIA_API, choosePhoto, downloadUrls, fileTitle, parseImageInfo, parsePageImages, photoFact, screenAuthors, writeSizes } from '../fetch/photos.mjs';
import { createClient, ensureProxySupport } from '../fetch/lib/http.mjs';

ensureProxySupport();
const [reportFile, only] = process.argv.slice(2);
const table = JSON.parse(readFileSync('scripts/candidates/m3b-table.json', 'utf8')).filter((a) => !only || only.split(',').includes(a.slug));
const overrides = existsSync('scripts/candidates/m3b-photo-overrides.json') ? JSON.parse(readFileSync('scripts/candidates/m3b-photo-overrides.json', 'utf8')) : {};
const client = createClient({ minIntervalMs: { default: 2000, 'upload.wikimedia.org': 2500, 'thumb.wikimedia.org': 2500 }, log: console.log });
const chunks = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const wpTitle = (a) => a.wp?.title ?? decodeURIComponent((a.shortlist_wp ?? '').replace(/^https?:\/\/en\.wikipedia\.org\/wiki\//, '')).replace(/_/g, ' ');

const titles = [...new Set(table.map(wpTitle).filter(Boolean))];
const lead = new Map();
for (const part of chunks(titles, 50)) {
  const p = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageimages', piprop: 'name', pilicense: 'free', titles: part.join('|') });
  for (const [k, v] of parsePageImages(await client.json(`${WIKIPEDIA_API}?${p}`), part)) lead.set(k, v);
}
const cands = new Map();
for (const a of table) {
  const list = [];
  for (const o of overrides[a.slug] ?? []) list.push({ title: fileTitle(o), from: 'Chosen by hand from the Commons files of the species' });
  // Files known to show another species (the Wikidata image of the Wayanad bush frog is a Raorchestes).
  for (const f of a.p18.filter((f) => !(a.slug === 'wayanad-bush-frog' && /tympanum/i.test(f)))) list.push({ title: fileTitle(f), from: `Image on Wikidata item ${a.wp_item === a.qid ? a.qid : `${a.qid} or ${a.wp_item}`}` });
  const l = lead.get(wpTitle(a));
  if (l) list.push({ title: l, from: `Lead image of the English Wikipedia article "${wpTitle(a)}"` });
  cands.set(a.slug, list.filter((c, i) => c.title && list.findIndex((d) => d.title === c.title) === i));
}
const infos = new Map();
for (const part of chunks([...new Set([...cands.values()].flat().map((c) => c.title))], 40)) {
  const p = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url|size|sha1|mime|extmetadata', iiurlwidth: '1280', iiextmetadatalanguage: 'en', iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl|License', titles: part.join('|') });
  for (const [k, v] of parseImageInfo(await client.json(`${COMMONS_API}?${p}`), part)) infos.set(k, v);
}
screenAuthors(infos, table.map((a) => a.sci));
const report = {}; const dead = new Set();
for (const a of table) {
  const { chosen, rejected } = choosePhoto(cands.get(a.slug).filter((c) => !(a.slug === 'malabar-vine-snake' && /nasuta/i.test(c.title))), infos);
  if (!chosen) { report[a.slug] = { status: 'none', rejected }; console.log(`${a.slug}: no usable Commons photo`); continue; }
  const have = [128, 480, 1200].every((w) => existsSync(`public/photos/${a.slug}-${w}.webp`));
  if (!have) {
    let bytes = null; let last = null;
    for (const url of downloadUrls(chosen.info)) {
      const host = new URL(url).host;
      if (dead.has(host)) continue;
      try { ({ bytes } = await client.buffer(url)); break; } catch (e) {
        last = e;
        // A host the proxy refuses is not tried again in this run.
        if (/proxy refused/.test(e.detail ?? '')) dead.add(host);
      }
    }
    if (!bytes) { report[a.slug] = { status: 'download-failed', reason: String(last), rejected }; console.log(`${a.slug}: download failed`); continue; }
    await writeSizes(bytes, 'public/photos', a.slug);
  }
  report[a.slug] = { status: 'accepted', file: chosen.title, from: chosen.from, fact: photoFact(chosen, new Date().toISOString().slice(0, 10)), rejected };
  console.log(`${a.slug}: ${chosen.title} (${chosen.info.licence})`);
}
writeFileSync(reportFile, JSON.stringify(report, null, 1));
