// Builds data/published/ from data/curated/, data/sources/ and data/audit/ (build plan 2.4).
// Usage: node scripts/data/build-data.mjs [--root <dir>]
// Exits 1 and writes nothing if any rule fails.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BlindAudit,
  CuratedAnimal,
  CuratedPark,
  CuratedTowns,
  Disputes,
  GBIF_MIN_RECORDS,
  GBIF_SEEN_OFTEN,
  GbifEvidence,
  KeralaIndex,
  PHOTO_SIZES,
  PublishedAnimal,
  REGION,
  RISK_NUMBER,
  SOURCEABLE_ANIMAL_FIELDS,
  SOURCEABLE_PARK_FIELDS,
  SourceSnapshot,
  Version,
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
  const opt = (file) => (existsSync(file) ? readJson(file) : null);
  return {
    root,
    animals: listJson(join(cur, 'animals')).map((f) => ({ file: `data/curated/animals/${f}`, data: readJson(join(cur, 'animals', f)) })),
    parks: listJson(join(cur, 'parks')).map((f) => ({ file: `data/curated/parks/${f}`, data: readJson(join(cur, 'parks', f)) })),
    towns: opt(join(cur, 'towns.json')),
    snapshots: SNAPSHOT_FILES.filter((f) => existsSync(join(src, f))).map((f) => ({ file: `data/sources/${f}`, data: readJson(join(src, f)) })),
    gbif: opt(join(src, 'gbif-evidence.json')),
    blind: opt(join(aud, 'blind.json')),
    disputes: opt(join(aud, 'disputes.json')),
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
 * Link rule (plan 2.4). For a park in the author's list, a link is published if (a) the blind audit
 * lists it too, or (b) GBIF found GBIF_MIN_RECORDS or more precise records within the park's radius
 * (the snapshot counts precise records only; obscured records never confirm a link).
 * Before the blind audit exists (blind === null) the author's links are published as "listed",
 * with a warning, so the walking skeleton and the datasets can be built and viewed.
 * @returns {{ park: string, evidence: 'seen-often'|'seen-sometimes'|'listed', status: string, records: number|null, viaGbif: boolean }[]}
 */
export function decideLinks({ author, authorStatus, blindParks, gbifRecords, disputedParks }) {
  // Only the author's parks are candidates. GBIF records at a park the author never listed do not make a
  // link (coordinator, 5 Dec 2026): they are suggestions for a person in gbif-report.json.
  const candidates = [...new Set(author)].sort();
  const out = [];
  for (const park of candidates) {
    if (disputedParks.has(park)) continue;
    const records = gbifRecords?.[park] ?? null;
    if (records !== null && records >= GBIF_MIN_RECORDS) {
      out.push({ park, evidence: records >= GBIF_SEEN_OFTEN ? 'seen-often' : 'seen-sometimes', status: 'sourced', records, viaGbif: true });
    } else if (author.includes(park) && (blindParks === null || blindParks.includes(park))) {
      out.push({ park, evidence: 'listed', status: authorStatus, records, viaGbif: false });
    }
  }
  return out;
}

/**
 * Interim "unconfirmed park" rule (owner's direction, 5 Dec 2026): threatened animals stay findable at
 * park level. Runs only when the link rule above leaves an animal with no park. It then publishes the
 * author's parks that the blind audit could not confirm (listed as unsure, or the audit has no entry for
 * the animal), marked "unconfirmed". A park the audit contradicts (it named its parks and left this one
 * out, not as unsure) stays hidden. A later evidence ladder replaces this one function.
 * @param {{ author: string[], authorStatus: string, blindEntry: { parks?: string[], parks_unsure?: string[] } | null | undefined, gbifRecords: Record<string, number> | null }} p
 * @returns {{ park: string, evidence: 'listed', status: string, records: number|null, viaGbif: false }[]}
 */
export function unconfirmedLinks({ author, authorStatus, blindEntry, gbifRecords }) {
  const unsure = blindEntry ? new Set(blindEntry.parks_unsure ?? []) : null;
  return [...new Set(author)]
    .sort()
    .filter((park) => unsure === null || unsure.has(park))
    .map((park) => ({ park, evidence: 'listed', status: authorStatus, records: gbifRecords?.[park] ?? null, viaGbif: false }));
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
  for (const { file, data } of inputs.animals) {
    const first = CuratedAnimal.safeParse(data);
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
    const r = CuratedAnimal.safeParse(merged);
    if (!r.success) {
      errors.push(...fmtIssues(`${file} (after merging sources)`, r.error));
      continue;
    }
    const a = r.data;

    // Disputed facts are not published (plan 2.4).
    const mine = disputes.filter((d) => d.animal === slug);
    const disputedParks = new Set(mine.filter((d) => d.field === 'parks' && d.park).map((d) => d.park));
    for (const d of mine) {
      if (d.field === 'parks' && d.park) continue;
      if (['slug', 'group', 'scientific_name', 'common_name', 'parks'].includes(d.field)) {
        warnings.push(`${slug}: dispute on "${d.field}" cannot hide the field; it needs a person to resolve it.`);
        continue;
      }
      delete a[d.field];
    }

    // Unknown parks.
    for (const p of a.parks.value) if (!parks.has(p)) errors.push(`${file}: links to unknown park "${p}".`);
    if (a.best_chance && !parks.has(a.best_chance.value.park)) errors.push(`${file}: best_chance names unknown park "${a.best_chance.value.park}".`);
    for (const w of a.ways_to_see?.value ?? []) if (w.park && !parks.has(w.park)) errors.push(`${file}: ways_to_see names unknown park "${w.park}".`);

    const gbifRecords = gbif?.records[slug] ?? null;
    for (const p of Object.keys(gbifRecords ?? {})) if (!parks.has(p)) errors.push(`gbif-evidence.json: ${slug} names unknown park "${p}".`);
    let links = decideLinks({
      author: a.parks.value,
      authorStatus: a.parks.status,
      blindParks: blind ? (blind.animals[slug]?.parks ?? []) : null,
      gbifRecords,
      disputedParks,
    }).filter((l) => parks.has(l.park));
    let parksStatus = 'confirmed';
    if (links.length === 0 && blind) {
      links = unconfirmedLinks({ author: a.parks.value, authorStatus: a.parks.status, blindEntry: blind.animals[slug], gbifRecords }).filter((l) => parks.has(l.park));
      if (links.length > 0) {
        parksStatus = 'unconfirmed';
        warnings.push(`${slug}: no park passed the link rule; publishing ${links.map((l) => l.park).join(', ')} as "unconfirmed" (interim rule).`);
      }
    }
    if (links.length === 0) errors.push(`${file}: no published park. Each animal needs at least one.`);
    if (a.best_chance && !links.some((l) => l.park === a.best_chance.value.park)) {
      warnings.push(`${slug}: best_chance park "${a.best_chance.value.park}" is not a published park.`);
    }

    // Photo files must exist.
    if (a.photo) {
      for (const size of PHOTO_SIZES) {
        if (!inputs.photoExists(slug, size)) errors.push(`${file}: photo file public/photos/${slug}-${size}.webp is missing.`);
      }
    }

    const photo = a.photo
      ? publishFact(a.photo, counts, {
          ...a.photo.value,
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
    const gbifSource = gbif ? { name: gbif.source, licence: gbif.licence, retrieved: gbif.retrieved } : undefined;
    const parkLinks = links.map((l) => {
      counts[l.status] += 1;
      return {
        park: l.park,
        evidence: l.evidence,
        status: l.status,
        records: l.records,
        ...(l.viaGbif && gbifSource ? { source: gbifSource } : {}),
      };
    });

    const detail = {
      slug,
      group: a.group,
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
      parks_status: parksStatus,
      favourite_food: publishFact(a.favourite_food, counts),
      relatives: publishFact(a.relatives, counts),
      also_found_in: publishFact(a.also_found_in, counts),
      draft: false,
    };
    detail.draft = Object.values(detail).some((v) => v && typeof v === 'object' && !Array.isArray(v) && v.status === 'draft') || parkLinks.some((l) => l.status === 'draft');
    animals.push(detail);
  }

  animals.sort((x, y) => x.slug.localeCompare(y.slug));

  // Index.
  const parkCount = new Map([...parks.keys()].map((p) => [p, 0]));
  for (const a of animals) for (const l of a.parks) parkCount.set(l.park, (parkCount.get(l.park) ?? 0) + 1);

  const dataVersion = createHash('sha256')
    .update(stable({ a: inputs.animals.map((x) => x.data), p: inputs.parks.map((x) => x.data), t: inputs.towns, s: inputs.snapshots.map((x) => x.data), g: inputs.gbif, b: inputs.blind, d: inputs.disputes }))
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
      spot: a.spotting?.value.score ?? null,
      risk: { category: a.risk?.value.category ?? null, number: a.risk?.value.number ?? null },
      trend: a.trend?.value.direction ?? null,
      photo: a.photo ? { s128: a.photo.value.src.s128, s480: a.photo.value.src.s480, alt: a.photo.value.alt ?? a.name.value } : null,
      parks: a.parks.map((l) => l.park),
      parks_status: a.parks_status,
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
  const version = {
    dataVersion,
    region: REGION.id,
    animals: animals.length,
    parks: parks.size,
    facts: counts,
    sources: sourceList,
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
    `Data build ok: ${result.animals.length} animals, ${result.index.parks.length} parks, ${result.index.towns.length} towns. ` +
      `Facts: ${f.draft} draft, ${f.sourced} sourced, ${f.checked} checked. Version ${result.version.dataVersion}.`,
  );
}
