# Ideation board: Kerala MVP

Summary of the Miro ideation board, and the input for the product brief and PRD.

## For decision

Board: https://miro.com/app/board/uXjVEG6W5SQ=/ (start at the "Decisions for you" frame).

### Summary

- **What:** UI patterns, usability, data and scoring, personas, first-visit journey and brand, all in black and white.
- **For whom:** Parents with kids (Anjali) and wildlife trip planners (Rahul).
- **Why now:** These decisions shape the PRD and UX spec, so they come before any BMAD document.
- **Scope:** Kerala; mammals, birds, reptiles, amphibians; desktop only; one photo per animal.
- **Biggest risk:** Thin data. Population trends exist for few species, mostly birds and flagship mammals.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 1. Home layout | A 50/50 map + card grid · B 60/40 rows · C full map, floating list | A | |
| 2. Many animals in one park | A number clusters · B park pins with count · C density zones | B | |
| 3. Marker shape | Pointer at bottom · pointer on side | Bottom | |
| 4. Sidebar when an animal is open | A photo rail · B compact list · C detail replaces list | B | |
| 5. How scores look | Number + word · number + bar · dots | Number + 10-step bar + word | |
| 6. MVP animal library | All ~1,000 species · curated 100 | Curated 100 (25 mammals, 40 birds, 20 reptiles, 15 amphibians) | |
| 7. Risk of extinction score | IUCN category · category + population direction | Category + direction | |
| 8. Chance of spotting formula | 40/25/20/15 weights · other | Proposed weights, tune after tests | |
| 9. No trend data | Hide · "Not enough data yet" | "Not enough data yet" | |
| 10. Map precision | Park level · exact points | Park level (protects animals from poachers) | |
| 11. First map view | All of Kerala · zoom to user | All of Kerala, user shown as a dot | |
| 12. Writing How to spot | Hand-written · AI draft + human review | AI draft + human review | |
| 13. Map screen share | Fixed 50/50 · bigger map · 50/50 + Expand map · draggable divider | 50/50 + Expand map | |

### What changed since last version

- First version.

### Open questions

- Safety tips for snakes and elephants? (OQ-1)
- Malayalam in the MVP, or English only? (OQ-2)
- Does a simpler kid mode matter to families? (OQ-3)

--- Below this line: build details for the coding agent ---

## 1. Board map

| Chapter | Contents |
| --- | --- |
| Start here | Scope already decided, how to review |
| Decisions for you | The 13 decisions above, with a "Your call" column |
| 1. Personas | Anjali (parent, Kochi), Rahul (trip planner, Bengaluru); not designing for researchers needing exact GPS |
| 2. First-time visitor journey | Discover → first visit → explore → learn → plan → come back, with mood, pain points, opportunities |
| 3.1–3.6 UI patterns | Home layouts A–D, markers and density, hover linking, detail transition and sidebar options, detail panel, scores, anchor jumps, photo now/later, edge states, future food/relative links |
| 4. Usability | 9 principles, 6-task test plan (5 parents + 5 trip planners), risks, open questions |
| 5. Data and scoring | Spotting formula, risk mapping, trend rules, data sources table, data pipeline |
| 6. Brand | Wordmark options, voice, colour deferred, photo rules |

## 2. Scoring rules (proposed)

- **Risk of extinction (1–10):** IUCN Least Concern 1 (2 if falling), Near Threatened 3/4, Vulnerable 5/6, Endangered 7/8, Critically Endangered 9, Extinct in the wild 10, not assessed `?`.
- **Chance of spotting (1–10):** 0.40 × how often reported (eBird/iNaturalist reporting rate at Kerala hotspots) + 0.25 × visibility + 0.20 × reachability + 0.15 × seasonality. Each input 1–10.
- **Population trend (−2..+2, or ?):** State of India's Birds categories for birds; census series for flagship mammals; IUCN trend otherwise. Chart only when there are 2 or more counts; default window 5 years.

## 3. Data sources

| Field | Source | Refresh |
| --- | --- | --- |
| Kerala species list | GBIF, iNaturalist, eBird; checked against Kerala Forest Dept. lists | Quarterly |
| Where in Kerala | Occurrence records matched to protected-area boundaries (Protected Planet) | Monthly |
| Names, Wikipedia link | Wikidata (species key across all sources) | Monthly |
| Photo (1) | Wikimedia Commons, licence + credit stored | When changed |
| Risk | IUCN Red List API | Yearly |
| Trend + chart | SoIB; tiger and elephant censuses; IUCN trend | Yearly |
| Chance of spotting | Computed + reviewer scores | Monthly |
| How to spot | AI draft from cited sources, human review before publish | On review |
| Favourite food | EltonTraits, Wikipedia | Yearly |
| Close relatives (≤5) | GBIF taxonomy: genus, then family | Yearly |
| Also found in (≤5) | IUCN range countries | Yearly |

Every stored value keeps its source and retrieval date.

## 4. Wireframes

- `wireframes/*.html`: the black-and-white screens on the board, 1280×720 each. Animal data in them is **example data**. PNG previews for GitHub: `wireframes/previews/`.
- `tools/`: Python generators (`screens1.py`–`screens4.py`) and `shot.js` for PNG previews. `geo/kerala.json` is the Kerala state boundary (geohacker/india GeoJSON), used to draw the map.
- Regenerate: `cd docs/ideation/tools && python3 screens1.py && python3 screens2.py && python3 screens3.py && python3 screens4.py`. Output goes to `wireframes/`.
