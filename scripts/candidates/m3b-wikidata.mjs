// M3b helper: look up the Wikidata items for the reptiles and amphibians in kerala-more-final.json and
// save the raw entities to a scratch folder. Polite: the shared client spaces requests (2 s per host here).
// Usage: node scripts/candidates/m3b-wikidata.mjs <out-dir>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createClient, ensureProxySupport } from '../fetch/lib/http.mjs';

ensureProxySupport();
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const cand = JSON.parse(readFileSync('data/candidates/kerala-more-final.json', 'utf8')).animals.filter((a) => ['reptiles', 'amphibians'].includes(a.group));
const client = createClient({ minIntervalMs: { default: 2000 }, log: console.log });
const names = cand.map((a) => a.scientific_name);
const q = `SELECT ?item ?name WHERE { VALUES ?name { ${names.map((n) => JSON.stringify(n)).join(' ')} } ?item wdt:P225 ?name . }`;
const res = await client.json('https://query.wikidata.org/sparql', { method: 'POST', accept: 'application/sparql-results+json', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: q }).toString() });
const matches = {};
for (const b of res.results.bindings) (matches[b.name.value] ??= []).push(b.item.value.split('/').pop());
writeFileSync(join(out, 'matches.json'), JSON.stringify(matches, null, 2));
const ids = [...new Set(Object.values(matches).flat())];
const entities = {};
for (let i = 0; i < ids.length; i += 25) {
  const p = new URLSearchParams({ action: 'wbgetentities', format: 'json', formatversion: '2', ids: ids.slice(i, i + 25).join('|'), props: 'labels|aliases|claims|sitelinks/urls', languages: 'en', sitefilter: 'enwiki' });
  const r = await client.json(`https://www.wikidata.org/w/api.php?${p}`);
  Object.assign(entities, r.entities);
}
writeFileSync(join(out, 'entities.json'), JSON.stringify(entities));
console.log('names without a match:', names.filter((n) => !matches[n]));
console.log('names with several:', Object.entries(matches).filter(([, v]) => v.length > 1));
console.log('requests', client.requests);
