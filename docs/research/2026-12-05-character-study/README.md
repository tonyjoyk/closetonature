---
title: "Characters v2: design direction for the guides and the roaming animals"
template: design-direction
version: 1.0.0
status: draft
created: 2026-12-05
updated: 2026-12-05
author: Sally (bmad-agent-ux-designer), headless run
sources:
  - docs/research/2026-12-05-character-study/plan.md (approved plan and owner decisions, 5 Dec 2026)
  - docs/design/branding/contour-v2/previews/characters.png and characters.html (current characters and rules)
  - docs/design/README.md (final screens S01 to S18)
  - docs/research/2026-12-04-mvp-audit/README.md (pin ranking, map stack, owner decisions)
  - docs/design/branding/basemaps/README.md (V1 relief map, light from the north-west)
  - docs/design/tools/final.py (example parks and animals)
  - "WfN, read-only: docs/ux/research/visual-critique.md, docs/ux/research/character-study.md, docs/ux/ux-spec.md, docs/architecture/architecture.md"
  - "WfN, read-only: src/scene/dog.js, character.js, Scene.js, util.js, life.js, field.js, tests/scene.test.mjs"
  - "WfN, read-only: docs/media/juhu-scenes/juhu-six-scenes.jpg"
---

# Characters v2: design direction

## For decision

Sally's direction for redrawn guides and small animals that roam the map. It asks for four calls before the build.

### Summary

- **What:** 11 characters in Walking for Nothing's style, made a little cuter: 8 animals that roam the map near their parks, and 3 guides (Thavala, Kaaka, Aana).
- **For whom:** You make the calls below. The engine and art agent builds from below the line.
- **Why now:** Today's characters are flat and still, and no animal lives on the map. The art round starts after these calls.
- **Scope:** A design and prototype round for review. Nothing ships. Kerala, desktop, on the V1 Full relief map.
- **Biggest risk:** Moving animals pull the eye away from the pins and the list. A hard budget (at most 6 roamers at state zoom), a Pause control and reduced motion keep the map calm.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 1. Colour for characters | A) Natural colour, treated like the photos · B) Greyscale, to match the black-and-white UI | A. Your WfN style choice needs colour; the UI stays black and white. Changing the scope lock needs your word. | |
| 2. "One character per screen" rule | A) Keeps applying to guides; roamers get their own budget · B) One character in total, so no roamers beside a guide | A. They do different jobs. Only the map key (S01) has both. | |
| 3. Character in the animal panel header (S05) | A) Allow the open animal's character, small, beside the name · B) Keep today's rule: no character on the panel | A, as in the plan: at most 48 px, never instead of the photo. | |
| 4. Kaaka as the logo | A) A simplified two-tone mark drawn from the new Kaaka · B) The full shaded drawing | A. Shading and rim light do not read at 16 to 32 px. | |

### What changed since last version

- First version. It replaces the character rules on the Contour v2 character sheet.

### Open questions

- Should roamers appear on the phone page later? (OQ-1)
- Should the purple frog show only in monsoon months? (OQ-2)
- Should the light follow the visitor's time of day? (OQ-3)
- May a park show two of one species when it has fewer species than its cap? (OQ-4)
- Who sets each park's "most iconic" species? (OQ-5)

--- Below this line: build details for the coding agent ---

## Table of Contents

- [Context and audience](#context-and-audience): product, readers, surfaces, the mood we want.
- [Comp and inspiration dissection](#comp-and-inspiration-dissection): critique of today's characters; what we take from WfN, with file references.
- [Taste dials and anti-patterns](#taste-dials-and-anti-patterns): density, motion, surface; the do-not-do list.
- [Visual explorations](#visual-explorations): the look rules, the 8 roamers, the 3 guides, the "never" rules, the renders to make.
- [Roaming rules and the crowding budget](#roaming-rules-and-the-crowding-budget): testable rules with numbers.
- [Accessibility and comfort](#accessibility-and-comfort): Pause animals, reduced motion, keyboard, hit targets.
- [Token foundation](#token-foundation): sizes, light, timings, springs, starting palettes.
- [Sample screens to review](#sample-screens-to-review): CS-01 to CS-12.
- [External tool bridge](#external-tool-bridge): none this round; Rive for guides in production.
- [Open questions](#open-questions): OQ-1 to OQ-6.
- [Assumptions](#assumptions): every inference made on this headless run.

## Context and audience

The map should feel alive, and the animals on it should belong to real places.

- **Product:** Close to Nature helps people find the animals that live in Kerala's parks and learn how to spot them. The map is the left half; the animal list is the right half.
- **Readers of the screens:** parents with children, and people planning wildlife trips. The tone is simple and friendly.
- **Inherited system:** the Contour v2 brand on the V1 Full relief map (paper #F6F4EE, ink #1E2B2F, one lagoon blue #2C6683). See [Contour v2 README](../../design/branding/contour-v2/README.md).
- **Surfaces:**
  - the map at state zoom and park zoom, where roamers walk;
  - UI states where guides appear: map key, loading, no results, flag sent, phone page;
  - the logo (Kaaka).
- **Impression we want:** "There are real animals out there, and they live here." Calm first, then charming. A child notices the animals; a trip planner is never slowed down by them.
- **Owner decisions this builds on (5 Dec 2026, [plan.md](plan.md)):**
  - Style: WfN rendering, made a little cuter.
  - Roamers: Asian elephant, Nilgiri tahr, lion-tailed macaque, great hornbill, Malabar giant squirrel, gaur, Indian peafowl, purple frog.
  - Guides: keep Thavala, Kaaka and Aana and redraw them. Kaaka stays the logo.
  - Sample screens on base map V1 Full relief.

## Comp and inspiration dissection

Two references: today's Contour v2 characters (what we replace) and Walking for Nothing (what we learn from).

### Today's characters: what works and what to improve

Source: [characters.png](../../design/branding/contour-v2/previews/characters.png).

| Keep (what works) | Why |
| --- | --- |
| Calm paper UI with one accent colour | The animal photos and the map carry the colour. |
| The V1 relief map shows real forest | Roamers can walk where the forest really is. |
| One character per screen, never on controls | Characters never compete with the task. |
| Characters always sit next to plain words | Nothing depends on the picture. |
| Kaaka with binoculars as the logo idea | "Looking for animals" in one shape. |

| Improve | What we see | Fix in this direction |
| --- | --- | --- |
| Thick outlines, primitive circles | No volume, no shading, no light. | LOOK-1 to LOOK-4: filled shapes, 2 to 3 tones, rim light, no outlines. |
| Static poses | Nothing moves, so nothing feels alive. | Procedural gaits and idles; roamers on the map. |
| Generic proportions | Aana does not read as an Asian elephant (small ears, but no twin-domed head or arched back). | Species reads in the cast tables below. |
| No tie to place | The map is about where animals live, but no animal lives on it. | Roamers walk near their real parks (ROAM-1). |
| Pins carry two-letter initials | Initials say nothing to a child. | Out of scope here; the final screens use photo pins. Roamers add the picture of the animal next to the pin. |

### Walking for Nothing: what we take

WfN is cloned read-only at `/home/user/tonyjoyk/walking-for-nothing`. Paths below are relative to it. Reference image: `docs/media/juhu-scenes/juhu-six-scenes.jpg` (the man and Juhu the dog in six lights).

**Rendering.** All plain Canvas 2D; p5 only runs the frame loop.

| Source | Take this | Reject this | Why |
| --- | --- | --- | --- |
| `src/scene/dog.js:214-328` (`drawDog`) | Filled paths, no outlines, back-to-front: far legs, tail, body, near legs, head. | Fixed-width `lineTo` legs in `leg()` (`:204-212`). | Layering gives depth; tapered limbs read better than tubes. |
| `src/scene/dog.js:134-143`, `src/scene/character.js:184-200` | Far limbs in a shade tone at base × 0.75; every colour tinted by the scene light (`tint`, `charTint`, `charBrightness`). | Per-character hard-coded colours with no tint. | One light rule keeps every character in the same world. |
| `src/scene/character.js:317-333` (`limbPath`), `:410-431` (`taperedPath`) | Tapered capsule limbs with an optional calf or forearm bulge. | | WfN's own critique: tubes look like cardboard. |
| `src/scene/character.js:345-360` (`rimLight`) | A thin lit edge on the side facing the light. | | Cheap, and it makes a flat shape feel lit. |
| `src/scene/Scene.js:398-415` (`drawContactShadows`) | A radial-gradient contact shadow, drawn before the character. | | WfN's study rates it the best payoff for the effort. |
| `src/scene/life.js:192-218` (grain) | A subtle grain over the character. | Full-screen grain over our UI. | Grain matches WfN without dirtying our paper UI. |
| `src/scene/field.js:181-202` (`drawMassCached`) | Cache static parts as bitmaps and redraw only when the light changes. | | Keeps the frame budget (PERF-3). |

**Motion.**

| Source | Take this | Why |
| --- | --- | --- |
| `src/scene/Scene.js:249-250`, `src/scene/dog.js:80-83` | Gait phase advances by distance moved: `phase += moved / stride`. | Feet never skate. WfN measured 61.7 px of slide per step before this fix. |
| `src/scene/dog.js:161-202` (`pawTarget`, `solve`, `dogPose`), `src/scene/character.js:71-80` (`solveLeg`) | Paws pinned in stance; two-bone IK by the law of cosines; swing on a smoothstep arc. | The base of every quadruped rig. |
| `src/scene/dog.js:147-148`, `:182-202` | Walk to trot blend: phase offsets `[0, .25, .5, .75]` to `[0, .5, .5, 0]`, duty 0.64 to 0.5. | Tuned per species (elephant: slow lateral walk). |
| `src/scene/dog.js:156`, `:218` | Body bob `-(0.8 + 2.2g)·cos(4πψ)` plus a separate head bob. | Weight. |
| `src/scene/dog.js:94-97` | Damped springs: `v = (v + (target − x)·k·dt)·e^(−d·dt)`. Tail k 60, d 6; ears k 180, d 9. | We use them for trunks, tails, crests, ears and casques. |
| `src/scene/dog.js:74` | Exponential speed easing; brake faster than accelerate. | No snapping. |
| `src/scene/util.js` | `rng`, `noise1`, `wobble`, `tint`, `mix`, `css`. | Deterministic variety. |
| `src/scene/life.js:60` (bird wing flap) | Wing flap, scaled up, for the hornbill's glide. | |

**Discipline.**

| Source | Rule we adopt |
| --- | --- |
| `docs/ux/ux-spec.md`, principle 4 | Judge at real size. Detail that does not read at 1× is removed, not sharpened. |
| `docs/ux/ux-spec.md`, "Figure" | The character is the darkest, clearest shape near it. |
| `docs/ux/ux-spec.md`, principle 2 | Nothing snaps. Every change eases over at least 0.8 s. |
| `docs/ux/research/character-study.md`, section 6 | Contact shadow first. |
| `tests/scene.test.mjs:43-102` | Test what can be measured: a planted foot slides less than 1 px (Juhu: under 2 px). |
| `docs/ux/research/visual-critique.md`, section 4 | Fix what visitors notice first, in that order. |

**Not ported.** They do not read at 40 to 80 px: the UCI gait data (`gaitData.js`), the Verlet mundu (`mundu.js`) and the pendulum arms.

**Missing in WfN, so we add it.** 2D heading and turning, wander and steering, an agent budget, culling of roamers off the visible map, and blinks and idle behaviours.

## Taste dials and anti-patterns

The characters are ambient. They reward a second look and never ask for the first one.

| Dial | Setting | In practice |
| --- | --- | --- |
| Visual density | 2 of 5 on the map; 3 of 5 on the character page | At most 6 roamers among about 9 pins and 7 dots at state zoom (BUD-2). |
| Layout variance | Fixed slots | Guides sit in fixed places in each state; roamers stay in their home rings. |
| Motion intensity | 2 of 5 | Slow walks, long pauses, staggered idles. Nothing snaps; every change eases over at least 0.8 s. |
| Surface temperature | Warm | Paper UI. Characters in natural colour under a soft day light from the north-west. |
| Border vs shadow | Shadow | No outlines on characters. A soft contact shadow grounds each one. The UI keeps its 1.5 px borders. |

**Anti-patterns (do not do):**

- Outlined doodles built from primitive circles (today's set).
- A sticker look: a white outline or white halo around a character.
- Big glossy anime eyes, blush cheeks, human clothes. Cuteness stops at LOOK-4.
- Feet that skate, metronome sine loops, sudden starts or stops.
- Everything moving at once, or idles in sync. Each roamer gets its own random seed.
- Characters on buttons, chips, pins, search, score cards or error messages.
- Saturated "game" colours, neon, gradients that glow.
- Speech bubbles on the map.
- Emoji animals and generic clip art.
- Captivity cues: chains, bells, caparisons, cages, people feeding animals.

## Visual explorations

The direction for every character, and the renders that will settle it.

### Look rules

| ID | Rule | Check |
| --- | --- | --- |
| **LOOK-1 No outlines** | Every shape is a filled path. Each surface has 2 or 3 tones plus a rim light. | No `stroke()` on any body outline in the species files. |
| **LOOK-2 Far side in shade** | Far limbs, far ear and far wing use the shade tone, base × 0.75. | Colour check in the species file. |
| **LOOK-3 One light** | Light comes from the north-west (upper left), as in the V1 relief hillshade. The rim light sits on the upper and light-facing edges. | All 11 on one sheet: every rim is on the same side. |
| **LOOK-4 A little cuter** | Head about 15% larger than true proportion. Eyes about 20% larger, with one catch-light. Softer, rounder silhouettes. | Side by side with a true-proportion render. |
| **LOOK-5 Side-on** | Always side-on, with a small three-quarter turn of the head, as in WfN. | |
| **LOOK-6 Grounded** | Every character has a contact shadow, drawn before the body. | |
| **LOOK-7 Grain** | A subtle grain over the character, matching WfN. | Not visible at 48 px; visible at 160 px. |
| **LOOK-8 Reads at 48 px** | A reviewer names each roamer from its solid black silhouette at 48 px. | Silhouette sheet at 48 px. |
| **LOOK-9 Stands out from the map** | Each roamer's body contrasts at least 3:1 with the map pixels under it. A soft pale ground patch under the contact shadow helps on dark forest. | Measured on CS-01 and CS-02. |
| **LOOK-10 Sizes** | Map: fits a 48 × 40 px box. UI states: 96 to 160 px. Character page and phone page: up to 240 px. | Rendered at all three sizes. |

### The 8 roamers

Parks are from the example data in [final.py](../../design/tools/final.py). Real parks come from the published data (ROAM-1).

| Roamer | Parks (example data) | Reads at 48 px by | Gait and motion | Signature idle | Personality |
| --- | --- | --- | --- | --- | --- |
| Asian elephant | Periyar, Wayanad, Parambikulam, Chinnar, Aralam | Twin-domed head, small rounded ears, arched back, trunk | Slow lateral-sequence walk on the dog rig; trunk and tail on springs | Dust-bath flick; ear fan | Unhurried and gentle. The calm centre of the map. |
| Nilgiri tahr | Eravikulam | Stocky goat shape, dark coat, pale saddle, short curved horns | Walk, then a short bound | Looks up, showing the curved horns | Sure-footed and alert. |
| Lion-tailed macaque | Silent Valley, Parambikulam, Periyar, Shendurney | Black body, silver-grey mane round the face, tufted tail | Quadrupedal walk; tail tuft on a spring | Sits and grooms | Watchful and a little shy. |
| Great hornbill | Thattekad, Athirappilly, Parambikulam, Periyar | Big yellow casque, black and white wings, white tail with a black band | Hops on the ground; short glide between two points | Turns its casque | Proud and stately. |
| Malabar giant squirrel | Thattekad, Periyar, Wayanad, Silent Valley | Maroon and black back, cream belly, very long tail | Scamper and pause; long tail on a spring | Tail flick | Busy and quick, then still. |
| Gaur | Periyar, Wayanad, Parambikulam, Eravikulam | Huge dark body, shoulder hump, pale forehead, white "stockings" | Heavy walk, head low | Head toss | Strong, quiet, unbothered. |
| Indian peafowl | Chulannur, Chinnar, Peechi | Blue neck, crest, long green train carried closed | Walk with a forward head-bob; crest on a spring | A rare tail fan | Showy, but only now and then. |
| Purple frog | Periyar | Round purple-grey body, small head, pointed pale snout | A hop curve, not a gait | Mostly hidden; appears in monsoon months (OQ-2) | A secret. Rare to see, so a treat when it shows. |

### The 3 guides

Guides are UI illustrations. They do not roam. They have gentle idles (blink, breathe) and appear next to plain words. They are code-drawn for this review and move to Rive in production (see [External tool bridge](#external-tool-bridge)).

| Guide | Personality | Where it appears | Poses | Never |
| --- | --- | --- | --- | --- |
| **Thavala**, the frog | Patient and calm. Waits with you. | Map key, first visit (S01): peeks over the top edge of the key card. Loading (S15): sleeps beside "Getting the map ready." | Peek, hold a sign, sleep, hop | Looks like a real species. Thavala is a generic leaf-green frog, so nobody mistakes it for the purple frog or for data. |
| **Kaaka**, the crow, also the logo | Curious and sharp-eyed. Always looking. | Logo in the header and favicon. No results (S12): binoculars up beside "No animals or parks match." Flag sent (S18): carries the note beside "Thanks. We got your note." | Binoculars, carry a note, hop and tilt the head | Appears on a real error (data error, unknown link). Pecks, steals or is shown as a pest. The logo never animates. |
| **Aana**, the elephant calf | Gentle and steady. Shows the way. | Empty states such as "No parks in this part of the map." Phone page (S14): holds the "Best on a computer" sign. | Peek, hold a sign, calf walk | Shares a screen with elephant roamers. Wears captivity props: bells, chains, a caparison. |

Kaaka keeps the house crow's grey nape, so it reads as a Kerala crow. Aana keeps the Asian calf's fuzzy head and twin domes. See OQ-6 on the name.

### "Never" rules for every character

| ID | Rule |
| --- | --- |
| **NEV-1 Not on controls** | No character sits on a button, chip, pin, dot, search box, score card or map control. |
| **NEV-2 Not on errors** | No character appears on a data error or an unknown-link message. |
| **NEV-3 Words carry meaning** | Every message next to a character is complete in plain words. The character adds nothing that the words lack. |
| **NEV-4 Never covers the UI** | No character covers a pin, label, control, text or popover. |
| **NEV-5 No harm or captivity** | No hunting, injury, distress, chains, cages, or people feeding or touching an animal. |
| **NEV-6 Park level only** | No roamer suggests a place more precise than its park. Roamers are a picture of "lives in this park", never a sighting. |
| **NEV-7 No talking** | Characters do not talk. Words come from the UI, never from a speech bubble. Signs and notes are props. |
| **NEV-8 Nothing snaps** | No character flashes, jumps cut or changes state in under 0.8 s. |
| **NEV-9 Guides: one per screen** | At most one guide on a screen. The logo does not count. |

### Renders to make and review

From [plan.md](plan.md) section 5.2. Results go on the Miro board, "Characters v2".

- A character page: all 11 at 240 px, 160 px and 48 px.
- A 48 px silhouette sheet (LOOK-8).
- One walk-cycle filmstrip per character, and its idle poses.
- A day tint and a dusk tint of the character page.
- GIF loops for walk and idle, each at most about 3 MB.
- Each frame looked at 1× before it goes up.

Which explorations won or lost is recorded here after the owner's review.

## Roaming rules and the crowding budget

Every rule is a testable statement with a number. Rules come from [plan.md](plan.md) section 4. The crowding simulation (120 s at state and park zoom, logged as JSON) checks every BUD and CTX rule.

### Where they roam

| ID | Rule | Test |
| --- | --- | --- |
| **ROAM-1 Real parks only** | A roamer appears only at a park where its species has a record in the published data. | Every roamer's park is in that species' park list. |
| **ROAM-2 Home ring** | Each roamer stays inside a home ring: 28 px radius at state zoom, 70 px at park zoom. Between the two, the radius scales with zoom. | Distance from anchor ≤ radius in every frame. |
| **ROAM-3 Ring anchor** | The ring's centre is the point nearest the park that keeps the whole ring 24 px clear of the park's pin, badge and label. If no point within 80 px fits, the park gets no roamer at that zoom. | Anchor distance ≤ 80 px; clearance holds for every ring point. |
| **ROAM-4 On land** | A roamer never leaves Kerala's land mask. | No frame puts a roamer's feet on sea or outside Kerala. |
| **ROAM-5 Forest first** | The frog and the macaque pick wander targets on forest pixels of the V1 land-cover mask. Other species may use any land pixel. | At least 90% of their wander targets are forest pixels. |

### How they move

| ID | Rule | Test |
| --- | --- | --- |
| **ROAM-6 States** | Each roamer is in one of five states: enter, wander, pause, idle, leave. | State log in the simulation. |
| **ROAM-7 Steering** | Wander uses a Reynolds-style seek towards a target plus a small wander jitter. | |
| **ROAM-8 Turn rate** | A roamer turns at most 90° per second. | Heading change per frame ≤ 90° × dt. |
| **ROAM-9 Side-on heading** | Heading stays within 35° of horizontal, so a side-on drawing still reads. A change of facing (left to right) takes 0.8 s, head first. | Heading log; flip duration. |
| **ROAM-10 Speed easing** | Speed eases exponentially towards its target, as in WfN `dog.js:74`. Walk speeds are 4 to 12 px/s at map size, set per species. | No speed step larger than 1 px/s between frames at 30 fps. |
| **ROAM-11 No skating** | Gait phase advances by distance moved in screen pixels. A planted paw moves less than 1 px per frame. | Paw-slide test on the elephant, tahr and gaur rigs. |
| **ROAM-12 Calm rhythm** | Each roamer spends at least 40% of its time in pause or idle. Idles never start together: each roamer has its own random seed. | Time share per state in the simulation. |

### The budget

The budget runs every 1 second, and at once when the filter, zoom band or panel changes.

| ID | Rule | Test |
| --- | --- | --- |
| **BUD-1 Cap in view** | At most 6 roamers in view at state zoom. At most 10 at park zoom. | Count per frame. |
| **BUD-2 Cap per park** | At most 1 roamer per park at state zoom. At most 3 at park zoom. | Count per park per frame. |
| **BUD-3 Parks in view only** | Only parks whose anchor is inside the visible map get roamers. | |
| **BUD-4 Park order** | Parks are served in the same order as pins: the open animal's parks, then the selected park, then parks with the most animals in the current filter ([audit, section 3](../2026-12-04-mvp-audit/README.md#3-how-the-crowded-map-centre-is-solved)). | Order log. |
| **BUD-5 Species choice** | Each park shows its most iconic species that matches the active group filter. If no roamer species matches (for example, Reptiles), the park has no roamer. | With the Reptiles filter, 0 roamers. |
| **BUD-6 Spacing** | Roamers stay at least 64 px apart, centre to centre. | Minimum pair distance per frame ≥ 64 px. |
| **BUD-7 UI clearance** | A roamer's box stays at least 24 px from every pin, dot, badge, label, map control, popover, map key and location card. | Minimum box gap per frame ≥ 24 px. |
| **BUD-8 Layer order** | Roamers draw above the map tiles and below pins, dots and labels. | Visual check; DOM order. |
| **BUD-9 Rotation** | Every 25 to 40 s, one roamer walks out and fades over 0.8 s. Another species from the same park walks in. A hovered or focused roamer is never rotated out. | Over 120 s, at least 3 rotations; none of a focused roamer. |

### Context rules

| ID | Rule | Test |
| --- | --- | --- |
| **CTX-1 Panel open** | When an animal panel is open, only that animal roams, at its own parks. All other roamers fade out over 0.8 s. If the animal is not one of the 8 roamer species, no roamers show. | With Asian elephant open, every roamer is an elephant. |
| **CTX-2 Pan and zoom** | While the map pans or zooms, roamers stop walking but stay fixed to the map. They resume 0.5 s after the map settles. | No gait progress during a move; resume delay 0.5 s ± 0.05 s. |
| **CTX-3 Hidden tab** | When the tab is hidden, the loop stops. On return, no roamer jumps: the time step is capped at 0.1 s. | 0 frames drawn while hidden. |
| **CTX-4 Filter change** | When the filter changes, roamers that no longer match leave over 0.8 s. New ones enter. | |
| **CTX-5 Tile focus (S04)** | When a tile is in focus and other parks fade, roamers at faded parks fade to the same opacity as those parks' pins. | |

### Interaction

| ID | Rule | Test |
| --- | --- | --- |
| **INT-1 Name tag** | Hover or keyboard focus shows a name tag: the animal's common name and its park. | |
| **INT-2 Open** | Click, Enter or Space opens that animal's panel. | |
| **INT-3 Stops for you** | A hovered or focused roamer eases to a stop within 0.8 s and stays still until hover and focus leave. | Position unchanged while focused. |
| **INT-4 Keyboard order** | Roamers come after the pins in the Tab order, in park order (BUD-4). | Tab sequence check. |
| **INT-5 Hit target** | Each roamer's hit target is at least 32 × 32 px. | |
| **INT-6 Not hover-only** | Every roamer action works by click and keyboard. Every roamer animal is also in the list. | |

### Performance

The engine choice and its integration are in [adr-character-engine.md](adr-character-engine.md).

| ID | Rule | Test |
| --- | --- | --- |
| **PERF-1 One overlay** | All roamers draw on one canvas above the map tiles and below the pins. | |
| **PERF-2 Frame cap** | The loop runs at no more than 30 frames per second. | Frame interval ≥ 33 ms. |
| **PERF-3 Frame budget** | One frame for 10 roamers takes less than 4 ms (median of 300 frames). | Playwright timing. |
| **PERF-4 Light cache** | Static parts of each character are cached as bitmaps per light, as WfN caches its undergrowth. | Cache rebuilds only on a light or size change. |

## Accessibility and comfort

The map must stay calm for everyone, and nothing may depend on seeing an animal move.

| ID | Rule | Test |
| --- | --- | --- |
| **ACC-1 Pause animals** | The map controls have a "Pause animals" toggle. Paused roamers ease to a stop over 0.8 s and hold an idle pose. After that, 0 frames are drawn. | Toggle; frame counter. |
| **ACC-2 Remembered** | The pause choice is saved in the browser and applied on the next visit. | Reload keeps the choice. |
| **ACC-3 Reduced motion** | With `prefers-reduced-motion: reduce`, roamers stand still in an idle pose, as small illustrations. They do not enter, leave or rotate. Guides show a still pose. The toggle starts as paused, and the visitor may still press play. | Emulated media query in Playwright. |
| **ACC-4 WCAG 2.2.2** | Moving content that starts on its own and lasts over 5 s can be paused (ACC-1). | |
| **ACC-5 Names** | Each roamer is a button named, for example, "Asian elephant at Periyar Tiger Reserve". The canvas itself is hidden from screen readers. | Accessibility tree check. |
| **ACC-6 Quiet to screen readers** | Movement and rotation are never announced. Rotation never moves keyboard focus. | |
| **ACC-7 Focus ring** | A focused roamer shows a 2 px ink ring with a 2 px paper gap, at least 3:1 against the map. | Contrast check. |
| **ACC-8 Name tag contrast** | Name tag text contrasts at least 4.5:1 with its plate. The tag stays 8 px inside the map edge. | |
| **ACC-9 Hit targets** | Roamer hit targets are at least 32 × 32 px, above the WCAG 2.5.8 minimum of 24 px. | |
| **ACC-10 Guides are decorative** | Guide images have empty alt text, because the words beside them carry the meaning (NEV-3). | |
| **ACC-11 No flashing** | No character flashes. Nothing changes faster than an 0.8 s ease (NEV-8). | |

## Token foundation

Character tokens for the engine and art agent. No `DESIGN.md` companion is written on this run; these fold into the project `DESIGN.md` when the UX system spec is written.

| Token | Value | Source |
| --- | --- | --- |
| `char.size.map` | 48 × 40 px box | Plan section 3 |
| `char.size.ui` | 96 to 160 px | Plan section 3 |
| `char.size.hero` | 240 px | Plan section 3 |
| `char.hit.min` | 32 px | Plan section 4 |
| `char.light.dir` | From the north-west (upper left) | V1 hillshade |
| `char.light.day` / `char.light.dusk` | Day: neutral warm white. Dusk: warmer, about 15% darker. | WfN `charTint`, `charBrightness` |
| `char.shade` | Base × 0.75 | WfN `characterColors` |
| `char.rim.width` | 2 px at 160 px; 1 px at 48 px | WfN `rimLight` (`w` 1.6 to 3) |
| `char.shadow` | Radial ellipse, about 1.1 × body length wide | WfN `drawContactShadows` |
| `char.head.scale` / `char.eye.scale` | 1.15 / 1.2 | LOOK-4 |
| `motion.ease.min` | 0.8 s | WfN UX principle 2 |
| `motion.resume` | 0.5 s after the map settles | CTX-2 |
| `motion.rotate` | 25 to 40 s | BUD-9 |
| `motion.turn.max` | 90° per second | ROAM-8 |
| `spring.tail` / `spring.ear` | k 60, d 6 / k 180, d 9 | WfN `dog.js:94-97` |
| `spring.trunk` / `spring.crest` | k 40, d 5 / k 150, d 9 | Starting values |
| `loop.fps` | 30 | PERF-2 |

**Starting palettes** (base colour first; shade is base × 0.75; tune at 1×):

| Character | Base and accents |
| --- | --- |
| Asian elephant | Slate grey #6F6B67, dust brown #8A7360, pink-freckled ear edge #B89A8E |
| Nilgiri tahr | Dark brown #4E3B2C, pale saddle #B9AE9C, horn #3A332C |
| Lion-tailed macaque | Black #1F1C1B, silver mane #C2BCB2, face #2A2422 |
| Great hornbill | Black #1C1C1C, white #F2EFE6, casque yellow #E3B23C, eye red #B8322A |
| Malabar giant squirrel | Maroon #7A3826, black #241A17, cream #E8D5AE |
| Gaur | Black-brown #2E241E, white stockings #ECE5D5, forehead #9C8C74 |
| Indian peafowl | Neck blue #1F5FA8, train green #2F6B4A, crest #1F5FA8 |
| Purple frog | Purple-grey #6B5A78, pale snout #C9BFCB |
| Thavala | Leaf green #8DB255, belly #E4EBCB |
| Kaaka | Black #22262A, grey nape #8C8F91 |
| Aana | Calf grey #8E8A86, fuzz #6F6B67, ear edge #B89A8E |

## Sample screens to review

From [plan.md](plan.md) section 5.3. Every screen at 1280 × 720 on the V1 Full relief map, checked at 1×. IDs in brackets are the [final screens](../../design/README.md).

| ID | Screen | What it proves |
| --- | --- | --- |
| CS-01 | Home with roamers at state zoom (S02) | BUD-1 to BUD-8: at most 6 roamers, 1 per park, clear of pins and dots. |
| CS-02 | Thattekad zoomed, with 3 roamers (S03) | Park zoom caps and the 70 px ring. Needs OQ-4. |
| CS-03 | Hovering a roamer, with its name tag | INT-1, INT-3, ACC-7. |
| CS-04 | Animal panel open (S05): only elephants roam, at their parks; the panel header shows the elephant character | CTX-1 and decision 3. |
| CS-05 | Map key with Thavala (S01) | Guide and roamers on one screen (decision 2). |
| CS-06 | Loading with Thavala sleeping (S15) | Guide in a state. |
| CS-07 | No results with Kaaka and binoculars (S12) | Guide in a state. |
| CS-08 | Flag sent with Kaaka carrying a note (S18) | Guide in a state. |
| CS-09 | Phone page with Aana (S14) | Guide at hero size. |
| CS-10 | Reduced motion and paused state | ACC-1 to ACC-3. |
| CS-11 | Before and after: old characters against new | The critique, resolved. |
| CS-12 | Crowding-rule diagram with numbered callouts | BUD and ROAM rules at a glance. |

## External tool bridge

None in this round. Every character is code-drawn, because Rive files need the Rive editor.

The [engine record](adr-character-engine.md) compares code-drawn rigs, Rive, Lottie, Spine, SVG with CSS or GSAP, and PixiJS or deck.gl. Its recommendation, from a usability view:

- **Roamers** stay code-drawn in production. They need IK paws, the budget and per-roamer variety, which only code gives us.
- **Guides** move to Rive in production. Their job is expression in a few fixed states (map key, loading, no results, flag sent, phone page), and a designer should own that.
- Rive guides must keep the comfort rules: a still state for reduced motion and Pause (ACC-3), and a static poster while the runtime loads.

## Open questions

| ID | Question | Recommendation | Owner | Needed by |
| --- | --- | --- | --- | --- |
| OQ-1 | Should roamers appear on the phone page later? | Not in the MVP: the phone page asks people to open the site on a computer. Revisit with a mobile layout. | Owner | Before any mobile work |
| OQ-2 | Should the purple frog show only in monsoon months, and stay burrowed otherwise? | Yes. It teaches something true. Outside those months Periyar shows its next species. A naturalist confirms the months. | Owner, then the data reviewer | Before the species files are final |
| OQ-3 | Should the light follow the visitor's local time (day, dusk)? | Not in the MVP. Fixed day light; the dusk render is for review only. | Owner | Before the prototype |
| OQ-4 | May a park show two of one species when it has fewer roamer species than its cap? Thattekad has only two of the 8 in the example data, but CS-02 shows 3 roamers. | Yes, as a pair (two hornbills, or a cow elephant and calf). | Owner | Before CS-02 |
| OQ-5 | Who sets each park's "most iconic" species, and where is it stored? | A rank per park and species in the curated data in Git, reviewed like other data. | Owner and data reviewer | Before the PRD |
| OQ-6 | "Aana" means elephant in Malayalam; a calf is "aanakkutti". Keep the name? | Keep "Aana" and describe it as "Aana, the elephant calf". | Owner | Before the character page |

## Assumptions

Inferred on this headless run. Each needs the owner's or the build's confirmation.

- ROAM-3: the plan's 28 px ring centred on a park would always overlap that park's own pin, so the ring moves to a nearby anchor, at most 80 px away. Parks that cannot fit one get no roamer.
- ROAM-2: the radius scales linearly with zoom between state and park zoom. The zoom bands come from the map spec.
- ROAM-5: "prefer forest" means at least 90% of wander targets on forest pixels.
- ROAM-9: heading within 35° of horizontal; a facing flip takes 0.8 s.
- ROAM-10, ROAM-12: walk speeds of 4 to 12 px/s, and at least 40% of the time paused or idle.
- BUD-4: the roamer park order reuses the pin ranking from the audit.
- CTX-5: roamers follow their park's fade in S04. The plan does not say.
- INT-1: the name tag shows the common name and the park.
- INT-3: a hovered or focused roamer stops. The plan does not say, but a moving target is hard to click.
- ACC-3: under reduced motion the Pause toggle starts as paused and can still be pressed.
- LOOK-4: eyes about 20% larger. The plan says "slightly bigger".
- LOOK-9: 3:1 contrast against the map, helped by a pale ground patch. Needs checking on the dark V1 forest.
- LOOK-10: guides at 96 to 160 px in UI states. Today's guides are 40 to 70 px.
- Gaur parks come from the example data. The plan's species table gives none.
- Roamers are on by default, with the Pause toggle.
- The starting palettes and the trunk and crest spring values are first guesses, tuned at 1×.
- No `DESIGN.md` companion is written; the tokens live in this file until the UX system spec.
