---
title: "T20 fixes from the final review"
status: done
created: 2026-12-05
author: Fix agent (task T20, round 1)
sources:
  - reports/final-review.md (F1 to F16, the eight points)
  - Coordinator's rulings for T20
---

# T20: fixes from the final review

## For decision

### Summary

- **What:** 14 of 16 should-fix items are fixed. F5 (Periyar's photo pin) was built and then reverted because it broke three roam tests. The roam numbers were tried and put back. F12 was handled by rewording release check 5.
- **For whom:** the owner, before the link goes beyond friends; T21 (release checklist).
- **Gates:** `npm run check` (173 unit tests), `npm run build`, `npm run check:size` and all browser tests (169 passed, 1 skipped) pass.
- **Biggest open item:** pins against roaming animals at the first view (decisions 2 and 6). There is room for one, not both.
- **Size:** the real first-view script is about 484 KB gzip, against the plan's 330 KB. It is now reported; no budget was raised.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Pins against roamers at 1280 x 720 | A) As now: Periyar is a dot, one animal roams near it · B) Periyar keeps its pin, no animal at the first view (the three roam tests change to start one zoom step in) · C) Animals only after the first zoom (review decision 2C) | C. It is B with an honest reason, and one step in shows four animals | |
| First-view script over budget (484 KB against 330 KB) | A) Accept, and make 500 KB the plan's figure · B) Trim the map library | A for the demo. The list paints first, in about 140 ms locally | |

Still open from the review, not touched here: decision 3 (Back after choosing a park), decision 5 (names), decision 7 (Google Sheet for flags), decision 8 (krait photo), OQ-F1 (Miro link in `README.md`), OQ-F2 (the name in the licence files).

--- Below this line: build details for the coding agent ---

## 1. Findings

| ID | Result | What changed | Files |
| --- | --- | --- | --- |
| F1 | Fixed | Sources: each photo link is named for its host, "Photo page on iNaturalist" or "File page on Wikimedia Commons". The Photos row says "Wikimedia Commons and iNaturalist". `NOTICE.md` names iNaturalist and says the photos are in `public/photos/` | `src/pages/sources.astro`, `src/copy/pages.ts`, `NOTICE.md`, `tests/e2e/pages.spec.ts` |
| F2 | Fixed | How we score: "We count records within a set distance of each park, from 0.2 km for the smallest parks to 17 km for the largest. So a record we count may lie outside the park." The two figures are read from the parks in the data | `src/copy/pages.ts`, `src/pages/how-we-score.astro`, `tests/e2e/pages.spec.ts` |
| F3 | Fixed (option B) | Panel: "Probably here, not confirmed yet. Based on GBIF, 4 records within 10 km of the park since 2015." The radius is the park's `radiusKm` from the index. How we score explains "Probably here" as "A few people have recorded the animal near this park, or one report points to it". A unit test checks that every GBIF link was counted at the radius the index publishes. Evidence rule and thresholds unchanged. GBIF link: left as GBIF's search page (see 3) | `src/copy/panel.ts`, `src/components/panel/Sections.tsx`, `src/copy/pages.ts`, `tests/unit/data-build.test.ts`, `tests/e2e/panel.spec.ts` |
| F4 | Fixed | No category found reads "No risk category yet". Data deficient and not evaluated keep "Not assessed yet". How we score has a line for each | `src/copy/panel.ts`, `src/lib/scores.ts`, `src/copy/pages.ts`, `src/pages/how-we-score.astro`, `tests/unit/scores.test.ts`, `tests/unit/search.test.ts`, `tests/unit/tiers.test.ts` |
| F5 | Not fixed: reverted | Built in two ways (see 2). Both gave Periyar its pin, and both left no room for a roaming animal at the first view. Three roam tests that need one failed. Back to the old rule | `src/lib/declutter.ts`, `src/components/map/MapPane.tsx`, `tests/unit/declutter.test.ts` (commit and revert) |
| F6 | Fixed | "which we read from Wikidata or, for a few animals, from iNaturalist" on How we score and on Sources | `src/copy/pages.ts`, `tests/e2e/pages.spec.ts` |
| F7 | Fixed | Sources: "We made each photo smaller. Tiles and pins show part of it." Also in `NOTICE.md` | `src/copy/pages.ts`, `NOTICE.md` |
| F8 | Fixed | `plainCredit` cuts "This Photo was taken by X. ..." to the name. Sources now reads "Photo by Timothy A. Gonsalves, CC BY-SA 4.0". The full notice stays in `data/sources/commons.json` | `scripts/data/build-data.mjs`, `tests/unit/data-build.test.ts` |
| F9 | Fixed | A relative's link adds a history step. Back returns to the animal you were reading; Close still returns to where the panel was opened (the entry counts its steps). Parks, filters, sort and tabs unchanged | `src/state/store.ts`, `src/components/panel/Panel.tsx`, `tests/e2e/panel.spec.ts` |
| F10 | Fixed, differently | Not a Draft tag on the heading: the copy review allows one Draft tag per panel, in the section bar, and a test holds that. Instead a plain line under "Ways to look for it": "Draft, not checked yet: ideas from general knowledge, not from a source." | `src/components/panel/Sections.tsx`, `src/copy/panel.ts`, `tests/e2e/panel.spec.ts` |
| F11 | Fixed | `README.md`: what it is, the live link, how to run, where the docs start. "Black-and-white UI" is gone | `README.md` |
| F12 | Fixed (wording) | Release check 5 in the build plan (T21) now reads the credits from `data/published/animals/<slug>.json`. `commons.json` was not extended | `docs/research/2026-12-05-launch-review/build-plan.md` |
| F13 | Fixed | No email field when there is no endpoint. The GitHub privacy line reads "Your note will be public on GitHub. Leave out anything personal." The email error is still tested on the spreadsheet version, with axe | `src/components/flag/FlagDialog.tsx`, `src/copy/flag.ts`, `tests/e2e/flag.spec.ts` |
| F14 | Fixed (reported, not raised) | `check:size` adds "Map library" (engine chunk plus worker, 437.9 KB gzip, its own budget 500 KB, the review's figure) and prints "First view, all script 484.2 KB ... the plan's 330 KB is exceeded by 154.2 KB". The 330 KB line keeps what it measured (46.3 KB) | `scripts/check/size-budget.mjs`, `docs/learnings.md` |
| F15 | Fixed | Feature map: label words, `NOTES-M5-photos.md`, the photo fetch covers 40 only, `scripts/candidates/` and `data/candidates/`, Neyyar and Shendurney counts, the small-park radii, the jeep safari line removed, new known gaps (flag endpoint, size, F5) | `docs/feature-map.md` |
| F16 | Fixed | The fixture's address is now `photographer@example.org` | `tests/unit/fetch-photos.test.ts` |

## 2. F5 and the roam try

**F5, try 1 (the review's fix):** only higher-ranked parks block a pin. At 1280 x 720, Thattekad got its pin with Vazhachal's and Eravikulam's dots drawn on its photo, and Parambikulam (45) lost its pin. Periyar stayed a dot: what blocked it was the map controls' box, not only Idukki. Dropped after looking at the screenshot.

**F5, try 2:** each map control is its own obstacle (the group's box is mostly empty map), and a pin's outer 2 px may graze another park's dot. Periyar and Shendurney got pins; a pin still never covers a point. But the first view then had no roaming animal: the one animal (lion-tailed macaque at Periyar) stood where Periyar's pin now is. Three tests failed: `roam.spec.ts:185`, `:216`, `:228` (each waits for an animal at the state view). Reverted (commit "Revert the pin change for F5").

**Roam numbers** (`src/components/roam/runtime.ts`). 1280 x 720, `in/kerala/?animals=on`, map key and location card dismissed, 10 s, most animals fully shown at once:

| Pins | Dot gap | Size | Anchor | Runs | Most at once | Animals seen |
| --- | --- | --- | --- | --- | --- | --- |
| Old rule | 12 | 0.75 | 80 | 2 | 1 | macaque at Periyar |
| Old rule | 4 | 0.75 | 80 | 3 | 1 | same |
| Old rule | 4 | 0.65 | 80 | 3 | 1 | same |
| Old rule | 4 | 0.65 | 110 | 3 | 1 | same |
| Old rule | 4 | 0.55 | 110 | 2 | 2 | plus peafowl at Parambikulam |
| Old rule | 4 | 0.55 | 140 | 2 | 2 | same |
| F5 try 2 | 12 | 0.75 | 80 | 3 | 0 | none |
| F5 try 2 | 4, then 0.65, then 110 | | | 3 each | 0 | none |
| F5 try 2 | 4 | 0.55 | 140 | 2 | 2 | hornbill at Thattekad, peafowl at Parambikulam |

The dot gap was applied at the state view only, with every other box grown to keep 12 px. The target of three was not met within two tries per number, so the numbers are back exactly as they were (`git diff` on `runtime.ts` is empty). A 4 px gap would also likely fail the roam test that keeps animals off a dot's whole 32 px button; that was not run, because the count target failed first.

## 3. The GBIF link (decision 1)

Left as GBIF's search page. A search link for one animal needs its taxon key, which is in `data/sources/gbif-report.json` but not in the published data, and the page it opens shows each record's point on a map. That is finer than park level, the scope lock the review checked this link against. The panel line now says what the count is, which was the review's main point.

## 4. Tests

| Run | Result |
| --- | --- |
| `npm run check` | data, copy, external, types ok; 12 unit files, 173 tests passed |
| `npm run build` | 120 pages |
| `npm run check:size` | ok, with the new map library line and the first-view total |
| `PREVIEW_PORT=4544 npx playwright test --trace off --workers=3` | 169 passed, 1 skipped: e2e 126, a11y 22, visual 16, perf 5 |

- New tests: GBIF radius matches the index (unit), `plainCredit` notice (unit), "No risk category yet" (unit), radius in the panel line, no "inside the park" and the distances from the data, iNaturalist named on both pages, photo link labels by host, relative adds a history step, Close after a relative, draft ways line, GitHub form without email, spreadsheet form with both errors (axe).
- Changed to the new behaviour: three unit assertions from "Not assessed yet" to "No risk category yet" for a missing category; the GitHub flag test (no email field); the Sources label test (label by host). No assertion was loosened.
- The Periyar declutter test went out with the F5 revert.
- Skipped: `more.spec.ts:170` ("the Sources page shows the full one"). It skips itself when no published credit is longer than 120 characters, which F8 made true. The cut is covered by the `plainCredit` unit test.

## 5. Snapshots updated

- `tests/visual/screens.spec.ts-snapshots/flag-form-visual-linux.png` (screen 6, the flag form): the email field is gone and the privacy line changed (F13). Looked at at 1x: layout and focus as before.

## 6. Left open

- Owner: decisions 3, 5, 7, 8, the new pins-against-roamers call (above), the 330 KB budget, OQ-F1 (Miro link), OQ-F2 (name in the licence files), OQ-F3 (who checks facts), OQ-F4 (Safari and Firefox).
- Later from the review: L1 to L8, and the three GBIF matches in point 8 (fungoid frog basis text).
- `reports/test-report.md` totals are still from the 40-animal build.
