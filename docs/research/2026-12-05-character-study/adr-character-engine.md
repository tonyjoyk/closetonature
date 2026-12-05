---
title: "ADR: character engine for the roamers and guides"
template: decision-record
version: 1.4.0
status: draft
created: 2026-12-05
updated: 2026-12-05
author: Winston (bmad-agent-architect), headless run
sources:
  - docs/research/2026-12-05-character-study/plan.md (approved plan, sections 2 to 4)
  - docs/research/2026-12-05-character-study/README.md (Sally's direction: LOOK, ROAM, BUD, CTX, INT, PERF, ACC rules)
  - docs/research/2026-12-04-mvp-audit/README.md and architecture-audit.md (MapLibre GL JS 6.20.0, Preact island, JS budget)
  - "WfN, read-only: docs/architecture/architecture.md, docs/ux/research/visual-critique.md, docs/ux/research/character-study.md"
  - "WfN, read-only: src/scene/dog.js, character.js, Scene.js, util.js, field.js, tests/scene.test.mjs, tests/fakeCanvas.mjs"
  - Coordinator brief of 5 Dec 2026 asking for options A to F and the hybrid recommendation
---

# ADR: character engine for the roamers and guides

## For decision

Winston's record of how the 11 characters are drawn and moved. It asks you to pick the engines and the map layer.

### Summary

- **What:** Roamers use code-drawn rigs built from body-plan templates. Their shaded parts are baked into small images per light and posed each frame by tested TypeScript. Guides move to Rive in production.
- **For whom:** You decide below. The engine and art agent builds from below the line.
- **Why now:** The engine sets the art pipeline, the download size and what we can test. The character build starts next.
- **Scope:** Drawing, motion, the map layer, fallbacks, licences and art ownership. Not the art direction ([README.md](README.md)) and not the map stack.
- **Biggest risk:** Two pipelines (code for roamers, Rive for guides) can drift apart in style. Rive guides are redrawn from the code renders and reviewed side by side.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 1. Engine for roamers | A) Code-drawn body-plan rigs · B) Rive · C) Lottie · D) Spine · E) SVG with CSS or GSAP | A, baked into part images per light. A new species is mostly numbers; motion is testable; about 30 KB. | |
| 2. Engine for guides in production | A) Rive · B) Code-drawn, like roamers · C) SVG with CSS | A: a designer owns their faces and states. B if you want no closed editor in an open-source project. | |
| 3. Draw layer for roamers | A) One Canvas 2D overlay · B) PixiJS overlay · C) MapLibre custom layer · D) deck.gl | A for the MVP: 0 KB extra, under 4 ms for 10. B later for phones, with the same images. | |
| 4. Reuse of WfN code | A) Copy files with a source header · B) A package shared by both projects | A. We change the code a lot. Share later if both grow. | |

This review round stays fully code-drawn (options A and A), because Rive files need the Rive editor.

### What changed since last version

- First version. It widens the plan's comparison (code, sprites, Lottie) to six options and a hybrid, at the owner's request.

### Open questions

- Pins stay DOM markers, so the overlay can sit under them? (OQ-A1)
- WfN has no licence file. May we copy its code? (OQ-A2)
- Which laptop is the slowest we test on? (OQ-A3)
- Who edits the Rive guides, and on which Rive plan? (OQ-A4)

--- Below this line: build details for the coding agent ---

## Status

Proposed. The owner decides. Winston recorded it on 5 December 2026 in a headless run. It supersedes nothing.

## Context

Close to Nature needs 11 characters that look like Walking for Nothing's (WfN), move without skating, and stay calm on a map.

**Facts and forces:**

- **The map:** MapLibre GL JS 6.20.0 in one Preact island, with photo pins and dots that are real buttons ([audit, section 5](../2026-12-04-mvp-audit/README.md#5-recommended-architecture-summary)). The first-load JS budget is 330 KB gzip for the island plus MapLibre. MapLibre alone is about 250 KB of it.
- **The cast:** 8 roamers on the map at 48 px, and 3 guides in UI states at 96 to 240 px (README, LOOK-10).
- **Motion rules:** gait phase from distance, paws pinned under 1 px (ROAM-11), turns at most 90° per second (ROAM-8), springs on tails, trunks and ears.
- **Budget rules:** at most 6 roamers at state zoom and 10 at park zoom (BUD-1). One overlay under the pins (PERF-1), at most 30 fps (PERF-2), under 4 ms per frame for 10 roamers (PERF-3).
- **Light:** every character is tinted by the scene light (LOOK-3, PERF-4).
- **Comfort:** Pause animals (ACC-1) and reduced motion (ACC-3).
- **WfN's code:** plain Canvas 2D drawing with a tested two-bone IK rig (`src/scene/dog.js:161-202`, `src/scene/character.js:71-80`). Its tests run in Node with a fake canvas (`tests/fakeCanvas.mjs`, `tests/scene.test.mjs:43-102`). `dog.js` is 4.8 KB gzip before minifying, including its behaviour code.
- **Future scale:** the product may grow to hundreds of species and to phones.
- **People:** one owner, coding agents, and maybe a designer later. The project is non-commercial and open source.

## Decision drivers

Most important first.

| ID | Driver |
| --- | --- |
| D1 | Visual quality equal to WfN: filled shapes, rim light, contact shadow, no outlines. |
| D2 | Motion correctness: paws do not skate, turns are smooth, every roamer looks a little different. |
| D3 | Scales to many species: a new species costs hours, not days. |
| D4 | Testable in Node and CI: paw slide, crowding budget, frame time. |
| D5 | Small download and no delay to the first map paint. |
| D6 | Light tinting per scene (day, dusk) without new art. |
| D7 | Runtime cost: under 4 ms for 10 roamers, low battery use, a path to low-end phones. |
| D8 | Reduced motion and Pause are easy and reliable. |
| D9 | Licences fit a non-commercial, open-source project. |
| D10 | Clear art ownership: who can change a character, with what tool. |

## Options considered

### Engines (how characters are made and animated)

| Driver | A) Code-drawn body-plan rigs | B) Rive | C) Lottie | D) Spine | E) SVG with CSS or GSAP |
| --- | --- | --- | --- | --- | --- |
| D1 Quality | WfN quality, proven | High; vector meshes and bones | Good; flat vector look | High; bones and meshes | Good for flat art; rim light and grain are costly |
| D2 Motion | Procedural: phase from distance, IK, springs, per-roamer seeds | Authored clips blended by a state machine; skating risk at varied speeds | Fixed timelines; skating at any speed but one | Bones with IK constraints; runtime speed matching is extra work | CSS loops; no IK; GSAP can tween, no gait logic |
| D3 Many species | Best: a species is mostly a parameter file on a shared body plan | Each species is a hand-rigged file | Each animation is hand-made | Each species is hand-rigged | Each species is hand-drawn and hand-animated |
| D4 Testable | Yes: pure functions in Node, as WfN | Visual snapshots only | Visual snapshots only | Partly: bone positions are readable | Visual snapshots only |
| D5 Size | About 30 KB code for the engine and 11 species | Runtime about 100 to 200 KB with WASM, plus 10 to 50 KB per file | Player about 50 to 60 KB, plus 10 to 100 KB per animation | Runtime about 50 to 100 KB, plus atlas and skeleton | GSAP about 25 KB; CSS 0 KB; SVG per character |
| D6 Light tint | One tint function, as WfN `tint()` | Colour inputs per state; works | Colour edits in JSON; awkward | Tint per slot; works | CSS variables; works |
| D7 Runtime | Fast when parts are cached as images | Fast for a few; one renderer per canvas | Slow for many on screen | Fast | DOM cost grows with each animated node |
| D8 Still and pause | Draw one idle pose | Pause and show a still state | Stop on a still frame | Pause the skeleton | Media query in CSS |
| D9 Licence | Our code, plus WfN by the same owner | Runtimes MIT; editor closed and hosted | `lottie-web` MIT; After Effects paid | Runtimes need a paid Spine licence for every user | SVG and CSS open; GSAP free but not open source |
| D10 Owner of the art | Developer or agent, through code review | Designer with the Rive editor | Motion designer with After Effects | Animator with a Spine seat | Designer in Figma or Inkscape, developer for motion |

The "do nothing" option is today's static SVG doodles. The owner has rejected them as low quality.

**Sprite sheets of whole poses** were in the plan as option B. A whole-pose flipbook brings back skating: a planted paw jumps each time the frame changes. They are only acceptable as **part** images posed by a runtime rig, which is how the chosen hybrid uses them.

### Draw layers (option F, combined with any engine)

| Layer | Pros | Cons | Fit |
| --- | --- | --- | --- |
| Canvas 2D overlay | 0 KB extra. `drawImage` of cached parts is cheap. Same API as WfN and the bake step. | CPU only. Heavy for hundreds of roamers on a phone. | MVP |
| PixiJS overlay (MIT) | GPU sprite batching; handles hundreds of sprites on phones; reads standard sprite atlases. | About 80 to 120 KB gzip. A second WebGL context beside MapLibre. | Later, for phones or many roamers |
| MapLibre custom layer (WebGL, `CustomLayerInterface`) | Draws inside the map's own frame, so no lag in a pan. Can sit under WebGL symbol layers. | We write the sprite batching ourselves. Each animation frame repaints the whole map, which costs battery. | Only if pins become WebGL symbols |
| deck.gl (MIT) | `IconLayer` with atlases; works with MapLibre; built for big data layers. | About 200 KB gzip or more. Far more than 10 sprites need. | Not now |

## Decision

We will draw roamers with code-drawn body-plan rigs, bake their shaded parts into images per light, and pose those parts each frame with a tested TypeScript rig on one Canvas 2D overlay. In production we will animate the three guides in Rive. In this review round every character stays code-drawn.

**Why it won:**

- D1 and D2: it is WfN's proven technique: filled tapered shapes, rim light, contact shadow, IK paws and springs.
- D3: a new species is a parameter file on one of four body plans. Hundreds of species stay affordable.
- D4: the rig, the budget and the steering are pure functions, tested in Node like WfN.
- D5 and D7: about 30 KB of code. Baked parts make 10 roamers far cheaper than drawing paths live.
- D6: one tint function re-bakes the parts for a new light. No new art is needed.
- D10 for guides: guides have the most expression and the fewest instances. A designer in Rive owns them best.

### Architecture of the chosen option

This round builds in `docs/design/characters/engine/` (plan section 3). The production location is set by the architecture spine.

| Module | Job | Origin |
| --- | --- | --- |
| `rig.ts` | Pose solvers for four body plans: quadruped, bird, hopper, primate | Adapted from WfN `dog.js:145-202`, `character.js:71-80` |
| `springs.ts` | Damped springs `v = (v + (target − x)·k·dt)·e^(−d·dt)` | WfN `dog.js:94-97` |
| `shading.ts` | `limbPath`, `taperedPath`, `rimLight`, contact shadow, `tint` | WfN `character.js:317-360`, `:410-431`, `Scene.js:398-415` |
| `util.ts` | `rng`, `noise1`, `wobble`, colour helpers | Copied from WfN `util.js` |
| `bake.ts` | Draws each species' parts once per light and size into one atlas | New; same idea as WfN `field.js:181-202` |
| `steer.ts` | Wander, seek, turn limit, home ring, states | New (missing in WfN) |
| `budget.ts` | BUD and CTX rules, once per second | New (missing in WfN) |
| `overlay.ts` | The canvas, the frame loop, culling, map sync, hit proxies | New |
| `species/*.ts` | One parameter file per species | New |

Each file copied from WfN starts with a comment naming the WfN source file and commit (`b4f1a45`).

**A species is mostly parameters:**

```ts
export interface SpeciesSpec {
  id: string;                                   // 'asian-elephant'
  bodyPlan: 'quadruped' | 'bird' | 'hopper' | 'primate';
  proportions: { bodyLen: number; withers: number; headScale: number;
                 fore: [number, number]; hind: [number, number] };   // limb segment lengths
  palette: Record<string, string>;              // base colours; shade = base × 0.75
  gait: { offsets: [number, number, number, number]; duty: number;
          strideAtMap: number; speedPx: [number, number] };
  springs: Partial<Record<'tail' | 'ear' | 'trunk' | 'crest', { k: number; d: number }>>;
  idles: { name: string; weight: number; seconds: [number, number] }[];
  parts: Record<string, (ctx: CanvasRenderingContext2D) => void>;   // drawn once per light by bake.ts
}
```

**Data flow per frame:** `steer` moves each roamer; `rig` solves the pose from the gait phase; `overlay` draws the baked parts at the solved joints with `drawImage`, back to front. Only limbs and spring parts change angle; bodies and heads are single images.

**Bake timing:** the bake runs in the browser on first use by default, so it adds 0 bytes. If phones show a slow start, the same `bake.ts` runs at build time and ships WebP atlases instead. Both outputs use the PixiJS atlas format, so a later move to PixiJS keeps them.

### Integration with the MapLibre map

| Topic | How |
| --- | --- |
| Layer order | One `<canvas>` inside the map container, after MapLibre's GL canvas and before the marker elements. Pins, dots and labels stay above it (BUD-8). The canvas has `pointer-events: none` and `aria-hidden`. |
| Size | The canvas matches the map container. Device pixel ratio is capped at 2. |
| Position | Each park anchor is stored as longitude and latitude and projected with `map.project()` each drawn frame. A roamer's position is a pixel offset from its anchor, scaled with the ring radius (ROAM-2). |
| Frame loop | `requestAnimationFrame`, skipping frames so the gap is at least 33 ms (30 fps, PERF-2). The time step is capped at 0.1 s. |
| Pan and zoom | On `movestart`, the simulation stops but drawing continues, inside MapLibre's `render` event, so roamers stay fixed to the map with no lag. Walking resumes 0.5 s after `moveend` (CTX-2). |
| Culling | Roamers whose anchor is more than 64 px outside the view are not updated or drawn. The budget re-runs once per second (BUD-1 to BUD-9). |
| UI clearance | Once per second, `budget.ts` reads the boxes of pins, dots, badges, labels, controls and popovers with `getBoundingClientRect` (BUD-7). |
| Frame budget | Median under 4 ms for 10 roamers over 300 frames (PERF-3). If the median passes 8 ms for 3 s, the loop drops to 15 fps. If it still passes 8 ms, roamers go still, as in reduced motion. This copies WfN's adaptive quality (D-5.2). |
| Hit and keyboard | Each roamer has a transparent `<button>` proxy, at least 32 × 32 px, moved with a CSS transform each drawn frame. Proxies follow the pins in Tab order (INT-4, INT-5, ACC-5). |

### Reduced motion and Pause

- One "still" path serves both. The engine draws each roamer once in its idle pose, then draws 0 frames until something changes.
- `prefers-reduced-motion: reduce` is read on load and watched for changes (ACC-3).
- Pause animals is saved in `localStorage` under `ctn.animals.paused` (ACC-1, ACC-2).
- Guides in Rive: the state machine has a `still` state. On reduced motion or Pause, the runtime is paused on it.
- Every guide also has a static poster image. The poster shows while the Rive runtime loads, and stays if it fails.
- If JavaScript or the canvas fails, there are no roamers. Nothing depends on them (NEV-3, INT-6).

### Performance and battery

- **10 roamers on desktop:** about 15 `drawImage` calls per roamer, 150 per frame. That is well under the 4 ms budget [ASSUMPTION: to be measured in the prototype; live path drawing with clipped rim lights is the slow part, which baking removes].
- **This review round** draws paths live, as WfN does. The prototype measures whether it still meets 4 ms; the bake is the fix if not.
- **Low-end phones (later):** the same atlases move to PixiJS for GPU batching, at 24 to 30 fps, with the adaptive drop to 15 fps and then still.
- **Battery:** the loop draws 0 frames when the tab is hidden, when paused, under reduced motion, when no roamer is in view, and when the map is scrolled off screen (`IntersectionObserver`). After 2 minutes with no pointer or key input, roamers settle into idle and the loop stops until the next input.
- **Why not the MapLibre custom layer for this:** each animation frame would repaint the whole map, tiles included. A separate overlay repaints only the roamers.

### File size

| Part | Size (gzip) | When it loads |
| --- | --- | --- |
| Engine and 8 roamer species | about 25 to 30 KB [ASSUMPTION: from WfN `dog.js` at 4.8 KB unminified] | After the first map paint, in idle time |
| Baked atlases | 0 KB if baked in the browser; about 10 to 20 KB per species per light as WebP if baked at build time [ASSUMPTION] | Per species in view |
| Rive runtime, guides only | about 100 to 200 KB including WASM [ASSUMPTION: from memory] | Only on a screen with a guide |
| Each guide `.riv` file | about 10 to 50 KB [ASSUMPTION] | With its screen |
| PixiJS, later | about 80 to 120 KB [ASSUMPTION: from memory] | Only if adopted |

The roamer code must stay at 30 KB gzip or less on the first-load path. Everything else loads later, so the 2 s LCP budget is untouched.

### Licences

| Item | Licence | Fit |
| --- | --- | --- |
| WfN code | No licence file in the repo. The owner wrote it. | The owner grants reuse (OQ-A2). Add a licence before the repo goes public. |
| Rive runtimes | MIT | Fits. |
| Rive editor | Closed, hosted product with free and paid plans [ASSUMPTION: plan limits not checked] | Contributors need a Rive account to edit guides (OQ-A4). |
| `lottie-web` | MIT; authoring usually in paid After Effects | Fits; tooling cost. |
| Spine runtimes | Spine Runtimes Licence; each integrating user needs a paid Spine Editor licence [ASSUMPTION: terms from memory] | Poor fit for open source. Rejected. |
| GSAP | Free "no charge" licence, not an open-source licence [ASSUMPTION: from memory] | Usable, but not open source. |
| PixiJS, deck.gl | MIT | Fit. |
| MapLibre GL JS | BSD-3-Clause | Fits. |

### Who maintains the art

| Character | Source of truth | Who changes it | Review |
| --- | --- | --- | --- |
| Roamers | `species/*.ts` parameter files and the shared body plans | A developer or coding agent | Pull request with the character page re-rendered at 48, 160 and 240 px |
| Guides, this round | Code-drawn, like roamers | The same agent | As above |
| Guides, production | `.riv` files in the repo, with poster PNGs | A designer with the Rive editor | Side by side with the code-drawn reference renders |
| Logo | A static SVG mark from the new Kaaka | Designer | Checked at 16, 24 and 32 px |

## Consequences

**Easier:**

- Adding a species: a parameter file and a review render.
- Testing motion and the budget in CI, as WfN does.
- Changing the light: one re-bake, no new art.
- Moving to PixiJS later: the atlases already fit it.

**Harder:**

- Drawing in code needs a patient hand. 11 characters is a big first round.
- Two art pipelines in production: code for roamers, Rive for guides.
- The guides' Rive files need a closed editor. People without Rive cannot change their motion.

**Costs:**

- About 30 KB of first-load code.
- A Rive runtime on guide screens only.
- Engineering time for the overlay, steering and budget, which WfN does not have.

**Follow-up work:**

- Spike: overlay sync and frame time on the real MapLibre map (prototype, plan section 5.4).
- Architecture spine: keep pins as DOM markers (OQ-A1); set the production code location.
- Rive: brief a designer with the code-drawn renders as reference, after the owner's review.

## Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-1 | Code-drawn art falls short of WfN at 48 px | Medium | High | Shared body plans; judge every frame at 1×; one agent draws all 11; silhouette test (LOOK-8). |
| R-2 | Baked images bring back skating | Low | High | Bake parts, not whole poses. Run the paw-slide test on the baked renderer too. |
| R-3 | Pins move into a WebGL symbol layer, so roamers draw on top | Medium | High | Keep pins as DOM markers (OQ-A1). Fall back to a MapLibre custom layer under the symbols. |
| R-4 | Roamers lag the map in a pan | Medium | Medium | Draw inside MapLibre's `render` event while the map moves. |
| R-5 | Base-map text labels sit under roamers, and BUD-7 cannot see them | Medium | Medium | Hide town labels at state zoom in our style, or keep roamers out of label boxes found with `queryRenderedFeatures`. |
| R-6 | Rive guides drift from the code-drawn style | Medium | Medium | Shared palette tokens; side-by-side review; posters rendered from the code. |
| R-7 | Moving animals distract from the task | Medium | High | Budget caps, Pause, reduced motion; a 5-second test with 5 or 6 visitors, as in WfN's visitor study. |
| R-8 | Slow laptops miss 4 ms | Low | Medium | Adaptive drop to 15 fps, then still. |
| R-9 | Download size creeps up | Low | Medium | CI fails if roamer code passes 30 KB gzip; Rive and PixiJS load only where used. |
| R-10 | WfN reuse has no written licence | Low | Low | The owner confirms (OQ-A2). |

## Confirmation

| Check | Pass | When |
| --- | --- | --- |
| Paw-slide test, elephant, tahr and gaur rigs (Node) | Planted paw under 1 px per frame | Every CI run |
| Crowding simulation, 120 s at state and park zoom | Every BUD and CTX rule holds; JSON log | Every CI run |
| Frame time, 10 roamers, 300 frames (Playwright) | Median under 4 ms | Prototype, then every release |
| Frames while hidden, paused or reduced motion | 0 | Prototype |
| Roamer code size | 30 KB gzip or less | Every CI run |
| Owner review of the character page and sample screens | Pick, Change or Discuss per character | After the review round |
| Revisit this record | When roamers pass 50 on screen, or a phone layout starts | Then |

## Links

- [README.md](README.md): Sally's direction and every rule ID cited here.
- [plan.md](plan.md): the approved plan.
- [MVP audit](../2026-12-04-mvp-audit/README.md) and [architecture audit](../2026-12-04-mvp-audit/architecture-audit.md).
- WfN (read-only, `/home/user/tonyjoyk/walking-for-nothing`): `docs/architecture/architecture.md`, `docs/ux/research/visual-critique.md`, `docs/ux/research/character-study.md`, `src/scene/dog.js`, `src/scene/character.js`, `tests/scene.test.mjs`.

## Open questions

| ID | Question | Recommendation | Owner | Needed by |
| --- | --- | --- | --- | --- |
| OQ-A1 | Do pins, dots and labels stay DOM markers? | Yes. The overlay can then sit under them, and they stay real buttons. | Winston, in the architecture spine | Before the prototype on MapLibre |
| OQ-A2 | WfN has no licence file. May we copy its code with a source header? | Yes; record the grant here and add a licence to both repos before they go public. | Owner | Before the engine build |
| OQ-A3 | Which laptop is the slowest we test on? | A 4-year-old mid-range laptop on battery. | Owner | Before the performance test |
| OQ-A4 | Who edits the Rive guides, and on which Rive plan? | A volunteer or paid designer; check what the free plan allows. | Owner | Before production guides |

## Assumptions

- File sizes for Rive, Lottie, Spine, GSAP, PixiJS and deck.gl are from memory and not checked on npm.
- Licence terms for the Rive editor, Spine and GSAP are from memory and need checking before a decision.
- The engine size (25 to 30 KB) is estimated from WfN's `dog.js`.
- Baked parts keep 10 roamers well under 4 ms. The prototype measures it.
- The 2-minute idle stop and the adaptive 8 ms threshold are first values.
- Guides use Rive only in production; the owner reviews code-drawn guides first.
