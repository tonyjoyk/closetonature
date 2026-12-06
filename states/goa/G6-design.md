# G6: making the app work for more than one state

Design for wiring Goa into the app, written by the coordinator on 6 Dec 2026 after the owner said "start Goa". The owner's four Goa decisions are recorded in [data/evidence/README.md](data/evidence/README.md).

## For decision

### Summary

- **What:** the app gets a state setting. Kerala keeps every address it has; Goa appears at `in/goa/`. A visitor switches state from the header.
- **For whom:** the build agents (G6a, G6b, G7) and the reviewers (G8). Nothing here needs the owner now.
- **Why now:** the Kerala demo passed its final review, and Goa's data, tiles, photos and evidence are built in `states/goa/`.
- **Scope:** two states, one map per state, the same screens and rules. No combined India map, no new screens except the state menu.
- **Biggest risk:** changing Kerala by accident. The first gate is that Kerala's published data is the same before and after, file for file.

### Decisions needed

None. These were the coordinator's design calls, made under the owner's "go with the recommendations". The owner may change any of them.

| Call | Chosen | Why |
| --- | --- | --- |
| Address of the first page | The base address keeps showing Kerala. Goa is at `in/goa/`. | Every link shared so far keeps working. |
| How a visitor changes state | The state name in the header becomes a small menu: Kerala, Goa. | One control, always in the same place, works by keyboard. |
| A visitor whose location is in the other state | The location card says so and offers one link to that state. | Honest and one click; no automatic jump. |
| One map or two | One map per state, each with its own tiles and zoom range. | Goa is a tenth of Kerala's size and needs deeper zoom. |
| An animal in both states | One slug, one photo, one set of worldwide facts; each state has its own parks, best chance, how to spot and ways to see. | A shared link means the same animal everywhere. |

### What changed since last version

- First version.

### Open questions

- Should the base address one day ask "which state?" once there are three or more? (OQ-1)
- Should "More to spot" exist for Goa? Goa has 40 featured animals and no light entries yet. (OQ-2)

--- Below this line: build details for the coding agent ---

## 1. The state registry

One file, `states/registry.json`, read by scripts and by the app at build time:

```json
{
  "default": "kerala",
  "states": [
    { "slug": "kerala", "id": "IN-KL", "name": "Kerala", "root": ".", "tiles": "tiles/kerala", "outline": "geo/kerala-outline.geojson" },
    { "slug": "goa", "id": "IN-GA", "name": "Goa", "root": "states/goa", "tiles": "tiles/goa", "outline": "geo/goa-outline.geojson" }
  ]
}
```

- `root` is where the state's `data/curated`, `data/evidence`, `data/sources` and `data/audit` live. Kerala's stay where they are.
- Bounds, zoom range and the park list come from the state's own files (`tiles/<state>/meta.json`, the park folder). The hard-coded `REGION`, `PARK_SLUGS`, bounding box, `inKerala` test and `/kerala/i` filter in `scripts/data/schema.mjs` and `scripts/fetch/` become functions of a state. The full list of Kerala-only spots is in `docs/learnings.md`, "Building for more states".
- Every script takes `--state <slug>` (default: all states for the build, Kerala for a fetch).

## 2. Data build

- `scripts/data/build-data.mjs` runs once per state and writes `data/published/<state>/index.json`, `data/published/<state>/animals/<slug>.json` and `data/published/<state>/version.json`, plus `data/published/states.json` (slug, name, counts, bounds) for the state menu.
- **Gate G6a-1:** before any other change, save a copy of today's `data/published/` for Kerala. After the change, Kerala's `index.json`, every animal file and `version.json` must be the same as that copy, byte for byte, apart from the file paths. A unit test keeps this true with a small fixture; the one-off comparison goes in the report.
- **Shared animals.** A slug means one animal. The first state in the registry that has the record owns its worldwide facts: names, risk, trend, food, relatives, also found in, look-for, venomous, photo. Another state's record supplies only the state parts: `parks`, `park_notes`, `best_chance`, `how_to_spot`, `ways_to_see`, `spotting`. If the two records disagree on a worldwide fact, the build warns and uses the owner state's value. Goa's full records stay as they are on disk; nothing is deleted.
- **Slugs to reconcile first** (Goa names differ for an animal Kerala already has): `hump-nosed-pit-viper` is Kerala's `hump-nosed-viper`; `indian-muntjac` is Kerala's `barking-deer`. Check the others by scientific name. A Goa record takes Kerala's slug.
- **Photos.** One folder, `public/photos/`. Goa's photos for animals Kerala lacks move there. For a shared animal, Kerala's photo is used.
- **An animal with no park.** A featured record may now have an empty park list if it has `place` set to one of `estuary-river`, `coast`, `sea`. The panel then says, for example, "Found in Goa's estuaries and rivers. No sanctuary is named for it yet." (owner's Goa decision 1). It counts on no pin. Copy lives in `src/copy/`.
- **Evidence.** The ladder reads the state's own `data/evidence/` and `data/sources/gbif-evidence.json`. Goa has no tier 2 (see its evidence README); the ladder's rules do not change.

## 3. The app

- **Routes.** `src/pages/in/[state]/index.astro` and `src/pages/in/[state]/[animal]/index.astro` with static paths from the registry. `src/pages/index.astro` keeps showing the default state. `data/<state>.index.json` is served for each state; `data/kerala.index.json` keeps its address.
- **One helper for addresses.** `REGION_PATH` in `src/lib/url.ts` becomes `regionPath(state)`; the rule that only `url()` builds site paths stays.
- **State in the store.** The island gets its state from the page (a prop), never from a global. Storage keys that are per state (`ctn.list.recent`, the paused choice can stay shared) take the state in their name; Kerala keeps today's key so nobody loses their row.
- **Words.** Every string in `src/copy/` that says "Kerala" becomes a function of the state's name. `npm run check:copy` gains a rule: no state name written out in `src/` outside the registry and tests.
- **Tiles and outline.** `public/tiles/<state>/` and `public/geo/<state>-outline.geojson`. Kerala's tiles move to `public/tiles/kerala/` in one commit with nothing else in it. Goa's come from `states/goa/public/`.
- **State menu.** The state name in the header becomes a menu button (the existing `Menu` component): "Kerala", "Goa", the current one ticked. Choosing one goes to that state's home. It is in the HTML without script as plain links.
- **Location card.** If the visitor's location is inside another state's bounds, the card says "You are in Goa." with one link, "See animals in Goa". If it is in neither, it keeps today's line.
- **Sources and How we score.** One page each, with a short part per state (the outline credit differs: Goa's is CC BY 2.5 India). `NOTICE.md` gains Goa's sources.
- **Mhadei** carries "Proposed tiger reserve. Not notified yet." wherever its kind is shown.

## 4. Roaming animals (G7)

- The roam world's land and forest masks are built per state by `scripts/vendor-characters.mjs` from that state's tiles.
- Goa reuses four characters: gaur, Indian peafowl (only if a Goa park lists it), great hornbill, Malabar giant squirrel. No new art in this round.
- The 6 Dec rule holds: no animals at the whole-state view, animals from the first zoom step in.

## 5. Tests

- Tests take the state from an environment variable or loop over the registry; every count comes from `data/published/<state>/`.
- New: the state menu by mouse and keyboard, with axe; a Goa animal page without script; a shared animal shows the same photo and risk in both states and different parks; an animal with a place and no park; the location card for a visitor in Goa.
- Visual baselines: add Goa home and one Goa animal page. Kerala's baselines must not change in G6a; in G6b only the header (the state menu) may change.

## 6. Order of work and gates

| Step | What | Who | Gate |
| --- | --- | --- | --- |
| G6-data | Apply the owner's four Goa decisions and the slug fixes inside `states/goa/` | Sonnet | Goa's own validation passes |
| G6a | Registry, scripts and data build for many states | Opus | Kerala output unchanged (G6a-1); all Kerala tests green; Goa builds with no error |
| G6b | Routes, store, words, tiles, state menu, location card, pages | Opus | All tests green for both states; size budgets hold for each state |
| Design check | The state menu, Goa home, a Goa animal, a no-park animal, at 1x | Fable | No blocker |
| G7 | Roaming animals for Goa | Opus (no new art) | Roam tests green for Goa |
| G8 | Blind audit of Goa's 40 records and photos; fixes; release check | Fable audit, Sonnet fixes | Must-fix items closed |
| Publish | Deploy; update `CLAUDE.md` ("Kerala and Goa"), feature map, decisions, learnings | Coordinator | Live check of both states |

Each step commits on `main` in small commits and does not deploy. The coordinator verifies and deploys after G8.
