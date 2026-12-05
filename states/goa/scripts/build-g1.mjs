// Writes Goa dataset A (parks, mammals, reptiles) under states/goa/data/curated/.
// Reads: Kerala curated animals (global facts, copied unchanged), Kerala sources/wikidata.json (Wikipedia links),
// and the snapshots in states/goa/data/sources/g1/ (Wikidata and Wikipedia, fetched 5 Dec 2026).
// Every Goa-specific fact is a draft written from the sources named in its basis. No URL is written unless it was opened.
import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../../../', import.meta.url).pathname;
const G1 = ROOT + 'states/goa/data/sources/g1/';
const OUT = ROOT + 'states/goa/data/curated/';
const DATE = '2026-12-05';
const wd = (q) => ({ name: 'Wikidata', url: `https://www.wikidata.org/wiki/Special:EntityData/${q}.json`, licence: 'CC0 1.0', retrieved: DATE });
const draft = (value, basis) => ({ value, status: 'draft', basis });
const save = (path, obj) => writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
const j = (p) => JSON.parse(readFileSync(p, 'utf8'));

// ------------------------------------------------------------------ parks
const WP = (t) => ({ name: 'English Wikipedia', url: `https://en.wikipedia.org/wiki/${t}`, licence: 'CC BY-SA 4.0', retrieved: DATE });
const parks = [
  { slug: 'mhadei', q: 'Q6826847', label: 'Mhadei Wildlife Sanctuary', short: 'Mhadei', kind: 'wildlife-sanctuary', lat: 15.5717, lon: 74.1708, area: 208.48, areaNote: '208.48 square kilometres', wp: 'Mhadei_Wildlife_Sanctuary',
    kindBasis: 'Mhadei is a wildlife sanctuary, from the Wikidata label and the English Wikipedia article. Proposed tiger reserve. Not notified yet.' },
  { slug: 'bhagwan-mahaveer-mollem', q: 'Q2397554', label: 'Bhagwan Mahaveer Sanctuary and Mollem National Park', short: 'Mollem', kind: 'wildlife-sanctuary', lat: 15.3736, lon: 74.2586, area: 240, areaNote: '240 square kilometres for the sanctuary; Mollem National Park (107 square kilometres) lies inside it', wp: 'Bhagwan_Mahaveer_Sanctuary_and_Mollem_National_Park',
    kindBasis: 'One place for the 240 square kilometre sanctuary and the Mollem National Park inside it (PRD, Parks). Wikidata item Q2397554 is typed national park; the larger area is the sanctuary, so the kind is the sanctuary.' },
  { slug: 'netravali', q: 'Q16887542', label: 'Netravali Wildlife Sanctuary', short: 'Netravali', kind: 'wildlife-sanctuary', lat: 15.1085, lon: 74.2561, area: 211, areaNote: 'about 211 square kilometres', wp: 'Netravali_Wildlife_Sanctuary',
    kindBasis: 'Netravali is a wildlife sanctuary, from the Wikidata label and the English Wikipedia article.' },
  { slug: 'cotigao', q: 'Q5175367', label: 'Cotigao Wildlife Sanctuary', short: 'Cotigao', kind: 'wildlife-sanctuary', lat: 14.976, lon: 74.206, area: 85.65, areaNote: '85.65 square kilometres', wp: 'Cotigao_Wildlife_Sanctuary',
    kindBasis: 'Cotigao is a wildlife sanctuary, from the Wikidata label and the English Wikipedia article. Its Wikidata type, wildlife refuge, is odd, so the kind is not sourced.' },
  { slug: 'bondla', q: 'Q4941423', label: 'Bondla Wildlife Sanctuary', short: 'Bondla', kind: 'wildlife-sanctuary', lat: 15.4268, lon: 74.1136, area: 7.98, areaNote: '7.98 square kilometres', wp: 'Bondla_Wildlife_Sanctuary',
    kindBasis: 'Bondla is a wildlife sanctuary with the only zoo in Goa inside it, from the Wikidata label and the English Wikipedia article.' },
  { slug: 'salim-ali', q: 'Q4806672', label: 'Salim Ali Bird Sanctuary.', nameOverride: 'Dr Salim Ali Bird Sanctuary', short: 'Salim Ali', kind: 'bird-sanctuary', lat: 15.5146, lon: 73.8575, area: 1.78, areaNote: '178 hectares (1.78 square kilometres)', wp: 'Salim_Ali_Bird_Sanctuary',
    kindBasis: 'Salim Ali is a bird sanctuary, from the Wikidata label and the English Wikipedia article.' },
];
for (const p of parks) {
  const ent = j(G1 + `${p.q}.json`).entities[p.q];
  const c = ent.claims.P625[0].mainsnak.datavalue.value;
  if (Math.abs(c.latitude - p.lat) > 1e-3 || Math.abs(c.longitude - p.lon) > 1e-3) throw new Error('position mismatch ' + p.slug);
  if (ent.labels.en.value !== p.label) throw new Error('label mismatch ' + p.slug + ': ' + ent.labels.en.value);
  const r = Math.ceil(Math.sqrt(p.area / Math.PI) * 10) / 10;
  const file = {
    slug: p.slug,
    wikidata_id: p.q,
    name: p.nameOverride
      ? draft(p.nameOverride, `Official name with the title Dr, from general knowledge. The English label of Wikidata item ${p.q} is "${p.label}", with a stray full stop, so it is not sourced as it stands.`)
      : { value: p.label, status: 'sourced', basis: `Matches the English label of Wikidata item ${p.q}, fetched on 5 Dec 2026.`, source: wd(p.q) },
    short_name: draft(p.short, 'Short name for map pins, chosen for Goa; not from a source.'),
    kind: draft(p.kind, p.kindBasis),
    position: { value: { lon: p.lon, lat: p.lat }, status: 'sourced', basis: `Coordinates (P625) of Wikidata item ${p.q}, fetched on 5 Dec 2026.`, source: wd(p.q) },
    radius_km: { value: r, status: 'sourced', basis: `Radius of a circle with the same area as the protected area, ${p.areaNote}, rounded up to 0.1 km. Area from the English Wikipedia article, read on 5 Dec 2026.`, source: WP(p.wp) },
  };
  save(OUT + `parks/${p.slug}.json`, file);
}

// ------------------------------------------------------------------ animals
const wikiSrc = j(ROOT + 'data/sources/wikidata.json').animals;
const RISK_FROM_P141 = { Q278113: 'VU', Q211005: 'LC', Q719675: 'NT', Q96377276: 'EN', Q11394: 'EN' };
const wdSnap = j(G1 + 'animals-wikidata.json');
const mv = j(G1 + 'Q-muntiacus-vaginalis.json');

const PARKWAY = {
  cotigao: { kind: 'viewpoint', text: 'Treetop watchtower above a waterhole at Cotigao, best at dawn and dusk', park: 'cotigao', risky: false },
  'bhagwan-mahaveer-mollem': { kind: 'other', text: 'Forest paths at Mollem; ask the entry staff which routes are open', park: 'bhagwan-mahaveer-mollem', risky: false },
  bondla: { kind: 'trek', text: 'Nature trails with a local guide at Bondla', park: 'bondla', risky: false },
  'salim-ali': { kind: 'viewpoint', text: 'Paved mangrove walk at Dr Salim Ali Bird Sanctuary', park: 'salim-ali', risky: false },
};
const WAYS_BASIS = 'General knowledge of how visitors see this animal in these parks. The trail, watchtower and walk were read on the parks\' English Wikipedia articles on 5 Dec 2026, not on the parks\' own pages. No operator, price, safari, boat ride or timing is stated.';
const HOW_BASIS = 'General knowledge of watching this animal in Goa; not checked against a field guide.';
const BEST_BASIS = 'General knowledge of when this animal is easier to see; the English Wikipedia article for Bondla gives October to March as the best months to visit. Not checked.';
const SUP = 'Listed for these parks in the English Wikipedia articles of the parks (read 5 Dec 2026) and in the Goa research inputs. Not checked on a park page. The GBIF and evidence steps have not run yet.';
const DRY = [12, 1, 2, 3, 4], WIN = [10, 11, 12, 1, 2, 3], ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MOLLEM = 'bhagwan-mahaveer-mollem';

const goaPart = {
  // ---- shared with Kerala
  'bengal-tiger': { spot: [1, 'Editor\'s estimate: the Goa research inputs count 1 GBIF record since 2015 in Goa\'s box, so the score is capped (proposed REQ-06 cap of 4). Tigers here are few and cross from Karnataka.'],
    parks: [['mhadei', MOLLEM], SUP], notes: { mhadei: 'Very seldom seen here.', [MOLLEM]: 'Very seldom seen here. Tigers also cross from Karnataka.' },
    how: ['Best time: Dawn and dusk, when tigers are most active.', 'Season: The dry months, when animals gather near water.', 'Look for: Pugmarks in soft mud near streams.', 'Listen for: Alarm calls from sambar and langurs.', 'Bring: Binoculars. Tigers are very seldom seen in Goa.'] },
  leopard: { spot: [2, 'Editor\'s estimate: leopards are shy and mostly active at night; the Goa research inputs count 7 GBIF records since 2015.'],
    best: ['bhagwan-mahaveer-mollem', DRY, 'dawn or dusk'], parks: [[MOLLEM, 'mhadei', 'netravali', 'bondla'], SUP],
    how: ['Best time: Dawn and dusk.', 'Season: The dry months, December to April, when the forest is more open.', 'Look for: Pugmarks on forest tracks. Mollem is known for a rare black form.', 'Listen for: A rasping call like wood being sawn, and alarm calls from langurs.', 'Bring: Binoculars.'] },
  gaur: { spot: [4, 'Editor\'s estimate: the Goa research inputs count 20 GBIF records since 2015; herds keep to forest and are seen less often than in Kerala\'s open lake shores.'],
    best: ['netravali', DRY, 'early morning or late afternoon'], parks: [['bondla', MOLLEM, 'netravali', 'mhadei'], SUP + ' Bondla comes from the research inputs only; its Wikipedia article places gaur in the zoo.'],
    how: ['Best time: Early morning and late afternoon, when herds come out to feed.', 'Season: December to April, when herds visit streams and clearings.', 'Look for: Dark brown bulls with white lower legs, as if wearing socks.', 'Listen for: Loud snorts when a herd is startled, and branches crashing.', 'Bring: Binoculars.'] },
  'sloth-bear': { spot: [1, 'Editor\'s estimate: the Goa research inputs count 1 GBIF record since 2015, so the score is capped (proposed REQ-06 cap of 4).'],
    best: ['mhadei', DRY, 'dusk or early morning'], parks: [['mhadei'], 'Listed for Mhadei in its English Wikipedia article (read 5 Dec 2026). Netravali, named in the research inputs, is left out because its article does not mention the bear. Not checked on a park page.'],
    how: ['Best time: Dusk and early morning.', 'Season: The dry months, when bears dig for termites.', 'Look for: Broken termite mounds and claw marks on trees.', 'Listen for: Loud sucking and huffing sounds as it feeds on termites.', 'Bring: Binoculars.'] },
  dhole: { spot: [2, 'Editor\'s estimate: packs roam widely; the Goa research inputs count 3 GBIF records since 2015.'],
    best: ['mhadei', DRY, 'early morning'], parks: [['mhadei', MOLLEM], SUP + ' The articles call it the wild dog.'],
    how: ['Best time: Early morning, when packs hunt.', 'Season: The dry months.', 'Look for: A rusty red wild dog with a bushy black-tipped tail, usually in a pack.', 'Listen for: Whistling calls that pack members use to keep in touch.', 'Bring: Binoculars.'] },
  sambar: { spot: [4, 'Editor\'s estimate: the Goa research inputs count 7 GBIF records since 2015; sambar are shy in the forest.'],
    best: [MOLLEM, DRY, 'early morning or dusk'], parks: [[MOLLEM], 'Listed for Mollem in the English Wikipedia article (read 5 Dec 2026) and in the Goa research inputs. At Bondla the article lists sambar only in the zoo. Not checked on a park page.'],
    how: ['Best time: Early morning and dusk.', 'Season: December to April, when deer stay close to water.', 'Look for: A large dark brown deer; stags have big branched antlers.', 'Listen for: A loud, honking bell call when it senses danger.', 'Bring: Binoculars.'] },
  'spotted-deer': { spot: [5, 'Editor\'s estimate: the Goa research inputs count 12 GBIF records since 2015; herds roam the forest at Bondla and Mollem.'],
    best: ['bondla', WIN, 'early morning or late afternoon'], parks: [['bondla', MOLLEM], SUP],
    how: ['Best time: Early morning and late afternoon.', 'Season: October to March, the better months for sanctuary visits.', 'Look for: A golden brown deer covered in white spots, often in herds near clearings.', 'Listen for: A sharp alarm bark when a predator is near.', 'Bring: Binoculars.'] },
  'malabar-giant-squirrel': { spot: [7, 'Editor\'s estimate: the Goa research inputs count 124 GBIF records since 2015; the squirrel is loud and large, high in the trees.'],
    best: ['bondla', WIN, 'early morning'], parks: [['bondla', MOLLEM, 'mhadei'], 'Listed for these parks in their English Wikipedia articles (read 5 Dec 2026). Netravali, named in the research inputs, is left out because its article does not mention the squirrel. Not checked on a park page.'],
    how: ['Best time: Early morning and late afternoon.', 'Season: October to March, outside the monsoon.', 'Look for: A large squirrel in maroon, cream and black, with a long bushy tail, high in the trees.', 'Listen for: A loud, rattling call that carries far through the forest.', 'Bring: Binoculars.'] },
  'bonnet-macaque': { spot: [6, 'Editor\'s estimate: the Goa research inputs count 113 GBIF records since 2015; troops are easy to find in forest and near roads.'],
    best: [MOLLEM, ALL, 'daytime'], parks: [[MOLLEM, 'mhadei'], SUP],
    how: ['Best time: Any time of day.', 'Season: All year.', 'Look for: A brown monkey with a cap of hair parted in the middle.', 'Listen for: Chattering and squeals from the troop.', 'Bring: Bags you can close.'] },
  'smooth-coated-otter': { spot: [2, 'Editor\'s estimate: the Goa research inputs count 33 GBIF records since 2015, but no place is verified.'], noBest: true,
    parks: [['salim-ali'], 'PLACE NOT VERIFIED. No park article read on 5 Dec 2026 mentions the otter, and the Goa research inputs say "unverified". Salim Ali is the closest fit (Mandovi river estuary, mangroves) and is a guess to be tested by the evidence step.'],
    notes: { 'salim-ali': 'Park link not confirmed yet.' }, noWays: true,
    how: ['Best time: Early morning.', 'Season: The dry months.', 'Look for: A family group swimming with heads up, or sleek brown bodies on rocks at the water\'s edge.', 'Listen for: High chirps and whistles between family members.', 'Bring: Binoculars.'] },
  'king-cobra': { spot: [1, 'Editor\'s estimate: the Goa research inputs count 1 GBIF record since 2015, so the score is capped (proposed REQ-06 cap of 4). A shy forest snake.'],
    best: [MOLLEM, [3, 4, 5], 'warm mornings'], parks: [[MOLLEM, 'mhadei'], SUP + ' The Mollem article calls the sanctuary famous for its snakes, particularly the king cobra.'],
    how: ['Best time: Warm mornings, when snakes move to bask.', 'Season: The months before the monsoon, March to May.', 'Look for: A very long olive or brown snake with pale bands, in forest near streams.', 'Listen for: Rustling in dry leaves on the forest floor.', 'Bring: Binoculars.'] },
  'indian-rock-python': { spot: [1, 'Editor\'s estimate: the Goa research inputs count 57 GBIF records since 2015, but pythons lie hidden and still, so seldom seen on a visit.'], noBest: true,
    parks: [[MOLLEM, 'mhadei'], SUP],
    how: ['Best time: Warm mornings, when it basks near water.', 'Season: The dry months.', 'Look for: A thick, heavy snake with a pattern of brown blotches, coiled near water or in a tree hollow.', 'Bring: Binoculars.'] },
  'bengal-monitor': { spot: [3, 'Editor\'s estimate: the Goa research inputs count 68 GBIF records since 2015, but no park is verified.'], noBest: true, noWays: true,
    parks: [[MOLLEM], 'PLACE NOT VERIFIED. No park article read on 5 Dec 2026 mentions the monitor, and the Goa research inputs say "unverified". Mollem, the largest park, is a guess to be tested by the evidence step.'],
    notes: { [MOLLEM]: 'Park link not confirmed yet.' },
    how: ['Best time: Mid-morning, when it basks in the sun.', 'Season: December to April.', 'Look for: A large grey-brown lizard with a long tail and a forked tongue, on paths, tree trunks and walls.', 'Listen for: Rustling in dry leaves as it forages.', 'Bring: Binoculars.'] },
  'mugger-crocodile': { spot: [2, 'Editor\'s estimate: the Goa research inputs count 125 GBIF records since 2015, but no park is verified.'], noBest: true, noWays: true,
    parks: [['netravali'], 'PLACE NOT VERIFIED. No park article read on 5 Dec 2026 mentions wild muggers (the Bondla article lists one only in the zoo), and the Goa research inputs say "unverified". Netravali, which has perennial streams, is a guess to be tested by the evidence step.'],
    notes: { netravali: 'Park link not confirmed yet.' },
    how: ['Best time: Late morning, when crocodiles bask on banks and rocks.', 'Season: The dry months, when water levels are low.', 'Look for: A broad snout and a dark back lying still on a sandbank or a rock in the river.', 'Bring: Binoculars.'] },
  'malabar-pit-viper': { spot: [1, 'Editor\'s estimate: the Goa research inputs count 0 GBIF records since 2015, so the score is capped (proposed REQ-06 cap of 4). The snake sits still on low branches.'],
    best: ['cotigao', [6, 7, 8, 9, 10, 11], 'evening'], parks: [['cotigao', MOLLEM, 'mhadei'], SUP],
    how: ['Best time: Evening and after rain, when it waits for prey.', 'Season: The monsoon and the months after it, June to November.', 'Look for: A short, stout snake in green, brown or orange, coiled on a low branch near a stream.', 'Bring: A torch for the forest shade, and binoculars.'] },
};

const sharedOrder = Object.keys(goaPart);
function sharedAnimal(slug) {
  const k = j(ROOT + `data/curated/animals/${slug}.json`);
  const g = goaPart[slug];
  const out = { slug: k.slug, group: k.group, scientific_name: k.scientific_name };
  if (k.wikidata_id) out.wikidata_id = k.wikidata_id;
  out.common_name = k.common_name;
  const w = wikiSrc[slug]?.wikipedia;
  if (w) out.wikipedia = w;
  if (k.risk_category) out.risk_category = k.risk_category;
  if (k.trend) out.trend = k.trend;
  out.spotting = draft({ score: g.spot[0], method_version: 'demo-1' }, g.spot[1]);
  if (g.best && !g.noBest) out.best_chance = draft({ park: g.best[0], months: g.best[1], time_of_day: g.best[2] }, BEST_BASIS);
  out.how_to_spot = draft(g.how, HOW_BASIS);
  const rows = g.noWays ? [] : g.parks[0].map((p) => PARKWAY[p]).filter(Boolean);
  if (rows.length) out.ways_to_see = draft(rows, WAYS_BASIS);
  out.parks = draft(g.parks[0], g.parks[1]);
  if (g.notes) out.park_notes = draft(g.notes, 'A short note written for Goa from the same general knowledge and Wikipedia reading as the park list; not checked.');
  if (k.favourite_food) out.favourite_food = k.favourite_food;
  if (k.relatives) out.relatives = k.relatives;
  const also = [...new Set(['Kerala', ...k.also_found_in.value.filter((x) => x !== 'Goa')])].slice(0, 5);
  out.also_found_in = draft(also, 'Places within its wild range from the Kerala file, with Goa left out and Kerala added first; general knowledge, not checked.');
  return out;
}
for (const s of sharedOrder) save(OUT + `animals/${s}.json`, sharedAnimal(s));

// ---- new for Goa
const newDefs = [
  { slug: 'indian-muntjac', group: 'mammals', sci: 'Muntiacus vaginalis', q: mv.id, snap: { label: mv.label, p141: mv.p141, enwiki: mv.enwiki },
    name: ['Indian muntjac', `Common name from the Goa PRD and general knowledge (also called barking deer). The English label of Wikidata item ${mv.id} is the scientific name, so it is not sourced. The research inputs list Muntiacus muntjak, but English Wikipedia (read 5 Dec 2026) says that name now covers only Southeast Asian populations and the Indian ones are Muntiacus vaginalis, so this file uses that item.`],
    trend: null, spot: [2, 'Editor\'s estimate: the Goa research inputs count 0 GBIF records since 2015 (under the older name), so the score is capped (proposed REQ-06 cap of 4). A shy deer of the forest floor.'],
    best: [MOLLEM, DRY, 'dawn or dusk'], parks: [[MOLLEM], 'Listed for Mollem in the English Wikipedia article (read 5 Dec 2026) as barking deer, and in the Goa research inputs. Not checked on a park page.'],
    how: ['Best time: Dawn and dusk.', 'Season: The dry months, December to April.', 'Look for: A small reddish brown deer with short antlers, alone or in pairs, at the forest edge.', 'Listen for: A sharp, dog-like bark when it is alarmed.', 'Bring: Binoculars.'],
    food: 'Grass, fruit, shoots and seeds.', rel: ['Southern red muntjac', 'Reeves\'s muntjac', 'Sambar', 'Spotted deer'], also: ['Kerala', 'Karnataka', 'Tamil Nadu', 'Sri Lanka', 'Nepal'] },
  { slug: 'four-horned-antelope', group: 'mammals', sci: 'Tetracerus quadricornis', name: ['Four-horned antelope', 'Common English name, matching the English Wikipedia article title. The English label of the Wikidata item is the scientific name, so it is not sourced.'],
    trend: ['falling', 'worldwide', 'The IUCN assessment describes the population as decreasing, from general knowledge.'], spot: [1, 'Editor\'s estimate: the Goa research inputs count 0 GBIF records since 2015, so the score is capped (proposed REQ-06 cap of 4). A shy, small antelope.'],
    best: ['cotigao', DRY, 'early morning'], parks: [['cotigao', 'netravali'], SUP + ' The Netravali article names it and the Cotigao article lists it.'],
    how: ['Best time: Early morning, near waterholes.', 'Season: The dry months, when animals visit water.', 'Look for: A small, slim, yellowish brown antelope; males have two pairs of short horns.', 'Listen for: A soft rustle in the undergrowth; it flees with a low, quick bound.', 'Bring: Binoculars.'],
    food: 'Grass, leaves, flowers and fruit.', rel: ['Nilgai', 'Blackbuck', 'Chinkara'], also: ['Karnataka', 'Maharashtra', 'Madhya Pradesh', 'Odisha', 'Nepal'] },
  { slug: 'indian-pangolin', group: 'mammals', sci: 'Manis crassicaudata', nameSourced: true,
    trend: ['falling', 'worldwide', 'The IUCN assessment describes the population as decreasing, from general knowledge.'], spot: [1, 'Editor\'s estimate: the Goa research inputs count 0 GBIF records since 2015, so the score is capped (proposed REQ-06 cap of 4). A shy animal that is active at night.'], noBest: true,
    parks: [['cotigao', 'mhadei', MOLLEM], SUP], noteMap: { cotigao: 'Active at night, so very seldom seen on a day visit.' },
    how: ['Best time: Night, so a daytime visit is unlikely to find one.', 'Season: All year.', 'Look for: Burrow openings and torn-open termite mounds.', 'Bring: Binoculars.'],
    food: 'Termites and ants.', rel: ['Chinese pangolin', 'Philippine pangolin', 'Sunda pangolin', 'Ground pangolin'], also: ['Kerala', 'Karnataka', 'Tamil Nadu', 'Sri Lanka', 'Pakistan'] },
  { slug: 'grey-slender-loris', group: 'mammals', sci: 'Loris lydekkerianus', name: ['Grey slender loris', 'Common English name, with Indian spelling of the English Wikipedia article title "Gray slender loris". The English label of the Wikidata item is the scientific name, so it is not sourced.'],
    trend: ['falling', 'worldwide', 'The IUCN assessment describes the population as decreasing, from general knowledge.'], spot: [2, 'Editor\'s estimate: the Goa research inputs count 7 GBIF records since 2015; a small animal active at night.'], noBest: true,
    parks: [['cotigao', 'mhadei', MOLLEM], SUP], noteMap: { cotigao: 'Active at night, so very seldom seen on a day visit.' },
    how: ['Best time: Night, so a daytime visit is unlikely to find one.', 'Season: All year.', 'Look for: Round, wide eyes that shine in torchlight, in the branches.', 'Bring: Binoculars.'],
    food: 'Insects, small lizards, eggs, fruit and leaves.', rel: ['Red slender loris', 'Slow loris', 'Potto'], also: ['Kerala', 'Karnataka', 'Tamil Nadu', 'Andhra Pradesh', 'Sri Lanka'] },
  { slug: 'black-footed-grey-langur', group: 'mammals', sci: 'Semnopithecus hypoleucos', name: ['Black-footed grey langur', 'Common English name, with Indian spelling of the English Wikipedia article title "Black-footed gray langur". The English label of the Wikidata item is the scientific name, so it is not sourced.'],
    trend: null, spot: [7, 'Editor\'s estimate: the Goa research inputs count 109 GBIF records since 2015; troops live at the forest edge and are easy to find.'],
    best: ['bondla', WIN, 'daytime'], parks: [['bondla', MOLLEM], SUP + ' The Bondla article names the Black-footed gray langur; the Mollem article says common langur.'],
    how: ['Best time: Daytime, when troops feed in the trees.', 'Season: October to March, the better months for sanctuary visits.', 'Look for: A pale grey monkey with a black face, black hands and black feet, and a very long tail.', 'Listen for: Loud whoops and the crash of heavy bodies leaping between branches.', 'Bring: Binoculars.'],
    food: 'Leaves, fruit, flowers and seeds.', rel: ['Hanuman langur', 'Nilgiri langur', 'Purple-faced langur'], also: ['Karnataka', 'Maharashtra', 'Kerala', 'Tamil Nadu'] },
  { slug: 'indian-ocean-humpback-dolphin', group: 'mammals', sci: 'Sousa plumbea', nameSourced: true,
    trend: ['falling', 'worldwide', 'The IUCN assessment describes the population as decreasing, from general knowledge.'], spot: [2, 'Editor\'s estimate: the Goa research inputs count 29 GBIF records since 2015, but sightings are off the coast and not in the six core parks.'], noBest: true,
    parks: [['salim-ali'], 'PLACEHOLDER, NEEDS THE OWNER\'S DECISION. The animal lives off the coast, outside all six core parks (PRD option C covers coastal sites). The schema needs at least one park, so Salim Ali on the Mandovi estuary stands in. Not verified.'],
    noteMap: { 'salim-ali': 'Seen at sea or in the estuary mouth, not inside the sanctuary. Park link not confirmed.' },
    how: ['Best time: Calm mornings at sea.', 'Season: October to March, the calmer months at sea.', 'Look for: A grey back with a hump and a long beak, rolling at the surface.', 'Bring: Binoculars and a hat.'],
    food: 'Fish and squid.', rel: ['Indo-Pacific humpback dolphin', 'Atlantic humpback dolphin', 'Australian humpback dolphin', 'Bottlenose dolphin'], also: ['Kerala', 'Karnataka', 'Gujarat', 'Oman', 'South Africa'] },
  { slug: 'hump-nosed-pit-viper', group: 'reptiles', sci: 'Hypnale hypnale', name: ['Hump-nosed pit viper', 'Common English name used in the English Wikipedia articles of Cotigao and Mollem. The English label of the Wikidata item is the scientific name, so it is not sourced.'],
    trend: null, spot: [2, 'Editor\'s estimate: the Goa research inputs count 93 GBIF records since 2015; a small snake that rests among leaf litter and is hard to see.'],
    best: ['cotigao', [6, 7, 8, 9, 10, 11], 'evening'], parks: [['cotigao', MOLLEM, 'mhadei'], SUP],
    how: ['Best time: Evening and after rain.', 'Season: The monsoon and the months after it, June to November.', 'Look for: A small, stout, brown snake with a raised, upturned snout, among dead leaves.', 'Bring: A torch for the forest shade, and binoculars.'],
    food: 'Frogs, lizards and small rodents.', rel: ['Malabar pit viper', 'Green pit viper', 'Russell\'s viper'], also: ['Kerala', 'Karnataka', 'Tamil Nadu', 'Sri Lanka'] },
  { slug: 'olive-ridley-turtle', group: 'reptiles', sci: 'Lepidochelys olivacea', name: ['Olive ridley turtle', 'Common English name, matching the English Wikipedia article title "Olive ridley sea turtle" without "sea". The English label of the Wikidata item is the scientific name, so it is not sourced.'],
    trend: null, spot: [1, 'Editor\'s estimate: the Goa research inputs count 4 GBIF records since 2015; nesting is seasonal and on beaches outside the six core parks.'], noBest: true,
    parks: [['cotigao'], 'PLACEHOLDER, NEEDS THE OWNER\'S DECISION. Olive ridleys nest on beaches, outside all six core parks (PRD option C covers coastal sites). The schema needs at least one park, so Cotigao, the southernmost sanctuary, stands in. Not verified.'],
    noteMap: { cotigao: 'Nests on beaches, not inside the sanctuary. Park link not confirmed.' },
    how: ['Best time: Night or early morning on a nesting beach.', 'Season: The cooler months, from about November to March.', 'Look for: Flipper tracks in the sand running from the sea to a nest.', 'Bring: A red-light torch and a quiet manner.'],
    food: 'Crabs, shrimp, jellyfish and algae.', rel: ['Kemp\'s ridley turtle', 'Green turtle', 'Loggerhead turtle', 'Hawksbill turtle', 'Leatherback turtle'], also: ['Odisha', 'Kerala', 'Tamil Nadu', 'Sri Lanka', 'Costa Rica'] },
];
for (const d of newDefs) {
  const snap = d.snap ?? wdSnap[d.slug === 'indian-ocean-humpback-dolphin' ? 'humpback-dolphin' : d.slug];
  const q = d.q ?? snap.qid;
  if (!d.q && !snap.sci.includes(d.sci)) throw new Error('sci mismatch ' + d.slug);
  const cat = RISK_FROM_P141[snap.p141[0]];
  if (!cat) throw new Error('no category for ' + d.slug);
  const enwiki = snap.enwiki.replace(/ /g, '_');
  const f = { slug: d.slug, group: d.group, scientific_name: d.sci, wikidata_id: q };
  f.common_name = d.nameSourced
    ? { value: snap.label, status: 'sourced', basis: `Matches the English label of Wikidata item ${q}, fetched on 5 Dec 2026.`, source: wd(q) }
    : draft(d.name[0], d.name[1]);
  f.wikipedia = { value: `https://en.wikipedia.org/wiki/${enwiki}`, status: 'sourced', basis: `English Wikipedia sitelink of Wikidata item ${q}, fetched on 5 Dec 2026.`, source: wd(q) };
  f.risk_category = { value: cat, status: 'sourced', basis: `IUCN Red List status (P141) on Wikidata item ${q}, fetched on 5 Dec 2026.`, source: { ...wd(q), name: 'IUCN Red List category, read from Wikidata' } };
  if (d.trend) f.trend = draft({ direction: d.trend[0], scope: d.trend[1] }, d.trend[2]);
  f.spotting = draft({ score: d.spot[0], method_version: 'demo-1' }, d.spot[1]);
  if (d.best && !d.noBest) f.best_chance = draft({ park: d.best[0], months: d.best[1], time_of_day: d.best[2] }, BEST_BASIS);
  f.how_to_spot = draft(d.how, HOW_BASIS);
  const rows = (d.noBest ? [] : d.parks[0].map((p) => PARKWAY[p]).filter(Boolean));
  if (rows.length) f.ways_to_see = draft(rows, WAYS_BASIS);
  f.parks = draft(d.parks[0], d.parks[1]);
  if (d.noteMap) f.park_notes = draft(d.noteMap, 'A short note written for Goa from general knowledge and the Wikipedia reading named above; not checked.');
  f.favourite_food = draft(d.food, 'General knowledge of its diet.');
  f.relatives = draft(d.rel, 'Other animals in the same group, from general knowledge.');
  f.also_found_in = draft(d.also, 'Places within its wild range, from general knowledge.');
  save(OUT + `animals/${d.slug}.json`, f);
}
console.log('written', sharedOrder.length, 'shared and', newDefs.length, 'new animals;', parks.length, 'parks');
