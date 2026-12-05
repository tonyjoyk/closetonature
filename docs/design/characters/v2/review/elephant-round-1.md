# Elephant: review, round 1

**Verdict: FIX**

Judged at 1x from `elephant-sheet.png`, `elephant-walk-strip.png`, `elephant-idle-poses.png` and frames
taken from the three GIFs, against Juhu (WfN `juhu-six-scenes.jpg`, `compare-3/depth-after.png`) and the
V1 relief base map.

## Scores (pass = every score 4 or more)

| # | Criterion | Score | Evidence |
|---|---|---|---|
| 1 | Reads as an Asian elephant at 48 px | 4 | Sheet, map row "day, state zoom": elephant at a glance; small ear and convex back survive. The twin dome and the tusk are down to 1-2 px, so "Asian" rests on the ear alone. |
| 2 | Proportions true to species, slightly cuter | 3 | Sheet, "Large, 400 px, day, standing": head is small against the body, legs are long and waisted with boot-shaped feet, and `trunk` is a thin hose hung off the front of the face. Tall and leggy, not stocky; not cuter than life. |
| 3 | Volume and light comparable to Juhu | 3 | Same panel: `body` is one flat charcoal slab with a hairline top rim and a belly band; no shoulder, hip or ear cast shade. Juhu gets form from 3 clear value blocks (saddle, tan, cream); this has one. |
| 4 | Motion: weight, ground contact, follow-through | 3 | Walk strip frames 3 and 8-9: feet stay on the ground dots (good), but `legFF` and `legNF` fold at a sharp knee and lift high like a horse. Idle GIF, dust bath: the trunk goes straight as a rod and the body never reacts. |
| 5 | Calm | 4 | Ear fan, breath, blink and tail are quiet. The dust bath is the one loud beat: trunk above the head, then thrown past the frame edge (clipped in `elephant-idle.gif`). Fine if rare. |
| 6 | Fits the V1 map palette, day and dusk | 3 | Map row: day `skin` #5d5753 is the darkest thing on a pale map and reads heavy; at dusk the five elephants are near-black blobs with broken peach lines, and `earN` merges into `body`. |

## Fixes (most important first)

1. **Legs and feet (`legNF`, `legNH`, `legFF`, `legFH`; pose `stand`).** At 160 px and 400 px the legs are
   long, pinch at the ankle and end in flared boots, which makes the animal tall and horse-like. Fixed: legs
   are near-parallel columns about a quarter shorter, so belly-to-ground is roughly a third of total height
   (now close to half); foot no wider than the leg above it plus a small pad; no ankle pinch visible at 160 px.

2. **Head, trunk root and tusk (`head`, `trunk`, `tusk`).** The head is too small to be "slightly cuter" and
   the trunk starts thin under a cheek notch, so at 48 px the face is a sliver and the trunk a hair. Fixed:
   `head` about 15% larger; the forehead runs into the trunk as one tapering mass, with the trunk root at
   least twice its current width and the tip about as now; a single finger at the tip readable at 160 px;
   at 48 px the trunk is 3 px or more wide at mid-length and the twin dome shows as two bumps.

3. **Skin value and dusk separation (palette `day.skin`, `dusk.skin`, `dusk.ear`, `dusk.skinLight`).** Too
   dark and neutral for the map, and at dusk the inside of the figure disappears. Fixed: day skin lifted and
   warmed to a mid grey-brown (about the value of the v1 elephant in the "Before" panel), so the map
   elephant is clearly lighter than the forest's darkest green shadows; at dusk `earN` is still a separate
   shape at 48 px, and the rim is one continuous light on the back and head only, not on leg and trunk edges.

4. **Body volume (`body`, `earN`, `head`).** One flat fill reads as a cut-out next to Juhu. Fixed: at 160 px
   three tones are countable on `body` (lit top third, mid, a soft shade under the belly and behind the
   shoulder), the ear casts a shade shape onto the neck, and the rim along the back is at least 2 px at
   160 px and still visible at 48 px by day.

5. **Walk and dust bath (`gait`; poses `walk`, `dustThrow`, `dustOver`, `dustSettle`).** Swing legs fold
   too sharply and lift too high for a slow elephant; in `dustOver`/`dustSettle` the trunk is a straight
   rod that leaves the canvas, and the dust hangs behind the head. Fixed: the swing foot clears the ground
   by no more than a nail's height at 160 px and the knee angle stays open; head dips slightly as each
   front foot takes weight and the trunk tip lags a beat behind it; in the dust bath the trunk keeps a curve
   in every frame, stays inside the frame, the dust falls onto the back, and the head and chest rock back
   then settle after the throw.

## Overall feel

A clean, calm and recognisable elephant with honest footfalls, but it is still a dark, leggy cut-out
rather than a warm, stocky, rounded animal with Juhu's sense of form.
