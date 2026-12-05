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
