# G6a: the data build for more than one state

Report of the build agent, 6 Dec 2026, saved by the coordinator (the agent could not write this file itself). Design: [G6-design.md](G6-design.md).

## For decision

### Summary

- **What was built:** the data build, validation and fetch scripts now work per state, from `states/registry.json`.
- **Kerala:** its published files are the same as before, byte for byte (gate G6a-1). The built site is the same page for page.
- **Goa builds:** 40 animals at the time, 6 parks, 8 towns (39 animals after the audit held one back).
- **Gates:** `npm run check`, `npm run build`, `npm run check:size`, all browser tests (187 passed, 1 skipped, no snapshot updated).
- **Not done here (G6b):** routes, words, tiles, the state menu.

### Decisions needed

None for the owner. Calls made inside the design, which the owner may change:

| Call | Chosen | Why |
| --- | --- | --- |
| The owner state lacks a worldwide fact (for example a Kerala light record has no trend) | The other state keeps its own value | Nothing contradicts it. |
| The owner state's audit disputes a worldwide fact (the tiger's trend, the king cobra's risk) | Held back in every state | A slug means one animal. |
| How Goa's evidence reaches the ladder | A Goa source list in Kerala's shape, `data/evidence/sources.json` | The ladder only counts listed sources. Its rules are unchanged. |
| "Also found in" naming the state being shown (12 animals) | Settled by the coordinator: the build leaves out the state being shown and puts the other state first (done in G6b) | A Goa page must not say "Also found in: Goa". |
| The ladder rates 13 Goa links lower than the research file | Settled by the coordinator: accept the ladder's result | The stricter reading is the honest one. |

### What changed since last version

- First version.

### Open questions

- None.

--- Below this line: build details for the coding agent ---

## 1. What was built

- `states/registry.json`: default Kerala (`IN-KL`, root `.`), Goa (`IN-GA`, root `states/goa`), each with `tiles` and `outline`.
- `scripts/data/states.mjs`: `loadRegistry`, `getState`, `stateArg`, `inBox`. For each state: the tile meta file (`public/<tiles>/meta.json`, else `<root>/public/tiles/meta.json`), bounds, zoom range, the outline file, the park list (files in `<root>/data/curated/parks/`).
- `scripts/data/schema.mjs`: `REGION`, `PARK_SLUGS`, `KERALA_BBOX` are gone; `schemasFor(state)` builds the schemas that depend on a state. New: `PLACES`, `Place`, optional `place`, `WORLDWIDE_ANIMAL_FIELDS`, `STATE_ANIMAL_FIELDS`, `PublishedStates`, `StateIndex`.
- `scripts/data/build-data.mjs`: builds each state in registry order (`--state <slug>` for one); writes `data/published/<state>/` and `data/published/states.json`; shared animals; the `place` rule; `photoExists` looks in `<root>/public/photos/` and the repo's `public/photos/`.
- `scripts/data/validate.mjs`: checks each state against its own outline, and `states.json`.
- Fetch scripts: all take `--state` (default Kerala). The photo step skips animals an earlier state owns and tries large thumbnails before the original. None were run.
- Readers: `src/lib/published.ts` reads `data/published/kerala/` and adds `loadStates()`; `src/lib/types.ts` adds `StateIndex`, `PublishedStates`, `StateSummary`, `Place`.

## 2. Gate G6a-1

`cmp` on Kerala's `index.json` and `version.json`, and `diff -r` on the 114 animal files, against a copy taken before any change: no difference. A build of the old commit in a separate worktree gave the same `dist/` apart from one renderer chunk's file name.

## 3. What G6b needs to know

- Published paths: `data/published/<state>/index.json`, `animals/<slug>.json`, `version.json`; `data/published/states.json`. Temporary: `data/published/animals/`, a copy of Kerala's animal files for `src/components/panel/serverData.ts`; point that file at the state folder, then delete `writeLegacyAnimals`.
- `states.json`: `{ default, states: [{ slug, id, name, animals, parks, bounds: [west, south, east, north], minzoom, maxzoom, dataVersion }] }`. Zooms are tile zooms (MapLibre zoom is tile zoom minus 1).
- The island gets the state slug as a prop and fetches `data/<state>.index.json`. Kerala's animal records stay at `data/animals/<slug>.json`; Goa needs its own address, because a shared slug has different parks in each state.
- `place`: `estuary-river`, `coast` or `sea`, written only when present. Such an animal may have no park and counts on no pin.
- Five Goa featured animals are Kerala light records, so their Goa record carries Kerala's `look_for` line: barking deer, black-footed grey langur, flame-throated bulbul, grey slender loris, hump-nosed viper.
- Goa-only photos are still in `states/goa/public/photos/`.

## 4. Kerala-only spots left for G6b and G7

| Where | What to do |
| --- | --- |
| `src/components/panel/serverData.ts` | Reads the old path |
| `src/lib/published.ts` | Kerala's paths are fixed |
| `src/pages/data/kerala.index.json.ts` | Keep this address and add one per state |
| `src/lib/url.ts` | `REGION_PATH` |
| `src/pages/in/kerala/` | Routes |
| `src/copy/*.ts` | About 30 lines say "Kerala" |
| `src/components/map/engine.ts` | Imports `public/tiles/meta.json` |
| `scripts/check/size-budget.mjs` | Checks Kerala's pages only |
| `scripts/tiles/common.py`, `scripts/tiles/check.py` | Kerala's tile scripts |
| `scripts/vendor-characters.mjs` | Kerala's outline for the roaming animals (G7) |
| `tests/e2e/roam.spec.ts` | `inKerala` test helper |

## 5. Goa copies of scripts

Now redundant (the main scripts do the job with `--state goa`): `states/goa/scripts/fetch/` and the two validators. Still unique: `fetch/no-park-animals.mjs`, `build-g1.mjs`, the three `fetch-*.mjs` helpers, `polite-fetch.mjs`, `scripts/tiles/`. All stay where they are.
