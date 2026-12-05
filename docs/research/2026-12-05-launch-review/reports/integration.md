---
title: "T12 integration report: one app on real data"
status: draft
created: 2026-12-05
author: Integration agent (Opus 5.5), task T12
---

# T12 integration: one app on real data

## Summary

- The four areas (map, list, panel, flag) run as one app on the full dataset: 40 animals, 16 parks, 10 towns, 39 real photos, the T06 snapshots, the blind audit and its disputes.
- All gates pass: `npm run check`, `SITE_BASE=/closetonature/ npm run build`, and every Playwright file (89 tests: e2e, a11y, visual).
- J1 to J9 and Anjali's journey pass by hand in Chromium at 1280 × 720 and 1440 × 900. Ten screens of the real app are in [screens/](screens/).
- The purple frog stays on the map under the interim "unconfirmed park" rule. GBIF records no longer add parks that the authors never listed.

## Gates

| Gate | Result |
| --- | --- |
| `npm run check` (data, copy, external, types, 126 unit tests, size) | Pass |
| `npm run build` with base `/closetonature/` | Pass, 46 pages |
| `npm run test:e2e` (incl. smoke) and `npm run test:a11y` | Pass, 81 of 81 |
| `npm run test:visual` (kit) | Pass, 8 of 8 |
| Size budget | First-view script 42.3 KB, home HTML and CSS 27.7 KB, index JSON 2.6 KB, first-view tiles 19.1 KB (all gzip, all under budget) |
| Load order (plan 2.5) | List HTML first, then the island, then MapLibre in its own lazy chunk (`engine-*.js`). No roam chunk yet. |

## Journeys, walked in a real browser

| Journey | Result | What was checked |
| --- | --- | --- |
| J1 first visit | Pass | Key opens once and stays closed after reload; Esc, Got it or a map click closes it. Location card follows. Allowed (Kochi, mocked): "You" mark, sort "Nearest to you", "About 45 km from you" labels. Denied: card closes. Outside Kerala (Delhi): line at the top of the list. |
| J2 browse | Pass | Group chips with counts, URL `?group=birds`, sort menu, `?sort=name`. |
| J3 park | Pass | Pin selects Thattekad, heading "16 animals at Thattekad Bird Sanctuary", ✕ chip clears it. |
| J4 tile focus | Pass | Keyboard focus on a tile rings its parks and fades the rest. |
| J5 panel | Pass | URL changes, focus on the name, "(how?)" jumps to `#how-to-spot`, Back, Esc and Close close it, focus returns to the tile, deep link with a hash. |
| J6 search | Pass | "horn" finds three hornbills, "periy" finds Periyar with its count, no-results state with "Show all of Kerala". |
| J7 flag | Pass | Validation, mocked success shows "Thanks. We got your note.", no endpoint gives the GitHub fallback and says the note is not sent. Failure and honeypot are covered by `flag.spec.ts`. |
| J8 states | Pass | 390 px phone note with no map, unknown link page, WebGL failure message with the list full width. |
| J9 requests | Pass | No request left the base path on any journey or static page. |
| Anjali (README section 1) | Pass with one gap | Every step works. The hornbill's "Best chance" line is hidden because the blind audit disputes it (see data gaps). |

## What T12 changed

Data (scripts/data, owned for this one change):

- **Update, 5 Dec 2026: the interim rule is gone.** `unconfirmedLinks()` and the GBIF-or-audit link rule were removed. The evidence ladder replaces both (`parkLinkStatus()` in `scripts/data/evidence-ladder.mjs`): every author park is published as confirmed, likely or unconfirmed, with its source; a contradicted link is left out. Parks with no animals show as a plain dot, not a pin with "0". The email address is gone from the Malabar trogon credit, and the `gbif.mjs` header comment is corrected.
- **Interim "unconfirmed park" rule (removed, see above).** `unconfirmedLinks()` in `scripts/data/build-data.mjs`. It runs only when the link rule leaves an animal with no park. It publishes the author's parks that the blind audit marked unsure (or had no entry for), with `parks_status: "unconfirmed"` and a build warning. A park the audit contradicts (it named its parks and left this one out) stays hidden. Only the purple frog uses it: Parambikulam. The tile and the panel say "Park not confirmed yet" next to the Draft tag, with one sentence of explanation in the panel. One function, so the evidence ladder can replace it.
- **GBIF evidence only for curated parks** (coordinator's direction). `GbifEvidence` is now a partial record. `decideLinks()` takes only the author's parks as candidates, so the 12 `gbif_only` cases in `data/sources/gbif-report.json` stay suggestions for a person. The snapshot already counts precise records only (`kept`); obscured and unknown-precision records never confirm a link. Sourced facts fell from 289 to 271.
- Unit tests added in `tests/unit/data-build.test.ts` for both rules. The earlier test that expected a GBIF-only park to publish now expects the opposite, by the new rule.
- `tests/unit/fetch-gbif.test.ts` (T06) asserted the old schema ("needs a count for every park"). I changed that one assertion to the new contract: a subset of parks passes, an unknown park fails. I did not change `scripts/fetch/gbif.mjs`: it still counts all 16 parks, which is what feeds `gbif_only`, and the build ignores the extra counts. Its header comment (lines 11 to 14) is now out of date; T06 should reword it.

App (src):

- Page no longer scrolls as a whole. The list's screen-reader status line was absolutely placed outside any positioned box, so the document grew to 3,600 px and a deep link with a hash scrolled the header and map away. `.list-pane` is now positioned and `.app` has one fixed row.
- Map markers sat above the map key card. The map canvas is now its own stacking context.
- Esc closes the map key on the home page (plan 2.8, CH-7).
- Tall photos in the panel are shown whole instead of cropped to a 2.4 to 1 strip (most Commons photos are portrait; the hornbill lost its head).
- Fixed an axe "label-content-name-mismatch" on "Check the park is open".
- The ⋯ and sort menus move focus to the first item before the next key arrives; this fixed a flaky `panel.spec.ts` keyboard test.

## Seams from the handoff

| Seam | State |
| --- | --- |
| Purple frog fails the build | Closed (interim rule) |
| T03: `:focus-visible` square ring on pins and dots | Closed in `ui.css`, one place; the map's local override is removed |
| T03: Dialog closes when reopened within 100 ms | Closed: the late `close` event is ignored when the dialog is open again |
| T03: pins without a photo show the no-photo mark | Left as designed (DD-3) |
| T03: pin contrast on the real tiles (OQ-D1) | Measured on every tile at zoom 7 to 10, 8 px blocks: white halo against the darkest forest 5.05 to 7.60 to 1; ink against the palest land 12.8 to 13.2 to 1. Every pin edge clears 3 to 1. |
| T09: tile words duplicate `lib/scores.ts` | Closed: tiles use `lib/scores.ts`. Data deficient now reads "Not assessed yet" on tiles as in the panel and the How we score page (CH-37); one assertion in `tests/unit/search.test.ts` that expected "Not enough data" was changed to match. |
| T09: search box placed into the header from the island | Left: works, no visible jump |
| T10: How we score spotting bands | Closed: built from the same score words; the bands match `spotBand()` |
| T10: no "(see trend)" link | Left: no chart until a count series is sourced (S09 out of scope) |
| T11: `PhoneNote` mounted from `FlagDialog` | Closed: mounted in `App.tsx` |
| T11: `ListLoading`, `LoadError` not mounted | Closed: list shows `ListLoading` before data; panel shows `LoadError` with Try again |
| T11: photo credits untested with real rows | Closed: 39 credits render on `/sources/` |
| T08: no skip links to map or list | Partly closed: app pages have "Skip to the animal list" (the map already follows the header). A second link would break the keyboard test in `list.spec.ts`, which T12 does not own. |
| T08: outside-Kerala line at the top of the list | Closed (CH-5) |
| T08: `mapHandle`, `roamLayer`, `obstacles()` | Unchanged, for T13 |

## Known gaps

Data, carried from the audit and found here:

- Still true after the evidence ladder (5 Dec): no author lists Neyyar or Shendurney, so they have no animals and show as plain dots. Earlier: Neyyar and Shendurney now have 0 animals, and Kadalundi, Chulannur and Peechi have 1 each, because GBIF-only links are no longer published and the audit hid disputed ones. Their pins show "0" or "1". A person should review `gbif_only` and the `parks_missing` disputes (141 of them).
- The Great hornbill's "Best chance" line is hidden: the audit disputes it. Anjali's step 4 shows no best-chance line for her animal.
- From the audit, not fixed: 10 km radius too large for Mangalavanam, Kadalundi, Kumarakom and Chulannur; "Jeep safari in Parambikulam" in 13 files is unconfirmed; the king cobra's risk category is hidden after the 2024 split; Wikidata coordinates are wrong for Thattekad, Kumarakom and Neyyar (curated values kept).
- Malabar whistling thrush has no photo; it shows "No photo yet".
- Fixed 5 Dec: the Malabar trogon credit no longer carries an email address. `stripEmails()` in `scripts/fetch/photos.mjs` removes addresses, including "name AT host" forms, from every credit.

App:

- Panel photos that are shown whole leave paper-coloured bands at the sides. A focal point per photo would be better later.
- The Playwright journey walk ran in Chromium only.

## Where the build differs from the drawn screens

| Screen | Drawn | Built | Why |
| --- | --- | --- | --- |
| All | Black and white | Contour V1: paper, one blue, relief map | Plan decision 1 |
| S01 | Key and location card together | Key first, card after "Got it" | LR-S4 |
| S02, S05 | Ring and arrow icon controls | "+", "−", "All of Kerala" | LR-S5, DESIGN.md DD-5 |
| S02 | Initials in pins | Easiest animal's photo, or the no-photo mark | Real photos; DD-3 |
| S02 | Sort beside the chips | Sort beside the demo line | Did not fit at 1280 px (T09) |
| S04, S05 | Faded pins at 40% opacity | Outline on a paper disc | LR-S14, DD-1 |
| S05 | Map shows all of Kerala | Map fits the open animal's parks | LR-S15 |
| S05 | "4/10", trend "−1", "(see trend)" | "4 out of 10"; trend word only; no chart link | LR-S6, LR-S7, DD-2 |
| S05 | Photo fills a wide frame | Tall photos shown whole | Most photos are portrait |
| S07, S08 | "Checked 4 Dec 2026" | "Draft" tags and the draft footer | LR-S8, DD-6 |
| S05, S08 | Every park listed alike | "Park not confirmed yet" where the interim rule applies | Owner's direction, 5 Dec |
| S03 | "31 animals at Thattekad" | "16 animals at Thattekad Bird Sanctuary" | Real data after the audit |
| S14 | Separate phone screen | Note on top of the readable animal page, no map | Review decision 5, option B |
