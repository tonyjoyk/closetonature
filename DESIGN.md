---
title: "Close to Nature: design system for the Kerala demo"
status: draft
created: 2026-12-05
author: Design lead (Fable 5.2), task T03
sources:
  - docs/research/2026-12-05-launch-review/build-plan.md (decision 1, sections 2.5, 2.8, 3; brief T03)
  - docs/research/2026-12-05-launch-review/review.md (LR-S4 to LR-S8, LR-S14, LR-S15, section 5)
  - docs/research/2026-12-04-mvp-audit/ux-audit.md (CH-9, CH-20, CH-27, CH-44)
  - docs/design/README.md and final screens S01 to S18
  - docs/design/branding/contour-v2/README.md (V1 Full relief) and docs/design/branding/basemaps/
  - Measured by tests/visual/kit.spec.ts on 5 Dec 2026 (Chromium, 1280 by 720, 1x)
---

# Design system: Kerala demo

## For decision

How the demo looks, and the rules every screen follows. Nothing here needs a new call from you. It records where the build differs from the drawn screens, so you can object.

### Summary

- **What:** Tokens (colour, type, space, radius, focus, motion), 16 components, and a kit page that shows every state. The look is Contour V1: paper, one lagoon blue, the coloured relief map.
- **For whom:** You check the look on the kit page. Tasks T08 to T12 build every screen from these parts.
- **Why now:** The map, list, panel and flag form are built next, by four agents at once. They need one look.
- **Scope:** The look and the parts. No screen layout, no copy, no map tiles. A second black-and-white look is kept as a switch.
- **Biggest risk:** Contrast on the map was measured on crops of the design base map, not on the final tiles. The check must run again once the tiles from T07 are in (OQ-D1).

### Decisions needed

None. Ready to build.

### What changed since last version

- First version. It differs from the drawn screens in six small ways (section 7): faded pins, the score number in words, no initials on pins, a softer popover shadow, labelled map controls, and the "Draft" tag.

### Open questions

- Do pins still pass on the real tiles from T07? (OQ-D1)
- Is the faded pin calm enough next to full pins when many parks fade at once? (OQ-D2)
- May the wordmark stand alone until a logo is drawn? (OQ-D3)

--- Below this line: build details for the coding agent ---

## 1. Where things are

| Thing | Path |
| --- | --- |
| Tokens | `src/styles/tokens.css` |
| Fonts (self-hosted, LR-S10) | `src/styles/fonts.css`, files from `@fontsource*` in `node_modules` |
| Base styles, page shell, form fields | `src/styles/base.css` |
| Component styles | `src/styles/ui.css` (class prefix `ui-`; the tile keeps `class="tile"`) |
| Components | `src/components/ui/`, imported from `src/components/ui/index.ts` |
| Kit page | `src/pages/dev/kit.astro`, served at `dev/kit/`, not linked from the site |
| Checks | `tests/visual/kit.spec.ts` (`npm run test:visual`) |

Rules for every agent that uses these parts:

- **DS-1** Use a token for every colour, size and duration. Do not write a hex value outside `tokens.css`.
- **DS-2** Use a component from `src/components/ui/` before writing a new one. If a part is missing, report it.
- **DS-3** Components hold no text. Pass every word in from `src/copy/` (rule C-5).
- **DS-4** Nothing on the map may use `opacity`, a see-through colour, a filter or a blend mode (LR-S14).
- **DS-5** A new colour pair goes into the `pairs` list in `kit.astro`, so the test measures it.

## 2. Tokens

### 2.1 Colour

Contour V1 is the default. `.theme-mono` on `<html>`, or on any element, switches to the black-and-white look.

| Token | Contour V1 | Mono | Used for |
| --- | --- | --- | --- |
| `--paper` | `#F6F4EE` | `#FFFFFF` | Page, list, sheets |
| `--surface` | `#FFFFFF` | `#FFFFFF` | Cards, tiles, controls, popovers |
| `--ink` | `#1E2B2F` | `#111111` | Text, pins, pressed controls |
| `--ink-soft` | `#5B6568` | `#5F5F5F` | Quiet text and placeholders. Nothing lighter carries text. |
| `--control-line` | `#1E2B2F` | `#111111` | The 1.5 px outline of every control |
| `--line` | `#DCD7CB` | `#D9D9D9` | Hairlines. Decoration only. |
| `--line-strong` | `#BFB8A8` | `#111111` | Card outlines, header rule. Decoration only. |
| `--accent` | `#2C6683` | `#111111` | The one accent (lagoon): primary button, chosen chip, score bar, dashed ring, current section |
| `--accent-strong` | `#235269` | `#000000` | The accent under the pointer |
| `--on-accent` | `#FFFFFF` | `#FFFFFF` | Text on the accent |
| `--accent-soft` | `#E2EDF2` | `#ECECEC` | The best-chance box, menu row in focus |
| `--hover` | `#EDF3F6` | `#F0F0F0` | A white control under the pointer |
| `--focus` | `#2C6683` | `#111111` | Focus ring |
| `--halo` | `#FFFFFF` | `#FFFFFF` | Around pins, dots and map text |
| `--map-faded-fill` | `#F6F4EE` | `#FFFFFF` | The disc of a faded pin |
| `--map-faded-line` | `#1E2B2F` | `#111111` | The thin outline of a faded pin |
| `--photo-bg`, `--photo-ink` | `#E4E2DB`, `#4A5457` | `#E4E4E4`, `#4D4D4D` | Missing photo |
| `--skeleton` | `#E6E3DA` | `#EBEBEB` | Loading tiles |
| `--backdrop` | ink at 45% | ink at 45% | Behind a dialog only |

The map's own colours are decoration. They never carry text and never carry meaning.

### 2.2 Type

Fonts are served by the site: Fraunces (headings), Instrument Sans (body), DM Mono (labels). All three are under the SIL Open Font License. Mono uses Instrument Sans for everything.

| Token | Size | Used for |
| --- | --- | --- |
| `--text-h1` | 27 px | The animal's name, page headings. Fraunces 600. |
| `--text-h2` | 20 px | Section headings, list heading, score words. Fraunces 600. |
| `--text-tile` | 16 px | Tile names. Fraunces 600. |
| `--text-body` | 15 px | Anything read as a sentence. This is the floor (CH-44). |
| `--text-control` | 14 px | Chips, section links, small buttons |
| `--text-small` | 13 px | Secondary lines: "Lives in 4 parks", photo credits, map labels |
| `--text-label` | 12 px | Badges, card labels, tags. DM Mono 500, sentence case. |

Sizes are in `rem`. Line height is 1.4 for text and 1.2 for headings.

### 2.3 Space, radius, size

- Space: 4, 8, 12, 16, 20, 24, 32 px (`--space-1` to `--space-8`).
- Radius: 2 px bar cells, 10 px map controls and inputs, 12 px cards and tiles, 14 px photos, pill for buttons and chips.
- Sizes: buttons and map controls 40 px (`--size-control`), chips 32 px (`--size-chip`), header 52 px. Nothing a person taps on the map is smaller than 32 by 32 px.

### 2.4 Focus ring

- 3 px `--focus`, 2 px away from the control. One ring for everything.
- On the map the ring has white on both sides, so it shows on forest, land and sea. Pins and dots draw it themselves. Other controls on the map take the class `on-map`.
- Never remove the outline without drawing the ring another way.

### 2.5 Motion

Only three animations exist: panel slide `--motion-panel` (250 ms), map fly-to `--motion-fly` (400 ms), section highlight `--motion-highlight` (1 s). With reduced motion all three are 0 ms and a global rule stops every transition. Skeleton tiles are still.

## 3. Components

All are plain Preact. Only Popover and Menu hold state, and only open or closed. Props are documented in each file.

| Component | What it is | Rules |
| --- | --- | --- |
| `Button` | Primary (filled) or secondary (white), 40 px or 32 px. Renders a link when given `href`. | One primary button per group. Disabled shows a dashed outline, not a paler colour alone. |
| `IconButton` | A glyph button: `+`, `−`, `⋯`, `i`. Square for map controls. | `label` is the accessible name and the tooltip. The tooltip shows on focus and under the pointer (LR-S5). Use `onMap` on the map. |
| `Chip` | `toggle` (filter, `aria-pressed`), `remove` (the filled scope chip with ✕), `link`, `static`. | The chosen filter is filled and says so to screen readers. |
| `Tile` | Photo, name, one line of words, one quiet line (CH-20). `compact` is the 240 px sidebar row. | Words only, no numbers or bars. `active` is the look for focus, tap and hover alike. `current` marks the open animal. Keeps `class="tile"` and `data-slug`. |
| `ScoreCard`, `ScoreBar` | Label, then the word, then "4 out of 10" in words, then the 10-step bar (CH-27). | Pass `value={null}` when there is no number: the card shows the word alone ("Not assessed yet", "Falling"). The trend card never gets a number (LR-S7). Slots: `info`, `action`, `note`, `tag`. |
| `Popover` | A note that opens from a button, such as (i). | Opens on click or Enter, never on hover. Esc or a click outside closes it. |
| `Menu` | Actions (⋯) or choices (sort). | Down opens, arrows move, Esc closes and returns focus. With `selectedId` the chosen row has a tick and bold text. |
| `Dialog` | A modal sheet on the browser's `<dialog>`. | Focus stays inside. Esc and Close call `onClose`. Focus returns to the opener. |
| `SectionBar` | The row of section links in the panel. | The current link has a thick underline, darker text and `aria-current`. The owner makes it sticky. |
| `Pin` | A park. A 48 by 58 px button. | Section 4. |
| `Dot` | A park with no room for a pin. A 32 px button around a 10 px mark. | Section 4. |
| `MapLabel` | Text on the map: `park` chip, `town`, `region`, `sea`. | Not a control. Park chips are white with an ink outline; the selected one is solid. Other labels have a 3 px white halo. |
| `Tag` | A small word on a heading: "Draft". | Dashed outline. The word carries the meaning. |
| `SkeletonTile` | The still, grey stand-in for a loading tile. | Hidden from screen readers. The list says "Loading" in words. |
| `NoPhoto` | The mark and words for a missing photo. | Fills its parent. Never a broken image. |

Also in the stylesheet, without a component: `.ui-card`, `.ui-callout` (the best-chance box), `.ui-risk-note` (the dashed box for the riskier way to see an animal), `.ui-input`, `.ui-textarea`, `.ui-radio`, `.ui-link`, `.ui-quiet`, `.ui-label`, `.sr-only`.

**Esc closes the top layer only** (plan 2.8). Popover, Menu and Dialog mark the key as handled (`preventDefault` and `stopPropagation`). Any layer below must skip an Esc whose `defaultPrevented` is true, as `App.tsx` already does.

## 4. Map marks

| State | Pin | Dot |
| --- | --- | --- |
| Normal | Photo in a 2.5 px ink ring, 3 px white halo, ink pointer. White badge with an ink outline shows the count (CH-9). | 10 px ink mark, 2.5 px white halo |
| Selected | Thicker ring, solid ink badge with white text. `aria-pressed="true"`. | Larger mark with a second ink ring |
| In focus | The focus ring with white on both sides, thicker ring, solid badge. `focused` shows the same look without real focus, for the arrow-key model in plan 2.8. | The focus ring with white on both sides |
| Animal's park (`ring`) | A dashed lagoon ring with white under it (LR-S15: only on the open or focused animal's parks) | A dashed lagoon ring |
| Faded | An outline on a paper disc with the count inside. No photo, no badge, no opacity (LR-S14). | A 12 px paper mark with a 2 px outline |
| No photo | The missing-photo mark in place of the photo | |
| Empty (no animals in the filter) | Never a pin with "0": the pin draws the faded dot on the same point, and keeps its name with "0 animals" | Faded dot |

- **MAP-1** A pin's `name` must contain the count as shown: "Periyar Tiger Reserve, 22 animals". The badge is hidden from screen readers because the name says it.
- **MAP-2** Place a pin with `anchor: 'bottom'` and `offset: [0, 4]`. Place a dot with `anchor: 'center'`.
- **MAP-3** The halo is 3 px. It may not grow past 4 px.
- **MAP-4** Fade by state, never by `opacity`. The test fails if a faded mark, or anything above it up to the map, is not fully opaque.

## 5. Where colour may carry meaning

Colour never carries meaning alone. Every use below has a second signal.

| What | Colour | Second signal |
| --- | --- | --- |
| Chosen filter | Filled lagoon | Filled against outlined, and `aria-pressed` |
| Primary action | Filled lagoon | Its place, first in the group, and its words |
| Score | Filled bar cells | The word first, then "4 out of 10" in words |
| Risk and trend | None | Words only: "Vulnerable", "Falling, worldwide". No red, no green. |
| Current section | Lagoon underline | 3 px underline, darker text, `aria-current` |
| Selected park | Solid badge | Thicker ring, park label, the list heading names the park |
| Animal's parks | Lagoon dashed ring | The dashes, and the other parks turn to outlines |
| Faded park | Paper disc | Outline shape, no photo |
| Draft | None | The word "Draft" in a dashed tag |
| Link | None | Underline |
| Forest on the map | Green | Decoration. Parks are told apart by pins and names, never by the green. |

Red and green are not used in the UI. The only full colour is in the map and the photos.

## 6. Contrast, measured

Measured on 5 Dec 2026 by `tests/visual/kit.spec.ts` in Chromium at 1x. Ratios are rounded down. Floors: text 4.5 to 1, controls and focus rings 3 to 1. Every row passes. Run `npm run test:visual` to measure again; the numbers are written to `test-results/kit/`.

### 6.1 Text (floor 4.5 to 1)

From the colours the browser computed for each pair.

| Use | Pair | Contour V1 | Mono |
| --- | --- | --- | --- |
| Body text on the page | `--ink` on `--paper` | 13.24 | 18.88 |
| Body text on cards and controls; map labels and badges | `--ink` on `--surface` or `--halo` | 14.56 | 18.88 |
| Quiet text on the page | `--ink-soft` on `--paper` | 5.44 | 6.38 |
| Quiet text and placeholders on cards; neighbour and sea names on their halo | `--ink-soft` on `--surface` or `--halo` | 5.98 | 6.38 |
| Text in the best-chance box | `--ink` on `--accent-soft` | 12.22 | 15.98 |
| Quiet text in the best-chance box | `--ink-soft` on `--accent-soft` | 5.02 | 5.40 |
| Text on a control under the pointer | `--ink` on `--hover` | 13.00 | 16.56 |
| Primary button and chosen chip text | `--on-accent` on `--accent` | 6.29 | 18.88 |
| Primary button text under the pointer | `--on-accent` on `--accent-strong` | 8.45 | 21.00 |
| Tooltip, pressed button, solid badge, selected label | `--surface` on `--ink` | 14.56 | 18.88 |
| Missing-photo words and mark | `--photo-ink` on `--photo-bg` | 6.00 | 6.64 |
| Count inside a faded pin | `--map-faded-line` on `--map-faded-fill` | 13.24 | 18.88 |

### 6.2 Controls and focus rings (floor 3 to 1)

| Use | Pair | Contour V1 | Mono |
| --- | --- | --- | --- |
| Control outline on a white control | `--control-line` on `--surface` | 14.56 | 18.88 |
| Control outline against the page | `--control-line` on `--paper` | 13.24 | 18.88 |
| Primary button, chosen chip, current section against the page | `--accent` on `--paper` | 5.72 | 18.88 |
| Score bar cells on a card | `--accent` on `--surface` | 6.29 | 18.88 |
| Disabled outline, tag outline | `--ink-soft` on `--paper` | 5.44 | 6.38 |
| Focus ring on the page | `--focus` on `--paper` | 5.72 | 18.88 |
| Focus ring on cards | `--focus` on `--surface` | 6.29 | 18.88 |
| Focus ring in the best-chance box | `--focus` on `--accent-soft` | 5.28 | 15.98 |

### 6.3 Pins, dots and focus rings on the map (floor 3 to 1)

From the pixels the browser painted over three crops of the base map, each shown at four times size. Contour V1 uses `kerala-relief-natural-640x668.webp`. Mono uses `kerala-relief-muted-640x668.webp` in grey. Luminance runs from 0 (black) to 1 (white).

| Measure | V1 dark forest | V1 pale land | V1 sea | Mono forest | Mono land | Mono sea |
| --- | --- | --- | --- | --- | --- | --- |
| Map luminance: darkest, mean, lightest | 0.05, 0.36, 0.95 | 0.06, 0.53, 0.90 | 0.83, 0.83, 0.90 | 0.28, 0.51, 1.00 | 0.29, 0.64, 1.00 | 0.91, 0.91, 1.00 |
| Pin ring against its white halo | 14.56 | 14.56 | 14.56 | 18.88 | 18.88 | 18.88 |
| Selected pin ring against its halo | 14.56 | 14.56 | 14.56 | 18.88 | 18.88 | 18.88 |
| Pin against the map, weakest pixel in the crop | 3.81 | 3.81 | 12.23 | 6.06 | 6.14 | 17.32 |
| Faded pin outline against its paper disc | 10.67 | 10.67 | 10.67 | 13.38 | 13.38 | 13.38 |
| Faded pin outline against its paper edge | 10.67 | 10.67 | 10.67 | 13.38 | 13.38 | 13.38 |
| Faded pin against the map, weakest pixel | 3.63 | 3.63 | 12.23 | 6.06 | 6.14 | 17.32 |
| Pin focus ring against the white inside it | 6.22 | 6.24 | 6.29 | 18.72 | 18.72 | 18.88 |
| Pin focus ring against the white outside it | 6.24 | 6.24 | 6.29 | 18.72 | 18.72 | 18.88 |
| Dashed ring against the white under it | 6.29 | 6.29 | 6.29 | 18.88 | 18.88 | 18.88 |
| Dot against its halo | 14.56 | 14.56 | 14.56 | 18.88 | 18.88 | 18.88 |
| Selected dot against its halo | 14.56 | 14.56 | 14.56 | 18.88 | 18.88 | 18.88 |
| Faded dot outline against its fill | 13.24 | 13.24 | 13.24 | 18.88 | 18.88 | 18.88 |
| Dot focus ring against the white inside it | 6.29 | 6.29 | 6.29 | 18.88 | 18.88 | 18.88 |
| Dot focus ring against the white outside it | 5.66 | 5.84 | 5.94 | 16.86 | 17.16 | 17.32 |
| Map control focus ring against its white edge | 6.29 | 6.29 | 6.29 | 18.88 | 18.88 | 18.88 |
| Map control outline against its fill | 14.56 | 14.56 | 14.56 | 18.88 | 18.88 | 18.88 |

How to read "against the map, weakest pixel": each mark has two colours at its edge, a light one (halo or paper) and a dark one (ink). For every pixel of the crop, the test takes whichever of the two stands out more from that pixel, and reports the worst case. Because the two colours are 13 to 1 or more apart, one of them is always at least 3.6 to 1 from any map colour. So the result does not depend on where a pin lands. The 3 px halo is enough; the stop rule in the brief (a halo wider than 4 px) was not reached.

Limits of this measurement:

- The crops come from the design base map, enlarged. T07's tiles may be darker or sharper (OQ-D1).
- Text with a halo (town, neighbour and sea names) is measured as text against the halo colour, not against the map through the halo.
- Photos inside pins are not measured. The ink ring, not the photo, marks the pin.

## 7. Differences from the drawn screens

| ID | Screen | Drawn | Built | Why |
| --- | --- | --- | --- | --- |
| DD-1 | S04, S05 | Faded pins at about 40% opacity | Outline on a paper disc with the count inside | LR-S14 |
| DD-2 | S05 | "4/10" beside the bar | "4 out of 10" on its own line, bar below | Three equal cards are 178 px wide, so the bar needs its own line. Words also meet "every number has a word next to it". |
| DD-3 | S02 | Two letters inside a pin without a photo | The missing-photo mark | Letters that are not in the control's name fail WCAG 2.5.3 (found by axe). |
| DD-4 | S05b, S06 | Hard offset shadow on popovers | Soft shadow in Contour V1; the hard shadow stays in Mono | Calmer on paper |
| DD-5 | S02 | A ring icon and an arrow icon among the map controls | `+`, `−` and a text button "All of Kerala", each with a tooltip | LR-S5 |
| DD-6 | S07, S08 | "Checked 4 Dec 2026" | A "Draft" tag on headings, from the `Tag` component | LR-S8 |

## 8. Guides and logo

No guide characters and no logo in the demo (plan decision 5). The header shows the wordmark "close to nature" in Fraunces 600, lowercase. The favicon is empty.

## 9. Open questions

| ID | Question | Owner | Needed by |
| --- | --- | --- | --- |
| OQ-D1 | Do the marks still pass on the real tiles? Point the kit crops at `public/tiles/` and run `npm run test:visual`. | T08, then T19 | Before the freeze |
| OQ-D2 | With the ink outline, is a faded pin calm enough when 10 parks fade at once? Judge on the real map. A lighter outline lowers the worst case in 6.3 to 3.0 to 1. | T18 walkthrough | Before the freeze |
| OQ-D3 | The wordmark stands alone until a logo is drawn. Confirm when the guides are redrawn. | Owner | After the demo |

## 10. Assumptions

- [ASSUMPTION: The kit page's sample words stay in `kit.astro`, not in `src/copy/`, because the page is for developers and is not linked from the site.]
- [ASSUMPTION: "The other look" in brief T03 is the black-and-white look of the final screens, option B of plan decision 1.]
- [ASSUMPTION: Chip text is 14 px and map labels are 13 px. CH-44 sets 15 px for body text and 13 px for secondary text.]
