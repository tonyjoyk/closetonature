# Goa: build workspace

Goa was built here, beside the Kerala demo, and wired into the app on 6 Dec 2026. Its curated data, evidence and source snapshots still live in this folder (`states/registry.json` points here); its tiles, outline and photos are in the repo's `public/`. Requirements: [_bmad-output/future/goa/prd-epic.md](../../_bmad-output/future/goa/prd-epic.md). Research: [_bmad-output/future/goa/research/inputs.md](../../_bmad-output/future/goa/research/inputs.md).

## Plan (owner's request, 5 Dec 2026)

| Step | What | Model | Status |
| --- | --- | --- | --- |
| G1 | Dataset A: parks, mammals, reptiles | Sonnet 5.5 | Done: 6 parks, 23 animals (`data/curated/NOTES-G1.md`) |
| G2 | Dataset B: birds, amphibians, towns | Sonnet 5.5 | Done: 17 animals, 8 towns (`data/curated/NOTES-G2.md`) |
| G3 | Base map tiles and outline for Goa | Opus 5.5 | Done: 1,204 tiles, zoom 8 to 13, 2.2 MB (`scripts/tiles/README.md`) |
| G4 | Fetch photos, Wikidata and GBIF snapshots for Goa | Sonnet 5.5 | Done: 40 of 40 photos; 13 of 80 park links have exact-record support (`data/sources/REPORT-G4.md`) |
| G5 | Park evidence for threatened animals (evidence ladder) | Opus 5.5 | Done: 33 confirmed, 22 likely, 25 not found of 80 links; 17 extra links found (`data/evidence/README.md`, four owner decisions open) |
| G6 | Make the app multi-state: `/in/goa/`, state registry, per-state data and tiles. Design: [G6-design.md](G6-design.md) | Opus 5.5, design check by Fable 5.2 | Done 6 Dec 2026: [REPORT-G6a.md](REPORT-G6a.md) (data build), [REPORT-G6b.md](REPORT-G6b.md) (app). Live at `in/goa/` |
| G7 | Roaming animals for Goa: gaur, great hornbill, Malabar giant squirrel; no new art | Opus 5.5 | Done 6 Dec 2026: [REPORT-G7.md](REPORT-G7.md) |
| G8 | Blind data audit, fixes, tests | Fable 5.2 audit; fixes by the coordinator and Sonnet 5.5 | Done 6 Dec 2026: [data/audit-g8.md](data/audit-g8.md); 39 animals published, one held back (`data/held/`) |

Why this order: G1 to G5 are independent of the Kerala code, so cheaper models can do them now by following what Kerala already settled (schema, fact status, "How to spot" format, evidence ladder, tile pipeline). G6 touches every part of the app, so it waits until the Kerala demo has passed its final review.

## Layout

Same shapes as Kerala, under this folder, so the Kerala build scripts can later read it with a different root:

- `data/curated/animals/<slug>.json`, `data/curated/parks/<slug>.json`, `data/curated/towns.json`
- `data/evidence/park-evidence.json`
- `data/sources/` (fetch snapshots)
- `public/tiles/{z}/{x}/{y}.webp`, `public/tiles/meta.json`, `public/geo/goa-outline.geojson`
- `scripts/` (Goa copies of scripts that still hard-code Kerala; merged back in G6)

Animal slugs are shared across states. An animal already in Kerala keeps its slug and its global facts; only the Goa parts (parks, best chance, how to spot, ways to see) are written afresh. Photos are shared from `public/photos/`.

## Rules carried over

- Park level only. Draft facts are marked draft. Never write a source URL that was not opened.
- No scientific names on screen, English only, Indian spelling, no em dashes or exclamation marks.
- Mhadei: "Proposed tiger reserve. Not notified yet."
- The Goa outline from geoBoundaries is CC BY 2.5 India; credit it that way.
