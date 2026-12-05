# NOTES-G2: Goa dataset B (birds, amphibians, towns)

Written 2026-12-05. 17 animals and 8 towns.

## Counts

- Animals: 17 files in `animals/` (14 birds and 3 amphibians from the candidate list). 12 shared with Kerala (10 birds, 2 amphibians) and 5 new (4 birds, 1 amphibian).
- Shared (global facts copied unchanged from `data/curated/animals/`, checked by script: 0 differences): malabar-pied-hornbill, malabar-grey-hornbill, great-hornbill, malabar-trogon, sri-lanka-frogmouth, malabar-parakeet, malabar-whistling-thrush, grey-junglefowl, crested-serpent-eagle, oriental-darter, bicoloured-frog, malabar-gliding-frog.
- New: flame-throated-bulbul, malayan-night-heron, white-bellied-sea-eagle, lesser-whistling-duck, malabar-tree-toad.
- Park slugs used: those in G1's list (mhadei, bhagwan-mahaveer-mollem, netravali, cotigao, bondla, salim-ali). They matched G1's park files in `parks/`, so nothing needed reconciling.

## Sourced and draft, per field (17 animals)

| Field | Sourced | Draft | Empty |
| --- | --- | --- | --- |
| common_name | 12 | 5 (pied hornbill, parakeet, bicoloured frog, gliding frog, tree toad: Wikidata label is not the English name) | 0 |
| wikipedia | 17 | 0 | 0 |
| risk_category | 17 | 0 | 0 |
| photo | 0 | 0 | 17 (G4 fetches photos) |
| trend | 0 | 5 | 12 |
| spotting | 0 | 17 | 0 |
| best_chance | 0 | 16 | 1 (Malayan night heron: season not known well enough) |
| how_to_spot | 0 | 17 | 0 |
| ways_to_see | 0 | 14 | 3 (Malayan night heron, bicoloured frog, gliding frog: no way I could stand behind) |
| parks | 0 | 17 | 0 |
| park_notes | 0 | 9 | 8 |
| favourite_food, also_found_in | 0 | 17 each | 0 |
| relatives | 0 | 16 | 1 (bicoloured frog, as in Kerala) |

Towns: 8 of 8 names and positions sourced from Wikidata (labels and P625, rounded to two decimals).

## What was fetched (all 2026-12-05, Wikidata CC0, spaced requests with the bot User-Agent, backed off on 429)

- Item, English label, P141 (Red List status) and English Wikipedia sitelink for the 5 new animals. Wikipedia pages confirmed to exist through the API.
- Flame-throated bulbul: the research file said "no IUCN value on the item". That was the old item Q12112548 (Pycnonotus gularis), which has no Wikipedia link. The English Wikipedia article is on Q83024430 (Rubigula gularis), which has LC and the sitelink. I used Q83024430 and stored Rubigula gularis. The PRD line "shows Not assessed yet" no longer applies.
- Malabar tree toad: two P141 statements; the preferred one (LC) is used. Common name is draft because the label is the scientific name.
- Name case: "Malayan Night Heron" and similar labels count as a match with our sentence-case name, as in Kerala's malabar-trogon.
- Towns: Panaji Q214681, Margao Q515117, Vasco da Gama Q978780, Mapusa Q2087705, Ponda Q2287007, Valpoi Q2734533, Canacona Q5029212, Sanguem Q614055. Chosen so the map has a label near each park cluster (Valpoi for Mhadei, Ponda for Bondla, Sanguem for Netravali, Canacona for Cotigao). Mapusa has two coordinates that agree to two decimals.
- I also read the English Wikipedia text of the six park pages to decide park links. Facts read there are mentioned in the `basis` of `parks`, but nothing from them is marked sourced and no URL sits on a draft fact.

## Draft (written from general knowledge, unchecked)

All Goa parts: spotting scores, best chance (park, months, time of day), how to spot rows, ways to see, parks, park notes. Food, relatives, also found in and trend for the 5 new animals. Months are a rough guide: November to March for most birds (matching the October to March advice for Bondla in the PRD), June to September for amphibians.

Ways to see name no operator, price, hours or closure. They are places and kinds only: Mollem jeep ride, Bondla trail walk (the park page says treks use a local guide), Cotigao trail and treetop tower (the page says dawn and dusk are best), Salim Ali paved mangrove walk and the Ribandar to Chorao ferry.

## Weak or open park links (for G5 to test with evidence)

- oriental-darter, white-bellied-sea-eagle, lesser-whistling-duck: only salim-ali is in the park set, and its Wikipedia page names none of them. The duck is mainly a freshwater lake bird (Carambolim, Nanda Lake are not in the park set). Each has a `park_notes` entry saying the link needs evidence.
- malabar-parakeet at Mollem, grey-junglefowl at Bondla, crested-serpent-eagle at Mollem and Bondla, malabar-whistling-thrush, bicoloured-frog: listed from general knowledge, flagged in `park_notes`.
- great-hornbill best-chance park (Mollem) is an estimate of the most visited of its three parks.

## Things for later stages

- `also_found_in` was copied unchanged for the 12 shared animals, so 9 of them list "Goa" (and omit Kerala). The Goa page should drop the current state from that list; this is a G6 display rule, not a data change.
- oriental-darter: Wikidata says LC, the IUCN list may say Near Threatened (inputs.md). Left as fetched; refresh and the blind audit should flag it.
- malabar-parakeet and bicoloured-frog Wikipedia links use the Kerala sitelinks (Blue-winged parakeet, Bicolored frog).

## Validation

`node states/goa/scripts/validate-g2.mjs` imports `scripts/data/schema.mjs` and checks the 17 files and `towns.json`. Result: OK, 0 problems.

What stopped the unmodified schema: it hard-codes the 17 Kerala park slugs in `ParkSlug` (used by `parks`, `best_chance`, `ways_to_see`, `park_notes`) and a Kerala bounding box in `Position` (used by towns). Every Goa file would fail. The script keeps all other building blocks (`fact`, `linkFact`, `Text`, `Month`, status rules, the C-6 rule on draft URLs) and re-declares only those fields with the Goa park slugs (read from `parks/`) and a Goa box (lon 73.6 to 74.4, lat 14.8 to 15.9). G6 should make the slug list and box per-state in `schema.mjs`. I did not touch `schema.mjs` or the Kerala build. Photos are not checked because none exist yet.
