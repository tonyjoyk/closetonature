# Copy review (T16)

5 Dec 2026. One round, read only. Nothing was changed.

## Summary

- **14 must-fix rows, 15 could-fix rows.** Repeated problems are grouped into one row with a count and two examples.
- **Tone:** calm, plain and friendly almost everywhere. No slogans, no exclamation marks, no number without a word. `npm run check:copy` passes.
- **The weak spot is honesty at the edges.** A few lines claim more than the demo knows ("We never guess", "based on how often visitors see it", "Lives in 3 parks, not confirmed yet"), and a fact hidden by the audit is shown as "Not assessed yet".
- **The new park labels work.** "Listed in ...", "Probably here, not yet confirmed" and the purple frog note are clear, honest and not alarming. "Park not confirmed yet" and its explanation need a rewrite (M7), and "Best chance" sits badly on parks that are not confirmed (M8).
- **Draft:** the list is calm. The panel is not: up to 10 Draft tags on one animal. A lighter treatment is in the section "How much Draft is on a screen".

## What I read

`CLAUDE.md`, rule C-5, ux-audit R5, R6 and R10, all seven files in `src/copy/`, every text field of the 40 animals and 17 parks in `data/curated/`, `data/evidence/sources.json`, `tools/flag-endpoint/README.md`, the 14 screenshots in `reports/screens/`, and the built text of `/how-we-score/`, `/sources/` and one animal page in `dist/`.

Screenshots 05, 07, 08 and 09 are older than the evidence rule (they show "Seen sometimes" and "A second check could not confirm this park yet"). I judged the park labels from the four `evidence-*.png` screens and the built pages.

## Must fix

| # | String and where | Problem | Suggested wording |
| --- | --- | --- | --- |
| M1 | "Low risk" (`scoreWords.risk.LC`, `panel.ts:16`). On 18 tiles, for example Malabar pit viper: "Hard to spot · Low risk". | On a tile there is no label, so a parent reads it as "safe to be near". On a venomous snake that is the wrong message. The How we score table calls the same group "Least concern", so one group has two names. | "Not threatened" on the tile, the card, the (i) text (`panel.ts:99`) and the table (`pages.ts:59`). |
| M2 | "Not assessed yet", "No trend yet", "No score yet" when the audit hid the fact. 4 facts: King cobra risk, Bengal tiger and Indian peafowl trend, Sri Lanka frogmouth score. | Untrue for the king cobra: the Red List has assessed it, and we hid our value because two drafts disagreed. "Not assessed yet" blames the Red List. | A separate word for hidden facts: "Being checked", with the note "Our drafts disagree, so we show nothing yet." Add the same sentence to `howWeScore.risk.unknown` and `trend.unknown`. |
| M3 | "Lives in 3 parks, not confirmed yet" (`list.livesIn`, 25 tiles), "Lives in 5 parks, 4 confirmed" (14 tiles), and the map key "The number is how many animals live there." | States a fact, then takes it back. 44 of 150 park links have no source at all. | Tile: "3 parks, none confirmed yet", "5 parks, 4 confirmed", and "Lives in 2 parks" only when all are confirmed. Map key: "The number is how many animals we list there." |
| M4 | "an editor gave each animal a score from 1 to 10, based on how often visitors see it in its parks." (`scoreCards.spot.info`, `panel.ts:89`) | Reads as if we hold sighting data. The score is written from general knowledge. | "This is our estimate. In this demo, an editor gave each animal a score from 1 to 10. It is a guess at how often visitors see the animal. Nobody has checked it yet." |
| M5 | Two claims on How we score that the demo does not meet: "We never guess" (`trend.unknown`, `pages.ts:77`) and "Every score and guide lists its sources." (`footer`, `pages.ts:90`). | The trends shown are drafts from general knowledge, and the same page calls the spotting score "our best guess". The guides and the spotting score have no source. | "If we do not know, we say "No trend yet". The directions you see are drafts until a person checks them. We show no number until we have real counts." and "Each animal lists its sources at the bottom of its panel." |
| M6 | "Our own lists of parks, each checked against the evidence sources listed below." (`sources.rows.places.source`, `pages.ts:114`) and "Every source was opened on 5 Dec 2026." | On this site "checked" means "a named person compared it with a source", and the count above says 0 checked. The matches were made by a research pass, not by a person. | "Our own draft lists of parks, compared with the evidence sources listed below. A person has not checked the matches yet." and "We opened every source on 5 Dec 2026." Add the second sentence to the "Where each animal lives" part of How we score as well. |
| M7 | "Park not confirmed yet." (`places.unconfirmed`) and its explanation "We have not found a source yet. We show the park so you can still find the animal." (`pages.ts:85`) | The label can be read as "the park is not confirmed". The explanation reads as a promise that the animal is there. | Label: "No source for this park yet." Explanation: "We have not found a source that names the animal in this park. It is on our draft list, so we show it with this label." |
| M8 | "Best chance" beside a park that is not confirmed. 22 of 28 animals: 19 "Probably here", 3 "Park not confirmed yet". Example: Grizzled giant squirrel, Chinnar: "Best chance" then "Park not confirmed yet." Indian peafowl at Chulannur Peafowl Sanctuary: "Probably here, not yet confirmed." | Two messages on one row disagree. A parent cannot tell that the label is about our sources, not about how common the animal is. | Add to How we score: "These labels are about our sources. "Probably here" does not mean the animal is rare there." For the 3 parks with no source, the owner should decide whether "Best chance" shows at all. |
| M9 | Purple frog: the park note says it comes up "for only a few days before the monsoon"; How to spot says "Season: The start of the monsoon, for only a few days." | Two timings on one screen. The note is the one with a source behind it. | Keep the note. It is clear, honest and calm. Change the row to "Season: A few days of rain before the monsoon." Optional polish of the note: "It lives underground. It comes up to breed for only a few days a year, before the monsoon. You are unlikely to see one, but you may hear it call on a rainy night." |
| M10 | Photo alt text "A asian elephant in the wild" (`panelText.photoAlt`, `panel.ts:53`). In use on every animal page. | Wrong grammar for 6 names ("A asian", "A indian", "A oriental"). It lowers place names ("a bengal tiger", "a sri lanka frogmouth"). "In the wild" is not known for every photo. | Use the name alone, as the tiles do: "Asian elephant". |
| M11 | Photo credits copied raw from Commons, 4 animals. Example: "Photo: No machine-readable author provided. M.arunprasad assumed (based on copyright claims)., CC BY 2.5" (Bonnet macaque). Also "derivative work: Snowmanradio (talk) Ocyceros_griseus_-India-6.jpg: Lip Kee Yap". | Machine text on screen, under the photo and on Sources. | "Photo: M.arunprasad, CC BY 2.5". "Photo: Lip Kee Yap, edited by Snowmanradio, CC BY-SA 2.0". Same pattern for Malabar parakeet and Malabar trogon. |
| M12 | Roamer tag "Asian elephant at Periyar" (`roam.atPark`, `roam.ts:14`). **May change.** | Reads as a live sighting. The file's own comment says a roamer must never mean a sighting. | "Asian elephant. Lives in Periyar." |
| M13 | Best chance line with a capital in the middle, 6 animals. Example: "Best chance: Mangalavanam, all year, Around dusk, when birds leave the roost." | Looks like a mistake, and three commas make it hard to read. | Lower-case `time_of_day` in the 6 files and split the line: "Best chance: Mangalavanam. All year, around dusk." |
| M14 | "Where in Kerala" with a Draft tag above rows that name a source. Example: Bengal tiger, 4 of 5 rows say "Listed in the national tiger survey report, 2023." | Sources defines Draft as "Written from general knowledge. Nobody has checked it." The rows under the tag say otherwise. Each row already says how sure we are. | Remove the Draft tag from this heading. The row labels carry the status. |

## Could fix

| # | String and where | Problem | Suggested wording |
| --- | --- | --- | --- |
| C1 | "Ways to see it" on animals scored 1 or 2 out of 10 (6 animals, for example King cobra and Bengal tiger). | Reads as a promise. | "Ways to look for it", on every animal. |
| C2 | Ways to see: two styles. 45 lines have no full stop and a short park name, 30 have a full stop and the full name. The same trip has two names: "Jeep safari in Parambikulam" and "Safari drive inside Parambikulam Tiger Reserve." | Looks unedited when two cards sit side by side. | One style: no full stop, short park name. "Jeep safari in Parambikulam", "Boat ride on Periyar lake". |
| C3 | "Good chance" (`scoreWords.spot.good`). Tile example: "Good chance · Endangered". | The only band word without "to spot". Beside a risk word it can be misread, and it leans towards a promise. | "Fairly easy to spot". |
| C4 | "Probably here, not yet confirmed." beside "not confirmed yet" on the tile and the third label. The label is bold in every row. | Two word orders for one idea. With 117 of 150 links not confirmed, the bold caveat is louder than the park name. | "Probably here, not confirmed yet." in regular weight. |
| C5 | How we score, "Listed in a source": "or many people have recorded it there." | "Many" overstates the rule (5 records by 3 people). The label on screen is also "Recorded on ...". Two weaker sources that agree are not explained, yet rows show them: "Listed in the records of a hornbill survey, 2006, and recorded on GBIF, 5 records near the park since 2015." | Label: "Listed in a source, or Recorded on a source". Text: "An official report or a study names the animal in this park, or several people have recorded it there. Two weaker sources that agree also count. We name each source and its year." |
| C6 | Words a parent will not know: "GBIF" (in rows and on Sources, never explained), "park links" (11 times on Sources), "Fetched by a script", "a counted series", "read through Wikidata". | Jargon on the two pages that explain the rules. | "GBIF, a worldwide database of wildlife records". "33 animal and park pairs are confirmed". "Read by our program from the source". "real counts". |
| C7 | "We show every park at park level only, never a closer place." (`pages.ts:81`) | Hard to parse. | "We show where an animal lives by park only. We never show a more exact place." |
| C8 | Sentence fragments as leads on How we score (3): "Our best guess at how likely you are to see the animal on a visit." "How close the animal is to dying out worldwide." Also "Draft. Not checked yet." in the panel footer. | C-5 asks for complete sentences. CLAUDE.md gives the phrase as "Draft, not checked yet". | "This is our best guess at how likely you are to see the animal on a visit." "Draft, not checked yet." |
| C9 | Small inconsistencies: "We couldn't load the animals." beside "We could not find your location." (about 13 lines contracted, 8 not); curly apostrophes in `pages.ts` (3) and straight ones elsewhere; "2026-12-05" in the Sources table (4 cells) beside "5 Dec 2026"; "India-wide" beside "Across India"; "three scores" although the trend has no number. | Reads as several hands. | Contract everywhere ("We couldn't", "We don't"). One apostrophe style. "5 Dec 2026". "across India". "Every animal has two scores and a trend." |
| C10 | Flag form: "note" and "flag" for one thing ("Flag Purple frog for review", "We got your note", "5 notes in the last hour"). Promises: "We check every flag.", "We'll check it and fix anything that's wrong.", "Your email ... is deleted once the flag is closed." | The email promise depends on a manual step that the README lists only under "Good to know". "Check" has a set meaning on this site. | "We read every flag." "Thanks. We got your flag." "We'll look at it and fix what is wrong." Move "delete the email when you close the flag" into the README steps. |
| C11 | Draft facts, wording: "Bring: Binoculars. Wear dull colours and talk quietly." on 20 animals, including the star tortoise and the mugger crocodile; specialist words "casque" (2), "pugmarks" (2), "roost" (3); "grey brown lizard"; "Do not feed the monkeys." (Bonnet macaque). | The stock line reads as filler. "Do not feed the monkeys." is the only rule in the data and reads as a safety tip, which the scope lock leaves out. | Keep "Bring: Binoculars." and drop the second sentence where it adds nothing. "a big yellow horn on top of its bill", "paw prints", "resting place". "grey-brown". Drop the feeding line, or the owner decides. |
| C12 | Panel footer: "Sources: Wikidata, Wikimedia Commons and IUCN Red List category, read from Wikidata. Read on 5 Dec 2026." | "read from Wikidata. Read on" stumbles. The park sources named in the rows above are missing from the list. | "Sources: Wikidata, Wikimedia Commons and the IUCN Red List (through Wikidata). Read on 5 Dec 2026." |
| C13 | "Play animals" (`roam.play`). **May change.** | Not an everyday phrase. | "Pause the animals" and "Let the animals walk". |
| C14 | Unused strings: `howWeScorePage.intro` "This page will explain the three scores.", `sourcesPage`, most of `placeholders` and `draftLine` in `site.ts`; `panelText.loadFailed`; `places.intro`. | Old placeholder text that could ship by accident. | Delete them. |
| C15 | "40 animals in Kerala" (list heading) and "See every mammal in Kerala." | Reads as all the animals of Kerala. The demo has 40. | "40 animals in this guide" and "See all mammals in this guide." |

## How much Draft is on a screen

**List: calm, but the tag adds nothing.** All 40 tiles carry "Draft", and the line above them already says "This is a demo. Facts marked Draft are not checked yet." A tag that is on every tile tells the reader nothing.

**Panel: too much.** One animal can show up to 10 Draft tags (two score cards, Best chance, Where in Kerala, How to spot, Ways to see it, Population trend, Favourite food, Close relatives, Also found in), plus the footer. Three or four are on screen at once (screens 06, 07 and the evidence screens). It reads as nervous, not calm.

A lighter treatment that hides nothing:

1. **List:** while every animal is a draft, drop the tile tag and make the top line do the work: "This is a demo. Every animal here is a draft. Nobody has checked the facts yet." When checking starts, tag the smaller group.
2. **Panel:** one "Draft, not checked yet" tag in the section bar, which stays on screen while the panel scrolls. Keep the tag on the two draft score cards, because they look most like hard facts. Remove it from the section headings.
3. **Where in Kerala:** no heading tag (M14). Each row says how sure we are.
4. Keep the footer paragraph. It is the best explanation on the site: "Facts marked Draft were written for this demo from general knowledge. Nobody has checked them yet."

## The park labels and their explanation

| Label | Clear on first read | Honest | Calm | Note |
| --- | --- | --- | --- | --- |
| "Listed in the national tiger survey report, 2023." | Yes | Yes | Yes | Good. The source names are plain words. |
| "Recorded on GBIF, 5 records near the park since 2015." | Partly | Yes | Yes | "GBIF" needs four words of explanation (C6). |
| "Probably here, not yet confirmed. Based on ..." | Yes | Yes | Yes | Word order and weight (C4). Clashes with "Best chance" (M8). |
| "Park not confirmed yet." | No | Yes | Yes | Says the park is not confirmed (M7). |
| Purple frog note | Yes | Yes | Yes | Keep. One timing clash with How to spot (M9). |
| How we score, "Where each animal lives" | Partly | Partly | Yes | First sentence is hard to parse (C7), "many people" overstates (C5), one line reads as a promise (M7), and it does not say that no person has checked the matches (M6). |
| Sources, "Evidence for parks" | Partly | Partly | Yes | "park links" and "checked against" (C6, M6). The counts line is honest and useful. |

## Could not check

- The phone page and the empty and error states: read as strings only, not seen on screen.
- `src/copy/roam.ts` was being changed by another agent. Rows M12 and C13 may be out of date.
- Whether the draft facts are right. That is the data audit's job. I judged wording only.
- `tools/flag-endpoint/README.md` is for the owner, not for visitors. It reads clearly. The only issue is in C10.
