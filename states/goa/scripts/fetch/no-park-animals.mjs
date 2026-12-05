// G4 extra: what GBIF shows for the five Goa animals G1 flagged as having no verified park
// (otter, monitor, mugger, dolphin, olive ridley). For each: records since 2015 inside Goa's box and outline,
// without captive records, split by precision (same rule as gbif.mjs), and where they fall relative to the six
// parks (inside a park circle or not) and by 0.05 degree cell. Counts only are stored; no coordinates.
// Usage: node states/goa/scripts/fetch/no-park-animals.mjs
import { join } from 'node:path';
import { GBIF_SINCE } from '../../../../scripts/data/schema.mjs';
import { distanceKm } from './wikidata.mjs';
import { isMain, loadCurated, loadOutline, inState, readJson, sourcesDir, DEFAULT_ROOT, today, writeJsonAtomic } from './lib/common.mjs';
import { createClient, ensureProxySupport } from '../../../../scripts/fetch/lib/http.mjs';
import { readSpeciesMatch, parkPositions, MAX_PRECISE_M } from './gbif.mjs';

const SLUGS = ['smooth-coated-otter', 'bengal-monitor', 'mugger-crocodile', 'indian-ocean-humpback-dolphin', 'olive-ridley-turtle'];
const API = 'https://api.gbif.org/v1';

if (isMain(import.meta.url)) {
  ensureProxySupport();
  const root = DEFAULT_ROOT;
  const dir = sourcesDir(root);
  const client = createClient({ minIntervalMs: { 'api.gbif.org': 300 } });
  const all = loadCurated(root);
  const parks = parkPositions(all.parks, readJson(join(dir, 'wikidata.json')));
  const polygons = loadOutline(root);
  const out = { retrieved: today(), since: GBIF_SINCE, note: 'Counts only. Box lon 73.6-74.4, lat 14.8-15.9, then inside the Goa outline (0.03 degree tolerance). Captive records left out.', animals: {} };
  for (const slug of SLUGS) {
    const a = all.animals.find((x) => x.slug === slug);
    const m = readSpeciesMatch(await client.json(`${API}/species/match?${new URLSearchParams({ name: a.scientific_name, strict: 'true' })}`), a.scientific_name);
    if (m.status !== 'resolved') { out.animals[slug] = { status: 'unresolved', reason: m.reason }; continue; }
    const recs = [];
    for (let offset = 0; offset < 3000; offset += 300) {
      const q = new URLSearchParams({ taxonKey: String(m.key), decimalLatitude: '14.8,15.9', decimalLongitude: '73.6,74.4', year: `${GBIF_SINCE},${new Date().getUTCFullYear()}`, hasCoordinate: 'true', hasGeospatialIssue: 'false', occurrenceStatus: 'PRESENT', limit: '300', offset: String(offset) });
      const r = await client.json(`${API}/occurrence/search?${q}`);
      recs.push(...r.results);
      if (r.endOfRecords) break;
    }
    const kept = recs.filter((r) => r.degreeOfEstablishment !== 'Captive' && r.degreeOfEstablishment !== 'Cultivated' && r.establishmentMeans !== 'MANAGED' && r.establishmentMeans !== 'Managed' && inState(polygons, r.decimalLongitude, r.decimalLatitude));
    const e = { status: 'resolved', gbif_name: m.name, taxon_key: m.key, in_box: recs.length, in_goa_not_captive: kept.length, precise_lt_5km: 0, obscured_ge_5km: 0, unknown_precision: 0, inside_a_park_circle_precise: {}, inside_a_park_circle_any: {}, precise_nearest_park_km: [], cells: {}, basis: {}, datasets: {}, years: {} };
    for (const r of kept) {
      const u = r.coordinateUncertaintyInMeters;
      const precise = typeof u === 'number' && u < MAX_PRECISE_M;
      if (precise) e.precise_lt_5km++; else if (typeof u === 'number') e.obscured_ge_5km++; else e.unknown_precision++;
      let nearest = { slug: null, gap: Infinity };
      for (const [ps, p] of parks) {
        const d = distanceKm({ lon: p.lon, lat: p.lat }, { lon: r.decimalLongitude, lat: r.decimalLatitude });
        if (d - p.radius_km < nearest.gap) nearest = { slug: ps, gap: d - p.radius_km };
        if (d <= p.radius_km) {
          e.inside_a_park_circle_any[ps] = (e.inside_a_park_circle_any[ps] ?? 0) + 1;
          if (precise && u < p.radius_km * 1000) e.inside_a_park_circle_precise[ps] = (e.inside_a_park_circle_precise[ps] ?? 0) + 1;
        }
      }
      if (precise) e.precise_nearest_park_km.push(Math.round(nearest.gap * 10) / 10);
      const cell = `${(Math.round(r.decimalLatitude * 20) / 20).toFixed(2)},${(Math.round(r.decimalLongitude * 20) / 20).toFixed(2)}`;
      e.cells[cell] = (e.cells[cell] ?? 0) + 1;
      e.basis[r.basisOfRecord] = (e.basis[r.basisOfRecord] ?? 0) + 1;
      const ds = r.datasetName ?? r.datasetKey; e.datasets[ds] = (e.datasets[ds] ?? 0) + 1;
      e.years[r.year] = (e.years[r.year] ?? 0) + 1;
    }
    e.precise_nearest_park_km.sort((x, y) => x - y);
    e.cells = Object.fromEntries(Object.entries(e.cells).sort((x, y) => y[1] - x[1]).slice(0, 8));
    e.datasets = Object.fromEntries(Object.entries(e.datasets).sort((x, y) => y[1] - x[1]).slice(0, 5));
    out.animals[slug] = e;
    console.log(slug, e.in_goa_not_captive, 'precise', e.precise_lt_5km, 'obscured', e.obscured_ge_5km, 'unknown', e.unknown_precision, 'in-park-any', JSON.stringify(e.inside_a_park_circle_any));
  }
  writeJsonAtomic(join(dir, 'gbif-no-park-animals.json'), out);
  console.log('Wrote data/sources/gbif-no-park-animals.json');
}
