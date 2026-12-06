# G6b: the app for more than one state

Report of the build agent, 6 Dec 2026, saved by the coordinator (the agent could not write this file itself). Design: [G6-design.md](G6-design.md), sections 3, 5 and the G6b row of section 6. Before it: [REPORT-G6a.md](REPORT-G6a.md).

## For decision

### Summary

- **What was built:** Goa is at `in/goa/` beside Kerala, with its own map, list, animal pages, data and words. The state name in the header is a small menu (Kerala, Goa).
- **Kerala:** every address is the same. Its published data is the same byte for byte. Its screens differ only in the header (the menu), checked against baselines made from the commit before G6b. How we score also changed one phrase it had to ("in Kerala" became "in the state").
- **Gates:** `npm run check`, `npm run build`, `npm run check:size` (both states), all browser tests (204 passed, 1 skipped as before), 217 unit tests. The coordinator ran them again with the same result.
- **All twelve items built.** Roaming animals stay Kerala-only (G7).
- **Look at:** the state menu is a pill button where "Kerala" was plain text. Goa's "Maharashtra" and "Karnataka" labels rarely show at the whole-state view.

### Decisions needed

None for the owner. Calls made inside the design, which the owner may change:

| Call | Chosen | Why |
| --- | --- | --- |
| Which box says "the visitor is in another state" | The state's own box (`view` in the registry, from its outline), not the tile bounds in `states.json` | Kerala's tile bounds reach Mangalore and Coimbatore; "You are in Kerala" there would be wrong. |
| "Also found in" when the owner state is not in its list | The owner state is added first anyway | The animal is in the owner state by definition. |
| Where Mhadei's note shows | Under the park's name in the panel ("Where in Goa"), and under the list heading when the park is chosen | The park's kind is not shown anywhere on screen. Map labels stay short. |
| The state menu on a phone | Hidden, as "Kerala" was | Keeps the phone header as it was. |
| Pages about every state (Sources, How we score, 404) | The header ticks the default state; the back link goes to it | One page each. |

### What changed since last version

- First version.

### Open questions

- Should the phone header show the state menu? (Today: no.)
- `check:copy` lints Kerala's curated words only, not Goa's. Widen it?
- Two neighbouring Goa parks can show the same animal's photo on their pins. Should pins prefer different photos? (Seen by the coordinator.)

--- Below this line: build details for the coding agent ---

## 1. Items

| # | Item | Built | Notes |
| --- | --- | --- | --- |
| 1 | Routes | Yes | `src/pages/in/[state]/index.astro`, `src/pages/in/[state]/[animal]/index.astro`; the base page shows the default state. Data: `data/<state>.index.json`, `data/animals/<slug>.json` (default state), `data/goa/animals/<slug>.json`. `serverData.ts` reads every state's folder; `writeLegacyAnimals` and `data/published/animals/` are gone. 160 pages. |
| 2 | One helper for addresses | Yes | `regionPath`, `animalPath`, `animalUrl`, `animalDataPath` in `src/lib/url.ts`. |
| 3 | State in the island | Yes | `StateApp.astro` passes `index` and `region`; the store keeps `region` (`src/state/region.ts`). Recent key: `ctn.list.recent` for Kerala, `ctn.list.recent.goa` for Goa. Paused choice shared. |
| 4 | Words | Yes | All state strings in `src/copy/` are functions of the name. Place lines and tile short forms (`places.place`, `list.placeShort`). New `check:copy` rule: no state name written out in `src/`. |
| 5 | Tiles, outline, photos | Yes | Tiles in `public/tiles/<state>/`; Goa outline in `public/geo/`; 8 Goa-only photos in `public/photos/`; 5 stale shared copies deleted. `engine.ts` reads each state's `meta.json`; park, label and town zooms shift by `minzoom - 6`. |
| 6 | State menu | Yes | `src/components/app/StateMenu.tsx` uses `Menu`. Plain links before script. |
| 7 | Location card | Yes | `otherStateAt` against each other state's `view`. "You are in Goa." plus one link. No jump. |
| 8 | Also found in | Yes | `alsoFoundFor` in `scripts/data/build-data.mjs`; unit tests. Kerala output unchanged. |
| 9 | Parks | Yes | Optional `status_note` fact; Mhadei's words moved from `kind.basis`. |
| 10 | Sources, How we score, NOTICE, README | Yes | Per-state counts, evidence and boundary on Sources; photo credits for both states. |
| 11 | Checks | Yes | `size-budget.mjs` loops over `states.json`; `no-external.mjs` checks every built page. |
| 12 | Roaming animals | Off for Goa | `roam: false` in the registry hides the layer, Pause and the key line. |

## 2. Size budget (gzip)

| | Kerala | Goa | Budget |
| --- | --- | --- | --- |
| First-view script, map library counted | 488.0 KB | 488.0 KB | 500 KB |
| Roam chunk | 31.0 KB | not loaded | 40 KB |
| Home HTML and CSS | 38.8 KB | 29.0 KB | 60 KB |
| Index JSON | 8.8 KB | 2.7 KB | 60 KB |
| First-view tiles | 19.1 KB (zoom 7) | 31.5 KB (zoom 9) | 400 KB |

## 3. Snapshots

- Added: `goa-home`, `goa-animal` (Indian pangolin), `goa-coast-animal` (olive ridley turtle).
- Changed: all eight Kerala screens, in the header only, proved against baselines built from the commit before G6b.

## 4. For G7 (roaming animals for Goa)

- Set `"roam": true` for Goa in the registry.
- Build a mask per state (`masks.json` is Kerala-only, imported in `runtime.ts`). `scripts/vendor-characters.mjs` reads Kerala's outline only; point it at Goa's outline and tiles (tile zoom 8 to 13).
- The runtime's state-view rule already uses the state's own view box. Sizes and slack were tuned for Kerala; Goa is two zoom steps deeper.
- Parametrise the `inKerala` helper in `tests/e2e/roam.spec.ts`.
- Check the peafowl rule against Goa's parks.

## 5. Not done

- `states/goa/scripts/tiles/` still writes to `states/goa/public/tiles/`; change its output before re-running it.
- `check:copy` does not lint Goa's curated words.
- Goa's "Maharashtra" and "Karnataka" labels are mostly hidden at 1280 x 720; their positions are in the registry.
