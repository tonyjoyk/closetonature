---
title: "Close to Nature: UX, product and architecture audit of the Kerala MVP"
status: final
created: 2026-12-04
sources:
  - ux-audit.md (Sally, BMAD UX designer, ux-audit template, headless)
  - product-audit.md (Mary, BMAD analyst, PRFAQ template, headless)
  - architecture-audit.md (Winston, BMAD architect, solution-design template, headless)
  - docs/ideation/README.md and the Miro ideation board
  - Owner decisions given in chat on 2026-12-04
---

# Audit report: Kerala MVP

## For decision

The idea holds up, and the final screens now include the audit fixes. You settled the two launch blockers on 4 Dec 2026. Four smaller calls are still open.

### Summary

- **What:** Three BMAD audits of the ideation work: UX (Sally), product (Mary) and architecture (Winston). They found 63 issues and proposed 45 screen changes. The final journey and screens in [docs/design/](../../design/README.md) apply them.
- **For whom:** You decide the open calls below. The PRD and UX spec are written from this report next.
- **Why now:** Every fix so far is a change to a wireframe. After the PRD and code, the same fixes cost far more.
- **Scope:** Kerala only. Mammals, birds, reptiles and amphibians. Desktop first, but every action works by click, tap or keyboard. English only.
- **Biggest risk:** Trust. One unsafe suggestion, a "9/10" animal nobody sees or a rare animal's home made public would undo the product. A named, qualified reviewer matters more than any code.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 1. Will the site ever earn money? | A) Never: no ads, bookings or paid features · B) Plan for revenue now | A for now. IUCN, eBird and Protected Planet allow free use only for non-commercial sites. | **A. Non-commercial and open source.** |
| 2. Who reviews the data and How to spot guides? | A) A named naturalist, paid or volunteer · B) The owner · C) AI only | A. Mary estimates about 85 hours of review before launch. | **Visitors flag mistakes with "Flag for review". Each flag is saved as a spreadsheet row and checked.** |
| 3. What "Ways to see it" may suggest | A) Only official or licensed guided activities · B) Any public road or trail | A. The ideation wireframe suggested a road drive on the Athirappilly–Vazhachal road, where a wild elephant attacked a bus in 2024. | **B, guided visits first. Riskier options such as a road drive go last, with a risk note and guidelines.** |
| 4. Animals at launch | A) 100 fixed · B) Whatever passes review: aim for 100, launch with at least 60 | B, with a mix of about 30 mammals, 45 birds, 15 reptiles and 10 amphibians. | |
| 5. Keep "Also found in" (countries) | A) Keep · B) Drop | A, because you asked for it. Mary would drop it because it doesn't help anyone go and see the animal. The screens keep it. | |
| 6. Is the GitHub repo public or private? | A) Private · B) Public | Either works. If public, raw IUCN, eBird and Protected Planet files must stay out of the repo. | |
| 7. Smallest screen width to support | A) 1280 px · B) 1366 px | A. The final screens are drawn at 1280 × 720. | |

### What changed since last version

- 4 Dec 2026, second round of owner decisions (section 0). Decisions 1 to 3 are settled. Animals at risk from poaching are shown like every other animal. A "Flag for review" option is added.
- First version. It includes the decisions you gave in chat on 2026-12-04: no scientific names, no hover-only actions, an (i) on the spotting score, Wikipedia for more photos, no safety tips, English only and no kid mode.

### Open questions

- Do Kerala park boundaries exist that we may use, or only park centre points? (A-OQ4)
- Do most birds have yearly Kerala counts, or only an India-wide trend category? (U-OQ1)
- Which animals go on the hidden-places list, and who signs it off? (A-OQ3)

--- Below this line: build details for the coding agent ---

## 0. Owner decisions, second round (4 Dec 2026)

These override the audit recommendations where they differ.

| ID | Decision | Effect |
| --- | --- | --- |
| OD-1 | Close to Nature is non-commercial and open source. | Licence blocker F-1 is cleared for IUCN, eBird and Protected Planet. Raw licensed data still stays out of a public repo (F-2). |
| OD-2 | Animals at risk from poaching are shown like every other animal, at park level. The owner expects visitors to want to learn about and protect these animals, and park-level places are approximate. | F-5 reversed. The hidden-places state is removed. Park level is still the most precise we show for every animal (decision 10). |
| OD-3 | "Ways to see it" can include riskier options, such as a forest road drive. They go last, with a short risk note and a link to the guidelines. People make their own choices. | F-3 changed. Screen S07 shows the road drive last, with a warning icon. |
| OD-4 | Visitors can flag mistakes. A ⋯ menu on each animal has "Flag for review". It opens a form with a reason and a note. Each flag is saved as a row in a spreadsheet (Excel or Google Sheets) and checked. | F-4 partly addressed. New screens S05b, S10 and S18. See section 8. |
| OD-5 | No safety tips (except the risk note in OD-3), English only and no kid mode. | Given earlier the same day. Unchanged. |


## 1. How this audit was run

| Audit | BMAD agent and template | File | Run |
| --- | --- | --- | --- |
| UX | Sally, `bmad-agent-ux-designer`, `ux-audit` | [ux-audit.md](ux-audit.md) | Headless. All 20 wireframes viewed. 45 changes, CH-1 to CH-45. |
| Product | Mary, `bmad-agent-analyst`, `prfaq` (Working Backwards) | [product-audit.md](product-audit.md) | Headless. 18 cited web sources. Metrics M-1 to M-9. |
| Architecture | Winston, `bmad-agent-architect`, `solution-design` | [architecture-audit.md](architecture-audit.md) | Headless. Package versions checked on npm and PyPI on 2026-12-04. IUCN and eBird terms come from search summaries because their sites were blocked from this environment. |

Each specialist ran in its own fresh context, as BMAD recommends. Each file follows the decision-first standard. All three are marked `draft` because the launch-blocking calls above are still open.

## 2. Findings by severity

### Critical: fix before launch

| ID | Finding | Source | Fix in final screens |
| --- | --- | --- | --- |
| F-1 | IUCN, eBird and Protected Planet data are free for non-commercial use only. eBird counts a non-profit that earns revenue as commercial. | Architecture RISK-1 | Decision 1. "Sources and licences" page (S17). |
| F-2 | Raw data from those sources in a public repo counts as redistribution. | Architecture | Raw snapshots live in a private bucket. |
| F-3 | "Forest road drive, Athirappilly to Vazhachal" sends families to a road with recent elephant attacks. | Product | Changed by OD-3: guided visits first, the road drive last with a risk note and guidelines (S07). |
| F-4 | No qualified reviewer is named for about 85 hours of pre-launch review. | Product | Decision 2. Each guide shows "Checked [date]. Reviewed by [name]." |
| F-5 | Park-level places still expose animals in small sanctuaries and animals hunted for trade. | Product, Architecture | Reversed by OD-2: all animals are shown at park level. |

### High

| ID | Finding | Source | Fix |
| --- | --- | --- | --- |
| F-6 | A pin shows one animal's photo and "+37", but it stands for a park. No park name shows at state zoom. | UX UXA-1 | A pin is always a park. The badge shows the total. A map key opens on the first visit (S01). |
| F-7 | Seven parks crowd central Kerala. Pins, badges and labels overlap. | UX UXA-2 | Priority pins plus small dots (section 3). |
| F-8 | "Risk 8/10" on an elephant tile reads as danger to visitors. The Spot and Risk bars point opposite ways. | UX UXA-3, Product | Tiles show words only: "Easy to spot · Endangered" (S02). |
| F-9 | Hover-only cues break keyboard use now and touch later. | UX UXA-5 | Focus and click do everything hover does. Hover only previews. |
| F-10 | The journey starts with a WhatsApp link, which most people open on a phone. | UX UXA-4, Product | "Open this on a computer" page with Copy link (S14). |
| F-11 | One spotting number per animal hides where and when to go. The Nilgiri tahr would show 9/10 while Eravikulam is closed from 1 February to 31 March. | Product | Word first, then number. "Best chance" line with park and months. Later: score per park and month. |
| F-12 | "How often reported" comes mostly from birders' records, so it means different things for mammals, reptiles and frogs. | Product | eBird input for birds only. A reviewer's score for the other groups. |
| F-13 | Wikidata as the species key breaks when species split or merge. | Architecture | Our own `species_id`, with Wikidata as one linked ID. |
| F-14 | Raw sighting records include blurred points, zoo animals and strays. | Architecture | Filters plus a minimum-evidence rule before a park link is published. |
| F-15 | State of India's Birds gives India-wide trends, not yearly Kerala counts. | Architecture, Product | The trend sentence says whose trend it is. The chart appears only with real counts (S08, S09). |
| F-16 | India restricts about 900 protected areas in Protected Planet, and public data is mostly points. | Architecture | Open question A-OQ4. The MVP needs only park centre points. |

### Medium

| ID | Finding | Source | Fix |
| --- | --- | --- | --- |
| F-17 | Expand map gains nothing at state zoom. Kerala is the same size in w18 as in w01. | UX UXA-6 | Dropped. Fixed 50/50 split, with a maximum map width of 760 px. |
| F-18 | The list quietly filters by map area. | UX | Scope line plus chip: "31 animals at Thattekad" with "Thattekad ✕" (S03). |
| F-19 | The location prompt says it will "centre the map", which contradicts decision 11. | UX | Non-blocking card: "See which parks are near you?" (S01). |
| F-20 | The trend chart says "Index 2021=100" and has no axis labels. | UX | Plain sentence first, then a labelled chart (S09). |
| F-21 | About 12 edge states are missing. | UX | No results, missing photo, loading, error, unknown link, phone visitor (S12, S14, S15). |
| F-22 | The next import would overwrite reviewers' fixes. | Architecture | Human corrections live in `data/curated/` in Git and win over imports. |
| F-23 | Scores have no method version and no quality gate. | Architecture | Each score stores its method version. CI checks run before review. |
| F-24 | "Notify me" outside Kerala needs an email list and privacy work. | UX | Dropped for the MVP. |
| F-25 | Anjali's quote, "my kids ask what animal that is", describes naming an animal you are looking at. Seek and Merlin already do that. | Product | Personas reframed around planning where and when to go. |

All other findings, with evidence, are in the three audit files.

## 3. How the crowded map centre is solved

The pattern is priority pins plus small dots. Google Maps and Airbnb use versions of it. It keeps every park on its real location and never hides a park inside a number.

1. Rank the parks in view. The open animal's parks come first, then the selected park, then the parks with the most animals in the current filter.
2. Place full 36 px photo pins in rank order. If a pin would overlap one already placed, draw that park as a 12 px dot.
3. Dots are real buttons. Each has a 32 px click area and the park's name for screen readers. Clicking one zooms to the park and selects it.
4. Zooming in turns dots into pins as space opens up. At the default Kerala view, expect about 9 pins and 7 dots.
5. Labels appear on select, focus or hover, and always at park zoom. They flip left or right so they never cover a pin.

Rejected: number clusters, because you can't see which park is where until you zoom in, and spiderfy, which needs an extra click and fails on touch.

## 4. Final design decisions applied to the screens

These are applied in [docs/design/](../../design/README.md) and on the Miro board ("Final" chapter). Ideation numbers are in brackets.

| Topic | Final choice | Changed from ideation? |
| --- | --- | --- |
| Home layout (1) | Map left 50%, animal list right as a card grid | Same |
| Map share (13) | Fixed 50/50. No Expand map. | Changed: option D dropped |
| Crowded parks (2) | Park pins with the total count, plus small dots | Refined |
| Marker (3) | Round photo pin, pointer at the bottom. A pin is always a park. | Refined |
| Sidebar (4) | 240 px compact list with names, plus a visible "Close ✕" | Same |
| Scores (5) | Tiles show words. The panel shows word, number, bar and (i). | Changed |
| Spotting copy | Word first, "Best chance" line, (i) saying it is an estimate | New |
| Scientific names | Removed. The name links to Wikipedia. | Changed (owner) |
| Photos | One photo, credit line, "More photos on Wikipedia" | Changed (owner) |
| No trend data (9) | "No trend yet" with a plain sentence | Refined |
| First view (11) | All of Kerala. Location only sorts parks by distance. | Refined |
| Animals at risk of poaching (10) | Shown like every other animal, at park level (OD-2) | Same as ideation |
| Ways to see it | Guided visits first. Riskier options last, with a risk note and guidelines (OD-3). | New |
| Phone visitors | "Open this on a computer" page with Copy link | New |
| Trust | Sources, "Checked" dates, photo credits, map credit and "Flag for review" in a ⋯ menu (OD-4) | New |
| Return visits | "You looked at" row | New |

## 5. Recommended architecture (summary)

From [architecture-audit.md](architecture-audit.md), AD-1 to AD-10. All of it is still proposed until the architecture spine is written.

- **Site:** static pages built with Astro. One Preact component runs the map, the list and the panel. No server and no runtime database.
- **Map:** MapLibre GL JS with a self-hosted grey base map (a Protomaps extract for Kerala) on the CDN. Credit "© OpenStreetMap contributors, Protomaps".
- **Data in three layers:** raw snapshots that nobody edits (in a private bucket), curated corrections and texts in Git, and published JSON per region.
- **Pipeline:** Python, with DuckDB for counting records and a SQLite build database that is rebuilt on every run. One import script per source.
- **Refresh:** scheduled CI jobs run checks, then open a pull request with a changes-only report. A reviewer approves it, the merge deploys it, and a revert rolls it back.
- **Images:** one Wikimedia Commons photo per animal in three sizes (128, 480 and 1200 px) as WebP, with the credit stored.
- **URLs:** `/in/kerala/` and `/in/kerala/great-hornbill/#trend`. `/food/<slug>/` and `/animals/<slug>/` are reserved for later.
- **Performance:** about 1.3 MB gzipped on first view. The build fails if the largest content takes more than 2 seconds to appear (Lighthouse LCP).

## 6. MVP success measures (proposed)

From [product-audit.md](product-audit.md), M-1 to M-9. Examples:

- 8 of 10 test users plan a park and a month for an animal in 3 minutes or less.
- At least 98% of audited values match their source.
- Track these events, with no location stored: animal opened, How to spot viewed, Show on map, park link clicked, mistake reported.

## 8. How "Flag for review" works (proposed)

1. Each animal panel has a ⋯ menu with "Copy link", "Flag for review" and "View sources" (S05b).
2. "Flag for review" opens a form (S10) with:
   - a reason: a fact or number is wrong, the map shows the wrong place, the photo is wrong, How to spot needs changes, or something else;
   - a note;
   - an optional email for a reply.
3. On Send, the site adds the animal, the section, the page link and the data version, then shows "Thanks. We got your note." (S18).
4. Storage: the static site posts the form to a small endpoint, such as a Google Apps Script web app or a serverless function. The endpoint adds one row to a Google Sheet, which can be downloaded as Excel. Columns: time, animal, section, reason, note, email, page link, data version, status.
5. Spam protection: a hidden honeypot field and a limit of 5 flags per visitor per hour. No account is needed.
6. Privacy: the email is optional. It is deleted once the flag is closed.
7. Each fixed flag becomes a change to the curated data in Git, so the history shows why a value changed.

## 7. What happens next

1. You settle decisions 4 to 7 above.
2. John (PM) writes the PRD from this report and the final screens, using the `prd` template.
3. Sally writes the UX spec (`ux-system`) from [docs/design/](../../design/README.md).
4. Winston writes the architecture spine (`arch-spine`) from [architecture-audit.md](architecture-audit.md).
5. Sofia slices epics and stories.
