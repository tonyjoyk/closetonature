// M3a helper: for the birds and mammals in data/candidates/kerala-more-final.json, find the Wikidata item
// (by iNaturalist taxon ID, property P3151, checked against the scientific name P225), and read label,
// English Wikipedia sitelink, Red List status and images with the project's own readers.
// Writes JSON to the path given as the first argument. Slow on purpose: 2.5 s between requests.
// Usage: node scripts/candidates/m3a-wikidata.mjs <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient, ensureProxySupport } from '../fetch/lib/http.mjs';
import { readTaxon, readFormatter, parseRedirects, SPARQL_ENDPOINT, WIKIDATA_API, WIKIPEDIA_API } from '../fetch/wikidata.mjs';

ensureProxySupport();
const out = process.argv[2];
const list = JSON.parse(readFileSync(new URL('../../data/candidates/kerala-more-final.json', import.meta.url), 'utf8')).animals
  .filter((a) => a.group === 'birds' || a.group === 'mammals');
const client = createClient({ minIntervalMs: { default: 2500 }, log: console.log });

const q = `SELECT ?item ?inat ?name WHERE { VALUES ?inat { ${list.map((a) => `"${a.taxon_id}"`).join(' ')} } ?item wdt:P3151 ?inat . OPTIONAL { ?item wdt:P225 ?name } }`;
const sp = await client.json(`${SPARQL_ENDPOINT}?${new URLSearchParams({ query: q, format: 'json' })}`);
const byInat = new Map();
for (const b of sp.results.bindings) {
  const id = b.item.value.split('/').pop();
  const arr = byInat.get(b.inat.value) ?? [];
  arr.push({ id, name: b.name?.value });
  byInat.set(b.inat.value, arr);
}
const ids = [...new Set([...byInat.values()].flat().map((x) => x.id))];
const chunks = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const entities = {};
for (const part of [['P627'], ...chunks(ids, 20)]) {
  const params = new URLSearchParams({ action: 'wbgetentities', format: 'json', formatversion: '2', ids: part.join('|'), props: 'labels|aliases|claims|sitelinks/urls', languages: 'en', sitefilter: 'enwiki' });
  const res = await client.json(`${WIKIDATA_API}?${params}`);
  Object.assign(entities, res.entities);
}
const formatter = readFormatter(entities.P627);
const titles = ids.map((i) => entities[i]?.sitelinks?.enwiki?.title).filter(Boolean);
const finals = new Map();
for (const part of chunks(titles, 50)) {
  const params = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', titles: part.join('|') });
  for (const [k, v] of parseRedirects(await client.json(`${WIKIPEDIA_API}?${params}`), part)) finals.set(k, v);
}
const result = {};
for (const a of list) {
  const m = byInat.get(String(a.taxon_id)) ?? [];
  const entry = { taxon_id: a.taxon_id, scientific_name: a.scientific_name, matches: m };
  if (m.length === 1) {
    const e = entities[m[0].id];
    const t = readTaxon(e, formatter);
    entry.id = m[0].id;
    entry.p225 = t.taxonNames;
    entry.label = t.label;
    entry.enwiki = t.enwiki ? { title: finals.get(t.enwiki.title) ?? t.enwiki.title, sitelink: t.enwiki.title } : null;
    entry.risk = t.risk;
    entry.images = t.images;
  }
  result[a.scientific_name] = entry;
}
writeFileSync(out, JSON.stringify(result, null, 2));
console.log(`done, ${client.requests} requests`);
