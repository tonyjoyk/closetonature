// M3b helper: iNaturalist taxa (names, family, status) and English Wikipedia intros for the 37 animals.
// Usage: node scripts/candidates/m3b-names.mjs <out-dir>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient, ensureProxySupport } from '../fetch/lib/http.mjs';

ensureProxySupport();
const out = process.argv[2];
const cand = JSON.parse(readFileSync('data/candidates/kerala-more-final.json', 'utf8')).animals.filter((a) => ['reptiles', 'amphibians'].includes(a.group));
const client = createClient({ minIntervalMs: { default: 2000 }, log: console.log });
const inat = [];
for (let i = 0; i < cand.length; i += 25) inat.push(...(await client.json(`https://api.inaturalist.org/v1/taxa/${cand.slice(i, i + 25).map((a) => a.taxon_id).join(',')}?per_page=50&locale=en`)).results);
writeFileSync(join(out, 'inat.json'), JSON.stringify(inat));
const titles = cand.map((a) => decodeURIComponent((a.wikipedia_url ?? '').replace(/^https?:\/\/en\.wikipedia\.org\/wiki\//, '')).replace(/_/g, ' ')).filter(Boolean);
const wp = {};
for (let i = 0; i < titles.length; i += 20) {
  const p = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'extracts|info', exintro: '1', explaintext: '1', exsentences: '2', exlimit: '20', inprop: 'url', titles: titles.slice(i, i + 20).join('|') });
  const r = await client.json(`https://en.wikipedia.org/w/api.php?${p}`);
  wp[i] = r.query;
}
writeFileSync(join(out, 'wp.json'), JSON.stringify(wp));
console.log('requests', client.requests);
