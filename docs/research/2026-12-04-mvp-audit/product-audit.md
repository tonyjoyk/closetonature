---
title: "Close to Nature: MVP product audit (Working Backwards)"
template: prfaq
label: "PRFAQ (Working Backwards)"
version: 1.3.0
status: draft
created: 2026-12-04
updated: 2026-12-04
author: "Mary (bmad-agent-analyst), headless run"
sources:
  - CLAUDE.md
  - docs/standards/decision-first-docs.md
  - docs/ideation/README.md
  - docs/ideation/wireframes/previews/w01_home_a.png
  - docs/ideation/wireframes/previews/w09_detail_unrolled.png
  - docs/ideation/wireframes/previews/w13_states.png
  - docs/ideation/wireframes/previews/w15_personas.png
  - docs/ideation/wireframes/previews/w17_spotting.png
  - docs/ideation/tools/screens1.py
  - docs/ideation/tools/screens2.py
  - Owner's problem statement (passed in by the coordinator, 2026-12-04)
  - Owner's decisions D-1 to D-9 (passed in by the coordinator, 2026-12-04)
  - Web research, 2026-12-04 (see "Sources" at the end)
---

# Close to Nature: MVP product audit (Working Backwards)

## For decision

A stress test of the Kerala MVP from the customer's side. It asks you to settle four ideation decisions and two new ones before the PRD.

### Summary

- **What:** The idea holds up. No site answers "which animal, at which Kerala park, in which month, with what honest odds, and how to see it". The spotting score, the "Ways to see it" content and review capacity need fixing first.
- **For whom:** Rahul (trip planner) fits best. Anjali (parent) fits for planning a weekend outing, not for "what is that animal?" (Seek and Merlin answer that on her phone).
- **Why now:** The final black-and-white screens and the PRD lock these choices.
- **Scope:** Kerala; 4 animal groups; desktop first, tap and keyboard friendly; about 100 curated species; park-level places; English only.
- **Biggest risk:** Trust. One unsafe suggestion, a "9/10" animal nobody sees, or a rare animal's home exposed undoes the product. A qualified reviewer is the real bottleneck, not code.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 6. Library size | A) ~1,000 · B) curated 100 (25/40/20/15) · C) curated, 60 at launch growing to 100, mix ~30/45/15/10 | C: publish only what a reviewer has passed; favour animals families can really see (V-6) | |
| 8. Spotting score | A) one number per animal · B) same 4 inputs, scored per park and season, word first ("Fairly easy"), number second · C) reviewer's word only | B, checked against a naturalist's ranking before launch (V-8) | |
| 10. Map precision | A) park level for all · B) park level, plus hidden places for animals at poaching risk | B (V-10) | |
| 12. Writing How to spot | A) hand-written · B) AI draft + human review · C) B with a named naturalist, cited sources and a checklist | C. No review, no publish (V-12) | |
| N1. Phone visitors (shared links) | A) "Use a laptop" notice · B) desktop design plus a read-only animal page on phones | A for MVP is fine if the notice offers "email me this link". B once tap support lands (R-5) | |
| N3. Fields to drop | A) keep all · B) drop the 5-year trend chart and "Also found in (countries)" | B: thin data, and neither helps anyone go and see the animal (S-1) | |

### What changed since last version

- First version. Includes the owner's decisions of 2026-12-04: no scientific names on screen, no safety tips, English only, no kid mode, tap and keyboard for everything (D-1 to D-9).

### Open questions

- Who is the qualified reviewer, and how many hours a month can they give? (OQ-A1)
- Will the site ever earn money? IUCN data is free only for non-commercial use. (OQ-A2)
- With no safety tips, may "Ways to see it" list only official, guided activities? (OQ-A6)

--- Below this line: build details for the coding agent ---

Kind of concept: a free, public, consumer website. `[ASSUMPTION: non-commercial hobby or community project with no revenue in the MVP; nobody said so.]` Stakes read as "public launch": wrong location or activity advice can hurt people or animals.

### Owner's decisions in force (2026-12-04)

| ID | Decision |
| --- | --- |
| D-1 | Scientific names are not shown. The common name links to Wikipedia. |
| D-2 | One photo per animal, plus a "More photos on Wikipedia" link. |
| D-3 | No hover-only interactions. Everything works by tap and keyboard; mobile and tablet come later. |
| D-4 | Chance of spotting has an (i) saying it is an estimate from past sightings, not a promise. |
| D-5 | The site feels calm and interesting to browse. |
| D-6 | All copy is plain and human: short complete sentences, everyday words, no em dashes, British/Indian spelling. |
| D-7 | No safety tips for snakes or elephants in the MVP (closes ideation OQ-1). |
| D-8 | English only in the MVP (closes ideation OQ-2). |
| D-9 | No separate kid mode. The main product must be simple enough for families (closes ideation OQ-3). |

## Press release

### Close to Nature shows Kerala families and wildlife travellers where to see animals, and how

**Pick an animal. See which Kerala parks it lives in, how likely you are to see it, and the best month and time to go. Every fact shows where it came from.**

KOCHI, [launch date]. Close to Nature is a free website for people in Kerala, and people travelling there, who love animals but don't know which ones live nearby or how to see them. It covers about 100 mammals, birds, reptiles and frogs, each placed on a map of the parks and sanctuaries where they live.

Today a parent who wants to show their children a hornbill has to piece it together from travel blogs, a park's booking page and a birder's checklist full of jargon. Most give up, or drive three hours and see nothing. Trip planners face the same mess on a bigger scale. They know an animal lives in Kerala, but not where their best chance is, or in which month.

Close to Nature puts it in one place. Choose an animal and you see the parks where it lives, your chance of seeing it at each park in each season, and a short guide to spotting it: the best time, what to look and listen for, what to bring, and which official walks or safaris to join. Every number links to its source and the date we last checked it.

"We wanted people to know the animals around them well enough to go and meet them, without promising what nature can't promise," said [owner name], founder of Close to Nature. "So we show our working, we tell you when the odds are low, and we keep the homes of threatened animals off the map."

On a laptop, the left half of the screen is a map of Kerala and the right half is a list of animals, easiest to see first. Select an animal and its parks light up on the map. Open it to read its page: one photo, how threatened it is, your chance of seeing it, and how to spot it.

"We picked Thattekad on Thursday night because it said hornbills were fairly easy there on December mornings," said a parent from Kochi. "We didn't see the big one, but we saw three grey hornbills, and my daughter still talks about them." `[ASSUMPTION: illustrative quote, no real user yet.]`

Close to Nature is free at [web address]. Open it on a laptop, share your location or choose "Skip, show Kerala", and pick an animal.

## Customer FAQ

**CF-1. My kids ask "what animal is that?" and I can't answer. Doesn't my phone already do this?**
Yes, and better than we will. Seek by iNaturalist and Merlin Bird ID name an animal from a photo or sound, on the spot ([Seek](https://inaturalist.org/pages/seek_app); [Merlin India](https://merlin.allaboutbirds.org/help-expand-merlin-in-india/)). Close to Nature is for the step before: deciding where and when to go so there is something to see. Gap: the problem statement and Anjali's quote mix naming an animal with finding one. The product only helps with finding. **Accepted trade-off**: say so in the copy; don't build identification.

**CF-2. You say "Spot 8/10". If I drive three hours with two kids and see nothing, what was that number?**
It is our estimate of how often visitors to that park, in that season, have seen the animal. It is not a promise (D-4). Today the wireframes show one number per animal, which a parent will read as "8 trips in 10". Gap: **launch blocker**. The score must name the park and the season, lead with a word ("Fairly easy"), and carry the (i) note (V-8, A-8).

**CF-3. Is it safe to go where you send me?**
The MVP gives no safety tips (D-7). So the only safe answer is to send people only to official activities run by the Forest Department or licensed guides, who know the risks. The current example suggests a "Forest road drive, Athirappilly to Vazhachal, early morning". That is the Chalakudy to Malakkappara road, where a wild elephant attacked a bus and chased tourists in 2024 ([Deccan Chronicle](https://www.deccanchronicle.com/southern-states/kerala/human-wildlife-conflict-escalates-in-keralas-forest-regions-1881014)). Kerala recorded 67 deaths from animal attacks in 2024 to 2025, 19 of them from elephants and 34 from snakebite ([Onmanorama, 2026](https://www.onmanorama.com/news/kerala/2026/02/09/kerala-human-wildlife-conflict-forest-department.html)). Gap: **launch blocker**. Remove self-guided routes from "Ways to see it" and add the content rule in R-3 (OQ-A6).

**CF-4. How do I know your facts are right? Who wrote this?**
Every value keeps its source and retrieval date (ideation README, section 3), but the screens don't show it yet, and nobody is named as reviewer. The owner says they are not an expert. Gap: **launch blocker**. Name a reviewer, show "Source · checked [date] · reviewed by [name]", and add "Spotted a mistake? Tell us." (V-12, S-5).

**CF-5. The park might be shut when I go.**
Yes. Eravikulam, the main place to see Nilgiri tahr, closes every year from 1 February to 31 March for calving ([Onmanorama, 2025](https://www.onmanorama.com/travel/kerala/2025/03/25/munnar-eravikulam-national-park-reopening-date.html)). The home wireframe shows tahr at "Spot 9/10" with no season. Gap: known yearly closures in the score and a "Check the park is open" link are a **launch blocker**; live opening status is a **fast follow**.

**CF-6. I planned this on my laptop and shared it on WhatsApp. My husband opened it on his phone and got nothing.**
Desktop first is a scope lock; mobile comes later (D-3). Mobile is about 67% of Indian page views ([StatCounter](https://gs.statcounter.com/platform-market-share/desktop-mobile/india)), and one estimate puts it near 80% of traffic ([Mobile World Live](https://www.mobileworldlive.com/asia-pacific/india-users-ditch-tvs-in-favour-of-mobile-content/)). Anjali "uses phone for everything, laptop to plan". Gap: **owner's decision** (N1). The minimum is a phone page that doesn't break and offers to email the link.

**CF-7. Why only 100 animals? I saw a frog you don't have.**
We publish only what a person has checked, and we pick animals you can actually see at a public place. Gap: **accepted trade-off**. Say "About 100 animals so far. More are coming." and offer "Suggest an animal".

**CF-8. Won't telling everyone where rare animals live help poachers?**
Places are shown at park level, never as points (decision 10). For animals in the illegal trade, even "Thattekad, roosts in tall trees near X at dusk" helps a poacher. eBird India and iNaturalist both hide sensitive species' locations ([eBird India Sensitive Species Committee](https://ebird.org/region/IN/partners/sensitive-species-committee); [iNaturalist](https://help.inaturalist.org/en/support/solutions/articles/151000233080-how-does-inaturalist-protect-the-locations-of-sensitive-species-)). Gap: **launch blocker**. Add a sensitive tier (V-10).

**CF-9 (the one the team hopes nobody asks). Is "Chance of spotting" your own made-up number?**
Yes. It mixes reports with a reviewer's judgement. The biggest input (40%, "how often reported") comes from eBird and iNaturalist, which mostly hold birders' bird records. For a mammal, snake or frog, the same input means something different. We publish how it is made, test it against a local naturalist before launch, and change it when visitors tell us it was wrong (V-8).

## Internal FAQ

**IF-1. What is the hardest problem here?**
Not the map, the content. About 100 species × an average of 4 parks `[ASSUMPTION]` = about 400 animal-park scores, plus 100 How to spot guides. Each needs sources, an activity check and a sensitivity check by someone who knows Kerala wildlife. At about 30 minutes per guide and 5 minutes per animal-park score `[ASSUMPTION]`, that is about 85 reviewer hours before launch, then upkeep after each data refresh.

**IF-2. Is the data really there for all four groups?**
For birds, mostly. Kerala has dense eBird coverage, including the 2015 to 2020 Kerala Bird Atlas: 25,000 checklists, 361 species ([Dryad dataset](https://datadryad.org/dataset/doi:10.5061/dryad.zpc866t8g)). State of India's Birds 2023 assessed 942 species but could not work out long-term trends for 44% or current trends for 31% ([Mongabay India](https://india.mongabay.com/2023/08/declining-bird-populations-are-a-grim-reminder-of-rapid-biodiversity-loss-says-new-report/)). For mammals, reptiles and amphibians, sightings data is sparse and uneven, trends hardly exist, and Western Ghats frog names change often (from memory, unverified). With scientific names hidden (D-1), every animal needs a clear common English name; many endemic frogs have none, or several (from memory, unverified). Free photos for many endemic frogs and snakes may be missing `[ASSUMPTION]`. Pick species where the data, a common name and a photo exist (V-6).

**IF-3. Can we legally use the data?**
IUCN Red List data, including the API, is free for non-commercial use; commercial use needs IUCN's written permission ([rredlist docs](https://cloud.r-project.org/web/packages/rredlist/refman/rredlist.html); [CASRAI guide](https://casrai.org/guides/iucn-red-list)). The official terms page was not read; check it. Wikimedia Commons photos need a credit and licence for each photo (from memory, unverified). eBird data use needs a request and attribution (from memory, unverified). Open question OQ-A2.

**IF-4. Who are the first 100 users, and how do they find the site?**
Not answered in the ideation work. Travel blogs and Kerala Tourism pages already rank for "wildlife in Kerala" ([Outlook Traveller](https://www.outlooktraveller.com/experiences/nature/where-to-spot-wildlife-in-kerala5-national-parks-worth-visiting); [Kerala Tourism FAQ](https://www.keralatourism.org/faq/which-wildlife-sanctuaries-are-best-for-spotting-elephants)). For the MVP, moderated tests (5 parents, 5 planners, as in the ideation test plan) prove usability without traffic. Real use needs a channel: nature clubs, school groups, parent groups `[ASSUMPTION]`. **Fast follow**, not a blocker (OQ-A5).

**IF-5. What kills this?**
In order: (1) someone gets hurt following our "Ways to see it"; (2) a rare animal's place is used by poachers; (3) people trust the score, go, see nothing and never come back; (4) the reviewer stops and content goes stale. Each has a fix in the Verdict.

**IF-6. Why us, and why not just use eBird?**
eBird hotspot pages already show, for birds, how often each species is reported week by week (from memory, unverified). They are made for birders: jargon, no mammals, reptiles or frogs, nothing about families. Kerala Tourism and travel blogs list parks for big-name animals, with no odds or method. A search on 2026-12-04 found no single place that joins animal, park, season, odds and how-to across all four groups for non-experts. The edge is careful curation and trust, not technology, so it lasts only as long as the review does.

**IF-7. Desktop first: does the MVP still prove the idea?**
It proves the planning half: can people find a place and a time, and do they trust the score? It can't prove the field half (did they see the animal?). Planning on a laptop suits both personas. The risk is the share: a phone visitor who gets nothing is a lost second user. Because everything already works by tap (D-3), a read-only phone page later costs little.

**IF-8. Does Kerala alone prove it?**
Yes for the idea: Kerala has 16 protected areas on the example map, all four groups, good bird data and a clear family audience. No for growth: 100 species in one state is a pilot. The "Notify me" button for visitors from outside Kerala (w13) is the right demand test, so count it.

**IF-9 (the question the founder avoids). Who is "the human" in "AI draft + human review"?**
Today, nobody is named. If it is the owner, the review checks tone, not facts, because the owner's own problem statement says they lack that knowledge. This is the single biggest gap (V-12, OQ-A1).

## Verdict

### What is solid

- A real, specific gap: one place for "which animal, which park, which month, what odds, how", for non-experts, across four animal groups.
- Good instincts already in the design: park-level places, a source and date on every value, "Not enough data yet" instead of empty charts, a location prompt that promises not to store location.
- A tight scope (Kerala, desktop first, one photo, English, no kid mode) that a small team can finish.
- Rahul's need is sharp and testable: "where is my best chance, and why".

### What needs more work before the PRD

- **Spotting score.** Score it per park and season, word first, checked against a naturalist. Fix: V-8.
- **"Ways to see it".** With no safety tips (D-7), list only official, guided activities. Fix: R-3, OQ-A6.
- **Review capacity.** Name a reviewer and budget about 85 hours. Size the library to what passes review. Fix: V-6, V-12.
- **Success metrics.** None exist yet. Fix: adopt M-1 to M-9.
- **Anjali's framing.** Her quote is a naming need. Reframe her as "plan a weekend outing the kids will enjoy". The main screens must pass M-1 with parents, since there is no kid mode (D-9).

### What could sink it

- **Someone gets hurt** after a suggestion like a roadside drive in elephant country. Fix: official activities only; the reviewer's checklist bans self-guided forest routes, night walks and off-trail advice.
- **Helping poachers.** Fix: a sensitive tier with no park and no detailed How to spot (V-10).
- **A score that misleads.** Fix: V-8 calibration gate; the (i) note; a "Did you see it?" question later.
- **Stale or wrong data with no owner.** Fix: named reviewer, "Spotted a mistake? Tell us.", visible "checked" dates.

## Audit detail

### A-1. Is the problem real, and for whom?

| Persona | Real problem? | Evidence | Fit |
| --- | --- | --- | --- |
| Rahul, trip planner | Yes: information is scattered across blogs, eBird and park pages; odds are guesswork | Search found only lists of parks per big-name animal, no odds or method (Sources 9 to 11) | Strong |
| Anjali, parent | Partly. "What is that animal?" is solved by Seek and Merlin. "Where can the kids see real animals this weekend?" is not | Seek is built for families and children (Source 2) | Good if reframed as outing planning |
| Owner's own statement | "Don't know the animals around me or how to observe them" | Matches both, but "around me" pulls towards a phone in the field | Planning half only in the MVP |

`[ASSUMPTION: personas come from the owner's brief, not from interviews; w15 says "to be checked in user interviews".]`

### A-2. Alternatives

| Alternative | What it does well | What it lacks for our users | Source |
| --- | --- | --- | --- |
| Merlin Bird ID | Bird ID by photo and sound; Indian birds; Malayalam text for ~300 Kerala birds | Birds only; names birds, doesn't plan trips | Sources 1, 3 |
| Seek / iNaturalist | Family-safe ID of any species; sightings maps; hides sensitive locations | No odds, no how-to, no park planning | Sources 2, 6 |
| eBird hotspots, Kerala Bird Atlas | Best bird sightings data in India | Birder jargon; birds only | Source 4; eBird bar charts from memory, unverified |
| Kerala Tourism, Forest Dept ecotourism | Official activities, booking, contacts | Park-first, few animals, no odds | Sources 7, 8 |
| Travel blogs, Outlook Traveller | "Best park for elephants" lists | Uneven, undated, unsourced | Sources 9 to 11 |
| Local naturalist guides | Best real knowledge | Hard to find before a trip | from memory, unverified |

Value proposition: the only place that joins animal, park, season, honest odds and how to spot, with sources, for non-experts. Merlin and Seek are partners, not rivals: How to spot can say "Not sure what you saw? Merlin can name birds from a photo or a call."

### A-3. Does the MVP scope prove the idea?

| Scope lock | Proves | Doesn't prove | Verdict |
| --- | --- | --- | --- |
| Kerala only | The idea, the data pipeline, the review load | Scale to other states | Keep; count "Notify me" |
| 4 animal groups | Whether one score works across groups | Insects, plants | Keep; rebalance the mix (V-6) |
| Desktop first, tap and keyboard | The planning flow | Field use; shared links on phones | Keep; decide N1 |
| One photo + Wikipedia link | Speed, licence simplicity | Whether children want more media | Keep |
| Black-and-white UI, calm | The interaction | Brand appeal | Keep until design is final |
| English only, no kid mode | Simplicity | Malayalam-first families | Keep (D-8, D-9); test parents in M-1 |

### A-4. Success metrics for the MVP

Targets are starting bands `[ASSUMPTION: no baseline exists]`. M-1 to M-5 gate the launch; M-6 to M-9 are measured in the first 8 weeks after it.

| ID | Metric | How measured | Target |
| --- | --- | --- | --- |
| M-1 | **Plan task success**: tester names a park and a month to see a chosen animal | Moderated test, 5 parents + 5 planners, mouse and keyboard only | ≥ 8 of 10 in ≤ 3 minutes, unaided |
| M-2 | **Score understood**: tester explains "Fairly easy · 6 at Thattekad, Nov to Apr" and says it is not a promise | Same test, one question | ≥ 8 of 10 |
| M-3 | **Data accuracy** | Audit a random 10% of published values against the stored source | ≥ 98% match; zero errors in "Ways to see it" or in hidden places |
| M-4 | **Score calibration** | Spearman rank correlation (how closely two rankings agree) between our scores and a naturalist's own ranking of 30 animal-park pairs | ≥ 0.7 |
| M-5 | **Completeness** | Every published animal has a credited photo, common name, IUCN category, ≥ 1 park (unless hidden), and a reviewed How to spot with sources and date | 100% |
| M-6 | **Browsing** | Sessions that open ≥ 1 animal page | ≥ 40% |
| M-7 | **Plan intent** | Animal pages with a "Show on map" or "Check the park is open" click | ≥ 15% |
| M-8 | **Return** | Visitors back within 30 days | ≥ 15% |
| M-9 | **Demand signals** | Phone visits (count only); "Notify me" sign-ups from outside Kerala; mistake reports per 1,000 visits | Track; reports fall over time |

Analytics must not store location, to keep the promise on the location prompt (w13).

### A-5. Risk register

| ID | Risk | Likelihood | Impact | Fix |
| --- | --- | --- | --- | --- |
| R-1 | Score read as a promise; wasted trips | High | High | V-8; the (i) note (D-4) |
| R-2 | Wrong or stale facts (thin non-bird data, frog name changes, global IUCN status read as a Kerala status) | Medium | High | Named reviewer; source and date on screen; label risk "IUCN Red List, worldwide" |
| R-3 | Visitor harm from elephants, gaur or snakes after following "Ways to see it". No safety tips in the MVP (D-7) | Medium | Severe | Content rule: "Ways to see it" lists only Forest Department or licensed guided activities. No self-guided forest roads, night walks or off-trail advice. The reviewer checks every guide against this rule (OQ-A6) |
| R-4 | Poaching, trade or disturbance (call playback, flash, going close to nests) | Medium | Severe | Sensitive tier (V-10); How to spot never suggests playback, baiting or approaching nests |
| R-5 | Phone visitors from shared links get nothing | High | Medium | N1 |
| R-6 | Review capacity runs out; content goes stale | High | High | V-6 size gate; V-12 named reviewer |
| R-7 | Licences: IUCN non-commercial; photo credits; eBird terms | Medium | Medium | OQ-A2; credit line under every photo |
| R-8 | Two 1 to 10 scales where high means opposite things (Spot 9 is good, Risk 9 is bad) side by side on cards; busy, not calm (D-5) | High | Low | Cards show words only ("Easy to spot", "Least concern"); numbers live on the animal page |
| R-9 | Hidden scientific names (D-1) make look-up and checking harder; some animals have no settled common name | Medium | Low | Keep the scientific name and Wikidata ID in the data and in the Wikipedia link; choose animals with a clear common name |

### A-6. What to cut or add

| ID | Change | Why |
| --- | --- | --- |
| S-1 | **Cut** the 5-year trend chart and "Also found in (countries)" from the MVP; keep the trend word with its source | Trend data is thin outside birds; other countries don't help anyone see the animal in Kerala; fewer panels feel calmer (D-5) |
| S-2 | **Add** park and season to the spotting score | CF-2, CF-5 |
| S-3 | **Add** the "Ways to see it" content rule | R-3 |
| S-4 | **Add** a "Check the park is open" link and known closure months per park | CF-5 |
| S-5 | **Add** "Source · checked [date] · reviewed by [name]" and "Spotted a mistake? Tell us." | CF-4 |
| S-6 | **Add** a photo credit and licence line, next to "More photos on Wikipedia" (D-2) | R-7 |
| S-7 | **Defer** favourite-food links and a "Good with children" tag on activities | Low effect on the core plan task |

### A-7. Verdicts on ideation decisions 6, 8, 10, 12

- **V-6. Library size: agree with curated; change the gate and the mix.** Aim for 100, but launch at 60 if that is what has passed review. Mix about 30 mammals, 45 birds, 15 reptiles, 10 amphibians. Pick animals that are seen at a public place, have a free photo and a clear common name, have data, and are not in the sensitive tier. Most amphibians would score 1 or 2 for families and have the least data. The wireframes show 112 animals (31/48/19/14); align them with the decision.
- **V-8. Spotting formula: change.** Keep the four inputs and the 40/25/20/15 weights as a start, but: (a) score each animal per park; (b) set "seasonal" for the chosen month, and score zero while the park is closed; (c) use the eBird reporting rate for birds only, and a reviewer's score for "reported" for mammals, reptiles and amphibians, labelled as such; (d) show a word first and the number second: 1–2 Very hard, 3–4 Hard, 5–6 Possible, 7–8 Fairly easy, 9–10 Easy; (e) don't publish until M-4 passes.
- **V-10. Park-level places: agree; add a sensitive tier.** Animals on the eBird India sensitive list, iNaturalist's hidden list, or in the illegal wildlife trade (for example pangolin, star tortoise, slender loris and owls; from memory, unverified) show "Kerala" only. They get no map markers, no "Ways to see it" and a general How to spot. The reviewer owns the list.
- **V-12. AI draft + human review: agree, with conditions.** (a) AI drafts only from retrieved, cited sources, and every claim links to one; (b) the reviewer is a named person with Kerala field knowledge, not the owner alone; (c) a fixed checklist: facts, the "Ways to see it" rule, permits, sensitivity, season, plain-English voice (D-6); (d) store and show reviewer and date; (e) no review, no publish: show the "still checking" message in A-8.

### A-8. Changes for the final screens

All copy below follows D-6: short sentences, everyday words, no em dashes, British/Indian spelling.

| Screen | Change |
| --- | --- |
| Home cards (w01) | Show the common name only (D-1). Replace "Spot 9/10 · Risk 7/10" with words: "Easy to spot · Endangered". Animal count matches V-6 |
| List and map (w01, w06) | Highlighting an animal's parks happens on select and keyboard focus, not on hover only (D-3) |
| Animal page header (w09) | Common name as the Wikipedia link; no scientific name (D-1). Under the photo: "Photo: [name], [licence]" and "More photos on Wikipedia" (D-2) |
| Spotting card (w09) | "Fairly easy · 7" then "At Thattekad, November to April". The (i) opens: "This is our best guess, based on what people have seen here in past years. It is not a promise. Wild animals move around, and some days you won't see one." Link: "How we work this out" |
| Risk card (w09) | "Vulnerable", then the bar. Small text: "IUCN Red List, worldwide" |
| How to spot (w09) | Replace "Forest road drive, Athirappilly to Vazhachal" with an official activity. Add "Check the park is open", which links to the official park page. Footer: "Checked [date]. Reviewed by [name]." |
| How to spot, not yet reviewed | "We're still checking this guide. It will be here soon." |
| Every score | Source and "Checked [month year]". Panel footer: "Spotted a mistake? Tell us." |
| Trend (w09) | Drop the chart for the MVP. Keep the word ("Falling") and its source. Empty state stays: "Not enough data yet." |
| Places (w09) | Drop "Also found in (countries)". Keep "Where in Kerala" |
| New state: sensitive animal | "We don't show where this animal lives. It is hunted or sold illegally, so we keep its home private." No map markers |
| New state: phone visitor (N1) | "Close to Nature works best on a laptop for now. We'll send you this page so you can open it later." Button: "Email me this link" |
| New state: outside Kerala (w13) | Keep "We are starting with Kerala." and "Notify me"; count sign-ups (M-9) |
| Metrics hooks | Events: animal page opened, How to spot viewed, Show on map, park link clicked, Notify me, mistake reported. No location stored |

## Open questions

| ID | Question | Owner | Needed by | Blocks |
| --- | --- | --- | --- | --- |
| OQ-A1 | Who is the qualified reviewer, and how many hours a month? | Owner | Before PRD | V-6, V-12, M-3, M-4 |
| OQ-A2 | Will the site ever earn money? (IUCN commercial terms, photo licences) | Owner | Before architecture | R-7 |
| OQ-A5 | How will the first users find the site? | Owner | Before launch | M-6 to M-9 |
| OQ-A6 | With no safety tips (D-7), may "Ways to see it" list only official, guided activities? | Owner | Final screens | R-3 |
| OQ-A4 | Phone visitors: notice only, or a read-only animal page? (N1) | Owner | Final screens | R-5 |

Closed by the owner on 2026-12-04: ideation OQ-1 (no safety tips, D-7), OQ-2 (English only, D-8), OQ-3 (no kid mode, D-9).

## Assumptions

- Non-commercial, free public website; stakes read as public launch (whole doc).
- Personas come from the owner's brief, not interviews (A-1).
- Average of 4 parks per species; 30 minutes per How to spot review; 5 minutes per animal-park score; about 85 hours in total (IF-1).
- Free photos and clear common names are missing for some endemic frogs and snakes (IF-2).
- First users come from nature clubs, school groups and parent groups (IF-4).
- Metric targets are starting bands with no baseline (A-4).
- The customer quote in the press release is illustrative.

## Sources

Web research done 2026-12-04. Claims marked "from memory, unverified" were not checked.

1. Merlin, Help Expand Merlin in India: https://merlin.allaboutbirds.org/help-expand-merlin-in-india/
2. Seek by iNaturalist: https://inaturalist.org/pages/seek_app ; Common Sense Media review: https://www.commonsensemedia.org/app-reviews/seek-by-inaturalist
3. Deccan Herald, Merlin in Malayalam and Marathi: https://www.deccanherald.com/science/international-birding-app-now-available-in-malayalam-marathi-1172859.html
4. Kerala Bird Atlas 2015–2020 dataset: https://datadryad.org/dataset/doi:10.5061/dryad.zpc866t8g ; WWF India: https://wwfindia.org/news_facts/feature_stories/bird_atlas_kerala
5. eBird India Sensitive Species Committee: https://ebird.org/region/IN/partners/sensitive-species-committee ; Sensitive species in eBird: https://www.allaboutbirds.org/sensitive-species-in-ebird/
6. iNaturalist, sensitive species locations: https://help.inaturalist.org/en/support/solutions/articles/151000233080-how-does-inaturalist-protect-the-locations-of-sensitive-species-
7. Kerala Tourism ecotourism, Thattekkad: https://www.keralatourism.org/ecotourism/trekking-programs/thattekkad-trails/18 ; Periyar: https://www.keralatourism.org/ecotourism/trekking-programs/periyar-programme/30
8. Onmanorama, ecotourism e-tickets (2019): https://www.onmanorama.com/travel/travel-news/2019/09/04/ecotourism-tickets-forest-products-online.html
9. Outlook Traveller, where to spot wildlife in Kerala: https://www.outlooktraveller.com/experiences/nature/where-to-spot-wildlife-in-kerala5-national-parks-worth-visiting
10. Kerala Tourism FAQ, elephants: https://www.keralatourism.org/faq/which-wildlife-sanctuaries-are-best-for-spotting-elephants
11. Mapsofindia, Kerala wildlife map: https://www.mapsofindia.com/maps/wildlife/wildlife-kerala.htm
12. StatCounter, India mobile vs desktop: https://gs.statcounter.com/platform-market-share/desktop-mobile/india ; Mobile World Live: https://www.mobileworldlive.com/asia-pacific/india-users-ditch-tvs-in-favour-of-mobile-content/
13. Onmanorama, Kerala human-wildlife conflict report (2026): https://www.onmanorama.com/news/kerala/2026/02/09/kerala-human-wildlife-conflict-forest-department.html
14. Deccan Chronicle, human-wildlife conflict in Kerala's forest regions: https://www.deccanchronicle.com/southern-states/kerala/human-wildlife-conflict-escalates-in-keralas-forest-regions-1881014
15. Wildlife Institute of India, Human-Elephant Conflict Keralam 2008–2025: https://wii.gov.in/uploads/media/pdf/documents/Human_Elephant_Conflict_Keralam_2008_2025.pdf
16. Eravikulam closure for tahr calving: https://www.onmanorama.com/travel/kerala/2025/03/25/munnar-eravikulam-national-park-reopening-date.html
17. State of India's Birds 2023: https://zenodo.org/records/11124590 ; Mongabay India: https://india.mongabay.com/2023/08/declining-bird-populations-are-a-grim-reminder-of-rapid-biodiversity-loss-says-new-report/
18. IUCN Red List API terms (secondary): https://cloud.r-project.org/web/packages/rredlist/refman/rredlist.html ; https://casrai.org/guides/iucn-red-list
