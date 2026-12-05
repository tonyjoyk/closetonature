# Decision log

Every decision the owner or the coordinator has made, newest first, with the document that holds the full reasoning. Add a row whenever a decision is made, and record it in the relevant decision-first doc too (see `CLAUDE.md`, "Keeping the docs alive").

Related: [feature-map.md](feature-map.md) (where each feature lives) and [learnings.md](learnings.md) (what went wrong and what we do now).

How to read it:

- **Date:** the date the document gives. "Undated" means the document gives none.
- **Who:** the owner, the owner by delegation ("go ahead if the plan is clear"), or the coordinator, who runs the build agents.
- **Recorded in:** the document and the section where the full options and reasons are. If a row and its document disagree, the document wins; fix the row.
- Each row has the shape of the architect's decision record in short: the decision, who made it, the main driver, and a link. Nothing here is guessed. A blank "Owner's call" in the source is not a decision and is listed under "Still open".

## Decided

| Date | Decision | Who | Why | Recorded in |
| --- | --- | --- | --- | --- |
| 5 Dec 2026 | A tall photo in the animal panel is shown whole over a soft, blurred copy of itself, not on a grey box. | Coordinator | The grey box looked like a loading error; cropping cut off heads. No extra file is fetched. | `src/components/panel/panel.css`, [feature map](feature-map.md) |
| 5 Dec 2026 | Sighting counts for the "More to spot" animals are fetched only for the parks each record lists. | Coordinator | Counting all 17 parks for 74 animals took over an hour and met rate limits; the other parks were already counted when the animals were chosen. | `scripts/fetch/gbif.mjs` (`--listed-parks`) |
| 5 Dec 2026 | "More to spot" as built: every tile is in the server HTML and the light ones are painted only as they near the view; the two parts merge under any group, sort, search or park, featured first on ties; kind chips for reptiles and amphibians, not kept in the address; a light page shows only its sections, with the risk card alone; a light animal may have no park and then says so in words. | Coordinator (M4 build agent) | Keeps the first view and the no-script page as they were, and never shows an empty section. | [more-animals README](research/2026-12-05-more-animals/README.md), section 7 |
| 5 Dec 2026 | The photo rule applies to both tiers: an animal with no photo is left out of the published data and listed in `version.json`. | Coordinator (M4 build agent) | The owner's photo decision, applied in one place in the build. | [more-animals README](research/2026-12-05-more-animals/README.md), section 7 |
| 5 Dec 2026 | The larger animal list gives extra room to snakes and frogs: at least 12 of each, with no per-family cap for them. | Owner | People who go herping want variety in snakes and frogs. | [more-animals README](research/2026-12-05-more-animals/README.md), section 2, Herping |
| 5 Dec 2026 | The animal list grows from 40 to about 110 in three tiers (roaming, featured, more to spot); the first view stays the 40 featured animals. | Owner (asked for a larger list; delegated the plan) | More to discover without overloading the first view. | [more-animals README](research/2026-12-05-more-animals/README.md), Decisions needed |
| 5 Dec 2026 | Every animal shown has one credited photo; an animal with no usable photo is not shown. | Owner | A photo is available with credit for nearly every species. | [more-animals README](research/2026-12-05-more-animals/README.md), section 4 |
| 5 Dec 2026 | A hover preview on the map ends when the pointer leaves the tile; keyboard focus and an open animal still highlight. | Owner | A highlight that stays behind looks like a bug. | [learnings.md](learnings.md), Design and usability |
| 5 Dec 2026 | Goa is built beside Kerala in `states/goa/`, data and tiles first; the app becomes multi-state after the Kerala demo passes its final review. | Owner (asked for Goa); coordinator (order) | Keeps the live demo safe while cheaper agents reuse the Kerala pattern. | [states/goa/README.md](../states/goa/README.md) |
| 5 Dec 2026 | The demo is hosted by making this repository public and using GitHub Pages. | Owner | Matches the non-commercial call (OD-1) and costs nothing. | [review.md](research/2026-12-05-launch-review/review.md), Decisions needed, 1 |
| 5 Dec 2026 | The Kerala outline from GADM is replaced and removed from Git history with a forced push before the repo goes public. | Owner | GADM does not allow redistribution, and a public repo and its history redistribute it. | [review.md](research/2026-12-05-launch-review/review.md), Decisions needed, 2 |
| 5 Dec 2026 | The licence is MIT for code and CC BY 4.0 for our text, data and art. | Owner | Short, common, and fits the map and photo licences. | [review.md](research/2026-12-05-launch-review/review.md), Decisions needed, 3 |
| 5 Dec 2026 | Facts written by a model are shown, each marked "Draft, not checked yet", and the site stays out of search engines until they are checked. | Owner | Hiding them leaves an empty site; waiting for a human check stops the demo. | [review.md](research/2026-12-05-launch-review/review.md), Decisions needed, 4 |
| 5 Dec 2026 | Phone visitors get a note on top of a readable animal page, with no map. | Owner | A demo link is opened on a phone first. It widens "desktop only" a little. | [review.md](research/2026-12-05-launch-review/review.md), Decisions needed, 5 |
| 5 Dec 2026 | The final screens are approved with seven changes (LR-S4 to LR-S8, LR-S15, LR-S17). | Owner | Each change fixes a small real problem. | [review.md](research/2026-12-05-launch-review/review.md), Decisions needed, 6 |
| 5 Dec 2026 | The look is Contour V1: paper UI, one blue accent, the coloured relief map. | Owner | The owner leaned to V1 and the characters assume it. It lifts the black-and-white lock for the map and one accent. | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Decisions needed, 1; [CLAUDE.md](../CLAUDE.md), scope locks |
| 5 Dec 2026 | The demo has 40 animals. | Owner | Enough to browse and plan with, small enough to audit twice. | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Decisions needed, 2 |
| 5 Dec 2026 | Roaming animals are on in natural colour with a Pause button, only for species whose art passed review. If the art or tests are not ready at the freeze, the switch falls back to `?animals=on`. | Owner | It falls back on its own if the art or tests are not ready by the freeze. | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Decisions needed, 3 |
| 5 Dec 2026 | Flags are saved in a Google Sheet through an Apps Script the owner pastes once, with a pre-filled GitHub issue as the fallback. | Owner | It is what OD-4 describes, and the fallback works until the Sheet exists. | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Decisions needed, 4 |
| 5 Dec 2026 | No guides (Thavala, Kaaka, Aana) and no logo in the demo. The header shows a wordmark only. | Owner | The old sketches were judged low quality and the new ones are not drawn. | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Decisions needed, 5; [DESIGN.md](../DESIGN.md), section 8 |
| 5 Dec 2026 | The build sandbox may reach the Wikimedia and GBIF hosts. | Owner | The fetch script can then be tested for real before it runs in public. | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Decisions needed, 6 |
| 5 Dec 2026 | No BMAD documents before the demo beyond the build plan and `DESIGN.md`. The PRD, UX spec and architecture are written from the demo. | Owner | A PRD now would restate decisions the demo is about to settle. | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Decisions needed, 7, and section 8 |
| 5 Dec 2026 | The evidence ladder (four tiers of proof) decides each animal-to-park link. | Owner | It confirmed 29 links from named sources and never uses blurred records. | [species-locations](research/2026-12-05-species-locations/README.md), Decisions needed, 1 |
| 5 Dec 2026 | Every park link is shown with an honest label: confirmed with its source, "Probably here, not yet confirmed", or "Park not confirmed yet". | Owner | Visitors still learn where to go, and the words do not overclaim. | [species-locations](research/2026-12-05-species-locations/README.md), Decisions needed, 2 |
| 5 Dec 2026 | Idukki Wildlife Sanctuary is added as a 17th park, so the purple frog stays with an honest note. | Owner | The purple frog had no park. A scope change to weigh later. | [species-locations](research/2026-12-05-species-locations/README.md), Decisions needed, 3 |
| 5 Dec 2026 | The parks that the evidence adds are added to the curated lists: tiger and leopard at Eravikulam and Vazhachal, smooth-coated otter at Parambikulam. | Owner | Each rests on a top-tier source. | [species-locations](research/2026-12-05-species-locations/README.md), Decisions needed, 4 |
| 5 Dec 2026 | Characters are drawn in the style of the owner's earlier project, made a little cuter. | Owner | The current characters were judged low quality. | [plan.md](research/2026-12-05-character-study/plan.md), Context, Owner decisions |
| 5 Dec 2026 | Eight species roam the map: Asian elephant, Nilgiri tahr, lion-tailed macaque, great hornbill, Malabar giant squirrel, gaur, Indian peafowl and purple frog. | Owner | Small animals that roam near the parks where they really live. | [plan.md](research/2026-12-05-character-study/plan.md), Context, Owner decisions; [CLAUDE.md](../CLAUDE.md), scope locks |
| 5 Dec 2026 | The guides Thavala, Kaaka and Aana are kept and redrawn later. Kaaka stays the logo. | Owner | Keeps the guide characters. They are not in the demo (see the guides row above). | [plan.md](research/2026-12-05-character-study/plan.md), Context, Owner decisions |
| 5 Dec 2026 | Sample character screens are drawn on the V1 Full relief base map. | Owner | No reason recorded. | [plan.md](research/2026-12-05-character-study/plan.md), Context, Owner decisions |
| 5 Dec 2026 | The most capable model is used for the engine, the character art and the independent art review. | Owner | Taste and hard reasoning set the quality ceiling there. | [fable-plan.md](research/2026-12-05-character-study/fable-plan.md), Decisions needed, 1 |
| 5 Dec 2026 | Character art is stored as data (outlines and bones in JSON), not as drawing code. | Owner | A designer can redraw any animal later and the engine animates it. | [fable-plan.md](research/2026-12-05-character-study/fable-plan.md), Decisions needed, 2 |
| 5 Dec 2026 | Each character gets at most 3 review rounds, then remaining issues go to the owner. | Owner | Bounds the loop. | [fable-plan.md](research/2026-12-05-character-study/fable-plan.md), Decisions needed, 3 |
| 5 Dec 2026 | No pose-tweaking page for now. It is built only if tuning poses becomes the bottleneck. | Owner | Not needed unless tuning poses becomes the bottleneck. | [fable-plan.md](research/2026-12-05-character-study/fable-plan.md), Decisions needed, 4 |
| 5 Dec 2026 | The list grows to about 100 animals. | Owner (delegated) | Enough variety in every group, still small enough to audit. Planned, not built. | [more-animals](research/2026-12-05-more-animals/README.md), Decisions needed, 1 |
| 5 Dec 2026 | The first view stays the 40 featured animals, with "More to spot" below. | Owner (delegated) | The first view does not change, and more is one scroll away. | [more-animals](research/2026-12-05-more-animals/README.md), Decisions needed, 2 |
| 5 Dec 2026 | A light card holds a photo, name, group, risk, parks and one "look for" line. A card can be promoted to a full guide later. | Owner (delegated) | Sixty thin full guides would lower trust. | [more-animals](research/2026-12-05-more-animals/README.md), Decisions needed, 3 |
| 5 Dec 2026 | An animal with no usable photo is not shown until it has one. | Owner | The owner asked for a photo on everything. | [more-animals](research/2026-12-05-more-animals/README.md), Decisions needed, 4 |
| 5 Dec 2026 | Goa is built in `states/goa/` beside the Kerala demo in steps G1 to G8. Making the app multi-state (G6) waits until the Kerala demo is final. | Owner (the plan is the owner's request) | Nothing in the live Kerala site changes until Goa is ready. | [states/goa/README.md](../states/goa/README.md), Plan |
| 5 Dec 2026 | The gap between a roaming animal and the UI at state zoom is 12 px, which gives about 4 roamers at zoom 7. | Coordinator | A tuning default the owner can change. | [roam README](design/characters/roam/README.md), Tuning defaults |
| 5 Dec 2026 | A roamer's home ring may sit beside another park's pin, and the keep-out boxes still apply. The species order per park comes from the demo data. The open outline replaces the interim Natural Earth file. | Coordinator | Tuning defaults the owner can change. | [roam README](design/characters/roam/README.md), Tuning defaults |
| 5 Dec 2026 | GBIF evidence is applied only to parks an author listed. Other parks go to a report as suggestions for a person. | Coordinator | An automatic step must not widen the data. | [integration.md](research/2026-12-05-launch-review/reports/integration.md), What T12 changed |
| 5 Dec 2026 | Threatened animals stay findable at park level, so the purple frog is not dropped. An interim "Park not confirmed yet" rule was used, and the evidence ladder then replaced it. | Owner (direction relayed by the coordinator) | Threatened animals must stay findable at park level. | [handoff-to-integration.md](research/2026-12-05-launch-review/reports/handoff-to-integration.md), Purple frog |
| 4 Dec 2026 | The site is non-commercial and open source: no ads, bookings or paid features. | Owner | IUCN, eBird and Protected Planet data are free only for non-commercial use. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), OD-1 and Decisions needed, 1 |
| 4 Dec 2026 | Animals at risk from poaching are shown like every other animal, at park level. | Owner | Visitors will want to learn about and protect them, and park-level places are approximate. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), OD-2 |
| 4 Dec 2026 | "Ways to see it" may include riskier options such as a forest road drive. They go last, with a short risk note and a link to guidelines. | Owner | People make their own choices. Guided visits come first. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), OD-3 and Decisions needed, 3 |
| 4 Dec 2026 | Visitors flag mistakes through "Flag for review". Each flag is saved as a spreadsheet row and checked. This stands in for a named reviewer. | Owner | Chosen instead of a named reviewer. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), OD-4 and Decisions needed, 2 |
| 4 Dec 2026 | No safety tips (except the risk note), English only and no kid mode. | Owner | Given earlier the same day; the main product must be simple enough for families. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), OD-5; [product-audit.md](research/2026-12-04-mvp-audit/product-audit.md), D-7 to D-9 |
| 4 Dec 2026 | Scientific names are not shown. The common name links to Wikipedia. | Owner | No reason recorded. | [product-audit.md](research/2026-12-04-mvp-audit/product-audit.md), D-1; [CLAUDE.md](../CLAUDE.md), scope locks |
| 4 Dec 2026 | One photo per animal, plus a "More photos on Wikipedia" link. | Owner | No reason recorded. | [product-audit.md](research/2026-12-04-mvp-audit/product-audit.md), D-2; [CLAUDE.md](../CLAUDE.md), scope locks |
| 4 Dec 2026 | Nothing works only on hover. Everything works by tap and keyboard. Mobile and tablet come later. | Owner | Mobile and tablet come later. | [product-audit.md](research/2026-12-04-mvp-audit/product-audit.md), D-3 |
| 4 Dec 2026 | "Chance of spotting" carries an (i) saying it is an estimate from past sightings, not a promise. | Owner | Without it a parent reads the number as a promise. | [product-audit.md](research/2026-12-04-mvp-audit/product-audit.md), D-4 |
| 4 Dec 2026 | The site feels calm and interesting to browse. | Owner | No reason recorded. | [product-audit.md](research/2026-12-04-mvp-audit/product-audit.md), D-5 |
| 4 Dec 2026 | Copy is plain and human: short complete sentences, everyday words, no em dashes, Indian spelling. | Owner | No reason recorded. | [product-audit.md](research/2026-12-04-mvp-audit/product-audit.md), D-6; enforced by `scripts/check/copy-lint.mjs` |
| Undated | The deploy workflow runs only when started by hand. | Coordinator* | Work-in-progress commits on `main` must not publish. | [learnings.md](learnings.md), Working with many agents; `.github/workflows/deploy.yml` (header comment) |
| Undated | Map tile bounds are Kerala's box plus 0.5 degrees north and south and 1.2 degrees east and west, wider than the 0.5 degrees all round the plan asked for. | Coordinator* | The whole state then fits a 640 by 668 pane with `maxBounds` set to these bounds. | [scripts/tiles/README.md](../scripts/tiles/README.md), What is built |
| Undated | The MVP is Kerala only, and covers mammals, birds, reptiles and amphibians only. | Owner | A scope lock; widen only on the owner's decision. | [CLAUDE.md](../CLAUDE.md), scope locks |
| Undated | Data correctness and usability come first. Data must be easy to source, populate and refresh over time. | Owner | A scope lock. | [CLAUDE.md](../CLAUDE.md), scope locks |

\* The document does not name who decided. It is treated as a coordinator call, as the owner described it.

## Still open

Decisions whose "Owner's call" is blank, and open questions the documents still carry. Ask the owner; do not assume.

### Blank Owner's call

| Decision | Options in short | Status | Recorded in |
| --- | --- | --- | --- |
| Risk for 7 new animals with no status on Wikidata (audit M5, D1) | Leave blank, fill from the Red List by hand, or hold the records back | Not asked. Built with the status iNaturalist shows, labelled as not compared with the Red List. | [audit-m5](research/2026-12-05-more-animals/audit-m5.md), Decisions needed |
| Name of the muntjac (audit M5, D2) | "Northern red muntjac", "Barking deer" or "Malabar red muntjac" | Not asked. Built as "Barking deer". | [audit-m5](research/2026-12-05-more-animals/audit-m5.md), Decisions needed |
| Kind word for the black coral snake (audit M5, D4) | Keep "cobra or krait", widen the word, or "other snake" | Not asked. Built as "coral snake" for this record. | [audit-m5](research/2026-12-05-more-animals/audit-m5.md), Decisions needed |
| Animals at launch | 100 fixed, or whatever passes review (aim for 100, launch with at least 60) | Blank. The demo has 40 and a plan for about 100 exists. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), Decisions needed, 4 |
| Keep "Also found in" (other countries) | Keep or drop | Blank. The screens keep it. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), Decisions needed, 5; [design/README.md](design/README.md), Decisions needed, 2 |
| Repository public or private | Private or public | Blank in the audit; answered by the launch review (public, 5 Dec). | [mvp-audit](research/2026-12-04-mvp-audit/README.md), Decisions needed, 6 |
| Smallest screen width to support | 1280 px or 1366 px | Blank. The tests run at 1280 by 720. | [mvp-audit](research/2026-12-04-mvp-audit/README.md), Decisions needed, 7 |
| Approve the final screens | Approve, or approve with changes | Blank here; answered by the launch review (approved with seven changes, 5 Dec). | [design/README.md](design/README.md), Decisions needed, 1 |
| Colour for characters | Natural colour, or greyscale | Blank here; the build plan chose natural colour (5 Dec). | [character-study](research/2026-12-05-character-study/README.md), Decisions needed, 1 |
| "One character per screen" rule | Guides only, with roamers on their own budget, or one in total | Blank | [character-study](research/2026-12-05-character-study/README.md), Decisions needed, 2 |
| A character in the animal panel header | Allow a small one beside the name, or none | Blank | [character-study](research/2026-12-05-character-study/README.md), Decisions needed, 3 |
| Kaaka as the logo | A simplified two-tone mark, or the full shaded drawing | Blank. No logo in the demo. | [character-study](research/2026-12-05-character-study/README.md), Decisions needed, 4 |
| Engine for roamers | Code-drawn rigs, Rive, Lottie, Spine or SVG | Blank. The repo uses code-drawn rigs. | [adr-character-engine.md](research/2026-12-05-character-study/adr-character-engine.md), Decisions needed, 1 |
| Engine for guides in production | Rive, code-drawn, or SVG | Blank | [adr-character-engine.md](research/2026-12-05-character-study/adr-character-engine.md), Decisions needed, 2 |
| Draw layer for roamers | One Canvas 2D overlay, PixiJS, a MapLibre custom layer, or deck.gl | Blank. The repo uses one Canvas 2D overlay. | [adr-character-engine.md](research/2026-12-05-character-study/adr-character-engine.md), Decisions needed, 3 |
| Reuse of the owner's earlier project code | Copy files with a source header, or share a package | Blank | [adr-character-engine.md](research/2026-12-05-character-study/adr-character-engine.md), Decisions needed, 4 |
| The 13 ideation decisions | Home layout, markers, scores and more | Blank. Superseded for screens by the audit and `docs/design/`. | [ideation/README.md](ideation/README.md), Decisions needed |

### Future versions

Thirty decisions for the weekly nature digest and for Goa, all with a blank Owner's call. They are not listed here row by row. See [_bmad-output/future/README.md](../_bmad-output/future/README.md), "Decisions waiting for you".

### Open questions

Questions that later work answered (the forced push, host access for the fetch scripts, pin contrast on the real tiles) are left out. A "Yes" in the Owner column means the document names the owner as the one to answer.

| ID | Question | Owner to answer | Recorded in |
| --- | --- | --- | --- |
| OQ-L1 | May the code copied from the owner's earlier project ship under the project licence? | Yes | [review.md](research/2026-12-05-launch-review/review.md), Open questions |
| OQ-L2 | Is the Miro board linked in the README safe to show publicly? | Yes | [review.md](research/2026-12-05-launch-review/review.md), Open questions |
| OQ-L3 | Who checks facts after the demo, and how is a check recorded? | Yes | [review.md](research/2026-12-05-launch-review/review.md), Open questions |
| OQ-P2 | Which is the slowest laptop to test roamers on? | Yes | [build-plan.md](research/2026-12-05-launch-review/build-plan.md), Risks and open questions |
| OQ-D3 | May the wordmark stand alone until a logo is drawn? | Yes | [DESIGN.md](../DESIGN.md), section 9 |
| OQ-1 to OQ-5 | Roamers on the phone page; purple frog only in monsoon months; light that follows the time of day; two of one species at a park; who sets each park's most iconic species | Not stated | [character-study](research/2026-12-05-character-study/README.md), Open questions |
| OQ-1 (species) | Can the owner arrange access to the Kerala Forest Department site, IUCN Red List, eBird and the other blocked hosts? | Yes | [species-locations](research/2026-12-05-species-locations/README.md), Open questions |
| OQ-2 (species) | The Vazhachal 2026 survey lists the Malabar grey hornbill as Least Concern; our file says Vulnerable. Which is current? | Not stated | [species-locations](research/2026-12-05-species-locations/README.md), Open questions |
| OQ-3 (species) | Should a park link carry its own status, separate from the animal's? | Not stated | [species-locations](research/2026-12-05-species-locations/README.md), Open questions |
| OQ-1 (more animals) | Should "More to spot" animals ever roam the map? | Not stated | [more-animals](research/2026-12-05-more-animals/README.md), Open questions |
| OQ-1 (model plan) | Should the guides also get the full art treatment now, or after the roamers are approved? | Not stated | [fable-plan.md](research/2026-12-05-character-study/fable-plan.md), Open questions |
| OQ-A4 | Who edits the Rive guides, and on which Rive plan? | Not stated | [adr-character-engine.md](research/2026-12-05-character-study/adr-character-engine.md), Open questions |
