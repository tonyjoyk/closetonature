---
title: "T14 test report"
status: draft
created: 2026-12-05
author: Test agent (Sonnet 5.5), task T14
---

# T14: full test suite

Local build, private copy of dist, private preview on port 4399 (`astro build --outDir`, `astro preview --outDir`, `PREVIEW_PORT=4399`, `--output` to a private folder). Roaming animals stayed on (the default) for every test except the visual snapshots, which use the documented link switch `?animals=off`. The source tree had other agents' uncommitted changes in `src/components/roam/` while I ran.

## Totals

| Suite | Passed | Failed |
| --- | --- | --- |
| Unit (vitest) | 153 | 0 |
| e2e | 112 | 0 |
| a11y | 21 | 1 |
| visual | 16 | 0 |
| perf | 5 | 0 |
| Size budget (`check:size`) | pass: script 44.7 KB, roam 29.4 KB, HTML+CSS 28.4 KB, index 2.7 KB, tiles 19.1 KB gzip | |

Largest paint on local preview: home 272 ms median, animal page 224 ms (budget 2000 ms). Roam frame median 1.3 to 1.4 ms (budget 4 ms).

New files: `tests/a11y/states.spec.ts` (22 tests), `tests/e2e/journeys.spec.ts` (8), `tests/visual/screens.spec.ts` (8, baselines in `tests/visual/screens.spec.ts-snapshots/`), `tests/perf/paint.spec.ts` (2). Edited: `tests/e2e/map.spec.ts` (see flaky tests). No test was skipped, weakened or deleted. The kit page's `test-results/kit/` output path is shared with other agents; I passed `--output` to avoid wiping theirs.

New features covered: park link labels (panel.spec, journeys.spec tile labels from exact data counts), Idukki (17 parks, search, scope), the single Draft tag and note (panel.spec, axe state 5b), the phone page (pages.spec, axe state 8, phone flag send).

## Failures

### 1. Animal page scrolls sideways at 200% zoom (should fix)

- Test: `tests/a11y/states.spec.ts` "200% zoom at 1280 px > no sideways scroll on in/kerala/great-hornbill/".
- Steps: open `/closetonature/in/kerala/great-hornbill/` in a 640 x 360 viewport (1280 px at 200%).
- Expected: `scrollWidth` 640 or less. Actual: 648.
- Cause: `.ap-bar` (the section bar: Overview, Where, How to spot, Trend, Relatives, Draft, Close) is 656 px wide inside a 640 px window. Look at the panel stylesheet for `.ap-bar` (src/components/panel/). Home, How we score, Sources and not-found pass.
- Screenshot: none saved; reproduce with the steps.

No other real failures. Everything else passes.

## The two flaky map tests

Not reproduced under normal load: 3 full runs at 4 workers, 8 workers x 2 repeats with the roam suite alongside, 8 workers + 2 busy loops x 5 repeats, 8 workers x 4 repeats (all passed). They failed only when I overloaded the 4-core box (12 workers + 4 busy loops): then 13 of 95 map tests failed, all with the 30 s test timeout, so the two are not special, they are the most time-fragile:

- "map key opens by itself": two map loads, then a 4 s wall-clock wait for the location card (code: `CARD_DELAY_MS` in MapPane.tsx) inside an 8 s expect. It takes 10 s alone and about 20 s with 8 workers, so 30 s is close.
- "opening an animal fits the map": polls every park's box for 5 s while the map eases under software WebGL.

Likely cause of the original failure: CPU starvation from other agents' runs and the roam suite on the same machine (software WebGL), or the shared server on 4321 stopping while they were in flight. I could not prove which; the server-stop explanation matches the symptom but I did not see it. Test fault, fixed honestly: `test.slow()` on both, poll timeout 15 s, card wait 15 s. No assertion was changed or removed. A shared preview server is not a cause by itself; ordering is not a cause (they pass in any worker split I tried).

## Notes on test design, not failures

- Choosing a park, group or sort replaces the history entry (`writeUrl('replace')` in store.ts), so Back leaves the page after selecting a park. This matches plan 2.8 as built, but plan J3 does not say so. Flag for the owner if Back should undo a park.
- The flag form closes itself on success and returns focus to the panel name. Good. A native modal dialog lets Tab pass through the browser's own controls once per lap; the test allows that and fails if focus reaches the page behind.

## Gaps in the test plan I could not cover

- Visual snapshots: 7 screens plus home at 1440 x 900 exist, but no phone snapshot and roamers are off, not paused (paused positions are random). Baselines were generated here and are Linux-only; CI must not run them.
- Reduced motion: checked for axe and no endless animation, but there is no pixel check that the map eases to zero.
- J1 "location allowed, denied, outside Kerala" are covered in map.spec only at the card and list level, not with a real permission prompt.
- Largest paint measures DOM paint on localhost; it says nothing about slow networks or tile fetches.
- Only Chromium. No Safari or Firefox (plan says the owner tries once).
- Live site not tested, by instruction.
- Wired size budget: `check:size` already exists; I did not add a Playwright wrapper for it, and it reads the repo `dist/`, not my private copy.
