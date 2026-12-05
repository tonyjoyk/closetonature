// Audit M5 helper: reads the Red List status iNaturalist shows for light records that have no risk.
// Usage: node scripts/candidates/m5-inat-risk.mjs <slug> [<slug> ...]. Prints one line per record; changes nothing.
import { readFileSync } from 'node:fs';
import { ProxyAgent, setGlobalDispatcher } from 'undici';
if (process.env.HTTPS_PROXY) setGlobalDispatcher(new ProxyAgent(process.env.HTTPS_PROXY));
const slugs = process.argv.slice(2);
const out = {};
for (const slug of slugs) {
  const d = JSON.parse(readFileSync(`data/curated/animals-more/${slug}.json`, 'utf8'));
  const url = `https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(d.scientific_name)}&rank=species&per_page=5`;
  const r = await fetch(url, { headers: { 'User-Agent': 'CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)' } });
  if (!r.ok) { out[slug] = { error: r.status }; console.log(slug, 'HTTP', r.status); if ([401, 403, 429].includes(r.status)) break; continue; }
  const j = await r.json();
  const t = j.results.find((x) => x.name === d.scientific_name);
  out[slug] = t ? { taxon_id: t.id, name: t.name, common: t.preferred_common_name, cs: t.conservation_status ? { status: t.conservation_status.status, authority: t.conservation_status.authority, iucn: t.conservation_status.iucn, place: t.conservation_status.place?.name ?? null, url: t.conservation_status.url ?? null } : null, url } : { nomatch: j.results.map((x) => x.name), url };
  console.log(slug, JSON.stringify(out[slug]));
  await new Promise((s) => setTimeout(s, 2500));
}
