---
title: "Close to Nature: branding concepts"
template: design-direction
status: draft
created: 2026-12-04
updated: 2026-12-04
sources:
  - CLAUDE.md
  - docs/design/README.md
  - docs/design/final/screens/previews/s02_browse.png
  - docs/design/final/screens/previews/s05_animal_open.png
  - docs/design/tools/final.py
  - Owner's direction and three reference screenshots (SigNoz, Castform, Khan Academy), described in the brief
---

# Close to Nature: branding concepts

## For decision

Six brand concepts sit on top of the final black-and-white screens. Pick one, or two to test, before the UX spec adds tokens.

### Summary

- **What:** Six concepts. Each has a brand sheet and one final screen (S02 browse or S05 animal open) restyled, all at 1280 × 720. Compare them in [section 1](#1-the-six-concepts-compared).
- **For whom:** You choose a direction. Sally then writes `DESIGN.md` tokens for the UX spec.
- **Why now:** Layout and interactions are settled, so brand, colour and tone can be added without moving anything.
- **Scope:** Look and tone only. Layout, content and interactions match the final screens. Animal photos stay grey placeholders.
- **Biggest risk:** Playful touches spread into controls over time. Each concept has a written rule for where play is allowed and where it is not.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Which concept to take forward | A) Contour · B) Pip the Guide · C) Spotter's Logbook · D) Monsoon Green · E) Stamp Album · F) Night Safari | A, with B as the runner-up. Contour is the calmest fit for a map, and its play never touches controls. | |
| Logbook features (parks visited, animals seen, badges) | A) Later, as their own feature · B) Add now · C) Never | A. They need a new "I saw this" action, which changes the settled interactions. Any concept can add them later. | |
| Mascot | A) Yes, one small character · B) No mascot | A. A tiny frog (Contour) or Pip the hornbill chick gives children something to find, at almost no cost to usability. | |

### What changed since last version

- First version.

### Open questions

- Does a light UI suit evening trip planning, or is a dark mode wanted later? (OQ-1)
- Should the mascot have a name in Malayalam, English or both? (OQ-2)

--- Below this line: build details for the coding agent ---

## Table of Contents

1. [The six concepts compared](#1-the-six-concepts-compared): feel, palette, play, best for, risk
2. [Files](#2-files): HTML and previews
3. [Context and audience](#3-context-and-audience)
4. [Comp and inspiration dissection](#4-comp-and-inspiration-dissection): what we took from each reference
5. [Taste dials and anti-patterns](#5-taste-dials-and-anti-patterns)
6. [Visual explorations](#6-visual-explorations): what each concept changes on screen
7. [Token foundation](#7-token-foundation): colours and fonts per concept
8. [Colour-free check](#8-colour-free-check): meaning without colour
9. [External tool bridge](#9-external-tool-bridge)
10. [Open questions](#10-open-questions)
11. [Assumptions](#11-assumptions)
12. [Regenerate](#12-regenerate)

## 1. The six concepts compared

| # | Concept | Feel | Palette | Playful element | Best for | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | **Contour** | Calm field journal, lowercase serif | Paper #F6F4EE, ink #1E2B2F, one lagoon blue #2C6683, pale lagoon #E2EDF2 | Faint contour lines under the map; Thavala the frog sits on a line in one corner | Both audiences; fits a map product | The frog is small, so children may not notice it |
| C2 | **Pip the Guide** | Clean, rounded, friendly | White, bark #18231E, leaf green #1B6A47, mint #E8F3EC, beak #F2A93B | Pip, a great hornbill chick, peeks in from the map edge, sits on help, keeps you company in empty states | Parents with kids | A mascot can feel childish to trip planners if used too often |
| C3 | **Spotter's Logbook** | Plain, Khan-like, very usable | White, ink #1B2030, logbook blue #1F5CC4, teal, violet, amber badges | Header strip "3 parks visited · 12 animals seen", "Seen" ticks on photos and pins, badges | Repeat visitors, families after a trip | Needs a new "I saw this" action and on-device storage; not in the settled design |
| C4 | **Monsoon Green** | Calm, modern, grown-up | Mist #F2F5F1, deep forest #14231C, forest #1E5841, laterite #A3432A | Season signs next to dates, leaves next to "Seen often", faint rain lines in empty sea | Trip planners | The quietest; may feel too serious for children |
| C5 | **Stamp Album** | Old field guide, warm paper | Album paper #FAF5EA, ink #2A231F, post red #A93A26, ink blue #26457A | Perforated stamp frames on photos, a round postmark on the chosen park, line drawings | Browsing for fun, collecting feel | Frames take space on tiles; nostalgia may not suit a modern map |
| C6 | **Night Safari** | Bold, dark, wildcard | Night #0E1814, canopy #14211C, moonlight #E8F0EB, firefly #E6CB6A | Friendly glowing eyes and fireflies in empty dark map space | Standing out; evening planning | Dark UI is harder in daylight and for some readers; least calm |

**Top two:** C1 Contour, then C2 Pip the Guide.

- **Contour** follows the owner's direction most closely: one accent colour, calm type, and play that lives only in empty map space. Contour lines belong on a map, so the decoration also says what the product is.
- **Pip** gives children a character to look for, which matches the Khan and SigNoz references. It is a little louder, so the one-Pip-per-screen rule matters.
- A good mix to test: Contour's palette and lines with Pip as the mascot in place of the frog.

## 2. Files

All in [concepts/](concepts/). PNG previews in [concepts/previews/](concepts/previews/).

| Concept | Brand sheet | Applied screen |
| --- | --- | --- |
| C1 Contour | [c1-contour-sheet.html](concepts/c1-contour-sheet.html) · [png](concepts/previews/c1-contour-sheet.png) | S02 browse: [c1-contour-screen.html](concepts/c1-contour-screen.html) · [png](concepts/previews/c1-contour-screen.png) |
| C2 Pip the Guide | [c2-pip-sheet.html](concepts/c2-pip-sheet.html) · [png](concepts/previews/c2-pip-sheet.png) | S05 animal open: [c2-pip-screen.html](concepts/c2-pip-screen.html) · [png](concepts/previews/c2-pip-screen.png) |
| C3 Spotter's Logbook | [c3-logbook-sheet.html](concepts/c3-logbook-sheet.html) · [png](concepts/previews/c3-logbook-sheet.png) | S02 browse: [c3-logbook-screen.html](concepts/c3-logbook-screen.html) · [png](concepts/previews/c3-logbook-screen.png) |
| C4 Monsoon Green | [c4-monsoon-sheet.html](concepts/c4-monsoon-sheet.html) · [png](concepts/previews/c4-monsoon-sheet.png) | S05 animal open: [c4-monsoon-screen.html](concepts/c4-monsoon-screen.html) · [png](concepts/previews/c4-monsoon-screen.png) |
| C5 Stamp Album | [c5-stamps-sheet.html](concepts/c5-stamps-sheet.html) · [png](concepts/previews/c5-stamps-sheet.png) | S02 browse: [c5-stamps-screen.html](concepts/c5-stamps-screen.html) · [png](concepts/previews/c5-stamps-screen.png) |
| C6 Night Safari | [c6-night-safari-sheet.html](concepts/c6-night-safari-sheet.html) · [png](concepts/previews/c6-night-safari-sheet.png) | S05 animal open: [c6-night-safari-screen.html](concepts/c6-night-safari-screen.html) · [png](concepts/previews/c6-night-safari-screen.png) |

Each brand sheet shows: name lockup and mark (inline SVG, light and reversed), 6 colours with roles and contrast, type with sizes, the signature playful element, map pin and park dot, buttons and chips, 3 sample lines, and where play is and is not allowed. HTML and CSS only, no JavaScript, Google Fonts only. Every file is fixed at 1280 × 720 for Miro embeds.

## 3. Context and audience

- **Product:** a desktop map of Kerala's parks and the animals that live there, with a detail panel on how to spot each one.
- **Users:** parents with children, and people planning wildlife trips.
- **Tone:** simple, friendly, calm and interesting to browse.
- **Inherited:** the final black-and-white screens ([../README.md](../README.md)). No existing brand kit or `DESIGN.md`.
- **Owner's rules (requirements):** usability first; play only in small touches, never in core controls; only animal photos in full colour; never colour alone for meaning; plain copy with short complete sentences, no em dashes, no exclamation marks, no slogans, Indian/British spelling.

## 4. Comp and inspiration dissection

| Source | Take this | Reject this | Why |
| --- | --- | --- | --- |
| SigNoz (dark developer tool) | Serious, clean panels with thin borders and monospace labels. One small creature peeking in at the edges. | Dense data panels and an all-dark UI as the default. | The peeking creature shows play can live at the edges of a serious tool. Used in C2 (Pip) and C6 (eyes, mono labels). |
| Castform (light startup site) | Off-white page, lowercase serif headline, contour-line pattern with one pale-blue blob, a single soft blue accent, pill-shaped note, a tiny creature as the logo mark. | Isometric grid illustration. | Contour lines fit a map product. One accent keeps it calm. Used in C1 (Contour). |
| Khan Academy (learning platform) | Plain blue buttons, clear lists. Small gamified details: a progress bar with a dot, coloured badge dots with counts, round icons joined by a thin line. | Streak flame and "0 week streak" pressure. | Families like collecting, but streaks punish missed weeks. Used in C3 (Logbook) without streaks. |

## 5. Taste dials and anti-patterns

| Dial | Setting | Notes |
| --- | --- | --- |
| Visual density | 3 of 5 | Same as the final screens. Concepts do not add rows or panels. |
| Layout variance | Symmetric, locked | Map left, list or sidebar plus panel right. No change. |
| Motion intensity | Still | Only the three settled animations (panel slide, map fly-to, section highlight). Mascots and decorations never move. |
| Surface temperature | Warm-neutral off-whites (C1, C4, C5), clean white (C2, C3), dark (C6 only) | |
| Border vs shadow | Borders | Thin borders, no drop shadows on concept surfaces. |

**Do not:**

- put decoration on pins, score cards, buttons, chips, the search box or any text;
- use colour as the only sign of anything (see [section 8](#8-colour-free-check));
- show more than one mascot on a screen, or a mascot next to a hidden animal or an error;
- use streaks, ranks, timers or anything that punishes a missed visit;
- add confetti, bouncing, purple gradients, glow cards or emoji;
- write slogans, exclamation marks or em dashes;
- colour the photo placeholders; photos bring the colour.

## 6. Visual explorations

All screens keep the final layout, content, sizes and the "Example data" tag.

| Concept | Screen | What changes |
| --- | --- | --- |
| C1 Contour | S02 | Off-white page; contour lines in the sea and faint rings on the hills (behind pins); one pale-blue blob in the sea; the "Periyar" label becomes a pale-blue pill; frog in the empty sea above "Map key"; Fraunces headings. |
| C2 Pip the Guide | S05 | Leaf-green chosen chip, sidebar row and links; Pip peeks in from the left edge of the map, over empty sea; rounded Nunito type. |
| C3 Spotter's Logbook | S02 | Logbook strip in the empty header space; "Seen" tick and word on seen animals' photos; small tick on visited park pins. These are new elements: see decision 2. |
| C4 Monsoon Green | S05 | Forest green controls; laterite dashed rings on the animal's parks; a small sun-and-rain sign in "Best chance"; leaves next to "Seen often"; faint rain lines in empty sea. |
| C5 Stamp Album | S02 | Album paper; tile photos in perforated stamp frames; pins with a perforated edge; "Periyar" shown as a round postmark; fine engraved lines in the sea. |
| C6 Night Safari | S05 | Dark UI; firefly-yellow controls and chosen row; pins in moonlight with a soft halo; friendly eyes and fireflies in empty map space; mono labels on score cards. |

Not yet reviewed by the owner. Record winners and losers here after review.

## 7. Token foundation

`DESIGN.md` is written once a concept is chosen (OQ-3). Token values below are taken from the HTML (`:root` variables in each file) and are ready to lift.

| Concept | Page | Surface | Ink | Quiet text | Primary (text on it) | Soft fill | Headings / body / labels |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | #F6F4EE | #FFFFFF | #1E2B2F | #5B6568 | #2C6683 (white, 6.3:1) | #E2EDF2 | Fraunces 600 / Instrument Sans / DM Mono |
| C2 | #FFFFFF | #FFFFFF | #18231E | #57625C | #1B6A47 (white, 6.6:1) | #E8F3EC | Nunito 800–900 / Nunito / Nunito |
| C3 | #FFFFFF | #FFFFFF | #1B2030 | #596273 | #1F5CC4 (white, 6.2:1) | #EDF3FD | Lexend 600 / Source Sans 3 / Lexend |
| C4 | #F2F5F1 | #FFFFFF | #14231C | #53625A | #1E5841 (white, 8.3:1) | #E0ECE3 | Manrope 800 / Figtree / Manrope |
| C5 | #FAF5EA | #FFFDF8 | #2A231F | #665B51 | #A93A26 (white, 6.3:1) | #F2E8D6 | Spectral 700 / Work Sans / Courier Prime (postmark only) |
| C6 | #0E1814 | #14211C | #E8F0EB | #9DB0A6 | #E6CB6A (dark #16201B, 10.4:1) | #1D2E27 | Space Grotesk 600 / IBM Plex Sans / IBM Plex Mono |

- **Contrast:** every text pairing on the sheets passes WCAG AA (4.5:1). Lowest: C3 amber badge with white text, 4.7:1. Decoration-only colours are marked as such and never carry text.
- **Sizes (all concepts):** panel name 27 px, section 20 px, tile name 16 px, body 15 px, small text 13 px, labels 11 to 12 px. Same as the final screens.
- **Radius:** chips and buttons fully round (C5 buttons 8 px); tiles 12 px (C2 16 px, C5 6 px).

## 8. Colour-free check

Meaning never depends on colour alone. With colour removed:

- **Pins:** the animal's parks keep a dashed ring and the animal's initials; other parks fade and keep their number badge.
- **Scores:** every bar has its number (for example 4/10) and a word (for example "Hard to spot").
- **Chosen chip and sidebar row:** filled shape plus the selected wording; works in greyscale.
- **C3:** "Seen" tick always has the word "Seen"; badges have a shape icon and a name.
- **C4:** leaves always sit next to "Seen often" or "Seen sometimes"; season signs never replace the months.
- **C5:** the postmark repeats the park name in capitals.

## 9. External tool bridge

<!-- settled out: no external design tool was used; concepts are hand-built HTML from the final screen generator. -->
Not used. The concepts are built in HTML from the final screen generator, so no Stitch, Figma or Claude Design import is needed.

## 10. Open questions

| ID | Question | Owner | Needed by |
| --- | --- | --- | --- |
| OQ-1 | Is a dark mode wanted later? Only C6 explores dark. | Owner | Before the UX spec |
| OQ-2 | Mascot name: Malayalam (Thavala), English (Pip) or both? | Owner | Before the UX spec |
| OQ-3 | After the pick, write `branding/DESIGN.md` with full tokens, focus and state colours, and map styles. | Sally | UX spec |
| OQ-4 | If logbook features are wanted, where is "I saw this" and how is the data stored on the device? | Owner, then John (PM) | PRD |

## 11. Assumptions

- [ASSUMPTION: A light UI is the default. C6 is shown only as a wildcard.]
- [ASSUMPTION: The great hornbill chick (Pip) and the frog (Thavala) are acceptable as characters for a site that also serves adult trip planners.]
- [ASSUMPTION: The logbook strip in C3 uses empty header space. If adopted, logbook data stays on the device and is never shared.]
- [ASSUMPTION: Focus, hover, error and disabled colours follow from the chosen palette and are defined in `DESIGN.md` later. They are not shown on these sheets.]
- [ASSUMPTION: Map tiles will be styled to match the chosen concept. Here the Kerala outline from the final screens stands in for the map.]

## 12. Regenerate

```bash
cd docs/design/branding/tools && python3 concepts.py
cd .. && NODE_PATH=$(npm root -g) node tools/shot.js $PWD/concepts/*.html
```

`tools/kit.py` imports the example data, map projection and Kerala outline from `docs/design/tools/final.py` and re-creates S02 and S05 with theme tokens. `tools/concepts.py` holds the six concepts.
