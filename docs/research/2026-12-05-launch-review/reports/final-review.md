---
title: "T19 final independent review"
status: draft
created: 2026-12-05
author: Review agent (Fable 5.2), task T19. Read and report only.
sources:
  - HEAD of main, 2a1eb7d, and the dist/ built from it
  - Live site https://tonyjoyk.github.io/closetonature/ (same build, checked)
  - Screenshots in final/
---

# T19: final independent review

## For decision

An independent check of the code, the data, the licences and the built site. It asks for eight calls you can make while you look at the live demo.

### Summary

- **What:** Go. Show the demo. No blocker found. 16 should-fix items and 8 for later. The first four are text fixes; the fifth is a small change to the pin rule.
- **For whom:** You decide what to show and to whom. The fix agent (T20) works from the list below the line.
- **Why now:** The live site is the build I checked. All tests passed: 171 unit, 144 browser, 5 speed.
- **Scope:** Code, data, licences and the built site. Chromium only. I did not read the persona walkthrough.
- **Biggest risk:** Words that claim more than the evidence. "Probably here" rests on sightings within 10 to 17 km of a park, and one page says "inside the park".

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 1. "Probably here, not confirmed yet" on the 205 park links that rest on sighting counts | A) Keep · B) Keep the label and say what it is: "4 records within 17 km of the park" · C) B, plus a tighter rule at the next data refresh: the park's real size, and 5 records | B now, C later. "How we score" overstates it today (F2, F3) | |
| 2. Roaming animals on the first screen (one shows) | A) Keep · B) Loosen three numbers and aim for three animals · C) Animals only after the first zoom | B. One zoom step shows four, and they are charming. If B fails its tests, keep A (point 2) | |
| 3. Back button after choosing a park | A) Keep: Back never undoes a park · B) A park adds a Back step; filters and sort do not · C) Everything adds a step | B. A park changes the map and the list (F9) | |
| 4. Risk for 7 animals, read from iNaturalist | A) Keep, and name iNaturalist on the two pages that name only Wikidata · B) A person checks the 7 on the Red List · C) Hide until checked | A now, B later. The data records it honestly (point 4) | |
| 5. "Barking deer", "Wayanad keelback", and the kind "coral snake" | A) Keep · B) Use the Wikipedia titles | A. Both names are marked Draft, with the reason (point 4) | |
| 6. Photo pins on the first screen | A) Keep: a pin never covers another park's dot · B) The park with more animals keeps its pin | B. Periyar (75 animals) and Thattekad (63) are plain dots today (F5) | |
| 7. Where flags go | A) Set up the Google Sheet now (`tools/flag-endpoint/README.md`) · B) Keep the GitHub fallback | A, before the link goes to people without a GitHub account. The form says "Continue on GitHub" today | |
| 8. Common krait photo (indoors, on boards) | A) Keep · B) Hold the animal back | A. Right snake, clean credit. Look through all 114 photos once | |

### What changed since last version

- First version.

### Open questions

- Is the Miro board linked in `README.md` line 25 fine to be public? Still open from the launch review. (OQ-F1)
- A person's name is in `LICENSE` (lines 3, 24), `LICENSE-content.md` (3, 16) and `NOTICE.md` (48) as copyright holder. Intended on a public repo? (OQ-F2)
- Who checks facts after the demo? Nothing is "checked" yet: 730 draft, 516 sourced, 0 checked. (OQ-F3)
- Safari and Firefox are untested. Try each once. (OQ-F4)

--- Below this line: build details for the coding agent ---

## 1. How this review was run

- Read `CLAUDE.md`, `docs/feature-map.md`, `review.md`, `build-plan.md`, `docs/decisions.md`, `docs/learnings.md`, the M5 audit and its photo notes.
- Served the existing `dist/` on port 4533. Nothing was built. `git status` shows only this report and `final/`.
- Drove Chromium at 1280 x 720, 1440 x 900 and 390 x 844 with my own scripts, and looked at each screenshot at 1x.
- Read the published data with scripts: all 114 animal files, the index, `version.json`.
- Fetched four pages of the live site and compared them with `dist/`.
- Not read: `reports/persona-walkthrough.md`.

Severity: **Blocker** stops the demo or creates a legal or trust problem. **Should fix** hurts real users or states something untrue. **Later** is fine after the demo.

## 2. Commands and results

| Check | Command | Result |
| --- | --- | --- |
| Copy rules | `npm run check:copy` | `Copy lint ok.` |
| No outside requests | `npm run check:external` | `Base path and external request check ok (src/ and dist/).` |
| Size budget | `npm run check:size` | First-view script 46.2 KB, roam chunk 30.5 KB, home HTML and CSS 34.4 KB, index JSON 5.5 KB, tiles 19.1 KB. `Size budget ok.` See F14 |
| Unit tests | `npx vitest run` | 12 files, 171 passed |
| Browser tests | `PREVIEW_PORT=4533 npx playwright test --trace off --project=e2e --project=a11y --workers=3` | 144 passed in 2.8 minutes, first run, none repeated |
| Speed | `... --project=perf --workers=1` | 5 passed. Largest paint: home 144 ms, animal page 116 ms. Roam frame median 1.1 ms for 10 animals |
| Live site is this build | `curl` of `data/version.json`, home, `sources/`, one animal | `dataVersion` `674996ba857a` on both. `sources/` is byte-identical. Home differs only in one generated id. Unknown link returns 404 with the not-found page |

## 3. The T19 checklist, with evidence

| Check | Verdict | Evidence |
| --- | --- | --- |
| Review blockers LR-B1 to LR-B6 | Closed | No GADM fields in any tracked data file or in history (`git log --all -S"ENGTYPE_1" -- '*.json' '*.geojson'` is empty). `LICENSE`, `LICENSE-content.md`, `NOTICE.md` exist. Real data, fetch scripts, base path and owner calls are in place |
| Review should-fix LR-S1 to LR-S17 | Closed, two knowingly open | Open: no "Skip to map" link (LR-S3; the map is one Tab stop, so the cost is small). LR-S9 (what a pin means) is for the persona test. LR-S16: see F14 |
| No scientific names on screen | Holds | Script over 120 pages in `dist/`: the 114 scientific names appear in no visible text, alt text or label. They appear only inside link addresses |
| Nothing on hover only | Holds | Tooltips also show on focus. A focused tile rings its parks (`final/10-list-not-assessed.jpg` shows the faded pins). Popovers open on click |
| Park level only | Holds | Published files carry park points only. GBIF links go to GBIF's search front page, not to records |
| English only, no safety tips, no kid mode | Holds | The only risk text is the short note on riskier ways (3 rows) |
| No draft shown as sourced or checked | Holds in the data, three wording slips | Script over all published facts: 0 drafts with a source, 0 sourced facts without a source and date. Slips: F2, F4, F6 |
| Every photo has author and licence | Holds | 114 of 114. Licences: CC BY-SA 81, CC BY 26, CC0 5, public domain 2. All match `PHOTO_LICENCE_PATTERN` (`scripts/data/schema.mjs:40`). No email in any credit |
| Sources page complete | Holds, with wrong labels | All 114 credits, each with a link to the source and the licence. See F1, F7, F8 |
| No request leaves the site | Holds | Home at 1280 x 720: 93 requests, 0 to another host. No Google Fonts in `dist/` |
| Base path on a fresh dist | Holds | Live pages answer under `/closetonature/`. No root-relative link outside the base (`check:external`) |
| Keyboard and focus | Holds | Tab order: skip link, wordmark, search, How we score, location card, map (one stop), four controls, Map key, credit, sort, chips, tiles. Every stop has a 3 px ring. Arrow keys move through parks; Enter selects. Opening a panel moves focus to the name; Esc returns it to the tile |
| Contrast, zoom, reduced motion | Holds | axe on the eight states, the 200% zoom tests and the reduced-motion tests pass (run by me) |
| `noindex` | Holds | 120 of 120 pages |
| Size budget | Passes as written | The script does not count the map library. See F14 |
| Roamer switch | On | One animal at the first view, four to five one zoom step in. See point 2 |
| Code small and clear | Yes | About 10,700 lines in `src/` and `scripts/`. The largest file is `src/components/roam/runtime.ts` (1,132 lines), well commented. All on-screen text is in `src/copy/` |
| Flag form cannot claim success falsely | Holds | `src/components/flag/send.ts:78-95`: success only when the endpoint answers `{ ok: true }`. The live build has no endpoint, so the button reads "Continue on GitHub" |
| No personal data in the repo | Two things to look at | No `.env`, key or token tracked. All commits are by `Claude <noreply@anthropic.com>`. A real third party's email address is in `tests/unit/fetch-photos.test.ts:75` (F16). A person's name: see OQ-F2 |

## 4. Findings

### Blockers

None.

### Should fix

Ranked. F1 to F5 are the ones to do before the link goes beyond friends.

| ID | Finding | Evidence | Smallest fix |
| --- | --- | --- | --- |
| F1 | 17 photos come from iNaturalist, but the Sources page calls every link "File page on Wikimedia Commons" and says photos are from "Wikimedia Commons, one per animal". `NOTICE.md` says no photos are in the repo and does not name iNaturalist. The credits themselves (author, licence, link) are right | `src/copy/pages.ts:158` and `:130`. `dist/sources/index.html`: `Wild boar ... <a href="https://www.inaturalist.org/observations/247708037">File page on Wikimedia Commons</a>`. `NOTICE.md:42`. Screenshot `final/11-sources-credits.jpg` (Malabar vine snake is an iNaturalist photo) | In `src/pages/sources.astro:119`, pick the label from the link's host: "Photo page on iNaturalist" or "File page on Wikimedia Commons". Change the table row to "Wikimedia Commons and iNaturalist". Rewrite `NOTICE.md` lines 42 to 44 and 51 |
| F2 | "How we score" says "We count only records placed inside the park." The count is of records within a circle round one point: 10 km for Thattekad, which the same file says is about 25 square kilometres. That circle is about 12 times the park. Aralam, Chinnar, Eravikulam, Silent Valley and Idukki also use 10 km | `src/copy/pages.ts:93`. `scripts/fetch/gbif.mjs:60` (`geoDistance`). `data/curated/parks/thattekad.json:8`. Thattekad has 56 "likely" links | Now: "We count records within a set distance of the park, 10 to 17 km for large parks." Later (decision 1C): set each radius from the park's area, as was done for the four small bird sanctuaries, and run `scripts/fetch/gbif.mjs` again |
| F3 | The page explains "Probably here" as "One source points to this park, such as a report on the wider forest around it". 205 of the 220 such links rest on GBIF counts, 67 of them on 3 or 4 records. The link in the panel opens GBIF's search front page, so a visitor cannot check the count | Script over `data/published/animals/`: kinds of evidence for "likely" are gbif 205, report 6, survey 5, community 2, paper 2. Counts: 3 to 4 records 67, 5 to 9 50, 10 to 19 37, 20 or more 51. `src/copy/pages.ts:89` | Reword the explanation: "A few people have recorded the animal near this park, or one report points to it." In the panel, give the distance: "4 records within 17 km of the park since 2015" (`src/copy/panel.ts:200`; the radius is in the index as `radiusKm`) |
| F4 | Eight light tiles say "Not assessed yet". That is a statement about the Red List. The truth is that no category was found on Wikidata or iNaturalist, and the audit says some may have one under an older name. The panel for the same animals shows no risk card at all, which is honest | `src/lib/scores.ts:37`, `src/copy/panel.ts:25`. Screenshot `final/10-list-not-assessed.jpg` (Wayanad keelback). Animals: anamala-pit-viper, elliots-forest-lizard, indian-grey-mongoose, malabar-vine-snake, nilgiri-keelback, trinket-snake, walls-vine-snake, wayanad-keelback | Use a different word when the category is missing: "No risk category yet". Keep "Not assessed yet" for the Red List's own "not evaluated" and "data deficient" |
| F5 | On the first screen at 1280 x 720 the two richest parks are plain dots: Periyar (75 animals) and Thattekad (63). Kadalundi (5) and Mangalavanam (4) get photo pins. Periyar loses its pin because the pin would overlap Idukki's dot by 1 px. At 1440 x 900 Periyar gets its pin | DOM read at first view: `ui-dot "Periyar Tiger Reserve, 75 animals"`, `ui-dot "Thattekad Bird Sanctuary, 63 animals"`. `src/lib/declutter.ts:117-118`. Screenshots `final/01-first-view-1280.jpg`, `final/04-first-view-1440.jpg` | In `declutter.ts:117`, let only higher-ranked parks block a pin (filter `otherCores` to parks earlier in the list), and draw dots above pins so a covered dot stays visible and clickable. Add a unit test with the Periyar and Idukki positions |
| F6 | The risk source is stated as Wikidata only, on two pages. Seven categories come from iNaturalist. The animal's own panel footer does say "read from iNaturalist" | `src/copy/pages.ts:57` and `:119`. Panel footer of `malabar-torrent-toad` | Add "or, for a few animals, from iNaturalist" to both lines |
| F7 | The Sources page does not say the photos were changed. They were resized, and tiles and pins crop them. CC BY 4.0 asks you to say so | `src/copy/pages.ts:153` (`photoIntro`) | One sentence: "We made each photo smaller. Tiles and pins show part of it." |
| F8 | One credit is a paragraph. The author field for the Malabar whistling thrush holds the photographer's whole request text, so the page reads "Photo by This Photo was taken by ..." for five lines | `data/sources/commons.json:504`. Screenshot `final/11-sources-credits.jpg` | Set the author to the name alone in the snapshot (or teach `readAuthor` in `scripts/fetch/photos.mjs` to keep the name after "taken by") |
| F9 | History. A link from one animal to a relative replaces the entry, so Back skips the animal you were reading. Choosing a park also replaces, so Back leaves the site after a park is chosen | `src/state/store.ts:196` and `:213`. Run: king cobra, click "Indian cobra", Back lands on the page before king cobra. See point 3 | Relative links: push. Parks: decision 3. Filters, sort and section tabs: leave as they are |
| F10 | "Ways to look for it" rows read as plain facts ("Jeep safari in Wayanad"), and some sit beside a sourced link "Check the park is open". All 36 sets are draft and none has a source. The Draft popover does list them. No row names an operator, price or time | `src/components/panel/Sections.tsx:296-298`. Screenshot `final/08-panel-ways-to-look.jpg` | Put the Draft tag on the "Ways to look for it" heading, as on the score cards |
| F11 | `README.md` is the front page of a public repo and is wrong: "Planning. No app code yet." and "black-and-white UI". It has no link to the live demo | `README.md:9`, `:15` | Five lines: what it is, the live link, how to run, where the docs start |
| F12 | The photo snapshot covers 40 of 114 animals. The 74 light photos have their credits only in the curated files, written once by `scripts/candidates/`. The Refresh data workflow will not notice a changed credit, and release check 5 in the plan ("every photo has an entry in `data/sources/commons.json`") fails as written | Script: `data/sources/commons.json` has 40 animals; `public/photos/` has 114 | For T21, check credits in `data/published/animals/` instead. Later, let `scripts/fetch/photos.mjs` read both tiers |
| F13 | In GitHub mode the flag form still asks for "Your email (optional, only if you would like a reply)" and then says "We leave your email out." | Form text on `in/kerala/great-hornbill/`. `src/copy/flag.ts:30` | Hide the email field when there is no endpoint |
| F14 | The size check passes at 46 KB because it follows static imports only. The map library is loaded on every first view and is not counted: 288 KB plus a 147 KB worker, gzip. The real first-view script is about 480 KB against a budget of 330 KB. The roam files it loads (eight species and the masks) add 74 KB to the 30 KB counted. Paint is still fast (144 ms locally), because the list is HTML | `scripts/check/size-budget.mjs:49`. `gzip -9 -c dist/_astro/engine.BYeultyg.js | wc -c` gives 295211; the worker 150384 | Add a row "Map library" with its own budget (500 KB), so growth is seen. No code change needed for the demo |
| F15 | `docs/feature-map.md` has stale lines. See section 6 | Section 6 | Edit the lines listed there |
| F16 | A real person's email address is in a test fixture | `tests/unit/fetch-photos.test.ts:75` | Replace it with an `example.org` address |

### Later

| ID | Finding | Evidence | Smallest fix |
| --- | --- | --- | --- |
| L1 | No "Skip to map" link | Tab stop 1 is "Skip to the animal list" only | Add the second skip link |
| L2 | Phone page: the section bar wraps over three lines, and a lone "Close" button sits on the photo | `final/12-phone-animal.jpg` | Let the bar scroll sideways; label the button "All animals" on the phone page |
| L3 | While the panel scrolls, the sticky "Close" button covers "Copy link" for a moment | `final/09-panel-draft-popover.jpg`, top right | Give the top row right padding equal to the button |
| L4 | The same animal's photo is on most pins (peafowl on three of seven), because "easiest to see" is the same bird in many parks | `final/01-first-view-1280.jpg` | Prefer an animal not already on a nearby pin |
| L5 | `reports/hardening.md`, which task T17 was to write, does not exist | `ls reports/` | Note in the release checklist |
| L6 | The kit page `dev/kit/` is published. It is unlinked and carries `noindex` | `dist/dev/kit/` | Leave, or drop from the build |
| L7 | `NOTICE.md` still says the credit of the reference relief picture is incomplete | `NOTICE.md`, "Credit incomplete" | The owner confirms the file or deletes it (review LR-L5) |
| L8 | Light records' "likely" labels are partly circular: their parks were chosen from exact sighting counts, and the label then cites sighting counts | `data/curated/animals-more/barking-deer.json`, `parks.basis` | Covered by decision 1 |

## 5. The eight open points

### Point 1. Is "likely" too loose, and is the wording honest?

- **The rule.** One supporting source gives "likely". For 205 of 220 links that source is 3 or more GBIF records with a known uncertainty under 5 km, inside the park's radius, since 2015 (`scripts/data/evidence-ladder.mjs:99-117`, `GBIF_MIN_RECORDS = 3` at `scripts/data/schema.mjs:49`).
- **Small parks.** Handled for four: Mangalavanam and Kumarakom 0.2 km, Kadalundi 1 km, Chulannur 1.1 km. They have 2 "likely" links between them. Not handled for mid-sized parks, which use a round 10 km: Thattekad most of all (F2).
- **Common, wide-ranging animals.** The risk is small. A kingfisher with 3 records within 10 km of Thattekad is almost surely in Thattekad. The weak cases are habitat specialists with 3 or 4 records in a wide circle: lion-tailed macaque at Parambikulam (3), great hornbill at Thattekad (3), Jayaram's bush frog at Periyar (3).
- **The label is too coarse, more than too loose.** Malabar giant squirrel at Thattekad has 106 records and reads the same "Probably here, not confirmed yet" as a link with 3. GBIF counts can never confirm, because the ladder needs an observer count that GBIF does not give.
- **Wording.** In the panel: "Probably here, not confirmed yet. Based on GBIF, 4 records near the park since 2015." That is honest. On "How we score" two sentences are not (F2, F3).
- **What the owner should do.** Decision 1. My pick is B now and C at the next refresh.

### Point 2. Roaming animals at the whole-state view

- **What I saw.** At 1280 x 720 one animal, at Periyar, for 45 seconds; the species rotated once (macaque, then hornbill). At 1440 x 900 also one. One zoom step in: four animals. Two steps: three. A park selected: one to three near it. Screenshots `final/01-first-view-1280.jpg`, `final/03-one-zoom-step-roamers.jpg`.
- **Does it earn its place?** Yes from the first zoom or park click: the animals are well drawn, they sit beside the right parks, and they are the thing a child will point at. On the first screen, no: one small monkey reads as an oddity. It does no harm, has a Pause button and costs 1.1 ms a frame.
- **Why only one.** The code says it: "the pins leave two small clear patches of land" (`src/components/roam/runtime.ts:33-37`). Each of 10 dots keeps a 40 px square clear (16 px mark plus 12 px each side), and each of 7 pins more.
- **Smallest change, in this order, stopping when three animals show at 1280 x 720.** I could not try these; the tree is read-only for me.
  1. Gap to a dot at the state view: 12 px to 4 px. Keep 12 px for pins, labels and controls (`UI_GAP`, `runtime.ts:22`). A dot is small and the animal is drawn under it.
  2. Size at the state view: 0.75 to 0.65, about 31 px tall (`SIZE_STATE`, `runtime.ts:28`). Look at it at 1x before keeping it.
  3. How far an animal may stand from its park: 80 px to 110 px (`ANCHOR_STATE`, `runtime.ts:42`). This is the one to be careful with: further away, the animal stops reading as "lives at this park".
- **Check with:** `tests/e2e/roam.spec.ts` (never over a pin, stays on land) and `tests/perf/roam.spec.ts`. Fix F5 first: it changes which parks are pins.

### Point 3. History

| Action | Today | Right? |
| --- | --- | --- |
| Open an animal from the list | Adds a step. Back, Esc and Close return to the list with its park, filter and sort | Yes |
| Switch animal in the sidebar while the panel is open | Replaces. One Back returns to the list | Yes |
| Follow a relative's link inside the panel | Replaces. Back skips the animal you came from | No. Should add a step (F9) |
| Choose a park (pin, search result, "Show on map") or clear it | Replaces. Back leaves the site | Decision 3. I would add a step |
| Filter, sort, section tabs, "(how?)" | Replace | Yes |
| Open and close the flag form, popovers, menus | No entry | Yes |
| Reload on any address, Forward after Back | Same screen | Yes |

Evidence: `history.length` and the address after each step, read in the browser. Park, Birds, A to Z: length stays 2, address `/?park=parambikulam&group=birds&sort=name`. Open elephant: 3. Sambar from the sidebar: 3. Esc: back at `/?park=periyar`.

### Point 4. Risk from iNaturalist, and the two names

- **The 7 risk categories** (beautiful-dancing-frog, kallar-dancing-frog, wayanad-night-frog EN; urban-golden-backed-frog, vub-night-frog, malabar-torrent-toad VU; large-scaled-pit-viper NT). Each is `status: "sourced"`, source name "IUCN Red List category, read from iNaturalist", a link to the iNaturalist taxon page, a date, and a basis that ends "Not compared with the Red List itself." That is honest. The panel footer repeats the source name. Two general pages still say Wikidata only (F6).
- **"Barking deer"** is `status: "draft"`, no source, with the basis "The name visitors in Kerala use ... The linked Wikipedia article is titled 'Northern red muntjac'". The Draft popover on its page says "Draft on this page: the name and what to look for." Honest.
- **"Wayanad keelback"** is `status: "draft"`, no source, basis "Spelt 'Wayanad' to match the other records ... Sources also write 'Wynad keelback'." Honest. It has no risk category (F4).
- **"coral snake"** as the kind of the black coral snake: true to the animal.
- **A sample of the audit's must-fix items, checked by me.** I looked at 16 photos (`public/photos/*-480.webp`): the 12 replaced ones show live, wild animals with no text on the image. The fungoid frog and black coral snake lines now match their photos. The common krait photo was kept and is still indoors (decision 8). The Indian cobra's line says "spreads a wide hood" and the new photo shows the hood only slightly open; fine.

### Point 5. Draft "ways to see" rows

- 36 featured animals have rows; every set is `draft`; none has a source. 23 rows carry a sourced link to the park's page, labelled "Check the park is open", which does not claim the row.
- The rows are general: "Boat ride on Periyar lake", "Jeep safari in Wayanad", "Guided bird walk in Thattekad", "Park bus to the Rajamala visitor area". None names an operator, price or time. "Jeep safari in Parambikulam" is gone from the data.
- They are worded as fact and carry no mark of their own. The panel's one Draft tag covers them and its popover names "ways to look for it". Acceptable for the demo; F10 makes it plain.

### Point 6. Photos

- Author and licence: 114 of 114. Allowed licences only. Two public-domain photos have no licence link, which the schema allows.
- Sources page: all 114 credits in full, each with its source link. No email address anywhere in `dist/sources/index.html`.
- iNaturalist photos: all 17 are on the Sources page, with the right link and licence, under the wrong label (F1).
- Still to fix: F7 (say the photos were changed), F8 (one credit is a paragraph), F12 (snapshot covers 40).

### Point 7. Docs for the next agent

A new chat can start from `docs/feature-map.md`. The 16 sections match the tree, every path I checked exists, and the commands work. What is wrong or stale is in section 6.

### Point 8. Three species GBIF could not match

| Animal | What the visitor sees | Acceptable? |
| --- | --- | --- |
| Fungoid frog | Tile: "No park source yet". Panel: "Lives in Kerala. No source names a park for it yet." Risk: Not threatened | Yes. But the record's basis says "sightings of this animal are blurred to protect it", which is unlikely for a species the same record calls Least Concern. The real reason is that the name did not match. Fix the basis text |
| Malabar torrent toad | Same two lines. Risk: Vulnerable, read from iNaturalist | Yes |
| Nilgiri keelback | Two parks, each "No source for this park yet". No risk card. Tile: "Not assessed yet" (F4) | Yes. It under-claims: the record's basis says exact sightings exist near both parks |

Fix for all three: add a GBIF key or the accepted name to the record so the count step can match (`data/sources/gbif-report.json`, `taxa`, gives the reason for each), then run `node scripts/fetch/gbif.mjs --only fungoid-frog,malabar-torrent-toad,nilgiri-keelback --listed-parks`.

## 6. Feature map: wrong or stale

| Line | Says | Is |
| --- | --- | --- |
| 73 | Labels "Probably here, not yet confirmed" and "Park not confirmed yet" | "Probably here, not confirmed yet." and "No source for this park yet." (`src/copy/panel.ts:194-196`) |
| 154 | Notes for the light records: `NOTES-M3a.md`, `NOTES-M3b.md` | Also `NOTES-M5-photos.md` |
| 172 | Photos: "Fetches Commons photos" into `data/sources/commons.json` | True for the 40 featured animals only. The 74 light photos, 17 of them from iNaturalist, were fetched by one-off scripts (F12) |
| 260 | "Neyyar and Shendurney have no animals ... plain dots" | Neyyar has 5 light animals, Shendurney 1. Both are still dots at the first view |
| 263 | "A 10 km park radius is too large for Mangalavanam, Kadalundi, Kumarakom and Chulannur" | Fixed for those four (0.2 to 1.1 km). The open problem is the 10 km circle for Thattekad, Aralam, Chinnar, Eravikulam, Silent Valley and Idukki (F2) |
| 264 | "'Jeep safari in Parambikulam' is in 13 files" | In none (`grep -rn` over `data/curated` finds 0) |
| Missing | | `scripts/candidates/` and `data/candidates/`: the scripts and shortlists that made the 74 light records, their photos and the iNaturalist risk values. The next agent who adds animals needs them |
| Missing | | In "Known gaps": the flag endpoint is not set on the live site; the size check does not count the map library (F14); F5 |

Also stale outside the map: `NOTICE.md` lines 42 to 44 and 51 (F1), `README.md` (F11), and `reports/test-report.md`, whose totals are from the 40-animal build.

## 7. What I could not check

- Safari and Firefox. Only Chromium is installed.
- A real flag sent to a Google Sheet. The live site has no endpoint.
- The Red List itself, Wikimedia and GBIF: outside my network rules. Park areas quoted in F2 are the figures in the park files, which are themselves drafts.
- A real location prompt. The tests mock it.
- The persona walkthrough. Read it beside this report; the two were written apart on purpose.
