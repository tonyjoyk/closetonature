import { politeGet } from './polite-fetch.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url).pathname;
const out = root + 'states/goa/data/sources/g1/';
const shared = ['bengal-tiger','leopard','gaur','sloth-bear','dhole','sambar','spotted-deer','malabar-giant-squirrel','bonnet-macaque','smooth-coated-otter','king-cobra','indian-rock-python','bengal-monitor','mugger-crocodile','malabar-pit-viper'];
const ids = {};
for (const s of shared) ids[s] = JSON.parse(readFileSync(`${root}data/curated/animals/${s}.json`)).wikidata_id;
Object.assign(ids, { muntjac:'Q533451','four-horned-antelope':'Q273580','indian-pangolin':'Q752467','grey-slender-loris':'Q262590','black-footed-grey-langur':'Q980085','humpback-dolphin':'Q3017051','hump-nosed-pit-viper':'Q2715959','olive-ridley-turtle':'Q282385' });
const snap = {};
for (const [slug, q] of Object.entries(ids)) {
  const j = JSON.parse(await politeGet(`https://www.wikidata.org/wiki/Special:EntityData/${q}.json`));
  const e = j.entities[q];
  const p141 = (e.claims.P141 || []).map((c) => c.mainsnak.datavalue?.value?.id);
  snap[slug] = { qid: q, label: e.labels.en?.value ?? null, sci: (e.claims.P225 || []).map((c) => c.mainsnak.datavalue?.value), p141, enwiki: e.sitelinks.enwiki?.title ?? null, retrieved: '2026-12-05' };
  console.log(slug, JSON.stringify(snap[slug]));
}
writeFileSync(out + 'animals-wikidata.json', JSON.stringify(snap, null, 1));
