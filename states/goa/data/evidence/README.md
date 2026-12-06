# Goa: evidence for "this animal lives in this park" (G5)

Research, 5 December 2026. Applies the Kerala evidence ladder to every Goa park link and asks the owner how to show animals that live on a coast or river.

## For decision

### Summary

- **What:** All 80 curated animal-to-park links checked against published sources: 33 confirmed, 22 likely, 25 not found, 0 contradicted. 17 more links point to a Goa park not on the curated lists. Data in `park-evidence.json`.
- **For whom:** The owner, who decides the coast and river question; the coding agent, who builds the Goa data step (G6).
- **Why now:** Sighting records support only 13 of 80 links (G4), and five animals have only a placeholder park.
- **Scope:** Park level only. Facts only from pages opened on 5 Dec 2026. Only this folder was written.
- **Biggest risk:** Mollem looks rich (27 of 27 links confirmed or likely) because one 2020 paper lists its animals; the other five parks have no such list. Salim Ali has no evidence for any of its 5 animals.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| How to show animals that live on a coast or river, not in a sanctuary (otter, dolphin, olive ridley, mugger) | A) List them for Goa with no pin and a place type ("Found in estuaries and rivers", "Found off the coast") · B) Pin them to a sanctuary anyway · C) Drop them from Goa | A: true to the sources, and needs no new places | A (owner, 6 Dec 2026) |
| Add places such as an estuary or a turtle nesting beach alongside the six sanctuaries | A) Yes, once an official or peer-reviewed source names the place · B) No, sanctuaries only | A, later: no source of that kind could be read yet (see OQ-1) | A, later (owner, 6 Dec 2026) |
| Parks the evidence adds (leopard at Cotigao; sloth bear, Malabar trogon and Malabar gliding frog at Mollem; Sri Lanka frogmouth at Netravali, Cotigao and Mhadei) | A) Add these confirmed links · B) Leave the lists as they are | A: each rests on an official report, a peer-reviewed paper or two independent supporting sources | A (owner, 6 Dec 2026) |
| The Salim Ali Bird Sanctuary (no source for its duck, darter, sea eagle, otter or dolphin) | A) Keep it, with "Park not confirmed yet" on every link · B) Keep it, but also show the three birds at Mollem, where a 2020 checklist lists them · C) Remove it until its bird list can be read | B: honest now, and Mollem is a real record for all three | B (owner, 6 Dec 2026) |

### What changed since last version

- 6 Dec 2026: the owner chose the recommendation in all four decisions. They are applied in the G6-data step (`../../G6-design.md`).

### Open questions

- Can the owner ask for access to the Goa Forest Department site, eBird and the publisher hosts in "Could not read"? They hold the sanctuary bird lists and the turtle beach records. (OQ-1)
- Is it right to treat park checklists compiled from national lists or range maps as supporting only (tier 3)? Several Mollem mammals, reptiles and frogs rest on one. (OQ-2)
- The 2005 NCF survey uses older names (Black-crested Bulbul, Common langur). Should a record under an older name count for the new species? (OQ-3)

--- Below this line: build details for the coding agent ---

## 1. How the search was done

- Same ladder as Kerala (`docs/research/2026-12-05-species-locations/README.md`, section 2). Two Goa differences, both stated in `park-evidence.json` under `about`:
  - **No tier 2 in Goa.** iNaturalist has no boundary place for any of the six parks. Its place search returned only two square boxes ("Mollem", place 71823, and "Bhagwan Mahavir", place 69392, the second centred west of the park) and a small box at a South Goa beach. So exact GBIF records inside the park circle (radius from the park's area, uncertainty under 5 km, 1.6 km at Bondla, 800 m at Salim Ali) count as one tier 3 source. They are mostly iNaturalist, so they are never counted twice.
  - **Compiled checklists are tier 3.** The 2020 Mollem paper's bird list is compiled from eBird hotspots inside the park and a published bird atlas: tier 1. Its mammal list is "derived from open-source lists, IUCN Red List database and field-guides", its reptile and frog lists from national and state checklists: tier 3.
- Finders: OpenAlex (by sanctuary name and by species plus Goa), Crossref (JoTT prefix 10.11609, by sanctuary name), Zenodo search API, Europe PMC (two 503 answers, then one retry worked; nothing Goa-specific in PMC). For papers on hosts not allowed here, the abstract was read from the OpenAlex record and the entry says so.
- PDFs were saved one per folder under the scratchpad and read with `pdftotext`; nothing inside them was followed.
- The three NTCA status reports were read from copies downloaded on 5 Dec 2026, earlier in the same session, by the Kerala research (same URLs). The sloth bear report (July 2026) was downloaded for this step.
- GBIF: one query per curated pair plus eight other pairs, about one a second (`url` in each entry).
- Mhadei is described only as a wildlife sanctuary. Proposed tiger reserve. Not notified yet.
- User-Agent `CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)` on every request. No refusal was retried.

## 2. Sources that worked for Goa

| Source | What it settled | Tier | Licence or terms |
| --- | --- | --- | --- |
| NTCA Status of Tigers 2022 (2023): Goa site chapters | Tiger at Mhadei and Mollem (2 tigers each); no tiger at Bondla, Cotigao, Netravali | 1 | NTCA website policy (read for Kerala): reproduce with acknowledgement |
| NTCA Status of Leopards 2022 (2024): Table IV.1 | Leopard at all five forest sanctuaries (Mhadei 14, Mollem 8, Netravali 5, Cotigao 2, Bondla 1 individuals) | 1 | As above |
| NTCA sloth bear habitat report (July 2026) | "Sloth bears inhabit the dense moist deciduous forests of Mhadei and Mollem" | 1 | "All rights reserved"; one short quote with credit |
| Punjabi et al. 2020, JoTT 12(18): Mollem monograph with appendices for birds, mammals, reptiles, amphibians | Most Mollem links | 1 (birds), 3 (others) | CC BY 4.0 |
| Mahabal et al. 2016, JoTT: Sri Lanka frogmouth records | Frogmouth at Bondla, Mollem, Netravali, Cotigao, Mhadei | 1 | CC BY 4.0 |
| NCF hornbill survey data, Goa sites February 2005 (Zenodo 3965815) | Birds and mammals on transects at Bondla, Mollem, Mhadei, Cotigao, Netravali | 3 (21 years old) | CC0 |
| Sawant et al. 2010, JoTT: pit vipers in five Goa sanctuaries | Both pit vipers at Cotigao, Mhadei, Mollem, Netravali; neither at Bondla | 3 (16 years old) | JoTT open access |
| Chawla et al. 2026, JoTT: review of the railway EIA | Camera trap and rail kill records at Bhagwan Mahavir (tiger, dhole, leopard, gaur, sloth bear, bonnet macaque) | 3 (secondary, covers Mollem with Kali Tiger Reserve) | CC BY 4.0 |
| Gad and Shyama 2009, JoTT: gaur diet | Gaur at Bhagwan Mahaveer and Mollem | 3 (17 years old) | CC BY |
| GBIF exact records in the park circle | Supporting for common animals | 3 | CC0, CC BY, CC BY-NC per record |
| OpenAlex abstracts (Springer, Wiley and other hosts not allowed) | Otter in the Mandovi and Zuari estuaries; giant squirrel at Bondla; loris at Mhadei (thesis); king cobra in Goa | 3 or pointer | Abstract text only |

Best three for Goa: the NTCA leopard and tiger reports, the 2020 Mollem monograph, and the NCF 2005 survey data.

## 3. Results

Counts (curated links, checked 5 Dec 2026):

| Group | Confirmed | Likely | Not found | Contradicted |
| --- | --- | --- | --- | --- |
| Placeholder links (5) | 1 | 0 | 4 | 0 |
| Threatened animals (VU, EN): 29 links | 13 | 6 | 10 | 0 |
| Other curated links: 46 | 19 | 16 | 11 | 0 |
| **Curated total (80)** | **33** | **22** | **25** | **0** |
| Links to parks not on the curated list (17) | 11 | 6 | 0 | 0 |

By park (curated links): Mollem 20 confirmed, 7 likely, 0 not found · Mhadei 5, 6, 7 · Bondla 4, 6, 4 · Cotigao 3, 1, 4 · Netravali 1, 2, 5 · Salim Ali 0, 0, 5.

What this means:

- **Big cats are settled.** Tiger at Mhadei and Mollem, leopard at all five forest sanctuaries, sloth bear at Mhadei, all from NTCA.
- **Mollem is well covered, the rest thin.** Netravali has one confirmed link (leopard). Cotigao and Netravali have no park checklist on an allowed host.
- **Not found is not absent.** No link is contradicted. The NTCA camera traps found no tiger at Bondla, Cotigao or Netravali, but tiger is not listed there.
- **Gaps:** gaur away from Mollem; dhole, pangolin, king cobra and python at Mhadei; great hornbill at Mhadei; everything at Salim Ali.
- **Weak confirmations, flagged in notes:** Bengal monitor and dhole at Mollem, and Malabar pit viper at Mhadei, pass only on two indirect tier 3 sources.

Full table. Every source, quote and note is in `park-evidence.json`.

| Animal | Park | Type | Verdict | Tier | Main source | Year |
| --- | --- | --- | --- | --- | --- | --- |
| bengal-monitor | bhagwan-mahaveer-mollem | placeholder | confirmed | 3 | Punjabi et al. 2020 (reptile checklist) + 2 GBIF exact | 2020 |
| smooth-coated-otter | salim-ali | placeholder | not found | - | None (otter papers point to estuaries) | - |
| mugger-crocodile | netravali | placeholder | not found | - | None | - |
| indian-ocean-humpback-dolphin | salim-ali | placeholder | not found | - | None (coast) | - |
| olive-ridley-turtle | cotigao | placeholder | not found | - | None (nesting beaches) | - |
| bengal-tiger | mhadei | threatened | confirmed | 1 | NTCA tiger status 2022 | 2023 |
| bengal-tiger | bhagwan-mahaveer-mollem | threatened | confirmed | 1 | NTCA tiger status 2022 | 2023 |
| leopard | bhagwan-mahaveer-mollem | threatened | confirmed | 1 | NTCA leopard status 2022 | 2024 |
| leopard | mhadei | threatened | confirmed | 1 | NTCA leopard status 2022 | 2024 |
| leopard | netravali | threatened | confirmed | 1 | NTCA leopard status 2022 | 2024 |
| leopard | bondla | threatened | confirmed | 1 | NTCA leopard status 2022 | 2024 |
| sloth-bear | mhadei | threatened | confirmed | 1 | NTCA sloth bear report | 2026 |
| dhole | mhadei | threatened | not found | - | None | - |
| dhole | bhagwan-mahaveer-mollem | threatened | confirmed | 3 | Punjabi et al. 2020 + Chawla et al. 2026 | 2020 |
| gaur | bhagwan-mahaveer-mollem | threatened | confirmed | 3 | Gad and Shyama 2009 + Chawla et al. 2026 | 2009 |
| gaur | bondla | threatened | not found | - | None | - |
| gaur | netravali | threatened | not found | - | None | - |
| gaur | mhadei | threatened | not found | - | None | - |
| four-horned-antelope | cotigao | threatened | not found | - | None | - |
| four-horned-antelope | netravali | threatened | not found | - | None | - |
| indian-pangolin | bhagwan-mahaveer-mollem | threatened | likely | 3 | Punjabi et al. 2020 | 2020 |
| indian-pangolin | cotigao | threatened | not found | - | None | - |
| indian-pangolin | mhadei | threatened | not found | - | None | - |
| sambar | bhagwan-mahaveer-mollem | threatened | likely | 3 | Punjabi et al. 2020 | 2020 |
| bonnet-macaque | bhagwan-mahaveer-mollem | threatened | confirmed | 3 | GBIF 24 exact (14 recorders) + Punjabi et al. 2020 | 2026 |
| bonnet-macaque | mhadei | threatened | likely | 3 | NCF survey 2005 | 2005 |
| black-footed-grey-langur | bhagwan-mahaveer-mollem | curated | confirmed | 3 | Punjabi et al. 2020 + GBIF 3 exact | 2020 |
| black-footed-grey-langur | bondla | curated | likely | 3 | GBIF 3 exact | 2026 |
| grey-slender-loris | mhadei | curated | likely | 3 | CWU thesis 2025 (abstract) | 2025 |
| grey-slender-loris | bhagwan-mahaveer-mollem | curated | likely | 3 | Punjabi et al. 2020 | 2020 |
| grey-slender-loris | cotigao | curated | likely | 3 | GBIF 1 exact | 2026 |
| indian-muntjac | bhagwan-mahaveer-mollem | curated | likely | 3 | Punjabi et al. 2020 | 2020 |
| spotted-deer | bhagwan-mahaveer-mollem | curated | confirmed | 3 | Punjabi et al. 2020 + GBIF 1 exact | 2020 |
| spotted-deer | bondla | curated | likely | 3 | NCF survey 2005 | 2005 |
| malabar-giant-squirrel | bhagwan-mahaveer-mollem | curated | confirmed | 3 | Punjabi et al. 2020 + NCF + GBIF 15 exact | 2020 |
| malabar-giant-squirrel | bondla | curated | confirmed | 3 | Mammalian Biology 2025 (abstract) + NCF + GBIF | 2025 |
| malabar-giant-squirrel | mhadei | curated | confirmed | 3 | NCF survey 2005 + GBIF 1 exact | 2005 |
| great-hornbill | bhagwan-mahaveer-mollem | threatened | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| great-hornbill | netravali | threatened | likely | 3 | GBIF 1 exact | 2026 |
| great-hornbill | mhadei | threatened | not found | - | None | - |
| malabar-grey-hornbill | bhagwan-mahaveer-mollem | threatened | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| malabar-grey-hornbill | bondla | threatened | confirmed | 3 | NCF survey 2005 + GBIF 1 exact | 2005 |
| malabar-grey-hornbill | mhadei | threatened | likely | 3 | NCF survey 2005 | 2005 |
| malabar-pied-hornbill | bhagwan-mahaveer-mollem | curated | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| malabar-pied-hornbill | bondla | curated | not found | - | None | - |
| crested-serpent-eagle | bhagwan-mahaveer-mollem | curated | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| crested-serpent-eagle | mhadei | curated | likely | 3 | NCF survey 2005 | 2005 |
| crested-serpent-eagle | bondla | curated | likely | 3 | NCF survey 2005 | 2005 |
| flame-throated-bulbul | bhagwan-mahaveer-mollem | curated | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| flame-throated-bulbul | bondla | curated | likely | 3 | NCF survey 2005 (older name) | 2005 |
| grey-junglefowl | bhagwan-mahaveer-mollem | curated | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| grey-junglefowl | bondla | curated | likely | 3 | NCF survey 2005 | 2005 |
| malabar-parakeet | bhagwan-mahaveer-mollem | curated | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| malabar-parakeet | mhadei | curated | not found | - | None | - |
| malabar-trogon | cotigao | curated | confirmed | 3 | NCF survey 2005 + GBIF 2 exact | 2005 |
| malabar-trogon | bondla | curated | not found | - | None | - |
| malabar-whistling-thrush | bhagwan-mahaveer-mollem | curated | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| malabar-whistling-thrush | bondla | curated | likely | 3 | NCF survey 2005 | 2005 |
| malabar-whistling-thrush | netravali | curated | likely | 3 | NCF survey 2005 | 2005 |
| sri-lanka-frogmouth | bondla | curated | confirmed | 1 | Mahabal et al. 2016 | 2016 |
| sri-lanka-frogmouth | bhagwan-mahaveer-mollem | curated | confirmed | 1 | Mahabal et al. 2016 | 2016 |
| malayan-night-heron | netravali | curated | not found | - | None | - |
| lesser-whistling-duck | salim-ali | curated | not found | - | None | - |
| oriental-darter | salim-ali | curated | not found | - | None | - |
| white-bellied-sea-eagle | salim-ali | curated | not found | - | None | - |
| hump-nosed-pit-viper | cotigao | curated | confirmed | 3 | Sawant et al. 2010 + GBIF 5 exact | 2010 |
| hump-nosed-pit-viper | bhagwan-mahaveer-mollem | curated | confirmed | 3 | Sawant et al. 2010 + GBIF 38 exact | 2010 |
| hump-nosed-pit-viper | mhadei | curated | likely | 3 | Sawant et al. 2010 | 2010 |
| malabar-pit-viper | cotigao | curated | confirmed | 3 | Sawant et al. 2010 + GBIF 1 exact | 2010 |
| malabar-pit-viper | bhagwan-mahaveer-mollem | curated | confirmed | 3 | Sawant et al. 2010 + GBIF 11 exact | 2010 |
| malabar-pit-viper | mhadei | curated | confirmed | 3 | Sawant et al. 2010 + GBIF 5 exact (1 recorder) | 2010 |
| indian-rock-python | bhagwan-mahaveer-mollem | curated | likely | 3 | Punjabi et al. 2020 | 2020 |
| indian-rock-python | mhadei | curated | not found | - | None | - |
| king-cobra | bhagwan-mahaveer-mollem | threatened | likely | 3 | Punjabi et al. 2020 | 2020 |
| king-cobra | mhadei | threatened | not found | - | None | - |
| bicoloured-frog | bhagwan-mahaveer-mollem | curated | likely | 3 | Punjabi et al. 2020 | 2020 |
| bicoloured-frog | netravali | curated | not found | - | None | - |
| malabar-gliding-frog | mhadei | curated | likely | 3 | GBIF 1 exact | 2026 |
| malabar-gliding-frog | bondla | curated | not found | - | None | - |
| malabar-tree-toad | cotigao | curated | not found | - | None | - |
| leopard | cotigao | other-park | confirmed | 1 | NTCA leopard status 2022 | 2024 |
| sloth-bear | bhagwan-mahaveer-mollem | other-park | confirmed | 1 | NTCA sloth bear report | 2026 |
| sri-lanka-frogmouth | netravali | other-park | confirmed | 1 | Mahabal et al. 2016 | 2016 |
| sri-lanka-frogmouth | cotigao | other-park | confirmed | 1 | Mahabal et al. 2016 | 2016 |
| sri-lanka-frogmouth | mhadei | other-park | confirmed | 1 | Mahabal et al. 2016 | 2016 |
| malabar-trogon | bhagwan-mahaveer-mollem | other-park | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| malabar-gliding-frog | bhagwan-mahaveer-mollem | other-park | confirmed | 3 | Punjabi et al. 2020 + GBIF 13 exact | 2020 |
| bonnet-macaque | bondla | other-park | likely | 3 | GBIF 4 exact | 2026 |
| malabar-tree-toad | bhagwan-mahaveer-mollem | other-park | likely | 3 | Punjabi et al. 2020 | 2020 |
| four-horned-antelope | bhagwan-mahaveer-mollem | other-park | likely | 3 | Punjabi et al. 2020 | 2020 |
| smooth-coated-otter | bhagwan-mahaveer-mollem | other-park | likely | 3 | Punjabi et al. 2020 | 2020 |
| smooth-coated-otter | mhadei | other-park | likely | 3 | Punjabi et al. 2020 (citing a study in the buffer) | 2020 |
| mugger-crocodile | bhagwan-mahaveer-mollem | other-park | likely | 3 | Punjabi et al. 2020 | 2020 |
| lesser-whistling-duck | bhagwan-mahaveer-mollem | other-park | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| oriental-darter | bhagwan-mahaveer-mollem | other-park | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| white-bellied-sea-eagle | bhagwan-mahaveer-mollem | other-park | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |
| malayan-night-heron | bhagwan-mahaveer-mollem | other-park | confirmed | 1 | Punjabi et al. 2020 (bird checklist) | 2020 |

## 4. The five animals with no verified park

| Animal | What the sources say | Place type | Suggested Goa entry |
| --- | --- | --- | --- |
| Smooth-coated otter | Three papers (2022, 2025, 2026; abstracts read) study it in the estuaries and brackish-water fields of the Mandovi and Zuari rivers. A 2020 paper cites a study finding it in the buffer of Mhadei, and lists it for Mollem (both likely) | Estuaries and rivers | No pin; "Found in estuaries and rivers". Mollem and Mhadei as "Probably here" if the owner wants a park |
| Bengal monitor | Mollem reptile checklist plus 2 exact records in the Mollem circle: confirmed by the ladder, weakly. G4: 55 exact Goa records, most 3 to 28 km from any park | Countryside, mostly outside parks | Keep Mollem, labelled from its sources; the note should say it is common outside parks too |
| Mugger crocodile | Only the Mollem reptile checklist (compiled, likely). G4: nearly all Goa records are blurred and lie along the Mandovi and Zuari river system | Rivers | No pin; "Found in rivers". Netravali placeholder has no support |
| Indian Ocean humpback dolphin | A 2025 paper notes humpback dolphin surveys "along the coast of Goa" (2002). G4: records only on the coast and at river mouths | Coast and river mouths | No pin; "Found off the coast" |
| Olive ridley turtle | Nests on beaches. A 2026 social-science article names two South Goa nesting beaches and cites Forest Department records, but its journal is not in DOAJ and peer review is not confirmed, so no beach is named here. Cotigao placeholder has no support | Sea turtle nesting beaches | No pin; "Nests on a few Goa beaches". Name a beach only after the Forest Department page or a peer-reviewed paper is read |

## 5. Could not read

Each line: the host, what happened, and the page wanted. Hosts not on the allowed list were not tried.

| Host | What happened | Page or file wanted | Why it matters |
| --- | --- | --- | --- |
| forest.goa.gov.in | Not on the allowed list (blocked in G1) | Sanctuary pages, bird lists, turtle nesting records, management plans | Best single source for every Goa park, the Salim Ali bird list and the nesting beaches |
| ebird.org | Not on the allowed list (refused bots in Kerala) | Hotspot lists for the six parks | Would settle most bird links at Salim Ali, Bondla, Cotigao and Netravali |
| link.springer.com | Not on the allowed list | Mammal Research 2022 (otter habitat), Mammalian Biology 2023 (otter latrines) and 2025 (giant squirrel, Bondla), Aquatic Ecology 2025 (otter diet) | Full text for the otter's Goa places; abstracts were read via OpenAlex |
| onlinelibrary.wiley.com | Not on the allowed list | Biotropica 2026, king cobra in Goa (47 localities); Marine Mammal Science 1998, humpback dolphins from Goa | Whether any king cobra locality is in a park; dolphin places |
| bioone.org | Not on the allowed list | Primate Conservation 2013, bonnet macaque in Goa | Site-level macaque survey (only a citation was read) |
| digitalcommons.cwu.edu | Not on the allowed list | Thesis on slender lorises in Mhadei (2025) | Full text behind the Mhadei loris link |
| journal.sijss.com, sifisheriessciences.com, zoosprint.org | Not on the allowed list | Olive ridley nesting at South Goa beaches (2026), across North Goa (2024), at a North Goa beach (2013) | Turtle beaches; peer review to be checked |
| eprints.cmfri.org.in | Not on the allowed list | Status of sea turtle conservation in India (2018) | Possibly an official list of Goa nesting beaches |
| www.frontiersin.org | Not on the allowed list | Mammals in a forest and cashew landscape (2020); snakebite and pythons in Goa (2026) | Camera trap mammals near the parks |
| www.biodiversitylibrary.org | Not on the allowed list (403 in Kerala) | The Birds of Goa (1999) and additions (2004, 2007) | Old bird records for the sanctuaries |
| www.conservationleadershipprogramme.org | Not on the allowed list | Borker et al. 2014, otter habitats in Goa | Otter places in Goa |
| scienceopen.com | Not on the allowed list | Birds of Mahadayi River Valley (1994) | Mhadei birds; older than 30 years, so pointer only |
| www.ebi.ac.uk | Two 503 answers, then the retry worked | Europe PMC search | No loss; nothing Goa-specific was in PMC |

Worth asking for: forest.goa.gov.in, ebird.org, link.springer.com, onlinelibrary.wiley.com.

## 6. Files

- `park-evidence.json`: one entry per link examined (97: the 80 curated links and 17 to other parks), with animal, park, verdict, tier, source title, URL, year, quote, date checked, link type, notes and other sources. Same shape as `data/evidence/park-evidence.json`; link types `placeholder`, `threatened`, `curated`, `other-park`.
- Scratch copies of every download and the build script sit outside the repo and are not needed by the build.
