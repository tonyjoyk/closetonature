// Builds data/published/ from data/curated/, data/sources/ and data/audit/ (build plan 2.4).
// Usage: node scripts/data/build-data.mjs [--root <dir>]
// Exits 1 and writes nothing if any rule fails.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parkLinkStatus } from './evidence-ladder.mjs';
import {
  BlindAudit,
  CuratedPark,
  CuratedTowns,
  Disputes,
  EvidenceSources,
  GbifEvidence,
  KeralaIndex,
  PHOTO_SIZES,
  ParkEvidenceFile,
  PublishedAnimal,
  REGION,
  RISK_NUMBER,
  SOURCEABLE_ANIMAL_FIELDS,
  SOURCEABLE_PARK_FIELDS,
  SourceSnapshot,
  Version,
  curatedAnimalSchema,
  kindGroup,
} from './schema.mjs';

export const DEFAULT_ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

// ---------------------------------------------------------------- loading

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const listJson = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);
const SNAPSHOT_FILES = ['wikidata.json', 'commons.json'];

/**
 * Reads every input file. Missing optional files become null.
 * @param {string} root
 */
export function loadInputs(root = DEFAULT_ROOT) {
  const cur = join(root, 'data', 'curated');
  const src = join(root, 'data', 'sources');
  const aud = join(root, 'data', 'audit');
  const evi = join(root, 'data', 'evidence');
  const opt = (file) => (existsSync(file) ? readJson(file) : null);
  return {
    root,
    // Featured animals (full guides), then the light "More to spot" records.
    animals: [
      ...listJson(join(cur, 'animals')).map((f) => ({ file: `data/curated/animals/${f}`, data: readJson(join(cur, 'animals', f)) })),
      ...listJson(join(cur, 'animals-more')).map((f) => ({ file: `data/curated/animals-more/${f}`, data: readJson(join(cur, 'animals-more', f)) })),
    ],
    parks: listJson(join(cur, 'parks')).map((f) => ({ file: `data/curated/parks/${f}`, data: readJson(join(cur, 'parks', f)) })),
    towns: opt(join(cur, 'towns.json')),
    snapshots: SNAPSHOT_FILES.filter((f) => existsSync(join(src, f))).map((f) => ({ file: `data/sources/${f}`, data: readJson(join(src, f)) })),
    gbif: opt(join(src, 'gbif-evidence.json')),
    blind: opt(join(aud, 'blind.json')),
    disputes: opt(join(aud, 'disputes.json')),
    evidence: opt(join(evi, 'park-evidence.json')),
    evidenceSources: opt(join(evi, 'sources.json')),
    // The ladder measures the age of evidence from this year.
    year: new Date().getUTCFullYear(),
    photoExists: (slug, size) => existsSync(join(root, 'public', 'photos', `${slug}-${size}.webp`)),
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
const HELD_FIELDS = { risk_category: 'risk', trend: 'trend', spotting: 'spotting', best_chance: 'best_chance' };

/**
 * Animal-to-park links by the evidence ladder (owner's decision, 5 Dec 2026; scripts/data/evidence-ladder.mjs).
 * Every park on the author's list is a candidate. Each gets a status: confirmed (with its source), likely
 * (with its source) or unconfirmed (no evidence yet, shown as "Park not confirmed yet"). A link the evidence
 * contradicts is left out. Parks the author did not list are never added, whatever the evidence: a person
 * adds them to the curated file.
 * @param {{ slug: string, author: string[], notes: Record<string, string>, evidenceByPair: Map<string, any>,
 *   gbif: any | null, catalogue: any[], year: number, warnings: string[] }} p
 */
export function ladderLinks({ slug, author, notes, evidenceByPair, gbif, catalogue, year, warnings }) {
  const out = [];
  const gbifCite = gbif ? /https:\/\/\S+/.exec(gbif.citation ?? '')?.[0] ?? null : null;
  for (const park of [...new Set(author)].sort()) {
    const entry = evidenceByPair.get(`${slug}|${park}`) ?? null;
    const precise = gbif?.records[slug]?.[park];
    const g =
      gbif && gbifCite && typeof precise === 'number'
        ? { precise, since: gbif.since, title: gbif.citation ?? gbif.source, url: gbifCite, year: Number(gbif.retrieved.slice(0, 4)), checked_on: gbif.retrieved, licence: gbif.licence }
        : null;
    const r = parkLinkStatus({ entry, gbif: g, catalogue, year });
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
 * Pure: inputs in, published objects plus errors and warnings out.
 * @param {ReturnType<typeof loadInputs>} inputs
 */
export function buildData(inputs) {
  const errors = [];
  const warnings = [];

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

    // Disputed facts are not published (plan 2.4).
    const mine = disputes.filter((d) => d.animal === slug);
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
    const links = ladderLinks({ slug, author: a.parks.value.filter((p) => parks.has(p)), notes, evidenceByPair, gbif, catalogue, year, warnings });
    // A featured animal needs a park. A light one may have none: the site then says so in words.
    if (links.length === 0 && tier === 'featured') errors.push(`${file}: no published park. Each animal needs at least one.`);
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

  const dataVersion = createHash('sha256')
    .update(stable({ a: inputs.animals.map((x) => x.data), p: inputs.parks.map((x) => x.data), t: inputs.towns, s: inputs.snapshots.map((x) => x.data), g: inputs.gbif, b: inputs.blind, d: inputs.disputes, e: inputs.evidence, c: inputs.evidenceSources, y: year }))
    .digest('hex')
    .slice(0, 12);
  for (const a of animals) a.dataVersion = dataVersion;

  const index = {
    region: REGION.id,
    name: REGION.name,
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
          publisher: cat?.publisher ?? (e.kind === 'gbif' ? gbif?.source ?? 'GBIF.org' : e.name),
          licence: e.licence,
          url: e.url,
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
    region: REGION.id,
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
    const ri = KeralaIndex.safeParse(index);
    if (!ri.success) errors.push(...fmtIssues('published kerala.index.json', ri.error));
    const rv = Version.safeParse(version);
    if (!rv.success) errors.push(...fmtIssues('published version.json', rv.error));
  }

  return { index, animals, version, errors, warnings, scientificNames };
}

/** Writes the published files. Clears the folder first so removed animals disappear. */
export function writePublished(root, { index, animals, version }) {
  const out = join(root, 'data', 'published');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'animals'), { recursive: true });
  writeFileSync(join(out, 'kerala.index.json'), JSON.stringify(index));
  for (const a of animals) writeFileSync(join(out, 'animals', `${a.slug}.json`), JSON.stringify(a));
  writeFileSync(join(out, 'version.json'), JSON.stringify(version, null, 2) + '\n');
}

// ---------------------------------------------------------------- CLI

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const root = i > 0 ? resolve(process.argv[i + 1]) : DEFAULT_ROOT;
  const result = buildData(loadInputs(root));
  for (const w of result.warnings) console.warn(`warning: ${w}`);
  if (result.errors.length) {
    for (const e of result.errors) console.error(`error: ${e}`);
    console.error(`\nData build failed with ${result.errors.length} error(s). Nothing was written.`);
    process.exit(1);
  }
  writePublished(root, result);
  const f = result.version.facts;
  console.log(
    `Data build ok: ${result.animals.length} animals (${result.version.tiers.featured} featured, ${result.version.tiers.more} more to spot, ` +
      `${result.version.unpublished.length} not published), ${result.index.parks.length} parks, ${result.index.towns.length} towns. ` +
      `Facts: ${f.draft} draft, ${f.sourced} sourced, ${f.checked} checked. ` +
      `Park links: ${result.version.links.confirmed} confirmed, ${result.version.links.likely} likely, ${result.version.links.unconfirmed} unconfirmed. ` +
      `Version ${result.version.dataVersion}.`,
  );
}
