# Final journey and screens: Kerala MVP

The final black-and-white design after the [audit](../research/2026-12-04-mvp-audit/README.md). The UX spec is written from this folder.

## For decision

The screens apply every agreed audit fix and your chat decisions, including the second round on 4 Dec 2026.

### Summary

- **What:** One first-visit journey and 19 final screens at 1280 × 720. They are on the Miro board under "Final design".
- **For whom:** You review and approve them. Sally writes the UX spec from them.
- **Why now:** The PRD and UX spec need settled screens.
- **Scope:** Desktop, black and white, English only. Only animal photos will be in colour.
- **Biggest risk:** The animal data is example data. Real scores and places may change what the screens look like when full, such as how crowded the map gets.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Approve the final screens | A) Approve · B) Approve with changes | A, then start the PRD and UX spec | |
| "Also found in" stays (screen S08) | A) Keep · B) Drop | A, as you asked | |

### What changed since last version

- 4 Dec 2026: animals at risk of poaching are shown, the road drive is back as the last option with a risk note, and "Flag for review" is added (S05b, S10, S18). The hidden-places screen is removed.
- First version. It replaces the option sets in `docs/ideation/`.

### Open questions

- None beyond the audit report's list.

--- Below this line: build details for the coding agent ---

## 1. Final first-visit journey (Anjali, parent of two in Kochi)

| Stage | What she does | What she sees | Mood (1 to 5) |
| --- | --- | --- | --- |
| 1. Gets a link | A friend shares the Great hornbill page on WhatsApp. She opens it on her phone. | The phone page (S14): the photo, the name and "Close to Nature works best on a computer for now." She copies the link. | 3 |
| 2. First visit | That evening she opens the link on her laptop. | The map with park pins, and the map key open once (S01). A small card asks "See which parks are near you?" She taps "Use my location". | 4 |
| 3. Explore | She tabs or taps through the animal tiles, then clicks the Thattekad pin. | Each tile shows words such as "Easy to spot · Endangered" (S02). The tile's parks light up (S04). The list narrows to "31 animals at Thattekad Bird Sanctuary" (S03). | 4 |
| 4. Learn | She opens Great hornbill and taps (i), then "(how?)". | The panel with three score cards and "Best chance: Thattekad, November to April, 6 to 9 am." (S05). The (i) says the score is a guess and not a promise (S06). How to spot lists guided visits first and the road drive last, with a risk note (S07). | 5 |
| 5. Plan | She follows "Check the park is open" and copies the link for her husband. | The park's official page opens in a new tab. | 4 |
| 6. Come back | After the trip, she looks up an animal the children saw. She notices a wrong fact and flags it. | A "You looked at" row (S13). Search finds it by part of the name (S11). The ⋯ menu has "Flag for review" (S10, S18). | 4 |

Changes from the ideation journey:
- The phone step is handled.
- The location prompt doesn't block the screen.
- Nothing depends on hover.
- Safety tips are out, at your request. Risky options carry a short risk note instead.
- Visitors can flag mistakes.

## 2. Final screens

HTML in `final/screens/`, PNG previews in `final/screens/previews/`. All animal data is example data.

| ID | Screen | Shows |
| --- | --- | --- |
| S01 | First visit | Map key opens once. Location card doesn't block the map. |
| S02 | Browse | Park pins with totals plus small dots. Tiles show words, not scores. |
| S03 | Park selected | Zoomed map, the selected pin, and the scope line "31 animals at Thattekad Bird Sanctuary" with a ✕ chip |
| S04 | Tile in focus | Keyboard focus, a tap or hover shows the animal's parks. Other parks fade. |
| S05 | Animal open | Map, 240 px sidebar and panel. Photo credit, "More photos on Wikipedia", name linked to Wikipedia, Copy link, ⋯ menu, section bar, score cards, best-chance line |
| S05b | ⋯ menu open | Copy link, Flag for review, View sources |
| S06 | Spotting info | The (i) popover copy |
| S07 | How to spot | Rows, guided visits first, road drive last with a risk note and guidelines link, "Check the park is open" |
| S08 | Trend and the rest | India-wide trend sentence with no chart, favourite food, relatives, "Also found in", sources |
| S09 | Trend with counts | Kerala tiger counts chart with "Last 5 years" and "All counts" |
| S10 | Flag for review | Form with reason, note and optional email |
| S11 | Search | Results grouped into Animals and Parks |
| S12 | No results | Empty map area and an empty filter, each with "Show all of Kerala" |
| S13 | Return visit | "You looked at" row |
| S14 | Phone visitor | "Works best on a computer" with Copy link |
| S15 | States | Loading, data error, missing photo, risk not assessed, unknown shared link |
| S16 | How we score | Plain explanation of all three scores |
| S17 | Sources and licences | Every source, its licence and when it was last checked |
| S18 | Flag sent | "Thanks. We got your note." |

## 3. Interaction rules the screens assume

- Every action works by click, tap and keyboard. Hover only previews.
- A pin is always a park. The badge shows the park's total number of animals. Small dots are parks too.
- Crowded parks follow the priority-pins-plus-dots rule (audit report, section 3).
- Every animal is shown at park level, including animals at risk from poaching.
- Flags are saved as rows in a spreadsheet (audit report, section 8).
- Opening an animal changes the URL. Back, Esc and "Close ✕" close the panel.
- Only three animations: panel slide (250 ms), map fly-to (400 ms) and section highlight fade (1 s). All turn off with reduced motion.
- Copy rules: short, complete sentences in everyday words. No em dashes, no exclamation marks, Indian spelling, and every number has a word next to it.

## 4. Regenerate

```bash
cd docs/design/tools && python3 final_screens.py
```
