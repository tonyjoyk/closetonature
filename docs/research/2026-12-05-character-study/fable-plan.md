# Where to use Fable: model plan for the character work

How we split the character work between Claude models, so the most capable model is spent only where it changes the result.

## For decision

Use Fable for the three steps where taste and hard reasoning set the quality ceiling. Use Opus or Sonnet for everything else. Never let the same agent both make and approve the art.

### Summary

- **What:** a model-routing plan for the character and roaming-animal work. Fable 5.2 does the engine rebuild, the character art, and an independent art-director review. Opus 5.5 assembles. Sonnet 5.5 handles routine chores.
- **For whom:** the owner, to approve the spend. The coordinating session, to run the agents.
- **Why now:** the first art pass is running on Opus. The owner wants close to Rive quality in code, and that is the hardest, most taste-dependent part of the project.
- **Scope:** character engine, 11 characters, motion, art review, sample screens, prototype, Miro and docs. Not the production build.
- **Biggest risk:** spending Fable on long loops that polish the wrong thing. Fixed rubrics, round limits and an independent reviewer keep each loop honest.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Use Fable for the engine, art and art review | A) Yes, as below · B) Fable for art only · C) Opus only | A | A (5 Dec) |
| Store the art as data (outlines and bones in JSON) instead of hand-written drawing code | A) Data · B) Code | A: a designer can later redraw any animal in Figma or Inkscape and the engine animates it | A (5 Dec) |
| Maximum review rounds per character | A) 2 · B) 3 · C) Until the reviewer passes it | B: 3 rounds, then remaining issues go to you | B (5 Dec) |
| Build a small pose-tweaking page in the browser | A) Now · B) Only if tuning poses becomes the bottleneck | B | B (5 Dec) |

### What changed since last version

- 5 Dec: you approved all four recommendations. Work started.
- Timing: the roaming simulation and the engine v2 with the elephant pilot start now, in parallel with the Opus first pass. They live in their own folders (`characters/roam/`, `characters/v2/`), so nothing collides. The first pass is still finished, because it is the "before".
- First version.

### Open questions

- Should the guide characters (Thavala, Kaaka, Aana) also get the full Fable treatment now, or after you approve the roamers? (OQ-1)

--- Below this line: build details for the coding agent ---

## 1. Principles

1. **Spend capability where the ceiling is.** Fable goes only to steps where a better model visibly changes the result: anatomy and drawing, rig and physics maths, and critical review. Assembly, file moves, uploads and docs gain nothing from it.
2. **Keep making and judging apart.** The agent that draws a character never approves it. A separate Fable reviewer, in a fresh context, judges every render against a fixed rubric and the Walking for Nothing (WfN) references.
3. **Judge against numbers before taste.** Every loop has measurable gates (section 5) checked by scripts. The reviewer's taste judgement comes after the numbers pass.
4. **Bound every loop.** Each Fable agent gets an exact list of outputs, a round limit and a stop rule. "Keep improving until great" is not a brief.
5. **Give the full brief up front.** Fable works best with the complete task, references and acceptance criteria in its first message, run at `high` effort. Use `xhigh` only where we have seen it help.
6. **Store the art as data.** Characters live as JSON: outlines, bones, weights, poses and colours. A small engine animates them. That makes the art reviewable, diffable and replaceable by a designer later.

## 2. Model routing

| # | Step | Model, effort | Output | Gate before the next step |
| --- | --- | --- | --- | --- |
| 0 | First art pass (running now) | Opus 5.5 | Engine v1, 11 characters, renders | Owner sees it on Miro as the "before" |
| 1 | Engine v2: bending outlines, pose blending, follow-through chains, state machine | **Fable 5.2, high** | `characters/v2/engine/` with tests | Engine tests pass (section 5) |
| 2 | Character art as data, all 8 roamers | **Fable 5.2, high** | `characters/v2/data/<species>.json` and renders | Script gates pass for every species |
| 3 | Art director review | **Fable 5.2, high**, fresh context, read-only | `characters/v2/review/<species>-round-N.md` with pass or fix per character | Pass, or back to step 2 (3 rounds at most) |
| 4 | Guides: Thavala, Kaaka, Aana (and the logo) | **Fable 5.2, high**, same maker and reviewer pairing | data, renders, review | Same as steps 2 and 3 |
| 5 | Roaming and crowding simulation and its tests | **Fable 5.2, high** | `characters/roam/` and simulation logs | Simulation assertions pass |
| 6 | Sample screens (S02–S05, map key, loading, no results, flag sent, phone, paused) | Opus 5.5 | PNG and HTML in `design/final/screens-characters/` | Visual check at 1280×720 |
| 7 | Live prototype artifact | Opus 5.5 | One HTML page, published privately | Runs at 30 fps with 10 animals; reduced motion works |
| 8 | Miro chapter, uploads, start-panel links | Opus 5.5, done by the coordinator | Frames d to g | Board read-back shows no overlaps |
| 9 | Docs, commits, index updates | Sonnet 5.5 or the coordinator | README updates | Clean git status |
| 10 | Final independent review of the whole set before you review it | **Fable 5.2, high**, fresh context | `review/final.md` | Only blocking issues get fixed |

Steps 1 and 5 can run in parallel, because the engine and roaming code share only the pose interface. Step 2 waits for step 1. Steps 6 and 7 wait for steps 3 and 4.

## 3. The engine v2: how code gets close to Rive

| Rive capability | Code equivalent | Source to adapt |
| --- | --- | --- |
| Bones with skin that bends | 2D skinning: each outline point is attached to 1–2 bones with weights, then deformed every frame | New, in the style of `character.js` paths |
| Smooth changes between poses | Point-by-point blending between keyframe outlines | WfN `tracePath` (`character.js:630-640`) |
| Secondary motion | Damped springs for ears and casques; short Verlet chains for trunks, tails and trains | WfN `dog.js:94-97` and `mundu.js` |
| Behaviour states | A small state machine: walk, pause, idle, special, leave | WfN `greeting.js` pattern |
| Shading and light | Two or three tones per part, clipped shading on the back half, rim light, tint by time of day, contact shadow | WfN `rimLight`, `characterColors`, `Scene.js:403` |
| Ground contact | Phase advances by distance; stance paws pinned; two-bone IK | WfN `dog.js:145-202`, `character.js:71-80` |

**Data format, one file per species:**
- `parts`: back to front, each with a path, fill tones and bone weights;
- `bones`: rest pose;
- `poses`: walk keyframes plus idle poses;
- `gait`: phase offsets, duty, stride, bob;
- `springs`;
- `palette`: day and dusk;
- `sizes`: map 48 px, UI 160 px.

The engine is plain ES modules on Canvas 2D, with no dependencies.

## 4. Agent briefs (what each Fable agent receives)

**Every Fable maker gets:**
- the approved plan (`plan.md`) and this file;
- the WfN reference images and code paths;
- the first-pass renders, as the "before";
- the exact output paths;
- the gates in section 5;
- the round limit;
- the instruction to look at every render at 1× before reporting.

**The reviewer gets:**
- only the renders, the rubric and the references, plus read-only access to the data files;
- no access to the maker's reasoning, so its view stays independent.

**Each review entry contains:**
- a verdict: pass or fix;
- up to 5 numbered fixes, each pointing to a part or pose;
- one sentence on the overall feel.

**Stop rule:** a character passes, or reaches 3 rounds. After 3 rounds, the open fixes are listed for the owner.

## 5. Quality gates

**Scripted (must pass before any review):**
- Paw slide during stance is under 1 px per frame (elephant, tahr, gaur, macaque, peafowl).
- The walk cycle loops seamlessly: last frame to first is under 1 px per point.
- At 48 px, the silhouette is recognisable. Proxy check: a 1-bit mask at 48 px differs from every other species by at least 15%.
- No path self-intersects at any keyframe. Bones stay within their joint limits.
- Text colours meet WCAG AA wherever a character sits next to a label.
- Engine frame time is under 0.4 ms per animal per frame. That gives 10 animals in under 4 ms on the coordinator's Playwright run.

**Reviewer rubric (each scored 1–5; pass means every score is 4 or more):**
1. Reads as the species at 48 px.
2. Proportions true to the species, made slightly cuter.
3. Volume and light comparable to Juhu.
4. Motion has weight, contact and follow-through.
5. Calm. Nothing restless or attention-seeking.
6. Fits the V1 map palette at day and dusk.

## 6. Cost control

- Fable runs only for steps 1–5 and 10. Everything else stays on Opus or Sonnet.
- At most 3 review rounds per character. The reviewer reads PNGs, not huge files.
- Makers work on four-legged animals first. The elephant is the pilot: once it passes, the others reuse its patterns.
- If the elephant has not passed by round 3, stop and bring it to the owner before spending on the others.

## 7. Risks

| Risk | Mitigation |
| --- | --- |
| Fable rewrites the whole engine each round | The brief says to change only failing parts. Review fixes are numbered and scoped. |
| The reviewer drifts toward one person's taste | Fixed rubric and WfN references. The owner's feedback is added to the rubric between rounds. |
| Polish beyond what reads on screen | Judge at 48 px and 160 px only; remove detail that doesn't read (WfN rule). |
| The data format hardens too early | Version it (`schema: 1`). A designer test in a later round: draw one part in Inkscape and import it. |

## 8. Order of work

1. The Opus first pass finishes. It goes on Miro as "before".
2. Fable runs the engine v2 and the roaming simulation in parallel.
3. Fable builds the elephant as the pilot and the reviewer judges it. If it passes, the other 7 roamers follow.
4. Fable redraws the guides and the logo.
5. Opus builds the sample screens and the prototype. The coordinator updates Miro.
6. A Fable final review. Then the owner reviews on Miro and records feedback in the table.
