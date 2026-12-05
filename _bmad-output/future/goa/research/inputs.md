---
title: "Close to Nature: Goa research inputs"
status: draft (facts only, for the planner)
checked: 2026-12-05
---

# Goa research inputs

All facts checked on 5 Dec 2026 unless marked "unverified". "Unverified" means from general knowledge or a search snippet, with no primary page read. No requirements here.

Hosts reached from the sandbox: api.gbif.org, www.wikidata.org, query.wikidata.org, en.wikipedia.org (via curl; the WebFetch tool could not resolve it), commons.wikimedia.org, raw and media.githubusercontent.com, S3 (terrain tiles, WorldCover). **Blocked:** all of ebird.org (www, api, science, hotspots), www.geoboundaries.org, and the GitHub API. Wikimedia endpoints rate-limit bursts (HTTP errors until retried).

## 1. Protected areas in Goa

Goa has 6 wildlife sanctuaries and 1 national park, plus 1 Ramsar wetland. Goa area is 3,702 km2, lat 14.90 to 15.80 N, lon 73.68 to 74.34 E ([Wikipedia: Goa](https://en.wikipedia.org/wiki/Goa), 5 Dec 2026). Wikipedia says about 62% of government forest is under protected areas (same page).

| # | Site | Kind | Area (km2) | District / taluka | Centre lat, lon | Known for |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Mhadei (Madei) WS | Wildlife sanctuary | 208.5 | North Goa, Sattari | 15.572, 74.171 | Tiger, leopard, sloth bear, gaur, dhole, pangolin, slender loris; Vazra Sakla and Virdi waterfalls; proposed tiger reserve (see below) |
| 2 | Bhagwan Mahaveer WS | Wildlife sanctuary | 240 | South Goa, Dharbandora (Molem) | 15.374, 74.259 (shared with Mollem NP) | Largest sanctuary; Dudhsagar and Tambdi falls; black leopard; hornbills; Dhangar herders; NH 4A and a railway cross it |
| 3 | Mollem NP | National park (core of #2, 1978) | 107 | South Goa, Dharbandora | 15.374, 74.259 | Same as #2; rail and road cut through it |
| 4 | Netravali WS | Wildlife sanctuary | about 211 | South Goa, Sanguem (Verlem) | 15.108, 74.256 | Gaur, four-horned antelope, Malayan night heron, Nilgiri wood pigeon; river Netravali (Zuari tributary); corridor to Dandeli-Anshi (Karnataka) |
| 5 | Cotigao WS | Wildlife sanctuary (1968) | about 86 (unverified: not on the Wikipedia page; from general knowledge) | South Goa, Canacona | 14.976, 74.206 | 25 m treetop watchtower at a waterhole; slender loris, pangolin, four-horned antelope, pit vipers, Malabar tree toad; Velip and Kunbi communities |
| 6 | Bondla WS | Wildlife sanctuary | 7.98 | North Goa, Sattari / Ponda / Sanguem | 15.427, 74.114 | Smallest; only zoo in Goa (gaur breeding); 275+ birds; school trips |
| 7 | Dr Salim Ali Bird Sanctuary | Bird sanctuary, estuarine mangrove | 1.78 (178 ha) | North Goa, Tiswadi (Chorao island, Mandovi river) | 15.515, 73.858 | Herons, bitterns, waders on mudflats; mudskippers; paved mangrove walk; ferry from Ribandar |
| 8 | Nanda Lake | Ramsar wetland | unverified | South Goa, Curchorem area (unverified) | unverified | "First and only Ramsar site in Goa" per Wikipedia: Goa. Centre point and area not checked |

Sources: [Mhadei WS](https://en.wikipedia.org/wiki/Mhadei_Wildlife_Sanctuary), [Bhagwan Mahaveer and Mollem](https://en.wikipedia.org/wiki/Bhagwan_Mahaveer_Sanctuary_and_Mollem_National_Park), [Netravali](https://en.wikipedia.org/wiki/Netravali_Wildlife_Sanctuary), [Cotigao](https://en.wikipedia.org/wiki/Cotigao_Wildlife_Sanctuary), [Bondla](https://en.wikipedia.org/wiki/Bondla_Wildlife_Sanctuary), [Salim Ali](https://en.wikipedia.org/wiki/Salim_Ali_Bird_Sanctuary). Coordinates from Wikidata (table in section 3). All read 5 Dec 2026.

Notes:
- The three Ghats sanctuaries Mhadei, Mahaveer/Mollem and Netravali, with Cotigao to the south, form one near-continuous belt along the Karnataka border. Mollem NP is inside Bhagwan Mahaveer WS, so they are one place on a map (like Kerala's single-park slugs).
- No community reserves, conservation reserves or Ramsar sites other than Nanda Lake were found (absence not proven; unverified). I did not find a verified list of Goa Important Bird Areas. Carambolim (Karmali) Lake is a well-known wetland bird site (the Wikipedia search returned only a lesser whistling duck page for it; unverified as an IBA). BirdLife IBA data was not reached.
- Coastal and estuarine sites other than Salim Ali: the Mandovi, Zuari and Cumbarjua canal system has 31.34 km2 of mangrove (2023 assessment, [Wikipedia: Goa](https://en.wikipedia.org/wiki/Goa)). Beaches for olive ridley nesting (Galgibaga, Morjim, Agonda) and dolphin boat trips are unverified from general knowledge; check before use.

### Tiger reserve status: proposed, not notified

- Bombay High Court (Goa bench), 24 Jul 2023, directed Goa to notify Mhadei WS and adjoining areas as a tiger reserve within 3 months ([ThePrint](https://theprint.in/india/bombay-hc-directs-goa-govt-to-notify-mhadei-wildlife-sanctuary-as-tiger-reserve-within-3-months/1683462/)).
- Supreme Court, 8 Sep 2025: ordered status quo in the Mhadei and Cotigao area and asked the Central Empowered Committee (CEC) for a report ([LiveLaw](https://www.livelaw.in/top-stories/supreme-court-seeks-cec-report-on-proposed-mhadei-tiger-reserve-orders-goa-to-maintain-status-quo-in-area-303385)).
- A report dated 25 Nov 2025 says the CEC recommended a Goa Tiger Reserve of 468.60 km2 in two phases, keeping Mhadei out for now (from a search summary; unverified, primary report not read).
- Latest item found: 30 Nov 2026, CEC got a one-week extension; matter adjourned about four weeks ([The Goan](https://www.thegoan.net/goa-news/cec-gets-oneweek-extension-to-file-tiger-reserve-report/138937.html)).
- Summary: proposed, under Supreme Court review, no final notification found as of 5 Dec 2026. Mark as "proposed (Supreme Court status quo, Sep 2025; CEC report pending)". Re-check before launch.
- Tigers in Goa: camera-trap photos in May 2019, the first since 2013 ([Wikipedia: Mahaveer/Mollem](https://en.wikipedia.org/wiki/Bhagwan_Mahaveer_Sanctuary_and_Mollem_National_Park)). Tigers move across the Karnataka border; Goa residents are few.

## 2. Signature animals (40 candidates)

Counts: 16 mammals, 14 birds, 7 reptiles, 3 amphibians. "K" = also in the Kerala 40-list ([build plan 4.1](../../../../docs/research/2026-12-05-launch-review/build-plan.md)). "Where in Goa" comes from the sanctuary pages above unless marked "unverified". "WG" = Western Ghats endemic or near-endemic; all endemic flags are from general knowledge and unverified (check Wikidata P183 or IUCN range). I found no vertebrate confirmed as endemic to Goa alone.

Poaching or trade concern ("P") is from general knowledge, unverified. Policy: still show, at park level only.

| # | Animal | Scientific name | K | WG | P | Where in Goa | GBIF in Goa box, 2015+ | Wikidata IUCN |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Mammals** | | | | | | | | |
| 1 | Tiger | Panthera tigris | K | | P | Mhadei, Mollem (rare, border crossings) | 1 | EN |
| 2 | Leopard | Panthera pardus | K | | P | Mollem (black form), Mhadei, Netravali, Bondla | 7 | VU |
| 3 | Gaur (state animal) | Bos gaurus | K | | | Bondla, Mollem, Netravali, Mhadei | 20 | VU |
| 4 | Sloth bear | Melursus ursinus | K | | P (cub trade) | Mhadei, Netravali | 1 | VU |
| 5 | Dhole | Cuon alpinus | K | | | Mhadei, Mollem ("wild dog") | 3 | EN |
| 6 | Sambar | Rusa unicolor | K | | | Mollem | 7 | VU |
| 7 | Chital (spotted deer) | Axis axis | K | | | Mollem, Bondla | 12 | LC |
| 8 | Indian muntjac (barking deer) | Muntiacus muntjak | | | | Mollem | 0 | LC |
| 9 | Four-horned antelope | Tetracerus quadricornis | | | P | Cotigao, Netravali | 0 | VU |
| 10 | Indian pangolin | Manis crassicaudata | | | P (most trafficked) | Cotigao, Mhadei, Mollem | 0 | EN |
| 11 | Grey slender loris | Loris lydekkerianus | | | P (pet trade) | Cotigao, Mhadei, Mollem | 7 | NT |
| 12 | Malabar giant squirrel | Ratufa indica | K | | | Bondla, Mollem, Netravali, Mhadei | 124 | LC |
| 13 | Bonnet macaque | Macaca radiata | K | | | Mollem, Mhadei | 113 | VU |
| 14 | Black-footed grey langur | Semnopithecus hypoleucos | | | | Bondla, Mollem (labelled "common langur") | 109 | LC |
| 15 | Smooth-coated otter | Lutrogale perspicillata | K | | | Unverified; Goa rivers and estuaries | 33 | VU |
| 16 | Indian Ocean humpback dolphin | Sousa plumbea | | | | Unverified; boat trips off the coast | 29 | EN |
| **Birds** | | | | | | | | |
| 17 | Malabar pied hornbill | Anthracoceros coronatus | K | | | Mollem, widespread | 4,496 | NT |
| 18 | Malabar grey hornbill | Ocyceros griseus | K | WG | | Bondla, Mollem | 6,235 | VU |
| 19 | Great hornbill | Buceros bicornis | K | | P (casque, feathers) | Netravali, Mollem | 23 | VU |
| 20 | Flame-throated bulbul (state bird) | Pycnonotus gularis | | WG | | Mollem, Bondla | 3,537 | none on item |
| 21 | Malabar trogon | Harpactes fasciatus | K | | | Bondla, Cotigao | 1,985 | LC |
| 22 | Sri Lanka frogmouth | Batrachostomus moniliger | K | WG | | Bondla, Mollem | 760 | LC |
| 23 | Malabar parakeet | Psittacula columboides | K | WG | P (cage trade) | Unverified place | 2,206 | LC |
| 24 | Malabar whistling thrush | Myophonus horsfieldii | K | WG | | Unverified place (streams in the Ghats) | 3,835 | LC |
| 25 | Grey junglefowl | Gallus sonneratii | K | | | Mollem | 3,791 | LC |
| 26 | Malayan night heron | Gorsachius melanolophus | | | | Netravali | 43 | LC |
| 27 | Crested serpent eagle | Spilornis cheela | K | | | Unverified place | 3,363 | LC |
| 28 | White-bellied sea eagle | Haliaeetus leucogaster | | | | Unverified; estuaries, coast | 4,210 (GBIF name) | no Wikidata item under this name |
| 29 | Oriental darter | Anhinga melanogaster | K | | | Unverified; wetlands, Salim Ali area | 3,731 | LC (IUCN lists Near Threatened; Wikidata may be stale, unverified) |
| 30 | Lesser whistling duck | Dendrocygna javanica | | | | Unverified; Carambolim Lake | 4,887 | LC |
| **Reptiles** | | | | | | | | |
| 31 | King cobra | Ophiophagus hannah | K | | P | Unverified place | 1 | VU |
| 32 | Indian rock python | Python molurus | K | | P | Unverified place | 57 | NT |
| 33 | Bengal monitor | Varanus bengalensis | K | | P (trade) | Unverified place | 68 | NT |
| 34 | Mugger crocodile | Crocodylus palustris | K | | | Unverified place | 125 | VU |
| 35 | Malabar pit viper | Trimeresurus malabaricus | K | WG | | Cotigao | 0 | LC |
| 36 | Hump-nosed pit viper | Hypnale hypnale | | WG | | Cotigao | 93 | LC |
| 37 | Olive ridley turtle | Lepidochelys olivacea | | | P (eggs) | Unverified; nesting beaches | 4 | VU |
| **Amphibians** | | | | | | | | |
| 38 | Malabar gliding frog | Rhacophorus malabaricus | K | WG | | Unverified place | 101 | LC |
| 39 | Bicoloured frog | Clinotarsus curtipes | K | WG | | Unverified place | 10 | LC |
| 40 | Malabar tree toad | Pedostibes tuberculosus | | WG | | Cotigao | 52 | LC |

Reuse overlap: 27 of 40 are on the Kerala list (10 mammals, 10 birds, 5 reptiles, 2 amphibians). 13 are new for Goa: muntjac, four-horned antelope, pangolin, slender loris, black-footed grey langur, humpback dolphin, flame-throated bulbul, Malayan night heron, white-bellied sea eagle, lesser whistling duck, hump-nosed pit viper, olive ridley, Malabar tree toad.

Spares if a swap is needed: white-bellied treepie (K; GBIF 13), Indian peafowl (K; GBIF 9,022), Brahminy kite (GBIF 23,875), western reef heron (1,887), Indian giant flying squirrel (2), Roux's forest lizard (0), Draco dussumieri flying lizard (53), golden-back gliding snake (12), Indian bullfrog (K; 79), whimbrel (K; 1,061). Kerala animals missing from the Goa list because Goa has none or no verified record: Asian elephant (stray only, unverified), Nilgiri tahr, lion-tailed macaque, Nilgiri langur, grizzled giant squirrel, purple frog, Indian star tortoise.

Caveats: GBIF counts are crude bounding-box counts (the box includes a sliver of Karnataka and Maharashtra). Sensitive species (tiger, pangolin) are likely obscured or sparse in GBIF. Roux's forest lizard and muntjac show 0 because of name or record gaps, not absence.

## 3. Data source coverage for Goa

### 3.1 Wikidata: protected areas (live query, 5 Dec 2026)

SPARQL for items in or under Goa (Q1171) that are a protected area subclass ([query service](https://query.wikidata.org/)) returned 7 rows (6 unique). Entity JSON read via [wbgetentities](https://www.wikidata.org/w/api.php).

| Place | QID | Instance of | Coordinates | Area | Image | Official site | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bhagwan Mahaveer WS and Mollem NP | [Q2397554](https://www.wikidata.org/wiki/Q2397554) | national park | 15.374, 74.259 | 107 (the NP part only) | yes | no | WDPA ID 308534; one item for both; area is the NP, not the 240 km2 sanctuary |
| Mhadei WS | [Q6826847](https://www.wikidata.org/wiki/Q6826847) | protected area | 15.572, 74.171 | 208.48 | yes (a frog) | no | Good |
| Cotigao WS | [Q5175367](https://www.wikidata.org/wiki/Q5175367) | wildlife refuge | 14.976, 74.206 | none | no | no | Odd type; no area |
| Netravali WS | [Q16887542](https://www.wikidata.org/wiki/Q16887542) | protected area | 15.108, 74.256 | none | no | no | |
| Bondla WS | [Q4941423](https://www.wikidata.org/wiki/Q4941423) | protected area, zoo | 15.427, 74.114 | none | no | no | |
| Salim Ali Bird Sanctuary | [Q4806672](https://www.wikidata.org/wiki/Q4806672) | protected area | 15.515, 73.858 | none | yes | yes (Goa Tourism) | Label has a trailing full stop: "Salim Ali Bird Sanctuary." |

Result: all 6 sanctuary and park items exist, all have English Wikipedia links and a coordinate. Only 2 of 6 have an area, 1 of 6 has a website, 1 of 6 has a WDPA ID. The Kerala build uses the official website for park links, so Goa links will mostly be empty. No item had IUCN protected area category (P1435) or a tiger reserve type. Nanda Lake was not queried.

### 3.2 GBIF occurrences (live, 5 Dec 2026)

Query: `api.gbif.org/v1/occurrence/search?taxonKey=<key>&decimalLatitude=14.89,15.80&decimalLongitude=73.67,74.34&year=2015,2026&limit=0` (name matched with `/v1/species/match`, all EXACT).

| Species | taxonKey | Records, all years | Records, 2015+ |
| --- | --- | --- | --- |
| Great hornbill | 2476012 | 30 | 23 |
| Malabar giant squirrel | 2437565 | 153 | 124 |
| Gaur | 2441026 | 22 | 20 |
| Leopard | 5219436 | 7 | 7 |
| King cobra | 2469850 | 1 | 1 |
| Flame-throated bulbul | 6085868 | 3,983 | 3,537 |
| Malabar trogon | 5232051 | 2,254 | 1,985 |
| Malayan night heron | 2480841 | 57 | 43 |

The Kerala rule "3 or more records since 2015 within the park radius" (build plan 2.4) passes at state level for 33 of 40 candidates. The 7 that fail: tiger, sloth bear, muntjac, four-horned antelope, pangolin, king cobra, Malabar pit viper. Per-park counts will be lower. Birds are strong (hundreds to thousands, driven by eBird and iNaturalist). Large mammals, snakes and pangolin are thin. Full per-species counts are in the table in section 2.

### 3.3 Wikidata species: IUCN and labels

I looked up all 40 by scientific name (P225) and read P141:
- 38 of 40 have exactly one matching item. Exceptions: Indian bullfrog has two items (one a lexeme); white-bellied sea eagle has none under Icthyophaga leucogaster (GBIF uses Haliaeetus leucogaster, so the name needs a synonym step).
- P141 is present for 38 of 40. Flame-throated bulbul has none.
- Two values use item Q96377276 ("endangered") instead of the usual Q11394 for the same category (tiger, dhole, pangolin, dolphin). The build must map both.
- Many English labels are the scientific name (for example gaur, most snakes and frogs, slender loris). The build plan's "label matches the English name" check will fail for these. Labels also differ from common names: Malabar parakeet is "Blue-winged Parakeet", mugger is "Indus Crocodile", chital and muntjac use other names.
- Oriental darter shows LC on Wikidata; I recall IUCN as Near Threatened (unverified). Treat Wikidata P141 as possibly stale; the Kerala plan already compares with a blind audit.
- All 40 items found have a Wikidata image (P18); the sea eagle has no item under the lookup name. Photo licences were not checked.

### 3.4 Commons photos

Image property exists for the species above, but Commons file licences and authors were not checked for Goa. Reuse: the 27 shared animals reuse Kerala photos at no cost. For the 13 new animals, run the same licence allow-list (CC0, CC BY, CC BY-SA, public domain).

### 3.5 eBird hotspots

Not checked. All eBird hosts are blocked from the sandbox (connection refused through the proxy), so the number of hotspots in Goa is unverified. Under the Kerala plan, eBird raw data is never stored, so only a hotspot list or a manual read would feed curated text. The GBIF birds counts above already include eBird-based data where published.

### 3.6 Thin spots

- Mammals and snakes: few GBIF records; rely on curated text and a human check.
- Protected-area areas, websites and Cotigao and Netravali type: fill by hand from the Goa Forest Department ([forest.goa.gov.in](https://forest.goa.gov.in/)).
- English labels on Wikidata: needs a scientific-name key for the match step.
- Dudhsagar and Mollem are one Wikidata item; Wikidata has no separate sanctuary item.
- No IUCN category for the flame-throated bulbul on Wikidata.

## 4. Base map

| Item | Goa | Kerala (for scale) |
| --- | --- | --- |
| State outline bounding box (geoBoundaries gbOpen India ADM1, read 5 Dec 2026) | lon 73.675 to 74.336, lat 14.901 to 15.801 | the build uses 74.80 to 77.50 E, 8.10 to 12.85 N ([basemaps README](../../../../docs/design/branding/basemaps/README.md)) |
| Size, approx | 72 km wide by 100 km tall | 296 by 525 km |
| Area | 3,702 km2 | about 38,900 km2 (unverified here) |
| Outline detail | one Polygon, 3,967 vertices (full file) | |

Same pipeline?
- Yes in principle. Both data hosts answer (HTTP 200, 5 Dec 2026): [AWS terrain tiles](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/363/231.png) and the ESA WorldCover bucket (`esa-worldcover.s3.eu-central-1.amazonaws.com`). The ESA 3x3 degree tile for Goa is N15E072 in the v200 naming (my inference from the naming pattern; the file header returned HTTP 200).
- Terrain at zoom 9 (about 300 m) covers Goa with only 2 tiles (360 to 361 by 233 to 234). Goa fills about 1 tile, so zoom 9 is coarse for a 100 km state: hills at 100 m scale would need Terrarium zoom 11 (4 by 7 tiles) or 12. The Kerala plan already uses zoom 11 for the closest zoom levels.
- Tile count: Kerala's plan has about 600 files for zoom 6 to 11. For Goa, zoom 9 to 13 at the Goa box is roughly 2 + 6 + 28 + 100 + 400 tiles (my tile maths, rough), so about 540 files if cut at zoom 13. Estimated at the same 256 px WebP size, so well under the Kerala 12 MB.
- WorldCover 300 m overview is too coarse for Goa. Use the 10 m product, windowed, or a finer overview. Goa's coastal plain is cashew, coconut and paddy, and WorldCover calls much of it tree cover. The README's "hills above about 150 to 350 m are forest" rule needs retuning: Goa's highest point is Sonsogor, 1,166 m, and most of the Ghats edge is 500 to 1,000 m ([Wikipedia: Mhadei WS](https://en.wikipedia.org/wiki/Mhadei_Wildlife_Sanctuary) lists Sonsogor at 1,166 m).
- Zoom levels and crowding: Kerala's minZoom 6 to maxZoom 12 will not work. Goa needs about minZoom 8 to maxZoom 14. 8 sites in an area one tenth of Kerala's means Mollem, Bondla, Mhadei, Netravali and Cotigao pins sit 10 to 40 km apart (centres: Bondla to Mollem about 20 km; Mollem to Netravali about 30 km), so pins will collide at state zoom. The declutter function needs a Goa test case. The sea is a large share of the frame.
- The Kerala fix for coastal gaps (Vembanad and Mahe) has no Goa analogue, but the Zuari and Mandovi estuary and Cumbarjua canal must be drawn as water, and Chorao island must show.
- Neighbours (Maharashtra north, Karnataka east and south) are faded the same way.

Outline licence: geoBoundaries gbOpen India ADM1 is CC BY 4.0 / ODbL for the database ([README](https://raw.githubusercontent.com/wmgeolab/geoBoundaries/main/README.md)); the India ADM1 layer's own metadata says it is built from DataMeet India community and Election Commission of India data, boundary year 2011, licence "Creative Commons Attribution 2.5 India (CC BY 2.5 IN)", built 12 Dec 2023 ([metaData.json](https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/IND/ADM1/geoBoundaries-IND-ADM1-metaData.json)). So the layer licence is CC BY 2.5 India, with attribution to DataMeet, not CC BY 4.0. Get the file from the `media.githubusercontent.com` link (the `raw.` link returns a Git LFS pointer, and the file is 46 MB; the simplified file is 5 MB). The Kerala build plan (T01) lists geoBoundaries first, so the same layer and the same credit line apply.

## 5. What changes for the product

### 5.1 Facts

- Languages: Konkani in Devanagari is the sole official language; Marathi may be used for official purposes. Census 2011 first-language shares: Konkani 66.11%, Marathi 10.89%, Hindi 8.64%, Kannada 4.65%, Urdu 2.82%; English widely used ([Wikipedia: Goa](https://en.wikipedia.org/wiki/Goa)). Roman-script Konkani is a live debate. The MVP is English only.
- Climate: southwest monsoon June to September, post-monsoon October to January, pre-monsoon February to May; over 90% of the 3,048 mm annual rain falls in the monsoon; May is hottest (same page).
- Tourist seasons: two. Winter (foreign tourists, mostly Europe) and summer, which in Goa is the rainy season (domestic tourists) (same page). Tourism is concentrated on the coast; 10.8 million arrivals in 2025.
- Best time for the sanctuaries: Bondla says October to March ([Wikipedia: Bondla](https://en.wikipedia.org/wiki/Bondla_Wildlife_Sanctuary)). Cotigao is open year round with permission of the Chief Wildlife Warden (from a search snippet; unverified).
- Park hours (undated blog, unverified): Cotigao 7:00 to 17:30, Mollem 8:00 to 17:30, Bondla 9:00 to 17:00 ([Club Mahindra](https://www.clubmahindra.com/blog/places-to-visit/explore-top-7-wildlife-sanctuaries-in-goa-with-your-family)). I found no official page confirming weekly closures (a Thursday closure for Bondla and a monsoon closure for Dudhsagar jeep trips are both unverified). The Goa Forest Department posts a "Public notice: Dudhsagar" ([forest.goa.gov.in](https://forest.goa.gov.in/)) whose content I did not read.
- Monsoon effects on spotting (general knowledge, unverified): leeches and flooded trails; amphibians and migrating-bird absence peak; hornbills and mammals are easier to see in the dry season from December to April because waterholes shrink. Migratory waders and ducks are present about October to March.

### 5.2 Parts of the Kerala build to make state-agnostic

Checked against build plan sections 2.2 to 2.5 and 4.

| Part | Kerala today | Make it state-keyed |
| --- | --- | --- |
| Routes | `/in/kerala/` and `/in/kerala/<animal-slug>/`; `/` canonical to Kerala (build plan 2.3) | The `/in/<state>/` shape already allows `/in/goa/`. Needs `/` to stop being Kerala-only (landing or state picker), and `<state>` as a route parameter, not a literal. |
| Published data | `data/published/kerala.index.json`, `animals/<slug>.json` (2.4) | Per state: `<state>.index.json`; animal files either shared (27 overlap) or per state, because "where found", "how to spot" and chance of spotting differ by state. Needs a shared-species layer plus per-state overlay. |
| Curated data | One JSON per animal and per park (2.4, 4.2) | Parks keyed by state; animal facts split: global (name, photo, IUCN) vs state (parks, best months, spotting score, how to spot). Slugs must stay unique across states. |
| Park slugs | 16 fixed Kerala slugs | Goa slugs, with a state prefix or a per-state namespace. |
| Gating rules | "Inside Kerala's outline" checks for parks and towns (4.3) | Per-state outline file. |
| Tiles | One `kerala` tile set, zoom 6 to 11, bbox plus margin (2.5) | Tiles per state, own bbox and zoom range, `maxBounds` per state; Goa wants a higher zoom range. |
| Outline | `public/geo/kerala-outline.geojson` | `<state>-outline.geojson`; same licence credit. |
| Map code | Kerala bounds, `minZoom 6`, `maxZoom 12`, town label list, "Arabian Sea" label, neighbour names (2.5) | Read from a state config: bounds, zoom range, labels, neighbours. |
| Declutter | Rules tuned for 16 parks over a large state | Config per state; test with Goa's close pins. |
| Fetch scripts and refresh workflow | Kerala species and parks lists (T06) | Take state as input; share the species-level fetch (Wikidata, Commons, IUCN via Wikidata) across states, so the 27 shared animals are fetched once. |
| GBIF step | Park radius rule | State bbox or polygon per state; Goa's bbox box overlaps Maharashtra and Karnataka, so use the outline polygon. |
| Copy and UI text | "Kerala" in headings, empty states, 404 page (S15), sources page | Take the state name from config. |
| State switcher | none | Small switcher or landing page; the list of states comes from config. |
| Roamers (2.6) | 8 roamer species picked for Kerala | Choose per state from the state's species list. |
| Base map pipeline | `docs/design/branding/basemaps/build`, `STATE` tuple, `kerala.json` | Make bbox, projection constant (cos of the state's mean latitude) and outline input parameters. |
| Audit and disputes | `data/audit/*` for Kerala | State-scoped files. |
| Tests | Kerala counts (40 animals, 16 parks) | State-scoped fixtures. |

Open items for the planner (not decisions): whether animal files are shared across states; how a visitor sees an animal that appears in both states; whether the Goa tiger-reserve status should be shown (it is proposed, not notified).
