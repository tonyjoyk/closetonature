---
title: "Close to Nature: launch review before the demo build"
status: draft
created: 2026-12-05
author: Technical and design lead (Fable 5.2), planning run, no app code written
sources:
  - CLAUDE.md, docs/README.md, docs/standards/decision-first-docs.md
  - docs/research/2026-12-04-mvp-audit/ (README, ux-audit, product-audit, architecture-audit)
  - docs/design/README.md and final screens S01 to S18 (PNG previews viewed at 1x: S01, S02, S03, S05, S07, S08, S10, S15)
  - docs/design/tools/final.py, final_screens.py (example data)
  - docs/design/branding/ (README, contour-v2, basemaps)
  - docs/research/2026-12-05-character-study/ (plan, fable-plan, README, ADR)
  - docs/design/characters/engine/ and docs/design/characters/roam/data/ as they stood on 5 Dec 2026 (in flight)
  - Network checks run from this sandbox on 5 Dec 2026 (section 8)
---

# Launch review: what stands between today and a live demo

## For decision

A review of everything in the repo against one goal: a demo on GitHub Pages that is usable, honest and fun. It asks for six calls. The build plan is in [build-plan.md](build-plan.md).

### Summary

- **What:** 6 blockers, 17 should-fix items and 7 later items across engineering, usability, accessibility, data, licences, performance and the characters. No app code exists yet.
- **For whom:** You settle the calls below. The coordinator then dispatches the build tasks.
- **Why now:** Three of the blockers (public repo, licence file, data honesty) must be settled before any code is written or the repo is made public.
- **Scope:** Kerala demo on desktop. Review and plan only.
- **Biggest risk:** Data. There is no real data yet, and almost every data source is blocked from the build sandbox. Facts written by a model must show as drafts, never as checked.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 1. Where the demo is hosted | A) Make this repo public, then GitHub Pages · B) Keep private, host on Cloudflare Pages (free, needs your Cloudflare account) · C) Keep private, share a private Claude artifact (smaller map, no flags) | A. It matches OD-1 and costs nothing. It needs fix LR-B1 first. | A (5 Dec) |
| 2. The Kerala outline file is GADM data, which may not be redistributed | A) Replace it and remove it from Git history (a forced push) before going public · B) Start a fresh public repo without the history · C) Ask GADM for permission | A. One forced push, done by the coordinator with your approval. | A (5 Dec) |
| 3. Licence for the project | A) MIT for code, CC BY 4.0 for our text and data · B) Apache 2.0 for code, CC BY 4.0 for the rest · C) Decide later (repo is then not open source) | A. Short, common, and fits the map and photo licences. | A (5 Dec) |
| 4. Facts written by a model, before a person checks them | A) Show them, each marked "Draft, not checked yet", and keep the site out of search engines · B) Hide every unchecked fact · C) Wait for a human check before any demo | A. B leaves an empty site. C stops the demo. | A (5 Dec) |
| 5. Phone visitors | A) S14 as drawn: a note and Copy link only · B) S14 note on top, with the animal's page readable below it (no map) · C) No phone handling | B. A demo link is opened on a phone first. It widens "desktop only" a little, so it needs your word. | B (5 Dec) |
| 6. Approve the final screens with seven changes (LR-S4 to LR-S8, LR-S15, LR-S17) | A) Approve with these changes · B) Approve as drawn · C) Review screen by screen first | A. The changes are small and each fixes a real problem. | A (5 Dec) |

### What changed since last version

- 5 Dec: you took every recommendation.

- First version.

### Open questions

- May the engine keep the code copied from Walking for Nothing under the project licence? (OQ-L1)
- Is the Miro board linked in the README safe to show publicly? (OQ-L2)
- Who checks facts after the demo, and how are checked facts recorded? (OQ-L3)
- Can the sandbox be allowed to reach Wikimedia and GBIF hosts? (OQ-L4)

--- Below this line: build details for the coding agent ---

## 1. How this review was run

- Read every file listed in the frontmatter. Viewed eight final screens, the V1 Full relief S02 screen and the Contour character sheet at 1x.
- Checked the repo state: no `package.json`, no app code, no `LICENSE`, 25 MB of tracked files, one author in Git history (`Claude <noreply@anthropic.com>`).
- Tested which hosts this sandbox can reach (section 8).
- `docs/design/characters/v2/` did not exist yet. `docs/design/characters/roam/` held only its data step. Findings about them are about direction, not finished work.
- Findings without evidence were dropped. Where a claim rests on my memory and could not be checked from here, it says so.

Severity: **Blocker** stops the demo or creates a legal or trust problem. **Should fix** hurts real users in the demo. **Later** is fine to leave for after the demo.

## 2. Blockers

| ID | Area | Finding | Evidence | Why it matters | Fix |
| --- | --- | --- | --- | --- | --- |
| LR-B1 | Licence | The Kerala outline is GADM data. GADM allows non-commercial use but no redistribution. A public repo redistributes it, and so does its Git history. | `docs/ideation/geo/kerala.json` (1.5 MB; properties `ID_0`, `NAME_1`, `ENGTYPE_1` are the GADM schema). Already suspected in `docs/design/branding/basemaps/README.md:40` and `:68`. Read by `docs/ideation/tools/keralamap.py:3`, `docs/design/tools/final.py`, `docs/design/branding/basemaps/build/common.py:19`, `docs/design/branding/contour-v2/tools/relief.py`, `docs/design/characters/roam/data/build_data.py:30`. | Making the repo public is the first step to a free demo. This file makes that step a licence breach. | Replace the file with an open boundary at the same path and in the same GeoJSON shape, so the five scripts keep working (task T01). Then remove the old file from history with one forced push (coordinator, decision 2). Only then change visibility. |
| LR-B2 | Licence | The project calls itself open source but has no licence file. The character engine copies code from Walking for Nothing, which also has no licence. | No `LICENSE` at the repo root. `README.md:9`. `docs/design/characters/engine/rig.js:1-4`, `util.js:1-2`. ADR open question OQ-A2. | Without a licence nobody may legally reuse the code, and a public repo with copied unlicensed code is unclear even when both belong to you. | Add `LICENSE` (code), `LICENSE-content.md` (text and data) and `NOTICE.md` (third-party credits). You confirm in writing that the WfN code may be used under the same licence (OQ-L1). |
| LR-B3 | Data | No real data exists. Every screen uses example data. The example data already shows why a model's memory cannot stand as a source: at least two risk values look out of date. | `docs/design/README.md` ("All animal data is example data"). `docs/design/tools/final.py:30-47`. `final.py:36` gives Malabar grey hornbill risk 1 (Low risk) and `final.py:46` gives purple frog risk 8 (Endangered). From my memory the Red List moved the hornbill to Vulnerable in 2020 and the frog to Near Threatened. I could not check: the IUCN site is blocked here. | "Informative and useful" needs real animals and places. A wrong risk word or a wrong park on a demo you share with friends costs trust on day one. | The dataset plan in [build-plan.md](build-plan.md) section 4: 40 animals, 16 parks, every field with a source and a status. Fields fetched by script are "sourced". Fields written by a model are "Draft, not checked yet" on screen. A second, blind model pass disputes weak facts. Nothing is called "checked" until a named person checks it. |
| LR-B4 | Data, engineering | Almost every data source is blocked from the build sandbox, so agents cannot fetch or verify photos, Red List categories, coordinates or sighting counts while they build. | Section 8: Wikipedia, Wikimedia Commons, Wikidata, GBIF, iNaturalist API, IUCN, eBird all failed. npm, the two base-map buckets and `raw.githubusercontent.com` work. | Without a fetch path the site has no photos and no sourced facts. | Fetch in GitHub Actions, where the network is open: a "Refresh data" workflow writes snapshots and photos to a branch, the coordinator merges it (task T06). Better still, allow the hosts in section 8 for the sandbox so the fetch script is tested for real (OQ-L4). |
| LR-B5 | Engineering | The architecture so far assumes a site at the root of its own domain and a storage bucket. GitHub Pages serves this repo under `/closetonature/` and has no bucket. | `architecture-audit.md:249` (Cloudflare Pages + R2), `:338-347` (routes from `/`), `:429` (PMTiles on the bucket). | Root-relative links, tile URLs and shared links break under a sub-path. This is the most common reason a Pages deploy shows a blank page. | Base-aware URLs everywhere, set from one config value. Tiles and photos are plain static files in the site. An end-to-end test fails on any request outside the base path (build plan sections 2 and 6). |
| LR-B6 | Decisions | The demo forces calls that are still blank: colour on the map and on characters against the black-and-white lock, the look, roamers, and approval of the final screens. | Blank "Owner's call" cells in `docs/design/README.md:23-24`, `docs/design/branding/basemaps/README.md` (3 rows), `docs/design/branding/contour-v2/README.md` (3 rows), `docs/research/2026-12-05-character-study/README.md:39-42`, `adr-character-engine.md:33-36`. | Agents must not assume. A build started on the wrong look is rebuilt. | Decision tables in this file and in [build-plan.md](build-plan.md). The build is themed with tokens so the look can change late, but the data, hosting and licence calls cannot wait. |

## 3. Should fix

| ID | Area | Finding | Evidence | Why it matters | Fix |
| --- | --- | --- | --- | --- | --- |
| LR-S1 | Characters | The roaming simulation is being built on the mockup's fixed 640 × 668 pixel grid and its flat projection, with a land mask from the GADM outline and parks from the example data. The real map is MapLibre in Web Mercator with zoom. | `docs/design/characters/roam/data/build_data.py:1-14` and `:30`. `adr-character-engine.md` "Integration with the MapLibre map". | A roam world in mockup pixels cannot be dropped onto a zoomable map. Roamers would drift off their parks or walk into the sea when the visitor zooms. | Tell the roam agent now: positions in longitude and latitude (or metres from the park anchor), masks on a geographic grid, parks and species passed in through `context`, no import of example data. The app adapter projects each frame (build plan section 2.6, task T13). Masks are rebuilt from the new open boundary. |
| LR-S2 | Characters | The first-pass engine does not have the agreed pose interface, and engine v2 does not exist yet. | `docs/design/characters/engine/species/tahr.js:37-49`: `create(opts)`, `update(s, dt, input)`, `draw(ctx, s, light)`. Agreed: `update(dt, {speed, heading, state})`, `draw(ctx, x, y, scale, light)`. `docs/design/characters/v2/` absent on 5 Dec. | The demo cannot depend on work that may not pass its own art review in time. | Roamers sit behind one adapter and one switch. The demo ships without them if the art has not passed review by the freeze (build plan milestone M5). Nothing else may import character code. |
| LR-S3 | Accessibility | Keyboard order puts every park (16 buttons) and every roamer (up to 10 buttons) before the animal list. | Audit README section 3 point 3. Character README INT-4 and ACC-5. | A keyboard user presses Tab 26 times to reach the first animal. That fails the spirit of "nothing works only with a mouse". | Skip links ("Skip to animal list", "Skip to map"). The map is one Tab stop: arrow keys move between parks, then roamers. Every roamer's animal is also in the list (INT-6), so roamers add no required stops. |
| LR-S4 | Usability | On the first visit two cards open at once, and the location card covers a park pin. | S01: the map key and the location card are both open. The location card sits over the Wayanad pin (badge "27"). CH-4 in `ux-audit.md` says the card shows after the map loads and must not block. | Anjali's first second is two things to read and a hidden park. First visit was already her lowest mood (ux-audit journey, step 2). | One at a time: map key first. The location card appears after "Got it" (or after 4 seconds if the key was seen before), over the sea at the top left, where no park can be. |
| LR-S5 | Usability | A fourth map control (a diagonal arrow) is on every map screen. The audit dropped "Expand map". The location control is an unlabelled ring. | S02 and S05, bottom right of the map. Audit README F-17. `ux-audit.md` CH-1. | An unexplained control on a calm screen. If it means "expand", it contradicts a settled decision. | Three controls: zoom in, zoom out, "All of Kerala" (resets the view). "Use my location" is a labelled button in the location card and the map key, not an icon. Every control has a visible tooltip and an accessible name. |
| LR-S6 | Data | The risk number gives one Red List category two possible numbers, with the higher one for a falling trend. | `final.py:52` maps 5 and 6 to Vulnerable. `architecture-audit.md:319` ("VU 5/6", "LC 1 (2 if decreasing)"). | "5/10 Vulnerable" and "6/10 Vulnerable" look like a real difference. The trend is then counted twice: once in the risk number, once on the trend card. | One number per category: Least concern 1, Near threatened 3, Vulnerable 5, Endangered 7, Critically endangered 9, Extinct in the wild 10. Data deficient and not evaluated show "Not assessed yet" with no number. |
| LR-S7 | Data | The trend card shows a number from −2 to +2. Without counts, only a direction is known. Rows in "Where in Kerala" say "Seen often", which needs sighting counts we do not have. | S05 ("Falling −1", "Seen often"). `final_screens.py:55`. Audit README F-15. | A number or a frequency word with nothing behind it is the kind of claim a birder spots at once. | Demo: trend shows the word and whose trend it is ("Falling, worldwide"). No number unless it comes from a sourced count series. No chart unless the counts have a source and a human check (S09 stays in the design, hidden until then). "Seen often" appears only where the GBIF evidence step supports it; otherwise the row shows the park name alone. |
| LR-S8 | Data, trust | Each guide ends with "Checked 4 Dec 2026". OD-2 replaced the named reviewer with visitor flags, so in the demo nobody has checked anything. | S07 and S08 footers. Audit README decision 2 and F-4. | A false "Checked" line is worse than no line. | The line reads "Draft. Not checked yet." until a person checks the animal. Then: "Checked [date] by [name]." |
| LR-S9 | Usability | A pin is a park but shows an animal's photo. With roamers there are three animal-like marks on the map: photo pins, dots and walking animals. | S01 map key ("The photo shows the easiest animal to see there"). Audit README F-6. Character README BUD-1. | First-time visitors may read a photo pin as "this animal is here" and a roamer as a live sighting (NEV-6). | Keep the design, and make the persona walkthrough (task T18) test it with one question: "What does this pin mean?" Agreed fallback if it fails: pins show the park's count only, and photos live in the list. |
| LR-S10 | Privacy, performance | Every mockup loads its fonts from Google Fonts. | `final.py:55`. `contour-v2/README.md` ("Google Fonts only"). | A third-party request on every visit sends the visitor's address to Google and delays the first paint. It also breaks offline tests. | Self-host the fonts from npm (`@fontsource`). A test fails if the home page makes any request to another host. |
| LR-S11 | Licence | The map credit on the final screens names OpenStreetMap and Protomaps. The V1 relief map is built from ESA WorldCover and elevation tiles, which need different credits. | S02, bottom left. `basemaps/README.md` section 3. | A wrong credit line is a licence slip that every visitor can see. | Short credit on the map ("Map: ESA WorldCover, Mapzen terrain. Sources") linking to the Sources page, which carries the full required lines. |
| LR-S12 | Usability | A demo link will be opened on a phone first, and S14 is a dead end there. | `ux-audit.md` UXA-4. S14 copy in `final_screens.py:197-199`. | The first thing your friends see is "open this on a computer". | Decision 5. Option B is cheap because each animal already has its own static page. |
| LR-S13 | Licence, data | Photos must come from Wikimedia Commons with author and licence, and the 36 px pin photos need a credit too. None can be fetched or checked from the sandbox. | `architecture-audit.md:358` (SCR-1) and the image pipeline section. Section 8 below. | A wrong or uncredited photo is both a licence problem and a visible mistake. | Fetch in CI by scientific name through Wikidata, accept only CC0, public domain, CC BY and CC BY-SA, store author, licence and file page. Credits under the panel photo and on the Sources page. No photo: the S15 "No photo yet" tile. You look through all photos once on the live demo. |
| LR-S14 | Accessibility | On the V1 relief map, pins rely on a white halo, and faded pins sit on dark forest. | `contour-v2/README.md` "Biggest risk" and its risk row for V1. S05 shows faded pins at about 40%. | Faded pins over dark green may fall under the 3:1 contrast that WCAG asks of controls. | Fade by turning the pin to an outline on a paper-coloured disc, not by opacity. Measure contrast on the real map in the design task (T03) and again in the final review. |
| LR-S15 | Usability | With the panel open at 1280 px the map is 420 px wide, and the open animal's pins and dashed rings overlap. | S05: three "GH" pins between x 280 and 345, rings touching. | The moment the visitor asks "where is it?" is the moment the map is least readable. | On open, the map moves to fit the open animal's parks with padding. Rings only on those parks. Other parks become dots. |
| LR-S16 | Performance | MapLibre alone takes about 250 KB of the 330 KB script budget, before the roamers. GitHub Pages caches every file for only 10 minutes and its headers cannot be changed. | `architecture-audit.md:421-434`. ADR "Facts and forces". GitHub Pages behaviour is from my memory. | A parent on a slow connection waits on the map before seeing any animal. | The list is plain HTML and paints first. The map loads after it. Roamer code loads only after the map is idle. A size budget and a paint-time check run in CI (build plan section 5). |
| LR-S17 | Usability | The list follows the map view: moving or zooming the map changes which animals are listed. | S12 ("0 animals in this part of the map"). Audit README F-18. `ux-audit.md` UXA-7. | With 16 parks, a small pan empties or reshuffles the list for no reason the visitor asked for. The scope chip explains it but does not remove the surprise. | In the demo the list follows only the selected park, the group filter and search. Selecting a park is the one way to narrow by place. S12 keeps its empty-filter case. |

## 4. Later

| ID | Area | Finding | Evidence | Fix, after the demo |
| --- | --- | --- | --- | --- |
| LR-L1 | Map | The demo map has no roads and stops at about zoom 11. Trip planners will want roads and towns at park zoom. | `basemaps/README.md` section 5. | Vector tiles (Protomaps) under the relief, or a link out to a road map per park. The demo adds ten town names for orientation. |
| LR-L2 | Data | The spotting score is an editor's estimate in the demo, not the audit's formula. | `architecture-audit.md:320`. eBird needs a key and a data request. | Build the formula once eBird access exists. Store `method_version` now so scores can change openly. |
| LR-L3 | Characters | Guides in Rive, and the three redrawn guides. | ADR decision 2. | Not needed for the demo. The demo shows no guide until the new art passes review. |
| LR-L4 | Copy | The character sheet says Aana is "Malayalam for elephant calf". Aana means elephant. | `docs/design/branding/contour-v2/previews/characters.png`. | Fix the sheet when the guides are redrawn. |
| LR-L5 | Licence | The reference relief picture from Wikimedia Commons is in the repo without its author's name. | `docs/design/branding/contour-v2/tools/kerala-relief-source.webp`; `contour-v2/README.md:11`. | Add the full credit to `NOTICE.md` in task T01, or delete the file. |
| LR-L6 | Product | No visit counts. The audit proposed events with no location stored. | Audit README section 6. | Leave out of the demo. Decide on a privacy-friendly counter with the PRD. |
| LR-L7 | Process | The PRD, UX spec, architecture spine, epics and stories do not exist. | `_bmad-output/` is empty. | Build plan section 8 says which to write after the demo and why. |

## 5. Accessibility requirements the build must meet

These are requirements, not polish. Each has a test in the build plan.

- Every action by keyboard, with a visible focus ring of at least 3:1 contrast. Nothing on hover only.
- Focus moves into the panel on open and back to the tile on close. Esc closes the top layer only (popover, then menu, then form, then panel).
- Text contrast at least 4.5:1, controls at least 3:1, on the paper background and on the map.
- Targets at least 32 × 32 px on the map and 40 px for map controls (ux-audit CH-44).
- `prefers-reduced-motion`: no panel slide, no fly-to, roamers still.
- Roamers can be paused, and the choice is remembered (WCAG 2.2.2).
- Score bars read as "4 out of 10". Pins read as "Periyar Tiger Reserve, 22 animals".
- The page works at 200% zoom and at 1280 × 720 with no horizontal scroll.

## 6. Demo readiness in one table

| Area | Today | Needed for the demo |
| --- | --- | --- |
| App code | None | Everything (build plan milestones M1 to M6) |
| Data | Example data for 16 animals and 16 parks | 40 animals, 16 parks, sourced or marked as draft |
| Photos | Grey placeholders | One credited Commons photo per animal, fetched in CI |
| Map | Four mockup pictures at two fixed sizes | Web Mercator tiles of the chosen style, zoom 6 to 11 |
| Characters | First-pass engine with four species, roam data step | Optional. On only if art and roam tests pass by the freeze |
| Flag for review | Screens S05b, S10, S18 | A form plus an endpoint you create once (build plan section 2.7) |
| Hosting | Private repo, no workflow | Public repo, Pages from GitHub Actions |
| Tests | None for the app | Build plan section 5 |

## 7. Licence duties

| Thing | Licence | What we must do |
| --- | --- | --- |
| Base map land cover: ESA WorldCover 2021 | CC BY 4.0 | Credit line on the Sources page, short credit on the map |
| Elevation: Terrain Tiles (Mapzen, AWS Open Data) | Attribution to the underlying sources | Credit line as in `basemaps/README.md` section 3 |
| Kerala boundary (new) | Must be open: public domain or CC BY | Record source, licence and date in `NOTICE.md` |
| Photos: Wikimedia Commons | Per file. Accept CC0, public domain, CC BY, CC BY-SA | Author, licence name, link to the file page and to the licence. Resized copies keep the same licence |
| Red List category through Wikidata | Wikidata is CC0. The category is IUCN's assessment | Say "IUCN Red List category, read from Wikidata on [date]" and link to the IUCN page. No raw IUCN files in the repo (OD-1, F-2) |
| GBIF sighting counts | Records are CC0, CC BY or CC BY-NC | We store counts only. Cite GBIF and the date. Non-commercial use holds under OD-1 |
| Fonts (Fraunces, Instrument Sans, DM Mono or Inter) | SIL Open Font License | Keep the licence files with the fonts |
| MapLibre GL JS, Astro, Preact | BSD-3-Clause, MIT | Listed in `NOTICE.md` |
| Text written by a model | Ours, under the content licence | Marked "Draft, not checked yet" on screen. Never shown as sourced |

## 8. Network checks from this sandbox (5 Dec 2026)

Reachable: `registry.npmjs.org`, `s3.amazonaws.com` (terrain tiles), `esa-worldcover.s3.eu-central-1.amazonaws.com`, `inaturalist-open-data.s3.amazonaws.com`, `raw.githubusercontent.com` (public repos, for example Natural Earth).

Blocked or no answer: `en.wikipedia.org`, `commons.wikimedia.org`, `upload.wikimedia.org`, `www.wikidata.org`, `query.wikidata.org`, `api.gbif.org`, `api.inaturalist.org`, `api.iucnredlist.org`, `api.ebird.org`, `build.protomaps.com`, `tile.openstreetmap.org`, `fonts.googleapis.com`, `script.google.com`, `tonyjoyk.github.io`, `forest.kerala.gov.in`, `zenodo.org`.

Hosts worth allowing for the build (OQ-L4), in order of value:

1. `www.wikidata.org`, `commons.wikimedia.org`, `upload.wikimedia.org`, `en.wikipedia.org`: photos, credits, Red List categories, park coordinates, article links.
2. `api.gbif.org`: sighting counts near each park.
3. `script.google.com`, `script.googleusercontent.com`: a real test of the flag form.
4. `tonyjoyk.github.io`: checking the live site after deploy.

If none can be allowed, the plan still works: those steps run in GitHub Actions.

## 9. Open questions

| ID | Question | Owner | Needed by |
| --- | --- | --- | --- |
| OQ-L1 | May code copied from Walking for Nothing ship under the project licence? | Owner | Before the repo is public |
| OQ-L2 | Is the Miro board in `README.md:27` set to a sharing level you are happy to publish? | Owner | Before the repo is public |
| OQ-L3 | Who checks facts after the demo, and where is a check recorded? The data format has `checked_by` and `checked_on` ready. | Owner | After the demo |
| OQ-L4 | Can the sandbox reach the hosts in section 8? | Coordinator | Before task T06 |
