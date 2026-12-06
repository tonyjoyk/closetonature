# E1: eBird checklist counts as park evidence

Build report, 6 December 2026. eBird counts now join the evidence ladder for birds in both states.

## For decision

### Summary

- **What:** a fetch step (`scripts/fetch/ebird.mjs`) counts, for each park, how many of the most recent checklists at the park's own eBird hotspots include each curated bird. The ladder uses these counts as a community source. The panel words it like this: "Recorded here. On 39 of the 68 most recent eBird checklists at the park's hotspots, by 26 observers, 2019 to 2026."
- **Effect:** Kerala goes from 33 to 148 confirmed park links (90 were "probably here", 25 had no source). Goa goes from 34 to 48 confirmed. Thattekad's birds go from 1 confirmed of 38 to 28 of 38.
- **Rule:** tier 2 (confirms alone) is 5 or more sampled checklists from 3 or more observers in 10 years. Tier 3 is anything less. eBird, iNaturalist and GBIF count once together. eBird never adds a park to an animal.
- **Network:** 506 requests to `api.ebird.org` (Kerala 320, Goa 186). 17 answers were HTTP 429, and each succeeded on its one retry after 60 seconds. No run stopped and no key is stored. Twelve parks kept their imported counts, which saved about 500 requests.
- **Biggest risk:** for some parks the sample is narrow. The 40 most recent checklists cover only two weeks at Thattekad, three weeks at Periyar and one day at Aralam (40 checklists on 15 March 2026, 7 observers). Seasonal birds can be missed, and one busy day can confirm a bird.

### Calls I made (owner may change)

| Call | What I did | Why | Owner's call |
| --- | --- | --- | --- |
| Exact hotspot picks | An `ebird_hotspots` entry that is a hotspot id (`L2955671`) matches that hotspot only. Kumarakom uses `L2955671` ("Kumarakom", 0.59 km), "Vembanad Wetlands--KTDC" (0.84 km) and "Kumarakom Bird Sanctuary" (1.4 km) | "Kumarakom" as a name fragment also matches village hotspots. The one field had to hold both forms | |
| Kumarakom's third hotspot | Kept "Kumarakom Bird Sanctuary" at 1.4 km, a little beyond the brief's "about 1 km" | It carries the sanctuary's own name and lies inside the 3 km limit | |
| "Outside ..." hotspots | Names that start with "Outside" are left out, as are "Tamil Nadu side" and "Karnataka side" | "Outside Bondla Wildlife Sanctuary" carries the park's name | |
| At most 4 hotspots per park | Chosen by all-time species count | Same as the scratch run. It keeps requests down | |
| No all-time species lists | The step no longer asks for each hotspot's all-time list | The ladder does not use it, so it would only cost requests | |
| Subspecies count for the species | A checklist entry for a subspecies group or form counts for its species (eBird `reportAs`) | Otherwise a subspecies report would be missed | |
| Imported counts kept as read | Eravikulam (120 checklists), Chulannur (68) and Idukki (51) keep their scratch sample until the counts are 30 days old. All other parks read 40 or fewer | The brief's rule to spare the API. The panel line states each park's own number | |
| eBird before GBIF | When eBird and GBIF are each a lone supporting source, or both could be the second source with a report, eBird is named first | eBird is the park's own hotspots; GBIF is a radius | |
| Best chance counts eBird checklists | `bestPark` treats the checklist count as the record count. In Goa, 5 birds' best park moves from Bhagwan Mahaveer (a paper, no count) to Bondla or Salim Ali (eBird counts) | The brief's rule. A confirmed park with a count beats one with none | |
| Refresh runner | `ebird` is a step that runs only when named (`--steps ebird`), not part of "all" | The workflow has no key, so the step would fail there | |

### Open questions

- **Sample shape:** should the 40 checklists be spread over a year (for example, the most recent 40 across 12 months) rather than taken as the most recent 40? This would stop one survey day or one busy fortnight from deciding.
- **Suggestions:** the reports list birds counted at parks their record does not list. Kerala has 246 pairs (132 at tier 2), Goa 27 (18 at tier 2). Who reviews them, and should eBird be allowed to suggest parks that a person then adds?
- **Workflow key:** the "Refresh data" workflow would need an eBird API key as a repository secret, and the script would need to send it in the `X-eBirdApiToken` header when the variable is set. Is the owner happy to add the key in GitHub?
- **How we score** still says "We opened every source on 5 Dec 2026". The eBird line gives its own date, but should that sentence change?

--- Below this line: build details for the coding agent ---

## 1. What was built

- `scripts/fetch/ebird.mjs`: a fetch step in the house pattern: `--state`, `--only` (park slugs), the shared HTTP client and User-Agent, schema check, a build check before writing, and `--import` for the one-off conversion.
  - Each park writes its snapshot to `<root>/data/sources/ebird-evidence.json` and its report to `ebird-report.json`.
  - One request at a time, at least 5 s apart (`EBIRD_GAP_MS`). The client has `retries: 0`.
  - On 401, 403 or 429 the step waits 60 s and tries once more. A second refusal throws `RefusedError`, exits with code 3 and writes nothing.
  - A 404 gives an empty result. A network loss stops the step and keeps the snapshot.
  - Reuse: a park keeps its counts, with no checklist request, when its chosen hotspot ids match the previous snapshot and its `read_on` is under 30 days old. The run still fills in the hotspot positions.
  - Observer names are counted in memory and never written. Checklist ids are used only to read the checklist.
- **Schema** (`scripts/data/schema.mjs`):
  - `EBIRD` constants and the `LADDER.ebirdTier2*` constants.
  - `EbirdEvidence`: per park `read_on`, `hotspots` (id, name, lat, lon, km, species_all_time), `checklists`, `observers`, `from`, `to`, and `birds` (checklists, observers, latest). It is strict, and a bird can never be on more checklists than its park has.
  - `CuratedPark.ebird_hotspots`, an optional plain field.
  - `LinkSource.kind` gains `ebird`, with optional `sampled` and `until`.
- **Ladder** (`scripts/data/evidence-ladder.mjs`): `ebirdSource()` and `parkLinkStatus({ ..., ebird })`.
  - eBird is in group `community`, so it counts once with iNaturalist and GBIF.
  - For a lone supporting source the order is report or paper first, then community, then eBird, then GBIF.
- **Build** (`scripts/data/build-data.mjs`) reads `ebird-evidence.json`. It uses the counts only for the author's parks, lists eBird in `version.sources`, and adds an eBird row to `evidence_sources` (publisher Cornell Lab of Ornithology, link https://ebird.org). The data version includes the snapshot only when one exists, so the fixture fingerprints hold.
- **On screen** (`src/copy/panel.ts` `places.ebird*`, `src/components/panel/Sections.tsx`):
  - Confirmed alone: "Recorded here. On N of the M most recent eBird checklists at the park's hotspots, by K observers, Y1 to Y2."
  - Likely: "Probably here, not confirmed yet. Based on one source only: on N of the M ...".
  - Confirmed together with another source: "Recorded on N of the M ..., and listed in X, 2011."
  - "eBird" links to `https://ebird.org/hotspot/<first hotspot>` in a new tab, with the usual screen-reader words. The line names no checklist, no observer and no place finer than the park.
- **Sources page** gives one line per state: what we took, the date read and eBird's credit line (`data-testid="ebird-credit"`). There is also an eBird row in each state's evidence table.
- **How we score** (`#ebird`) explains the rule in plain words, including the independence rule. The first label row now reads "Listed in a source, Recorded on a source, or Recorded here".
- **`NOTICE.md`** has an eBird section with the credit line.
- `scripts/fetch/refresh.mjs` adds `ebird` to `ALL_STEPS`; it runs only when named. `scripts/fetch/summary.mjs` adds an "eBird evidence" section when the report exists.
- **Park files** (both states) carry `ebird_hotspots`.

## 2. Hotspots chosen for each park (distance from the park's point)

The limit is the larger of the park radius and 3 km. Positions come from the run of 6 Dec 2026.

**Kerala** (limit in brackets)

| Park | Action | Hotspots |
| --- | --- | --- |
| aralam (10) | read again | Aralam WLS 8.4 · Aralam WLS--Chavachi 8.65 · Aralam WLS--Valayanchal 7.05 · Aralam WLS--Ambalappara 8.2 |
| chinnar (10) | kept | Chinnar WLS--General Area 4.11 · Chinnar WLS--Chinnar 7.56 · Chinnar WLS--Thoovanam Viewpoint 0.86 · Chinnar WLS--Karimutty 1.8 (left out: "Tamil Nadu side" 8.42; "Chinnar--Anamalai Tiger Reserve" 10.28) |
| chulannur (3) | kept | Chulanur Peafowl Sanctuary (Entrance) 0.04 · Chulannur 2.58 |
| eravikulam (10) | kept | Eravikulam NP--Rajamala 7.89 · --General Area 7.92 · --Parking 7.58 · --Checkpost 7.4 |
| idukki (10) | kept | Idukki WLS--Vakavanam 6.53 · --Kizhukanam 3.01 · --Vellakkamaly 0.84 · --Chambakassery thodu 4.11 |
| kadalundi (3) | kept | Kadalundy Estuary (Kadalundi Bird Sanctuary) 0.51 · Kadalundi Bird Sanctuary-Kozhikode 0.01 |
| kumarakom (3) | read (new) | Vembanad Wetlands--KTDC 0.84 · Kumarakom 0.59 · Kumarakom Bird Sanctuary 1.4 |
| mangalavanam (3) | kept | Mangalavanam Bird Sanctuary 0.07 |
| neyyar (10) | kept | Neyyar WLS--Kappukadu 5.04 · --Kombai 1.26 · --Aananirathy 0.56 · --Nariyappu 2.31 |
| parambikulam (14) | read again | Parambikulam Tiger Reserve--General Area 7.45 · --Parambikulam 6.3 · - HQ-Anappadi 13.29 · --Thunakkadavu 9.81 (left out: --Anapaddy 14.1) |
| peechi-vazhani (10) | read again | Peechi WLS--Vellikkayam 9.75 · --Mampara 4.05 · --Karadipara 6.02 · Peechi-Vazhani WLS -- General Area 7.66 |
| periyar (17) | kept | Periyar Tiger Reserve--General Area 0.75 · --Boat Landing 0.13 · --Thekkady 0.17 · --Green Walk 2.8 |
| shendurney (10) | read again | Shendurney WLS--General Area 8.99 · Shendurny Wildlife Sanctuary--Pandimotta 8.73 · Shendurney WLS--Umayar 8.56 |
| silent-valley (10) | read again | Silent Valley National Park 4.96 · NP--Sairandhry 4.75 · NP--Neelikkal 6.57 · NP--Panthamthode towrds Mukkali 5.73 (left out: Mukkali gate 10.9) |
| thattekad (10) | kept | Thattekkad Bird Sanctuary--General Area 0.88 · Thattekad Bird Sanctuary--Urulanthanni 8.17 · Thattekad bird sanctuary 0.77 · Thattekkad Bird Sanctuary--Kolumba 3.48 |
| vazhachal-athirappilly (10) | read again | Vazhachal Forest Division--Athirapilly 4.22 · --Vazhachal 2.18 · Vazhachal Waterfalls 1.65 · Vazhachal Forest Division--Karanthodu 6.91 |
| wayanad (15) | kept | Wayanad WLS--Muthanga 2.93 · --Kuppadi 13.26 · --Kallumukku 5.55 · --Mangalamkunnu 1.8 (left out: Towards Thenkuzhi 15.35) |

**Goa**

| Park | Action | Hotspots |
| --- | --- | --- |
| bhagwan-mahaveer-mollem (8.8) | read again | Bhagwan Mahaveer WLS & Mollem NP (IBA) 3.78 · Bhagwan Mahaveer WLS and NP(IBA) 1.54 · Biodiversity park--Mollem National Park 6.63 (left out: Dudhsagar Waterfalls 8.88) |
| bondla (3) | read again | Bondla Wildlife Sanctuary 1.85 · Bondla Wildlife Sanctuary- Tourist Dormitory 1.27 ("Outside Bondla Wildlife Sanctuary" dropped) |
| cotigao (5.3) | read again | Cotigao Wildlife Sanctuary (IBA) 0.02 · Cotigao WLS (IBA)--Bela Lake 5.04 · --Tree Top Rooad 4.35 · --Tulshimol 2.46 |
| mhadei (8.2) | read again | Mhadei Wildlife Sanctuary (IBA) 6.32 · Mhadei WLS- Chorla Ghat Section (IBA) 7.9 · --Kuntal-Krishnapur Trail 6.52 · --Satre Road 5.24 (left out: MHADEI BIO REGION 9.96, Satrem 8.38) |
| netravali (8.2) | kept | Netravali WLS 1.24 · Netravali WLS(IBA)--Verle-Saljini Road 7.3 · --Savri Waterfall 6.26 · Netravali Bubbling Lake 5.3 |
| salim-ali (3) | kept | Salim Ali Bird Sanctuary,Chorao 0.37 |

"Kept" means the same hotspot ids as the imported scratch snapshot, under 30 days old, so the counts were kept with no checklist request. The full list of hotspots left out, with reasons, is in each `ebird-report.json` (`parks.<park>.left_out`).

## 3. Link counts by status

| State | Before (confirmed / likely / no source) | After | Likely to confirmed | No source to confirmed | No source to likely |
| --- | --- | --- | --- | --- | --- |
| Kerala | 33 / 220 / 94 | 148 / 140 / 59 | 90 | 25 | 10 |
| Goa | 34 / 34 / 22 | 48 / 26 / 16 | 9 | 5 | 1 |

- Links that rest on eBird: Kerala 117 confirmed and 36 likely; Goa 14 confirmed and 1 likely.
- No link went down a step.
- Thattekad's birds: 1 confirmed, 36 likely and 1 with no source before; 28 confirmed, 9 likely and 1 with no source after.
- **Kumarakom:** the purple heron is confirmed by eBird (11 of 40 checklists, 10 observers). The night heron and the darter stay confirmed by the 2011 paper, because tier 1 decides first. eBird has the night heron on 5 checklists and the darter on 12. The Bengal monitor and the Indian bullfrog are not birds, so they are unchanged.
- **Chulannur:** the peafowl is confirmed, on 39 of 68 checklists by 26 observers, 2019 to 2026. It is the peafowl's best park.

## 4. Best chance: the 13 animals of 6 Dec, now

| Animal | 6 Dec | Now |
| --- | --- | --- |
| Indian peafowl | Parambikulam (likely) | **Chulannur (confirmed, 39 of 68 checklists)** |
| Crested serpent eagle | Thattekad (likely) | Periyar (confirmed) |
| Grey junglefowl | Thattekad (likely) | Periyar (confirmed) |
| Purple heron | Thattekad (likely) | Kumarakom (confirmed) |
| Black-crowned night heron | Kumarakom (confirmed) | unchanged |
| Bengal monitor, gaur, Indian bullfrog, lion-tailed macaque, Malabar gliding frog | as on 6 Dec (likely) | unchanged (not birds) |
| Nilgiri langur, sambar, smooth-coated otter | Parambikulam (confirmed) | unchanged |

Other best parks that changed:

- Kerala: Malabar parakeet, Malabar trogon, Sri Lanka frogmouth and white-bellied treepie are still at Thattekad, now confirmed. The Malabar whistling thrush is at Periyar, now confirmed. The whimbrel goes from "No best park yet" to Kadalundi (likely).
- Goa: the flame-throated bulbul, Malabar grey hornbill and Malabar trogon move from Bhagwan Mahaveer to Bondla. The lesser whistling duck and the oriental darter move from Bhagwan Mahaveer to Salim Ali.

## 5. Birds that stayed unconfirmed, and why

These birds are on none of the sampled checklists at the park's hotspots:

- Kerala: crested honey buzzard at Idukki, Indian peafowl at Peechi-Vazhani, jungle owlet at Wayanad, Malabar pied hornbill at Aralam, Parambikulam and Thattekad, oriental darter and purple heron at Mangalavanam.
- Goa: great hornbill at Mhadei and Netravali, white-bellied sea eagle at Salim Ali.

Kerala's 36 eBird-likely links are tier 3. The bird is on 1 to 4 checklists, or comes from fewer than 3 observers: for example the common kingfisher at Periyar (9 of 40, 2 observers), the purple heron at Kadalundi (9 of 40, 2 observers) and the whimbrel at Kadalundi (3 of 40, 1 observer). Goa's one eBird-likely link is the Malayan night heron at Netravali (1 of 40).

Several of these are probably sampling gaps, not absences. Thattekad's 40 checklists span two weeks, which is a reason for the sample question above.

## 6. Unmatched birds

- None. Kerala matched 41 of 41 birds and Goa 14 of 14.
- The white-bellied sea eagle (unmatched in the scratch run, because eBird uses a newer scientific name) now matches by English name ("White-bellied Sea-Eagle").
- The Malabar grey hornbill matches by scientific name, since eBird spells it "Gray".

## 7. Requests and refusals

- **Scratch run (the coordinator's, before this step):** 947 requests. Its snapshot was imported with no request.
  - Kumarakom was left out of the import, because its scratch hotspots were village ones.
  - Hotspot positions were left empty in the import; this run filled them in.
- **This step:** 506 requests to `api.ebird.org`, one at a time, at least 5 s apart, with the User-Agent `CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)` and no key header.
  - Kerala: 320 requests. Seven parks were read again, mostly because the distance limit changed their hotspot set. Ten kept their counts.
  - Goa: 186 requests. Four parks read again, two kept.
- **Refusals:** 17 answers were HTTP 429 (Kerala 11, Goa 6). Each succeeded on its single retry after 60 s. There were no 401 or 403 answers, and no run stopped.
- **One other request:** `npx esbuild` fetched esbuild from the npm registry once, for a scratch helper that runs `bestPark` from the command line. It is not in the repo.

## 8. Tests

- `npm run check` passes: data, copy, external, types, and 261 unit tests in 17 files. `npm run build` and `npm run check:size` pass.
- Playwright, all projects and both states: 230 passed, 2 skipped. The skips were there before this step.
- New unit tests:
  - `tests/unit/fetch-ebird.test.ts` (20), on fixtures with no network: taxonomy matching by scientific and English name, subspecies, hotspot choice (aliases, ids, the 3 km and radius limit, other states' sides and "Outside", at most 4), reuse, 10-year and 40-checklist limits, counting with no names kept, suggestions, pacing of 5 s or more, no key header, one 60 s retry, stopping on a second refusal, a run that reuses and a run that reads again, the import, and the runner and summary.
  - `tests/unit/evidence-ladder.test.ts` (+9): tier 2 and 3 thresholds, the all-time list not counting, the 10-year limit, the independence rule (tier 3 eBird with GBIF or iNaturalist stays likely; tier 2 confirms alone), the order against reports and GBIF, and tier 1 deciding first.
  - `tests/unit/data-build.test.ts` (+3): listed parks only, eBird with GBIF counted once, and the schema rejecting impossible counts and extra fields.
  - `tests/unit/scores.test.ts` (+1): `bestPark` ranks eBird checklists beside GBIF records, including the peafowl case.
- New browser tests:
  - `tests/e2e/panel.spec.ts` (+2): the confirmed eBird line in full, with a hotspot link in a new tab; the likely eBird line.
  - `tests/e2e/pages.spec.ts` (+2): the eBird credit per state, and the rule on How we score.
- **Visual baselines:** no baseline changed. All 19 visual tests pass against the old baselines, because none of the snapshotted screens shows a park line that changed.

## 9. Snapshots and files changed

- New: `data/sources/ebird-evidence.json`, `data/sources/ebird-report.json`, `states/goa/data/sources/ebird-evidence.json`, `states/goa/data/sources/ebird-report.json`. They were first imported (commit "imported from the scratch run") and then refreshed by the real run.
- Park files: `ebird_hotspots` only, 17 in Kerala and 6 in Goa.
- Screenshots: `docs/research/2026-12-05-launch-review/reports/screens/e1-peafowl-where.png`, `e1-thattekad-birds.png` and `e1-goa-bird.png` (the Malayan night heron: a paper for Mollem and an eBird "probably" for Netravali).

## 10. What the data-refresh workflow would need

- An eBird API key stored as a repository secret, for example `EBIRD_API_KEY`.
- A small change to `scripts/fetch/ebird.mjs`: send `X-eBirdApiToken` from that variable when it is set. In the sandbox, where the proxy adds the key, it would stay unset. The key must never be printed or written to a file.
- Running the step: `--steps ebird` in the workflow input, or `"ebird"` in `data/refresh-request.json`. It is not part of "all".
- Patience: a full run of both states with nothing to reuse is about 1,000 requests. At 5 s apart, plus 60 s per 429, that is roughly 1.5 to 2 hours. Monthly reuse cuts this to about 25 requests when no park's hotspots change.
- `.github/workflows/` was not changed.
