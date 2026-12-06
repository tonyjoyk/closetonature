# G6-data notes

Step G6-data, 6 Dec 2026. Applies the owner's four Goa decisions and the slug fixes. Only `states/goa/` was changed.

## Decision 1: coast and river animals (option A)

- Four records now have `parks.value` empty (draft, with a one-sentence basis saying no sanctuary is named by a source yet): smooth-coated-otter, mugger-crocodile, indian-ocean-humpback-dolphin, olive-ridley-turtle.
- Each has a new draft fact `place` straight after `parks`:
  - otter: `estuary-river` (three papers on the Mandovi and Zuari estuaries);
  - mugger: `estuary-river` (sighting records lie along the Mandovi and Zuari river system);
  - olive ridley: `coast` (nests on beaches; no beach named, because peer review of the only source is not confirmed);
  - dolphin: `coast`. The notes cite surveys "along the coast of Goa" and records only on the coast and at river mouths, so coast fits better than open sea.
- The old `park_notes` of all four were removed, because they only said "park link not confirmed" for the placeholder park.
- `bengal-monitor` is unchanged.
- Result of decision 3: otter (Mollem and Mhadei) and mugger (Mollem) got parks back from the "likely" links in the 2020 Mollem paper. So only the dolphin and the olive ridley have an empty park list. The otter and mugger still carry `place`. A person may want to check that this is what the owner meant.

## Decision 3: the 17 extra links (option A)

The count is 17, all `other-park` links with verdict confirmed (11) or likely (6). Each park was appended to the animal's `parks.value`, and a sentence added to the `parks` basis.

| Animal | Park added | Verdict | Tier |
| --- | --- | --- | --- |
| leopard | cotigao | confirmed | 1 |
| sloth-bear | bhagwan-mahaveer-mollem | confirmed | 1 |
| sri-lanka-frogmouth | netravali | confirmed | 1 |
| sri-lanka-frogmouth | cotigao | confirmed | 1 |
| sri-lanka-frogmouth | mhadei | confirmed | 1 |
| malabar-trogon | bhagwan-mahaveer-mollem | confirmed | 1 |
| malabar-gliding-frog | bhagwan-mahaveer-mollem | confirmed | 3 |
| bonnet-macaque | bondla | likely | 3 |
| malabar-tree-toad | bhagwan-mahaveer-mollem | likely | 3 |
| four-horned-antelope | bhagwan-mahaveer-mollem | likely | 3 |
| smooth-coated-otter | bhagwan-mahaveer-mollem | likely | 3 |
| smooth-coated-otter | mhadei | likely | 3 |
| mugger-crocodile | bhagwan-mahaveer-mollem | likely | 3 |
| lesser-whistling-duck | bhagwan-mahaveer-mollem | confirmed | 1 |
| oriental-darter | bhagwan-mahaveer-mollem | confirmed | 1 |
| white-bellied-sea-eagle | bhagwan-mahaveer-mollem | confirmed | 1 |
| malayan-night-heron | bhagwan-mahaveer-mollem | confirmed | 1 |

## Decision 4: Salim Ali (option B)

Salim Ali stays on the lists of its animals. Lesser whistling duck, oriental darter and white-bellied sea eagle now also list `bhagwan-mahaveer-mollem` (from step 3 above). The app should label Salim Ali "no source yet".

## Decision 2: places such as an estuary or a beach

Later. Nothing changed.

## Slug renames

Compared by scientific name with Kerala's `data/curated/animals/` and `animals-more/`. Both scientific names match exactly, so no taxonomic split or synonym is involved.

| Goa old slug | New slug (Kerala's) | Goa common name (kept) | Kerala common name |
| --- | --- | --- | --- |
| hump-nosed-pit-viper | hump-nosed-viper | Hump-nosed pit viper | Hump-nosed viper |
| indian-muntjac | barking-deer | Indian muntjac | Barking deer |

Renamed with `git mv`: the two record files and six photo files (`-128`, `-480`, `-1200` each). The slug was replaced in all text files under `states/goa/` (park-evidence.json, data/sources, build and fetch scripts, older notes and reports, the evidence README). The only place the old slugs remain is `G6-design.md` and this file, where they describe the change. No other Goa record shares a scientific name with Kerala under a different slug. Slugs were also checked for pangolin, four-horned antelope, dolphin, whistling duck, tree toad, night heron, olive ridley and sea eagle: Kerala has none of them.

## Shared animals and photos

32 Goa animals have a Kerala record with the same slug (the Kerala photos exist for all 32). Goa has its own photo files for 5 of them:

- identical to Kerala's (all three sizes): flame-throated-bulbul, hump-nosed-viper;
- different from Kerala's: barking-deer, black-footed-grey-langur, grey-slender-loris.

The other 27 shared animals have no Goa photo file: bengal-monitor, bengal-tiger, bicoloured-frog, bonnet-macaque, crested-serpent-eagle, dhole, gaur, great-hornbill, grey-junglefowl, indian-rock-python, king-cobra, leopard, malabar-giant-squirrel, malabar-gliding-frog, malabar-grey-hornbill, malabar-parakeet, malabar-pied-hornbill, malabar-pit-viper, malabar-trogon, malabar-whistling-thrush, mugger-crocodile, oriental-darter, sambar, sloth-bear, smooth-coated-otter, spotted-deer, sri-lanka-frogmouth.

Eight Goa animals exist only in Goa and have a Goa photo: four-horned-antelope, indian-ocean-humpback-dolphin, indian-pangolin, lesser-whistling-duck, malabar-tree-toad, malayan-night-heron, olive-ridley-turtle, white-bellied-sea-eagle. No photo was deleted or copied.

## Checks

- All 40 records parse, use 2-space indentation, end with a newline, and `slug` equals the file name.
- Every park slug in `parks.value` exists in `data/curated/parks/`.
- `node states/goa/scripts/validate-g1.mjs`: 6 parks, 40 animals, 21 failures. 17 are "group" failures for birds and amphibians (this script is for mammals and reptiles only, as before). The other 4 are the four coast and river records: `Unrecognized key: "place"` on all four, and `parks.value` too small on dolphin and olive ridley. All are expected until the schema is relaxed in the next step.
- `node states/goa/scripts/validate-g2.mjs`: OK (birds and amphibians, 17 records, 8 towns). It does not look at the four mammal and reptile records.

## For a person to look at

- The parks basis of otter and mugger now says both "no sanctuary is named yet" and "added Mollem (likely)". It reads a little odd.
- Decision 3 gave the otter and mugger a park, which the owner may not have expected for decision 1.
- Names that differ from Kerala: Hump-nosed pit viper and Indian muntjac. The app will use Kerala's names.
