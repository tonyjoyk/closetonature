---
title: "Contour, round 2: relief map, characters and logo"
template: design-direction
status: draft
created: 2026-12-04
updated: 2026-12-04
sources:
  - Owner's feedback on concept C1 Contour (relief map, characters, new logo)
  - Owner's reference relief image (Wikimedia Commons Kerala relief location map, CC BY-SA)
  - docs/design/branding/basemaps/ (real base maps from elevation and land-cover data)
  - docs/design/final/screens/previews/s02_browse.png, s05_animal_open.png
  - docs/ideation/geo/kerala.json, docs/design/tools/final.py
---

# Contour, round 2: relief map, characters and logo

## For decision

Five versions of Contour that differ in how the base map and the UI colours work together. There is also a character sheet and a logo sheet. Pick one version and one logo.

### Summary

- **What:** V1 to V5. Each has a brand sheet and the S02 browse screen. V1, V2 and V5 also have S05 (animal open, with the ⋯ menu). There is one character sheet (Thavala, Kaaka, Aana) and one logo sheet (4 Kaaka marks).
- **For whom:** You pick the version and logo. Sally then writes `DESIGN.md` for the UX spec.
- **Why now:** You chose Contour and asked for a relief map in place of the contour lines.
- **Scope:** Look only. Layout, content and interactions match the final screens. The contour lines are gone from the map.
- **Biggest risk:** Pins sitting on dark forest. Every pin and dot now has a white halo. Check this on the real screens before building.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Which version | A) V1 Full relief · B) V2 Muted relief · C) V3 Greenery first · D) V4 Forest bold · E) V5 Hand-drawn | A. It shows all three things you asked for: where the forest is, where it isn't, and the hills, and the halos keep the pins readable. E has the most character, but its hatching is busier behind the pins. B is the fallback if the pins feel lost. | |
| Logo | A) Spotter in a circle · B) Kaaka on the contour · C) Perched on a pin · D) Lens eyes | A. It still reads as a crow with binoculars at 16 px, on light and dark. | |
| Where the characters appear | A) As on the character sheet · B) Change | A. One per screen, only in quiet places, never on controls. | |

### What changed since last version

- The contour lines are replaced by a relief map of Kerala.
- Kaaka (crow) and Aana (elephant) join Thavala (frog).
- The new logo is Kaaka with binoculars.
- S05 now has the ⋯ menu next to "Copy link".
- V5 Hand-drawn is new. All versions use the final base maps and their data credits.

### Open questions

- Where should the full base-map credits live? (OQ-1)
- If you choose V5, are hand-lettered headings readable enough for everyone? (OQ-2)

--- Below this line: build details for the coding agent ---

## 1. Files

All in this folder. PNG previews in [previews/](previews/). Every page is 1280 × 720 static HTML and CSS, with Google Fonts only and no JavaScript. The base map is embedded as a data URI (JPEG, or SVG for V5). V1 to V4 files are under 80 KB, V5 files under 500 KB.

| Version | Brand sheet | S02 browse | S05 animal open |
| --- | --- | --- | --- |
| V1 Full relief | [v1-full-relief-sheet.html](v1-full-relief-sheet.html) · [png](previews/v1-full-relief-sheet.png) | [v1-full-relief-s02.html](v1-full-relief-s02.html) · [png](previews/v1-full-relief-s02.png) | [v1-full-relief-s05.html](v1-full-relief-s05.html) · [png](previews/v1-full-relief-s05.png) |
| V2 Muted relief | [v2-muted-relief-sheet.html](v2-muted-relief-sheet.html) · [png](previews/v2-muted-relief-sheet.png) | [v2-muted-relief-s02.html](v2-muted-relief-s02.html) · [png](previews/v2-muted-relief-s02.png) | [v2-muted-relief-s05.html](v2-muted-relief-s05.html) · [png](previews/v2-muted-relief-s05.png) |
| V3 Greenery first | [v3-greenery-first-sheet.html](v3-greenery-first-sheet.html) · [png](previews/v3-greenery-first-sheet.png) | [v3-greenery-first-s02.html](v3-greenery-first-s02.html) · [png](previews/v3-greenery-first-s02.png) | |
| V4 Forest bold | [v4-bold-forest-sheet.html](v4-bold-forest-sheet.html) · [png](previews/v4-bold-forest-sheet.png) | [v4-bold-forest-s02.html](v4-bold-forest-s02.html) · [png](previews/v4-bold-forest-s02.png) | |
| V5 Hand-drawn | [v5-hand-drawn-sheet.html](v5-hand-drawn-sheet.html) · [png](previews/v5-hand-drawn-sheet.png) | [v5-hand-drawn-s02.html](v5-hand-drawn-s02.html) · [png](previews/v5-hand-drawn-s02.png) | [v5-hand-drawn-s05.html](v5-hand-drawn-s05.html) · [png](previews/v5-hand-drawn-s05.png) |
| Characters | [characters.html](characters.html) · [png](previews/characters.png) | | |
| Logo | [logo.html](logo.html) · [png](previews/logo.png) | | |
| Map fit check | [previews/map-fit-check.png](previews/map-fit-check.png) | | |

## 2. The five versions compared

| | V1 Full relief | V2 Muted relief | V3 Greenery first | V4 Forest bold | V5 Hand-drawn |
| --- | --- | --- | --- | --- | --- |
| Map | Natural: deep-green forest with hill shading, pale land, blue rivers | The same in soft grey-green | Flat forest green on pale land, no hill shading | Natural, as V1 | Pen outline, green-hatched forest with small trees, brown hachures, blue rivers, sea waves |
| UI colour | Paper #F6F4EE, ink #1E2B2F, lagoon #2C6683 | Paper #F7F6F2, ink park label, lagoon | Paper #F8F7F2, pale-lagoon park label, lagoon | Deep forest header #1F3B2A, forest #2E5E3E accent | Sketch paper #FAF7EF, pen ink, lagoon; slightly uneven card and chip corners; Patrick Hand headings |
| Shows forest / open land / hills | Yes / yes / yes | Yes, faintly / yes / yes, faintly | Yes / yes / no | Yes / yes / yes | Yes / yes / yes, as hachures |
| Characters on browse | None | None | None | Kaaka looks at the list from beside the heading | Thavala sits on the sea |
| Best for | Seeing the land at a glance | Pins and numbers first | Calm browsing with children | A brand that stands out | Warmth and character for families |
| Risk | Busiest map; pins on dark forest rely on halos | Forest easy to miss | No sense of height | Dark header pulls the eye; green accent close to the map's green | Hatching is busy behind pins (halos are 3.5 px); the hand font must stay on headings |

**Pick: V1 Full relief, with logo A.** It answers the owner's request most directly. With white halos, the pins stay readable on the dark forest. V5 is the most charming and suits the characters best. Choose it if personality matters more than a calm map. V2 is the fallback if testing shows the faded pins in S04 and S05 get lost.

## 3. Context and audience

- **Product:** desktop map of Kerala's parks and the animals in them. Parents with children and wildlife trip planners. Simple, friendly, calm.
- **Settled from round 1:** C1 Contour. Fraunces headings, Instrument Sans body, DM Mono labels, paper and ink with one lagoon accent ([../README.md](../README.md)).
- **Owner's feedback (requirements):** relief map in place of the contour lines; three characters with Malayalam names; a crow-with-binoculars logo; only animal photos in full colour; never colour alone for meaning; plain copy.

## 4. Comp and inspiration dissection

| Source | Take this | Reject this | Why |
| --- | --- | --- | --- |
| Owner's relief reference (Wikimedia Commons) | Shaded hills, rivers and lakes in blue, a soft sea | Its colours as meaning: green there marks low ground, not forest | Used only to fit and test the map. The screens use the real base maps. |
| Real base maps ([../basemaps/](../basemaps/)) | Forest from land-cover data, hill shading from elevation, same projector as the final screens | | They line up with the pins with no fitting needed. |
| Castform (round 1) | Tiny creature as a logo mark, one accent colour | Contour lines on the map | The owner found the lines too busy. |

## 5. Taste dials and anti-patterns

| Dial | Setting |
| --- | --- |
| Visual density | 3 of 5, as the final screens |
| Layout variance | Symmetric, locked |
| Motion | Still. Characters never move. |
| Surface | Warm paper UI. The colour lives in the map and the photos. |
| Border vs shadow | Thin borders. White halos on map marks only. |

**Do not:**

- put a character on a control, pin, score card, the animal panel or an error message;
- show more than one character on a screen (the logo does not count);
- let the map's green carry meaning without words; forest is never the only way to tell parks apart;
- show contour lines on the map;
- colour the photo placeholders.

## 6. Map: relief, fit and pins

- **Reference image fit:** we matched the image's dark grey state border to `docs/ideation/geo/kerala.json` with a 4-number linear fit (x and y scale and offset). The bounds came out as lon 74.50 to 78.00 and lat 7.99 to 13.00. We use the round numbers, lon 74.5 to 78.0 and lat 8.0 to 13.0, because they match to within about 1 to 2 px. [previews/map-fit-check.png](previews/map-fit-check.png) shows the outline in red over the image and each park from `final.py` in magenta.
- **Real base maps:** the screens use `../basemaps/kerala-<style>-640x668.webp` and `-420x668.webp` (relief-natural for V1 and V4, relief-muted for V2, greenery-flat for V3). V5 embeds `kerala-hand-drawn-*.svg` so the pen lines stay sharp. They use the same projector as `final.py`, so the Kerala outline and pins line up directly. The generator uses them only when every size exists, so S02 and S05 never mix sources. Otherwise it falls back to the reference image, with its credit line.
- **Pins:** white halo of 3 px around the circle and pointer; white badge with ink outline; dots 6 px with a 2.5 px white ring. The chosen animal's parks keep the dashed ring, with a white under-stroke. Map labels have a white text halo.
- **Credit line** (from [../basemaps/README.md](../basemaps/README.md), shortened, on a white backing): "ESA WorldCover 2021 (CC BY 4.0) · Elevation: Mapzen Terrain Tiles (SRTM, USGS, NOAA)" on the 640 px map, and "… Elevation: Mapzen (SRTM, USGS, NOAA)" on the 420 px map. The full credits belong on the Sources page. With the reference image: "Relief: Wikimedia Commons, CC BY-SA".

## 7. Characters

| Character | Malayalam for | Poses | Appears in |
| --- | --- | --- | --- |
| Thavala | frog | Peeking, holding a sign, sleeping | Map key (peeks over the card); Loading (sleeping, "Getting the map ready.") |
| Kaaka | crow | Binoculars up, carrying a note, perched on a "?" | No results (binoculars); "Flag sent" (carrying the note, "Thanks. We got your note.") |
| Aana | elephant calf | Peeking, holding a sign, sleeping | Empty states (peeks over the message); Phone page (holds "Best on a computer") |

They are drawn at 40 to 70 px with ink outlines, always next to plain words. On browse, Kaaka sits beside the list heading in V4, and Thavala sits on the sea in V5. Their pen-and-ink line matches the hand-drawn map, as does logo A.

## 8. Logo

| Logo | Idea | At 16 px | On dark |
| --- | --- | --- | --- |
| A Spotter in a circle (pick) | Head and shoulders with binoculars in a pale-lagoon circle | Clear | Clear |
| B Kaaka on the contour | Whole crow on a contour ring | Too detailed | Crow disappears |
| C Perched on a pin | Crow on a lagoon map pin | Crow too small | Crow disappears |
| D Lens eyes | Geometric head, lenses as the eye, dark rounded square | Clear | Clear, but less friendly |

The wordmark is "close to nature" in lowercase Fraunces 600.

## 9. Token foundation

`DESIGN.md` is written after the pick (OQ-3). The values are in each HTML file's `:root`.

| Token | V1 | V2 | V3 | V4 | V5 |
| --- | --- | --- | --- | --- | --- |
| Page | #F6F4EE | #F7F6F2 | #F8F7F2 | #F6F4EE (header #1F3B2A) | #FAF7EF |
| Ink | #1E2B2F | #1E2B2F | #1E2B2F | #1E2B2F | #1E2B2F |
| Primary (white text) | #2C6683, 6.3:1 | #2C6683, 6.3:1 | #2C6683, 6.3:1 | #2E5E3E, 7.5:1 | #2C6683, 6.3:1 |
| Soft fill | #E2EDF2 | #E2EDF2 | #E2EDF2 | #E3EDE2 | #E6EEF1 |
| Quiet text | #5B6568, 5.4:1 | #5B6568, 5.5:1 | #5B6568, 5.6:1 | #5B6568 on paper, 5.4:1 | #5B6568, 5.6:1 |

Every text pairing on the sheets passes WCAG AA. Map colours are marked "decoration only" and never carry text.

## 10. External tool bridge

<!-- settled out: no external design tool was used. -->
Not used.

## 11. Open questions

| ID | Question | Owner | Needed by |
| --- | --- | --- | --- |
| OQ-1 | Where the full base-map credits live (Sources page), and the Kerala outline licence raised in the base-map notes | Owner | Before build |
| OQ-2 | If V5 is chosen, check Patrick Hand headings with real users for readability | Sally | UX spec |
| OQ-3 | Write `branding/DESIGN.md` for the chosen version, including focus and hover colours | Sally | UX spec |

## 12. Assumptions

- [ASSUMPTION: The reference image is the Wikimedia Commons "Kerala relief location map" (CC BY-SA). Check the author and licence version before using it anywhere public.]
- [ASSUMPTION: The base maps in `../basemaps/` are final as of 4 Dec 2026. Re-run the generator if they change.]
- [ASSUMPTION: The logo does not count as the one character per screen.]

## 13. Regenerate

```bash
cd docs/design/branding/contour-v2/tools && python3 v2.py
cd .. && NODE_PATH=$(npm root -g) node tools/shot.js $PWD/*.html
```

`tools/relief.py` holds the reference-image fit, its fallback treatments and the base-map loader. `tools/v2.py` holds the versions, characters and logos. Both reuse `../tools/kit.py` and need Python with numpy, scipy and Pillow.
