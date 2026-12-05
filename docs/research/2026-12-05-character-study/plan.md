# Plan: high-fidelity characters and roaming animals for Close to Nature

## Context

The owner finds the current characters low quality. They are Thavala, Kaaka and Aana in `docs/design/branding/contour-v2/characters.html`: flat, geometric, outlined SVG doodles in stiff poses. The owner's own project, Walking for Nothing (WfN), cloned read-only at `/home/user/tonyjoyk/walking-for-nothing`, has far better characters: the man in a mundu and Juhu the dog.

The owner wants:
1. High-fidelity characters in WfN's style, reusing its motion code where it fits.
2. Cute, small animals that roam the map near the parks where they really live, with a rule that stops crowding.
3. A detailed plan first, then on the same Miro board:
   - the critique and what we learn from WfN;
   - the plan;
   - sample screens showing the characters across the UI;
   - one page with every character.

This is a design and prototype round for review. Nothing ships.

**Owner decisions (5 Dec):**
- Style: WfN rendering, made a little cuter.
- Roamers: 8 signature species (Asian elephant, Nilgiri tahr, lion-tailed macaque, great hornbill, Malabar giant squirrel, gaur, Indian peafowl, purple frog).
- Guides: keep Thavala, Kaaka and Aana and redraw them. Kaaka stays the logo.
- Sample screens on base map V1 Full relief.

## 1. Critique of the current visuals (goes on Miro as "What works / what to improve")

**What works:**
- Calm paper UI with one accent colour.
- The V1 relief map shows real forest.
- The "one character per screen, never on controls" rule.
- Characters always appear next to plain words.
- Kaaka-with-binoculars as the idea for the logo.

**What to improve:**
- Characters use thick outlines and primitive circles. There is no volume, no shading and no light.
- Poses are static. Nothing moves, so nothing feels alive.
- Proportions are generic. Aana doesn't read as an Asian elephant (small ears, domed head).
- There is no tie to place. The map is about where animals live, but no animal lives on it.
- Pins carry two-letter initials instead of a picture of an animal.

## 2. What we take from WfN (from the code study)

**Rendering** (all plain Canvas 2D; p5 only runs the frame loop):
- Filled paths with no outlines. Back-to-front layering, with far limbs in a "shade" colour at base×0.75.
- Tapered capsule limbs: `limbPath`, `character.js:317-333`, and `taperedPath`, `:410-431`.
- A thin lit edge from `rimLight()` (`character.js:345-360`).
- Colours tinted by the scene light (`characterColors`, `:184-200`).
- A radial-gradient contact shadow (`Scene.js:403-412`).

**Motion:**
- Gait phase advances by distance moved: `phase += 2π·moved/cycleLen` (`Scene.js:249`), so feet never skate.
- Feet are pinned to the ground in stance. Legs use two-bone IK with the law of cosines (`character.js:71-80`), and steps blend with smoothstep.
- The quadruped template is `dog.js`:
  - pose, paw target and leg solve: `:145-202`;
  - the walk/trot blend: phase offsets `[0,.25,.5,.75]`→`[0,.5,.5,0]`, duty 0.64→0.5;
  - body bob `-(0.8+2.2g)cos(4πψ)`;
  - a separate head bob.
- Damped springs for secondary motion: `v=(v+(target−x)·k·dt)·e^(−d·dt)`. Tail uses k 60 / d 6; ears use k 180 / d 9 (`dog.js:94-97`). We use the same for trunks, tails, crests and ears.
- Exponential speed easing (`dog.js:74`), and the rule "nothing snaps; ease ≥0.8 s".
- `util.js`: rng, noise1, tint.

**Discipline** (from `visual-critique.md` and `ux-spec.md`):
- Judge at real size, and cut detail that doesn't read at 1×.
- The character is the darkest, clearest shape in the frame.
- Contact shadow first: it gives the most quality for the effort.
- Test measurable things, such as foot slide under 1 px.

**Not ported** (won't read at 40–80 px): gait data from the dataset, the mundu cloth and the pendulum arms.

**Missing in WfN, so we add it:**
- 2D heading and turning.
- Wander and steering.
- An agent budget.
- Culling of characters off the visible map.
- Blinking and idle behaviours.

## 3. The character system

**One engine, many species.** A small Canvas 2D module, with no p5:
- `docs/design/characters/engine/`:
  - `rig.js`: a quadruped/biped/bird/hopper pose solver adapted from `dog.js`;
  - `springs.js`;
  - `shading.js`: rimLight, limbPath, taperedPath, contact shadow, tint;
  - `util.js`, copied from WfN;
  - `species/*.js`: one file per animal with proportions, colours, gait parameters and idle behaviours;
  - `render.mjs`: draws poses or frames to PNG with Playwright and Chromium.
- WfN is the owner's own code, so we copy it with a header comment naming the source file.

**Look:**
- WfN rendering made slightly cuter:
  - heads about 15% larger;
  - eyes slightly bigger, with a catch-light;
  - softer, rounder silhouettes.
- 2–3 tones per surface plus the rim light. No outlines.
- A subtle grain to match WfN.
- Always side-on with a small ¾ head turn, as WfN does.
- Designed to read at 48 px on the map and to look rich at 160–240 px in UI states.

**Species and motion:**

| Character | Role | Gait / motion | Signature idle |
| --- | --- | --- | --- |
| Asian elephant | roamer (Periyar, Wayanad, Parambikulam, Chinnar, Aralam) | slow lateral-sequence walk (dog rig, offsets tuned); trunk spring | dust-bath flick, ear fan |
| Nilgiri tahr | roamer (Eravikulam) | walk + short bound | look-up with curved horns |
| Lion-tailed macaque | roamer (Silent Valley, Parambikulam, Periyar, Shendurney) | quadrupedal walk; tail-tuft spring | sit and groom |
| Great hornbill | roamer (Thattekad, Athirappilly, Parambikulam, Periyar) | hop on ground; short glide between two points (wing flap from `life.js` birds, scaled up) | casque turn |
| Malabar giant squirrel | roamer (Thattekad, Periyar, Wayanad, Silent Valley) | scamper-and-pause; long tail spring | tail flick |
| Gaur | roamer | heavy walk, head low | head toss |
| Indian peafowl | roamer (Chulannur, Chinnar, Peechi) | walk with forward head-bob | rare tail fan |
| Purple frog | roamer (Periyar) | hop curve instead of a gait | appears only in monsoon months, otherwise burrowed |
| Thavala (frog) | guide: map key, loading | hop / sit | sleep, peek |
| Kaaka (crow) | guide and logo: no results, flag sent | hop + head tilt | binoculars, carry note |
| Aana (elephant calf) | guide: empty states, phone page | calf walk | peek, hold a sign |

## 4. Roaming behaviour and the crowding rule

**Where they roam:**
- Each roamer belongs to one park. It wanders inside a home ring around the park's centre: 28 px radius at state zoom, 70 px at park zoom.
- It never leaves Kerala's land mask. The frog and the macaque prefer forest pixels from the V1 land-cover mask.

**Behaviour states:** wander, pause, idle, leave.
- Wander uses a Reynolds-style seek plus wander jitter.
- Turning is limited to about 90° per second.
- Speed eases exponentially, as in `dog.js:74`.
- Gait phase advances by distance in screen pixels.

**Budget, applied every second:**
- At most 6 roamers in view at state zoom and 10 at park zoom.
- At most 1 per park at state zoom and 3 at park zoom.
- Only parks inside the view get roamers. Each park shows its most iconic species that matches the active group filter.
- Roamers stay at least 64 px apart and at least 24 px from any pin, badge, label, map control or popover.
- Roamers draw under pins and labels.
- Every 25–40 s, one roamer walks out and fades, and another species from the same park walks in. Over time this shows the park's variety.

**Context rules:**
- When an animal panel is open, only that animal roams, at its own parks. Everything else fades out over 0.8 s.
- Panning or zooming freezes the roamers, which resume 0.5 s after the map settles.
- When the tab is hidden, the loop stops.

**Interaction:**
- Hover or focus shows a name tag. Click or Enter opens the animal's panel. Roamers are reachable by keyboard after the pins.
- Hit targets are at least 32 px.

**Comfort:**
- A "Pause animals" toggle in the map controls, remembered in the browser.
- With `prefers-reduced-motion`, roamers stand still in an idle pose, as small illustrations.

**Performance:**
- One canvas overlay above the map tiles and under the pins.
- 30 fps cap.
- Frame budget under 4 ms for 10 roamers.
- Static parts of each character cached as bitmaps per scene light, in the same spirit as WfN's undergrowth cache.

## 5. Work sequence (BMAD-led)

1. **BMAD direction.**
   - Run Sally (`bmad-agent-ux-designer`) with the `design-direction` template, headless. It writes the critique, the WfN learnings, the character direction, and the roaming and crowding rules to `docs/research/2026-12-05-character-study/README.md` (decision-first).
   - Run Winston (`bmad-agent-architect`) with the `decision-record` template, headless, for "Canvas 2D overlay engine adapted from WfN vs SVG or Lottie sprites". It writes `docs/research/2026-12-05-character-study/adr-character-engine.md`.
2. **Engine and art** (one agent, for consistency):
   - Build the engine and all 11 characters.
   - Render:
     - a "character page": all 11 at a large size, the map size (48 px) and the UI size (160 px);
     - one walk-cycle filmstrip per character;
     - idle poses;
     - a day and a dusk tint.
   - Make animated GIFs (Pillow), at most about 3 MB each, for the walk and idle loops.
   - Look at every frame at 1×.
   - Checks: paw slide under 1 px during stance (a test, as in WfN); silhouette readable at 48 px.
3. **Sample screens.**
   - Extend `docs/design/tools/final.py` (`kmap`, `pin`, `projector`, `PARKS`) so it can draw the V1 base map (`docs/design/branding/basemaps/kerala-relief-natural-*.webp`) with the rendered character PNGs placed by the crowding rule.
   - Static PNG and HTML screens:
     - S02 home with roamers at state zoom;
     - S03 Thattekad zoomed, with 3 roamers;
     - S04 hovering a roamer, showing its name tag;
     - S05 animal panel open, where only elephants roam at their parks and the panel header shows the elephant character;
     - map key with Thavala;
     - loading with Thavala sleeping;
     - no results with Kaaka and binoculars;
     - flag sent with Kaaka carrying a note;
     - phone page with Aana;
     - reduced-motion and paused state.
   - Plus a before/after board (old characters against new) and a crowding-rule diagram with numbered callouts.
4. **Interactive prototype.**
   - One self-contained HTML page: V1 map, the engine and the crowding rules running live, with toggles for state or park zoom, a group filter, an animal panel open, and reduced motion.
   - Publish it as a private Claude artifact (`publish_files`) so the owner can watch the motion. Link it from Miro, because Miro embeds don't run scripts.
5. **Miro: new chapter "Characters v2"** to the right of the Contour chapter, linked from "Start here". It has these frames:
   - **a)** Critique: what works and what to improve, with before images.
   - **b)** What we learn from Walking for Nothing, with WfN reference images from `docs/media/juhu-scenes/juhu-six-scenes.jpg`, `compare-3/head-arms-after.png` and `preview-six-states.png`.
   - **c)** The plan: system, species table, behaviour states, a crowding-rule diagram and a performance and accessibility summary.
   - **d)** Character page: all 11 characters.
   - **e)** Motion: GIF loops and the prototype link.
   - **f)** Sample screens.
   - **g)** A feedback table with Pick/Change/Discuss for each character and each rule.

   How things go up:
   - Heavy art goes up as PNG or GIF through `image_get_upload_url` + `image_create`. Large HTML failed before with "source type mismatch".
   - Light text frames are native Miro widgets.
   - HTML upload slots are extracted from the transcript with the existing Python pattern and PUT with curl.
6. **Repo** (commit and push after each step):
   - `docs/design/characters/`: engine, species, renders, GIFs, README.
   - `docs/design/final/screens-characters/`: sample screens and previews.
   - Updates to `docs/README.md`.
   - `CLAUDE.md` updated to say characters roam the map, with a budget.

## Verification

- Paw-slide test: on the elephant, tahr and gaur rigs, stance paws move under 1 px per frame. A Node test copied from WfN's approach.
- Crowding simulation: 120 s at state and park zoom. Assert the caps (6/10, 1/3 per park), spacing (≥64 px between roamers, ≥24 px from UI) and that the panel-open rule holds. Log as JSON.
- Performance: in Playwright, time 10 roamers for 300 frames. Median under 4 ms.
- Real-size check: view every character at 48 px and 160 px, plus each sample screen at 1280×720.
- Check reduced motion and pause in the prototype.
- Read Miro back (`canvas_search` overview), confirm every frame and image is placed with no overlaps, and confirm the start-panel link works.
- Check that the git status is clean after the push.
