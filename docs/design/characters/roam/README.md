# Roaming and crowding

Where each map animal is, what it is doing, and how many may show at once. No drawing: the character engine (`../v2/`) draws.

Spec: [plan.md section 4](../../../research/2026-12-05-character-study/plan.md) and the numbered rules in the [character study README](../../../research/2026-12-05-character-study/README.md). App interface: [build-plan.md section 2.6](../../../research/2026-12-05-launch-review/build-plan.md).

## For the owner to decide

| # | Question | What the simulation shows |
| --- | --- | --- |
| 1 | **State zoom has almost no room.** Keep the 24 px gap there? | At Web Mercator zoom 7, Kerala is about 250 px wide and one pin with its 24 px gap is 84 px wide. Only Aralam fits a ring: **1 roamer**. With a 16 px gap: 3. With 12 px: 4. With 8 px: 5. At zoom 7.5 (Kerala just fits the 640 × 668 map, the mockup's scale): 4 with the rules as written. |
| 2 | **24 px from the roamer's centre, or from its 48 × 40 box?** | plan.md says "24 px from any pin". README BUD-7 says the box. With the box rule only 1 roamer shows at zoom 7 and at zoom 7.5 (9 at zoom 9). Built: centre (`clearance: 'centre'`). The box then never overlaps a pin or label; at worst it touches (measured gap 0 px). `clearance: 'box'` switches. |
| 3 | **A ring can sit nearer another park's pin.** Accept? | In the crowded centre at zoom 9, Chinnar's elephant stands beside the Eravikulam pin (84 px from its own). See `sim/out/park-zoom.png`. |
| 4 | **Most iconic order per park** (README OQ-5). | Proposed in `PARK_SPECIES` in `roam.js`. Periyar: elephant, gaur, purple frog, hornbill, macaque, squirrel. |
| 5 | **Kerala outline for the land mask.** | Interim: Natural Earth 1:10m (public domain, 1 to 2 km coarse). Swap for the app's open boundary with `--outline`. |

## Rules, as built

- **Place:** a roamer's place is longitude and latitude. Pixel rules are measured on screen through the caller's `project()`.
- **Home ring:** 28 px radius at zoom 7 or lower, 70 px at zoom 9 or higher, linear between. Zoom is the 256 px tile zoom, measured from `project()` (MapLibre's own number is one lower).
- **Ring centre:** the nearest point to the park where at least 15% of the ring can be stood on, at most 80 px away at zoom 7 (200 px at zoom 9; same distance on the ground), and 64 px from other ring centres. Parks choose in pin rank order. No such point: no roamer.
- **Land and forest:** never off the land mask (WorldCover land inside Kerala, not sea, not wide water). Frog and macaque rings look for forest first, and their wander targets are forest pixels where the ring has any.
- **States:** enter, wander, pause, idle, leave. Seek plus wander jitter. Turn at most 90° a second. Heading within 35° of level while walking; to turn round it stops and turns on the spot. Speed eases exponentially (up 1.6/s, down 3.1/s), at most 10 px/s. Gait `phase` advances by distance.
- **Budget, every second and on any change:** at most 6 in view (state band, below zoom 8) or 10 (park band); 1 or 3 per park; only parks in view; species in the park's iconic order, no species twice in a park. A fading roamer still counts.
- **Spacing:** 64 px between roamers, 24 px from every UI rect. Checked before every step, with a look-ahead as long as the braking distance.
- **Rotation:** every 25 to 40 s the longest-standing roamer whose park has another species walks out (up to 2.5 s) and fades (0.8 s). The next species walks in when it has gone.
- **Context:** open animal: only that species, others fade in 0.8 s. Map moving (flag, or a change of bounds): freeze, resume 0.5 s after. Hidden tab: no step. Pause or reduced motion: stand still in idle; new ones fade in where they stand; no rotation. Hovered or focused: stops within 0.8 s and is not rotated out. Focused tile: roamers at parks without that animal fade to 0.4.
- **Purple frog:** June to September only.

## API

```js
import { createRoamWorld, decodeMasks } from './roam.js';
const world = createRoamWorld({ masks: decodeMasks(masksJson), seed: 1 /* or rng */ });
const roamers = world.step(dt, context);   // every frame; context may be rebuilt once a second
```

`context`:

| Field | Meaning |
| --- | --- |
| `zoom`, `bounds` | `[west, south, east, north]` or an object with those names. A change of bounds counts as the map moving. |
| `project(lon, lat)` → `{x, y}`, `unproject(x, y)` → `{lon, lat}` | Screen pixels of the map container. North-up, no pitch. |
| `parksInView` | `[{ park, name, lon, lat, species: [...] , faded? }]` in pin rank order. `species` is what the park may show, most iconic first, already cut to the published data and the active filter (`speciesFor()` helps). |
| `openAnimal`, `focusedTile` | Animal names or null. |
| `uiRects` | `[{ x, y, w, h }]`: every pin, dot, badge, label, control and card. |
| `paused`, `reducedMotion` | Booleans. The caller remembers the pause choice. |
| Optional | `moving`, `hidden`, `month` (1 to 12; default today), `focusId` (hovered or focused roamer). |

Each roamer: `{ id, species, park, lon, lat, x, y, heading, speed, phase, state, opacity, hitRect }`, plus `label` ("Asian elephant at Periyar Tiger Reserve"), `tabOrder` (park rank, then iconic order; after the pins), `facing` (1 or -1), `faceBlend` (-1..1 over 0.8 s), `idleKind`, `stride`, `speciesId`. The array and its objects are reused: read, do not write.

**Pose interface for the engine.** `x, y` is the feet point (bottom centre of the 48 × 40 box; `hitRect` is that box). `heading` is radians on screen (0 = right, y down). `speed` is px/s. `phase` is 0..1 gait cycles (`phase += moved / stride`). Feed them as `character.update(dt, { speed, heading, state, phase })`, then `character.draw(ctx, x, y, scale, light)` with `globalAlpha = opacity`. Draw under the pins.

## Run

```
python3 data/build_data.py   # only to rebuild masks.json and parks.json (downloads WorldCover, 25 s)
node sim/run.mjs             # every scenario and assertion; logs in sim/out/*.json; exit code 1 on a failure
node sim/render.mjs          # debug pictures and trail GIFs in sim/out/ (Playwright, Pillow)
```

The simulation emulates Web Mercator on a 640 × 668 map at zoom 7, 7.5, 9 (Thattekad, Periyar) and 10, with pins laid out as in `final.py`.

## Results (5 Dec 2026)

54 of 54 assertions pass, over 5 logged 120 s runs, 40 more on other seeds and 10 scenarios. Full table: `node sim/run.mjs` or `sim/out/summary.json`.

| Rule | Measured | Limit |
| --- | --- | --- |
| In view, state band / park band | 5 / 10 | 6 / 10 |
| Per park, state / park | 1 / 3 | 1 / 3 |
| Closest two roamers | 68.0 px | 64 |
| Closest centre to a UI rect; closest box | 25.5 px; 0 px | 24; no overlap |
| Off the land mask | 0 frames | 0 |
| Farthest from ring centre, zoom 7 / zoom 9 and 10 | 26.0 / 67.8 px | 28 / 70 |
| Fastest turn | 88.2° per second | 90 |
| Largest move in a frame | 0.333 px | 0.334 |
| Largest speed change in a frame | 0.998 px/s | 1 |
| Pause or idle share of time | 46% | at least 40% |
| Forest targets, frog and macaque, park zoom / zoom 7.5 | 99% / 63% | 90% (zoom 7.5: rings sit beside the forest) |
| Rotations per 120 s; gap | 3 to 4; 25.1 to 39.9 s | at least 3; 25 to 40 |
| Elephant panel: other animals after 0.8 s | 0 | 0 |
| Resume after the map settles | 0.500 s | 0.5 ± 0.05 |
| Pause toggle / focused roamer: time to stand still | 0.00 s (none was walking) / 0.50 s | 0.8 |
| `step()` median, 10 roamers, 3000 frames | 0.002 to 0.003 ms | well under 1 ms |

Mean roamers in view: 1.0 at zoom 7, 4.3 at zoom 7.5, 9.9 and 8.0 at zoom 9, 9.8 at zoom 10.

After a map move settles, the world rebuilds its screen grid once: 40 to 70 ms in Node for 640 × 668. The app should expect one long frame there.

## Read differently from the spec

- **ROAM-3** asks for the whole ring to be 24 px clear of the park's own pin, with the centre at most 80 px away. At park zoom that needs 94 px, so it cannot hold as written. Built: the 80 px limit grows with the ring (200 px at zoom 9), and the ring may overlap the pin's keep-out; the roamer never enters it. `ownRing: true` restores the whole-ring rule: no roamer at zoom 7, 4 at zoom 7.5, 9.8 at zoom 9.
- **ROAM-9 against ROAM-8:** a 0.8 s change of facing is 225° a second. Built: heading never turns faster than 90° a second; the roamer turns on the spot (up to 2 s) and `faceBlend` gives the renderer a 0.8 s flip.
- **Walk speeds** are capped at 10 px/s (README says up to 12), so that braking fits both "no speed step over 1 px/s" and "stop within 0.8 s".
- **BUD-9, three per park:** with 64 px spacing a 70 px ring often has no room for a third roamer, so parks hold 2 more often than 3.
- **Group filter and pin rank** are the app's job now (`parksInView`). The season rule (frog) and the open-animal rule stay here.

## Files

- `roam.js`: the module. Parts adapted from Walking for Nothing are named in its header.
- `data/`: `masks.json` (lon/lat raster, 1/375°, run-length encoded), `parks.json` (from `final.py`), `kerala-outline-naturalearth.geojson`, `build_data.py`.
- `sim/`: `run.mjs`, `render.mjs`, `layout.mjs` (pins as in `final.py`), `mercator.mjs`, `out/`.

## Tuning defaults chosen by the coordinator (5 Dec 2026)

The owner can change any of these.

- State-zoom gap to UI: 12 px, which gives about 4 roamers at zoom 7.
- A home ring may sit beside another park's pin. The keep-out boxes still apply.
- Iconic species order per park: taken from the demo dataset (task T04), not set by hand here.
- Boundary: the open outline chosen in task T01 replaces the interim Natural Earth file.
