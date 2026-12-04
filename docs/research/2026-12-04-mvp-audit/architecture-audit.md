---
title: "Close to Nature: MVP architecture audit"
template: solution-design
version: 1.0.0
category: decisions
status: draft
created: 2026-12-04
updated: 2026-12-04
sources:
  - CLAUDE.md
  - docs/ideation/README.md
  - docs/standards/decision-first-docs.md
  - docs/ideation/wireframes/previews/w01_home_a.png
  - docs/ideation/wireframes/previews/w05_density.png
  - docs/ideation/wireframes/previews/w06_linking.png
  - docs/ideation/wireframes/previews/w07b_detail_B.png
  - docs/ideation/wireframes/previews/w09_detail_unrolled.png
  - docs/ideation/wireframes/previews/w14_future_links.png
---

# Close to Nature: MVP architecture audit

## For decision

Audit of the data pipeline plus the recommended architecture. Seven calls for the owner; A and G block launch.

### Summary

- **What:** A static website built from reviewed data. Scheduled import scripts refresh the data and open a review request; nothing goes live until a person approves.
- **For whom:** The owner (decisions below) and the coding agents.
- **Why now:** No code yet. Data model, species ID and licence rules are costly to change after the first import.
- **Scope:** Kerala MVP, with a clean path to India and the world.
- **Biggest risk:** Licences. IUCN, eBird and Protected Planet data are free for **non-commercial use only**; ads, paid trips or sponsorship need their written permission first (RISK-1).

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| A. Commercial use | A) Non-commercial site (no ads, no paid features) · B) Plan revenue now | A: B needs written permission from three data owners | |
| B. Stack and hosting | A) Static site + data files in Git + scheduled jobs · B) Server app + database · C) No-code CMS | A: cheapest; rollback is one click | |
| C. Base map | A) Kerala outline and parks only · B) Grey street map we host ourselves · C) Paid map service | B: towns and roads for trip planners; no per-view fees | |
| D. Idea #6 Library size | A) All ~1,000 · B) Curated 100 | B published; import all ~1,000 so growth is review work, not build work | |
| E. Idea #7 Risk score | A) IUCN category · B) Category + direction | B: one IUCN record gives both; label it "global" | |
| F. Idea #9 No trend data | A) Hide · B) "Not enough data yet" | B: most non-birds have no series; label India-wide vs Kerala | |
| G. Idea #10 Map precision | A) Park level · B) Exact points · C) Park level + "Kerala only, no markers" for at-risk species | C: park level alone still exposes small sanctuaries | |

### What changed since last version

- First version.

### Open questions

- Will the site ever earn money (ads, bookings, donations with perks)? (OQ-1)
- Who reviews data and texts, and how many hours a month? (OQ-2)
- Which species go on the "no markers" list, and who signs it off? (OQ-3)
- Are Kerala park boundaries available to us, or only park centre points? (OQ-4)

--- Below this line: build details for the coding agent ---

## Table of Contents

- [Executive summary](#executive-summary): verdict, chosen design, sign-off asked
- [Problem and constraints](#problem-and-constraints): OKR and invariants, pipeline audit findings
- [Options considered](#options-considered): stack, data store, base map; verdicts on ideation decisions 6, 7, 9, 10
- [Proposed solution](#proposed-solution): components, AD-n decisions, data model, images, routes, screen changes
- [Integration and data flows](#integration-and-data-flows): per-source contracts, refresh jobs, review loop, performance budget
- [Operational and security posture](#operational-and-security-posture): licences, sensitive species, privacy, AI drafting, data-quality tests
- [Rollout and risks](#rollout-and-risks): phases, Kerala to India, risks, sign-off
- [Cost and effort](#cost-and-effort): run cost, build effort
- [Open questions](#open-questions)
- [Assumptions](#assumptions)
- [References](#references)

## Executive summary

**Problem.** The ideation pipeline (sources → import → raw store → match to Wikidata → score → review → publish) is the right shape, but it misses six things that bite in the first refresh: a stable species ID of our own, a licence field on every value, a human-override layer that survives re-import, a location-sensitivity filter, quality gates before review, and a rollback path. It also assumes data that does not exist at Kerala level: yearly population counts for most species, and public park boundaries for India.

**Design.** A static site (Astro, verified 7.4.14 on npm) with one interactive map-and-list island (Preact + MapLibre GL JS 6.20.0). The site reads versioned JSON exported from a SQLite build database. A Python pipeline imports each source into immutable snapshots in a **private** bucket, matches them to our own species ID, applies human overrides from Git, computes scores with a versioned method, filters locations by sensitivity tier, and opens a pull request with a readable diff report. A person approves the pull request; merge deploys. Rollback is a revert.

**Why it wins.** A server and database add cost, uptime work and attack surface for a site that changes monthly and serves the same data to every visitor. The static design meets the 2-second budget from a CDN, costs near zero, and makes every published value traceable to a Git commit.

**Trade-offs accepted.** Data changes ship by rebuild (minutes, not seconds). Search runs in the browser, which is fine to a few thousand species per region and needs a search index past that. India and world scale need per-region data files and, later, a tile/vector store for occurrence aggregates.

**Cost and risk headline.** Hosting about USD 0–10 a month [ASSUMPTION: free tiers hold at MVP traffic]. The headline risk is licensing: IUCN Red List, eBird and Protected Planet terms forbid commercial use without written permission (RISK-1).

**Sign-off asked.** Owner decisions A–G in the top section; then the PRD can fix OKR bands and the arch-spine can turn the AD-n list into build contracts.

## Problem and constraints

<!-- Problem: make a large, growing, refreshable animal library with place-level markers, without hand-editing data and without exposing animals to harm. -->

### Drivers

- The owner needs a library that grows from ~100 to thousands of species, refreshes from public sources, and moves from Kerala to India to the world.
- Data correctness comes before features (CLAUDE.md scope locks).
- Two personas (parent, trip planner) need place-level answers, not research-grade points.

### Non-goals (MVP)

- Mobile layout, accounts, user uploads, comments, offline mode.
- Exact GPS points for any species.
- Food and relative pages (routes reserved only, see AD-9).
- Live data at request time: all data is pre-built.

### Binding bounds and invariants

No PRD exists yet, so this document defines the first IDs. The PRD should adopt or replace them.

| ID | Handle | Statement | Passable | Good |
| --- | --- | --- | --- | --- |
| OKR-1 | **Map + list ready** | Time from navigation to map with markers and list tiles visible, desktop, cold cache | ≤ 2.0 s | ≤ 1.2 s |
| OKR-2 | **Data freshness** | Age of the oldest published value against its source's refresh cadence (README §3) | ≤ 2× cadence | ≤ 1× cadence |
| OKR-3 | **Review load** | Reviewer time per monthly refresh, Kerala | ≤ 4 h | ≤ 1 h |

[ASSUMPTION: OKR-1 is measured on a 2020-era desktop over a 20 Mbps link; OKR-2 and OKR-3 bands are proposals for the PRD.]

- **INV-1 — No precise locations:** The site shall publish no coordinate finer than the centre point of a protected area or a named place.
- **INV-2 — Hidden at-risk locations:** WHILE a species has sensitivity tier 2, the site shall show no map marker for that species.
- **INV-3 — Traceable values:** The pipeline shall attach source, retrieval date, licence and citation to every published value.
- **INV-4 — Raw is immutable:** The pipeline shall never modify a raw snapshot after it is written.
- **INV-5 — Reviewed before publish:** The deploy job shall publish only data from a commit that a named reviewer approved.
- **INV-6 — One image:** The site shall show at most one photo per species, in colour, with its credit line.
- **INV-7 — Licence-clean output:** The export step shall drop any value whose licence forbids the site's declared use (non-commercial or commercial, decision A).

### Existing constraints

- Kerala outline in the wireframes comes from the geohacker/india GeoJSON (README §4). [ASSUMPTION: its licence and boundary accuracy are unchecked; replace with Survey of India or Wikidata/OSM-derived boundary before launch.]
- Black-and-white UI; only animal photos in colour (CLAUDE.md).

### Audit of the proposed pipeline

Severity: **Blocker** (stops launch or forces rework), **High** (wrong data in front of users), **Medium** (pain at refresh time), **Low**.

| ID | Severity | Finding | Fix (AD-n) |
| --- | --- | --- | --- |
| F-1 | Blocker | Non-commercial terms on IUCN Red List, eBird (API and data) and Protected Planet (WDPA). Any revenue needs prior written permission. | Decision A; licence field + export filter (AD-6, INV-7) |
| F-2 | Blocker | A public Git repo holding raw IUCN/eBird/WDPA pulls is redistribution, which those terms restrict. | Raw snapshots in a private bucket; repo holds only derived, published values (AD-3) |
| F-3 | High | Wikidata as the species key fails on taxonomic splits and lumps (eBird/Clements, IUCN/BirdLife and GBIF backbones disagree), on Wikidata item merges, and on open editing. | Own immutable `species_id`; Wikidata QID is one crosswalk column (AD-4) |
| F-4 | High | Raw occurrence points include obscured coordinates (iNaturalist hides threatened species to a large cell), zoo and captive records, old specimens and vagrants. Matching them to parks gives false markers. | Occurrence filters + minimum record threshold + recency window (AD-5) |
| F-5 | High | "Park level" alone can still expose a species: a small sanctuary with one record is a near-exact location. | Sensitivity tiers 0/1/2 (AD-7, INV-2) |
| F-6 | High | Trend data: State of India's Birds gives India-wide trend categories, not yearly Kerala counts. Yearly series exist for few flagship mammals. A "5-year Kerala chart" will be empty for most species. | Trend records carry `scope` (global/India/Kerala) and the chart shows it; decision F |
| F-7 | High | India restricts ~900 protected areas in the public WDPA; the public India data is mostly points. Kerala park polygons may not be available from Protected Planet. | Places from Wikidata (CC0) centre points; polygons from Kerala Forest Dept. or OSM after licence check (OQ-4) |
| F-8 | Medium | No override layer: the next import overwrites a reviewer's fix. | `curated/` overrides in Git applied after import, never inside raw (AD-3) |
| F-9 | Medium | No quality gates before review; reviewers would re-read everything each month. | Automated checks + diff-only review report (AD-8) |
| F-10 | Medium | No method version on scores; a formula change silently shifts every score. | `method_version` on every score record (AD-6) |
| F-11 | Medium | Source failure (API down, schema change, rate limit) has no fallback. | Per-source contract tests; keep last good snapshot; job fails closed (AD-8) |
| F-12 | Medium | "Favourite food" from EltonTraits gives diet percentages (fruit, invertebrates), not items like "wild figs"; it covers birds and mammals only. | Food chips are curated text with sources; EltonTraits only as a check [ASSUMPTION: from memory] |
| F-13 | Medium | Species list from GBIF/iNat/eBird alone includes vagrants and errors. | Checklist cross-check status per species (`kerala_status`) and a minimum-evidence rule (AD-5) |
| F-14 | Low | Red List mapping in README §2 omits Data Deficient, Not Evaluated, Extinct; and "falling" for LC only. | Full mapping table in AD-6 |
| F-15 | Low | "Every value keeps source + date" lacks licence, citation and version. | Provenance block (AD-6, INV-3) |

## Options considered

<!-- Three architecture choices and four ideation verdicts. -->

### Stack and hosting

| Option | Strengths | Costs and risks | OKR/INV fit |
| --- | --- | --- | --- |
| **S-A Static site + Git/SQLite + scheduled CI** (recommended) | CDN-fast; near-zero cost; review = pull request; rollback = revert; no runtime secrets | Rebuild per data change; client-side search limits at very large regions | OKR-1 good; INV-4/5 enforced by Git flow |
| S-B Server-rendered app + Postgres/PostGIS | Live queries; instant edits; scales to world occurrence data | Hosting, backups, uptime, security patching; review needs an admin UI | OKR-1 needs caching; INV-5 needs custom workflow |
| S-C Headless CMS + static site | Friendly editing UI for reviewers | Second source of truth beside the pipeline; vendor lock-in; import scripts fight CMS edits | INV-4 weaker; F-8 harder |
| S-D Do nothing / hand-maintained spreadsheet | Fastest to start | Fails the "easy to refresh" requirement; no provenance | Fails INV-3, OKR-2 |

S-B wins only once occurrence data must be queried live at world scale; the trigger is in RISK-6.

### Base map (must work in black and white)

| Option | Strengths | Costs and risks | Fit |
| --- | --- | --- | --- |
| M-A Outline only: state and park shapes as GeoJSON, no tiles | Tiny; exact wireframe look; no third-party licence beyond boundary source | No towns or roads; trip planners lose context when zoomed in | OKR-1 good |
| **M-B Self-hosted vector tiles (Protomaps PMTiles extract, grayscale flavour) + MapLibre** (recommended) | Grey style exists out of the box; one static file on the CDN via range requests; no per-view fee | OSM attribution required (ODbL); India-wide boundary depiction must follow Survey of India before national launch (RISK-5) | OKR-1 good if Kerala extract only |
| M-C Hosted tile service (MapTiler, Mapbox, Stadia) | Zero setup | Per-view fees, API keys, terms vary on commercial use | OKR-1 good; cost scales with traffic |
| M-D Leaflet + raster OSM tiles | Familiar | OSM's public tile servers forbid heavy use; raster greys look muddy | Not recommended |

Verified: Protomaps offers a `grayscale` flavour; code BSD-3, tiles ODbL, styles CC0 ([Protomaps docs](https://docs.protomaps.com/)). Versions checked on npm 2026-12-04: `maplibre-gl` 6.20.0, `pmtiles` 4.5.0, `@protomaps/basemaps` 5.7.2.

### Where data lives

| Option | Strengths | Costs and risks |
| --- | --- | --- |
| **D-A Raw in private bucket (Parquet/JSON); curated overrides in Git (YAML/CSV); build DB in SQLite; published JSON in Git** (recommended) | Licence-safe; diffable review; DB rebuilt from inputs | Two places to back up |
| D-B Everything in Git | One place | Licence breach (F-2); repo bloat from occurrence dumps |
| D-C Hosted Postgres as the source of truth | Live queries | Ops cost; review and diff harder; overrides easily lost |

### Verdicts on ideation decisions 6, 7, 9, 10 (technical angle)

| Ideation decision | Recommendation there | Technical verdict |
| --- | --- | --- |
| **#6 Library size** | Curated 100 | **Agree, with a change.** The pipeline cost is the same for 100 or 1,000; the bottleneck is human review (photo, How to spot, sensitivity). Import and match all ~1,000; publish only `status = published`. Growth is then a review task. |
| **#7 Risk score** | Category + direction | **Agree.** Category and population trend come from the same IUCN assessment, so no extra source. Label the score "global (IUCN)", store `method_version`, and complete the mapping (DD and NE → `?`, EX → 10, EW → 10). |
| **#9 No trend data** | "Not enough data yet" | **Agree.** Expect most reptiles, amphibians and many mammals to show it. Show the trend's scope ("India-wide, State of India's Birds 2023") because the chart is rarely Kerala-specific (F-6). |
| **#10 Map precision** | Park level | **Agree, but not enough alone.** Add sensitivity tiers (AD-7): tier 2 species show "Found in Kerala" with no markers; small places need a minimum-evidence rule. |

## Proposed solution

<!-- Components, then numbered architecture decisions, then data model, images, routes and screen changes. -->

```mermaid
flowchart LR
  subgraph Sources["Public sources (external)"]
    IUCN[IUCN Red List API]
    GBIF[GBIF downloads]
    EB[eBird API / EBD]
    INAT[iNaturalist via GBIF]
    WD[Wikidata]
    WC[Wikimedia Commons]
    SOIB[State of India's Birds]
  end
  subgraph Private["Private zone (bucket + CI secrets)"]
    IMP[Importers, one per source]
    RAW[(Raw snapshots, immutable)]
    BUILD[Build: match, merge overrides, score, sensitivity filter]
    DB[(SQLite build DB)]
    ORIG[(Original photos)]
  end
  subgraph Repo["Git repo (public or private)"]
    CUR[curated/ overrides and texts]
    PUB[published/ JSON + image variants]
    PR[Pull request + diff report]
  end
  subgraph Public["Public CDN"]
    SITE[Static site: Astro pages + map island]
    TILES[(PMTiles Kerala extract)]
  end
  Sources --> IMP --> RAW --> BUILD
  CUR --> BUILD
  BUILD --> DB --> PUB --> PR
  WC --> ORIG --> BUILD
  PR -- reviewer approves, merge --> SITE
  TILES --> SITE
```

Trust boundary: everything left of `published/` may hold licence-restricted or precise data and never reaches the CDN.

### Components

| Component | Responsibility | Tech (version checked 2026-12-04) |
| --- | --- | --- |
| Importers | One script per source; fetch, validate shape, write a snapshot + manifest | Python, `pydantic` 2.14.4, `pygbif` 0.7.0 |
| Raw store | Immutable snapshots, one folder per source per run | Private S3-compatible bucket; Parquet for occurrences, JSON for API pulls |
| Build | Crosswalk, occurrence-to-place, overrides, scores, sensitivity filter, export | Python, `duckdb` 2.0.1 (aggregation), `shapely` 2.2.0 (point-in-polygon) |
| Build DB | Joined, queryable state of one build; rebuilt from raw + curated | SQLite file, CI artifact |
| Curated layer | Human decisions: overrides, How to spot text, food, sensitivity tier, photo choice, focal point | YAML/CSV in Git under `data/curated/` |
| Export | Writes per-region JSON and image variants | Python + Pillow 13.0.0 (one language for the whole pipeline) |
| Review | Diff report as Markdown/HTML on the pull request | GitHub Actions [ASSUMPTION: GitHub hosts the repo] |
| Site | Static pages per region and per animal; interactive island for map + list + panel | Astro 7.4.14, `@astrojs/preact` 6.1.6, Preact 11.2.0, `@preact/signals` 2.11.4 |
| Map | Markers, park pins, hover linking, viewport filtering | MapLibre GL JS 6.20.0 + PMTiles 4.5.0 |
| Hosting | CDN for pages, JSON, images, PMTiles | Cloudflare Pages + R2 [ASSUMPTION: from memory, range requests and zero egress fees on R2; any static host with byte-range support works] |

### Architecture decisions

- **AD-1 — Static build:** Binds: site and data delivery. Prevents: a runtime server or database in the MVP. Rule: The site build shall render every page from files in `published/` at build time; the browser shall fetch only static files.
- **AD-2 — One interactive island:** Binds: map, list, detail panel. Prevents: map and list keeping separate state and drifting on hover/filter. Rule: One Preact island shall own map view, filters, hover and open-panel state in a single signal store.
- **AD-3 — Three data layers:** Binds: pipeline storage. Prevents: hand edits in raw, lost overrides, licence leaks. Rule: Importers write only to `raw/` in the private bucket. Humans write only to `data/curated/`. The export step writes only to `published/`.
- **AD-4 — Own species ID:** Binds: every table and URL. Prevents: breakage on taxonomic splits, lumps and Wikidata merges. Rule: The build shall key every species on an immutable `species_id` (`sp_` + 6 digits). A `taxon_crosswalk` table shall map it to each source's taxon ID with a `match_type`.
- **AD-5 — Occurrence filter:** Binds: species-place links. Prevents: false markers. Rule: The build shall count an occurrence only when it passes every filter in the occurrence filter table below.
- **AD-6 — Provenance and method versions:** Binds: every published value and score. Prevents: untraceable or silently changed numbers. Rule: Each published value shall carry a `prov` block. Each score shall carry `method_version`.
- **AD-7 — Sensitivity tiers:** Binds: export of places and markers. Prevents: poaching and collection exposure. Rule: The export step shall publish place links by tier: tier 0 all qualifying places; tier 1 places with ≥ 3 independent records and area ≥ 50 km²; tier 2 no places. [ASSUMPTION: thresholds are proposals for reviewer sign-off.]
- **AD-8 — Gated refresh:** Binds: scheduled jobs. Prevents: broken or unreviewed data going live. Rule: A refresh job shall open a pull request only after all automated checks pass. IF a check fails, THEN the job shall keep the last good snapshot and open an issue.
- **AD-9 — Stable routes:** Binds: URLs and panel navigation. Prevents: broken shared links. Rule: Every panel state shall have a URL. A changed slug shall get a permanent redirect from the old slug.
- **AD-10 — Region-partitioned data:** Binds: export format. Prevents: one file growing past the OKR-1 budget at India scale. Rule: The export step shall write one index file per region and one detail file per species per region.

### Occurrence filter (AD-5)

| Rule | Value | Reason |
| --- | --- | --- |
| `basisOfRecord` | HUMAN_OBSERVATION, MACHINE_OBSERVATION, OCCURRENCE | Drop fossils, living (zoo) and preserved specimens |
| Captive/cultivated flag | false | Drop zoo and pet records |
| Coordinate uncertainty | ≤ 1,000 m, and not flagged obscured/generalised | iNaturalist obscures threatened taxa [from memory] |
| Recency | event date within last 15 years | Old records describe lost populations [ASSUMPTION] |
| Evidence | ≥ 2 records from ≥ 2 observers per place, or a curated confirmation | One stray record is not a reliable place |
| Licence | per INV-7 | CC BY-NC records drop if decision A = commercial |

### Data model

```mermaid
erDiagram
  SPECIES ||--o{ TAXON_CROSSWALK : "is known in sources as"
  SPECIES ||--o{ SPECIES_PLACE : "occurs at"
  PLACE ||--o{ SPECIES_PLACE : "hosts"
  REGION ||--o{ PLACE : "contains"
  SPECIES ||--o{ SPECIES_REGION : "listed in"
  REGION ||--o{ SPECIES_REGION : "lists"
  SPECIES ||--o{ SCORE : "rated by"
  SPECIES ||--o{ TREND_POINT : "has series"
  SPECIES ||--o{ CONTENT_BLOCK : "described by"
  SPECIES ||--o| MEDIA : "shown by"
  SPECIES ||--o{ RELATION : "links to"
  SOURCE_SNAPSHOT ||--o{ PROVENANCE : "backs"
```

| Table | Key fields | Notes |
| --- | --- | --- |
| `species` | `species_id`, `slug`, `scientific_name`, `common_name_en`, `group` (mammal/bird/reptile/amphibian), `status` (draft/reviewed/published/retired), `sensitivity_tier` (0/1/2) | `slug` unique; `retired` keeps redirects |
| `taxon_crosswalk` | `species_id`, `source` (wikidata/gbif/iucn/ebird/inat), `source_taxon_id`, `match_type` (exact/synonym/split/lump/manual), `checked_at` | One row per source; `manual` needs a reviewer |
| `region` | `region_id` (ISO 3166-2, e.g. `IN-KL`), `parent_id` (`IN`), `name`, `bbox`, `slug` | World → country → state |
| `place` | `place_id`, `region_id`, `wikidata_qid`, `wdpa_id` (nullable), `name`, `kind` (national park, wildlife sanctuary, tiger reserve, bird sanctuary, other), `centroid`, `area_km2`, `boundary_ref` (private) | Published: name, kind, centroid only |
| `species_region` | `species_id`, `region_id`, `kerala_status` (resident/migrant/vagrant/introduced), `checklist_confirmed` (bool) | Drives the list |
| `species_place` | `species_id`, `place_id`, `record_count`, `observer_count`, `last_seen_year`, `confidence` (high/medium/low), `prov` | `confidence` = rule-based from counts and recency |
| `score` | `species_id`, `region_id` (null for global), `kind` (risk/spotting/trend), `value` (int or null = `?`), `inputs` (JSON), `method_version`, `computed_at`, `reviewed_by` | Spotting inputs: reporting rate, visibility, reachability, seasonality |
| `trend_point` | `species_id`, `scope` (global/IN/IN-KL), `year`, `index_value`, `series_source`, `confidence` | Chart only when ≥ 2 points in window |
| `content_block` | `species_id`, `kind` (how_to_spot, food, ways_to_see), `body` (structured), `sources[]`, `drafted_by` (human/ai), `reviewed_by`, `reviewed_at` | AI text cannot publish without `reviewed_by` |
| `media` | `species_id`, `commons_file`, `author`, `licence` (CC0/CC BY/CC BY-SA/PD), `licence_url`, `credit_text`, `focal_x`, `focal_y`, `sha256`, `variants` | Exactly one per species (INV-6) |
| `relation` | `from_species_id`, `to_kind` (species/food), `to_id` or `label`, `rank` | Max 5 relatives; food links later |
| `source_snapshot` | `snapshot_id`, `source`, `retrieved_at`, `query`, `licence`, `citation`, `doi` (GBIF), `sha256`, `row_count` | Manifest of each raw pull |
| `prov` (embedded) | `snapshot_id`, `source`, `retrieved_at`, `licence`, `citation_short`, `url` | Copied into published JSON |

Published JSON shapes (export contracts):

- `published/regions/IN-KL/index.json`: `{ region, updated_at, species: [{ id, slug, name, sci, group, spot, risk, trend, thumb, places: [place_id] }], places: [{ id, name, kind, lng, lat, count }] }`. Target ≤ 60 KB gzip for 100 species [ASSUMPTION].
- `published/regions/IN-KL/species/<slug>.json`: full detail with `prov` per field.
- `published/meta.json`: `{ build_id, data_updated_at, sources: [{ name, retrieved_at, licence, citation }] }`.

### Score methods (AD-6)

| Score | Method v1 | Null rule |
| --- | --- | --- |
| Risk (global) | LC 1 (2 if decreasing) · NT 3/4 · VU 5/6 · EN 7/8 · CR 9 · EW 10 · EX 10 (hidden from list) | DD, NE, not assessed → `?` |
| Spotting (region) | 0.40 reporting rate + 0.25 visibility + 0.20 reachability + 0.15 seasonality (README §2) | `?` if reporting rate missing and no reviewer score |
| Trend | SoIB category (birds) → −2..+2; census series; else IUCN trend (decreasing −1, stable 0, increasing +1) | `?` + "Not enough data yet" |

[ASSUMPTION: reporting rate for birds comes from the eBird Basic Dataset (request access) aggregated offline; the eBird API alone returns only recent sightings, from memory.]

### Image pipeline (one image, three sizes)

| Variant | Use | Size | Format |
| --- | --- | --- | --- |
| `thumb` | Map marker (round crop on focal point) and sidebar | 128×128 | WebP |
| `card` | List tile | 480 px wide | WebP |
| `detail` | Detail panel | 1200 px wide | WebP + JPEG fallback [ASSUMPTION: JPEG only for share previews] |

- Source: one Wikimedia Commons file per species, chosen by a reviewer; licence must be CC0, PD, CC BY or CC BY-SA.
- Store the original in the private bucket; generate variants at export; file names carry a content hash, so caches never serve a stale photo.
- Store `credit_text` as "Photo: author name, licence short name, via Wikimedia Commons" with the file page link.
- Resizing and cropping are adaptations under CC BY-SA [ASSUMPTION: treat as such]; keep the same licence on the variant and link to it.

### Routes (AD-9)

| Route | Content | Notes |
| --- | --- | --- |
| `/` | Redirect to the default region | Later: pick by user's location |
| `/in/kerala/` | Map + list for Kerala | Filters as query: `?group=birds&sort=spot` |
| `/in/kerala/great-hornbill/` | Map + sidebar + detail panel open | Pre-rendered HTML, share preview image |
| `/in/kerala/great-hornbill/#trend` | Same, scrolled to a section | Anchors: `#how-to-spot`, `#trend`, `#relatives`, `#places` |
| `/in/kerala/places/thattekad/` | List filtered to one place (park pin click) | Optional in MVP |
| `/in/kerala/food/wild-figs/` | Reserved: food page (later) | Do not ship in MVP |
| `/animals/great-hornbill/` | Reserved: global species page (later) | Canonical for region-free fields |

- Panel navigation pushes history entries, so Back closes the panel or returns to the previous stacked page (wireframe w14).
- Region segment uses the country code plus a state slug; the data uses ISO 3166-2 (`IN-KL`).
- Slugs come from the English common name, lower case; on a clash, append the genus.

### Changes for the final screens (architecture-driven)

| ID | Screen element | Where | Why |
| --- | --- | --- | --- |
| SCR-1 | Photo credit line under every photo ("Photo: author, licence, Wikimedia Commons") | Detail panel; tile hover/tooltip or credits page for thumbnails | CC BY / BY-SA attribution |
| SCR-2 | "Data updated" stamp with the build date, linking to a Sources page | Header or list footer, and detail panel footer | INV-3, OKR-2 |
| SCR-3 | Source line under each score and the chart ("Source: IUCN Red List 2025-2, global") | Score boxes, trend chart | Attribution; scope honesty |
| SCR-4 | Trend scope label ("India-wide trend") and "Not enough data yet" state | Trend card and chart | F-6, decision F |
| SCR-5 | "Found in Kerala. Exact places hidden to protect this animal." state, no markers | Detail "Where in Kerala", map | AD-7 tier 2 |
| SCR-6 | Map attribution "© OpenStreetMap contributors, Protomaps" | Map corner | ODbL |
| SCR-7 | Sources and licences page listing every source, citation, GBIF download DOI | Footer link | IUCN, eBird, GBIF, WDPA terms |
| SCR-8 | URL changes when a panel opens; Back button closes it; "Copy link" on the detail | Detail panel | AD-9 shareable pages |
| SCR-9 | Confidence hint on each place ("seen often" / "seen rarely") | "Where in Kerala" rows | `species_place.confidence` |
| SCR-10 | Risk label says "global" | Risk box | Decision E |
| SCR-11 | "Report a mistake" link per animal | Detail footer | Feeds the review loop |

## Integration and data flows

<!-- Source contracts, refresh jobs, review loop, performance. -->

### Source contracts

| Source | Access | Cadence | Contract test | Licence note |
| --- | --- | --- | --- | --- |
| IUCN Red List | API v4 with token (secret in CI) | Yearly + on new Red List version | Category in known set; trend in known set | Non-commercial; no raw redistribution |
| GBIF (incl. iNaturalist research grade) | Async download API with DOI | Monthly | Darwin Core columns present; row count within ±30% of last run | Per-record CC0 / CC BY / CC BY-NC; cite download DOI |
| eBird | API (recent, hotspots) + EBD file (by request) | Monthly (API), quarterly (EBD) | Species codes resolve in crosswalk | Non-commercial; sensitive species obscured by eBird |
| Wikidata | SPARQL / entity JSON | Monthly | QIDs still exist, not redirected (merge check) | CC0 |
| Wikimedia Commons | API for file metadata | On change | Licence still in allowed set; file not deleted | Per file; attribution required |
| State of India's Birds | Published release files | Per edition (~3 years) | Species names resolve | [ASSUMPTION: licence unverified; check Zenodo record] |
| Protected areas | Wikidata places; WDPA (non-commercial) or Kerala Forest Dept. for boundaries | Yearly | Place count stable | WDPA non-commercial; India restricts ~900 PAs |

### Refresh run (happy path and failure path)

```mermaid
sequenceDiagram
  participant Cron as Scheduled CI job
  participant Imp as Importer
  participant Src as Source API
  participant Raw as Private bucket
  participant Bld as Build + checks
  participant Git as Git repo
  participant Rev as Reviewer
  participant CDN as Hosting
  Cron->>Imp: start source X (monthly)
  Imp->>Src: fetch (rate limited, retries x3)
  alt source error or contract test fails
    Imp->>Git: open issue "source X failed", keep last good snapshot
  else ok
    Imp->>Raw: write snapshot + manifest (sha256)
    Cron->>Bld: rebuild from all latest snapshots + curated/
    Bld->>Bld: checks (schema, invariants, diff thresholds)
    alt check fails
      Bld->>Git: open issue with failing check, no PR
    else pass
      Bld->>Git: open PR: published/ diff + review report
      Rev->>Git: approve, or request changes (edit curated/)
      Git->>CDN: on merge, build and deploy
    end
  end
```

- **Idempotency:** a snapshot's ID is `source + retrieved_at + sha256`; rerunning a build with the same snapshots and curated files yields byte-identical `published/` output.
- **Review loop:** "failed review loops back" = reviewer edits `data/curated/` in the same PR; the build re-runs on push. Raw stays untouched (INV-4).
- **Review report:** lists only changes: species added/removed, score changes > 1 point, places added/removed, new photos, new or changed texts; plus a 5-species random spot-check list.
- **Rollback:** revert the merge commit; the deploy job republishes the previous `published/`.

### Performance budget (OKR-1)

| Item | Budget (gzip) | Notes |
| --- | --- | --- |
| HTML + CSS | ≤ 40 KB | Pre-rendered list tiles for first view |
| JS: island + MapLibre | ≤ 330 KB | MapLibre is the bulk [ASSUMPTION: ~250 KB gzip, from memory]; load map script with high priority |
| Region index JSON | ≤ 60 KB | 100 species, ~25 places |
| Marker thumbnails | ≤ 300 KB | ~100 × 3 KB WebP, lazy for off-screen; or one sprite sheet |
| Base map tiles at first view | ≤ 400 KB | Kerala PMTiles extract, max zoom 13 [ASSUMPTION] |
| Card images above the fold | ≤ 200 KB | 6–9 tiles × ~25 KB |

- Render the list from pre-rendered HTML, so tiles show before the map script runs.
- Load detail JSON on hover-intent or click; prefetch the top 6.
- Lighthouse CI in the pipeline fails the PR if LCP > 2.0 s on the desktop profile.

## Operational and security posture

<!-- Licences, sensitive locations, privacy, AI, quality tests. -->

### Licences and API terms

| Source | Terms (checked 2026-12-04 via web search; official pages not fetched, host blocked) | Blocks publishing? | Blocks commercial use? |
| --- | --- | --- | --- |
| IUCN Red List | Non-commercial use only; commercial use needs IUCN permission (IBAT for commercial); no bulk redistribution of raw data; cite the Red List version | No, with citation | **Yes** without permission |
| eBird API + data | API licence non-commercial; commercial use needs Cornell Lab written permission; "commercial" includes non-profit revenue generation; API key not shareable; sensitive species obscured | No, with attribution | **Yes** without permission |
| GBIF | Per-dataset licence: CC0, CC BY or CC BY-NC; cite download DOI; publisher licence wins | No | CC BY-NC records only; filter them (INV-7) |
| iNaturalist (via GBIF) | Observer-chosen licence, default CC BY-NC [from memory]; photos separately licensed | No | NC records and photos: yes; do not use iNat photos |
| Protected Planet (WDPA) | Non-commercial; derived works also; link back and cite; India restricts many records | No, with citation | **Yes** without permission |
| Wikidata | CC0 | No | No |
| Wikimedia Commons | Per file; CC BY / BY-SA need credit, licence link; BY-SA variants stay BY-SA | No, with credit | No (Commons hosts no NC files [from memory]) |
| OSM / Protomaps tiles | ODbL; visible attribution | No, with attribution | No |
| State of India's Birds | Licence not confirmed | Check before use | Check |
| EltonTraits | [ASSUMPTION: open licence, from memory, unverified] | Check | Check |

Verification note: iucnredlist.org and birds.cornell.edu could not be fetched from this session (network blocked); claims above come from search-result summaries of those pages and third-party clients. Read the official pages before launch (OQ-1).

### Sensitive-species protection (AD-7, INV-1, INV-2)

- **Tier 0:** common species; publish all qualifying places.
- **Tier 1:** threatened (VU and above) or traded species; publish only places passing the AD-7 evidence and area rule.
- **Tier 2:** species on the eBird sensitive list, high-trade species (e.g. pangolins, tortoises, some geckos and frogs, slender loris) [ASSUMPTION: list for reviewer]; no markers, text "Found in Kerala".
- Exact coordinates never leave the private zone; `published/` holds place IDs and centroids only.
- An export test fails the build if any published coordinate is not a place centroid.
- Sensitivity tier is a curated field; only a named reviewer can lower it.

### Privacy and security

- User location: browser geolocation only, used in the browser to draw the "you are here" dot; never sent or stored. No cookies, no accounts.
- Secrets: IUCN token, eBird key, bucket keys in CI secrets only; never in the browser bundle.
- Static site: no server attack surface; set a strict Content Security Policy (self + tile host).
- Telemetry for OKR-1: privacy-friendly page-timing beacon (e.g. Cloudflare Web Analytics) [ASSUMPTION]; no personal data.

### AI-drafted "How to spot" (probabilistic component)

- AI runs only in the pipeline, never at page load; the site serves reviewed text.
- Input: cited source excerpts stored in `content_block.sources`; output must cite them.
- Gate: `content_block.reviewed_by` required; the export drops unreviewed AI text (non-AI fallback: section hidden with "Coming soon").
- Spend cap: one draft per species per method version; budget cap per run [ASSUMPTION: under USD 20 per 100 species].

### Data-quality testing

| Layer | Check | Fails |
| --- | --- | --- |
| Importer | Contract test per source (schema, enum sets, row-count band ±30%) | Job, issue opened |
| Build | Referential integrity (every `species_place` has a place and species) | Build |
| Build | Invariants: INV-1, INV-2, INV-3 (no value without `prov`), INV-6 (one image with credit), INV-7 | Build |
| Build | Ranges: scores 1–10 or `?`; trend −2..+2 or `?`; relatives ≤ 5; places ≤ 5 shown | Build |
| Build | Diff thresholds: > 5% species removed, or > 20% scores changed, needs an explicit "accept large change" label on the PR | PR blocked |
| Build | Golden set: ~20 well-known species with expert-confirmed parks (e.g. Nilgiri tahr at Eravikulam) must match | Build |
| Site | Zod schema check on `published/` at site build (`zod` 4.6.7) | Site build |
| Site | Playwright e2e (`@playwright/test` 1.65.2): hover linking, panel URL, back button, tier-2 has no markers | PR |
| Site | Lighthouse CI: LCP ≤ 2.0 s desktop | PR |
| Human | Reviewer spot-check of 5 random species per refresh | Review |

## Rollout and risks

<!-- Phases, scale path, risks, sign-off. -->

### Phases

| Phase | Ships | Exit check |
| --- | --- | --- |
| P0 Spike (1 week) | GBIF + Wikidata import for 10 species; match to Kerala places; one page | Golden set for 10 species passes |
| P1 Pipeline | All importers, crosswalk, scores v1, sensitivity tiers, review PR | 1,000 species imported; 100 reviewed |
| P2 Site | Region page, detail panel, routes, images, credits | OKR-1 met in Lighthouse CI |
| P3 Beta | Usability test (README §4 test plan) on staging URL, no indexing | Test tasks pass; data errors < 2 per 100 species |
| P4 Launch | Public Kerala site | Owner sign-off; licence check (OQ-1) closed |

Rollback: revert the merge commit for data; redeploy the previous build for code. No migrations exist, because the build DB is rebuilt each time.

### Scaling Kerala → India → world

| Step | What changes | What stays |
| --- | --- | --- |
| Add a state | New `region` row, places, region index file; pipeline parameter = region | Model, routes, site |
| India view | State-level aggregation pins at low zoom; per-state index files loaded on demand | Static delivery |
| India boundary | Use Survey of India boundary for the national outline and tiles (RISK-5) | — |
| Occurrence volume (India: tens of millions of GBIF rows [ASSUMPTION]) | DuckDB over Parquet in the bucket; still aggregated offline | SQLite build DB (aggregates are small) |
| World | Consider Postgres/PostGIS and a search service when one region index exceeds 500 KB gzip or builds exceed 30 minutes (RISK-6) | Species ID, crosswalk, routes |

### Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| RISK-1 | Revenue added later breaks IUCN/eBird/WDPA terms | Medium | Site must remove scores and places | Decision A; INV-7 licence filter; ask permission early |
| RISK-2 | Raw restricted data leaks via public repo | Medium | Terms breach | AD-3 private bucket; CI check that `raw/` is absent from repo |
| RISK-3 | Location exposure harms animals | Low | Severe | AD-7 tiers; reviewer sign-off on tier list |
| RISK-4 | Thin trend data makes the trend card mostly empty | High | Weak feature | Scope label; decision F; add Kerala census series where they exist |
| RISK-5 | India boundary depiction differs from Survey of India | Medium (India phase) | Legal and reputational in India | Official boundary data before national launch |
| RISK-6 | Static build too slow or index too big at India/world scale | Low (MVP) | Slow pages | AD-10 partitioning; move to S-B at the stated trigger |
| RISK-7 | Source API change (e.g. IUCN v3 to v4 broke clients) | Medium | Stale data | Contract tests; last-good snapshot; OKR-2 alert |
| RISK-8 | Reviewer capacity too low | Medium | Stale or unreviewed data | Diff-only review; OKR-3; OQ-2 |
| RISK-9 | Park boundaries unavailable (WDPA India restrictions) | High | Weak place matching | Centroid + radius fallback; Kerala Forest Dept. data; OQ-4 |

### Sign-off

| Approver | Area | Status |
| --- | --- | --- |
| Owner | Decisions A–G, licence stance | Pending |
| Data reviewer (to be named, OQ-2) | Sensitivity tier list, golden set | Pending |
| Coding agent (arch-spine) | AD-1 to AD-10 into build contracts | Pending |

## Cost and effort

<!-- Run cost and build effort, all estimates tagged. -->

| Item | Monthly cost | Notes |
| --- | --- | --- |
| Static hosting + CDN | USD 0 | Free tier [ASSUMPTION] |
| Bucket (raw snapshots, photos, PMTiles) | USD 0–5 | < 20 GB Kerala [ASSUMPTION] |
| CI minutes | USD 0 | Monthly jobs fit free tier [ASSUMPTION] |
| Source APIs (IUCN, GBIF, eBird, Wikidata, Commons) | USD 0 | Non-commercial use |
| AI drafting | ≤ USD 20 per 100 species, one-off | Hard cap per run |
| Commercial licences (if decision A = B) | Unknown | IBAT, Cornell Lab, UNEP-WCMC quotes needed |

Effort, one full-stack developer [ASSUMPTION]:

| Work | Estimate |
| --- | --- |
| Pipeline: importers, crosswalk, filters, scores, export, checks | 4–5 weeks |
| Site: island, map, list, panel, routes, images | 3–4 weeks |
| Review tooling and report | 1 week |
| Data review of 100 species (photos, texts, tiers) | 40–60 reviewer hours |

Dependencies: eBird Basic Dataset access request (lead time [ASSUMPTION: 1–2 weeks]); IUCN API token; reviewer availability.

## Open questions

| ID | Question | Owner | Needed by |
| --- | --- | --- | --- |
| OQ-1 | Will the site ever earn money (ads, bookings, donations with perks, sponsorship)? Confirm official IUCN, eBird and WDPA terms against that answer. | Owner | Before P1 |
| OQ-2 | Who reviews data and text, and how many hours a month? | Owner | Before P1 |
| OQ-3 | Which species are tier 1 and tier 2, and who signs the list? | Owner + data reviewer | Before P3 |
| OQ-4 | Can we get Kerala protected-area boundaries (Kerala Forest Dept., WDPA restricted data, OSM) under a usable licence? | Coding agent, then owner | P0 spike |
| OQ-5 | What is the licence of State of India's Birds trend data and of EltonTraits? | Coding agent | Before P1 |
| OQ-6 | Is the Git repo public or private? (A public repo is fine only for `published/` and `curated/`.) | Owner | Before P1 |
| OQ-7 | Do we keep the geohacker Kerala outline, or switch to an official boundary? | Coding agent | P2 |

## Assumptions

- No PRD exists; OKR-1 to OKR-3 and INV-1 to INV-7 are defined here as proposals.
- Measurement profile for OKR-1: 2020-era desktop, 20 Mbps, cold cache.
- GitHub hosts the repo and runs the scheduled jobs; Cloudflare Pages + R2 (or any static host with byte-range support) hosts the site.
- R2 has no egress fees and supports range requests (from memory).
- MapLibre GL JS is about 250 KB gzip (from memory).
- iNaturalist obscures threatened-species coordinates and defaults to CC BY-NC (from memory).
- eBird API returns only recent sightings; reporting rates need the eBird Basic Dataset (from memory).
- EltonTraits has an open licence and covers birds and mammals only (from memory, unverified).
- State of India's Birds licence is unknown.
- Thresholds in AD-5 and AD-7, the diff thresholds, the image sizes and the payload budgets are starting values to tune.
- Effort and cost figures are rough estimates for one developer at MVP traffic.
- Tier-2 example species are illustrative, not a reviewed list.

## References

- Project: [CLAUDE.md](../../../CLAUDE.md), [Ideation README](../../ideation/README.md), [Decision-first standard](../../standards/decision-first-docs.md)
- GBIF data user agreement and citation: https://www.gbif.org/terms/data-user, https://www.gbif.org/citation-guidelines
- eBird API terms: https://www.birds.cornell.edu/home/ebird-api-terms-of-use/ ; eBird data access terms: https://www.birds.cornell.edu/home/ebird-data-access-terms-of-use
- IUCN Red List terms: https://www.iucnredlist.org/terms/terms-of-use (not fetched; summarised from search results)
- Protected Planet terms: https://www.protectedplanet.net/c/terms-and-conditions ; India profile: https://protectedplanet.net/country/IND
- Survey of India boundary scrutiny: https://surveyofindia.gov.in/pages/scrutiny-of-external-boundary-and-coast-line-of-india
- Protomaps docs: https://docs.protomaps.com/
- State of India's Birds 2023: https://zenodo.org/records/11124590
- Package versions: npm registry and PyPI, checked 2026-12-04
