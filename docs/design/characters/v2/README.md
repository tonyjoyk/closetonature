# Characters v2: engine and the Asian elephant pilot

A character is a JSON file. A small Canvas 2D engine animates it. No dependencies; the maths runs in Node, the drawing in any browser.

## Use it (the pose interface)

```js
import { createCharacter, easeSpeed } from './engine/index.js';
const elephant = createCharacter(elephantJson, { size: 48, seed: 3 });

elephant.update(dt, { speed, heading, state });   // every frame
elephant.draw(ctx, x, y, scale, light);           // feet stand on (x, y)
```

- `speed`: ground speed in screen px per second. It is taken as the truth: move the character by `speed * dt` yourself in the same frame. The gait phase advances by that distance, so paws never slide. Ease the speed yourself (`easeSpeed(current, target, dt)` is the WfN rule). `moved` (px this frame) can be passed instead.
- `heading`: radians in screen space, 0 = right. The character is side-on: it faces left or right and turns over 0.8 s. Moving mostly up or down keeps the last facing.
- `state`: `walk`, `pause`, `idle`, `special` or `leave`. Left out, it is `walk` when speed > 0, else `pause`.
  - `idle` plays the species' idle clips at random with gaps.
  - `special` plays the signature clip once (`data.special`, or pass `special: 'name'`); `character.done` turns true when it ends.
  - `leave` fades out over 0.9 s (`character.alpha`); any other state fades back in.
- `scale`: px per local unit. `character.scaleFor(48)` gives the scale for a 48 px tall animal. `update` uses the scale of the last draw (or pass `scale`).
- `light`: `'day'` or `'dusk'`.
- Also: `character.play('earFan')`, `character.face` (1 right, −1 left), `applyGrain(ctx, w, h)` once over the overlay.
- Nothing snaps: walk ↔ stand, clip fade-out and the leave fade take 0.9 s. When the animal stops, a lifted paw finishes its step.

## The data format (`data/<species>.json`, `schema: 1`)

Local units: origin on the ground under the body, +x forward, +y down. Angles in degrees, clockwise positive.

| Key | What it holds |
| --- | --- |
| `parts` | Back to front. Each has an outline `d` (SVG path, absolute `M L Q C Z` only), a `surface`, and `bind`: a bone name (rigid), `{blend:[a,b], from, to}` (gradient between two bones), `{chain}` (follows a leg, trunk or tail), or explicit `{weights}`. Optional `shapes`: alternative outlines with the same commands, blended point by point (ear fan, eyelid). `minPx`: hide below this size. |
| `surfaces` | Tones per surface: `base`, optional `hi` (lit top), `shade` and `rim` (palette names); `rimAbove` keeps the rim above a height. A part with `over: '<surface>'` is a shade shape painted on that surface and clipped to it (ear cast shade). Neighbouring parts on one surface are shaded as one silhouette. |
| `bones` | Rest pose: `id`, `parent`, `pivot`, joint `limit`. |
| `legs` | Hip, knee, ankle and toe points; solved by the gait and two-bone IK. |
| `chains` | Trunk and tail: joints of a Verlet rope that is pulled towards the posed shape. |
| `poses` | Named poses as offsets from rest (bone `rot/x/y/sx/sy`, chain angles, morph weights). `stand` is always on. `walk` is a list of keyframes round the gait cycle. |
| `clips` | Idles and the special: pose names at times, optional effects. |
| `gait` | Phase offsets, duty, stride, speed, bob. |
| `springs` | Damped springs on any pose channel (ears). |
| `palette` | `day` and `dusk` colours. |
| `sizes` | `map` 48 px, `ui` 160 px (height). |

Weights are worked out from the bind rule when the file loads, so a part can be redrawn without touching weights.

`tools/author-elephant.mjs` wrote the first `elephant.json` from short point lists. The JSON is the source from here on.

## Run

```
node render/render.mjs          # all renders into renders/ (or: sheet | strip | idle | gifs)
node tests/run.mjs              # all gates, pass/fail (add --no-browser for the Node-only ones)
node render/dev.mjs             # quick look into .tmp/dev.png while drawing
```

Needs Playwright with Chromium, and Python with Pillow for the GIFs.

## Gates (elephant, 5 Dec)

| Gate | Result | Limit |
| --- | --- | --- |
| Paw slide in stance | 0 px/frame | < 1 |
| Walk loop seam | 0.08 px/point | < 1 |
| Self-intersecting outlines | 0 | 0 |
| Joints within limits | all | all |
| Frame time per animal (48 px) | 0.10 ms | < 0.4 |
| 48 px silhouette difference | 39% against the v1 gaur | ≥ 15% |

## Body plans (added for the hornbill, peafowl and purple frog)

All are optional keys in the species file. A file without them behaves as before (the elephant renders are byte-identical).

| Plan | Key | What it does |
| --- | --- | --- |
| Walker | (none) | Gait with pinned paws, as the elephant. `gait.bob` is now optional. |
| Bird walk | `gait.headBob` `{ bone, per, hold, amp, phase, dip }` | The head holds still over the ground while the body moves on, then thrusts forward, `per` times per cycle. `amp = hold * stride / per` is a full hold. Peafowl. |
| Hopper | `gait.hop` `{ clip, takeoff, land, height, trigger, legs }` | The caller still moves the point smoothly at `speed`. The animal sits on a spot fixed to the ground; when the point is `trigger` of a stride ahead it makes one hop to catch up. The hop is the clip `hop.clip` (crouch, stretch, landing squash, settle) played once by time, so it always finishes; between `takeoff` and `land` the body travels along an arc. `legs` gives each foot its own lift and land time (frog: forefeet first). A late start is made up with a longer hop, and a stopped animal makes one last short hop home. `character.hop.target` is the predicted landing spot; `character.bodyX` is how far the body is drawn from the caller's point. Hornbill, purple frog. |
| Glide | `glide` `{ height, speed, pose, flare, wing, flap, soar, rise, fall }` and state `'glide'` | `update(dt, { state: 'glide', glide: p, speed, heading })`, with `p` the share of the flight done (0 to 1). The caller flies the point from A to B; the bird climbs, flaps, soars, flares and is on the ground at 1. `wing` names the morph channels of a wing beat (raised, lowered, level). Legs with a `tuck` point fold up; the shadow stays on the ground and thins. Without `p` it climbs while the state lasts. Round 2: `flap.range` (how far a beat swings), `flareWing` (wings held to brake before landing) and `keys` (poses at a share of the flight: take-off crouch, landing squash). Hornbill. |

The peafowl's fan is bound to the first segment of its train chain and drawn as one silhouette with it: the special swings the whole train up at its root, then spreads the fan (`fan:half`, `fan:open`). It is `special` with weight 0, so only the roaming layer plays it (`specialRule` in the file: at most once every few minutes per bird, never two at once).

Also new: spring sources `bodyVy` (hops, flight) and `headVx` (head-bob); idle clips wait for a hop or flight to end. The engine's light widths are in local units, so draw a species about 100 units tall (the frog is drawn at 50 and written at twice the size).

## Run per species

```
node tools/author-peafowl.mjs            # rewrites data/peafowl.json (also: hornbill, purplefrog)
node render/species.mjs peafowl          # sheet, walk strip, idle poses, GIFs (hornbill: also the glide strip)
node render/species.mjs hornbill glide   # one output: sheet | strip | idle | glide | gifs
node render/dev-species.mjs purplefrog   # quick look into .tmp/dev-purplefrog.png
node tests/run.mjs                       # every gate for every species in data/
node tests/run.mjs hornbill --no-browser # one species, Node-only gates
```

What `render/species.mjs` draws for each species is the `CONFIG` table at its top.

Gates by body plan: walkers get the paw-slide gate. Hoppers get "lands where predicted, no slide" instead: the body must come down within 1 px of `hop.target`, and feet on the ground must not move, also after landing. Glide frames are added to the self-intersection and joint gates. The silhouette gate compares each species with every other one in `data/` at its own map size.

| Gate (5 Dec) | Peafowl | Hornbill | Purple frog | Limit |
| --- | --- | --- | --- | --- |
| Stance contact | 0 px/frame | 0 px (18 hops) | 0 px (12 hops) | < 1 |
| Loop seam | 0 px | 0 px | 0 px | < 1 |
| Self-intersecting outlines | 0 | 0 | 0 | 0 |
| Joints within limits | all | all | all | all |
| Frame time per animal | 0.23 ms | 0.12 ms | 0.10 ms | < 0.4 |
| Silhouette difference (smallest) | 65% | 58% | 48% | ≥ 15% |

Map sizes: peafowl and hornbill 48 px tall; the purple frog 32 px tall (about 58 px long), so a frog is not as big as an elephant.

## Done

- Engine: skinning, morphs, springs, Verlet chains, gait with pinned paws and IK, state machine, shading (tones, shade band, rim, light, contact shadow, grain), baking of rigid surfaces per light.
- Asian elephant with walk, ear fan, trunk sway, tail swish and the dust-bath flick.
- Renders: sheet (with the v1 elephant as "before"), walk strip, idle poses, walk, idle and roam GIFs.

## Pending

- Silhouette gate against the other v2 species (the checker exists).
- WCAG text-contrast gate: belongs to the screens, not to one species.
- Inkscape round trip (export to SVG, import a redrawn part).
- Turning is a flat flip. A drawn turn pose would be better.
- Leave fades each part separately, so overlaps show faintly during the fade.
- Baking covers rigid surfaces only (tusk, eye, nails, shadows). Skinned parts are drawn live; that already meets the frame budget.
- The dusk backgrounds in the renders are a stand-in grade of the day map.
