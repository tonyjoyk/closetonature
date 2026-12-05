# Elephant: review, round 2

**Verdict: FIX** (one score below 4: motion. Close; the list is short.)

Judged at 1x from `elephant-sheet.png`, `elephant-walk-strip.png`, `elephant-idle-poses.png` and contact
sheets of frames from the three GIFs, against Juhu (WfN `juhu-six-scenes.jpg`, `compare-3/depth-after.png`)
and the V1 relief base map.

## Round 1 fixes

| # | Fix | Status | What I see |
|---|---|---|---|
| 1 | Legs and feet | Done | Near-parallel columns; belly-to-ground is about 31% of height at 400 px; no ankle pinch, no boots. New issue: see fix 3 below. |
| 2 | Head, trunk root, tusk | Done | Head clearly larger; forehead runs into a thick tapering trunk; finger at the tip reads at 160 px; two domes show at 48 px. |
| 3 | Skin value and dusk separation | Partly done | Day skin is a warm mid grey-brown and sits well on the map; `earN` separates at dusk. But the peach rim is still on leg and trunk edges at dusk. |
| 4 | Body volume | Done | Three tones countable on `body` at 160 px, ear shade on the neck, back rim visible at 48 px by day. |
| 5 | Walk and dust bath | Partly done | Walk fixed: low foot lift, open knee, head dips about 7 px (at 160 px) twice a cycle, trunk tip lags. Dust bath: trunk is curved at the top of the throw and stays in frame, head rocks back; but it is still a straight rod on the way out and on the way back, and the dust hangs above the head. |

## Scores (pass = every score 4 or more)

| # | Criterion | Score | Evidence |
|---|---|---|---|
| 1 | Reads as an Asian elephant at 48 px | 4 | Sheet, "day, state zoom": twin dome, convex back, small-ish folded ear and one bright tusk all survive at 1x. |
| 2 | Proportions true to species, slightly cuter | 4 | Sheet, "Large, 400 px, day": stocky, short-legged, big head and eye. The near ear is at the upper limit for an Asian elephant; don't grow it further. |
| 3 | Volume and light comparable to Juhu | 4 | Same panel: lit top, mid and belly shade on `body`, ear cast shade, continuous back rim. Near legs are still flat planks with hard corners (fix 3). |
| 4 | Motion: weight, ground contact, follow-through | 3 | Walk is good (feet stay on the ground dots, head dip, trunk sway). `elephant-idle.gif` frames 145-150 and about 166: trunk snaps from the scoop at full speed, then sticks out as a straight rod, twice. |
| 5 | Calm | 4 | Breath, blink, ear fan and tail are quiet. The dust flick starts with no ease-in, the one abrupt beat. |
| 6 | Fits the V1 map palette, day and dusk | 4 | Day elephants sit between the forest darks and the pale plains. At dusk they are the darkest thing on the map but hold together; orange specks at the feet are the leftover leg rim (fix 2). |

## Fixes (most important first)

1. **Dust bath trunk path and timing (poses `dustThrow`, `dustOver`, `dustSettle`; the tweens between them).**
   Fixed: stepping through `elephant-idle.gif`, no frame shows the trunk as a straight line; it swings up and
   back down along an arc close to the face, never pointing straight forward. The move out of the scoop
   eases in over 3 or more frames instead of starting at top speed. The dust puff leaves the trunk tip and
   drifts down onto the back behind the ear, not up above the head.

2. **Dusk rim on legs and trunk (`dusk.skinLight` on leg and trunk surfaces).** At 400 px dusk there are peach
   lines down the front of three legs and the trunk tip; at 48 px they become orange specks at the feet.
   Fixed: at dusk the rim is one line along the back, ear top and head domes only; legs, feet and trunk
   carry no peach edge at 160 px or 48 px.

3. **Near legs joined to the body (`legNH`, `legNF`, and where they meet `body`).** The legs read as planks
   pinned to the belly line: a stepped notch behind the near hind leg at the hip, sharp parallelogram
   corners, and a pale sliver between the two front legs ("Large, 400 px, day"). Fixed: at 160 px the near
   hind leg widens into a rounded thigh that overlaps the body, the front leg rises into the shoulder under
   the ear, corners are rounded, and no light sliver or stepped edge shows between or behind the legs.

4. **Far ear tab behind the head (`earF`).** A dark, flat-topped shape sticks up between the back and the
   head and reads as a hump on the neck at 160 px and a dark notch at 48 px. Fixed: the back meets the head
   in one clean dip; any visible far ear sits lower than the near ear's top and is no darker than `skinShade`.

Noted once: the roam turn is a mirror flip with one thin in-between frame; accepted for now.

## Overall feel

Now a warm, stocky, gentle elephant that sits well on the day map and walks with real weight; the dust bath
and a few hard edges are all that keep it from Juhu's ease.
