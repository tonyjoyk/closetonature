---
title: "T20 round 2: the owner's decisions of 6 Dec and the walkthrough's should-fix items"
status: done
created: 2026-12-06
author: Fix agent (task T20, round 2, the last round)
sources:
  - docs/decisions.md (the 6 Dec 2026 rows)
  - reports/persona-walkthrough.md (problems table and "Later")
  - reports/final-fixes.md (round 1; section 2 for the pins and roaming animals)
---

# T20 round 2: owner's decisions and walkthrough fixes

## For decision

### Summary

- **What:** all seven owner decisions of 6 Dec are built (A1 to A7). Of the walkthrough's should-fix items, 2, 5, 6, 8, 11 and 12 are built. 3, 4, 7 and 9 were covered by the decisions. Item 10 and the "Later" list were not done, as instructed.
- **Pins and animals:** Periyar has its photo pin again. No animal shows at the view of the whole state. One zoom step in at 1280 x 720 shows **4 animals at once**, the same in each of 4 runs.
- **Gates:** `npm run check` (185 unit tests), `npm run build`, `npm run check:size` (486 KB of 500 KB) and every browser test pass: **187 passed, 1 skipped**.
- **Look at first:** "Best chance" now follows the rule, but it keeps the editor's months and time of day. They were written for the editor's park, and 13 animals moved to another park (list in section 3).
- **Screenshots:** `screens/r2-first-view.png`, `r2-zoomed-animals.png`, `r2-park-chosen.png`, `r2-venomous.png`, `r2-best-chance.png`.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Months on a "Best chance" line whose park the rule changed | A) Keep the editor's months and time of day, as built · B) Show only the park until an editor checks the months for it · C) An editor rewrites the 13 lines | B for the demo if any of the 13 reads wrong; C before parents see it | |
| Tie between confirmed parks with no record counts (for example the tiger: Eravikulam wins over Periyar on the name) | A) Name order, as built · B) The park with more animals · C) The editor's pick also breaks ties among confirmed parks | C. It is already the rule when the pick is confirmed | Coordinator, 6 Dec: the larger park wins a tie, then the name (the tiger had no editor's pick, so C alone did not help). Owner may change. |

Nothing else is open from this round.

--- Below this line: build details for the coding agent ---

## 1. Owner decisions (section A)

| Item | Result | What changed | Files |
| --- | --- | --- | --- |
| A1 Best chance | Built | `bestPark`: a confirmed park first (the editor's pick if it is confirmed, else the most records, then name), then the likely park with the most records (the editor's pick wins a tie), else "Best chance: No best park yet. No source names a park for it so far." Every featured animal now has the line. The editor's months and time of day stay when that fact is published. "Ways to look for it": a way at a park with no source (unconfirmed, or not in the animal's parks) never comes first | `src/components/panel/format.ts`, `src/components/panel/Sections.tsx`, `src/copy/panel.ts`, `tests/unit/scores.test.ts`, `tests/e2e/decisions.spec.ts` |
| A1 Great hornbill | It was by design, and now has a line | Its curated "Best chance" (Thattekad, November to April) is held because the blind audit disputes the park (`data/audit/disputes.json`). The rule does not need that fact, so the panel now says "Best chance: Periyar." (confirmed, no months). The held fact stays held | as above |
| A2 Calmer tiles | Built | All-Kerala tiles: "5 parks", "1 park", or "No park source yet". With a park chosen: "Here: confirmed", "Here: probably", "Here: no source yet" (the panel says "Listed in" or "Recorded on" for confirmed, "Probably here, not confirmed yet", "No source for this park yet"). The index now carries `park_status`. In the panel the chosen park's row comes first, marked "Your chosen park", with a blue rule on its left and no "Show on map". The demo line above the list stays | `scripts/data/schema.mjs`, `scripts/data/build-data.mjs`, `src/components/list/ListPane.tsx`, `src/copy/list.ts`, `src/components/panel/Sections.tsx`, `src/components/panel/panel.css`, `tests/e2e/journeys.spec.ts`, `tests/e2e/decisions.spec.ts` |
| A3 Venomous | Built | Optional curated fact `venomous` (value `true`, status draft, basis "General knowledge, not checked.") on king cobra and Malabar pit viper (`animals/`), and Indian cobra, common krait, black coral snake, Russell's viper, hump-nosed viper, Anamala pit viper and large-scaled pit viper (`animals-more/`). No other snake in the two folders is dangerously venomous; the two vine snakes are left out. "Venomous" in bold ink under the name on the tile and in the panel, no colour, no advice. The panel's Draft note says: "Venomous is a fact about the animal, not advice. Like the others, it is a draft from general knowledge." and lists "the word Venomous" among the drafts. The tile in the narrow sidebar shows the name only, as before | `data/curated/`, `scripts/data/`, `src/components/ui/Tile.tsx`, `src/components/panel/Panel.tsx`, `src/styles/ui.css`, `tests/e2e/decisions.spec.ts` |
| A4 Park Back step | Built | `selectPark` pushes a history step. With the panel open, the step counts in the panel's `depth` (as relatives do), so Close still returns to where the panel was opened. Clearing a park, filters, sort and tabs still replace the entry | `src/state/store.ts`, `tests/e2e/journeys.spec.ts` |
| A5 Flag form | Built | GitHub mode: "Needs a GitHub account. This form opens GitHub, where you send your flag." at the top of the form, before the reasons; the button reads "Continue on GitHub (needs an account)". The top of the form reads better than the menu item, which cannot know which mode is set | `src/components/flag/FlagDialog.tsx`, `src/copy/flag.ts`, `tests/e2e/flag.spec.ts` |
| A6 Pins | Built | b174cae re-applied (each control its own obstacle; a pin's 2 px halo may graze a dot core; a pin never covers another park's point). Periyar (75) has its photo pin at 1280 x 720. Thattekad (63) stays a dot there: its pin would cover another park's point | `src/lib/declutter.ts`, `src/components/map/MapPane.tsx`, `tests/unit/declutter.test.ts` |
| A6 Roaming animals | Built | No species at the state view: the runtime works out the zoom that fits Kerala at the current size and shows none until the map is half a step past it, or a park is chosen. The three tests (`roam.spec.ts` near 185, 216, 228) now start one step in. New test: none in 6 s at the state view and no buttons, at least one after one step in (4 measured), none again after "All of Kerala". Map key line: "Animals that walk on the map live in a park close by. Zoom in to see them, and choose one to read about it." (only while animals are on) | `src/components/roam/runtime.ts`, `src/components/map/MapKey.tsx`, `src/copy/map.ts`, `tests/e2e/roam.spec.ts`, `tests/perf/roam.spec.ts` |
| A6 Pause | Kept at the state view | Shown whenever animals are switched on, the state view included. Hiding it would move the controls and the pins on every zoom, and a visitor can pause before zooming in. The choice is remembered | no change |
| A7 Size | Built | The first-view script line now counts the map library and fails above 500 KB gzip; the page script (47.8 KB) and the map library (437.9 KB) are printed under it. Total 485.7 KB. The build plan's performance row says the same | `scripts/check/size-budget.mjs`, `build-plan.md` |

## 2. Walkthrough items (section B)

| # | Result | What changed |
| --- | --- | --- |
| 2 | Built | The key closes when a panel opens and on a click in the list (and on a click on the map, as before; not on the zoom buttons). One location ask per visit: on a first visit the key asks (its "Use my location" button) and no card follows; on a return visit the key stays shut and the card asks. `MapPane.tsx`, `map.spec.ts` and the help-closing helpers in five test files |
| 3, 4, 7, 9 | Covered by A2, A5, A6, A3 | |
| 5 | Built | `src/lib/search.ts`: any word may match; a whole word with one letter changed, missing, extra or swapped matches when the word as typed is found nowhere; a light entry's "look for" line counts (word starts only, with less weight); small words are skipped; rarer words weigh more; the list puts the best matches first. Unit tests for "black squirrel", "squirel" and a long sentence. On today's data "black squirrel" gives the three squirrels first; "squirel" gives exactly the three squirrels. A park's name with no animal now reads '"thattekad" is the name of a park. Choose one to see its animals.' with the park first, then "Or browse by group." No index growth beyond 8.8 KB gzip |
| 6 | Built | One pattern: the way, then always the park's full name, then "Check the park is open" when there is a link. A way with no link is plain text with a quiet rule on its left, not a bordered card |
| 8 | Built | "(how?)" is now "(how to spot it)". The (i) box opens upward when it does not fit below and there is more room above (`Popover.tsx`); a test puts the button low in a 720 px window and checks the box fits |
| 11 | Built | Every likely row reads "Probably here, not confirmed yet. Based on one source only: ...". On the evidence ladder one supporting source gives "likely" and two confirm, so this is true of every likely row |
| 12 | Built | At 390 px: no "Show on map", score cards stacked, the section bar one line high and scrolling sideways (`phone.css`; test in `journeys.spec.ts`) |
| Faded pins with a no-park animal | Left as designed | With the Wayanad night frog open, every park is "not this animal's park", so every pin takes the designed faded look (outline on a paper disc, count only), the same rule as for any animal's other parks (`MapPane.tsx` line with `faded`, roam CTX-5) |
| 10 and "Later" | Not done | Tile photo focus, park words, short entries' seasons, month filter, Back on static pages, per-animal sources, Snakes in the URL, the half-hidden line under the bar, "Show on map" narrowing the list, the Draft tag look, paused-then-reload, cold-link scroll, a first-screen line, the "You looked at" row |

## 3. Best chance: where the park changed

From the published data on 6 Dec. The editor's months stay on the line.

- Changed park (13): Bengal monitor Kumarakom to Periyar; black-crowned night heron Mangalavanam to Kumarakom; crested serpent eagle Periyar to Thattekad; gaur Periyar to Parambikulam; grey junglefowl Periyar to Thattekad; Indian bullfrog Kumarakom to Thattekad; Indian peafowl Chulannur to Parambikulam; lion-tailed macaque Silent Valley to Parambikulam; Malabar gliding frog Thattekad to Aralam; Nilgiri langur Periyar to Parambikulam; purple heron Kumarakom to Thattekad; sambar Periyar to Parambikulam; smooth-coated otter Periyar to Parambikulam.
- Now "No best park yet" (2): grizzled giant squirrel, whimbrel.
- New line, no editor's pick (8): Bengal tiger (Eravikulam), dhole (Parambikulam), great hornbill (Periyar), Indian rock python (Athirappilly), leopard (Eravikulam), Malabar pit viper (Aralam), purple frog (Idukki), sloth bear (Parambikulam).

## 4. Animals one zoom step in

1280 x 720, `in/kerala/`, key closed, one press of "Zoom in", most animals fully shown at once over 10 s:

| Run | Most at once | Animals |
| --- | --- | --- |
| Screenshot run | 4 | great hornbill at Thattekad, gaur at Wayanad, lion-tailed macaque at Silent Valley, peafowl at Peechi-Vazhani |
| Test, 3 runs alone | 4, 4, 4 | |

At the state view: 0 in every run. Roam frame times unchanged: bench median 1.2 ms for 10 animals, live median 1.2 ms.

## 5. Tests

| Run | Result |
| --- | --- |
| `npm run check` | data, copy, external, types ok; 12 unit files, 185 tests |
| `npm run build` | 120 pages |
| `npm run check:size` | ok, first-view script 485.7 KB of 500 KB |
| `PREVIEW_PORT=4544 npx playwright test --trace off --workers=3` | 187 passed, 1 skipped (the same `more.spec.ts` skip as round 1) |

- New: `tests/e2e/decisions.spec.ts` (best chance for every featured animal against the rule written again in the test, ways order, chosen park first, one source only, Venomous on tiles and panels with axe, way cards); tiles by park; park Back step and Close from the panel; key closes on panel and list; one location ask; search by any word, slip and park name; (i) upward; phone layout; state view with no animal; unit tests for `bestPark`, `orderWays`, `orderParks` with a chosen park, `nearWord` and the search.
- Changed to the new behaviour, none loosened: tile meta ("N parks"), "(how to spot it)", the GitHub button and note, the three roam tests and the roam bench (one step in), the first-visit roam test (no card after the key), location tests (now a return visit), "malabar pied" (now matches, the pied hornbill first), "bird sanctuary" (the two bird sanctuaries first).

## 6. Snapshots updated

All five looked at:

- `key-open-visual-linux.png`: Periyar's photo pin; "5 parks" tiles.
- `home-visual-linux.png`: the same, with the key closed.
- `park-selected-visual-linux.png`: "Here: confirmed" and "Here: probably" on Thattekad's tiles.
- `panel-places-visual-linux.png`: the hornbill's "Best chance" on Periyar; "Based on one source only:" on likely rows.
- `flag-form-visual-linux.png`: the account note at the top and the new button.

## 7. Left open

- The two decisions above.
- The first-view script has 14 KB of room left.
- `reports/test-report.md` totals are still from the 40-animal build.
