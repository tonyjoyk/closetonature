# Roaming animals on the map

Task T13. Eight animals walk near the parks where the published data says they live. A roamer is a picture of "lives in this park". It is never a sighting, and nothing depends on it: every animal is also in the list.

Rules: [character study](../../../docs/research/2026-12-05-character-study/README.md) (ROAM, BUD, CTX, INT, PERF, ACC, NEV), [engine record](../../../docs/research/2026-12-05-character-study/adr-character-engine.md), [build plan 2.6](../../../docs/research/2026-12-05-launch-review/build-plan.md).

## The switch

`PUBLIC_ROAMERS`, read at build time.

| Value | What the visitor gets |
| --- | --- |
| `on` (also when not set) | Animals for everyone. `?animals=off` turns them off for one link. |
| `query` | Animals only with `?animals=on`. |
| `off` | No animals, no "Pause animals" control, no roam chunk in the build. |

## For a demo: `?month=`

The purple frog roams only from June to September. `?month=7` makes the map believe it is July, so the frog can be shown in any month: `in/kerala/?month=7&park=idukki`. Any month from 1 to 12 works; `?month=now` goes back to today's month. It changes nothing else.

Both `?animals=` and `?month=` are remembered for the browser tab (session storage), because the site rewrites the link when a park or a filter is chosen. A new tab starts fresh.

## Files

| File | What it holds |
| --- | --- |
| `index.tsx` | First view: the "Pause animals" control and the loader. The rest comes by dynamic import after the map's first idle. |
| `RoamLayer.tsx` | One real button for each animal, the name tag, the arrow keys. |
| `runtime.ts` | The overlay canvas, the frame loop, the context for the roam world, and the adapter to the engine. |
| `species.ts` | Which published animal is which engine file; idle lengths; the clearance box. |
| `links.ts` | Which species each park may show, and in what order, from the published data. |
| `../../vendor/characters/` | The engine, the roam world, the species files, the masks and the measured extents. Written by `node scripts/vendor-characters.mjs`; never edited by hand. |
| `../../state/roam.ts`, `../../copy/roam.ts` | The switch and the words. |

## How the rules are met

- **Parks and species (ROAM-1).** Read from the published index at run time, whatever the link's status. No park is named in the code.
- **Order at a park (BUD-5).** The data has no "most iconic" rank yet (OQ-5). `links.ts` works one out: the species that lives in the fewest parks first, and parks take turns so the state view shows a mix.
- **Clearance (BUD-7, NEV-4).** The vendor script runs the engine and measures how far each species is drawn from its feet (`extents.json`). The roam world keeps one box, large enough for every species (96 by 55 px, plus 5 px of shadow), 12 px away from every pin, dot, label, control and card. Signature clips and the glide reach further, so each one is checked against its own box before it may start. That is why the macaque sits only where its tail has room.
- **Spacing (BUD-6).** Two animals keep 96 px apart, not 64, because the drawings are up to 96 px long.
- **Panel, filter, fade (CTX-1, CTX-4, CTX-5).** The open animal, the group filter and the faded parks go into the roam world's context. Animals at faded parks are drawn at 40%.
- **Map moves (CTX-2).** While the map moves, roamers are drawn inside MapLibre's `render` event, so they stay fixed to the ground. They walk again half a second after it settles.
- **Frames (PERF-1, PERF-2, CTX-3).** One canvas, at most 30 frames a second, device pixel ratio capped at 2, none while the tab is hidden. If frames stay slow for 3 seconds the rate halves; if they stay slow again the animals stand still. After 2 minutes without pointer or key input the animals settle and the loop stops.
- **Pause and reduced motion (ACC-1 to ACC-3).** The store keeps the choice (`ctn.animals.paused`) and starts paused under reduced motion. Paused animals come to rest and then no frame is drawn until something changes.
- **Keyboard (plan 2.8, LR-S3).** The map group stays one Tab stop. Arrow keys go through the parks, then the animals. Enter opens the animal. Esc goes to "Zoom in", as from a park. "Pause animals" is the last map control.
- **Rare fan.** The peafowl's fan starts at most once every 3 to 7 minutes for one bird, never on two birds at once, and never in a bird's first minutes.
- **Glide.** A hornbill flies a wander leg of 32 px or more when the air above the path is clear, once it faces the way it will go. If the roam world stops it (pointer, Pause, a map move), it lands first.

## Adapter notes: where the adapter reaches past the two interfaces

These are for whoever owns `docs/design/characters/`. None of them changes a vendored file.

1. **No wander target in the roam world's output.** The glide needs the end of the leg. The adapter reads `_tx`, `_ty` and `_hasT` from the roamer, and skips the glide if they are missing.
2. **No idle length in the output.** A signature clip must finish before the animal walks on. The adapter reads `_timer` and plays the clip only when enough time is left.
3. **The engine cannot stop a clip.** Under Pause, or when an animal is in focus, a running idle must come to rest within 0.8 s. The adapter lowers the engine's `clipAmtT` itself.
4. **One clearance box for all species, and a fixed 64 px spacing by default.** Both were sized for a 48 by 40 px animal. The adapter passes a larger box and spacing through `config`.
5. **Config changed while running.** `config.anchorMax` is set for each zoom band, so that at park zoom an animal that cannot stand within about 110 px of its park does not show.
6. **Rebuild after a view change.** The roam world rebuilds its grid in one frame of 30 to 60 ms, half a second after the map settles.

## What to know about the state view

At the first view of all of Kerala the pins fill the strip of land. With an honest box there is clear land for two animals only: one at the north tip and one in the south. The location card covers the northern one while it is open. At park zoom 3 to 5 show, one for each park that has clear land within about 110 px.

## Checks

```
npx playwright test tests/e2e/roam.spec.ts tests/perf/roam.spec.ts
```

The page gives the tests a read-only object, `window.__ctnRoam`: `stats()`, `roamers()`, `uiRects()`, `context()`, `bench(count)` and `fanDueNow()` (makes the next long enough peafowl idle a fan, for a close look).
