// Shortlist of "More to spot" animals (plan docs/research/2026-12-05-more-animals/, step M1).
// Chosen by rule, from data, never from memory. A person checks the result afterwards (step M2).
//
// Sources (public APIs only, one request per second, well under iNaturalist's guidance of about 60 a minute):
//   - iNaturalist API: species seen in Kerala (research grade), observers per species, exact-location records
//     inside each of our 17 parks, conservation status, checklist entries, photo licences.
//   - Wikipedia and Wikimedia Commons: the fallback photo, checked with the same licence reader the photo
//     fetch uses (scripts/fetch/photos.mjs).
//
// Exact-location rule for park records (same idea as scripts/fetch/gbif.mjs): not obscured, not hidden by
// the species' own privacy setting, not captive, since 2015, position accuracy known and smaller than
// min(5 km, park radius). Blurred and unknown-accuracy records never count.
//
// Score (0 to 100) = 100 x (0.4 appeal + 0.4 findability + 0.2 specialness), each part 0 to 1:
//   appeal       = 0.5 min(1, log10(1+records)/4) + 0.5 min(1, log10(1+observers)/3)   (Kerala-wide, research grade)
//   findability  = 0.5 min(1, parks/4) + 0.5 min(1, log10(1+park observers)/2)         (parks with 3 or more exact records)
//   specialness  = 0.5 if threatened (VU, EN, CR) + 0.5 if a source says Western Ghats endemic
//
// Usage: node scripts/candidates/shortlist.mjs [--cache <dir>] [--max-species <n>] [--no-photo-fallback]
// The cache holds raw answers so a stopped run can resume. Delete it to refetch everything.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMONS_API, WIKIPEDIA_API, parseImageInfo, parsePageImages } from '../fetch/photos.mjs';
import { HttpError, NetworkError, createClient, ensureProxySupport } from '../fetch/lib/http.mjs';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const INAT = 'https://api.inaturalist.org/v1';

// ---------------------------------------------------------------- settings (edit here)

export const GROUPS = {
  mammals: { iconic: 'Mammalia', floor: 12 },
  birds: { iconic: 'Aves', floor: 28 },
  reptiles: { iconic: 'Reptilia', floor: 18 },
  amphibians: { iconic: 'Amphibia', floor: 14 },
};
export const SETTINGS = {
  target: 72, // about 72 animals in all; the group floors add up to this
  minSnakes: 12, // herping (owner, 5 Dec 2026)
  minFrogs: 12,
  maxPerFamily: 4,
  minKeralaRecords: 5, // fewer research-grade records than this in Kerala: too rarely seen to rank
  parkMinRecords: 3, // exact records for a park to count as "has records" (GBIF_MIN_RECORDS in schema.mjs)
  parkSince: '2015-01-01', // GBIF_SINCE in schema.mjs
  maxPreciseM: 5000, // MAX_PRECISE_M in scripts/fetch/gbif.mjs
  westernGhatsPlaceId: 53229, // iNaturalist place "Western Ghats, IN", found through the API
  threatened: ['VU', 'EN', 'CR'],
  openPhotoLicences: ['cc0', 'cc-by', 'cc-by-sa'], // iNaturalist licence codes we accept
  weights: { appeal: 0.4, findability: 0.4, specialness: 0.2 },
};

/** Single species left out by rule, matched on the species name in iNaturalist's taxonomy. One line each. */
export const EXCLUDED_SPECIES = [
  // Everyday town animals
  { name: 'Corvus splendens', reason: 'Everyday town animal (house crow).' },
  { name: 'Corvus macrorhynchos', reason: 'Everyday town animal (large-billed crow).' },
  { name: 'Acridotheres tristis', reason: 'Everyday town animal (common myna).' },
  { name: 'Passer domesticus', reason: 'Everyday town animal (house sparrow).' },
  { name: 'Columba livia', reason: 'Everyday town animal (rock pigeon, mostly feral).' },
  { name: 'Streptopelia chinensis', reason: 'Everyday town animal (spotted dove).' },
  { name: 'Spilopelia chinensis', reason: 'Everyday town animal (spotted dove).' },
  { name: 'Pycnonotus cafer', reason: 'Everyday town animal (red-vented bulbul).' },
  { name: 'Orthotomus sutorius', reason: 'Everyday town animal (common tailorbird).' },
  { name: 'Copsychus saularis', reason: 'Everyday town animal (oriental magpie-robin).' },
  { name: 'Dicrurus macrocercus', reason: 'Everyday town animal (black drongo).' },
  { name: 'Bubulcus ibis', reason: 'Everyday field animal (cattle egret).' },
  { name: 'Ardeola grayii', reason: 'Everyday field animal (Indian pond heron).' },
  { name: 'Hemidactylus frenatus', reason: 'Everyday town animal (common house gecko).' },
  { name: 'Calotes versicolor', reason: 'Everyday town animal (oriental garden lizard).' },
  { name: 'Funambulus palmarum', reason: 'Everyday town animal (Indian palm squirrel).' },
  { name: 'Suncus murinus', reason: 'Everyday town animal (house shrew).' },
  { name: 'Duttaphrynus melanostictus', reason: 'Everyday town animal (common Asian toad).' },
  // Domestic and feral animals
  { name: 'Canis lupus', reason: 'Dogs are recorded under this name in iNaturalist; domestic.' },
  { name: 'Canis familiaris', reason: 'Domestic dog.' },
  { name: 'Felis catus', reason: 'Domestic and feral cat.' },
  { name: 'Bos taurus', reason: 'Domestic cattle.' },
  { name: 'Bos indicus', reason: 'Domestic cattle.' },
  { name: 'Bubalus bubalis', reason: 'Domestic water buffalo.' },
  { name: 'Capra hircus', reason: 'Domestic goat.' },
  { name: 'Ovis aries', reason: 'Domestic sheep.' },
  { name: 'Equus caballus', reason: 'Domestic horse.' },
  { name: 'Equus asinus', reason: 'Domestic donkey.' },
  { name: 'Gallus gallus', reason: 'Domestic and feral fowl.' },
  { name: 'Anas platyrhynchos', reason: 'Domestic and feral ducks are recorded under this name.' },
  { name: 'Anser anser', reason: 'Domestic geese are recorded under this name.' },
  { name: 'Cairina moschata', reason: 'Domestic and feral duck.' },
  { name: 'Melopsittacus undulatus', reason: 'Escaped pet.' },
  { name: 'Trachemys scripta', reason: 'Released pet turtle (not native).' },
  { name: 'Pterygoplichthys pardalis', reason: 'Not in our four groups; listed only as a guard.' },
];

/**
 * Look-alike groups, matched on any ancestor's scientific name (rank and name) or on the genus. A visitor
 * cannot tell these apart without training. One line each.
 */
export const EXCLUDED_GROUPS = [
  { rank: 'order', name: 'Chiroptera', reason: 'Bats: most cannot be told apart without training.' },
  { rank: 'family', name: 'Muridae', reason: 'Small rodents (rats and mice): look-alikes.' },
  { rank: 'family', name: 'Soricidae', reason: 'Shrews: small look-alikes.' },
  { rank: 'family', name: 'Scincidae', reason: 'Skinks: most cannot be told apart without training.' },
  { rank: 'genus', name: 'Hemidactylus', reason: 'House and bark geckos: look-alikes.' },
  { rank: 'family', name: 'Phylloscopidae', reason: 'Leaf warblers: look-alikes.' },
  { rank: 'family', name: 'Acrocephalidae', reason: 'Reed warblers: look-alikes.' },
  { rank: 'family', name: 'Locustellidae', reason: 'Grass warblers: look-alikes.' },
  { rank: 'family', name: 'Cettiidae', reason: 'Bush warblers: look-alikes.' },
  { rank: 'family', name: 'Cisticolidae', reason: 'Prinias and cisticolas: look-alike warblers.' },
  { rank: 'family', name: 'Sylviidae', reason: 'Warblers and whitethroats: look-alikes.' },
];

/**
 * Herping (owner, 5 Dec 2026): snakes and frogs get their own minimum, are not held to the family cap, and are
 * spread over these kinds (the best of each kind first). A kind matches any ancestor's name, or the genus.
 */
export const SUBGROUPS = {
  snakes: { match: { name: 'Serpentes' }, min: 'minSnakes', label: 'Snakes' },
  frogs: { match: { name: 'Anura' }, min: 'minFrogs', label: 'Frogs and toads' },
};
export const KINDS = [
  { sub: 'snakes', kind: 'Vipers', name: 'Viperidae' },
  { sub: 'snakes', kind: 'Cobras and kraits', name: 'Elapidae' },
  { sub: 'snakes', kind: 'Shieldtails', name: 'Uropeltidae' },
  { sub: 'snakes', kind: 'Keelbacks', name: ['Natricidae', 'Amphiesma', 'Fowlea', 'Xenochrophis', 'Atretium', 'Rhabdops', 'Hebius', 'Herpetoreas'] },
  { sub: 'snakes', kind: 'Rat snakes', name: ['Ptyas', 'Coelognathus', 'Argyrogena', 'Gonyosoma', 'Elaphe'] },
  { sub: 'snakes', kind: 'Vine and tree snakes', name: ['Ahaetulla', 'Dendrelaphis', 'Chrysopelea', 'Boiga'] },
  { sub: 'snakes', kind: 'Pythons and boas', name: ['Pythonidae', 'Erycidae'] },
  { sub: 'frogs', kind: 'Bush frogs', name: 'Raorchestes' },
  { sub: 'frogs', kind: 'Tree frogs', name: 'Rhacophoridae' },
  { sub: 'frogs', kind: 'Night frogs', name: 'Nyctibatrachidae' },
  { sub: 'frogs', kind: 'Dancing frogs', name: 'Micrixalidae' },
  { sub: 'frogs', kind: 'Stream and wood frogs', name: ['Ranidae', 'Ranixalidae'] },
  { sub: 'frogs', kind: 'Toads', name: 'Bufonidae' },
  { sub: 'frogs', kind: 'Narrow-mouthed frogs', name: 'Microhylidae' },
  { sub: 'frogs', kind: 'Pond and burrowing frogs', name: 'Dicroglossidae' },
];
const KIND_ORDER = KINDS.map((k) => k.kind);

/**
 * Snakes and frogs that may look alike to an ordinary visitor. They are kept (lighter rule) and flagged for the
 * coordinator to look at: a person decides. One line each.
 */
export const LOOKALIKE_REVIEW = [
  { genus: 'Minervarya', reason: 'Cricket frogs: several species look alike.' },
  { genus: 'Fejervarya', reason: 'Cricket frogs: several species look alike.' },
  { genus: 'Microhyla', reason: 'Narrow-mouthed frogs: small and similar.' },
  { genus: 'Raorchestes', reason: 'Bush frogs: many small species, some tell-apart only by call.' },
  { genus: 'Nyctibatrachus', reason: 'Night frogs: many species look alike.' },
  { genus: 'Dendrelaphis', reason: 'Bronzeback tree snakes: several species look alike.' },
  { genus: 'Oligodon', reason: 'Kukri snakes: look-alikes.' },
  { genus: 'Lycodon', reason: 'Wolf snakes: several species look alike.' },
  { genus: 'Amphiesma', reason: 'Keelbacks: some look alike.' },
  { genus: 'Hydrophis', reason: 'Sea snakes: look-alikes.' },
];

/** Subgroup, kind and look-alike review flag from a species' ancestors. */
export function classify(name, ancestors = []) {
  const names = new Set([...ancestors.map((a) => a.name), String(name).split(' ')[0]].filter(Boolean).map((n) => n.toLowerCase()));
  const has = (n) => (Array.isArray(n) ? n : [n]).some((x) => names.has(x.toLowerCase()));
  const sub = Object.entries(SUBGROUPS).find(([, g]) => has(g.match.name))?.[0] ?? null;
  const kind = sub ? KINDS.find((k) => k.sub === sub && has(k.name))?.kind ?? (sub === 'snakes' ? 'Other snakes' : 'Other frogs') : null;
  const review = sub ? LOOKALIKE_REVIEW.find((r) => names.has(r.genus.toLowerCase()))?.reason ?? null : null;
  return { subgroup: sub, kind, lookalike_review: review };
}

/** Species already in data/curated/animals under another name than iNaturalist uses (taxonomy moves). */
export const ALREADY_COVERED_ALIASES = [
  { name: 'Ophiophagus hannah', reason: 'King cobra, already in the 40 (taxonomy has split it).' },
  { name: 'Ophiophagus kaalinga', reason: 'King cobra, already in the 40 (taxonomy has split it).' },
  { name: 'Panthera pardus', reason: 'Leopard, already in the 40.' },
];

// ---------------------------------------------------------------- small helpers

export const log10p = (n) => Math.log10(1 + Math.max(0, n));
export const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** The three score parts and the total (0 to 100). */
export function scoreParts({ records, observers, parks, parkObservers, threatened, endemic }) {
  const appeal = 0.5 * clamp01(log10p(records) / 4) + 0.5 * clamp01(log10p(observers) / 3);
  const findability = 0.5 * clamp01(parks / 4) + 0.5 * clamp01(log10p(parkObservers) / 2);
  const specialness = (threatened ? 0.5 : 0) + (endemic === true ? 0.5 : 0);
  const w = SETTINGS.weights;
  const score = 100 * (w.appeal * appeal + w.findability * findability + w.specialness * specialness);
  return { appeal: round(appeal), findability: round(findability), specialness: round(specialness), score: round(score, 1) };
}
const round = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;

/** The first two words of a scientific name: subspecies and splits fold into their species. */
export const speciesName = (n) => String(n ?? '').trim().split(/\s+/).slice(0, 2).join(' ');

/** Why a species is left out by the exclusion data, or null. */
export function exclusionReason(sp, curatedNames) {
  const key = speciesName(sp.name).toLowerCase();
  if (curatedNames.has(key)) return { kind: 'already-in-the-40', reason: 'Already one of the 40 animals.' };
  const cn = (sp.common ?? '').toLowerCase();
  if (cn && curatedNames.has(`common:${cn}`)) return { kind: 'already-in-the-40', reason: 'Already one of the 40 animals (same common name).' };
  for (const e of ALREADY_COVERED_ALIASES) if (e.name.toLowerCase() === key) return { kind: 'already-in-the-40', reason: e.reason };
  for (const e of EXCLUDED_SPECIES) if (e.name.toLowerCase() === key) return { kind: e.reason.startsWith('Everyday') ? 'town-animal' : 'domestic-or-feral', reason: e.reason };
  const ancestors = [...(sp.ancestors ?? []), { rank: 'genus', name: key.split(' ')[0] }];
  for (const g of EXCLUDED_GROUPS) {
    if (ancestors.some((a) => a.rank === g.rank && a.name?.toLowerCase() === g.name.toLowerCase())) return { kind: 'look-alike-group', reason: g.reason };
  }
  return null;
}

/**
 * Picks the shortlist from scored, eligible candidates (sorted best first). Group floors first, then the best
 * of what remains up to the target, at most `maxPerFamily` per family. `photoOk(c)` is asked lazily, so photos
 * are only looked up for animals that could actually be chosen.
 * Returns Map(taxon id -> reason) for every candidate that was considered and not chosen.
 */
export async function select(eligible, { photoOk, groups = GROUPS, target = SETTINGS.target, maxPerFamily = SETTINGS.maxPerFamily, minSub = { snakes: SETTINGS.minSnakes, frogs: SETTINGS.minFrogs } }) {
  const chosen = [];
  const notChosen = new Map();
  const perFamily = new Map();
  const taken = new Set();
  const capped = (c) => !c.subgroup && (perFamily.get(c.family_key) ?? 0) >= maxPerFamily; // no family cap for snakes and frogs
  const tryTake = async (c) => {
    if (taken.has(c.id) || notChosen.has(c.id)) return false;
    if (capped(c)) return false; // reason set at the end
    if (!(await photoOk(c))) {
      notChosen.set(c.id, 'No openly licensed photo (CC0, CC BY or CC BY-SA) found on iNaturalist or Wikimedia Commons.');
      return false;
    }
    taken.add(c.id);
    chosen.push(c);
    perFamily.set(c.family_key, (perFamily.get(c.family_key) ?? 0) + 1);
    return true;
  };
  // 1. Snakes and frogs: a spread over kinds, best of each kind first, until the minimum is met.
  for (const [sub, min] of Object.entries(minSub)) {
    const pool = eligible.filter((x) => x.subgroup === sub);
    let n = 0;
    for (let round = 0; n < min; round++) {
      let progressed = false;
      for (const kind of [...KIND_ORDER, 'Other snakes', 'Other frogs']) {
        if (n >= min) break;
        // The best of this kind that has a usable photo (a rejected one is skipped at once).
        for (const next of pool.filter((x) => x.kind === kind && !taken.has(x.id) && !notChosen.has(x.id))) {
          if (await tryTake(next)) { n += 1; progressed = true; break; }
        }
      }
      if (!progressed) break;
    }
  }
  // 2. Group floors.
  for (const [g, { floor }] of Object.entries(groups)) {
    let n = chosen.filter((x) => x.group === g).length;
    for (const c of eligible.filter((x) => x.group === g)) {
      if (n >= floor) break;
      if (await tryTake(c)) n += 1;
    }
  }
  // 3. Best of the rest up to the target.
  for (const c of eligible) {
    if (chosen.length >= target) break;
    await tryTake(c);
  }
  for (const c of eligible) {
    if (taken.has(c.id) || notChosen.has(c.id)) continue;
    if (capped(c)) notChosen.set(c.id, `Its family already has ${maxPerFamily} animals on the list.`);
    else notChosen.set(c.id, 'Ranked below the cut: the list is full and its group had enough higher-scoring animals.');
  }
  return { chosen, notChosen };
}

// ---------------------------------------------------------------- readers for iNaturalist answers

export function readSpeciesCounts(json, group) {
  return (json?.results ?? [])
    .filter((r) => r.taxon?.rank === 'species')
    .map((r) => {
      const t = r.taxon;
      const cs = t.conservation_status && !t.conservation_status.place_id ? t.conservation_status : null;
      return {
        id: t.id,
        name: t.name,
        common: t.preferred_common_name ?? null,
        group,
        records: r.count,
        status_hint: cs?.status ? String(cs.status).toUpperCase() : null,
        ancestor_ids: t.ancestor_ids ?? [],
        wikipedia_url: t.wikipedia_url ?? null,
      };
    });
}

export function readTaxa(json) {
  return (json?.results ?? []).map((t) => {
    const st = (t.conservation_statuses ?? []).filter((s) => !s.place && /IUCN/i.test(s.authority ?? ''));
    return {
      id: t.id,
      ancestors: (t.ancestors ?? []).map((a) => ({ id: a.id, rank: a.rank, name: a.name, common: a.preferred_common_name ?? null })),
      listed: (t.listed_taxa ?? []).map((l) => ({ place_id: l.place?.id ?? null, place: l.place?.display_name ?? null, means: l.establishment_means ?? null })),
      iucn: st.map((s) => String(s.status).toUpperCase()),
      photos: (t.taxon_photos ?? []).map((p) => ({ id: p.photo?.id, licence: p.photo?.license_code ?? null, attribution: p.photo?.attribution ?? null, url: p.photo?.medium_url ?? p.photo?.url ?? null })),
      wikipedia_url: t.wikipedia_url ?? null,
    };
  });
}

/** One page of park observations -> exact-location records only, with the species taxon for each. */
export function readParkObservations(json, limitM, speciesIds) {
  const out = [];
  for (const o of json?.results ?? []) {
    const exact = o.obscured === false || o.obscured === undefined;
    const acc = o.positional_accuracy;
    if (!exact || o.geoprivacy || (o.taxon_geoprivacy && o.taxon_geoprivacy !== 'open')) continue;
    if (!Number.isFinite(acc) || acc >= limitM) continue;
    const ids = [o.taxon?.id, ...(o.taxon?.ancestor_ids ?? [])].filter((x) => speciesIds.has(x));
    const sp = ids[0] === o.taxon?.id ? o.taxon.id : ids.at(-1);
    if (!sp) continue;
    out.push({ species: sp, user: o.user?.id ?? null });
  }
  return out;
}

export function westernGhatsEndemic(listed) {
  const hit = (listed ?? []).find((l) => l.place_id === SETTINGS.westernGhatsPlaceId && l.means === 'endemic');
  return hit ? true : null; // never false: no source saying so means "not stated", not "not endemic"
}

export function threatenedStatus(iucn, hint) {
  const all = [...(iucn ?? []), ...(iucn?.length ? [] : [hint].filter(Boolean))];
  return all.find((s) => SETTINGS.threatened.includes(s)) ?? null;
}

export function whyInteresting(c) {
  const bits = [];
  if (c.western_ghats_endemic) bits.push('Western Ghats endemic');
  if (c.threatened) bits.push(`Threatened (${{ VU: 'vulnerable', EN: 'endangered', CR: 'critically endangered' }[c.threatened_category]})`);
  bits.push(c.parks_with_records.length ? `seen in ${c.parks_with_records.length} park${c.parks_with_records.length === 1 ? '' : 's'}` : 'no exact park records');
  bits.push(`${c.kerala_observers} people have photographed it in Kerala`);
  const s = bits.join('; ');
  return s[0].toUpperCase() + s.slice(1);
}

// ---------------------------------------------------------------- the run

function loadCurated() {
  const names = new Set();
  const dir = join(ROOT, 'data/curated/animals');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const a = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    names.add(speciesName(a.scientific_name).toLowerCase());
    if (a.common_name?.value) names.add(`common:${a.common_name.value.toLowerCase()}`);
  }
  const parks = [];
  const pdir = join(ROOT, 'data/curated/parks');
  for (const f of readdirSync(pdir).filter((x) => x.endsWith('.json')).sort()) {
    const p = JSON.parse(readFileSync(join(pdir, f), 'utf8'));
    parks.push({ slug: p.slug, name: p.short_name?.value ?? p.name.value, lat: p.position.value.lat, lon: p.position.value.lon, radius_km: p.radius_km.value });
  }
  return { names, parks, count: readdirSync(dir).filter((x) => x.endsWith('.json')).length };
}

function makeCache(dir) {
  mkdirSync(dir, { recursive: true });
  const file = (key) => join(dir, `${key.replace(/[^a-z0-9._-]+/gi, '_').slice(0, 180)}.json`);
  return async (key, fn) => {
    const f = file(key);
    if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8'));
    const v = await fn();
    writeFileSync(f, JSON.stringify(v));
    return v;
  };
}

const chunks = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const qs = (o) => new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)])).toString();

async function main() {
  ensureProxySupport();
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  const cache = makeCache(arg('--cache') ?? join(tmpdir(), 'ctn-shortlist-cache'));
  const maxSpecies = arg('--max-species') ? Number(arg('--max-species')) : Infinity;
  const photoFallback = !argv.includes('--no-photo-fallback');
  const client = createClient({ minIntervalMs: { 'api.inaturalist.org': 1100, 'commons.wikimedia.org': 1000, 'en.wikipedia.org': 1000, default: 1100 }, log: console.log });
  const retrieved = new Date().toISOString().slice(0, 10);
  const gaps = []; // what could not be fetched

  const curated = loadCurated();
  console.log(`Curated: ${curated.count} animals, ${curated.parks.length} parks.`);

  // 1. Kerala place id, found through the API.
  const place = await cache('place-kerala', async () => {
    const j = await client.json(`${INAT}/places/autocomplete?${qs({ q: 'Kerala' })}`);
    const p = (j.results ?? []).find((r) => r.name === 'Kerala' && /, IN$/.test(r.display_name ?? ''));
    if (!p) throw new Error('Kerala not found among iNaturalist places');
    return { id: p.id, name: p.display_name };
  });
  console.log(`Kerala is iNaturalist place ${place.id} (${place.name}).`);

  // 2. Species seen in Kerala (research grade), per group.
  let species = [];
  for (const [group, { iconic }] of Object.entries(GROUPS)) {
    for (let page = 1; ; page++) {
      const rows = await cache(`species-${group}-${page}`, async () => {
        const j = await client.json(`${INAT}/observations/species_counts?${qs({ place_id: place.id, iconic_taxa: iconic, quality_grade: 'research', captive: 'false', locale: 'en', per_page: 500, page })}`);
        return { total: j.total_results, rows: readSpeciesCounts(j, group) };
      });
      species.push(...rows.rows);
      if (page * 500 >= rows.total) break;
    }
  }
  const considered = species.length;
  species.sort((a, b) => b.records - a.records);
  console.log(`Species seen in Kerala: ${considered} (${Object.keys(GROUPS).map((g) => `${g} ${species.filter((s) => s.group === g).length}`).join(', ')}).`);
  if (Number.isFinite(maxSpecies)) species = species.slice(0, maxSpecies);
  const speciesIds = new Set(species.map((s) => s.id));
  const byId = new Map(species.map((s) => [s.id, s]));

  // 3. Exact-location records inside each park.
  const parkStats = new Map(); // species id -> Map(park slug -> { records, users:Set })
  const parkTotals = {};
  for (const park of curated.parks) {
    const limitM = Math.min(SETTINGS.maxPreciseM, Math.round(park.radius_km * 1000));
    let after = 0;
    let kept = 0;
    for (;;) {
      const page = await cache(`park-${park.slug}-after-${after}`, async () => {
        const j = await client.json(`${INAT}/observations?${qs({ lat: park.lat, lng: park.lon, radius: park.radius_km, quality_grade: 'research', iconic_taxa: Object.values(GROUPS).map((g) => g.iconic).join(','), captive: 'false', geoprivacy: 'open', taxon_geoprivacy: 'open', acc_below: limitM, d1: SETTINGS.parkSince, per_page: 200, order_by: 'id', order: 'asc', id_above: after })}`);
        const ids = (j.results ?? []).map((o) => o.id);
        return { n: ids.length, last: ids.at(-1) ?? null, results: (j.results ?? []).map((o) => ({ id: o.id, obscured: o.obscured, geoprivacy: o.geoprivacy, taxon_geoprivacy: o.taxon_geoprivacy, positional_accuracy: o.positional_accuracy, user: { id: o.user?.id }, taxon: { id: o.taxon?.id, ancestor_ids: o.taxon?.ancestor_ids } })) };
      });
      // Species ids come from the full Kerala list, not the truncated one, so a smoke test still sees them.
      for (const r of readParkObservations(page, limitM, new Set(species.map((s) => s.id)))) {
        const m = parkStats.get(r.species) ?? new Map();
        const s = m.get(park.slug) ?? { records: 0, users: new Set() };
        s.records += 1;
        if (r.user != null) s.users.add(r.user);
        m.set(park.slug, s);
        parkStats.set(r.species, m);
        kept += 1;
      }
      if (page.n < 200) break;
      after = page.last;
    }
    parkTotals[park.slug] = kept;
    console.log(`  ${park.slug}: ${kept} exact-location records (limit ${limitM} m)`);
  }

  // 4. Observers per species in Kerala, and the taxon details (family, status, checklists, photos).
  const toDetail = species.filter((s) => s.records >= SETTINGS.minKeralaRecords);
  console.log(`Fetching observers for ${toDetail.length} species with ${SETTINGS.minKeralaRecords} or more records...`);
  let done = 0;
  for (const s of toDetail) {
    try {
      s.observers = await cache(`observers-${s.id}`, async () => {
        const j = await client.json(`${INAT}/observations/observers?${qs({ place_id: place.id, taxon_id: s.id, quality_grade: 'research', captive: 'false', per_page: 1 })}`);
        return j.total_results;
      });
    } catch (e) {
      if (e instanceof NetworkError) throw e;
      s.observers = null;
      gaps.push(`observers for taxon ${s.id}: ${e.message}`);
    }
    if (++done % 100 === 0) console.log(`  observers ${done}/${toDetail.length}`);
  }
  const details = new Map();
  for (const part of chunks(toDetail.map((s) => s.id), 30)) {
    try {
      const rows = await cache(`taxa-${part.join('-').slice(0, 100)}-${part.length}`, async () => readTaxa(await client.json(`${INAT}/taxa/${part.join(',')}?locale=en`)));
      for (const r of rows) details.set(r.id, r);
    } catch (e) {
      if (e instanceof NetworkError) throw e;
      gaps.push(`taxon details for ${part.length} species starting at ${part[0]}: ${e.message}`);
    }
  }
  console.log(`Taxon details for ${details.size} species.`);

  // 5. Build the candidates.
  const parkName = new Map(curated.parks.map((p) => [p.slug, p.name]));
  const candidates = [];
  for (const s of species) {
    const d = details.get(s.id);
    const m = parkStats.get(s.id) ?? new Map();
    const parkList = [...m.entries()].map(([slug, v]) => ({ park: slug, exact_records: v.records, observers: v.users.size })).sort((a, b) => b.exact_records - a.exact_records);
    const withRecords = parkList.filter((p) => p.exact_records >= SETTINGS.parkMinRecords);
    const allUsers = new Set();
    for (const v of m.values()) for (const u of v.users) allUsers.add(u);
    const family = d?.ancestors.find((a) => a.rank === 'family') ?? null;
    const threatened = threatenedStatus(d?.iucn, s.status_hint);
    const endemic = westernGhatsEndemic(d?.listed);
    const c = {
      taxon_id: s.id,
      scientific_name: s.name,
      common_name: s.common,
      group: s.group,
      family: family?.name ?? null,
      kerala_records: s.records,
      kerala_observers: s.observers ?? null,
      parks_with_records: withRecords,
      parks_other_exact_records: parkList.filter((p) => p.exact_records < SETTINGS.parkMinRecords),
      park_observers_distinct: allUsers.size,
      conservation_status: d?.iucn?.[0] ?? s.status_hint ?? null,
      threatened: threatened != null,
      threatened_category: threatened,
      western_ghats_endemic: endemic,
      western_ghats_endemic_source: endemic ? 'iNaturalist Western Ghats checklist lists it as endemic' : null,
      ...classify(s.name, d?.ancestors),
      parks_note: null,
      wikipedia_url: d?.wikipedia_url ?? s.wikipedia_url,
      photo: null,
      scores: null,
      chosen: false,
      reason: '',
    };
    c._d = d;
    c._family_name = family?.name ?? `unknown-${s.id}`;
    if (c.kerala_observers != null || s.records < SETTINGS.minKeralaRecords) {
      c.scores = scoreParts({ records: s.records, observers: s.observers ?? 0, parks: withRecords.length, parkObservers: allUsers.size, threatened: c.threatened, endemic });
    }
    candidates.push(c);
  }

  // 6. Rules: exclusions, then the park and photo requirements.
  const eligible = [];
  const kinds = {};
  for (const c of candidates) {
    const sp = { name: c.scientific_name, common: c.common_name, ancestors: c._d?.ancestors };
    const ex = exclusionReason(sp, curated.names);
    if (ex) { c.reason = ex.reason; c.exclusion = ex.kind; }
    else if (c.kerala_records < SETTINGS.minKeralaRecords) { c.reason = `Fewer than ${SETTINGS.minKeralaRecords} research-grade records in Kerala: too rarely seen to rank.`; c.exclusion = 'too-few-records'; }
    else if (!c._d || c.kerala_observers == null) { c.reason = 'Details could not be fetched from iNaturalist in this run.'; c.exclusion = 'not-fetched'; }
    else if (c.parks_with_records.length === 0 && c.subgroup) { c.parks_note = `No park has ${SETTINGS.parkMinRecords} or more exact-location records (sightings of threatened species are blurred, or it is not recorded in our parks). Parks left empty; ranked on Kerala-wide counts.`; eligible.push(c); }
    else if (c.parks_with_records.length === 0) { c.reason = `No park has ${SETTINGS.parkMinRecords} or more exact-location records (the place is hidden for the species, or it is not recorded in our parks).`; c.exclusion = 'no-park-records'; }
    else eligible.push(c);
    if (c.exclusion) kinds[c.exclusion] = (kinds[c.exclusion] ?? 0) + 1;
  }
  eligible.sort((a, b) => b.scores.score - a.scores.score || a.taxon_id - b.taxon_id);
  console.log(`Eligible after exclusions: ${eligible.length}. Left out by rule: ${JSON.stringify(kinds)}`);

  // 7. Photos, looked up lazily: iNaturalist's own taxon photos first, then the Wikipedia lead image on Commons.
  const photoCache = new Map();
  const photoOk = async (c) => {
    if (photoCache.has(c.taxon_id)) return photoCache.get(c.taxon_id);
    let photo = null;
    const p = (c._d?.photos ?? []).find((x) => x.licence && SETTINGS.openPhotoLicences.includes(x.licence));
    if (p) photo = { found: true, source: 'iNaturalist', licence_code: p.licence, attribution: p.attribution, url: p.url, photo_id: p.id };
    else if (photoFallback && c.wikipedia_url) {
      try {
        const title = decodeURIComponent(c.wikipedia_url.split('/wiki/')[1] ?? '').replace(/_/g, ' ');
        photo = await cache(`commons-${c.taxon_id}`, async () => {
          const lead = parsePageImages(await client.json(`${WIKIPEDIA_API}?${qs({ action: 'query', format: 'json', formatversion: 2, redirects: 1, prop: 'pageimages', piprop: 'name', pilicense: 'free', titles: title })}`), [title]).get(title);
          if (!lead) return { found: false, note: 'No free lead image on the English Wikipedia article.' };
          const info = parseImageInfo(await client.json(`${COMMONS_API}?${qs({ action: 'query', format: 'json', formatversion: 2, prop: 'imageinfo', iiprop: 'url|size|sha1|mime|extmetadata', iiextmetadatalanguage: 'en', iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl|License', titles: lead })}`), [lead]).get(lead);
          return info?.ok ? { found: true, source: 'Wikimedia Commons', file: lead, licence: info.licence, file_page: info.file_page } : { found: false, note: info?.reason ?? 'Commons file not usable', file: lead };
        });
      } catch (e) {
        if (e instanceof NetworkError) throw e;
        gaps.push(`Commons photo for ${c.scientific_name}: ${e instanceof HttpError ? e.message : e.message}`);
        photo = { found: false, note: `Could not be checked in this run: ${e.message}` };
      }
    }
    c.photo = photo ?? { found: false, note: 'No iNaturalist photo with CC0, CC BY or CC BY-SA licence.' };
    photoCache.set(c.taxon_id, c.photo.found === true);
    return c.photo.found === true;
  };

  for (const c of eligible) { c.id = c.taxon_id; c.family_key = c._family_name; }
  const { chosen, notChosen } = await select(eligible, { photoOk });
  const chosenIds = new Set(chosen.map((c) => c.taxon_id));
  for (const c of eligible) {
    if (chosenIds.has(c.taxon_id)) {
      c.chosen = true;
      c.reason = `Chosen: rank ${eligible.indexOf(c) + 1} of ${eligible.length} eligible by score${c.kind ? ` (counted as ${c.kind.toLowerCase()}, so kept for variety)` : ''}.${c.parks_note ? ' ' + c.parks_note : ''}${c.lookalike_review ? ' Flag for the coordinator: ' + c.lookalike_review : ''}`;
    } else {
      c.reason = notChosen.get(c.taxon_id) ?? c.reason;
    }
  }

  // 8. Write the files.
  const clean = ({ _d, _family_name, id, family_key, ...rest }) => rest;
  const out = {
    generated: retrieved,
    method: 'See the header of scripts/candidates/shortlist.mjs. All numbers come from the iNaturalist API (and Commons for fallback photos); nothing is filled from memory.',
    sources: { place: `iNaturalist place ${place.id} (${place.name})`, api: INAT, observation_filter: 'research grade, not captive', park_records: `exact location only (not obscured, no geoprivacy, accuracy known and below min(${SETTINGS.maxPreciseM} m, park radius)), observed since ${SETTINGS.parkSince}` },
    settings: SETTINGS,
    groups: GROUPS,
    herping: { SUBGROUPS, KINDS, LOOKALIKE_REVIEW },
    exclusions: { species: EXCLUDED_SPECIES, groups: EXCLUDED_GROUPS, already_covered_aliases: ALREADY_COVERED_ALIASES },
    park_exact_records_total: parkTotals,
    counts: {
      species_considered: considered,
      species_scored: candidates.filter((c) => c.scores).length,
      left_out_by_rule: kinds,
      eligible: eligible.length,
      chosen: chosen.length,
      snakes_chosen: chosen.filter((c) => c.subgroup === 'snakes').length,
      frogs_chosen: chosen.filter((c) => c.subgroup === 'frogs').length,
      lookalike_flagged_chosen: chosen.filter((c) => c.lookalike_review).length,
      chosen_by_group: Object.fromEntries(Object.keys(GROUPS).map((g) => [g, chosen.filter((c) => c.group === g).length])),
    },
    not_fetched: gaps,
    candidates: candidates.sort((a, b) => (b.scores?.score ?? -1) - (a.scores?.score ?? -1)).map(clean),
  };
  mkdirSync(join(ROOT, 'data/candidates'), { recursive: true });
  writeFileSync(join(ROOT, 'data/candidates/kerala-more.json'), JSON.stringify(out, null, 2) + '\n');
  writeFileSync(join(ROOT, 'docs/research/2026-12-05-more-animals/shortlist.md'), renderMarkdown(out, parkName));
  console.log(`Chosen ${chosen.length}: ${JSON.stringify(out.counts.chosen_by_group)}. Requests: ${client.requests}. Gaps: ${gaps.length}.`);
}

export function renderMarkdown(out, parkName) {
  const nm = (c) => c.common_name ?? '(no English name on iNaturalist)';
  const parks = (c) => {
    if (!c.parks_with_records.length) return '';
    const names = c.parks_with_records.map((p) => parkName.get(p.park) ?? p.park);
    return names.length > 4 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : names.join(', ');
  };
  const chosen = out.candidates.filter((c) => c.chosen);
  const L = [];
  L.push('# Shortlist: more animals to spot');
  L.push('');
  L.push(`Made by \`scripts/candidates/shortlist.mjs\` on ${out.generated}. Every number comes from iNaturalist (Commons for some photos). Nothing is from memory. The full data, with scientific names, is in \`data/candidates/kerala-more.json\`.`);
  L.push('');
  const c = out.counts;
  L.push(`**${c.species_considered} species** seen in Kerala were considered. ${c.eligible} passed the rules. **${c.chosen} chosen**: ${Object.entries(c.chosen_by_group).map(([g, n]) => `${n} ${g}`).join(', ')}.`);
  L.push('');
  L.push('How to read it: "Seen in N parks" means 3 or more exact-location records in each of those parks since 2015. "Photographed by" counts people with research-grade records anywhere in Kerala. Threatened means vulnerable, endangered or critically endangered on the IUCN Red List as iNaturalist shows it. Western Ghats endemic is shown only where iNaturalist\'s Western Ghats checklist says so; a blank means no source said so, not that it is not endemic.');
  L.push('');
  const table = (title, rows, kind) => {
    if (!rows.length) return;
    L.push(`### ${title} (${rows.length})`);
    L.push('');
    L.push(`| # | Common name | ${kind ? 'Kind | ' : ''}Why it is interesting | Parks | Photo found |`);
    L.push(`| --- | --- | ${kind ? '--- | ' : ''}--- | --- | --- |`);
    rows.forEach((x, i) => L.push(`| ${i + 1} | ${nm(x)}${x.lookalike_review ? ' (check: look-alikes)' : ''} | ${kind ? `${x.kind} | ` : ''}${whyInteresting(x)} | ${parks(x) || 'none with exact records'} | ${x.photo?.found ? 'yes' : 'no'} |`));
    L.push('');
  };
  L.push('## Mammals and birds');
  L.push('');
  table('Mammals', chosen.filter((x) => x.group === 'mammals'));
  table('Birds', chosen.filter((x) => x.group === 'birds'));
  L.push('## Reptiles');
  L.push('');
  table('Snakes', chosen.filter((x) => x.subgroup === 'snakes'), true);
  table('Other reptiles', chosen.filter((x) => x.group === 'reptiles' && x.subgroup !== 'snakes'));
  L.push('## Amphibians');
  L.push('');
  table('Frogs and toads', chosen.filter((x) => x.subgroup === 'frogs'), true);
  table('Other amphibians', chosen.filter((x) => x.group === 'amphibians' && x.subgroup !== 'frogs'));
  L.push('Snakes and frogs may be listed without parks: sightings of threatened ones are blurred. Their park links start as "No source for this park yet". Entries marked "check: look-alikes" are kept under the lighter rule for snakes and frogs and need the coordinator\'s eye.');
  L.push('');
  L.push('## Left out and why');
  L.push('');
  L.push('The 20 highest-scoring species that were not chosen.');
  L.push('');
  L.push('| Common name | Group | Score | Why left out |');
  L.push('| --- | --- | --- | --- |');
  const left = out.candidates.filter((x) => !x.chosen && x.scores && x.kerala_records >= out.settings.minKeralaRecords && x.scores.score != null).slice(0, 20);
  for (const x of left) L.push(`| ${nm(x)} | ${x.group.replace(/s$/, '')} | ${x.scores.score} | ${x.reason} |`);
  L.push('');
  if (out.not_fetched.length) {
    L.push('## Could not be fetched');
    L.push('');
    for (const g of out.not_fetched.slice(0, 30)) L.push(`- ${g}`);
    L.push('');
  }
  return L.join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`Shortlist stopped: ${e.message}`);
    process.exit(1);
  });
}
