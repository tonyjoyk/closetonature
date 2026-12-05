# NOTES-G1: Goa dataset A (parks, mammals, reptiles)

Written 5 Dec 2026. Files: `parks/` (6), `animals/` (23). Rebuild with `node states/goa/scripts/build-g1.mjs`; check with `node states/goa/scripts/validate-g1.mjs`.

## Park slugs (fixed)

`mhadei`, `bhagwan-mahaveer-mollem`, `netravali`, `cotigao`, `bondla`, `salim-ali`

Mollem National Park is not a separate park: it sits inside `bhagwan-mahaveer-mollem` (short name "Mollem"). Nanda Lake and Carambolim Lake are not included (PRD option A).

Animal slugs: 15 shared with Kerala keep the Kerala slug (tiger is `bengal-tiger`, chital is `spotted-deer`). 8 new: `indian-muntjac`, `four-horned-antelope`, `indian-pangolin`, `grey-slender-loris`, `black-footed-grey-langur`, `indian-ocean-humpback-dolphin`, `hump-nosed-pit-viper`, `olive-ridley-turtle`.

## Parks: sourced and draft

| Field | Sourced | Draft |
| --- | --- | --- |
| name | 5 (Wikidata label, fetched 5 Dec 2026) | 1 (`salim-ali`: the label has a stray full stop, "Dr" is added) |
| position | 6 (Wikidata P625; item URLs in each file) | 0 |
| radius_km | 6 (circle of the same area; area from the English Wikipedia article, read 5 Dec 2026) | 0 |
| short_name, kind | 0 | 6 each |
| official_url | none | none |

- Radii: mhadei 8.2, bhagwan-mahaveer-mollem 8.8 (the 240 km2 sanctuary), netravali 8.3, cotigao 5.3, bondla 1.6, salim-ali 0.8 km. The brief's Kerala range of 10 to 25 km was not used, because the instruction here was "from the real area".
- Mhadei: "Proposed tiger reserve. Not notified yet." is stored in the `kind` basis only. The park schema has no description field, so G6 must show the line from state config or copy.
- `official_url` is empty everywhere. Only Salim Ali has a Wikidata website (a Goa Tourism link, http only). I could not open it: www.goatourism.gov.in and forest.goa.gov.in are blocked from this sandbox.
- Hours, closed months and prices were not written.

## Animals: sourced and draft (23 files)

| Field | Sourced | Draft | Empty |
| --- | --- | --- | --- |
| wikipedia | 23 (15 copied from Kerala `data/sources/wikidata.json`; 8 from Wikidata sitelinks) | 0 | 0 |
| risk_category | 23 (15 copied; 8 read from Wikidata P141, mapped LC/NT/VU/EN, both "endangered" items) | 0 | 0 |
| common_name | 11 (9 copied from Kerala, plus 2 new: Indian pangolin, Indian Ocean humpback dolphin) | 12 (6 copied Kerala drafts, 6 new) | 0 |
| trend | 0 | 15 (10 copied from Kerala, 5 new) | 8 |
| spotting | 0 | 23 | 0 |
| best_chance | 0 | 14 | 9 |
| how_to_spot, parks, favourite_food, relatives, also_found_in | 0 | 23 each | 0 |
| ways_to_see | 0 | 15 | 8 |
| park_notes | 0 | 8 | 15 |
| photo | none (G4 fetches) | | |

- Copied unchanged from the Kerala files: scientific_name, wikidata_id, common_name, risk_category, trend, favourite_food, relatives, Wikipedia link. Written afresh for Goa: spotting, best_chance, how_to_spot, ways_to_see, parks, park_notes, also_found_in (Kerala first, Goa removed, max 5).
- Spotting scores for the 7 thin-data animals (tiger, sloth bear, muntjac, four-horned antelope, pangolin, king cobra, Malabar pit viper) are 1 or 2, below the proposed REQ-06 cap of 4. GBIF counts quoted in the bases come from the research inputs, not from my own queries.
- Parks per animal rest on the parks' English Wikipedia articles (fetched 5 Dec 2026) and the research inputs; all are draft until the GBIF and evidence steps run. Where an article did not mention the animal, I dropped the inputs' park (sloth bear and giant squirrel at Netravali, sambar at Mhadei).
- ways_to_see names no operator, price, safari or boat ride. The rows (Cotigao watchtower, Bondla trails with a local guide, Salim Ali paved walk, Mollem paths) come from the parks' English Wikipedia articles, not the parks' own pages, and are draft.
- Empty on purpose: best_chance for tiger and for animals seen only at night, in unverified places or off the coast; trend where unsure (muntjac, langur, hump-nosed pit viper, olive ridley, plus Kerala's own gaps for chital, monitor, mugger).

## Needs a person (open items for G5 and the owner)

1. Six animals have no verified Goa park. Their `parks` value is a guess the schema forced (min one park), and the basis begins "PLACE NOT VERIFIED" or "PLACEHOLDER":
   - smooth-coated otter: `salim-ali`; Bengal monitor: `bhagwan-mahaveer-mollem`; mugger: `netravali`.
   - Indian Ocean humpback dolphin: `salim-ali`; olive ridley: `cotigao`. These live on the coast, outside the six parks. They need the owner's decision on coastal sites (PRD option C) or a drop. The park note says the link is not confirmed.
   - Do not publish these links as seen. They have no best_chance or ways_to_see.
2. Indian muntjac: the research inputs give Muntiacus muntjak, which English Wikipedia (read 5 Dec 2026) says now means Southeast Asian populations only; Indian ones are Muntiacus vaginalis (Wikidata Q3867231, LC). The file uses Q3867231. Its name is draft ("Indian muntjac"). The GBIF count of 0 was for the older name, so recount under the new one.
3. Kerala-file facts I copied are still Kerala's drafts. King cobra's Kerala risk note about the 2024 split applies to Goa too.
4. Only two new names are sourced (Indian pangolin, Indian Ocean humpback dolphin). For the other six the Wikidata label is the scientific name, so the names are draft (from English Wikipedia titles, with Indian spelling "grey").

## What the Kerala schema hard-codes (stopped validation)

`scripts/data/schema.mjs` was imported, not changed. Validating Goa files directly fails on:

- `PARK_SLUGS` / `ParkSlug`: an enum of 17 Kerala slugs. It rejects every Goa park slug in `CuratedPark.slug`, and in an animal's `parks`, `best_chance.park`, `ways_to_see[].park` and `park_notes` keys.
- `Position` / `KERALA_BBOX`: lon 74.5 to 77.7, lat 8 to 13. Every Goa point is outside it (Goa is lon 73.6 to 74.4, lat 14.9 to 15.8).
- Also Kerala-only, not hit here: `REGION` (IN-KL), `KeralaIndex` (`region` literal, name `Kerala`) and `Version.region`, so published Goa files cannot use them either.

How I validated: `validate-g1.mjs` maps the six Goa slugs to six Kerala slugs and shifts positions into the Kerala box in a copy, then runs the real `CuratedPark` and `CuratedAnimal` schemas on the copy. It checks the Goa slugs and the Goa box itself, plus no em dash or exclamation mark, and "Label: text" rows. Result: 6 parks and 23 animals pass, 0 failures. This does not prove the files pass the full Kerala `validate.mjs` (outline check, Commons licences, evidence build); G6 should make `PARK_SLUGS` and the bbox state-keyed.

## Source snapshots (all fetched 5 Dec 2026, spaced requests, User-Agent CloseToNatureDataBot/0.1)

In `states/goa/data/sources/g1/`: six park Wikidata entity files (`Q*.json`), six English Wikipedia article texts (`wp-*.json`), `new-animals-sparql.json`, `animals-wikidata.json` (label, P141, sitelink for all 23), the muntjac items, and `wp-Southern_red_muntjac-intro.json`. Scripts: `polite-fetch.mjs`, `fetch-parks-wp.mjs`, `fetch-new-animals.mjs`, `fetch-animals-wd.mjs`.
