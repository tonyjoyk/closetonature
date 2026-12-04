---
title: "UX audit: Kerala MVP wireframes"
template: ux-audit
label: "UX Audit"
version: 1.0.0
category: ux-audit
status: draft
created: "2026-12-04"
updated: "2026-12-04"
author: "Sally (bmad-agent-ux-designer), headless run"
sources:
  - CLAUDE.md
  - docs/standards/decision-first-docs.md
  - docs/ideation/README.md
  - docs/ideation/wireframes/previews/*.png (w01-w18, all 20 viewed)
  - docs/ideation/wireframes/*.html
  - docs/ideation/tools/common.py, screens1.py (example data, marker sizes, CSS tokens)
  - Owner feedback relayed by coordinator, 2026-12-04 (7 items, treated as requirements)
---

# UX audit: Kerala MVP wireframes

## For decision

An audit of the black-and-white wireframes before the PRD and UX spec. It asks for five calls; everything else is below the line as changes to build into the final screens.

### Summary

- **What:** Heuristic and accessibility audit of the 20 wireframes and the first-visit journey (Anjali). 45 concrete changes for the final screens (CH-1 to CH-45).
- **For whom:** The owner, to settle the open UX calls. The UX spec author, to design the final black-and-white screens.
- **Why now:** The layout and interaction calls are cheap to change in wireframes and expensive after the UX spec.
- **Scope:** Wireframes w01 to w18 and the 13 ideation decisions. Desktop only. Not visual design or colour.
- **Biggest risk:** The map centre. 7 parks crowd central Kerala, pins and badges overlap, and a pin mixes up "park" and "animal". First-time visitors may not understand what they are looking at.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Crowded map centre (ideation 2) | A Priority pins + small dots · B Number clusters · C Spiderfy (fan out on click) | A: no park disappears; used by Google Maps and Airbnb (UXA-2) | |
| Map share (ideation 13) | A Fixed 50/50 · B 50/50 + Expand map | A: w18 shows Kerala at the same size when expanded (UXA-6) | |
| Score words on list tiles | A "Spot 9/10 · Risk 7/10" · B "Easy to spot · Endangered" | B: parents read "Risk 8/10" on an elephant as danger to them (UXA-3) | |
| Phone visitors from a WhatsApp link | A Nothing special · B "Open on a computer" page with the animal · C Simple phone page | B: the journey starts on a phone; keeps desktop-only scope (UXA-4) | |
| "Notify me" outside Kerala | A Keep (needs an email list) · B Drop for MVP | B: an email list is new scope and privacy work (UXA-9) | |

### What changed since last version

- First version.

### Open questions

- Do most birds have a yearly count, or only a trend category? Decides if the trend chart is honest (OQ-1).
- Add a "With kids" row to How to spot? It needs one more data field (OQ-2).
- Is formal WCAG compliance a goal, or practical keyboard and screen-reader basics? (OQ-3)
- Smallest desktop width to support: 1280 or 1366 pixels? (OQ-4)

--- Below this line: build details for the coding agent ---

## Table of Contents

- [Executive scorecard](#executive-scorecard): overall verdict, six scores, top blockers
- [Audit scope and baseline](#audit-scope-and-baseline): what was inspected, owner requirements, tasks
- [Usability and task clarity](#usability-and-task-clarity): findings UXA-1 to UXA-14, journey walk
- [Visual hierarchy and craft](#visual-hierarchy-and-craft): pins, density, type, calm
- [State and edge coverage](#state-and-edge-coverage): state matrix per surface
- [Accessibility and keyboard](#accessibility-and-keyboard): hover, focus, screen reader, contrast
- [Responsive and consistency](#responsive-and-consistency): desktop widths, drift between wireframes
- [Verdicts on the ideation decisions](#verdicts-on-the-ideation-decisions): decisions 1-5, 9, 11, 13
- [Changes for the final screens](#changes-for-the-final-screens): CH-1 to CH-45, what to design
- [Remediation backlog](#remediation-backlog): sequenced slices FIX-1 to FIX-7
- [Open questions](#open-questions): OQ-1 to OQ-4
- [Assumptions](#assumptions): inferred inputs from this headless run
- [References](#references): map pattern sources

## Executive scorecard

**Verdict:** a sound, simple concept with good instincts (one scrolling panel, number plus word, early edge states). It is not yet ready for final screens. The map does not explain itself, the centre of Kerala is unreadable at state zoom, and too much depends on hover.

| Dimension | Score | One-line reason |
| --- | --- | --- |
| Usability and task clarity | Friction | Pin meaning is unclear; "Risk" misreads; the list silently filters by map view |
| Visual hierarchy and craft | Adequate | Clean and calm, but 16 solid black count badges and overlapping pins fight for attention |
| State and edge coverage | Friction | 4 states drawn (w13); about 12 more a first visitor will hit are missing |
| Accessibility and keyboard | Friction | Not specified; list-to-map linking and park names are hover-only |
| Responsive (desktop widths) | Adequate | Only 1280×720 drawn; 1366 and 1920 behaviour undefined |
| Consistency | Friction | Tabs vs anchors, missing (i), clipped close button, dev notes in copy |

**Top three blockers**

1. **Map centre crowding and pin meaning** (UXA-1, UXA-2): Anjali cannot read or click the parks she needs (Thattekad is under three other pins).
2. **Hover-only cues** (UXA-5): breaks keyboard use today and touch later (owner requirement R3).
3. **Score copy** (UXA-3): "Risk 8/10" on Asian elephant reads as "dangerous to you".

**First slice to build next:** FIX-1, map pins, map key and decluttering (CH-6 to CH-15).

## Audit scope and baseline

**Inspected:** all 20 PNG previews (1280×720) and their HTML, the ideation README (13 decisions, scoring rules, data sources), CLAUDE.md scope locks, and the generator code for marker sizes, CSS tokens and example data.

| File | Surface |
| --- | --- |
| w01, w02, w03 | Home layouts A (50/50 grid), B (60/40 rows), C (floating list) |
| w18 | Option D: Expand map |
| w04, w05 | Marker anatomy and states; density options A/B/C |
| w06 | List to map hover linking |
| w07a, w07b, w07c, w07d | Sidebar options when an animal is open; transition storyboard |
| w09, w10, w11, w12 | Full detail panel; score displays; "(how?)" jump; photo |
| w13, w14 | Edge states; future food and relative links |
| w15, w16, w17 | Personas; brand and voice; spotting formula |

**Baseline:** no `DESIGN.md` or `EXPERIENCE.md` exists. The baseline is CLAUDE.md, the owner priorities below and the brand voice in w16 ("a friendly naturalist").

**Owner requirements (2026-12-04, settled):**

- **R1 No scientific names in the UI.** The common name links to Wikipedia.
- **R2 One photo.** A "More photos on Wikipedia" link sits under it.
- **R3 No hover-only cues.** Everything works by click, tap and keyboard. Hover is only an extra.
- **R4 Chance of spotting has an (i)** that says it is an estimate from past sightings, not a promise.
- **R5 Calm and interesting to browse.**
- **R6 Plain, human copy.** Short complete sentences, everyday words, no em dashes, no slogans, British/Indian spelling (colour, favourite, centre).
- **R7 Solve the crowded map centre** with a proven pattern.

**Owner decisions on the ideation open questions (2026-12-04, settled):**

- **R8 No safety tips** for snakes, elephants or other animals in the MVP.
- **R9 English only** in the MVP. No Malayalam names in the UI or search.
- **R10 No separate kid mode.** The main product must be simple enough for families. This raises the bar for plain words on every screen (CH-20, CH-27, CH-43).

Plus the scope locks: Kerala, four animal groups, desktop, one image, black and white with colour photos only. Usability and data correctness come first.

**Tasks evaluated (Anjali's journey):** T1 open a shared link · T2 understand the home screen and location prompt · T3 filter, hover or select Asian elephant and see its parks · T4 open Great hornbill and use "(how?)" · T5 pick a park and time (Thattekad, 6 to 9 am) · T6 come back and find an animal the kids saw without knowing its name.

## Usability and task clarity

**Score: Friction.** The core loop (list, map, detail) is right. The map layer and some labels make first-time visitors guess.

### Findings

| ID | Severity | Finding | Evidence | Fix |
| --- | --- | --- | --- | --- |
| **UXA-1 — Pin means two things** | High | A park pin shows one animal's photo and "+37". Hovering a tile turns pins into that animal (w06). Hovering a pin outlines one tile (w06 note 2), though the pin holds 38 animals. Visitors cannot tell if a pin is a park or an animal. No park name shows at state zoom. | w01, w05 B, w06 | A pin is always a park (CH-8). Its count is the total "38", not "+37". Name shows on select and focus (CH-10). |
| **UXA-2 — Crowded centre** | High | Thattekad, Athirappilly, Parambikulam, Chinnar, Eravikulam, Peechi and Chulannur overlap at state zoom. Badges "+17" and "+13" collide. The Parambikulam label is cut ("P...ikulam") under the Chinnar pin. The three selected hornbill pins overlap in w07a/b/c. | w01, w05 B, w06, w07a-c | Priority pins plus small dots (CH-11, CH-12). See [the pattern comparison](#map-decluttering-pattern). |
| **UXA-3 — "Risk" misreads** | High | Tiles show "Spot 7/10 Risk 8/10" for Asian elephant. A parent reads Risk as danger to her family. Both bars fill left to right, but full is good for spotting and bad for risk. | w01, w02, w10 | Words on tiles (CH-20). Panel says "Risk of extinction" with the word first (CH-27). |
| **UXA-4 — Journey starts on a phone** | High | Anjali gets the link on WhatsApp, which most people open on a phone. A desktop-only site shows her a broken page at her first touch (mood 3). | Journey step 1; CLAUDE.md desktop lock | A phone fallback page (CH-41), pending the owner's call. |
| **UXA-5 — Hover-only cues** | High | List to map linking, park names, "faded to 20%" and marker-to-tile outline all need hover (w06). Score explanations "(i)" are drawn as hover tooltips (w10). | w04 states, w06, w10 | Click and focus do everything; hover only previews (CH-21, CH-35). |
| **UXA-6 — Expand map adds nothing at state zoom** | Medium | Kerala is tall and narrow, so its size is set by the map's height. In w18 Kerala is the same size as in w01; the extra width is empty. The note "gains zoom, not just sea" does not hold at state zoom. It adds a third layout to learn and test. | w01 vs w18 | Fixed 50/50; drop Expand map from MVP (CH-1). |
| **UXA-7 — List filters silently** | Medium | "Updates as you move the map" is small grey text. After a zoom the list shrinks with no visible reason. Clicking a pin filters the list (w05 B), with no state shown. | w01, w05, w06 note 3 | A scope line plus a removable chip (CH-17). |
| **UXA-8 — No map key or first-visit help** | Medium | Nothing explains pins, counts, the dot for "you" or dashed rings. | All map screens | Map key and a one-time hint card (CH-6, CH-7). |
| **UXA-9 — Location prompt** | Medium | Copy says "We use your location only to centre the map", but decision 11 keeps all of Kerala in view. The prompt does not say what the visitor gets. "Notify me" needs an email list. Blocked and outside-Kerala share one state. | w13 1-2 | New copy and a non-blocking card (CH-4, CH-5). |
| **UXA-10 — Spotting score vs plan** | Medium | Great hornbill shows 4/10 ("Hard") for all of Kerala. Anjali's plan step needs the best place and time, which sit deep in How to spot. The low number may put her off. | w07, w09, w17 | A "Best chance" line under the scores (CH-28). |
| **UXA-11 — Can't search what you can't name** | Medium | Step 6: the kids saw "a big black and white bird". Name search fails. The grid can be browsed by group, but not by park or size. | w01 header search | Search matches parks too; park filter via pin; no-results help (CH-3, CH-38). |
| **UXA-12 — No safety guidance** | Low (decided) | Anjali's frustration list says "not sure what is safe" (w15), and How to spot has no safety line (w09). The owner decided no safety tips in the MVP (R8). | w09, w15 | None for the MVP. Keep the How to spot rows short so a row can be added later without a layout change. Watch for this in the usability test. |
| **UXA-13 — Trend chart jargon and precision** | Medium | "Index, 2021 = 100" means nothing to a parent. No y-axis labels. A smooth yearly line may imply yearly counts that the source does not have. | w09 trend | Plain sentence first; dots only for real counts (CH-32, OQ-1). |
| **UXA-14 — Dead and leaking UI** | Low | "Kerala ▾" looks like a state picker but Kerala is the only option. Headings show "(max 5)". Relatives look clickable but are not (w14 says later). Scientific names everywhere (now removed by R1). | w01 header, w09 | CH-2, CH-33, R1. |

### Journey walk

| Step | Mood (board) | What breaks | Fix |
| --- | --- | --- | --- |
| 1 Discover (WhatsApp link) | 3 | Link opens on a phone; desktop page | CH-41, CH-42 |
| 2 First visit | 2 (lowest) | Location card before she sees anything; no map key | CH-4, CH-6, CH-7 |
| 3 Explore | 4 | Elephant parks overlap in the centre; hover needed | CH-10 to CH-12, CH-21 |
| 4 Learn | 5 | "(how?)" works; tabs vs scroll unclear; close button clipped | CH-24, CH-25 |
| 5 Plan | 4 | Best place and time buried | CH-28, CH-31 |
| 6 Come back | 4 | Doesn't know the name; no "recently viewed" | CH-3, CH-38, CH-19 |

## Visual hierarchy and craft

**Score: Adequate.** The wireframes are clean, honest black and white, with good use of whitespace in w09. Three craft issues work against "calm" (R5).

- **Too many loud badges.** 16 solid black count badges at state zoom (w01) are the darkest things on screen. They pull the eye away from photos. Fix: white badges with a black outline; solid black only for the selected or focused pin (CH-9).
- **Pins too small for photos.** State-zoom pins are 24 px with a 2.5 px stroke (w04, `common.py` `marker()`), leaving about 19 px of photo. A frog or small bird is not recognisable at that size. Fix: 36 px priority pins; dots carry no photo (CH-11, CH-12).
- **Faded pins at 22% opacity** (`common.py`, `state='dim'`) lose their count text. Fix: 40% (CH-21).
- **Type is small for parents.** Body is 13 px; badge text about 10 px; card meta about 12 px (`common.py` CSS). Fix: type floor in CH-44.
- **Flat tile grid.** Fine for browsing, but every tile looks equal. With R1 the tile gets lighter; add one interest line so browsing feels rewarding (CH-20, R5).
- **Detail panel w09 is the best screen.** Clear sections, sources line, "Show on map" rows. Keep its structure.
- **Generic defaults to avoid:** grey X placeholders read as "missing". Final screens need real photos or a group silhouette (CH-39).

## State and edge coverage

**Score: Friction.** w13 covers four states well (pre-location prompt, outside Kerala, no trend, loading list). The matrix shows what is missing. Each missing cell maps to a change.

| Surface | Cold load | Empty | Error | Partial data | Permission | Other |
| --- | --- | --- | --- | --- | --- | --- |
| Map | Missing (CH-40) | Missing: no parks in view (CH-14) | Missing: map tiles fail (CH-40) | n/a | w13 covers prompt; denied missing (CH-5) | Outside Kerala: w13 (copy fix CH-5) |
| Animal list | w13 skeleton | Missing: filter gives 0 (CH-38) | Missing: data fails (CH-40) | Missing: photo missing (CH-39) | n/a | Scoped by map or park: missing (CH-17) |
| Search | n/a | Missing: no results (CH-38) | Missing | n/a | n/a | Matches park and animal: missing (CH-3) |
| Detail panel | Missing (CH-40) | n/a | Missing: unknown link (CH-42) | Trend: w13. Risk not assessed: missing (CH-37). How to spot not reviewed yet: missing (CH-37) | n/a | Deep link open: missing (CH-42) |
| Whole site | | | Offline: missing (CH-40) | | | Phone visitor: missing (CH-41) |

## Accessibility and keyboard

**Score: Friction.** The wireframes are static, so there are no semantics to test. The risk is in the specified behaviour, which assumes a mouse. Scope assumed: practical keyboard and screen-reader basics, not formal WCAG sign-off (OQ-3).

- **Hover dependence (UXA-5).** Under R3, every hover effect needs a click, tap and focus equivalent. Hover can preview; it can never be the only way.
- **Keyboard order.** Not defined. Map pins drawn in SVG are not focusable by default. Fix: CH-35.
- **Focus after panel open and close.** Not defined in w07d. Fix: focus moves to the animal name; Esc and Close return focus to the tile (CH-24).
- **Screen-reader names.** Pins, map controls ("◎") and score bars have no text. The 10-cell bar must read as "4 out of 10" (CH-35, CH-36).
- **Colour independence.** Good by default in black and white. Hover (thick ring) and selected (dashed ring plus label) differ by shape, not colour. Keep that rule when colour arrives (w16 already says so).
- **Contrast.** Muted text `#6b6b6b` on white passes (about 5.3:1). Search placeholder `#888` (about 3.5:1) and marker initials `#666` on `#e4e4e4` (about 4.4:1) are low. Map labels `#9a9a9a` are decorative. Fix: CH-44.
- **Target sizes.** Map controls are 32 px; chips about 26 px tall. Fix: 40 px controls, 32 px chips (CH-44).
- **Motion.** w07d already plans reduced motion. Keep it; apply to map fly-to as well.

## Responsive and consistency

**Responsive score: Adequate.** Only 1280×720 is drawn. Common laptops are 1366×768 and 1440×900; desktops 1920×1080. At wider sizes a 50/50 map gets width it cannot use at state zoom. Fix: the map takes 50% up to 760 px wide, and the list grid adds a fourth column from 1600 px (CH-1, CH-20). Smallest supported width is OQ-4.

**Consistency score: Friction.**

| Drift | Where | Fix |
| --- | --- | --- |
| Section links drawn as tabs (w07, w09) but behave as scroll anchors (w11) | w07a-c, w09, w11 | One scrolling panel with a sticky section bar, not tabs (CH-25) |
| w10 says every score has an (i); w07 and w09 show none | w07, w09, w10 | (i) on all three score cards (CH-27) |
| Close button cut off at the top right in w07a and w07b | w07a, w07b | Visible "Close" button (CH-24) |
| "Spot"/"Risk" on tiles vs "Chance of spotting"/"Risk of extinction" in the panel | w01 vs w07 | One vocabulary (CH-20, CH-27) |
| Pin rule "easiest-to-spot animal" vs Thattekad showing Sri Lanka frogmouth (spot 3) | w01, `screens1.py` TOP | Pin photo = highest spotting score in the current filter (CH-8) |
| Category counts 31/48/19/14 vs the curated plan 25/40/20/15 | w01 vs README decision 6 | Example data; no design change |
| Filter chips disappear when the panel opens ("112 animals · Spot ▾") | w07b, w18 | Keep active filters as chips in the sidebar (CH-23) |

## Verdicts on the ideation decisions

| # | Decision | Recommendation | Verdict | Why |
| --- | --- | --- | --- | --- |
| 1 | Home layout | A 50/50 map + card grid | **Agree** | Big photos suit parents and browsing (R5). Rows (B) are denser but feel like a spreadsheet. C hides the list behind a toggle. |
| 2 | Many animals in one park | B park pins with count | **Agree, with changes** | Real places people can visit is the right model. Add priority decluttering with dots (CH-11), show total "38" not "+37", and never sum counts across parks (one species lives in many parks, so sums double-count). |
| 3 | Marker shape | Pointer at bottom | **Agree** | Familiar pin; the tip marks the park; it stacks better than a side pointer. |
| 4 | Sidebar when an animal is open | B compact list | **Agree, with changes** | Names keep recognition (A's photo rail needs recall; C loses the list). Keep the active filter chip and sort in the sidebar, and a visible Close (CH-23, CH-24). |
| 5 | How scores look | Number + 10-step bar + word | **Change** | Panel: word first, then number, then bar, plus (i). Tiles: words only, no numbers or bars (CH-20, CH-27). |
| 9 | No trend data | "Not enough data yet" | **Agree, with changes** | Show the words "No trend yet" in place of the number, not "?", which reads as an error. Remove the "(see trend)" link when there is no chart (CH-37). |
| 11 | First map view | All of Kerala, user shown as a dot | **Agree, with changes** | Right for park-level data. Fix the prompt copy, which promises to "centre the map". Make location useful: nearest parks first and distance in park details (CH-4). |
| 13 | Map screen share | 50/50 + Expand map | **Change to fixed 50/50** | At state zoom the expanded map shows Kerala at the same size (w18). One less mode to learn and test. Revisit after the usability test if zoomed-in comparing is common. |

### Map decluttering pattern

Proven patterns compared for the crowded centre (R7). Sources in [References](#references).

| Pattern | Used by | Good | Bad for us | Verdict |
| --- | --- | --- | --- | --- |
| **A. Priority pins plus small dots** (collision-based declutter) | Google Maps (marker collision behaviour; dot pins when zoomed out), Airbnb (full pins and smaller "mini-pins"), Mapbox (symbol sort key with collision detection) | Every park stays on the map and clickable. Calm. The most useful parks keep photos. | Dots are harder to see; needs a clear map key and a focus style. | **Recommended** |
| B. Number clusters | Airbnb Android 2013, most map libraries | Standard and simple | Hides real places; cluster totals double-count species living in several parks; "124" teaches nothing. | Reject |
| C. Spiderfy (fan out on click) | iNaturalist-style overlapping-points maps, Leaflet plugins | Good for points at the exact same spot | Our parks are distinct places; an extra click to reach Thattekad; messy fan in a dense centre. | Only as a fallback, not needed now |
| D. Density zones | w05 C | Clear overview | Loses photos and clickable places | Reject |

**Rule for A:** place pins in priority order. A pin that would overlap an already placed pin becomes a dot. Priority, highest first: (1) parks of the open animal; (2) the park the visitor clicked; (3) parks with the most animals in the current filter. As the visitor zooms in, dots grow into full pins when space allows. Dots never disappear.

## Changes for the final screens

Each change is a buildable instruction for the final black-and-white screens. Copy in quotes is final wording under R6.

### Layout and header

- **CH-1 — Fixed split.** Map left 50% (max 760 px), list right. No Expand map control. When an animal is open: map, 240 px sidebar list, detail panel (min 560 px).
- **CH-2 — Header.** Wordmark, then plain text "Kerala" (no ▾, no dropdown), then search, then a text link "How we score" on the right.
- **CH-3 — Search.** Placeholder "Search animals or parks". Results drop down in two groups, "Animals" and "Parks", 5 each. Matches English common names and park names (R9). Choosing a park filters the list and zooms the map, as a pin click does.

### First visit

- **CH-4 — Location card.** Non-blocking card at the top of the map, shown 1 second after the map loads. Never shown on a deep-link visit until the panel closes. Copy: title "See which parks are near you?", body "We use your location to show the closest parks. We don't store it.", buttons "Use my location" and "Not now". After yes: a black dot with a white ring and the label "You"; sort gains "Nearest park first"; park details show "About 45 km from you".
- **CH-5 — Location outcomes.** Blocked or "Not now": the card closes and does not come back this visit; the map key shows "Location is off". Outside Kerala: one line at the top of the list, "You're outside Kerala. We're starting with Kerala, so here is what lives there." No "Notify me" (pending decision).
- **CH-6 — Map key.** A "Map key" button at the bottom left of the map opens a small card: "Each pin is a park or sanctuary." / "The photo shows the easiest animal to see there." / "The number is how many animals live there." / "Small dots are parks too. Zoom in or click to see them." / "A dashed ring marks the parks of the animal you opened."
- **CH-7 — First-visit hint.** On the first visit only, the map key opens by itself with a "Got it" button. It closes on "Got it", Esc or any map click, and stays closed after that (remembered in the browser).

### Map

- **CH-8 — Park pin.** Always a park. Round 36 px photo of the park's easiest animal in the current filter, pointer at the bottom, count badge with the total ("38", not "+37"). Accessible name: "Periyar Tiger Reserve, 38 animals".
- **CH-9 — Count badge.** White fill, 1.5 px black outline, 12 px bold text, min 20 px tall. Solid black only on the selected or focused pin.
- **CH-10 — Park name.** Shown as a label next to the pin when the pin is selected, focused or hovered, and always at park zoom. Labels flip left or right to avoid other pins, and never cover a pin.
- **CH-11 — Decluttering.** Priority pins plus dots, rule in [Map decluttering pattern](#map-decluttering-pattern). At the default view expect about 9 full pins and 7 dots.
- **CH-12 — Park dot.** 12 px black dot with a white outline, 32 px invisible click and focus area. Click or Enter: zoom to the park and select it. Hover adds the name label as an extra.
- **CH-13 — Pin click.** Selects the park: the pin turns solid, shows its name, the map zooms to it, and the list filters to it (CH-17). A second click or the chip's ✕ clears it.
- **CH-14 — Empty map area.** No parks in view: centred card "No parks in this part of the map." with a "Show all of Kerala" button.
- **CH-15 — Map controls.** 40 px buttons with text labels in their accessible names: "Zoom in", "Zoom out", "Show my location", and a fourth, "Show all of Kerala". Tooltip on hover and focus as an extra.

### Animal list

- **CH-16 — List heading.** "112 animals in Kerala". Group chips with counts: All, Mammals, Birds, Reptiles, Amphibians. Sort menu: "Easiest to spot" (default), "A to Z", "Most at risk", "Nearest park first" (only with location).
- **CH-17 — Scope line.** When the map moves: "31 animals in this part of the map" plus a chip "Show all of Kerala ✕". When a park is selected: "38 animals at Periyar Tiger Reserve" plus a chip "Periyar ✕". Counts on group chips follow the scope. Remove "Updates as you move the map".
- **CH-18 — Announce changes.** Screen readers hear the scope line politely when it changes.
- **CH-19 — Recently viewed.** A row of up to 5 small photo chips above the grid, "You looked at", shown only on return visits (browser storage). Helps step 6.
- **CH-20 — Tile.** Photo 4:3 on top. Common name in 16 px bold. No scientific name (R1). One line of words: spotting word, then risk word, for example "Easy to spot · Endangered". One interest line in 13 px grey: "Lives in 4 parks". Spotting words: 8 to 10 "Easy to spot", 5 to 7 "Good chance", 3 to 4 "Hard to spot", 1 to 2 "Very hard to spot". Risk words: "Low risk" (Least Concern), "Near threatened", "Vulnerable", "Endangered", "Critically endangered", "Not assessed yet". 3 columns at 1280 px, 4 from 1600 px.
- **CH-21 — Tile to map link, without hover.** Focus or hover (after 150 ms) previews: that animal's parks become full pins with its photo and park names; other pins fade to 40%. Click opens the panel and keeps the parks selected. The preview stays while the pointer crosses other tiles on the way to the map, and changes only after it rests 150 ms on a new tile. No list auto-scroll on map hover.
- **CH-22 — Tile press.** 100 ms pressed state (w07d), then open.

### Detail panel

- **CH-23 — Sidebar (layout B).** 240 px. Keeps the scope line, active chips and sort menu. Rows: 40 px round photo and common name. The open animal's row is inverted (white on black).
- **CH-24 — Open and close.** Panel slides in over 250 ms; instant with reduced motion. Focus moves to the animal name. A visible "Close ✕" text button sits top right (40 px tall). Esc, Close and browser Back close the panel and return focus to the tile. The URL changes to /kerala/great-hornbill.
- **CH-25 — Section bar.** One scrolling panel. A sticky bar of anchor links: "Overview", "Where", "How to spot", "Trend", "Relatives". The current section is underlined as you scroll. Not tabs.
- **CH-26 — Top of panel.** One photo, full width. Under it on one line: "Photo: [name], [licence] ↗" on the left and "More photos on Wikipedia ↗" on the right. Then the common name as a heading, linked to Wikipedia with a ↗ icon and the accessible name "Great hornbill on Wikipedia". No scientific name.
- **CH-27 — Score cards.** Three cards in a row. Each: label, word in 20 px bold, number in 14 px ("4 out of 10" for screen readers), 10-cell bar (cells 12 × 14 px), and an (i) button that opens a small popover on click or Enter, closed by Esc or a click outside.
  - Risk of extinction: "Vulnerable", "6/10". (i): "Based on the IUCN Red List, the global list of animals at risk. 10 means closest to dying out in the wild."
  - Chance of spotting: "Hard to spot", "4/10", link "(how?)" to How to spot. (i) copy: "This is our estimate, based on how often people have reported seeing this animal in Kerala. We also look at how easy it is to see, how easy its parks are to reach, and the time of year. It is not a promise. Wild animals move around, so you may not see one even on a good day."
  - Population trend: "↘ Falling", "−1", link "(see trend)". (i): "Whether numbers are going up or down, from the latest counts. −2 is falling fast, +2 is rising fast."
- **CH-28 — Best chance line.** Under the score cards: "Best chance: Thattekad, November to April, 6 to 9 am." with a "Show on map" link. Taken from How to spot data.
- **CH-29 — Panel order.** Photo, name, section bar, score cards, best chance, Where in Kerala, How to spot, Trend, Favourite food, Close relatives, Also found in, Sources.
- **CH-30 — Where in Kerala.** Parks listed best first, each row with "Show on map". Clicking selects that pin and zooms to it.
- **CH-31 — How to spot.** Rows: Best time, Season, Look for, Listen for, Bring. No safety row in the MVP (R8). Then "Ways to see it" cards and the sources line.
- **CH-32 — Trend section.** A plain sentence first: "Falling. Fewer have been counted in Kerala over the last 5 years." Chart: dots only where a real count exists, joined by a line; y-axis labelled; years on the x-axis. Footnote: "Source: State of India's Birds. How sure we are: medium."
- **CH-33 — Relatives and places.** Headings "Close relatives" and "Also found in" (no "(max 5)"). Relatives not in Kerala carry the caption "Not in Kerala". Relatives are plain, not buttons, in the MVP (w14).
- **CH-34 — Favourite food.** Plain text chips, not buttons, until food pages exist.

### Keyboard and screen reader

- **CH-35 — Order and names.** Skip links "Skip to animal list" and "Skip to map". Tab order: header, list controls, tiles, map controls, pins (north to south), dots. Every pin and dot is a button with a park name. Visible focus ring: 3 px black outline with 2 px white offset.
- **CH-36 — Landmarks and text.** Landmarks: banner, "Map" region, "Animals" region, "Animal details" region. Score bars hidden from screen readers; the number text is read instead. The "Where in Kerala" list is the text version of the map for each animal.

### Edge states

- **CH-37 — No trend, no risk, not ready.** Trend: the words "No trend yet" in the place of the number (no symbol), "This animal has been counted only once in Kerala, in 2018. We'll show a trend when there are more counts." No "(see trend)" link. Risk not assessed: "Not assessed yet" with an empty bar. An animal whose How to spot is not reviewed is not published.
- **CH-38 — Filter or search with no results.** Filter: "No amphibians in this part of the map." with "Show all of Kerala". Search: "We couldn't find 'xyz'. Try a shorter word, or browse by group." with the four group chips.
- **CH-39 — Missing photo.** A simple line drawing for the animal group and "No photo yet".
- **CH-40 — Loading and errors.** Loading: the Kerala outline draws at once (it is local data), pins fade in, list skeleton as w13. Data fails: "We couldn't load the animals. Please check your connection and try again." with a "Try again" button. Map tiles fail: the outline and pins still show.
- **CH-41 — Phone visitor** (screen narrower than 1024 px, pending decision). Wordmark, the shared animal's photo and name if the link was to an animal, and "Close to Nature works best on a computer for now. Open this link on a laptop to see the map." with a "Copy link" button.
- **CH-42 — Shared link.** Opens the home screen with that animal's panel already open and the map fitted to its parks. Unknown animal: "We don't have this animal yet." with search and "See all animals".

### Copy and calm

- **CH-43 — Copy rules.** Short complete sentences. Everyday words. No em dashes, no slogans, no exclamation marks. British/Indian spelling: colour, favourite, centre, licence, metres. Numbers with words ("4/10" never alone).
- **CH-44 — Type and contrast floor.** Body 15 px, secondary 13 px, badges and captions 12 px. Grey text no lighter than `#6b6b6b` on white, including placeholders. Chips 32 px tall; map controls 40 px.
- **CH-45 — Calm motion.** Only three animations: panel slide (250 ms), map fly-to (400 ms), section highlight fade (1 s, w11). No bouncing pins, no auto-scroll. All instant with reduced motion.

## Remediation backlog

Sequenced slices for the UX spec and later `bmad-build` stories, highest user impact first.

| Slice | Severity | Target surfaces | Changes | Verification check |
| --- | --- | --- | --- | --- |
| **FIX-1 — Map that explains itself** | High | w01, w04, w05, w06 | CH-6 to CH-15 | At 1280×720 default view, no two pins or labels overlap; every park reachable by click and keyboard; 4 of 5 test parents can say what a pin means |
| **FIX-2 — No hover-only** | High | w06, w07, w10 | CH-21, CH-27 popovers, CH-35, CH-36 | Every task T1-T6 completed with keyboard only, and with clicks only |
| **FIX-3 — Plain scores** | High | w01, w02, w07, w10 | CH-20, CH-27, CH-28 | No test parent reads "risk" as danger to people; each can explain the (i) for spotting in their words |
| **FIX-4 — Visible list scope** | Medium | w01, w05, w06, w07b | CH-16, CH-17, CH-18, CH-23 | After zooming or clicking a park, the visitor can say why the count changed and get back to all of Kerala in one click |
| **FIX-5 — First visit and shared links** | Medium | w13, new screens | CH-4, CH-5, CH-41, CH-42 | A shared animal link opens the right panel; location card never blocks content |
| **FIX-6 — Detail panel tidy-up** | Medium | w07c, w09, w11, w12 | CH-24 to CH-26, CH-29 to CH-34, R1, R2 | No scientific names; photo credit and Wikipedia link present; section bar scrolls, not tabs |
| **FIX-7 — Edge states** | Medium | w13 plus new | CH-37 to CH-40 | Each cell in the state matrix has a drawn state |

## Open questions

| ID | Question | Owner | Needed by | Revisit when |
| --- | --- | --- | --- | --- |
| **OQ-1 — Yearly bird counts** | Does State of India's Birds give yearly values, or only trend categories? If only categories, the trend section shows the category and a sentence, not a chart. | Analyst (Mary) with architect | Before the UX spec trend section | Data source check done |
| **OQ-2 — "With kids" row** | Add a "With kids" row to How to spot (walk length, facilities)? Needs one more reviewed field per animal and park. | Owner | PRD | After the first parent interviews |
| **OQ-3 — Accessibility target** | Formal WCAG 2.2 AA, or the practical basics in CH-35, CH-36 and CH-44? | Owner | UX spec | Before build |
| **OQ-4 — Smallest desktop width** | 1280 or 1366 pixels wide? | Owner | UX spec | Analytics or test devices known |

## Assumptions

- No live users or analytics exist; findings come from heuristics and the wireframes. Affects all UXA findings.
- The audit treats the owner's feedback (R1 to R10) as settled requirements.
- Accessibility scope is practical keyboard and screen-reader support, not formal compliance (OQ-3). Affects CH-35, CH-36, CH-44.
- Most WhatsApp links are opened on phones. Affects UXA-4, CH-41.
- Search may still match scientific names behind the scenes, since R1 only removes them from view. Affects CH-3.
- Parks with very few animals in the current filter can show as dots without harming tasks. Affects CH-11.
- The 1,024 px phone cut-off and the 760 px map maximum are starting values to test. Affects CH-1, CH-41.
- Example data in the wireframes (counts, pin photos) is not reviewed for accuracy.

## References

- Google Maps Platform, "Marker collision management": https://developers.google.com/maps/documentation/javascript/examples/marker-collision-management
- Google Maps Platform, "Control collision behavior" (advanced markers): https://developers.google.com/maps/documentation/javascript/advanced-markers/collision-behavior
- Mapbox, "Optimize map label placement" (collision detection, symbol sort key): https://docs.mapbox.com/help/dive-deeper/optimize-map-label-placement.md
- Airbnb, "Learning to Rank for Maps at Airbnb" (regular pins and mini-pins): https://arxiv.org/abs/2407.00091v1
- Google Maps blog, "Map of the week: Airbnb for Android" (overlap clustering, 2013): https://mapsplatform.googleblog.com/2013/05/map-of-week-airbnb-for-android.html
- 9to5Google, Google Maps dot pins test (2025): https://9to5google.com/2025/02/07/google-maps-dot-pins-test/
- iNaturalist forum, overlapping observation pins: https://forum.inaturalist.org/t/indicate-overlapping-observations-for-map-pins/18406/5
