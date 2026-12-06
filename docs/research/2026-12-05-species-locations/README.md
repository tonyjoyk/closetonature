# Where to see them: evidence for "this animal lives in this park"

Research, 5 December 2026. Asks the owner to adopt an evidence rule for park links and to decide what happens to links it cannot confirm.

## For decision

### Summary

- **What:** A ranked list of sources, a four-tier evidence rule ("ladder") for animal-to-park links, and the result of applying it to 93 links. Data in `data/evidence/park-evidence.json`.
- **For whom:** The owner, who decides the rule; the coding agent, who builds it into the data step.
- **Why now:** The GBIF-only rule cannot see threatened animals (iNaturalist blurs them by about 31 km), so 24 links are blocked and the purple frog has no park.
- **Scope:** Park level only. Facts only from pages opened on 5 Dec 2026. No curated, audit or script files changed.
- **Biggest risk:** Official reports often speak of a landscape ("Wayanad landscape"), not the park. The ladder treats those as "likely", never "confirmed".

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Adopt the evidence ladder (section 2) | A) Adopt as written · B) Adopt, but community records (tier 2) only for animals that are not threatened · C) Keep the GBIF-only rule | A: it confirmed 29 links from named sources and never uses blurred records | A (5 Dec) |
| Links that stay unconfirmed | A) Hide them · B) Show "likely" links as "Probably here, not yet confirmed"; hide "not found" · C) Show everything with a Draft tag | B: visitors still learn where to go, and the wording does not overclaim | Show all, labelled: confirmed with source; likely as "Probably here, not yet confirmed"; the rest as "Park not confirmed yet" (5 Dec) |
| Purple frog | A) Swap it for another amphibian (plan 4.1) · B) Ship it with no park and an honest note · C) Add Idukki Wildlife Sanctuary as a 17th park | A for the demo; C is a scope change to weigh later | C: add Idukki Wildlife Sanctuary as a 17th park, with an honest note (5 Dec) |
| Parks the evidence adds (tiger at Eravikulam and Vazhachal, leopard at Eravikulam and Vazhachal, smooth-coated otter at Parambikulam) | A) Add them to the curated lists · B) Leave the lists as they are | A: each rests on a tier 1 source | A (5 Dec) |

### What changed since last version

- 6 Dec: eBird checklist counts join the ladder (step E1; report `REPORT-E1-ebird.md`): tier 2 or 3 by the rules in section 2, counted once with iNaturalist and GBIF.
- 5 Dec: the owner adopted the ladder, chose to show every link with an honest label, added Idukki Wildlife Sanctuary for the purple frog, and accepted the extra parks.
- 5 Dec: the ladder is built. `parkLinkStatus()` in `scripts/data/evidence-ladder.mjs` applies it to every author link, from `data/evidence/park-evidence.json`, the precise GBIF counts and the source list in `data/evidence/sources.json`; `scripts/data/build-data.mjs` publishes each link as confirmed, likely or unconfirmed with its source. Tests: `tests/unit/evidence-ladder.test.ts`. Idukki Wildlife Sanctuary is park 17, and one entry for it (purple frog, likely) was added to the evidence file.
- First version.

### Open questions

- Can the owner ask for access to the Kerala Forest Department site, IUCN Red List, eBird and the other hosts in section 6? (OQ-1)
- The Vazhachal 2026 survey lists the Malabar grey hornbill as Least Concern; our file says Vulnerable. Which is current? (OQ-2)
- Should a park link carry its own status (draft, sourced, checked) separate from the animal's? (OQ-3)

--- Below this line: build details for the coding agent ---

## 1. Source catalogue

What each source type is good for, for the single question "does this animal live in this park?". "Read" means I opened the page or file on 5 Dec 2026. Licence lines say only what I read; where I could not read the terms, it says so.

| Source | Covers | Reliability for park-level presence | Freshness | Licence or terms (cite, quote a line, store the fact) | API or download | Weak points |
| --- | --- | --- | --- | --- | --- | --- |
| NTCA reports: Status of Tigers, Co-predators and Prey 2022; Status of Leopards 2022; Management Effectiveness Evaluation (MEE) 2023 (ntca.gov.in) | Tiger and leopard counts per reserve, forest division and landscape; MEE profiles name the main animals of each tiger reserve | High where a chapter is about one park (Periyar, Parambikulam, Eravikulam, Vazhachal, Thattekad). Medium where it says "landscape" (Wayanad, Silent Valley) | Every four years (2022 cycle published 2023 and 2024) | Read the website policy: material "may be reproduced free of charge in any format or media without requiring specific permission", provided it is accurate and the source is acknowledged. Citing, quoting a line and storing the fact are fine | PDFs, linked from https://ntca.gov.in/reports. No API | Big PDFs (17 to 43 MB). Landscape units are larger than our parks. Covers carnivores, elephants and tahr in passing; little on birds, reptiles or frogs |
| Kerala Forest Department: park pages, management plans, tahr census, bird and butterfly surveys (forest.kerala.gov.in) | Would be the best single source | Highest, if reachable | Unknown | Could not read | Could not read | Connection reset on every try. See section 6 |
| Forest department survey reports placed on Zenodo (for example the Vazhachal bird survey 2026) | Full species lists for one forest division, with IUCN status | High: an official survey, park-specific, dated | Annual in some divisions | Read: the Vazhachal record is CC BY 4.0 | Zenodo API (`https://zenodo.org/api/records?q=...`) and direct file download | Only some divisions publish; found one |
| Journal of Threatened Taxa (threatenedtaxa.org) | Park checklists and camera-trap studies (Parambikulam, Silent Valley, Wayanad, Eravikulam, Chinnar, Kuttanad) | High: peer-reviewed, names park and species | Steady output since 2009 | Read: "All articles published in JoTT are registered under Creative Commons Attribution 4.0 International License unless otherwise mentioned" (older papers CC BY 3.0) | PDF download per article; findable through OpenAlex and Crossref. The site search returned no results for species names | Many papers are about insects or plants. Mammal papers focus on small carnivores; big animals appear only in passing |
| Zoos' Print Journal (JoTT's predecessor, "Fauna of Protected Areas" series) | Amphibians and other groups per protected area in Kerala (2005) | Would be high | 2000 to 2008 | Not read | zoosprint.org is not on the allowed list | Old, and could not be opened |
| Zoological Survey of India: Records of the ZSI, state fauna volumes | Purple frog zoogeography (2007), Silent Valley fauna (1986) | High but old | Irregular | Some records marked CC BY in OpenAlex; not read | recordsofzsi.com is not on the allowed list | Could not be opened |
| OpenAlex (api.openalex.org) and Crossref (api.crossref.org) | Finding papers by park and species; open-access links and licence tags | Finder only, not evidence | Live | Terms not read this session | JSON APIs, no key | Licence tags are often missing; many hits are off topic |
| Europe PMC (www.ebi.ac.uk/europepmc) | Full text of open-access papers, searchable | High where a paper has a study site | Live | Licence is in each article; the PLoS purple frog paper is CC BY 4.0 (read) | REST API, full-text XML | Few Indian field papers are in PMC; JoTT is not |
| NCF hornbill survey data, 2006 (Zenodo, CC0) | Transect and off-transect records of hornbills and mammals at Kerala sites (Vazhachal, Parambikulam, Periyar, Silent Valley, Wayanad, Aralam, Peechi) | Medium-high: systematic, named sites | 2006 only | Read: CC0 | Zenodo file download (CSV) | 20 years old. Only a few days per site |
| GBIF (api.gbif.org) | Occurrence records | Low for threatened animals (blurred); fair for common animals when records with large uncertainty are dropped | Live | Records are CC0, CC BY or CC BY-NC (from `data/sources/gbif-evidence.json`) | API, no key | Radius around a point is not the park. Mostly iNaturalist and eBird underneath, so it is not independent of them |
| iNaturalist (api.inaturalist.org) | Observations by "place", including polygons for most of our parks | Strong for common animals: records with true coordinates, inside the place polygon, from many observers. Useless for threatened animals: all Kerala records of the Nilgiri tahr (375), lion-tailed macaque (102) and purple frog (47) are blurred, and the place text is cut back to "Kerala" or "Idukki" | Live | Website terms page refused (403); each record carries its own licence | API, no key; about one request a second | No place for Chinnar, Shendurney, Neyyar or the Kumarakom sanctuary itself (only Kumarakom village). Blurred records still appear in large places (Periyar, Wayanad), so place membership alone proves nothing for them |
| eBird hotspots, Kerala Bird Atlas, Bird Count India (ebird.org, birdcount.in) | Bird checklists per hotspot; the atlas covers all of Kerala in 6.6 km grids, 2015 to 2021 | Good for birds at a park, when the hotspot is the park's own: since 6 Dec 2026 (step E1) the data step reads the recent checklists at each park's hotspots (named in the park file, within the park radius or 3 km) | Live | eBird API terms: non-commercial, credited, counts only, no lists republished (owner confirmed, 6 Dec 2026). Bird Count India pages read; the atlas protocol is grid-based, not park-based | eBird API 2.0 with a key; in the sandbox the proxy adds the key. `scripts/fetch/ebird.mjs`, `data/sources/ebird-evidence.json` | Hotspot names are loose (a village can carry the park's name: Kumarakom), so each park lists its own hotspots and a distance limit applies. The sample is the 40 most recent checklists, so a seasonal bird can be missed. Mostly the same records as GBIF's |
| Asian Waterbird Census | Waterbird counts per wetland | Would help Kumarakom, Kadalundi, Mangalavanam | Annual | Not read | Wetlands International host not on the allowed list | Not reached |
| AmphibiaWeb | Species accounts | Range text, rarely park-level | Live | Not read | Page asked for a human check | Could not read |
| Amphibian Species of the World (AMNH) | Taxonomy, type locality, distribution sentence, literature pointers | Low for parks ("Western Ghats of Kerala and Tamil Nadu"); good for pointers | 2026 | Read: "Copyright 1998-2026, Darrel Frost and the American Museum of Natural History. All Rights Reserved." Cite and point to it; do not store its text | Web page only | No park-level statements |
| IUCN Red List | Category, trend, range map | Range maps are not park-level | Assessment years vary | Could not read (403) | API needs a token | Stricter terms (unread here); never store raw data, per plan 2.2 |
| Wikipedia and Wikidata | Park articles with fauna lists | Pointer only, never evidence | Live | CC BY-SA and CC0 | APIs | Wikipedia returned 429 (too many requests) on the first search, so not used further |
| Protected Planet; India Biodiversity Portal; Biodiversity Heritage Library | Park boundaries; species pages and checklists; old journals | Boundaries would fix the radius problem; the others are pointers to old records | Varies | Not read | Protected Planet is not on the allowed list; the other two returned 403 | Not reached |

### The best sources found

1. **NTCA status reports and MEE profiles** (official, 2023 and 2024, reusable with credit). Settle tiger, leopard, dhole, sloth bear, elephant, sambar and Nilgiri tahr at the tiger reserves and several other parks.
2. **Forest department survey reports on Zenodo**, such as the Vazhachal bird survey 2026 (official, CC BY 4.0, full species table).
3. **Journal of Threatened Taxa** (peer-reviewed, CC BY 4.0, park-specific camera-trap and checklist papers).
4. **iNaturalist place queries, records with true coordinates only** (for common animals; many observers; live). Never for threatened animals.
5. **NCF hornbill survey data 2006** (CC0, systematic, named sites; supporting only because of its age).

## 2. Evidence ladder

One rule for the data step. Tiers are checked from the top; the first that applies decides.

| Tier | What counts | Decides on its own? | Age limit | Visitor wording (examples) |
| --- | --- | --- | --- | --- |
| 1 | An official report (NTCA, Kerala Forest Department survey or management plan, a park's own checklist) or a peer-reviewed paper that names the animal in this park, not just a wider landscape | Yes: **confirmed** | 15 years. Older moves to tier 3 | "Counted in the national tiger survey, 2022." "Listed in the forest department's bird survey of Vazhachal, 2026." "Recorded on camera traps in a 2016 study of the reserve." |
| 2 | Community records: 5 or more research-grade records with true (unblurred) coordinates inside the park boundary, from 3 or more different people. Or, for birds, eBird: on 5 or more of the sampled recent checklists at the park's own hotspots, from 3 or more observers (added 6 Dec 2026) | Yes: **confirmed** | Last 10 years | "Photographed here by 36 people since 2016 (iNaturalist)." "Recorded here. On 39 of the 68 most recent eBird checklists at the park's hotspots, by 26 observers, 2019 to 2026." |
| 3 | Supporting: tier 1 kinds older than 15 years; official statements about a landscape or population block that names the park; a peer-reviewed paper citing another study at the park; survey datasets; 1 to 4 community records with true coordinates; eBird: on 1 to 4 sampled checklists at the park's hotspots, or from fewer than 3 observers; GBIF records with small uncertainty inside the radius | Two independent tier 3 sources: **confirmed**. One: **likely** | 30 years. Older is ignored | Confirmed: "Recorded here in a 2006 survey and by visitors since 2016." Likely: "Probably here: reported for the Wayanad landscape, 2022. Not yet confirmed." |
| 4 | Never confirms: blurred records (iNaturalist "obscured", GBIF uncertainty larger than the park), Wikipedia, Wikidata, range maps, "found across the Western Ghats", tour operator pages, model knowledge | No | Any | Not shown |

Rules that go with it:

- **Independence.** GBIF records that come from iNaturalist or eBird are the same evidence as iNaturalist or eBird. Count them once: eBird, iNaturalist and GBIF together are one source, never two. A tier 2 eBird count confirms on its own; a tier 3 eBird count with GBIF is still one supporting source ("likely").
- **eBird** (coordinator, 6 Dec 2026, by this ladder; the owner confirmed eBird's terms). Only checklists at the park's own hotspots count; a bird that is only on a hotspot's all-time list, with no sampled checklist, does not. eBird never adds a park to an animal: counts at parks the record does not list go to `data/sources/ebird-report.json` as suggestions for a person.
- **Contradicted.** Use only when a tier 1 source says the animal is absent from the park, or a survey with real effort finds none and the curated link rests on tier 3 or 4 alone. None found this time. (The 2022 tiger survey found no tiger at Thattekad, but tiger was never on Thattekad's list.)
- **Not found** means "no tier 1 to 3 source found", not "absent". Do not publish the link; keep the entry so the next search starts from it.
- **Privacy.** Store the park slug and the source only. Never store coordinates, village names or trail names from a source, even when the source prints them. The purple frog paper gives a village and coordinates; this file keeps only "outskirts of Idukki Wildlife Sanctuary".
- **Re-check.** Tier 1 and 3 sources once a year; tier 2 counts on each data refresh.

Suggested build change, for the coding agent: read `data/evidence/park-evidence.json` and publish a link when its verdict is `confirmed`; publish `likely` only if the owner picks option B in the second decision, with the "Probably here" wording. A `confirmed` entry should also lift a `parks` block in `disputes.json` for that pair (none of the 24 qualifies today).

## 3. How the search was done

- Found papers through OpenAlex (searches by park name plus "mammals", "birds", "amphibians", and by species plus park), Crossref (licence and links), Zenodo (search API) and Europe PMC (full-text search for the purple frog).
- Downloaded PDFs into separate scratch folders and read them with `pdftotext`; nothing inside a PDF was run or followed.
- Queried iNaturalist places for 13 of our 16 parks (no place exists for Chinnar, Shendurney or Neyyar), for every pair: all records, research-grade records since 2016, how many are blurred, and how many people made the unblurred ones.
- Every request used the User-Agent `CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)`, about one request a second. Refusals were recorded and not retried.

## 4. Results

Counts (93 links; checked 5 Dec 2026):

| Group | Confirmed | Likely | Not found | Contradicted |
| --- | --- | --- | --- | --- |
| The 24 blocked links (includes 2 purple frog links) | 0 | 0 | 24 | 0 |
| Threatened animals (VU, EN) at their curated parks: 57 links (king cobra at Vazhachal is counted above) | 21 | 16 | 20 | 0 |
| Threatened animals at parks not on the curated list | 5 | 3 | 1 | 0 |
| Non-threatened links settled in passing | 3 | 0 | 0 | 0 |
| **Total** | **29** | **19** | **45** | **0** |

What this means:

- **None of the 24 blocked links could be confirmed.** Sixteen are at the four small sanctuaries, five look wrong on their face (for example the whimbrel at inland Thattekad), and three rest on two or fewer records (purple frog at Parambikulam, Indian bullfrog at Peechi-Vazhani, king cobra at Vazhachal). The audit was right to block them. The 16 small-sanctuary links need either the sanctuary's own bird list or eBird hotspot lists, neither of which could be reached.
- **The tiger reserves are now well covered.** Tiger, leopard, dhole, sloth bear, elephant and sambar at Parambikulam and tiger, leopard and elephant at Periyar rest on NTCA reports. The Nilgiri tahr at Eravikulam is confirmed ("The park is stronghold for Nilgiri tahrs").
- **Common threatened animals pass on community records.** Bonnet macaque at five parks and Malabar grey hornbill at three pass tier 2 with dozens of unblurred records.
- **Gaps that remain:** lion-tailed macaque (no park confirmed, though studies exist for Silent Valley), king cobra, mugger, star tortoise, gaur, anything at Chinnar (no iNaturalist place and no open report found).
- **Evidence pointing to other parks among our 16:** tiger at Eravikulam (4), Vazhachal (1) and Silent Valley landscape (10); leopard at Eravikulam, Vazhachal and Silent Valley landscape; smooth-coated otter at Parambikulam; sloth bear in the Peechi-Vazhani population block. The grizzled giant squirrel evidence all points to Chinnar, already on its list.

Full table (also in `data/evidence/park-evidence.json`, which holds every source, quote and note). "Quoted line or count" is a line copied from the source, or for iNaturalist the count read from the API answer.

| Animal | Park | Type | Verdict | Tier | Main source | Year | Quoted line or count | Points to |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| bengal-monitor | mangalavanam | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| black-crowned-night-heron | chulannur | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| bonnet-macaque | kadalundi | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| bonnet-macaque | mangalavanam | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| crested-serpent-eagle | kadalundi | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| crested-serpent-eagle | kumarakom | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| crested-serpent-eagle | mangalavanam | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| grizzled-giant-squirrel | thattekad | blocked | not found | - | None | - | No source places this squirrel at Thattekad. Every park-level paper found is about Chinnar, which is already on the curated list. | chinnar |
| indian-bullfrog | peechi-vazhani | blocked | not found | 4 | None | - | One research-grade iNaturalist record with true coordinates inside the sanctuary place (2019). One record is below the community threshold, so it s... |  |
| indian-peafowl | kadalundi | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| indian-peafowl | kumarakom | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| indian-peafowl | mangalavanam | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| king-cobra | vazhachal-athirappilly | blocked | not found | - | None | - | No park-level source found. The Western Ghats king cobra is now Ophiophagus kaalinga (2024 revision); searches used both names. Searched: JoTT, Zen... |  |
| lion-tailed-macaque | eravikulam | blocked | not found | - | None | - | No source found for this macaque in Eravikulam. Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pa... |  |
| malabar-grey-hornbill | chulannur | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| malabar-parakeet | chulannur | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| malabar-whistling-thrush | chulannur | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| malabar-whistling-thrush | kumarakom | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| oriental-darter | chulannur | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| purple-frog | parambikulam | blocked | not found | - | None | - | No source I could open places the purple frog in any of our 16 parks. The only park named near a study site is Idukki Wildlife Sanctuary (PLoS ONE ... | none of our 16 (Idukki Wildlife Sanctuary) |
| purple-frog | thattekad | blocked | not found | - | None | - | No source I could open places the purple frog in any of our 16 parks. The only park named near a study site is Idukki Wildlife Sanctuary (PLoS ONE ... | none of our 16 (Idukki Wildlife Sanctuary) |
| purple-heron | chulannur | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| whimbrel | mangalavanam | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| whimbrel | thattekad | blocked | not found | - | None | - | Searched: JoTT, Zenodo, OpenAlex, Europe PMC, iNaturalist place for the sanctuary. eBird hotspot pages refused automated access. |  |
| asian-elephant | aralam | threatened | not found | - | None | - | No source opened names elephants in Aralam. |  |
| asian-elephant | chinnar | threatened | not found | - | None | - | No source opened names elephants in Chinnar. iNaturalist has no place for Chinnar. |  |
| asian-elephant | parambikulam | threatened | confirmed | 1 | [NTCA MEE 2023](https://ntca.gov.in/assets/uploads/Reports/MEE/MEE_TR_Report_2023.pdf) | 2023 | PARAMBIKULAM TIGER RESERVE ... It is also home to elephants and other herbivores, such as the spotted deer and sambar. |  |
| asian-elephant | periyar | threatened | confirmed | 1 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | Konni Forest Division acts as a vital sink habitat for the movement and dispersal of tigers and elephants from Periyar Tiger Reserve. |  |
| asian-elephant | vazhachal-athirappilly | threatened | confirmed | 1 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | VAZHACHAL FOREST DIVISION ... It acts as a vital habitat for the movement and dispersal of tigers and elephants from the adjoining tiger reserves. |  |
| asian-elephant | wayanad | threatened | likely | 3 | [NTCA MEE 2023](https://ntca.gov.in/assets/uploads/Reports/MEE/MEE_TR_Report_2023.pdf) | 2023 | Kerala's Wyanad Wildlife Sanctuary ... constitute the Nilgiri Biosphere Reserve, which is the best remaining stretch of habitat for the Asian eleph... |  |
| bengal-tiger | parambikulam | threatened | confirmed | 1 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | PARAMBIKULAM TIGER RESERVE ... Total of 841 tiger images were obtained from which 31 tiger individuals were identified |  |
| bengal-tiger | periyar | threatened | confirmed | 1 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | PERIYAR TIGER RESERVE ... Total of 1220 tiger images were obtained from which 30 tiger individuals were identified |  |
| bengal-tiger | wayanad | threatened | likely | 3 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | WAYANAD LANDSCAPE ... Total of 1445 tiger images were obtained from which 80 tiger individuals were identified |  |
| bonnet-macaque | chinnar | threatened | not found | - | None | - | iNaturalist has no place for Chinnar. No report opened names it here. |  |
| bonnet-macaque | parambikulam | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=43448&place_id=210505&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 16 research-grade records since 2016; 16 with true coordinates, from 13 observers |  |
| bonnet-macaque | periyar | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=43448&place_id=190814&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 52 research-grade records since 2016; 52 with true coordinates, from 36 observers |  |
| bonnet-macaque | thattekad | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=43448&place_id=210454&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 73 research-grade records since 2016; 73 with true coordinates, from 44 observers |  |
| bonnet-macaque | vazhachal-athirappilly | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=43448&place_id=210449&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 119 research-grade records since 2016; 119 with true coordinates, from 62 observers |  |
| bonnet-macaque | wayanad | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=43448&place_id=199302&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 5 research-grade records since 2016; 5 with true coordinates, from 5 observers |  |
| dhole | parambikulam | threatened | confirmed | 1 | [NTCA MEE 2023](https://ntca.gov.in/assets/uploads/Reports/MEE/MEE_TR_Report_2023.pdf) | 2023 | PARAMBIKULAM TIGER RESERVE ... this area is home to large carnivores including the leopard, wild dog and sloth bear |  |
| dhole | periyar | threatened | likely | 3 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | Dhole signs were observed in most areas of the landscape ... The only gaps in their distribution were observed between ... Anamalai-Parambikulam an... |  |
| dhole | wayanad | threatened | not found | 4 | None | - | Only blurred iNaturalist records. No report I opened names dholes in Wayanad. |  |
| gaur | chinnar | threatened | not found | - | None | - | No report or paper opened names gaur here. |  |
| gaur | eravikulam | threatened | not found | - | None | - | No report or paper opened names gaur here. |  |
| gaur | parambikulam | threatened | not found | - | None | - | No report or paper opened names gaur here. |  |
| gaur | periyar | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_mammal_data.csv: "KE","PERIYAR",28/03/2006,11,"GAUR",5 |  |
| gaur | wayanad | threatened | not found | 4 | None | - | No report or paper opened names gaur here. Only blurred iNaturalist records. |  |
| great-hornbill | parambikulam | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_bird_adlib.csv: "KE","PARAMBIKULAM",2006-02-20,0,"GPH" (GPH = Great Hornbill) |  |
| great-hornbill | periyar | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_bird_data.csv: "KE","PERIYAR",26/03/2006,10,"GPH",100 |  |
| great-hornbill | thattekad | threatened | not found | - | None | - | No source opened names it at Thattekad. |  |
| great-hornbill | vazhachal-athirappilly | threatened | confirmed | 1 | [Vazhachal bird survey 2026](https://zenodo.org/records/18820983) | 2026 | The data confirms the region as a vital "Hornbill Stronghold," with over 33 individual Great Hornbill observations across 23 transects. |  |
| indian-star-tortoise | chinnar | threatened | not found | - | None | - | A 2017 paper on star tortoise feeding in Chinnar exists (rroij.com), but that host is blocked here, so it was not opened. |  |
| king-cobra | parambikulam | threatened | not found | - | None | - | No park-level source found under either name (Ophiophagus hannah or O. kaalinga). |  |
| king-cobra | silent-valley | threatened | not found | - | None | - | No park-level source found under either name (Ophiophagus hannah or O. kaalinga). |  |
| leopard | parambikulam | threatened | confirmed | 1 | [NTCA leopard status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/Leopard_status_2022_ISBN_corrected_1.pdf) | 2024 | Kerala / Parambikulam / Leopards within Tiger Reserve 137 (3) / Leopards utilising Tiger Reserve 209 (12) |  |
| leopard | periyar | threatened | confirmed | 1 | [NTCA leopard status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/Leopard_status_2022_ISBN_corrected_1.pdf) | 2024 | Kerala / Periyar / Leopards within Tiger Reserve 89 (9) / Leopards utilising Tiger Reserve 147 (19) |  |
| leopard | wayanad | threatened | likely | 3 | [NTCA leopard status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/Leopard_status_2022_ISBN_corrected_1.pdf) | 2024 | Table IV.1: Kerala / Wayanad Landscape / 281 camera points / 43 leopards (Mt+1) |  |
| lion-tailed-macaque | parambikulam | threatened | not found | - | None | - | No source opened names this macaque in Parambikulam. |  |
| lion-tailed-macaque | periyar | threatened | not found | 4 | None | - | One blurred iNaturalist record only. |  |
| lion-tailed-macaque | silent-valley | threatened | not found | - | None | - | Park studies exist (Indian Forester 1998; Biological Conservation 1984) but no open copy could be opened. All Kerala iNaturalist records are blurred. |  |
| malabar-grey-hornbill | aralam | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_bird_data.csv: "KE","ARALAM",24/05/2006,16,"MGH",50 |  |
| malabar-grey-hornbill | parambikulam | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=5538&place_id=210505&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 10 research-grade records since 2016; 10 with true coordinates, from 9 observers |  |
| malabar-grey-hornbill | periyar | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=5538&place_id=190814&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 10 research-grade records since 2016; 10 with true coordinates, from 10 observers |  |
| malabar-grey-hornbill | silent-valley | threatened | not found | 4 | None | - | One iNaturalist record only. |  |
| malabar-grey-hornbill | thattekad | threatened | confirmed | 2 | [iNaturalist API](https://api.inaturalist.org/v1/observations?taxon_id=5538&place_id=210454&quality_grade=research&per_page=200&d1=2016-01-01) | 2026 | 95 research-grade records since 2016; 95 with true coordinates, from 46 observers |  |
| malabar-grey-hornbill | vazhachal-athirappilly | threatened | confirmed | 1 | [Vazhachal bird survey 2026](https://zenodo.org/records/18820983) | 2026 | Most significantly, the teams recorded active nesting for the Great Hornbill, Malabar Pied Hornbill, and Malabar Grey Hornbill. |  |
| mugger-crocodile | chinnar | threatened | not found | - | None | - | No source opened. iNaturalist has no place for Chinnar. |  |
| mugger-crocodile | parambikulam | threatened | not found | - | None | - | No source opened. |  |
| nilgiri-langur | eravikulam | threatened | not found | - | None | - | No source opened names this langur in Eravikulam. |  |
| nilgiri-langur | parambikulam | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_mammal_data.csv: "KE","PARAMBIKULAM",31/03/2006,12,"NL LANGUR",100 |  |
| nilgiri-langur | periyar | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_mammal_data.csv: "KE","PERIYAR",26/03/2006,10,"NL LANGUR",20 |  |
| nilgiri-langur | silent-valley | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_mammal_data.csv: "KE","SILENT VALLEY",21/05/2006,14,"NL LANGUR",30 |  |
| nilgiri-langur | vazhachal-athirappilly | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_mammal_data.csv: "KE","VAZHACHAL",09/02/2006,1,"NL LANGUR",50 |  |
| nilgiri-tahr | eravikulam | threatened | confirmed | 1 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | ERAVIKULAM NATIONAL PARK ... The park is stronghold for Nilgiri tahrs. |  |
| sambar | parambikulam | threatened | confirmed | 1 | [NTCA MEE 2023](https://ntca.gov.in/assets/uploads/Reports/MEE/MEE_TR_Report_2023.pdf) | 2023 | PARAMBIKULAM TIGER RESERVE ... It is also home to elephants and other herbivores, such as the spotted deer and sambar. |  |
| sambar | periyar | threatened | not found | 4 | None | - | Only blurred iNaturalist records. |  |
| sambar | wayanad | threatened | likely | 3 | [NCF hornbill survey data 2006](https://zenodo.org/records/3965815) | 2006 | hbs_mammal_data.csv: "KE","WAYANAD",23/05/2006,15,"SAMBAR",100 |  |
| sloth-bear | parambikulam | threatened | confirmed | 1 | [NTCA MEE 2023](https://ntca.gov.in/assets/uploads/Reports/MEE/MEE_TR_Report_2023.pdf) | 2023 | PARAMBIKULAM TIGER RESERVE ... this area is home to large carnivores including the leopard, wild dog and sloth bear |  |
| sloth-bear | periyar | threatened | likely | 3 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | The distribution of sloth bears was found in five main population blocks, including ... Nagarhole-Mudumalai-Wayanad-BRT Hills-Cauvery Wildlife Sanc... |  |
| sloth-bear | wayanad | threatened | likely | 3 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | The distribution of sloth bears was found in five main population blocks, including ... Nagarhole-Mudumalai-Wayanad-BRT Hills-Cauvery Wildlife Sanc... |  |
| smooth-coated-otter | periyar | threatened | likely | 3 | [JoTT 2016, Parambikulam small carnivores](https://threatenedtaxa.org/index.php/JoTT/article/download/2311/3769) | 2016 | Anoop & Hussain (2004, 2005) studied the ecology of the Smooth-coated Otter in Periyar Tiger Reserve |  |
| bengal-tiger | eravikulam | other-park | confirmed | 1 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | ERAVIKULAM NATIONAL PARK ... Total of 41 tiger images were obtained from which 4 tiger individuals were identified |  |
| bengal-tiger | silent-valley | other-park | likely | 3 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | SILENT VALLEY LANDSCAPE ... Total of 99 tiger images were obtained from which 10 tiger individuals were identified |  |
| bengal-tiger | thattekad | other-park | not found | - | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | THATTEKAD BIRD SANCTUARY ... no tiger photographs were obtained with an effort of 314 trap-nights |  |
| bengal-tiger | vazhachal-athirappilly | other-park | confirmed | 1 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | VAZHACHAL FOREST DIVISION ... Total of 7 tiger images were obtained from which 1 tiger individual was identified |  |
| leopard | eravikulam | other-park | confirmed | 1 | [NTCA leopard status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/Leopard_status_2022_ISBN_corrected_1.pdf) | 2024 | Table IV.1: Kerala / Eravikulam NP / 28 camera points / 1 leopard (Mt+1) |  |
| leopard | silent-valley | other-park | likely | 3 | [NTCA leopard status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/Leopard_status_2022_ISBN_corrected_1.pdf) | 2024 | Table IV.1: Kerala / Silent Valley Landscape / 86 camera points / 12 leopards (Mt+1) |  |
| leopard | vazhachal-athirappilly | other-park | confirmed | 1 | [NTCA leopard status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/Leopard_status_2022_ISBN_corrected_1.pdf) | 2024 | Table IV.1: Kerala / Vazhachal / 19 camera points / 2 leopards (Mt+1) |  |
| sloth-bear | peechi-vazhani | other-park | likely | 3 | [NTCA tiger status 2022](https://ntca.gov.in/assets/uploads/Reports/AITM/status_of_tiger-copredators-2022.pdf) | 2023 | The distribution of sloth bears was found in five main population blocks, including ... Nagarhole-Mudumalai-Wayanad-BRT Hills-Cauvery Wildlife Sanc... |  |
| smooth-coated-otter | parambikulam | other-park | confirmed | 1 | [JoTT 2016, Parambikulam small carnivores](https://threatenedtaxa.org/index.php/JoTT/article/download/2311/3769) | 2016 | Parambikulam Tiger Reserve ... The small carnivores reported were ... Smooth-coated Otter Lutrogale perspicillata |  |
| black-crowned-night-heron | kumarakom | extra | confirmed | 1 | [JoTT 2011, Kuttanad birds](https://threatenedtaxa.org/index.php/JoTT/article/download/675/1188) | 2011 | the Kumarakom heronry clear pure stands of Phragmites karka, where Black-crowned Night-Heron Nycticorax nycticorax ... nests |  |
| malabar-pied-hornbill | vazhachal-athirappilly | extra | confirmed | 1 | [Vazhachal bird survey 2026](https://zenodo.org/records/18820983) | 2026 | Most significantly, the teams recorded active nesting for the Great Hornbill, Malabar Pied Hornbill, and Malabar Grey Hornbill. |  |
| oriental-darter | kumarakom | extra | confirmed | 1 | [JoTT 2011, Kuttanad birds](https://threatenedtaxa.org/index.php/JoTT/article/download/675/1188) | 2011 | Kumarakom heronry holds 8% of the biogeographical population of the Near Threatened Oriental Darter. |  |

## 5. Seeing it in practice

What the sources I opened say about how a visitor can see or learn about six hard-to-see threatened animals. Where they say nothing, this says so. Times and services here are not confirmed for today; the Kerala Forest Department site, which would list them, could not be reached.

**Purple frog** (no park among our 16)

- It lives underground. "Metamorphs dig directly into the soil and lead a secretive life underground." Adults "emerge with the onset of the rainy season to breed in mountain streams" (Senevirathne et al. 2016, PLoS ONE, CC BY, https://www.ebi.ac.uk/europepmc/webservices/rest/PMC4814056/fullTextXML).
- "Calling and breeding activity take place during pre-monsoon rains", in April and May before the monsoon (Thomas et al. 2014, PLoS ONE, https://www.ebi.ac.uk/europepmc/webservices/rest/PMC3917828/fullTextXML). The study site was outside a park, near Idukki Wildlife Sanctuary.
- Tadpoles cling to rocks in fast streams and were collected "during the monsoon season, between April and September" (Senevirathne et al. 2016).
- Honest expectation: a visitor will almost certainly not see an adult. The most a visitor can hope for is to hear the call on a rainy night in April or May in the right hills, which no park among our 16 is known to offer. I found no published guided programme or interpretation centre for it. The site should say so plainly and point to the call recording and the papers instead of a park.

**Nilgiri tahr** (Eravikulam, confirmed)

- "The park is stronghold for Nilgiri tahrs. Due to proximity of the park to Munnar, there is an increased tourist influx in the area leading to disturbance" (NTCA tiger status 2022, Eravikulam chapter). This confirms visitors do reach the tahr here; the visitor zone, bus and closed months still need the forest department's own page.

**Tiger** (Periyar and Parambikulam, confirmed)

- Densities are low: 1.43 tigers per 100 square kilometres in Periyar and 2.29 in Parambikulam (NTCA 2023). A visitor should expect signs, not sightings.
- Parambikulam has "no tourism in the core area", and "Local communities are getting their livelihood through eco-tourism and other management activities of the reserve" (NTCA MEE 2023). Visits there run through the reserve's eco-tourism with local eco-development committees, not on one's own.

**Great hornbill** (Vazhachal, confirmed)

- The February 2026 survey counted "over 33 individual Great Hornbill observations across 23 transects" and "recorded active nesting" for great, Malabar pied and Malabar grey hornbills. It credits Kadar watchers, whose "traditional ecological knowledge was indispensable for navigating deep interior forests and identifying nesting sites" (Vazhachal bird survey 2026, https://zenodo.org/records/18820983).
- A fair chance from the road and riverside in the dry months is plausible, but the report does not describe visitor access. Riskier ways (forest trails) go last, with a risk note.

**Smooth-coated otter** (Parambikulam, confirmed; Periyar, likely)

- In Parambikulam it was recorded 6 times in a study with 1,350 camera-trap nights and 586 km of day and night transects (JoTT 2016). It is there, but rarely seen; the reservoirs and rivers are where it was recorded.

**Lion-tailed macaque** (no park confirmed)

- I found no open source on where or how visitors see it in our parks. All 102 Kerala iNaturalist records are blurred. Leave its "how to see" text as draft until the forest department or a park study can be read.

## 6. Could not read

Each line: the host, what happened, and the page I wanted. I did not retry any of these.

| Host | What happened | Page or file wanted | Why it matters |
| --- | --- | --- | --- |
| forest.kerala.gov.in | Connection reset | https://forest.kerala.gov.in/ (park pages, management plans, Nilgiri tahr census, bird surveys, visitor services) | The best single source for every park, and for visitor services |
| www.iucnredlist.org | 403 | https://www.iucnredlist.org/ and its terms of use | Terms for quoting and storing; categories and trends |
| indiabiodiversity.org | 403 | https://indiabiodiversity.org/ (checklists by protected area) | Possible park checklists |
| www.biodiversitylibrary.org | 403 | "A review of the birds of Thattakad Bird Sanctuary, Kerala" (1996), https://www.biodiversitylibrary.org/part/156111 | Thattekad bird list |
| www.inaturalist.org | 403 (browser check) | https://www.inaturalist.org/pages/help (geoprivacy rules) | To confirm when blurred records are added to a place |
| amphibiaweb.org | Human check page | https://amphibiaweb.org/cgi/amphib_query?where-genus=Nasikabatrachus&where-species=sahyadrensis | Purple frog account |
| ebird.org | Bot check page, then proxy 403 | https://ebird.org/hotspot/L1034063 (any hotspot page) and https://ebird.org/terms-of-use | Bird lists for Kumarakom, Kadalundi, Mangalavanam, Chulannur, Thattekad; would settle most of the 16 small-sanctuary links |
| en.wikipedia.org | 429 on the first search | https://en.wikipedia.org/w/api.php search for "Nasikabatrachus" | Pointers only; low loss |
| zoosprint.org | Not on the allowed list (refused here) | "Fauna of Protected Areas - 20: Amphibians in protected areas of Kerala" (2005), https://zoosprint.org/index.php/zpj/article/view/6401/ ; "Status and distribution of Nilgiri Tahr in Kerala" (2006), DOI 10.11609/jott.zpj.1517.2379-85 | Amphibians by protected area, including the purple frog and Indian bullfrog |
| recordsofzsi.com | Not on the allowed list (refused here) | "Zoogeography of Nasikabatrachus sahyadrensis" (2007), https://recordsofzsi.com/index.php/zsoi/article/download/159116/109820 | Purple frog localities, possibly in our parks |
| Not attempted: host not on the allowed list | Not attempted | www.currentscience.ac.in (Radhakrishnan et al. 2007, purple frog range extensions; Kerala Bird Atlas paper, vol. 122 issue 3) · www.cornous.com/downloadpdf/284 (Kadar knowledge of hornbills and purple frog, 2025) · www.rroij.com (star tortoise in Chinnar, 2017) · www.protectedplanet.net (park boundaries, to replace the radius) · archive.org/details/an-atlas-of-birds-of-kerala-2021 · eprints.iisc.ac.in/1499 (elephants of Periyar, 1998) · indianbirds.in (Mudappa and Raman 2009, hornbill survey paper) · europeanjournaloftaxonomy.eu (king cobra revision, 2024) | Worth asking for: forest.kerala.gov.in, ebird.org, www.protectedplanet.net, zoosprint.org, recordsofzsi.com, www.currentscience.ac.in |

## 7. Files

- `data/evidence/park-evidence.json`: one entry per link examined (93), with animal, park, verdict, tier, source title, URL, year, quote, date checked, link type, notes and any other sources.
- Scratch copies of every downloaded file sit outside the repo and are not needed by the build.
