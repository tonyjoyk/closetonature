---
title: "Close to Nature: Goa (future epic)"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: draft
created: "2026-12-05"
updated: "2026-12-05"
---

<!-- Planning only. Not part of the Kerala demo. Hand-written to the prd-epic template (decision-first variant); no headless BMAD run was used. -->

# Close to Nature: Goa (future epic)

## For decision

A plan to bring the product to Goa after Kerala. It asks the owner to pick places, wording and launch order. Nothing here changes the Kerala demo.

### Summary

- **What:** Add Goa as a second state: 6 to 8 places, 40 animals (27 reused from Kerala), its own map tiles.
- **For whom:** Parents and trip planners visiting Goa's sanctuaries, not only its beaches.
- **Why now:** Goa is small and has a ready list; a few cheap choices in the Kerala build now keep Goa cheap later.
- **Scope:** English only, desktop only, same fields and rules as Kerala. No new features.
- **Biggest risk:** Thin public data for mammals and snakes. Eleven of 40 animals would rest on expert text, not on records (see REQ-06).

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Which places to include | A) 6 core sites · B) 6 core plus Nanda Lake and Carambolim Lake · C) Core plus coastal sites (beaches, dolphins) | A: all 6 have a Wikidata item and coordinates; the lakes lack verified data | |
| Tiger reserve wording for Mhadei | A) Say nothing · B) "Proposed tiger reserve. Not notified yet." · C) Say it is a tiger reserve | B (proposed text, see REQ-09): it is proposed, not notified, as of 5 Dec 2026 | |
| Launch order | A) Goa after Kerala goes live · B) Goa in parallel with Kerala · C) Goa as test of a state picker first | A: Kerala data and tiles must be proven first | |
| Share animal files across states | A) Shared global layer plus per-state layer · B) Copy files per state | A: 27 animals overlap, and photos and IUCN data load once | |
| Goa spotting scores | A) Editor estimate, capped for thin-data animals · B) Hide score where data is thin | A: same method as Kerala, with a visible Draft tag | |

### What changed since last version

- First version.

### Open questions

- Nanda Lake and Carambolim Lake facts: E01-OQ-1.
- Park hours and closures (Dudhsagar, Bondla): E01-OQ-2.
- Goa Forest Department links, for park pages: E01-OQ-3.
- Whether Roman-script Konkani is ever wanted: E01-OQ-4.

--- Below this line: build details for the coding agent ---

## Table of Contents

Sections follow in order: Context, Invariants, Parks, Animals, Journeys, Requirements, Goa specifics, Rules, Instrumentation, Seams, Product specifics, Recommendations, Changes, Slice map, Milestones, Open questions.

## Context

Source facts: `_bmad-output/future/goa/research/inputs.md` (checked 5 Dec 2026; its "unverified" marks carry over here). Kerala architecture: `docs/research/2026-12-05-launch-review/build-plan.md`, sections 2 and 4. There is no parent PRD for the Kerala demo; the scope locks in `CLAUDE.md` apply.

**Goals**

- G1: A visitor opens `/in/goa/` and sees Goa's parks on a map and its animals in a list, using the Kerala screens unchanged.
- G2: Every animal-to-park link follows the Kerala dataset rules (build plan 2.4), at park level only.
- G3: Goa costs mostly data work, not code. Target: no change to `src/components/` for Goa (OKR-1, Good band).
- G4: Goa data is as honest as Kerala data: thin evidence shows as Draft, never as sourced.

**Out for this epic:** Konkani or Marathi copy, phone layout, coastal marine life beyond what the list holds, new fields, any state other than Goa and Kerala, safety tips or kid mode.

**Nouns:** park (a protected area), animal, roamer (an animated animal on the map), state config.

## Invariants

- **INV-1 - Scope locks:** The Goa build shall keep every scope lock in `CLAUDE.md`, including English only, park level only and no scientific names on screen.
- **INV-2 - Kerala unchanged:** The Goa build shall not change any Kerala URL, slug, published file or on-screen text.
- **INV-3 - Open data only:** The Goa build shall use only sources on the Kerala allow-list (Wikidata, Commons, GBIF counts, IUCN category via Wikidata).
- **INV-4 - Outline credit:** The Goa build shall credit the outline as geoBoundaries gbOpen India ADM1, licence CC BY 2.5 India, from DataMeet and Election Commission of India data, and not as CC BY 4.0.
- **INV-5 - Honest status:** IF a fact has no source record, THEN the Goa build shall publish it as `draft` and show the Draft tag.

## Parks

Six core places, one Wikidata item each (inputs 3.1). Mollem NP sits inside Bhagwan Mahaveer WS, so they are one place, as with Kerala's single-park slugs. Slugs are proposed here and fixed at M1.

| Slug | Place | Centre lat, lon | Known for | Data gaps |
| --- | --- | --- | --- | --- |
| `mhadei` | Mhadei WS (208.5 km2) | 15.572, 74.171 | Tiger, leopard, sloth bear, gaur, dhole | Proposed tiger reserve |
| `bhagwan-mahaveer-mollem` | Bhagwan Mahaveer WS and Mollem NP (240 and 107 km2) | 15.374, 74.259 | Dudhsagar falls, black leopard, hornbills | Wikidata area is the NP only |
| `netravali` | Netravali WS (about 211 km2) | 15.108, 74.256 | Gaur, four-horned antelope, Malayan night heron | No Wikidata area |
| `cotigao` | Cotigao WS (about 86 km2, unverified) | 14.976, 74.206 | Treetop tower, slender loris, pit vipers | Odd Wikidata type, no area |
| `bondla` | Bondla WS (7.98 km2) | 15.427, 74.114 | Smallest; only zoo in Goa; 275+ birds | No Wikidata area |
| `salim-ali` | Dr Salim Ali Bird Sanctuary (1.78 km2) | 15.515, 73.858 | Herons, waders, mangrove walk | Trailing full stop in the label |

Optional (decision 1, B): Nanda Lake (Ramsar; centre and area unverified) and Carambolim Lake (a known bird site; not verified as an Important Bird Area). Beaches and dolphin trips (olive ridley, humpback dolphin) are unverified and sit under option C.

Each park shows: type, the Goa Forest Department link only if verified (E01-OQ-3), and closed months only if sure. Hours in inputs 5.1 come from an undated blog and shall not ship.

## Animals: the 40 candidates

The full table with scientific names, GBIF counts and IUCN values is in inputs section 2. Summary: 16 mammals, 14 birds, 7 reptiles, 3 amphibians.

- **Reused from Kerala (27):** tiger, leopard, gaur, sloth bear, dhole, sambar, chital, Malabar giant squirrel, bonnet macaque, smooth-coated otter; Malabar pied hornbill, Malabar grey hornbill, great hornbill, Malabar trogon, Sri Lanka frogmouth, Malabar parakeet, Malabar whistling thrush, grey junglefowl, crested serpent eagle, oriental darter; king cobra, Indian rock python, Bengal monitor, mugger, Malabar pit viper; Malabar gliding frog, bicoloured frog. Photo, name and IUCN are fetched once and shared.
- **New for Goa (13):** Indian muntjac, four-horned antelope, Indian pangolin, grey slender loris, black-footed grey langur, Indian Ocean humpback dolphin, flame-throated bulbul (state bird), Malayan night heron, white-bellied sea eagle, lesser whistling duck, hump-nosed pit viper, olive ridley, Malabar tree toad. These need the Commons licence allow-list (CC0, CC BY, CC BY-SA, public domain) before use.
- **Spares:** Indian peafowl, brahminy kite, western reef heron, Indian bullfrog, whimbrel, white-bellied treepie and others (inputs 2).
- **Not in Goa, so not carried over:** Nilgiri tahr, lion-tailed macaque, Nilgiri langur, grizzled giant squirrel, purple frog, Indian star tortoise. Asian elephant is a stray only (unverified).
- **Name fixes:** white-bellied sea eagle needs a synonym step (GBIF uses Haliaeetus leucogaster). Wikidata uses two items for "endangered" (Q11394 and Q96377276); the build maps both. Flame-throated bulbul has no IUCN value on Wikidata and shows "Not assessed yet" until a person adds one.

## Journeys and flows

### UJ-1: A family plans a Goa sanctuary day

Priya has two children and a rental car in Candolim. She opens `/in/goa/` on a laptop.

1. She sees six pins on a zoomed-in Goa map and the animal list beside it (REQ-01, REQ-04).
2. She selects Bondla because it is near; the list narrows to its animals (REQ-02).
3. She opens the Malabar grey hornbill. The panel shows the Bondla link and how to spot it (REQ-02, REQ-05).
4. She reads that the monsoon (June to September) is the wettest period and the sanctuary advice is October to March (REQ-10).

Value moment: a day plan from facts she can trust, with Draft tags where a fact is unchecked.

### UJ-2: A trip planner meets the tiger question

Marco opens Mhadei and the tiger. He reads the proposed-status line (REQ-09) and a spotting score that says sightings are rare (REQ-06). He still sees only the park, never a point inside it (INV-1).

## Requirements

- **REQ-01 - Goa route:** The site shall serve the Goa home at `/in/goa/` and each animal at `/in/goa/<animal-slug>/`.
- **REQ-02 - Park link rule:** The build shall publish an animal-to-park link only under the Kerala rule in build plan 2.4, using the Goa outline polygon.
- **REQ-03 - Shared animals:** The build shall load the 27 shared animals' photo, name and IUCN category from one shared record.
- **REQ-04 - Goa map:** The map shall use Goa's own tiles, bounds and zoom range from a state config.
- **REQ-05 - How to spot:** The panel shall show how-to-spot text that is written for Goa and tagged `draft` until checked.
- **REQ-06 - Thin-data score:** IF an animal has fewer than 3 GBIF records since 2015 in the Goa outline, THEN the build shall cap its spotting score at 4 and show the Draft tag. `[ASSUMPTION: the cap of 4 is proposed, not agreed]`
- **REQ-07 - No evidence label:** IF an animal-to-park link has no GBIF evidence, THEN the panel shall show the park name only, with no "Seen often" label.
- **REQ-08 - Outline credit:** The Sources page shall name the Goa outline licence as CC BY 2.5 India with DataMeet credit.
- **REQ-09 - Tiger wording (proposed):** The Mhadei page shall say "Proposed tiger reserve. Not notified yet." `[ASSUMPTION: wording is proposed only; decision 2]`
- **REQ-10 - Season text:** Each Goa animal shall carry best months.
- **REQ-15 - Monsoon line:** The Goa home shall carry one plain line on the monsoon.
- **REQ-11 - English only:** All Goa copy shall be English, with no Konkani or Marathi text.
- **REQ-12 - Roamers:** The Goa map shall show roamers only for species present in Goa's published list.
- **REQ-13 - Kerala unchanged:** IF a Goa change alters a Kerala published file, THEN the build shall fail.
- **REQ-14 (OKR-1) - Config only:** The Goa build shall add no file under `src/components/` other than tests and fixtures.

## Goa specifics: data, map, roamers, season, copy

### Data coverage and the spotting score

GBIF counts since 2015 in the Goa box (inputs 3.2): birds run from hundreds to thousands; large mammals and snakes are thin.

- 33 of 40 pass the Kerala rule (3 or more records) at state level. Seven fail: tiger (1), sloth bear (1), muntjac (0), four-horned antelope (0), pangolin (0), king cobra (1), Malabar pit viper (0). Per-park counts will be lower still.
- Counts use a rough box that includes a sliver of Karnataka and Maharashtra; the build must use the outline polygon. Tiger and pangolin are likely hidden in GBIF on purpose. Muntjac shows 0 partly from name gaps.
- **Effect on "chance of spotting":** the Kerala score is an editor's estimate (`demo-1`), not a count. For Goa it shall stay an estimate, but records cannot support it for mammals and snakes. So (a) birds may score high with "Seen often" backing; (b) the seven thin animals are capped (REQ-06) and say so; (c) no mammal or snake gets "Seen often"; (d) the blind audit gap rule (3 or more) applies as in Kerala. This keeps the score honest, at the cost of low scores for animals that may be present.
- Wikidata gaps: only 2 of 6 parks have an area, 1 has a website, 1 has a WDPA ID. Fill by hand from the Goa Forest Department.

### Map and tiles

- Goa is about 72 km wide by 100 km tall (Kerala: 296 by 525 km). Bounds lon 73.675 to 74.336, lat 14.901 to 15.801, plus a margin.
- Kerala's `minZoom 6` and `maxZoom 12` do not fit. Proposed Goa range: `minZoom 8`, `maxZoom 14`. `[ASSUMPTION: to be tuned in M2]`
- Tiles: zoom 9 to 13 is roughly 540 files at 256 px WebP, well under Kerala's 12 MB. Terrarium zoom 9 is too coarse for Goa; use zoom 11 to 12 source at the closest levels.
- Land cover: ESA WorldCover 10 m, windowed. The 300 m overview is too coarse. The Kerala "hills above about 150 to 350 m are forest" rule needs retuning: the coastal plain is cashew, coconut and paddy that WorldCover calls tree cover, and the Ghats edge is 500 to 1,000 m.
- Crowding: six sites in one tenth of Kerala's area. Bondla to Mollem is about 20 km; Mollem to Netravali about 30 km. Pins will collide at state zoom, so `declutter.ts` needs a Goa test case, and Mollem, Bondla and Mhadei may all show as dots at the lowest zoom. The sea is a large share of the frame.
- Water: draw the Mandovi, Zuari and the Cumbarjua canal, and Chorao island (Salim Ali).
- Faded neighbours: Maharashtra north, Karnataka east and south.

### Roaming animals

Kerala's 8 roamers (character study): Asian elephant, Nilgiri tahr, lion-tailed macaque, great hornbill, Malabar giant squirrel, gaur, Indian peafowl, purple frog.

| Roamer | In Goa? | Where |
| --- | --- | --- |
| Great hornbill | Yes | Netravali, Mollem |
| Malabar giant squirrel | Yes | Bondla, Mollem, Netravali, Mhadei |
| Gaur | Yes | Bondla, Mollem, Netravali, Mhadei |
| Indian peafowl | Likely, not in the 40; GBIF 9,022 records. Add as a spare. Park unverified. | |
| Asian elephant | Stray only (unverified). No. | |
| Nilgiri tahr, lion-tailed macaque, purple frog | No | |

Result: 3 sure, 1 likely. Goa may add later, if art is drawn: leopard, sambar, Malabar pied hornbill, Malabar grey hornbill, flame-throated bulbul, black-footed grey langur, mugger, bonnet macaque. Goa shows few roamers per park (Bondla has gaur and squirrel); the roamers switch stays as in Kerala.

### Season and monsoon

- Monsoon June to September brings over 90% of 3,048 mm of rain. May is hottest.
- Tourist seasons: winter (foreign visitors) and the rainy summer (domestic visitors).
- Bondla best months October to March (verified). Cotigao is open year round with permission (unverified). Dudhsagar jeep closure in the monsoon and a Bondla weekly closure are unverified; ship neither until E01-OQ-2 is closed.
- Spotting (general knowledge, unverified): easier December to April as waterholes shrink; leeches and flooded trails in the monsoon; amphibians more active in the rains; waders and ducks present about October to March. Best months stay `draft`.

### Copy

Goa copy stays English only, per the current scope. Konkani (Devanagari, official) and Marathi are out. Roman-script Konkani is a live debate (E01-OQ-4). Every on-screen string takes the state name from config. No scientific names on screen.

## Rules, edge cases and failure modes

| Case | What the product does |
| --- | --- |
| Animal in both states | Shared record for name, photo, IUCN; per-state links, score, how to spot. The Goa page shows Goa text only. |
| Animal has no Goa park | The build fails, as in Kerala. |
| Goa point falls outside the outline | The build fails the gate. |
| No official park link | Link stays empty. |
| Tiger reserve status changes | A person edits one string (decision 2); re-check before launch. |
| Pins collide | `declutter.ts` shows pin, dot or hidden by rank. |
| Wikidata label is a scientific name | The match uses the scientific name key; the label is not trusted. |

## Instrumentation

- **OKR-1:** Component files changed for Goa. Read by `git diff --stat` at M4. Passable: under 10; Good: 0; Excellent: 0 and a shared-species fetch.
- **OKR-2:** Share of Goa links with GBIF evidence. Read from `gbif-evidence.json`. Passable 40%; Good 60%; Excellent 80%. `[ASSUMPTION: bands to be agreed]`

## Seams

| Other side | Need | Owner | If unavailable |
| --- | --- | --- | --- |
| Kerala build | State-keyed code (see next section) | Kerala build owner | Goa waits, or forks the config work |
| Character study | Art for any new Goa roamers | Owner | Goa ships with the 3 or 4 existing roamers |
| GBIF, Wikidata, Commons | Counts, labels, photos | Public | Committed snapshots keep builds repeatable |
| Goa Forest Department | Park facts and links | Public site | Fields stay empty |

## Product specifics

- Tone: simple and friendly, same as Kerala. UI stays black and white; only animal photos have colour.
- Proposed tiger-reserve wording (not final): "Proposed tiger reserve. Not notified yet." Status as of 5 Dec 2026: Bombay High Court order of 24 Jul 2023; Supreme Court status quo order of 8 Sep 2025; Central Empowered Committee report pending (latest item 30 Nov 2026). A 25 Nov 2025 report of a 468.60 km2 two-phase reserve is unverified. Re-check before launch.
- Poaching: every animal still shows at park level only. Pangolin, slender loris, four-horned antelope, sloth bear and great hornbill carry a trade concern (unverified); the policy does not change.

## State-agnostic recommendations for the Kerala build

These are recommendations for the current build only. They are not work for this epic and do not change Kerala scope.

1. Make `<state>` a route parameter, not the literal `kerala` (`/in/<state>/`). Keep `/` as Kerala for now.
2. Put bounds, zoom range, labels, neighbours and the outline path in one state config file.
3. Name published files `<state>.index.json` and keep park slugs per state.
4. Split animal facts into a global part (name, photo, IUCN) and a state part (parks, months, score, how to spot).
5. Pass the state into the fetch scripts, the GBIF step and the build; check "inside the outline" against a per-state file.
6. Take the state name in headings, empty states and the 404 page from config.
7. Make tile and basemap scripts take bbox, projection constant and outline as inputs.
8. Scope audit files and test fixtures by state. Key roamers to the state species list.
9. Credit the outline as CC BY 2.5 India with DataMeet, not CC BY 4.0, in the Kerala Sources page too (the same layer).

## Changes to the parent

None. There is no parent PRD. The recommendations above are for the Kerala build owner to accept or decline.

## Chunky story slice map

| Story | Outcome | Journey |
| --- | --- | --- |
| S1 Goa data | Six parks and 40 animals curated, fetched and validated | UJ-1 beats 2 to 3 |
| S2 Goa map | Tiles, outline, state config and declutter test | UJ-1 beat 1 |
| S3 Goa pages | Routes, copy, season line, tiger line, Sources credit | UJ-1 beat 4, UJ-2 |

| Item | Story |
| --- | --- |
| REQ-02, REQ-03, REQ-05, REQ-06, REQ-07, REQ-10 | S1 |
| REQ-04, REQ-12, REQ-14 (OKR-1) | S2 |
| REQ-01, REQ-08, REQ-09, REQ-11, REQ-13, REQ-15 | S3 |
| INV-1 to INV-5 | S1 to S3 (each checks its own) |
| OKR-2 measurement | S1 |

Zero uncovered.

## Milestones and acceptance

Order: M0 first, then M1 to M4. Goa starts after Kerala is live (decision 3, recommended).

| Milestone | Work | Acceptance |
| --- | --- | --- |
| M0 Prepare | Kerala build accepts the recommendations above | Kerala output byte-identical after the refactor; a second state config loads in a test |
| M1 Data | Park slugs fixed; 6 parks and 40 animals curated; shared fetch; GBIF by polygon | Validation passes; every animal has a park; 27 shared records not duplicated; 13 new photos pass the licence list; thin-data cap applied (REQ-06) |
| M2 Map | Goa tiles, outline, zoom 8 to 14, declutter | Map loads offline; six parks visible and reachable by keyboard; no pin overlaps at the default zoom; Chorao island and estuaries drawn |
| M3 Pages and copy | `/in/goa/` routes, season line, tiger line (as decided), Sources credit | Every Goa URL reloads to the same screen; copy lint passes; no non-English text; outline credit reads CC BY 2.5 India |
| M4 Review | Blind audit, disputes, owner read-through, tests | Gap of 3 or more hidden; Kerala tests unchanged; axe passes; OKR-1 is 0 component files; owner signs off |

## Open questions

- **E01-OQ-1:** Nanda Lake and Carambolim Lake: centre, area, status. Owner: planner. Needed by M1 if decision 1 is B. Blocks parks table.
- **E01-OQ-2:** Official hours and closures for Bondla, Mollem and Dudhsagar. Owner: owner or Goa Forest Department. Needed by M3. Blocks REQ-10.
- **E01-OQ-3:** Verified Goa Forest Department page per park. Owner: planner. Needed by M3.
- **E01-OQ-4:** Is Roman-script or Devanagari Konkani ever wanted? Owner: owner. Not needed before launch; blocks nothing.
- **E01-OQ-5:** eBird hotspots for Goa are unchecked (hosts were blocked). Owner: planner. Optional, M1.
- **E01-OQ-6:** Is the spotting cap of 4 (REQ-06) the right number? Owner: owner. Needed by M1.
