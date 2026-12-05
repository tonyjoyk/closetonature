// M3b helper: writes data/curated/animals-more/<slug>.json for the reptiles and amphibians from
// scripts/candidates/m3b-table.json, the photo report and the look-for lines. Run after m3b-photos.mjs.
// Usage: node scripts/candidates/m3b-records.mjs <photos-report.json> [inat-photos.json]
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { RED_LIST } from '../fetch/wikidata.mjs';

const [reportFile, inatFile] = process.argv.slice(2);
const table = JSON.parse(readFileSync('scripts/candidates/m3b-table.json', 'utf8'));
const report = JSON.parse(readFileSync(reportFile, 'utf8'));
const inatPhotos = inatFile && existsSync(inatFile) ? JSON.parse(readFileSync(inatFile, 'utf8')) : {};
const look = JSON.parse(readFileSync('scripts/candidates/m3b-look-for.json', 'utf8'));
const DATE = '2026-12-05';
const WD = (q) => `https://www.wikidata.org/wiki/${q}`;
const wdSource = (q, name = 'Wikidata') => ({ name, url: WD(q), licence: 'CC0 1.0', retrieved: DATE });
mkdirSync('data/curated/animals-more', { recursive: true });
const wpUrl = (a) => a.wp?.url?.replace(/^http:/, 'https:');

const NAME_BASIS = {
  label: (a) => ({ basis: `English label of Wikidata item ${a.qid}, read on ${DATE}.`, source: wdSource(a.qid) }),
  p1843: (a) => ({ basis: `English "taxon common name" (property P1843) on Wikidata item ${a.qid}, read on ${DATE}.`, source: wdSource(a.qid) }),
  wp_title: (a) => ({ basis: `Title of the English Wikipedia article, from the sitelink on Wikidata item ${a.wp_item}, read on ${DATE}. Capital letters set to sentence case.`, source: { name: 'English Wikipedia', url: wpUrl(a), licence: 'CC BY-SA 4.0', retrieved: DATE } }),
  wp_lead: (a) => ({ basis: `The name used in the first sentence of the English Wikipedia article "${a.wp?.title ?? a.sci}", opened on ${DATE}; the article title is the scientific name. Capital letters set to sentence case.`, source: { name: 'English Wikipedia', url: wpUrl(a) ?? a.shortlist_wp.replace(/ /g, '_'), licence: 'CC BY-SA 4.0', retrieved: DATE } }),
  inat: (a) => ({ basis: `iNaturalist's English common name for taxon ${a.taxon_id} ("${a.inat_name}"), read on ${DATE}; Wikidata and Wikipedia give no English name to use. Capital letters set to sentence case${a.slug === 'chequered-keelback' ? '; Wikipedia titles the same species "Checkered keelback", the American spelling' : ''}.`, source: { name: 'iNaturalist taxa API', url: `https://api.inaturalist.org/v1/taxa/${a.taxon_id}`, licence: 'CC0 1.0 (taxon names)', retrieved: DATE } }),
};
const NAME_NOTES = {
  'wayanad-bush-frog': ' iNaturalist writes it "Waynad bush frog"; the Wikipedia spelling is used.',
  'kerala-warty-frog': ' iNaturalist agrees ("Kerala Warty Frog").',
  'skittering-frog': ' The lead gives "Indian skipper frog or skittering frog"; iNaturalist says "Common skittering frog".',
  'anamala-pit-viper': ' Wikipedia calls the same species the "Malabarian pit viper"; iNaturalist agrees with Wikidata ("Anamala Pit Viper"). Names differ between sources, so a person should check.',
  'peninsular-rock-agama': ' iNaturalist says "Rock Dragon", which is awkward; the Wikipedia title is used.',
  'fungoid-frog': ' iNaturalist says "Malabar Fungoid Frog"; the Wikipedia title is used.',
  'vub-night-frog': ' The only English name given is this acronym, which stands for Vrije Universiteit Brussel.',
  'malabar-torrent-toad': ' The lead also lists "ornate toad" and "black torrent toad"; iNaturalist agrees with this name.',
  'painted-globular-frog': ' The lead lists several names, this one among them; iNaturalist agrees.',
  'hump-nosed-viper': ' Wikidata\'s own name is "hump-nosed pit viper"; Wikipedia and iNaturalist say "hump-nosed viper".',
  'wynad-keelback': ' The spelling "Wynad" is the sources\'; the district is spelt Wayanad.',
  'two-lined-black-earth-snake': ' Wikipedia calls it "two-lined black shield-tail snake"; this is Wikidata\'s name and iNaturalist\'s.',
};
const TAXON_NOTES = {
  'ptyas mucosa': 'Wikidata\'s English label is "Ptyas mucosus", a gender variant of the same name.',
};

function riskFact(a) {
  if (a.riskmode.startsWith('held') || !a.status.length) return null;
  const code = RED_LIST[a.status[0]];
  if (!code || code === 'EX') return null;
  const many = a.nstatus > 1;
  let basis = `IUCN Red List status (property P141) on Wikidata item ${a.qid}, read on ${DATE}.`;
  if (many) basis += ` The item has ${a.nstatus} statuses; the preferred-rank one is used, as the project's Wikidata fetch does.`;
  if (a.slug === 'chequered-keelback') basis += ' Read from the item under the current name Fowlea piscator; the Wikipedia link is on the older item Xenochrophis piscator (Q2717987), which gives the same status.';
  if (a.slug === 'spotted-earth-snake') basis += ' The item spells the name "Uropeltis maculatus", a gender variant.';
  return { value: code, status: 'sourced', basis, source: { name: 'IUCN Red List category, read from Wikidata', url: WD(a.qid), licence: 'CC0 1.0', retrieved: DATE } };
}

function wikipediaFact(a) {
  if (!a.wp) return null;
  const via = a.wp_item !== a.qid ? ` Read from the item ${a.wp_item}, the older name of the same animal; item ${a.qid} has no English Wikipedia link.` : '';
  const opened = a.shortlist_wp ? ' The article was opened on the same day.' : '';
  return { value: wpUrl(a), status: 'sourced', basis: `The English Wikipedia sitelink on Wikidata item ${a.wp_item}, read on ${DATE}.${opened}${via}`, source: wdSource(a.wp_item) };
}

function photoFact(a) {
  const r = report[a.slug];
  if (r?.status === 'accepted' || r?.fact) return r.fact;
  const i = inatPhotos[a.slug];
  if (i) return i;
  return null;
}

const written = []; const dropped = [];
for (const a of table) {
  const photo = photoFact(a);
  if (!photo) { dropped.push(a.slug); continue; }
  const lf = look[a.slug];
  if (!lf) throw new Error(`no look_for for ${a.slug}`);
  const nb = NAME_BASIS[a.namesrc](a);
  const parks = a.parks;
  const rec = {
    slug: a.slug,
    group: a.group,
    scientific_name: a.sci,
    tier: 'more',
    wikidata_id: a.qid,
    kind: { value: a.kind, status: 'draft', basis: `Family ${a.family} on the iNaturalist taxon record ${a.taxon_id}, read on ${DATE}${a.genus_sub ? `; iNaturalist's group there: ${a.genus_sub.toLowerCase()}` : ''}. We mapped the family${a.group === 'reptiles' || ['Rhacophoridae'].includes(a.family) ? ' and genus' : ''} to this plain group.`, source: { name: 'iNaturalist taxa API', retrieved: DATE } },
    common_name: { value: a.common, status: 'sourced', basis: nb.basis + (NAME_NOTES[a.slug] ?? ''), source: nb.source },
  };
  const rk = riskFact(a); if (rk) rec.risk_category = rk;
  const wp = wikipediaFact(a); if (wp) rec.wikipedia = wp;
  rec.parks = { value: parks, status: 'draft', basis: parks.length ? 'exact-location sightings near this park' : 'sightings of this animal are blurred to protect it; no park source yet' };
  rec.look_for = { value: lf, status: 'draft', basis: 'written from general knowledge, not checked' };
  rec.photo = photo;
  writeFileSync(`data/curated/animals-more/${a.slug}.json`, JSON.stringify(rec, null, 2) + '\n');
  written.push(a.slug);
}
console.log(`written ${written.length}; not written: ${dropped.join(', ') || 'none'}`);
