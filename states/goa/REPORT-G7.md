# G7: roaming animals for Goa, and pins that show different animals

Report of the build agent, 6 Dec 2026, saved by the coordinator (the agent could not write this file itself). Before it: [REPORT-G6b.md](REPORT-G6b.md), section 4.

## For decision

### Summary

- **Roaming animals on Goa: built.** Gaur, great hornbill and Malabar giant squirrel walk near Goa's parks, using the existing characters. None show at the whole-state view. One zoom step in shows two (squirrels at Mhadei and Bondla) in 3 of 3 runs. Choosing Mollem shows one of its three at a time.
- **Kerala unchanged:** its land mask is byte-identical, its roaming rules are the same, and one step in still shows 4 animals (3 of 3 runs).
- **Pins: built.** Neighbouring photo pins now show different animals where they can. Kerala's first view had three peafowl and now has one.
- **Gates:** `npm run check` (228 unit tests), `npm run build`, `npm run check:size`, all browser tests (226 passed, 2 skipped). The coordinator ran them again with the same result.
- **Look at:** the four `g7-*.png` screenshots. The map key's pin sentence changed to "The photo shows one of the animals you can see there."

### Decisions needed

None blocking. Calls made, which the owner may change:

| Call | Chosen | Why |
| --- | --- | --- |
| "Never roam at a park with no source yet" | Goa only (`roamLinks` in the registry). Kerala keeps every link | Kerala's roaming was not to change, and it has animals at unconfirmed parks today (for example the peafowl at Chulannur). |
| Goa's species | Gaur and great hornbill at Mollem; Malabar giant squirrel at Mollem, Bondla and Mhadei | No Goa park lists the elephant, tahr, macaque, peafowl or purple frog. |
| Goa's land mask | Read from Goa's own map tiles (tile zoom 12), cut to Goa's outline | No network needed; a finer cell keeps the coast and estuaries accurate. |
| Per-state tuning | Only the zooms move (+2 for Goa) | At 1x Goa's animals keep clear of pins and stand inside the state. |
| Pin photo order | Parks in the map's own rank; each takes its easiest animal not already on another pin | Least change on screen. |

### What changed since last version

- First version.

### Open questions

1. Should Kerala also roam only at confirmed and likely parks? It is one line in the registry, and would remove, for example, the peafowl at Chulannur.
2. One step in on Goa shows the same animal twice (two squirrels), because Mollem, which has three species, is off screen at that zoom. Accept?

--- Below this line: build details for the coding agent ---

## 1. What was built

- **One land mask per state.** `scripts/vendor-characters.mjs` writes `src/vendor/characters/roam/masks-<state>.json` for every state in the registry. Kerala: the roam world's own grid, as before. Goa: built from `public/tiles/goa/12/` (nine samples a cell, majority vote; water is blue above red; cut to Goa's outline). 527 x 706 cells.
- **Lazy, per state.** `runtime.ts` fetches only the shown state's mask, after the map library and the roam chunk. A test checks both ways.
- **Zooms.** `SIZE_ZOOM` and the roam world's zooms move up by `zoomShift(region)` (0 for Kerala, 2 for Goa).
- **Links.** `linkedParks(animal, statuses?)` and `speciesByPark(..., statuses?)` in `links.ts`; the runtime passes the state's `roamLinks`.
- **Registry.** Goa has `"roam": true` and `"roamLinks": ["confirmed", "likely"]`.
- **Name tag fix.** A tag near the map's right edge is now fitted before paint (`RoamLayer.tsx`).
- **Pins.** `choosePinAnimals(pins, ranked)` in `src/components/map/pinPhotos.ts`, a pure function with unit tests. A ringed pin (the open or focused animal) still shows that animal. Name and count unchanged.

## 2. Kerala's mask

`cmp` of the new `masks-kerala.json` against the old `masks.json`: identical (70,888 bytes, sha256 `92335b7a5fc41a9d072649f8c81aaa9257d2b40a4b7bb6e6e0fe74d9baa6107c`).

## 3. Animals measured (1280 x 720, one press of "Zoom in", most at once over 10 s)

| State | Run 1 | Run 2 | Run 3 | Which |
| --- | --- | --- | --- | --- |
| Goa | 2 | 2 | 2 | Malabar giant squirrel at Mhadei and at Bondla |
| Kerala | 4 | 4 | 4 | great hornbill, gaur, lion-tailed macaque, peafowl |

## 4. Sizes (gzip)

| Line | Kerala | Goa | Budget |
| --- | --- | --- | --- |
| First-view script | 488.1 KB | 488.1 KB | 500 KB |
| Roam chunk | 31.4 KB | 31.4 KB | 40 KB |
| Land mask | 22.1 KB | 13.1 KB | 40 KB |

## 5. Tests and snapshots

- 228 unit tests; browser tests 226 passed, 2 skipped (the photo-credit test as before; the purple frog in Goa, where no park lists it).
- Snapshots changed: `home`, `home-1440`, `key-open`, `park-selected`, `goa-home` (pin photos, and the key sentence).

## 6. Left open

- Goa's forest mask is based on colour and has not been checked by a person. No Goa species uses it.
