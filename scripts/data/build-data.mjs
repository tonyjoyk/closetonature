// Builds data/published/<state>/ from each state's data/curated/, data/sources/, data/evidence/ and
// data/audit/ (build plan 2.4; G6 design section 2), and data/published/states.json for the state menu.
// Usage: node scripts/data/build-data.mjs [--state <slug>] [--root <dir>]
//   no --state: every state in states/registry.json, in its order (the first state with an animal owns its
//   worldwide facts). --root: read one state's data from another folder and write under <dir>/data/published/.
// Exits 1 and writes nothing for a state if any rule fails.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ebirdSource, parkLinkStatus } from './evidence-ladder.mjs';
import {
  EvidenceSources,
  PHOTO_SIZES,
  ParkEvidenceFile,
  PublishedStates,
  MAX_ALSO_FOUND_IN,
  RISK_NUMBER,
  SOURCEABLE_ANIMAL_FIELDS,
  SOURCEABLE_PARK_FIELDS,
  SourceSnapshot,
  WORLDWIDE_ANIMAL_FIELDS,
  kindGroup,
  schemasFor,
} from './schema.mjs';
import { REPO_ROOT, getState, loadRegistry, stateArg } from './states.mjs';

export const DEFAULT_ROOT = REPO_ROOT;

// ---------------------------------------------------------------- loading

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const listJson = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);
const SNAPSHOT_FILES = ['wikidata.json', 'commons.json'];

/**
 * The state a data root belongs to: the registry entry whose root it is, else the default state with its
 * data and park list read from `root` (fixtures and --root).
 * @param {string} root
 * @param {string} repoRoot
 */
export function stateForRoot(root, repoRoot = REPO_ROOT) {
  const reg = loadRegistry(repoRoot);
  const hit = reg.states.find((s) => resolve(s.root) === resolve(root));
  return hit ?? getState(reg.default, { repoRoot, root });
}

/**
 * Reads every input file of one state. Missing optional files become null.
 * @param {string} [root] the state's data root (Kerala: the repo; Goa: states/goa)
 * @param {{ state?: ReturnType<typeof getState>, repoRoot?: string, owners?: Map<string, any> | null }} [opts]
 *   state: the resolved state (default: found from root); owners: worldwide facts of animals an earlier
 *   state in the registry owns (see ownersBefore)
 */
export function loadInputs(root = DEFAULT_ROOT, opts = {}) {
  const repoRoot = opts.repoRoot ?? REPO_ROOT;
  const state = opts.state ?? stateForRoot(root, repoRoot);
  // A state's own photos live in <root>/public/photos until G6b moves them; shared ones in the repo's public/photos.
  const photoDirs = [...new Set([join(root, 'public', 'photos'), join(repoRoot, 'public', 'photos')])];
  const cur = join(root, 'data', 'curated');
  const src = join(root, 'data', 'sources');
  const aud = join(root, 'data', 'audit');
  const evi = join(root, 'data', 'evidence');
  const opt = (file) => (existsSync(file) ? readJson(file) : null);
  return {
    root,
    state,
    owners: opts.owners ?? null,
    // Featured animals (full guides), then the light "More to spot" records.
    animals: [
      ...listJson(join(cur, 'animals')).map((f) => ({ file: `data/curated/animals/${f}`, data: readJson(join(cur, 'animals', f)) })),
      ...listJson(join(cur, 'animals-more')).map((f) => ({ file: `data/curated/animals-more/${f}`, data: readJson(join(cur, 'animals-more', f)) })),
    ],
    parks: listJson(join(cur, 'parks')).map((f) => ({ file: `data/curated/parks/${f}`, data: readJson(join(cur, 'parks', f)) })),
    towns: opt(join(cur, 'towns.json')),
    snapshots: SNAPSHOT_FILES.filter((f) => existsSync(join(src, f))).map((f) => ({ file: `data/sources/${f}`, data: readJson(join(src, f)) })),
    gbif: opt(join(src, 'gbif-evidence.json')),
    ebird: opt(join(src, 'ebird-evidence.json')),
    blind: opt(join(aud, 'blind.json')),
    disputes: opt(join(aud, 'disputes.json')),
    evidence: opt(join(evi, 'park-evidence.json')),
    evidenceSources: opt(join(evi, 'sources.json')),
    // The ladder measures the age of evidence from this year.
    year: new Date().getUTCFullYear(),
    photoExists: (slug, size) => photoDirs.some((d) => existsSync(join(d, `${slug}-${size}.webp`))),
  };
}

// ---------------------------------------------------------------- helpers

const fmtIssues = (file, error) =>
  error.issues.map((i) => `${file}: ${i.path.length ? i.path.join('.') + ': ' : ''}${i.message}`);

/** Stable JSON for hashing. */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * Merge rule (plan 2.4): a value in sources/ beats a curated draft and sets status "sourced";
 * a curated value with status "checked" beats both.
 * @param {Record<string, any>} curated
 * @param {Record<string, any>} fromSources field -> sourced fact (or plain string for ids)
 * @param {readonly string[]} allowed
 * @param {string[]} warnings
 * @param {string} label
 */
export function mergeFields(curated, fromSources, allowed, warnings, label) {
  const out = { ...curated };
  for (const [field, value] of Object.entries(fromSources)) {
    if (!allowed.includes(field)) {
      warnings.push(`${label}: sources set "${field}", which is not a sourceable field; ignored.`);
      continue;
    }
    if (typeof value === 'string') {
      if (out[field] === undefined) out[field] = value; // plain ids such as wikidata_id
      continue;
    }
    if (out[field]?.status === 'checked') continue;
    out[field] = value;
  }
  return out;
}

/**
 * A photo credit as a person would write it (copy review M11). Wikimedia Commons sometimes gives machine
 * text instead of a name: "No machine-readable author provided. X assumed (based on copyright claims).",
 * or "derivative work: A (talk) File.jpg: B". Keeps the people's names, drops the rest. Any other credit
 * is returned unchanged.
 * @param {string} author
 */
export function plainCredit(author) {
  let a = String(author ?? '').replace(/\s+/g, ' ').trim();
  const assumed = /^No machine-readable author provided\.\s*(.+?)\s+assumed\b.*$/i.exec(a);
  if (assumed) a = assumed[1];
  // A photographer's notice that starts "This Photo was taken by X." and goes on with requests: the name is
  // the credit (final review F8). The full notice stays in data/sources/commons.json and on the file page.
  const takenBy = /^this (?:photo|image|picture) (?:was )?taken by (.+?[^\s.]{2})\.(?:\s|$)/i.exec(a);
  if (takenBy) return takenBy[1].trim();
  // "derivative work: A (talk) Original.jpg: B" and "Original.jpg: B derivative work: A (...)"
  const strip = (x) => x.replace(/\((?:talk|Uploaded with derivativeFX)\)/gi, '').replace(/\s+/g, ' ').trim();
  const before = /^derivative work:\s*(.+?)\s+\S+\.(?:jpe?g|png|tiff?|gif|webp):\s*(.+)$/i.exec(a);
  if (before) return `${strip(before[2])}, edited by ${strip(before[1])}`;
  const after = /^\S+\.(?:jpe?g|png|tiff?|gif|webp):\s*(.+?)\s+derivative work:\s*(.+)$/i.exec(a);
  if (after) return `${strip(after[1])}, edited by ${strip(after[2])}`;
  return a;
}

/** Disputed fields that the build hides, by their name in the published record (copy review M2). */
/** Who makes eBird, for the Sources page. */
const EBIRD_PUBLISHER = 'Cornell Lab of Ornithology';

const HELD_FIELDS = { risk_category: 'risk', trend: 'trend', spotting: 'spotting', best_chance: 'best_chance' };

/**
 * Animal-to-park links by the evidence ladder (owner's decision, 5 Dec 2026; scripts/data/evidence-ladder.mjs).
 * Every park on the author's list is a candidate. Each gets a status: confirmed (with its source), likely
 * (with its source) or unconfirmed (no evidence yet, shown as "Park not confirmed yet"). A link the evidence
 * contradicts is left out. Parks the author did not list are never added, whatever the evidence: a person
 * adds them to the curated file.
 * eBird counts (step E1) are read for the author's parks only, like GBIF's.
 * @param {{ slug: string, author: string[], notes: Record<string, string>, evidenceByPair: Map<string, any>,
 *   gbif: any | null, ebird?: any | null, catalogue: any[], year: number, warnings: string[] }} p
 */
export function ladderLinks({ slug, author, notes, evidenceByPair, gbif, ebird = null, catalogue, year, warnings }) {
  const out = [];
  const gbifCite = gbif ? /https:\/\/\S+/.exec(gbif.citation ?? '')?.[0] ?? null : null;
  for (const park of [...new Set(author)].sort()) {
    const entry = evidenceByPair.get(`${slug}|${park}`) ?? null;
    const precise = gbif?.records[slug]?.[park];
    const g =
      gbif && gbifCite && typeof precise === 'number'
        ? { precise, since: gbif.since, title: gbif.citation ?? gbif.source, url: gbifCite, year: Number(gbif.retrieved.slice(0, 4)), checked_on: gbif.retrieved, licence: gbif.licence }
        : null;
    const eb = ebird ? ebirdSource(ebird.parks[park]?.birds[slug], ebird.parks[park], ebird, year) : null;
    const r = parkLinkStatus({ entry, gbif: g, catalogue, year, ebird: eb });
    for (const u of r.unrated) warnings.push(`${slug} at ${park}: evidence source ${u} is not in data/evidence/sources.json, so it was not counted.`);
    if (r.status === 'contradicted') {
      warnings.push(`${slug} at ${park}: the evidence contradicts this link; it is not published.`);
      continue;
    }
    const rank = { confirmed: 0, likely: 1, unconfirmed: 2, 'not found': 2 };
    if (entry && rank[r.status] > rank[entry.verdict]) {
      warnings.push(`${slug} at ${park}: the research file says "${entry.verdict}", the ladder now gives "${r.status}" (a source may have aged).`);
    }
    out.push({ park, status: r.status, evidence: r.evidence, also: r.also, note: notes[park] ?? null });
  }
  return out;
}

/** Strips internal fields from a fact for publishing and counts its status. */
function publishFact(f, counts, value) {
  if (!f) return null;
  if (value === undefined) value = f.value;
  counts[f.status] += 1;
  const out = { value, status: f.status };
  if (f.source) out.source = f.source;
  if (f.checked_by) out.checked_by = f.checked_by;
  if (f.checked_on) out.checked_on = f.checked_on;
  return out;
}

/** "national tiger survey report" -> "National tiger survey report"; leaves "iNaturalist" and "GBIF" alone. */
const sentenceCase = (s) => (/^[a-z][a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s);

// ---------------------------------------------------------------- build

/**
 * "Also found in" on a page for a state that does not own the animal's worldwide facts (G6b item 8): the
 * state being shown is left out, the owner state's name comes first, and the list keeps at most five.
 * The owner state's own output never passes through here, so it does not change.
 * @template {{ value: string[] }} F
 * @param {F} fact the owner's fact
 * @returns {F}
 * @param {string} shown the name of the state whose page this is
 * @param {string} owner the name of the state that owns the worldwide facts
 */
export function alsoFoundFor(fact, shown, owner) {
  const rest = fact.value.filter((p) => p !== shown && p !== owner);
  return { ...fact, value: [owner, ...rest].slice(0, MAX_ALSO_FOUND_IN) };
}

/**
 * Pure: inputs in, published objects plus errors and warnings out.
 * @param {ReturnType<typeof loadInputs>} inputs
 */
export function buildData(inputs) {
  const errors = [];
  const warnings = [];
  const state = inputs.state ?? stateForRoot(inputs.root ?? DEFAULT_ROOT);
  const {
    BlindAudit,
    CuratedPark,
    CuratedTowns,
    Disputes,
    GbifEvidence,
    EbirdEvidence,
    PublishedAnimal,
    StateIndex,
    Version,
    curatedAnimalSchema,
  } = schemasFor(state);
  // Worldwide facts of this state's animals, for a later state in the registry (G6 design section 2).
  const records = new Map();

  // Snapshots, evidence and audit files.
  const snapshots = [];
  for (const s of inputs.snapshots) {
    const r = SourceSnapshot.safeParse(s.data);
    if (!r.success) errors.push(...fmtIssues(s.file, r.error));
    else snapshots.push(r.data);
  }
  let gbif = null;
  if (inputs.gbif) {
    const r = GbifEvidence.safeParse(inputs.gbif);
    if (!r.success) errors.push(...fmtIssues('data/sources/gbif-evidence.json', r.error));
    else gbif = r.data;
  }
  let ebird = null;
  if (inputs.ebird) {
    const r = EbirdEvidence.safeParse(inputs.ebird);
    if (!r.success) errors.push(...fmtIssues('data/sources/ebird-evidence.json', r.error));
    else ebird = r.data;
  }
  let blind = null;
  if (inputs.blind) {
    const r = BlindAudit.safeParse(inputs.blind);
    if (!r.success) errors.push(...fmtIssues('data/audit/blind.json', r.error));
    else blind = r.data;
  } else {
    warnings.push('data/audit/blind.json not found: the blind audit has not run, so author links are published unaudited.');
  }
  let evidence = null;
  if (inputs.evidence) {
    const r = ParkEvidenceFile.safeParse(inputs.evidence);
    if (!r.success) errors.push(...fmtIssues('data/evidence/park-evidence.json', r.error));
    else evidence = r.data;
  } else {
    warnings.push('data/evidence/park-evidence.json not found: every park link is published as "unconfirmed" unless GBIF supports it.');
  }
  let catalogue = [];
  if (inputs.evidenceSources) {
    const r = EvidenceSources.safeParse(inputs.evidenceSources);
    if (!r.success) errors.push(...fmtIssues('data/evidence/sources.json', r.error));
    else catalogue = r.data.sources;
  }
  const evidenceByPair = new Map((evidence?.links ?? []).map((l) => [`${l.animal}|${l.park}`, l]));
  const year = inputs.year ?? new Date().getUTCFullYear();
  let disputes = [];
  if (inputs.disputes) {
    const r = Disputes.safeParse(inputs.disputes);
    if (!r.success) errors.push(...fmtIssues('data/audit/disputes.json', r.error));
    else disputes = r.data.disputes;
  }

  // Parks.
  const parks = new Map();
  for (const { file, data } of inputs.parks) {
    let merged = data;
    for (const s of snapshots) {
      const extra = s.parks?.[data?.slug];
      if (extra) merged = mergeFields(merged, extra, SOURCEABLE_PARK_FIELDS, warnings, file);
    }
    const r = CuratedPark.safeParse(merged);
    if (!r.success) {
      errors.push(...fmtIssues(file, r.error));
      continue;
    }
    if (basename(file, '.json') !== r.data.slug) errors.push(`${file}: file name must match slug "${r.data.slug}".`);
    if (parks.has(r.data.slug)) errors.push(`${file}: duplicate park slug "${r.data.slug}".`);
    parks.set(r.data.slug, r.data);
  }

  // Towns.
  let towns = [];
  if (inputs.towns) {
    let merged = inputs.towns;
    const r = CuratedTowns.safeParse(merged);
    if (!r.success) errors.push(...fmtIssues('data/curated/towns.json', r.error));
    else {
      towns = r.data.towns.map((t) => {
        let m = t;
        for (const s of snapshots) {
          const extra = s.towns?.[t.slug];
          if (extra) m = mergeFields(m, extra, ['name', 'position', 'wikidata_id'], warnings, `towns.json:${t.slug}`);
        }
        return m;
      });
      const again = CuratedTowns.safeParse({ towns });
      if (!again.success) errors.push(...fmtIssues('data/curated/towns.json (after merge)', again.error));
    }
  }

  // Animals.
  const counts = { draft: 0, sourced: 0, checked: 0 };
  const animals = [];
  const seen = new Set();
  const scientificNames = [];
  const unpublished = [];
  for (const { file, data } of inputs.animals) {
    // The folder decides the tier: a file in animals-more/ must say tier "more", and only there.
    const inMore = file.includes('/animals-more/');
    if (inMore !== (data?.tier === 'more')) {
      errors.push(`${file}: ${inMore ? 'a file in data/curated/animals-more/ needs tier "more".' : 'tier "more" belongs in data/curated/animals-more/.'}`);
      continue;
    }
    const Schema = curatedAnimalSchema(data);
    const first = Schema.safeParse(data);
    if (!first.success) {
      errors.push(...fmtIssues(file, first.error));
      continue;
    }
    const slug = first.data.slug;
    if (basename(file, '.json') !== slug) errors.push(`${file}: file name must match slug "${slug}".`);
    if (seen.has(slug)) errors.push(`${file}: duplicate animal slug "${slug}".`);
    seen.add(slug);
    scientificNames.push(first.data.scientific_name);

    let merged = data;
    for (const s of snapshots) {
      const extra = s.animals?.[slug];
      if (extra) merged = mergeFields(merged, extra, SOURCEABLE_ANIMAL_FIELDS, warnings, file);
    }
    const r = Schema.safeParse(merged);
    if (!r.success) {
      errors.push(...fmtIssues(`${file} (after merging sources)`, r.error));
      continue;
    }
    const a = /** @type {any} */ (r.data);
    const tier = a.tier ?? 'featured';
    const mine = disputes.filter((d) => d.animal === slug);

    // Shared animals: an earlier state in the registry owns the worldwide facts; this record keeps its state
    // parts only. A disagreement is warned once per animal and the owner's value wins.
    const owner = inputs.owners?.get(slug) ?? null;
    if (owner) {
      const differ = [];
      for (const f of WORLDWIDE_ANIMAL_FIELDS) {
        const theirs = owner.record[f];
        if (theirs === undefined) continue;
        if (a[f] !== undefined && !sameWorldwide(a[f], theirs)) differ.push(f);
        a[f] = structuredClone(theirs);
      }
      if (differ.length) warnings.push(`${slug}: ${owner.name} owns this animal's worldwide facts; this record differs on ${differ.join(', ')}, so ${owner.name}'s values are used.`);
      if (a.also_found_in) a.also_found_in = alsoFoundFor(a.also_found_in, state.name, owner.name);
    } else {
      records.set(slug, {
        name: state.name,
        record: Object.fromEntries(WORLDWIDE_ANIMAL_FIELDS.filter((f) => a[f] !== undefined).map((f) => [f, structuredClone(a[f])])),
        // Worldwide facts this state's audit holds back stay held wherever the animal is shown.
        held: mine.filter((d) => !d.park && WORLDWIDE_ANIMAL_FIELDS.includes(d.field)).map((d) => d.field),
      });
    }

    // Disputed facts are not published (plan 2.4).
    const disputedParks = new Set(mine.filter((d) => d.field === 'parks' && d.park).map((d) => d.park));
    // A hidden fact is "held": the site says it is being checked, not that nobody has assessed it.
    const held = [];
    for (const d of mine) {
      if (d.field === 'parks' && d.park) continue;
      if (['slug', 'group', 'scientific_name', 'common_name', 'parks'].includes(d.field)) {
        warnings.push(`${slug}: dispute on "${d.field}" cannot hide the field; it needs a person to resolve it.`);
        continue;
      }
      if (a[d.field] !== undefined && HELD_FIELDS[d.field] && !held.includes(HELD_FIELDS[d.field])) held.push(HELD_FIELDS[d.field]);
      delete a[d.field];
    }
    for (const field of owner?.held ?? []) {
      if (a[field] !== undefined && HELD_FIELDS[field] && !held.includes(HELD_FIELDS[field])) held.push(HELD_FIELDS[field]);
      delete a[field];
    }
    held.sort();

    // Unknown parks.
    for (const p of a.parks.value) if (!parks.has(p)) errors.push(`${file}: links to unknown park "${p}".`);
    if (a.best_chance && !parks.has(a.best_chance.value.park)) errors.push(`${file}: best_chance names unknown park "${a.best_chance.value.park}".`);
    for (const w of a.ways_to_see?.value ?? []) if (w.park && !parks.has(w.park)) errors.push(`${file}: ways_to_see names unknown park "${w.park}".`);

    for (const p of Object.keys(gbif?.records[slug] ?? {})) if (!parks.has(p)) errors.push(`gbif-evidence.json: ${slug} names unknown park "${p}".`);
    const notes = a.park_notes?.value ?? {};
    for (const p of Object.keys(notes)) if (!a.parks.value.includes(p)) errors.push(`${file}: park_notes names "${p}", which is not in its parks list.`);
    for (const p of disputedParks) {
      if (a.parks.value.includes(p)) warnings.push(`${slug} at ${p}: the blind audit disputes this link; the evidence ladder decides how it is shown.`);
    }
    const links = ladderLinks({ slug, author: a.parks.value.filter((p) => parks.has(p)), notes, evidenceByPair, gbif, ebird, catalogue, year, warnings });
    // A featured animal needs a park, or a place such as the coast (owner's Goa decision 1). A light one may
    // have none: the site then says so in words.
    if (links.length === 0 && tier === 'featured' && !a.place) errors.push(`${file}: no published park. Each animal needs at least one, or a place.`);
    if (links.length === 0 && tier === 'more' && a.parks.value.length > 0) warnings.push(`${slug}: every park link was left out, so it is published with no park.`);
    if (a.best_chance && !links.some((l) => l.park === a.best_chance.value.park)) {
      warnings.push(`${slug}: best_chance park "${a.best_chance.value.park}" is not a published park.`);
    }

    // Photo files must exist. An animal with no photo is not published (more-animals plan, section 4).
    if (a.photo) {
      const missing = PHOTO_SIZES.filter((size) => !inputs.photoExists(slug, size));
      if (missing.length && tier === 'featured') {
        for (const size of missing) errors.push(`${file}: photo file public/photos/${slug}-${size}.webp is missing.`);
      } else if (missing.length) {
        warnings.push(`${slug}: not published, the photo files are missing (${missing.map((x) => `${slug}-${x}.webp`).join(', ')}).`);
        unpublished.push({ slug, reason: 'photo files missing' });
        continue;
      }
    } else {
      warnings.push(`${slug}: not published, it has no photo.`);
      unpublished.push({ slug, reason: 'no photo' });
      continue;
    }

    const photo = a.photo
      ? publishFact(a.photo, counts, {
          ...a.photo.value,
          author: plainCredit(a.photo.value.author),
          src: { s128: `photos/${slug}-128.webp`, s480: `photos/${slug}-480.webp`, s1200: `photos/${slug}-1200.webp` },
        })
      : null;
    const risk = a.risk_category
      ? publishFact(a.risk_category, counts, { category: a.risk_category.value, number: RISK_NUMBER[a.risk_category.value] })
      : null;
    const ways = a.ways_to_see
      ? publishFact(
          a.ways_to_see,
          counts,
          a.ways_to_see.value.map((w) => {
            const site = w.park ? parks.get(w.park)?.official_url : undefined;
            return {
              kind: w.kind,
              text: w.text,
              park: w.park ?? null,
              link: site ? publishFact(site, { draft: 0, sourced: 0, checked: 0 }) : null,
              risky: w.risky,
              risk_note: w.risk_note ?? null,
            };
          }),
        )
      : null;
    const parkLinks = links.map((l) => {
      counts[l.status === 'confirmed' ? 'sourced' : 'draft'] += 1;
      return l;
    });
    if (a.park_notes) counts[a.park_notes.status] += 1;

    if ((a.group === 'reptiles' || a.group === 'amphibians') && a.kind && !kindGroup(a.kind)) {
      warnings.push(`${slug}: kind "${a.kind}" does not match a kind chip; it shows under its group only.`);
    }

    const detail = {
      slug,
      group: a.group,
      tier,
      kind: a.kind ?? null,
      dataVersion: '', // filled below
      name: publishFact(a.common_name, counts),
      wikipedia: publishFact(a.wikipedia, counts),
      photo,
      risk,
      trend: publishFact(a.trend, counts),
      spotting: publishFact(a.spotting, counts),
      best_chance: publishFact(a.best_chance, counts),
      how_to_spot: publishFact(a.how_to_spot, counts),
      ways_to_see: ways,
      parks: parkLinks,
      ...(a.place ? { place: publishFact(a.place, counts) } : {}),
      look_for: publishFact(a.look_for, counts),
      venomous: publishFact(a.venomous, counts),
      favourite_food: publishFact(a.favourite_food, counts),
      relatives: publishFact(a.relatives, counts),
      also_found_in: publishFact(a.also_found_in, counts),
      ...(held.length ? { held } : {}),
      draft: false,
    };
    detail.draft = Object.values(detail).some((v) => v && typeof v === 'object' && !Array.isArray(v) && v.status === 'draft') || parkLinks.some((l) => l.status !== 'confirmed');
    animals.push(detail);
  }

  animals.sort((x, y) => x.slug.localeCompare(y.slug));

  // Evidence titles and quotes often carry scientific names, which the site never shows (scope lock).
  const scrub = (text) => {
    if (text === null) return null;
    let t = text;
    for (const n of scientificNames) t = t.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '');
    return t.replace(/\(\s*\)/g, '').replace(/\s+([,.;:)])/g, '$1').replace(/\s{2,}/g, ' ').trim() || null;
  };
  for (const a of animals) {
    for (const l of a.parks) {
      for (const e of [l.evidence, l.also]) {
        if (!e) continue;
        e.title = scrub(e.title) ?? e.name;
        e.quote = scrub(e.quote);
      }
    }
  }

  // Index.
  const parkCount = new Map([...parks.keys()].map((p) => [p, 0]));
  for (const a of animals) for (const l of a.parks) parkCount.set(l.park, (parkCount.get(l.park) ?? 0) + 1);

  // The worldwide facts taken from an owner state count too; a state that owns all its animals hashes as before.
  const owned = [...seen].sort().filter((slug) => inputs.owners?.has(slug)).map((slug) => [slug, inputs.owners.get(slug)]);
  const dataVersion = createHash('sha256')
    .update(stable({ a: inputs.animals.map((x) => x.data), p: inputs.parks.map((x) => x.data), t: inputs.towns, s: inputs.snapshots.map((x) => x.data), g: inputs.gbif, ...(inputs.ebird ? { eb: inputs.ebird } : {}), b: inputs.blind, d: inputs.disputes, e: inputs.evidence, c: inputs.evidenceSources, y: year, ...(owned.length ? { o: owned } : {}) }))
    .digest('hex')
    .slice(0, 12);
  for (const a of animals) a.dataVersion = dataVersion;

  const index = {
    region: state.id,
    name: state.name,
    dataVersion,
    animals: animals.map((a) => ({
      slug: a.slug,
      name: a.name.value,
      group: a.group,
      tier: a.tier,
      kind: a.kind,
      sub: a.group === 'reptiles' || a.group === 'amphibians' ? kindGroup(a.kind) : null,
      spot: a.spotting?.value.score ?? null,
      risk: { category: a.risk?.value.category ?? null, number: a.risk?.value.number ?? null },
      trend: a.trend?.value.direction ?? null,
      photo: a.photo ? { s128: a.photo.value.src.s128, s480: a.photo.value.src.s480, alt: a.photo.value.alt ?? a.name.value } : null,
      parks: a.parks.map((l) => l.park),
      ...(a.place ? { place: a.place.value } : {}),
      parks_confirmed: a.parks.filter((l) => l.status === 'confirmed').length,
      park_status: a.parks.map((l) => l.status),
      venomous: a.venomous?.value === true,
      look_for: a.look_for?.value ?? null,
      ...(a.held ? { held: a.held } : {}),
      draft: a.draft,
    })),
    parks: [...parks.values()]
      .sort((x, y) => x.slug.localeCompare(y.slug))
      .map((p) => ({
        slug: p.slug,
        name: p.name.value,
        shortName: p.short_name.value,
        kind: p.kind.value,
        // A short status note shown wherever the park's kind is shown, such as "Proposed tiger reserve. Not
        // notified yet." (G6b item 9). Written only when present, so a state without notes keeps its files.
        ...(p.status_note ? { statusNote: p.status_note.value } : {}),
        lon: p.position.value.lon,
        lat: p.position.value.lat,
        radiusKm: p.radius_km.value,
        count: parkCount.get(p.slug) ?? 0,
        closedMonths: p.closed_months?.value ?? null,
        officialUrl: p.official_url?.value ?? null,
      })),
    towns: towns.map((t) => ({ slug: t.slug, name: t.name.value, lon: t.position.value.lon, lat: t.position.value.lat })),
  };

  // Facts shown on the map (parks, towns) count towards the Sources page totals too.
  for (const p of parks.values()) for (const f of [p.name, p.short_name, p.kind, p.position, p.closed_months, p.official_url]) if (f) counts[f.status] += 1;
  for (const t of towns) for (const f of [t.name, t.position]) counts[f.status] += 1;

  const sourceList = [
    ...snapshots.map((s) => ({ name: s.source, retrieved: s.retrieved, licence: s.licence })),
    ...(gbif ? [{ name: gbif.source, retrieved: gbif.retrieved, licence: gbif.licence }] : []),
    ...(ebird ? [{ name: ebird.source, retrieved: ebird.retrieved, licence: ebird.licence }] : []),
  ];
  for (const [slug, n] of parkCount) if (n === 0) warnings.push(`Park ${slug} has no animals; the map shows it as a plain dot.`);

  // Park links by status, and the evidence sources behind them (Sources page).
  const linkCounts = { confirmed: 0, likely: 0, unconfirmed: 0 };
  const bySource = new Map();
  for (const a of animals) {
    for (const l of a.parks) {
      linkCounts[l.status] += 1;
      for (const e of [l.evidence, l.also]) {
        if (!e) continue;
        const cat = catalogue.find((c) => e.url.startsWith(c.url_prefix));
        const key = cat?.id ?? e.kind;
        const row = bySource.get(key) ?? {
          name: sentenceCase(cat ? cat.name.replace(/^(the|a) /, '') : e.name),
          publisher: cat?.publisher ?? (e.kind === 'gbif' ? gbif?.source ?? 'GBIF.org' : e.kind === 'ebird' ? EBIRD_PUBLISHER : e.name),
          licence: e.licence,
          // eBird's row links to eBird itself, not to one park's hotspot.
          url: e.kind === 'ebird' ? (ebird?.url ?? e.url) : e.url,
          links: 0,
        };
        row.links += 1;
        bySource.set(key, row);
      }
    }
  }
  const evidenceSources = [...bySource.values()].sort((x, y) => y.links - x.links || x.name.localeCompare(y.name));

  const version = {
    dataVersion,
    region: state.id,
    animals: animals.length,
    tiers: { featured: animals.filter((a) => a.tier === 'featured').length, more: animals.filter((a) => a.tier === 'more').length },
    unpublished: unpublished.sort((x, y) => x.slug.localeCompare(y.slug)),
    parks: parks.size,
    facts: counts,
    sources: sourceList,
    links: linkCounts,
    evidence_sources: evidenceSources,
    audit: blind ? 'blind-audit' : 'none',
  };

  // Self-check the outputs against the published schemas.
  if (errors.length === 0) {
    for (const a of animals) {
      const r = PublishedAnimal.safeParse(a);
      if (!r.success) errors.push(...fmtIssues(`published animals/${a.slug}.json`, r.error));
    }
    const ri = StateIndex.safeParse(index);
    if (!ri.success) errors.push(...fmtIssues(`published ${state.slug}/index.json`, ri.error));
    const rv = Version.safeParse(version);
    if (!rv.success) errors.push(...fmtIssues('published version.json', rv.error));
  }

  return { state, index, animals, version, errors, warnings, scientificNames, records };
}

/** Two values of one worldwide fact agree when their values agree (status and basis may differ). */
function sameWorldwide(x, y) {
  const v = (f) => (f && typeof f === 'object' && 'value' in f ? f.value : f);
  return stable(v(x)) === stable(v(y));
}

/**
 * The owners of shared animals for `slug`: every animal of an earlier state in the registry, with the
 * worldwide facts of the first state that has it.
 * @param {string} slug
 * @param {{ repoRoot?: string }} [opts]
 */
export function ownersBefore(slug, opts = {}) {
  const reg = loadRegistry(opts.repoRoot ?? REPO_ROOT);
  const owners = new Map();
  for (const s of reg.states) {
    if (s.slug === slug) break;
    const r = buildData(loadInputs(s.root, { state: s, repoRoot: reg.repoRoot, owners }));
    for (const [k, v] of r.records) if (!owners.has(k)) owners.set(k, v);
  }
  return owners;
}

/**
 * Writes one state's published files to <outRoot>/data/published/<state>/. Clears that folder first so
 * removed animals disappear; other states' folders are left alone.
 */
export function writePublished(outRoot, { state, index, animals, version }) {
  const out = join(outRoot, 'data', 'published', state.slug);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'animals'), { recursive: true });
  writeFileSync(join(out, 'index.json'), JSON.stringify(index));
  for (const a of animals) writeFileSync(join(out, 'animals', `${a.slug}.json`), JSON.stringify(a));
  writeFileSync(join(out, 'version.json'), JSON.stringify(version, null, 2) + '\n');
}

/**
 * data/published/states.json, for the state menu: every state in the registry that has published files,
 * in registry order, with its counts, bounds and zoom range.
 */
export function statesSummary(outRoot, registry) {
  const pub = join(outRoot, 'data', 'published');
  const states = [];
  for (const s of registry.states) {
    const vf = join(pub, s.slug, 'version.json');
    if (!existsSync(vf)) continue;
    const v = JSON.parse(readFileSync(vf, 'utf8'));
    states.push({ slug: s.slug, id: s.id, name: s.name, animals: v.animals, parks: v.parks, bounds: s.bounds, minzoom: s.minzoom, maxzoom: s.maxzoom, dataVersion: v.dataVersion });
  }
  return PublishedStates.parse({ default: registry.default, states });
}

export function writeStates(outRoot, registry) {
  const summary = statesSummary(outRoot, registry);
  writeFileSync(join(outRoot, 'data', 'published', 'states.json'), JSON.stringify(summary, null, 2) + '\n');
  return summary;
}

/** One line for the log. */
export function summaryLine(result) {
  const f = result.version.facts;
  return (
    `Data build ok (${result.state.slug}): ${result.animals.length} animals (${result.version.tiers.featured} featured, ${result.version.tiers.more} more to spot, ` +
    `${result.version.unpublished.length} not published), ${result.index.parks.length} parks, ${result.index.towns.length} towns. ` +
    `Facts: ${f.draft} draft, ${f.sourced} sourced, ${f.checked} checked. ` +
    `Park links: ${result.version.links.confirmed} confirmed, ${result.version.links.likely} likely, ${result.version.links.unconfirmed} unconfirmed. ` +
    `Version ${result.version.dataVersion}.`
  );
}

/**
 * Builds the given states (default: all, in registry order) and writes each one that passes.
 * @param {{ slugs?: string[] | null, repoRoot?: string, outRoot?: string, write?: boolean,
 *   log?: (line: string) => void, warn?: (line: string) => void, error?: (line: string) => void }} [opts]
 * @returns {{ results: any[], failed: string[] }}
 */
export function buildStates({ slugs = null, repoRoot = REPO_ROOT, outRoot = repoRoot, write = true, log = console.log, warn = console.warn, error = console.error } = {}) {
  const registry = loadRegistry(repoRoot);
  for (const s of slugs ?? []) if (!registry.states.some((x) => x.slug === s)) throw new Error(`Unknown state "${s}". States: ${registry.states.map((x) => x.slug).join(', ')}.`);
  const owners = new Map();
  const results = [];
  const failed = [];
  for (const s of registry.states) {
    const wanted = !slugs || slugs.includes(s.slug);
    const result = buildData(loadInputs(s.root, { state: s, repoRoot, owners }));
    for (const [k, v] of result.records) if (!owners.has(k)) owners.set(k, v);
    if (!wanted) continue;
    for (const w of result.warnings) warn(`warning (${s.slug}): ${w}`);
    if (result.errors.length) {
      for (const e of result.errors) error(`error (${s.slug}): ${e}`);
      error(`\nData build for ${s.slug} failed with ${result.errors.length} error(s). Nothing was written for ${s.slug}.`);
      failed.push(s.slug);
      continue;
    }
    if (write) writePublished(outRoot, result);
    results.push(result);
    log(summaryLine(result));
    // The later states only need the owners; stop once every wanted state is built.
    if (slugs && slugs.every((x) => results.some((r) => r.state.slug === x) || failed.includes(x))) break;
  }
  if (write) {
    // The single-state layout before G6a: data/published/kerala.index.json and version.json. Gone now.
    for (const f of ['kerala.index.json', 'version.json']) rmSync(join(outRoot, 'data', 'published', f), { force: true });
    // The copy of the default state's animals G6a kept for the panel (data/published/animals/). Gone since G6b.
    rmSync(join(outRoot, 'data', 'published', 'animals'), { recursive: true, force: true });
    writeStates(outRoot, registry);
  }
  return { results, failed };
}

// ---------------------------------------------------------------- CLI

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const slug = stateArg();
  if (i > 0) {
    // One state's data from another folder, written under <dir>/data/published/<state>/.
    const root = resolve(process.argv[i + 1]);
    const state = slug ? getState(slug, { root }) : stateForRoot(root);
    const result = buildData(loadInputs(root, { state, owners: ownersBefore(state.slug) }));
    for (const w of result.warnings) console.warn(`warning: ${w}`);
    if (result.errors.length) {
      for (const e of result.errors) console.error(`error: ${e}`);
      console.error(`\nData build failed with ${result.errors.length} error(s). Nothing was written.`);
      process.exit(1);
    }
    writePublished(root, result);
    console.log(summaryLine(result));
  } else {
    const { failed } = buildStates({ slugs: slug ? [slug] : null });
    if (failed.length) process.exit(1);
  }
}
