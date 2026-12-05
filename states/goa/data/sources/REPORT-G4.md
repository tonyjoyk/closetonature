# REPORT-G4: Goa source snapshots, photos and GBIF evidence

Run on 5 Dec 2026 with the Goa copies of the fetch scripts in `states/goa/scripts/fetch/` (root `states/goa`). Snapshots are in `states/goa/data/sources/`: `wikidata.json`, `wikidata-report.json`, `commons.json`, `commons-report.json`, `gbif-evidence.json`, `gbif-report.json`, `links-report.json`, `gbif-no-park-animals.json`. Nothing outside `states/goa/` was changed.

## Summary

| Step | Result |
| --- | --- |
| Wikidata animals | 40 of 40 resolved (all through the explicit `wikidata_id` in the curated files; every taxon name matched) |
| Wikidata parks | 6 of 6 resolved (explicit IDs) |
| Wikidata towns | 8 of 8 resolved (explicit IDs) |
| Position disagreements over 5 km | none (parks 0.0 km; towns 0.0 to 0.4 km, from G2's two-decimal rounding) |
| Photos | 40 of 40: 27 shared with Kerala (not fetched again), 13 new fetched, 0 without a photo |
| GBIF species matched | 40 of 40 (exact match, species rank) |
| GBIF park links with exact-record support | 13 of 80 curated animal-park links have 3 or more exact-location records (the evidence-ladder minimum); 24 of 80 have at least 1 |
| Links | 216 checked: 170 ok, 39 blocked (all iucnredlist.org, HTTP 403), 7 unreachable (creativecommons.org, not allowed from the sandbox), 0 dead |

## Wikidata

- Nothing was matched by label or taxon name: all 54 items came from `wikidata_id` in the curated files. The flame-throated bulbul uses the newer item Q83024430 (Rubigula gularis, LC, has the English Wikipedia sitelink). Indian muntjac uses Q3867231 (Muntiacus vaginalis, LC).
- Position rule (curated wins when Wikidata differs by more than 5 km, logged): no case. G1 took park positions from Wikidata P625, so the two agree exactly. `position_conflicts` in `wikidata-report.json` is empty. Wikidata positions are written to `wikidata.json` as sourced facts for all 6 parks and 8 towns.
- Not resolved: nothing. Notes for a person:
  - `malabar-pit-viper` (Q109232820) has no Red List status (P141) on Wikidata, so no sourced risk category is written; the curated draft (LC) stays a draft.
  - `salim-ali`: Wikidata's website is http only (goatourism.gov.in), so no `official_url` is written. The Wikidata label has a stray full stop, so the park name is not marked sourced.
  - Names that differ from the Wikidata English label (curated name stays a draft or keeps its earlier status): `bengal-monitor` ("Varanus bengalensis"), `bicoloured-frog` ("Bicolored frog"), `black-footed-grey-langur` ("Semnopithecus hypoleucos"), `four-horned-antelope` ("Tetracerus quadricornis"), `gaur` ("Bos gaurus"), `grey-slender-loris` ("Loris lydekkerianus"), `hump-nosed-pit-viper` ("Hypnale hypnale"), `indian-muntjac` ("Muntiacus vaginalis"), `indian-rock-python` ("Python molurus"), `malabar-giant-squirrel` ("Indian giant squirrel"), `malabar-gliding-frog` ("Rhacophorus malabaricus"), `malabar-parakeet` ("Blue-winged Parakeet"), `malabar-pied-hornbill` ("Indian Pied Hornbill"), `malabar-tree-toad` ("Pedostibes tuberculosus"), `mugger-crocodile` ("Indus Crocodile"), `olive-ridley-turtle` ("Lepidochelys olivacea"), `spotted-deer` ("Chital").
  - Red List category mismatches against the drafts: none.

## Photos

Photo step: the Kerala `photos.mjs` of 5 Dec 2026 17:07 was used (the new version: it stores the full credit in `author` and a short one in `credit_short`, and does not reject long author text). The other agent's change was already in place when I read it.

The 27 shared animals keep Kerala's files in `public/photos/` (by slug); their photo facts were copied into the Goa `commons.json` from Kerala's `data/sources/commons.json`, so the Goa snapshot holds a photo fact for all 40. The 13 new photos are in `states/goa/public/photos/` (3 WebP sizes each, 39 files).

| Animal | Author (full credit) | Credit shown | Licence | Source page | Files |
| --- | --- | --- | --- | --- | --- |
| black-footed-grey-langur | D momaya at English Wikipedia | D momaya at English Wikipedia, CC BY 2.5 | CC BY 2.5 | https://commons.wikimedia.org/wiki/File:Semnopithecus_hypoleucos.JPG | 128, 343, 343 px wide |
| flame-throated-bulbul | Shino jacob koottanad | Shino jacob koottanad, CC BY-SA 4.0 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Flame-throated_bulbul_(Rubigula_gularis).jpg | 128, 480, 1200 px wide |
| four-horned-antelope | Mohan Raj | Mohan Raj, CC BY-SA 3.0 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Four-horned_Antelope.JPG | 128, 390, 390 px wide |
| grey-slender-loris | Kalyan Varma (Kalyanvarma) | Kalyan Varma (Kalyanvarma), CC BY-SA 4.0 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Slender_Loris.jpg | 128, 480, 1200 px wide |
| hump-nosed-pit-viper | Vssekm at en.wikipedia | Vssekm at en.wikipedia, Public domain | Public domain | https://commons.wikimedia.org/wiki/File:Babysnake800pix.jpg | 128, 480, 800 px wide |
| indian-muntjac | Cks3976 | Cks3976, CC BY-SA 3.0 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:MUNTJAC_NHOLE.jpg | 128, 480, 1200 px wide |
| indian-ocean-humpback-dolphin | Mandy | Mandy, CC BY 2.0 | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Dolphin-Musandam_2.jpg | 128, 480, 744 px wide |
| indian-pangolin | Dushy Ranetunge | Dushy Ranetunge, CC BY-SA 3.0 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Scaly_ant_eater_by_Dushy_Ranetunge_2.jpg | 128, 480, 600 px wide |
| lesser-whistling-duck | Olaf Oliviero Riemer | Olaf Oliviero Riemer, CC BY-SA 3.0 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Dendrocygna_javanica_(Lesser_Whistling_Duck_-_Zwergpfeifgans)_Weltvogelpark_Walsrode_2012-009.jpg | 128, 480, 1200 px wide |
| malabar-tree-toad | L. Shyamal Shyamal | L. Shyamal Shyamal, CC BY-SA 3.0 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:PedostibesTuberculosus2.jpg | 128, 480, 1200 px wide |
| malayan-night-heron | 林高志 | 林高志, CC BY-SA 4.0 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:55594021_Yongfu_Bridge,_Taipei_City_%2BID_2411215%2B002_0005.jpg | 128, 480, 1200 px wide |
| olive-ridley-turtle | Bernard Gagnon | Bernard Gagnon, CC BY-SA 3.0 | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Lepidochelys_olivacea.jpg | 128, 480, 1200 px wide |
| white-bellied-sea-eagle | Manelka Jayasundara | Manelka Jayasundara, CC BY-SA 4.0 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Ceylon_Fish_Eagle_At_Yala_National_Park.jpg | 128, 480, 1200 px wide |

- All 13 came from the first candidate (the image on the Wikidata item, or the Wikipedia lead image); none was rejected. No credit holds an email address.
- Small originals, so the larger sizes are not enlarged: black-footed grey langur (343 px wide), four-horned antelope (390), Indian pangolin (600), Indian Ocean humpback dolphin (744), hump-nosed pit viper (800). Fine for the 128 and 480 px uses on small screens, soft at 1200. The G8 audit may want better pictures for these five.
- The Indian Ocean humpback dolphin photo (Mandy, CC BY 2.0) is licensed CC BY, accepted. Hump-nosed pit viper is public domain (accepted by the rule).
- Rate limits: upload.wikimedia.org answered 429 to the original file for grey slender loris and Indian muntjac, even after waiting. Standard-width thumbnails were served. I added a fallback to the Goa copy of `photos.mjs` (try constructed 1280, 960 and 500 px thumbnails before the original). Kerala's `photos.mjs` does not have it.

Shared photos (27, from Kerala): bengal-monitor, bengal-tiger, bicoloured-frog, bonnet-macaque, crested-serpent-eagle, dhole, gaur, great-hornbill, grey-junglefowl, indian-rock-python, king-cobra, leopard, malabar-giant-squirrel, malabar-gliding-frog, malabar-grey-hornbill, malabar-parakeet, malabar-pied-hornbill, malabar-pit-viper, malabar-trogon, malabar-whistling-thrush, mugger-crocodile, oriental-darter, sambar, sloth-bear, smooth-coated-otter, spotted-deer, sri-lanka-frogmouth.

## GBIF evidence

Records since 2015 within each park's own radius (Mhadei 8.2 km, Mollem 8.8, Netravali 8.2, Cotigao 5.3, Bondla 1.6, Salim Ali 0.8), without captive records. A record counts as evidence only if its coordinate uncertainty is known and below the park radius and 5 km (limit: 1.6 km at Bondla, 0.8 km at Salim Ali, 5 km elsewhere). Obscured (uncertainty at or over the limit) and unknown-precision records are counted separately and never confirm a link. Park positions: the Wikidata ones, which equal the curated ones.

Table: for each animal, its curated parks as `park: exact / obscured / unknown`. A link has exact-record support when exact is 3 or more (marked `Y`); 1 or 2 is `weak`.

| Animal | Curated parks: exact / obscured / unknown |
| --- | --- |
| bengal-monitor | mollem: 2 / 1 / 1 weak |
| bengal-tiger | mollem: 0 / 0 / 0 -; mhadei: 0 / 0 / 0 - |
| bicoloured-frog | mollem: 0 / 2 / 0 -; netravali: 0 / 0 / 0 - |
| black-footed-grey-langur | mollem: 3 / 0 / 1 Y; bondla: 3 / 0 / 2 Y |
| bonnet-macaque | mollem: 24 / 1 / 4 Y; mhadei: 0 / 0 / 0 - |
| crested-serpent-eagle | mollem: 2 / 1 / 425 weak; bondla: 0 / 0 / 9 -; mhadei: 0 / 0 / 74 - |
| dhole | mollem: 0 / 1 / 0 -; mhadei: 0 / 0 / 0 - |
| flame-throated-bulbul | mollem: 10 / 2 / 1024 Y; bondla: 0 / 0 / 13 - |
| four-horned-antelope | cotigao: 0 / 0 / 0 -; netravali: 0 / 0 / 0 - |
| gaur | mollem: 0 / 3 / 1 -; bondla: 0 / 0 / 0 -; mhadei: 0 / 1 / 0 -; netravali: 0 / 0 / 0 - |
| great-hornbill | mollem: 0 / 0 / 0 -; mhadei: 0 / 0 / 0 -; netravali: 1 / 0 / 0 weak |
| grey-junglefowl | mollem: 0 / 0 / 582 -; bondla: 0 / 0 / 16 - |
| grey-slender-loris | mollem: 0 / 0 / 0 -; cotigao: 1 / 0 / 0 weak; mhadei: 0 / 1 / 0 - |
| hump-nosed-pit-viper | mollem: 38 / 7 / 19 Y; cotigao: 5 / 2 / 0 Y; mhadei: 0 / 0 / 0 - |
| indian-muntjac | mollem: 0 / 0 / 0 - |
| indian-ocean-humpback-dolphin | salim-ali: 0 / 0 / 0 - |
| indian-pangolin | mollem: 0 / 0 / 0 -; cotigao: 0 / 0 / 0 -; mhadei: 0 / 0 / 0 - |
| indian-rock-python | mollem: 0 / 2 / 0 -; mhadei: 0 / 0 / 0 - |
| king-cobra | mollem: 0 / 0 / 1 -; mhadei: 0 / 0 / 0 - |
| leopard | mollem: 0 / 0 / 0 -; bondla: 0 / 0 / 0 -; mhadei: 0 / 0 / 0 -; netravali: 0 / 0 / 0 - |
| lesser-whistling-duck | salim-ali: 0 / 0 / 31 - |
| malabar-giant-squirrel | mollem: 15 / 9 / 8 Y; bondla: 1 / 1 / 2 weak; mhadei: 1 / 0 / 0 weak |
| malabar-gliding-frog | bondla: 0 / 0 / 0 -; mhadei: 1 / 0 / 0 weak |
| malabar-grey-hornbill | mollem: 13 / 2 / 1290 Y; bondla: 1 / 0 / 26 weak; mhadei: 0 / 0 / 178 - |
| malabar-parakeet | mollem: 5 / 0 / 1136 Y; mhadei: 0 / 0 / 92 - |
| malabar-pied-hornbill | mollem: 0 / 3 / 990 -; bondla: 0 / 0 / 8 - |
| malabar-pit-viper | mollem: 11 / 3 / 0 Y; cotigao: 1 / 0 / 0 weak; mhadei: 5 / 2 / 1 Y |
| malabar-tree-toad | cotigao: 0 / 0 / 1 - |
| malabar-trogon | bondla: 0 / 0 / 17 -; cotigao: 2 / 1 / 163 weak |
| malabar-whistling-thrush | mollem: 4 / 2 / 711 Y; bondla: 0 / 0 / 11 -; netravali: 0 / 0 / 284 - |
| malayan-night-heron | netravali: 0 / 0 / 2 - |
| mugger-crocodile | netravali: 0 / 0 / 0 - |
| olive-ridley-turtle | cotigao: 0 / 0 / 0 - |
| oriental-darter | salim-ali: 0 / 0 / 85 - |
| sambar | mollem: 0 / 0 / 0 - |
| sloth-bear | mhadei: 0 / 0 / 0 - |
| smooth-coated-otter | salim-ali: 0 / 0 / 0 - |
| spotted-deer | mollem: 1 / 0 / 0 weak; bondla: 0 / 0 / 0 - |
| sri-lanka-frogmouth | mollem: 8 / 0 / 387 Y; bondla: 0 / 0 / 2 - |
| white-bellied-sea-eagle | salim-ali: 0 / 0 / 77 - |

- Links with exact-record support (3 or more): 13 of 80: black-footed-grey-langur at mollem (3); black-footed-grey-langur at bondla (3); bonnet-macaque at mollem (24); flame-throated-bulbul at mollem (10); hump-nosed-pit-viper at mollem (38); hump-nosed-pit-viper at cotigao (5); malabar-giant-squirrel at mollem (15); malabar-grey-hornbill at mollem (13); malabar-parakeet at mollem (5); malabar-pit-viper at mollem (11); malabar-pit-viper at mhadei (5); malabar-whistling-thrush at mollem (4); sri-lanka-frogmouth at mollem (8).
- 30 of 40 animals have no park with 3 or more exact records. GBIF alone confirms little in Goa: the parks are small, records are few, and threatened animals are obscured. The evidence ladder (G5) has to rely on park checklists and reports, as in Kerala.
- Suggestions in parks the author did not list (3 or more exact records; reported, never published as links): bonnet-macaque at bondla; malabar-gliding-frog at bhagwan-mahaveer-mollem; malabar-trogon at bhagwan-mahaveer-mollem.
- Total records seen but not counted as evidence in curated pairs: 47 obscured, 7674 unknown precision.
- Indian muntjac was counted under Muntiacus vaginalis (the new name G1 asked to recount); GBIF matched it exactly.

## The five animals with no verified Goa park

Extra query (`states/goa/scripts/fetch/no-park-animals.mjs`, stored in `gbif-no-park-animals.json`): records since 2015 inside Goa's outline, without captive records, split by precision, and checked against the six park circles. Counts only.

| Animal | In Goa (not captive) | Exact (under 5 km) | Obscured | Unknown | Inside a park circle (any precision) | Inside a park circle (exact) |
| --- | --- | --- | --- | --- | --- | --- |
| smooth-coated-otter | 29 | 0 | 26 | 3 | cotigao 1 | none |
| bengal-monitor | 66 | 55 | 4 | 7 | mollem 4, cotigao 1 | mollem 2 |
| mugger-crocodile | 123 | 1 | 88 | 34 | mhadei 5, cotigao 1 | none |
| indian-ocean-humpback-dolphin | 25 | 3 | 22 | 0 | none | none |
| olive-ridley-turtle | 3 | 0 | 3 | 0 | none | none |
What the records show, animal by animal (cells are 0.05 degree squares, latitude, longitude):

- **Smooth-coated otter**: 29 records in Goa, none exact (26 obscured by iNaturalist, 3 unknown). They sit along the central rivers and estuaries (cells 15.30 to 15.55 N, 73.80 to 73.95 E, with one at 15.75 N). Only 1 record, obscured, falls inside any park circle (Cotigao). Salim Ali has none. The G1 placeholder (Salim Ali) has no support. The records point to rivers and creeks outside the parks.
- **Bengal monitor**: 66 records, 55 exact. Widespread across the lowlands and midlands (cells such as 15.30/73.90, 15.55/73.90, 15.45/74.10). Only 2 exact records fall inside a park circle, both Mollem; 1 obscured and 1 unknown there too (4 inside in all). Cotigao has 1 obscured record. The Mollem link has weak support (2 exact, under the 3 minimum). Most exact records are 3 to 28 km from any park, so the animal is real in Goa but mostly outside the parks.
- **Mugger crocodile**: 123 records, only 1 exact (8.3 km from the nearest park), 88 obscured, 34 unknown. One cell (15.50/73.95) holds 27, others at 15.45/74.10 and 15.45 to 15.55/73.85 to 73.90: the Mandovi and Zuari river system. 5 obscured records fall inside the Mhadei circle and 1 inside Cotigao, but obscured records are not evidence. Netravali, the G1 placeholder, has none. A Mhadei or river site is the likelier link; it needs a person's decision.
- **Indian Ocean humpback dolphin**: 25 records, 3 exact, 22 obscured. All are coastal or estuarine (cells 15.50/73.80 to 73.85, 15.70/73.70, 15.10/74.00 near river mouths). None is inside a park circle. Two exact records are 2.8 km from Salim Ali's circle, one is 28 km away. Salim Ali has no support; the animal is a coast and estuary animal.
- **Olive ridley turtle**: 3 records, all obscured, on the coast (cells 15.70/73.75, 15.40/73.95, 14.90/74.05). None inside a park circle; Cotigao (the G1 placeholder) has none. Too few records to place it; it needs a coastal site or a drop (G1's open item, PRD option C).

None of the five can have a park link published from GBIF. Decision for the owner or G5: coastal and river places (PRD option C), or "No source for a park yet" as the learnings file proposes.

## Links

216 distinct links from the snapshots and curated files were asked for once each (spaced 1 s).

- Wikipedia (46 links), Wikidata items (84) and Commons file pages (40): all ok. No dead link; nothing was removed from the snapshots.
- IUCN Red List pages (39, built from Wikidata P627): blocked, HTTP 403. The site refuses automated reading; recorded, not retried.
- creativecommons.org licence pages (7 kinds): unreachable, the sandbox does not allow the host. Not a sign of dead links.

## What blocked me

- upload.wikimedia.org returned 429 for two original files (see Photos); fixed with thumbnails, no waiting loop beyond the script's three retries.
- GBIF returned some 429s; the client backed off and retried; no count was lost (`gbif-report.json` errors list is empty).
- The Kerala build (`newBuildErrors`, `GbifEvidence`, `PARK_SLUGS`, Kerala outline and bounding box) cannot read Goa files, so the Goa copies use Goa checks instead.

## Kerala-hard-coded parts of the fetch scripts (for the multi-state step)

| Where | What is Kerala-only | What the Goa copy does |
| --- | --- | --- |
| `lib/common.mjs` | `DEFAULT_ROOT` (the repo), `loadOutline` (kerala-outline.geojson, docs/ideation/geo/kerala.json), `inKerala` and its bounding box (74.5 to 77.7, 8 to 13) | root `states/goa`; outline and name read from `states/goa/scripts/tiles/config/goa.json`; `inState` with Goa box |
| `lib/common.mjs` | `newBuildErrors` runs `buildData`, whose schema fixes Kerala's 17 park slugs (`PARK_SLUGS`) and `KERALA_BBOX` | replaced by Goa checks on positions, photo facts, credits and files |
| `wikidata.mjs` | "inside Kerala" tests; suggestion filter `/kerala/i`; messages | `inState`, state name from config |
| `gbif.mjs` | loops over `PARK_SLUGS`; `GbifEvidence` accepts only Kerala slugs | loops over the curated parks; local schema with any park slug |
| `photos.mjs` | photos folder `public/photos`; the `newBuildErrors` guard | Goa folder, plus shared-photo reuse from the repo `public/photos` and Kerala `commons.json`; thumbnail fallback; 2.5 s gaps |
| `links.mjs`, `refresh.mjs`, `summary.mjs` | only the root and the build guard (`data/refresh-request.json` is read from the root) | unchanged logic |
| Not hard-coded | HTTP client, matching rules, the 5 km rule, the precision rule, radius per park from the curated file | same |

Rerun: `node states/goa/scripts/fetch/refresh.mjs` (all four steps) or each script alone; `node states/goa/scripts/fetch/no-park-animals.mjs` for the five-animal check. The unit tests in `tests/unit/fetch-*.test.ts` were not run against the Goa copies (the functions they test are unchanged copies).
