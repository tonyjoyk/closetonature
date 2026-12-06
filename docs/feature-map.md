# Feature map

Where each feature lives: what the visitor sees, the code, the data, the scripts that build the data, the tests, and the document that holds the rules. Point a new chat or a new person here first. Keep it current: when a feature is added or moved, change its row in the same change.

Related: [decisions.md](decisions.md) (what was decided, and where it is recorded) and [learnings.md](learnings.md) (what went wrong and what we do now).

## Start here

1. **Product:** a static site (Astro, one Preact island, MapLibre) that shows the animals of a state on a map and in a list: Kerala (base address and `in/kerala/`) and Goa (`in/goa/`), switched by the state menu in the header (section 0). Kerala: 40 featured animals with a full guide, plus a second tier, "More to spot", with a short entry each (the count is in `data/published/kerala/version.json`, `tiers`), 17 parks, 10 towns. Goa: 39 featured animals, 6 parks, 8 towns. Desktop first, English only.
2. **Rules you must not widen:** the scope locks in `CLAUDE.md`. Facts not checked by a person show "Draft, not checked yet".
3. **Setup:** `npm ci`. Playwright is pinned to 1.63.0 and must not be reinstalled.
4. **Build:** `npm run build` (builds the data, then the site into `dist/`). Local preview: `npm run preview` (port 4321).
5. **Check:** `npm run check` (data, copy, external requests, types, unit tests, size budget).
6. **Test in a browser:** `npm run test:e2e`, `test:a11y`, `test:visual`, `test:perf`. `test:smoke` is the small set the deploy runs.
7. **Publish:** GitHub, Actions tab, "Deploy demo", Run workflow. It runs only by hand. Live at `https://tonyjoyk.github.io/closetonature/`. Fresh data: the "Refresh data" workflow, which opens a branch for review.
8. **Read first:** `CLAUDE.md`, `docs/decisions.md`, `docs/learnings.md`, `DESIGN.md`, and section 2 of `docs/research/2026-12-05-launch-review/build-plan.md`.
9. **Change rule:** a blank "Owner's call" means the decision is open. Ask, do not assume.
10. **Do not touch:** `.claude/skills/` (overwritten on update), and `states/goa/` unless you are on the Goa work.
11. **Pictures for the owner:** the Miro board, https://miro.com/app/board/uXjVEG6W5SQ=/ . The frame "Live site" (id `3458764692586206190`) holds screenshots of the published demo; add new ones there, not in a new frame.

How to read the tables: "Source" is under `src/` unless a path says otherwise. Copy means every word on screen, kept in `src/copy/`. The one store is `src/state/store.ts`, with a slice file per area in `src/state/`.

## 0. States (G6b)

| Feature | What the visitor sees | Source |
| --- | --- | --- |
| State registry | Nothing directly: which states exist, their names, slugs, data folder, tiles, outline, first view (`view`), neighbour and sea labels (`labels`), whether animals roam (`roam`; Kerala and Goa since G7) and which park links they may roam at (`roamLinks`; Goa: confirmed and likely only; absent means every link) | `states/registry.json`; read by scripts (`scripts/data/states.mjs`) and by the app at build time (`src/lib/published.ts`, `loadRegion`) |
| Routes | `in/<state>/` and `in/<state>/<animal>/` for every state; the base address shows the default state (Kerala). Data: `data/<state>.index.json`; animal records `data/animals/<slug>.json` for the default state (Kerala's old address) and `data/<state>/animals/<slug>.json` for the others | `pages/in/[state]/index.astro`, `pages/in/[state]/[animal]/index.astro`, `pages/index.astro`, `pages/data/[state].index.json.ts`, `pages/data/animals/[slug].json.ts`, `pages/data/[state]/animals/[slug].json.ts`; addresses only through `lib/url.ts` (`regionPath`, `animalPath`, `animalDataPath`) |
| State in the island | The page passes the state (a `Region`: slug, name, view, tile bounds and zooms, labels, roam, all states) as a prop; the store keeps it in `region`. Storage keys of one state take its slug (`ctn.list.recent.goa`); the default state keeps the old key; the paused choice is shared | `components/app/StateApp.astro`, `lib/region.ts` (`stateKey`, `otherStateAt`, `zoomShift`), `state/region.ts` |
| State menu | The state's name in the header is a menu button (Kerala, Goa, the current one ticked); choosing one goes to that state's home. Without script, plain links | `components/app/StateMenu.tsx` (a small island in `components/app/BaseLayout.astro`), `components/ui/Menu.tsx`, `copy/site.ts` (`stateMenu`) |
| Location in another state | "You are in Goa." with one link, "See animals in Goa", on the card and in the key. Tested against each other state's `view` box. No automatic jump | `state/map.ts` (`locationOther`), `components/map/LocationCard.tsx`, `components/map/MapKey.tsx` |
| Words | Every string that names a state is a function of its name. `check:copy` fails on a state's name written out in `src/` outside comments | `copy/*.ts`, `scripts/check/copy-lint.mjs` (`stateNameProblems`) |
| Where Goa's files live | Data `states/goa/data/`; tiles `public/tiles/goa/` (tile zoom 8 to 13); outline `public/geo/goa-outline.geojson`; photos in the shared `public/photos/` | `states/registry.json` |

- **Tests:** `tests/e2e/states.spec.ts`, `tests/unit/region.test.ts`, `tests/unit/url.test.ts`, the Goa baselines in `tests/visual/screens.spec.ts`.

## 1. The map

Visitor sees: a relief map of Kerala, photo pins and small dots for parks, name labels, a map key, a location card and map controls.

| Feature | What the visitor sees | Source |
| --- | --- | --- |
| Tiles and outline | The coloured relief map and a thin land-border line | `components/map/engine.ts` (MapLibre, loaded by dynamic import), `public/tiles/<state>/`, `public/geo/<state>-outline.geojson`; bounds and zoom range from the state's `meta.json` (`zoomLimits`, `parkZoom`) |
| Pins | A round photo of an animal at that park, with the count. G7: the photo pins in the map's rank order each take their easiest animal whose photo no pin before them shows; a park whose animals are all taken keeps its top one. The open or focused animal on its own parks still wins | `components/ui/Pin.tsx`, `components/map/MapPane.tsx`, `components/map/pinPhotos.ts` (`choosePinAnimals`, pure), `state/map.ts` (`parkCounts`, `rankedAt`, `easiestAt`) |
| Dots | A small dot where a pin would not fit, or where a park has no animals | `components/ui/Dot.tsx`, `components/map/MapPane.tsx` |
| Labels | Park, town, neighbour and sea names | `components/ui/MapLabel.tsx`, `components/map/MapPane.tsx` |
| Declutter | Pins in rank order, dots when crowded | `lib/declutter.ts` (a pure function), `lib/geo.ts` |
| Map key | A card that opens once on the first visit, with "Use my location". It closes on a click on the map or in the list, and when a panel opens. One line explains the walking animals: they live in a park close by, show when you zoom in, and open when chosen | `components/map/MapKey.tsx`, `state/map.ts` (`ctn.map.keySeen`) |
| Location card | "See which parks are near you?" on a return visit only (the key asks on the first visit, so there is one ask per visit). Allowed: "Nearest to you" sort. Outside Kerala: a line at the top of the list | `components/map/LocationCard.tsx`, `state/map.ts`, `lib/geo.ts` (`distanceKm`) |
| Controls | Zoom in, zoom out, "All of Kerala", and "Pause animals" last | `components/map/MapPane.tsx`, `components/roam/index.tsx` |
| Map failure | "The map did not load. The animal list still works." | `components/map/MapPane.tsx`, `components/map/map.css` |

- **Copy:** `copy/map.ts`. **Styles:** `components/map/map.css`, `styles/ui.css`.
- **Data it reads:** `data/published/<state>/index.json` (parks, animals, towns), served as `data/<state>.index.json` by `pages/data/[state].index.json.ts`; tile bounds from `public/tiles/<state>/meta.json`. A park's `statusNote` (Mhadei) shows in the panel's park row and under the list heading when the park is chosen.
- **Built by:** `scripts/data/build-data.mjs` (the index); `scripts/tiles/` (tiles and outline).
- **Tests:** `tests/unit/declutter.test.ts`, `tests/unit/pin-photos.test.ts`, `tests/e2e/map.spec.ts`, `tests/e2e/journeys.spec.ts`, `tests/a11y/states.spec.ts`.
- **Rules:** the pin and dot rule in `docs/research/2026-12-04-mvp-audit/README.md` section 3; marks and contrast in `DESIGN.md` sections 4 and 6; screens in `docs/design/README.md`; the first-visit order (key, then card) in the launch review, item LR-S4.

## 2. The animal list

| Feature | What the visitor sees | Source |
| --- | --- | --- |
| Tiles | A photo, name, group, and words for risk and spotting, with one "Draft" line. Venomous snakes carry the one word "Venomous" under the name (owner, 6 Dec 2026). The last line on the all-Kerala list is only the park count ("5 parks", "1 park", or "No park source yet"); with a park chosen it says how sure we are for that park: "Here: confirmed", "Here: probably", "Here: no source yet" (index `park_status`). A light tile has the kind word (reptiles, amphibians) and the risk word | `components/ui/Tile.tsx` (`note`), `components/list/ListPane.tsx` (`tileMeta`), `lib/scores.ts`, `copy/list.ts` (`parkCount`, `here`, `venomous`, `lightWords`) |
| More to spot | In the default view, the 40 featured animals, then a real heading "More to spot" with its count and the light tiles, painted as they near the view, photos lazy. Any group, other sort, search or park merges both tiers, featured first on ties | `components/list/ListPane.tsx`, `state/list.ts` (`tiersApart`, `listAnimals`, `sortWithTiers`), `components/list/list.css` |
| Kind chips | With reptiles or amphibians chosen, a quieter second row: Snakes, Lizards, Turtles and tortoises; Frogs, Toads, with counts. Not in the URL | `components/list/ListPane.tsx`, `state/list.ts` (`KIND_CHIPS`, `kind`, `kindCounts`), `kindGroup()` in `scripts/data/schema.mjs` |
| Filters | Chips for all, mammals, birds, reptiles, amphibians, with counts | `components/list/ListPane.tsx`, `components/ui/Chip.tsx` |
| Sort | A menu: spotting, name, risk, nearest (only when location is known) | `components/list/ListPane.tsx`, `components/ui/Menu.tsx`, `state/list.ts` |
| Search | A header box that finds animals and parks. Any word may match: part of a name, a whole word with one letter off when the word as typed is found nowhere ("squirel"), or a word in a light entry's "look for" line. Rarer words weigh more, and the best matches lead the list. A park's name with no animal says it is a park and offers it, never "We couldn't find" | `components/list/HeaderSearch.tsx`, `components/list/SearchBox.tsx`, `components/list/EmptyList.tsx`, `lib/search.ts` (`searchScores`), `state/store.ts` (`queryScores`) |
| Scope chip | "N animals at Thattekad", with a clear button. Choosing a park adds a Back step (owner, 6 Dec 2026); clearing it, filters and sort replace the entry | `components/list/ListPane.tsx` (`list-scope`), `state/store.ts` (`selectPark`) |
| Return-visit row | "You looked at" row, shown only on a return visit | `components/list/ListPane.tsx`, `state/list.ts` (`ctn.list.recent`) |
| Hover and focus preview | Hovering or focusing a tile rings its parks on the map and fades the rest. It ends when the pointer leaves | `components/list/ListPane.tsx`, `state/store.ts` (`focusAnimal`) |
| Loading and error | A skeleton list, then the list or a retry | `components/states/ListLoading.tsx`, `components/states/LoadError.tsx`, `components/ui/SkeletonTile.tsx` |

- **Copy:** `copy/list.ts`. **Styles:** `components/list/list.css`.
- **Data it reads:** `data/published/<state>/index.json`. An animal with a `place` and no park shows the short form on its tile ("Coast").
- **Built by:** `scripts/data/build-data.mjs`.
- **Tests:** `tests/unit/search.test.ts`, `tests/unit/store.test.ts`, `tests/unit/url.test.ts`, `tests/unit/scores.test.ts`, `tests/unit/tiers.test.ts`, `tests/e2e/list.spec.ts`, `tests/e2e/more.spec.ts`, `tests/e2e/journeys.spec.ts`, `tests/e2e/smoke.spec.ts`.
- **Rules:** state and keyboard contract in the build plan section 2.8; screens S02, S03, S04, S11, S12, S13 in `docs/design/README.md`; the list follows the chosen park, not the map view (LR-S17 in the launch review); the two tiers in `docs/research/2026-12-05-more-animals/README.md` sections 3 and 7.

## 3. The animal panel

| Feature | What the visitor sees | Source |
| --- | --- | --- |
| Photo and credit | One photo with the short credit (`credit_short`, else author and licence); the author and licence in full are on the Sources page (a photographer's notice such as "This Photo was taken by X. ..." is cut to the name by `plainCredit` in `scripts/data/build-data.mjs`, final review F8). Tall photos are shown whole, over a soft blurred copy of the same photo (no grey box) | `components/panel/Panel.tsx` (`fitPhoto`), `components/panel/panel.css`, `components/ui/NoPhoto.tsx` |
| Light entry ("More to spot") | The same panel with only what it has: a short-entry line, the risk card alone, Where in Kerala (or "Lives in Kerala. No source names a park for it yet."), What to look for with a Wikipedia link, the footer. Section bar: Overview, Where, Look for | `components/panel/Sections.tsx` (`LightSections`, `LookFor`, `RiskCard`), `components/panel/Panel.tsx` (`LIGHT_IDS`), `copy/panel.ts` (`lightEntry`) |
| Score cards | Risk, chance of spotting and trend, each as a word, with an (i) popover that opens upward when there is no room below (`components/ui/Popover.tsx`). "(how to spot it)" under the spotting score jumps to How to spot | `components/panel/Sections.tsx` (`Scores`), `components/ui/ScoreCard.tsx`, `components/ui/Popover.tsx`, `lib/scores.ts` |
| Draft note and tag | One note under the name, one "Draft" tag, and a draft footer. On a venomous snake the note explains that "Venomous" is a fact, marked draft | `components/panel/Panel.tsx` (`DraftNote`), `components/ui/Tag.tsx`, `components/panel/Sections.tsx` (`Footer`) |
| Where in Kerala | Best chance line by the owner's rule (6 Dec 2026): a confirmed park first (the editor's pick if confirmed), then the "probably here" park with the most records, else "No best park yet"; never a park with no source. The editor's months and time of day are kept when that fact is published. Then parks with evidence labels: the park's source for confirmed, "Probably here, not confirmed yet. Based on one source only:" with what it rests on (for GBIF counts: "N records within X km of the park since 2015", X from the park's `radiusKm`; for eBird: "Recorded here. On 39 of the 68 most recent eBird checklists at the park's hotspots, by 26 observers, 2019 to 2026.", with "eBird" linked to the park's first hotspot page), "No source for this park yet." With a park chosen on the map, its row comes first, marked "Your chosen park" | `components/panel/Sections.tsx` (`BestChance`, `Places`, `LinkEvidence`), `components/panel/format.ts` (`bestPark`, `orderParks`) |
| How to spot | Guided visits first, riskier ways last with a short risk note; a way at a park with no source never comes first (`orderWays`). One card pattern: the way, the park, and "Check the park is open" when there is a link; a way with no link is plain text, not a card. Draft ways carry a line under their heading (`copy/panel.ts`, `waysDraft`) | `components/panel/Sections.tsx` (`HowToSpot`), `components/panel/format.ts` |
| Trend | The trend as a word. No chart yet, so no "(see trend)" link | `components/panel/Sections.tsx` (`Trend`) |
| Relatives | Up to five relatives and up to five other places. A relative's link adds a history step (Back returns to the animal you were reading); Close still goes back to where the panel was opened (`state/store.ts`, `openAnimalBySlug(slug, { step: true })`, the entry's `depth`). Choosing a park also adds a step (`selectPark`); with the panel open it counts in the same `depth`, so Close still works | `components/panel/Sections.tsx` (`Relatives`) |
| Section bar and menu | Overview, Where, How to spot, Trend, Relatives, and a menu with "Flag for review" and "View sources" | `components/ui/SectionBar.tsx`, `components/ui/Menu.tsx`, `components/panel/Panel.tsx` |
| Panel pages | Each animal has its own page, so a shared link reads before any script runs | `pages/in/[state]/[animal]/`, `components/panel/serverData.ts` (per state), `pages/data/animals/[slug].json.ts` |

- **Copy:** `copy/panel.ts`. **Styles:** `components/panel/panel.css`. **Helpers:** `components/panel/format.ts`, `state/panel.ts`.
- **Data it reads:** `data/published/<state>/animals/<slug>.json` (on the server through `serverData.ts`; in the browser from `animalDataPath`), `public/photos/`. A `place` gives the place line first in "Where in <State>" (`copy/panel.ts`, `places.place`).
- **Built by:** `scripts/data/build-data.mjs`, with `scripts/data/evidence-ladder.mjs` for the park labels; photos by `scripts/fetch/photos.mjs`.
- **Tests:** `tests/e2e/panel.spec.ts`, `tests/e2e/decisions.spec.ts` (best chance, chosen park, Venomous, one source only, way cards), `tests/e2e/more.spec.ts` (light page, no-park page, short credit), `tests/e2e/journeys.spec.ts`, `tests/unit/scores.test.ts`, `tests/a11y/states.spec.ts`.
- **Rules:** the "How we score" page; `docs/research/2026-12-05-species-locations/README.md` (park labels); build plan section 2.4 (what each fact status shows); screens S05 to S08.

## 4. Flag for review

| Feature | What the visitor sees | Source |
| --- | --- | --- |
| Form | A dialog with a reason and a note, an optional email (only when an endpoint is set; the GitHub version asks for none), and the privacy line. The GitHub version says "Needs a GitHub account" at the top of the form and on its button (owner, 6 Dec 2026) | `components/flag/FlagDialog.tsx`, `components/flag/flagState.ts`, `components/ui/Dialog.tsx` |
| Send | A post to the endpoint. Success says "Thanks. We got your note." only if the send worked. A limit of 5 flags an hour per browser | `components/flag/send.ts` (`ctn.flags.sent`) |
| Endpoint script | The Google Apps Script the owner pastes. It adds one spreadsheet row per flag and drops spam | `tools/flag-endpoint/Code.gs`, `tools/flag-endpoint/README.md` |
| Fallback | With no endpoint set, the button reads "Continue on GitHub" and opens a pre-filled issue | `components/flag/send.ts` |

- **Copy:** `copy/flag.ts`. **Styles:** `components/flag/flag.css`.
- **Data it reads:** none. It sends the animal, section, reason, note, page and data version.
- **Built by:** nothing. The endpoint address is the repository variable `FLAG_ENDPOINT`, read by `.github/workflows/deploy.yml`.
- **Tests:** `tests/e2e/flag.spec.ts` (mocked endpoint, honeypot, failure, GitHub fallback), `tests/e2e/journeys.spec.ts`, `tests/a11y/states.spec.ts`.
- **Rules:** build plan section 2.7; owner call OD-4 in `docs/research/2026-12-04-mvp-audit/README.md`; screens S05b, S10, S18.

## 5. Static pages and the phone page

| Feature | What the visitor sees | Source |
| --- | --- | --- |
| How we score | How risk, spotting and trend are worked out, with the score words; how a park is confirmed, including the eBird rule (`#ebird`) | `pages/how-we-score.astro`, `copy/pages.ts`, `lib/scores.ts` |
| Sources | Sources, licences, how many facts are sourced, draft and checked, and every photo credit in full, each link named for its site (Wikimedia Commons or iNaturalist) | `pages/sources.astro`, `copy/pages.ts`, every state's `version.json` (counts, evidence and boundary per state; photo credits for every published photo, once each). Per state, eBird's line: what we took (counts only), the date read and eBird's credit line (`ebird-credit`) |
| Not found (404) | "We don't have this animal yet." with search and "See all animals" | `pages/404.astro`, `components/states/NotFound.tsx` |
| Page shell | Header with wordmark, search and links; skip link | `components/app/BaseLayout.astro`, `components/states/PageShell.astro`, `copy/site.ts` |
| Phone page | On a narrow screen: a note that the site works best on a computer, above the readable animal page, with no map. No "Show on map" links, the score cards stacked, and the section bar on one line that scrolls sideways (walkthrough item 12) | `components/states/PhoneNote.tsx`, `styles/phone.css`, mounted in `components/app/App.tsx` |

- **Data it reads:** every state's `version.json` and `animals/`, `public/photos/`. How we score reads park distances from every state.
- **Built by:** `scripts/data/build-data.mjs`.
- **Tests:** `tests/e2e/pages.spec.ts`, `tests/e2e/journeys.spec.ts`, `tests/a11y/states.spec.ts`, `tests/a11y/home.spec.ts`.
- **Rules:** review decision 5 (phone) in `docs/research/2026-12-05-launch-review/review.md`; screens S14 to S17 in `docs/design/README.md`; the copy review in `docs/research/2026-12-05-launch-review/reports/copy-review.md`.

## 6. Roaming animals

| Feature | What the visitor sees | Source |
| --- | --- | --- |
| Roam layer | Up to eight signature animals walking near the parks where they live, under the pins, in every state whose registry entry has `roam: true` (Kerala; Goa since G7: gaur, great hornbill and Malabar giant squirrel, at confirmed and likely parks only). None at the view of the whole state; they appear from the first zoom step in, or whenever a park is chosen (owner, 6 Dec 2026; `atStateView` in `runtime.ts`) | `components/roam/RoamLayer.tsx`, `components/roam/roam.css` |
| Runtime | One canvas, at most 30 frames a second, a budget that stops crowding. Zooms are written for Kerala's tiles and move up by `zoomShift` in a deeper state (Goa +2); pixel values are the same in every state. It fetches only the shown state's land mask | `components/roam/runtime.ts`, `components/roam/links.ts` (`linkedParks` with statuses), `components/roam/species.ts` |
| Vendored engine and roam world | The character engine and the roam world, copied in, never edited by hand. One land mask per state: `roam/masks-<state>.json` (Kerala's from the roam world's own grid, unchanged; Goa's read from its tiles at tile zoom 12, 1/750 degree cells) | `src/vendor/characters/` (written by `scripts/vendor-characters.mjs`, with `VENDOR.json` and `extents.json`) |
| Pause | A "Pause animals" button, remembered. Reduced motion starts paused. Shown at the state view too, so the controls never shift and the choice can be made before zooming in | `components/roam/index.tsx`, `state/store.ts` (`ctn.animals.paused`) |
| Switches | `?animals=on` or `?animals=off` for one tab; `?month=7` shows the purple frog (June to September) in any month; `?month=now` resets | `state/roam.ts` (`ctn.animals.switch`, `ctn.animals.month`) |
| Build switch | `PUBLIC_ROAMERS` is `on` (default), `query` or `off` | `state/roam.ts`, `components/roam/index.tsx`, `src/env.d.ts` |

- **Copy:** `copy/roam.ts`. **Overview of the adapter:** `components/roam/README.md`.
- **Data it reads:** the published index (parks, which animals live there and each link's status), `src/vendor/characters/data/`, `src/vendor/characters/roam/masks-<state>.json`.
- **Built by:** `scripts/vendor-characters.mjs`; Kerala's source grid by `docs/design/characters/roam/data/build_data.py`, Goa's from `public/tiles/goa/`.
- **Tests:** `tests/e2e/roam.spec.ts` and `tests/perf/roam.spec.ts` (each runs for every roaming state), `tests/unit/roam-links.test.ts`; the roam world has its own simulation in `docs/design/characters/roam/sim/run.mjs`.
- **Rules:** `docs/research/2026-12-05-character-study/README.md` (ROAM, BUD, CTX, ACC rules), `docs/research/2026-12-05-character-study/adr-character-engine.md`, build plan section 2.6 (the gate to turn roamers on).

## 7. The character engine and art

| Part | What it is | Where |
| --- | --- | --- |
| Engine v2 | A Canvas 2D engine that animates a character stored as JSON. The pose interface is `update(dt, {speed, heading, state})` and `draw(ctx, x, y, scale, light)` | `docs/design/characters/v2/engine/` |
| Data format | One JSON file per species: parts, surfaces, bones, legs, chains, poses, clips, gait, palette. Documented with its body plans | `docs/design/characters/v2/README.md`, `docs/design/characters/v2/data/` |
| Authoring tools | Scripts that wrote the first files from point lists. The JSON is the source from here on | `docs/design/characters/v2/tools/` |
| Renders | Sheets, walk strips, idle poses and GIFs per species | `docs/design/characters/v2/renders/`, made by `docs/design/characters/v2/render/render.mjs` |
| Review files | One file per species and round from a reviewer who did not make the art. Three rounds at most | `docs/design/characters/v2/review/` |
| Gates | Scripted checks: paw slide, loop seam, self-intersection, joint limits, frame time, 48 px silhouette difference | `docs/design/characters/v2/tests/run.mjs`, `docs/design/characters/v2/tools/gates-roamers.mjs` |
| Roam world | Where roamers walk, in longitude and latitude, with land masks | `docs/design/characters/roam/` (`roam.js`, `data/`, `sim/`) |
| First pass (v1) | The earlier engine and the guide sketches. Kept as the "before"; not used by the app | `docs/design/characters/engine/`, `docs/design/characters/render/`, `docs/design/characters/renders/` |

- **Eight species:** elephant, tahr, macaque, hornbill, squirrel, gaur, peafowl, purple frog.
- **Tests:** `docs/design/characters/tests/gait.test.mjs` (v1), `docs/design/characters/v2/tests/` (v2).
- **Rules:** `docs/research/2026-12-05-character-study/plan.md`, `README.md`, `fable-plan.md` and `adr-character-engine.md`. The guides (Thavala, Kaaka, Aana) are not in the demo.

## 8. The data pipeline

| Part | What it is | Where |
| --- | --- | --- |
| States | `states/registry.json` lists the states in order (Kerala, then Goa): slug, id, name, data root, tiles and outline. `scripts/data/states.mjs` reads it; bounds and zoom come from each state's `tiles/meta.json`, the park list from its park folder. Every data and fetch script takes `--state <slug>` | `states/registry.json`, `scripts/data/states.mjs` |
| Curated files | One JSON file per animal and per park, plus towns. A park file may name its eBird hotspots (`ebird_hotspots`, not a fact, never published). Every fact has a status (draft, sourced, checked) and a basis. Optional `venomous` (value `true`, draft, "General knowledge, not checked.") on the nine venomous snakes. Featured animals in `animals/`, light "More to spot" records (`tier: "more"`) in `animals-more/` | `data/curated/animals/`, `data/curated/animals-more/` (notes `NOTES-M3a.md`, `NOTES-M3b.md`, `NOTES-M5-photos.md`), `data/curated/parks/`, `data/curated/towns.json` |
| Schema | The one schema for build, tests and fetchers. `schemasFor(state)` gives the schemas for one state (its park slugs, its box, its id); the plain exports are loose, for types. `CuratedLightAnimal` is the lighter record: name, risk, parks (may be empty), one "look for" line, photo. A featured record may have no park if it has `place` (`estuary-river`, `coast`, `sea`). `kindGroup()` maps a kind word to a kind chip | `scripts/data/schema.mjs` |
| Tiers and the photo rule | The folder sets the tier. An animal with no photo is not published and is listed in `version.json` (`unpublished`). A light animal with no park counts on no pin | `scripts/data/build-data.mjs` |
| Build | Merges curated, source snapshots, evidence and audit into the published files, once per state in registry order (`--state <slug>` for one) | `scripts/data/build-data.mjs` |
| Shared animals | A slug means one animal. The first state in the registry that has it owns the worldwide facts (names, photo, risk, trend, food, relatives, also found in, look for, venomous, kind); a later state keeps only its parks, park notes, place, best chance, how to spot, ways to see and spotting. A disagreement is a warning, and the owner wins | `scripts/data/build-data.mjs` (`ownersBefore`, `WORLDWIDE_ANIMAL_FIELDS` in `schema.mjs`) |
| Validation | Fails the build on bad data: unknown park, more than 5 relatives, photo with no licence, a URL on a draft fact, a featured animal with no park and no place, an out-of-date `states.json` | `scripts/data/validate.mjs` (`npm run check:data`) |
| Evidence ladder | Four tiers of proof for "this animal lives in this park". It labels each link confirmed, likely or unconfirmed. Each state's own files. eBird counts (E1) are a community source: tier 2 at 5 or more sampled checklists from 3 or more observers, else tier 3; counted once with iNaturalist and GBIF (`ebirdSource`) | `scripts/data/evidence-ladder.mjs`, `data/evidence/park-evidence.json`, `data/evidence/sources.json` (Goa: `states/goa/data/evidence/`) |
| Fact status | Draft (a model wrote it), sourced (a script fetched it), checked (a named person compared it with a source). Nothing is checked yet | `scripts/data/schema.mjs`; display rules in build plan section 2.4 |
| Blind audit | A second model's answers, and the disputes that hide a fact | `data/audit/blind.json`, `data/audit/disputes.json`, `data/audit/verification.json` |
| Published files | Per state: `index.json`, one file per animal in `animals/`, and `version.json` with fact counts. `states.json` lists the states for the state menu (slug, id, name, animal and park counts, bounds, zoom range, data version). Generated and git-ignored | `data/published/<state>/`, `data/published/states.json` |

- **Tests:** `tests/unit/data-build.test.ts` (tier rules use the fixtures in `tests/unit/fixtures/animals-more/`), `tests/unit/evidence-ladder.test.ts`, `tests/unit/states.test.ts` (registry, per-state build on fixture states, shared animals, place with no park, the first state's output pinned).
- **Rules:** build plan section 2.4; `docs/research/2026-12-05-more-animals/README.md` sections 4, 5 and 7; `docs/research/2026-12-05-species-locations/README.md`; `docs/research/2026-12-05-launch-review/reports/data-audit.md`.

## 9. Fetch scripts and the Refresh data workflow

| Part | What it does | Where |
| --- | --- | --- |
| Wikidata | Names, Red List category, park coordinates and areas. Logs disagreements for a person | `scripts/fetch/wikidata.mjs`, `data/sources/wikidata.json`, `data/sources/wikidata-report.json` |
| Photos | Fetches Commons photos, credits and licences; makes three WebP sizes; strips email addresses from credits. Covers the 40 featured animals only. The 74 light photos (17 from iNaturalist) were fetched once by `scripts/candidates/`; their credits live in the curated files and reach `data/published/animals/`, not `commons.json` | `scripts/fetch/photos.mjs`, `data/sources/commons.json`, `data/sources/commons-report.json`, `public/photos/` |
| Candidates (one-off) | The scripts and shortlists that made the 74 light records: Wikidata names and risk, Commons and iNaturalist photos, iNaturalist risk values, "look for" lines. Read before adding animals | `scripts/candidates/`, `data/candidates/` |
| GBIF | Counts precise records near each park. Blurred records never confirm a link. Run it for new animals before the build (`--only <slugs>`; `--listed-parks` counts only the parks a record lists, about five times faster) | `scripts/fetch/gbif.mjs`, `data/sources/gbif-evidence.json`, `data/sources/gbif-report.json` |
| eBird (E1) | Counts, per park, the recent checklists (at most 40, last 10 years) at the park's own eBird hotspots (park file `ebird_hotspots`, within the park radius or 3 km) that include each curated bird, and the observers behind them. Counts, dates and hotspot ids only. One request every 5 s; a refusal waits 60 s once, then stops and keeps the snapshot; unchanged hotspots under 30 days old are not read again. Needs an eBird key (the sandbox proxy adds it; the workflow has none, so the runner runs it only when named: `--steps ebird`). Suggestions at parks a record does not list go to the report | `scripts/fetch/ebird.mjs`, `data/sources/ebird-evidence.json`, `data/sources/ebird-report.json` (Goa: `states/goa/data/sources/`) |
| Links | Checks the web links in the data | `scripts/fetch/links.mjs`, `data/sources/links-report.json` |
| Runner and summary | Runs the steps and writes a readable summary of what changed. One state per run: `--state <slug>`, Kerala by default; the root is the state's (`states/goa` for Goa) | `scripts/fetch/refresh.mjs`, `scripts/fetch/summary.mjs`, `scripts/fetch/lib/` |
| Workflow | Runs the steps in GitHub, pushes `data/sources/` and `public/photos/` to a branch `data/refresh-<date>` for review. It never pushes to `main` | `.github/workflows/data-refresh.yml`, `data/refresh-request.json` |

- **Tests (offline, on fixtures):** `tests/unit/fetch-wikidata.test.ts`, `tests/unit/fetch-photos.test.ts`, `tests/unit/fetch-gbif.test.ts`, `tests/unit/fetch-ebird.test.ts`, `tests/unit/fetch-links.test.ts`, with `tests/unit/fixtures/`.
- **Rules:** build plan task T06 and section 2.4; the learnings on blurred sightings, Wikimedia rate limits and credits.

## 10. Base map tile building

- **What:** the relief tiles (256 px WebP, tile zoom 6 to 11) and the outline file. MapLibre zoom is tile zoom minus 1.
- **Where:** `scripts/tiles/` (`build.sh`, `fetch.py`, `rivers.py`, `outline.py`, `render.py`, `check.py`, `maplibre-shot.mjs`). Adapted from `docs/design/branding/basemaps/build/`, which stays unchanged. Output: `public/tiles/kerala/` and `public/geo/kerala-outline.geojson`. Goa's tiles were built by `states/goa/scripts/tiles/` and now live in `public/tiles/goa/` (that script still writes to its old folder).
- **Rules and rebuild steps:** `scripts/tiles/README.md`. The look comes from `docs/design/branding/basemaps/README.md`.
- **Tests:** `check.py` gates inside the build; the map tests in `tests/e2e/map.spec.ts` load the tiles.

## 11. The design system

| Part | Where |
| --- | --- |
| Tokens (colour, type, space, radius, focus, motion) | `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/fonts.css` (self-hosted fonts) |
| UI components | `src/components/ui/` (index in `src/components/ui/index.ts`), styles in `src/styles/ui.css` |
| Kit page: every component in every state, not linked from the site | `src/pages/dev/kit.astro`, `src/components/ui/kit/KitDemos.tsx`, served at `dev/kit/` |
| Rules, contrast tables, differences from the drawn screens | `DESIGN.md` |
| Drawn screens S01 to S18 and the journey | `docs/design/README.md`, `docs/design/final/screens/` |
| Branding concepts (history) | `docs/design/branding/` |

- **Tests:** `tests/visual/kit.spec.ts`, `tests/visual/screens.spec.ts`.

## 12. Tests and checks

| Kind | What it covers | Command | Where |
| --- | --- | --- | --- |
| Unit | Declutter, scores, search, URL, store, data build, evidence ladder, fetchers | `npm run test:unit` | `tests/unit/` |
| End to end | The nine user journeys (J1 to J9 in build plan section 5) and each area, on the built site under the base path | `npm run test:e2e` | `tests/e2e/` |
| Smoke | The small set the deploy runs | `npm run test:smoke` | tests tagged `@smoke` |
| Accessibility | axe on the main states, keyboard and zoom checks | `npm run test:a11y` | `tests/a11y/` |
| Visual | Screenshots of the kit and the main screens. Linux-only baselines, so local only | `npm run test:visual` | `tests/visual/` |
| Performance | Largest paint and roam frame time | `npm run test:perf` | `tests/perf/` |

`npm run check` runs, in order: `check:data` (build and validate the data), `check:copy` (`scripts/check/copy-lint.mjs`: em dashes, exclamation marks, US spellings, banned words), `check:external` (`scripts/check/no-external.mjs`: no request outside the base path or host), `check:types`, `test:unit`, and the size budget (`scripts/check/size-budget.mjs`, skipped if there is no `dist/`). Run `npm run check:size` after a build; the first-view script line counts the map library and fails above 500 KB gzip (owner, 6 Dec 2026), with the page script and the map library printed under it. Config: `playwright.config.ts`, `vitest.config.ts`. The test plan is in build plan section 5.

## 13. Deploy

- **Workflow:** `.github/workflows/deploy.yml`, "Deploy demo". It checks, builds, runs the smoke tests and publishes `dist/` to GitHub Pages.
- **Runs only when started by hand**, so work in progress on `main` never goes live (see `docs/learnings.md`).
- **Switches (repository variables):** `FLAG_ENDPOINT` (the flag endpoint address) and `ROAMERS` (`on`, `query` or `off`; unset means `on`).
- **Address:** `https://tonyjoyk.github.io/closetonature/`. The base path comes from `SITE_BASE` (default `/closetonature/`) in `astro.config.mjs`. Every URL in the code goes through `src/lib/url.ts`.
- **Steps for the owner in GitHub:** build plan section 6.2.
- **Search engines:** every page carries `noindex` until facts are checked.

## 14. Licences and credits

- **Files:** `LICENSE` (MIT, code), `LICENSE-content.md` (CC BY 4.0, our text, data and art), `NOTICE.md` (every third-party source).
- **On screen:** the Sources page (`src/pages/sources.astro`) and a short credit in the map corner (the credit line is in `public/tiles/<state>/meta.json`).
- **Rules:** launch review section 7 (licence duties); `docs/learnings.md` (licensing).

## 15. The Goa workspace

- **What:** Goa's data is built under `states/goa/` with the same file shapes as Kerala. The main build reads it (`data/published/goa/`) and the app shows it at `in/goa/` since G6b (section 0). No roaming animals in Goa yet (G7).
- **Where:** `states/goa/README.md` (plan G1 to G8 and rules), `states/goa/data/curated/` (animals, parks, towns, and the notes `NOTES-G1.md`, `NOTES-G2.md`), `states/goa/data/sources/`, `states/goa/scripts/`. Tiles, outline and photos moved to `public/` in G6b.
- **Requirements:** `_bmad-output/future/goa/prd-epic.md`, `_bmad-output/future/goa/research/inputs.md`.
- **Next step:** G7 (roaming animals for Goa: per-state land masks), then the G8 audit. Report: `states/goa/REPORT-G6b.md`.

## 16. Planning docs and BMAD output

| What | Where |
| --- | --- |
| Docs index and conventions | `docs/README.md` |
| Decision-first standard | `docs/standards/decision-first-docs.md` |
| How BMAD is customised here | `docs/bmad-customizations.md`, `_bmad/custom/`, `_bmad/config.toml` |
| First exploration (superseded for screens) | `docs/ideation/README.md` |
| Audit, owner decisions OD-1 to OD-5 | `docs/research/2026-12-04-mvp-audit/` |
| Launch review, build plan and task reports | `docs/research/2026-12-05-launch-review/` |
| Character study | `docs/research/2026-12-05-character-study/` |
| Evidence for park links | `docs/research/2026-12-05-species-locations/README.md` |
| Plan for about 100 animals, and what was built (section 7) | `docs/research/2026-12-05-more-animals/README.md`, `shortlist.md` |
| Independent audit of the 74 light records (photos, names, lines, risk) and what was fixed | `docs/research/2026-12-05-more-animals/audit-m5.md`, `data/curated/animals-more/NOTES-M5-photos.md` |
| Future versions: nature digest and Goa (planned, not started) | `_bmad-output/future/README.md` |
| BMAD skills (never edit) | `.claude/skills/` |

## Known gaps and open items

From `docs/research/2026-12-05-launch-review/reports/integration.md`, `reports/test-report.md` and `docs/learnings.md`. Check those files for the latest state before you act.

**Data**

- Nothing is "checked" by a person. Every fact is draft or sourced. Who checks facts after the demo is open (OQ-L3 in the launch review).
- Neyyar (5 light animals) and Shendurney (1) have few animals and are dots at the first view. A person should review the `gbif_only` suggestions in `data/sources/gbif-report.json` and the `parks_missing` entries in `data/audit/disputes.json`.
- The great hornbill's curated "Best chance" (Thattekad, with months) is held because the blind audit disputes the park. The panel now names a park by the owner's rule (Periyar, confirmed), without months.
- The king cobra's risk category is hidden after the 2024 species split.
- The four small bird sanctuaries count GBIF records within 0.2 to 1.1 km. The round 10 km circle is still used for Thattekad, Aralam, Chinnar, Eravikulam, Silent Valley and Idukki, about 12 times the area of Thattekad (final review F2, decision 1C at the next refresh). The panel and "How we score" now say the distance. Wikidata coordinates are wrong for Thattekad, Kumarakom and Neyyar (curated values are kept).
- The flag endpoint is not set on the live site, so flags go to GitHub (owner decision 7).
- The Vazhachal 2026 survey lists the Malabar grey hornbill as Least Concern; our file says Vulnerable (OQ-2 in the species-locations doc).

**App**

- Panel photos shown whole leave paper-coloured bands at the sides. A focal point per photo would be better.
- No "(see trend)" chart until a count series is sourced.
- Periyar (75 animals) has its photo pin at 1280 x 720 (F5 try 2, re-applied 6 Dec 2026). Thattekad (63) stays a dot there: its pin would cover another park's point, which the rule never allows.
- No roamers at the whole-state view (owner, 6 Dec 2026). One zoom step in at 1280 x 720 shows about four at once (final-fixes-2.md).
- There is no "Skip to map" link; only "Skip to the animal list".

**Tests**

- Visual baselines are Linux-only, so CI must not run them. No phone snapshot. Roamers are off, not paused, in the snapshots.
- No pixel check for reduced motion. Location allowed, denied and outside Kerala are tested at card and list level, not with a real permission prompt.
- Largest paint is measured on localhost only. Only Chromium is tested; the owner should try Safari and Firefox once.
- Two map tests are time-fragile under machine load and are marked slow.

**Process and docs**

- The first-view script is about 485 KB gzip against the 500 KB budget, 438 KB of it the map library. Little room is left (`docs/learnings.md`).
- Kerala is hard-coded in the schema and scripts (park list, bounding box, routes, tile bounds). The multi-state step (G6) makes the state a setting.
- The nature digest and Goa are planned and not built. "More to spot" animals never roam (OQ-1 in the more-animals plan).
