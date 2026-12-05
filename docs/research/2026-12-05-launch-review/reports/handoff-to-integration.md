# Handoff to integration (T12)

What the earlier tasks reported, collected by the coordinator on 5 Dec 2026. Each line is a seam or a known gap for T12 to close or record.

## State of the gates

- `npm run check:data` and `npm run build` fail on one animal: `purple-frog` has no published park. The blind audit could not confirm a park, because every GBIF record for it has hidden coordinates. See "Purple frog and unconfirmed park links" below.
- Everything else passed in each task's own run: unit tests (120 of 121; the one failure is the purple frog), e2e (list 13, panel 13, flag and pages 30, map 18), axe, copy, external requests, types, size.
- First-view script is 41.7 KB gzip. MapLibre loads in its own lazy chunk.

## Purple frog and unconfirmed park links

Owner's direction (5 Dec): threatened animals must stay findable at park level. Do not drop the frog.

Interim rule for T12 to implement in `scripts/data/build-data.mjs`, with unit tests:

- A park link the blind audit could not confirm is no longer silently dropped when that would leave the animal with no park. Publish the author's park list for that animal with `parks_status: "unconfirmed"`, and emit a build warning.
- The list tile and the panel show the park with the words "Park not confirmed yet" next to the Draft tag. Put the copy in `src/copy/`.
- Links that are confirmed keep working as now. Links the audit contradicts stay hidden.
- Research is running on better evidence (`docs/research/2026-12-05-species-locations/`, `data/evidence/park-evidence.json`, may not exist yet). A later task replaces this interim rule with an evidence ladder. Keep the rule in one function so it is easy to replace.

## Data

- 40 animals, 16 parks, 10 towns. 135 facts sourced, 484 draft, 0 checked at last count.
- "How to spot" rows are "Label: text". Split on the first colon.
- Fetch scripts (T06) may still be running when you start. They own `scripts/fetch/`, `data/sources/` and `public/photos/`. If photos and snapshots land while you work, rebuild at the end. Don't edit their files.
- Audit findings to carry into the integration report as known gaps, not to fix now: 10 km radius is too large for Mangalavanam, Kadalundi, Kumarakom and Chulannur; "Jeep safari in Parambikulam" in 13 files is unconfirmed; the king cobra's risk category is hidden after the 2024 species split; Wikidata coordinates are wrong for Thattekad, Kumarakom and Neyyar (curated values are kept).

## Design system (T03)

- `base.css` `:focus-visible` beats `.ui-pin` and `.ui-dot` `outline: none`, so a square ring is drawn. The map overrides it locally; the kit page likely shows the bug. Fix in one place.
- `Dialog` closes a reopened dialog if it is reopened within about 100 ms of closing.
- Pins without a photo show the no-photo mark, not initials.
- Pin contrast was measured on the design base map, not on the real tiles (OQ-D1 in `DESIGN.md`). Measure on the real tiles.

## List (T09)

- The header is outside the island. The search box is placed into an element with id `header-search` if one exists, otherwise added before the nav.
- Tile words live in `copy/list.ts` and may duplicate `lib/scores.ts` from the panel. Use one source.
- "You looked at" row uses the key `ctn.list.recent` and shows only on a return visit.
- The sort menu sits beside the demo line, because it did not fit next to the chips at 1280 px.

## Panel (T10)

- The static animal page embeds its own record as JSON at build time; other animals are fetched from `data/animals/<slug>.json`.
- "Flag for review" sends the `ctn:open-flag` event and sets `ui.flagOpen`. "View sources" links to `sources/`.
- No "(see trend)" link, because there is no chart yet.
- Spotting bands on the "How we score" page were copied from screen S16; they must match `lib/scores.ts`.

## Flag, pages, phone (T11)

- `PhoneNote` is mounted from `FlagDialog` because `App.tsx` was frozen. Move it to the right place.
- `ListLoading` and `LoadError` are built but nothing mounts them.
- The photo credit list on the sources page is empty until photos exist; real rows are untested.
- Tests use `window.__CTN_FLAG_ENDPOINT__`.

## Map (T08)

- No "Skip to map" or "Skip to animal list" links in `BaseLayout`.
- The outside-Kerala line at the top of the list (CH-5) is not built; the map shows it only in the location card.
- The map-failure layout uses `.app:has()` rules in `map.css`.
- A pin never covers another park's point, so in a tight cluster the top-ranked park can be a dot.
- Allowing location switches the sort to "nearest".
- On a visit that starts on an animal's page, the map key and the location card wait until the panel closes.
- For the roaming task (T13, not yours): `mapHandle` in `src/state/map.ts` exposes the map, an empty `roamLayer` between the map canvas and the markers, and `obstacles()`. Keep these working.
- Tiles: zoom 6 to 11, MapLibre maxZoom 11, bounds from `public/tiles/meta.json`.

## Tests

- `tests/e2e/smoke.spec.ts` now reads animal counts from `data/published/kerala.index.json` instead of fixed numbers.
