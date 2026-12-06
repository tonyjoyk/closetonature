# Goa: blind audit of the 40 animal records and 6 parks (G8)

Audit, 6 December 2026. One pass by an agent that did not write the records and did not read the makers' notes first. Nothing was edited.

## For decision

The audit found 8 records that must be fixed before the public sees Goa, and asks the owner for 6 choices.

### Summary

- **What:** All 40 Goa animals and 6 parks checked: every photo looked at, every photo's file page read, names, risk and Goa sightings compared with iNaturalist, and every on-screen sentence read. Result: 8 must fix, 23 should fix, 9 fine.
- **For whom:** The owner, who makes the 6 choices below. The coding agent, who applies the fixes listed below the line.
- **Why now:** Goa is about to go public (step G8 of the Goa plan).
- **Scope:** Photos, names, risk, whether the animal lives in Goa, on-screen wording, fact status, the parks file. Not covered: which animal is linked to which park (checked separately), code, tests.
- **Biggest risk:** Three photos break the photo rule outright: a turtle its photographer calls "injured (maybe dead)", a duck in a German bird park, and a toad on a finger. A fourth, the king cobra, shows an animal from Indonesia that has counted as a different species since 2024.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| King cobra after the 2024 split. Goa's animal is now the Western Ghats king cobra. The photo is from Indonesia. Kerala shows no risk for it; Goa's record says Vulnerable. | A) Keep the name "King cobra", use a photo from the Western Ghats, show Vulnerable in both states (it is the Red List's current status for king cobras as a whole) · B) Same, but leave the risk blank in both states until the Red List assesses the new species · C) Rename to "Western Ghats king cobra" | A: visitors know "King cobra", and the Red List has not split it yet | Coordinator, 6 Dec, by Kerala's existing rule: name kept, Western Ghats photo, risk "being checked" in both states (option B for risk). Owner may change. |
| Four-horned antelope. No iNaturalist record in Goa of any grade. The evidence step found it only on one compiled checklist. | A) Keep it, score 1, "Park not confirmed yet" · B) Hold it back until one dated record or an official list is found | B: it is the weakest of the 40, and correct data comes first | B (coordinator, 6 Dec; told to the owner). Record moved to `held/`. |
| Services named in "Ways to see": a jeep ride at Mollem (8 birds), a local guide at Bondla (9 animals), the ferry to Chorao (3 birds), the Cotigao watchtower. | A) Shorten all four to the place only, with no service named (wording in S2) · B) Keep all as draft · C) Remove all four | A: all four rest on Wikipedia alone, and the jeep line says more than Wikipedia does | A (coordinator, by Kerala's rule on unsourced services) |
| "Forest paths at Mollem" as a way to see the three venomous snakes, marked not risky. | A) Remove "Ways to see" from the three snakes · B) Keep it, move it last, add a short risk note · C) Leave as is | A: simplest, and no advice is needed | A (coordinator) |
| Olive ridley: "Bring: A red-light torch and a quiet manner" sends visitors to nesting beaches at night. | A) Remove the "Bring" row · B) Keep it | A | A (coordinator) |
| Doubtful photos: leopard from Kenya (shared with Kerala), pangolin on paving stones, crocodile in what looks like an enclosure, a 390-pixel antelope. | A) Replace all four · B) Replace only the pangolin and antelope (Goa only) now, the other two with Kerala later · C) Keep | B | Replaced the leopard, crocodile and antelope; no licensed wild pangolin photo exists, so it stays (coordinator) |

### What changed since last version

- First version.

### Open questions

- "Also found in" lists Goa on Goa's own pages for 12 animals, because the list is shared with Kerala. Is a build rule ("leave out the state being shown") acceptable, or should each state keep its own list? (OQ-1)
- "Black-footed grey langur" is a correct name, but iNaturalist says "Malabar sacred langur" and the Bondla page says "Malabar grey langur". Which does the owner want on screen? (OQ-2)
- Park notes such as "Weak link ... this link needs evidence" are written for the makers. The owner already chose "Park not confirmed yet" for Salim Ali. May that one line replace all such notes? (OQ-3)

--- Below this line: build details for the coding agent ---

## 1. How the audit was done

- Records read: `states/goa/data/curated/animals/*.json` (40) and `parks/*.json` (6), as they stood on 6 Dec 2026 between 04:30 and 04:50 UTC. Another agent was changing park lists, `place` and two slugs at the time; those fields are not judged here. The two renamed records are listed under their new slugs, `barking-deer` and `hump-nosed-viper`.
- Photos: the photo a visitor will see was looked at for all 40. For the 32 animals shared with Kerala that is `public/photos/<slug>-1200.webp` and Kerala's credit (G6 design, "Photos"). For the 8 Goa-only animals it is `states/goa/public/photos/<slug>-1200.webp` and `states/goa/data/sources/commons.json`.
- File pages: 39 Commons files read in 2 batched API calls (author, licence, description, categories, size). The langur photo is iNaturalist observation 162183689, read through the iNaturalist API.
- iNaturalist: taxon search, taxon detail and a count of research-grade records in Goa (place 10791, "Goa, IN") for all 40.
- Wikidata: 13 items for the 12 deep checks, plus 2 supporting items.
- Makers' notes (`NOTES-G1.md`, `NOTES-G2.md`, `NOTES-G6-data.md`, `REPORT-G4.md`) were not opened at any point. The evidence README and `park-evidence.json` were read, late, for the low-count animals only. The saved Wikipedia park pages in `sources/g1/` were searched to see whether the services named in "Ways to see" appear there.

## 2. Must fix before publishing (8 records)

| # | Slug | What is wrong | Evidence | Smallest fix |
| --- | --- | --- | --- | --- |
| M1 | `olive-ridley-turtle` | The photo shows an injured, possibly dead animal. Blood is visible at the eye and beak. | The photo itself. Commons file page data for `File:Lepidochelys olivacea.jpg`: description "Injured (maybe dead) Olive Ridley turtle, near Mahabalipuram, Tamil Nadu, India". It is also the image on Wikidata item Q282385, which is how it was picked up. | Replace the photo with a live, wild turtle on a beach or at sea. Re-run the photo step for this slug and read the new file's description. |
| M2 | `lesser-whistling-duck` | The photo is of a captive bird. | Commons file page data for `File:Dendrocygna javanica (Lesser Whistling Duck - Zwergpfeifgans) Weltvogelpark Walsrode 2012-009.jpg`: description "at Weltvogelpark Walsrode (Walsrode Bird Park, Germany)"; category "Dendrocygna javanica at Weltvogelpark Walsrode". | Replace the photo with a wild bird. |
| M3 | `malabar-tree-toad` | The toad sits on a person's finger. A fingertip and nail fill the lower half of the picture. | The photo itself (`states/goa/public/photos/malabar-tree-toad-1200.webp`). | Replace the photo. Wikidata item Q2715878 lists a second image, `PedostibesTuberculosus3.jpg`; it was not viewed, so look at it before use. If the photo stays for any reason, the credit "L. Shyamal Shyamal" should read "L. Shyamal". |
| M4 | `king-cobra` | The photo shows a king cobra in Indonesia. Since the 2024 split, king cobras in Indonesia and in the Western Ghats are different species. iNaturalist has 0 research-grade records in Goa under the record's scientific name and 5 under the new Western Ghats species. | Commons file page data for `File:Ophiophagus hannah 381373252.jpg`: "King Cobra (Ophiophagus hannah) in Indonesia". iNaturalist: `observations/species_counts?taxon_id=30471&place_id=10791&quality_grade=research` returns only "Western Ghats King Cobra" (taxon 1629662), 5 records; taxon 30472 is now named "Northern King Cobra" and has 0 in Goa. Wikidata Q130581069 is the new species and has no Red List status. | Replace the photo with one taken in the Western Ghats (this photo is shared with Kerala, so fix it there). Change the hidden `scientific_name` to the new species only after the owner's call on the first decision above. The on-screen name "King cobra" can stay. |
| M5 | `malabar-parakeet` | "Look for" says "A green parakeet with a bluish tinge on its wings and tail". The bird is mostly blue-grey, as its own photo shows. A visitor following this line would pick out the wrong parakeet. "Listen for: Thin, whistling calls" is also wrong; the same words are used for the whistling duck. | The record's own photo (grey head, breast and back, blue-green wings, yellow tail tip). Wikidata Q1007526 labels it "Blue-winged Parakeet". | Replace the two rows with: "Look for: A long-tailed parakeet with a blue-grey head and body, blue-green wings and a yellow tip to its tail, in small flocks near fruiting trees. The male has a red bill." and "Listen for: Harsh, screeching calls as the flock flies past." Keep the fact as draft. |
| M6 | `malabar-trogon` | "Look for" says "a yellow or orange belly". The male has a bright red belly, as the record's own photo shows. Only the female is orange-brown below. | The record's own photo. Commons file page data: "Male Malabar Trogon (Harpactes fasciatus) At Ganeshgudi". | Replace the row with: "Look for: A shy bird sitting still on a shaded branch in the middle layer of the forest. The male has a black head and a bright red belly; the female is brown with an orange-brown belly." |
| M7 | `hump-nosed-viper` | "Ways to see" lists "Treetop watchtower above a waterhole at Cotigao, best at dawn and dusk". This is a small brown snake that lies in leaf litter. It cannot be seen from a tower 25 metres up. | The record's own "Look for" row ("among dead leaves"). The saved Cotigao page (`sources/g1/wp-Cotigao_Wildlife_Sanctuary.json`): "a treetop watchtower positioned 25 metres above a watering hole". | Remove the watchtower entry from `ways_to_see`. See the fourth decision above for the remaining entry. |
| M8 | `malabar-pit-viper` | Same watchtower entry, same problem. This snake sits on low branches near streams. | As M7. | Remove the watchtower entry from `ways_to_see`. |

No wrong risk category was found. No photo has text, a watermark, a signature, a border or a person's face. No species was shown to be absent from Goa (but see section 5 and the second decision).

## 3. Should fix (23 records)

### S1. "Also found in" names Goa on a Goa page

- Goa's own lists include "Goa" and leave out Kerala in 9 records: `bicoloured-frog`, `grey-junglefowl`, `malabar-gliding-frog`, `malabar-grey-hornbill`, `malabar-parakeet`, `malabar-pied-hornbill`, `malabar-trogon`, `malabar-whistling-thrush`, `sri-lanka-frogmouth`. The mammal and reptile records were adjusted ("Goa left out and Kerala added first"); the bird and frog records were not.
- Kerala's published lists also name Goa for `bonnet-macaque`, `king-cobra` and `malabar-pit-viper`. Under the G6 rule Kerala's list is the one shown, so all 12 would say "Goa" on a Goa page.
- Fix: in the build, leave the state being shown out of the list and put the other state first. Or give Goa these lists:
  - `bicoloured-frog`: Kerala, Karnataka, Tamil Nadu
  - `grey-junglefowl`: Kerala, Karnataka, Tamil Nadu, Maharashtra
  - `malabar-gliding-frog`: Kerala, Karnataka, Tamil Nadu
  - `malabar-grey-hornbill`: Kerala, Karnataka, Tamil Nadu, Maharashtra
  - `malabar-parakeet`: Kerala, Karnataka, Tamil Nadu, Maharashtra
  - `malabar-pied-hornbill`: Kerala, Karnataka, Sri Lanka
  - `malabar-trogon`: Kerala, Karnataka, Tamil Nadu, Sri Lanka
  - `malabar-whistling-thrush`: Kerala, Karnataka, Tamil Nadu, Maharashtra
  - `sri-lanka-frogmouth`: Kerala, Karnataka, Tamil Nadu, Sri Lanka

### S2. Services stated as fact in "Ways to see"

| Text | Records | Problem | Suggested text |
| --- | --- | --- | --- |
| "Jeep ride into the forest of Bhagwan Mahaveer Wildlife Sanctuary and Mollem National Park" | 8: `crested-serpent-eagle`, `flame-throated-bulbul`, `great-hornbill`, `grey-junglefowl`, `malabar-grey-hornbill`, `malabar-parakeet`, `malabar-pied-hornbill`, `malabar-whistling-thrush` | The saved Mollem page has no jeep ride or safari. It says only that a four-wheel-drive vehicle can be hired to reach two named spots. Kind `jeep-safari` and "into the forest" say more than that. The mammal records say the opposite: "No ... safari ... is stated". The park name is also not the one in the park file. | "Forest roads and paths at Mollem", kind `other` |
| "Nature trails with a local guide at Bondla" and "Forest trail walk at Bondla, with a local guide" | 9: `black-footed-grey-langur`, `gaur`, `leopard`, `malabar-giant-squirrel`, `spotted-deer`, `flame-throated-bulbul`, `malabar-grey-hornbill`, `malabar-trogon`, `sri-lanka-frogmouth` | The saved Bondla page does say treks are "conducted in the presence of a local guide", but it is Wikipedia only, with no park source. Two wordings for one thing. | "Nature trails at Bondla" |
| "Walk the paved path through the mangroves at Dr Salim Ali Bird Sanctuary, reached by ferry from Ribandar to Chorao" | 3: `lesser-whistling-duck`, `oriental-darter`, `white-bellied-sea-eagle` | The ferry is a named service, on Wikipedia only and with no citation there. The line is also more precise than a park. | "The mangrove walk at Dr Salim Ali Bird Sanctuary" |
| "Treetop watchtower above a waterhole at Cotigao, best at dawn and dusk" | `four-horned-antelope` (and M7, M8) | On Wikipedia only. Gives a time, though the basis says "No ... timing is stated". | "The watchtower at Cotigao" |

Two more "Ways to see" lines are guesses that clash with their own records: the frogmouth and the tree toad are "after dark" animals, and a trail walk in a sanctuary after dark is not known to be allowed. They are marked draft, which is honest; no change is asked.

### S3. Park notes written for the makers, not for visitors

These show on screen as written:

- "Weak link. The Wikipedia park page (read 2026-12-05) does not name it, and it prefers freshwater lakes, so this link needs evidence." (`lesser-whistling-duck`)
- "Not named on the park page, and Goa wetlands outside the park list are not covered here, so this link needs evidence." (`oriental-darter`)
- "Not named on the park page, so this link needs evidence." (`white-bellied-sea-eagle`)
- "Not named on the Bondla park page; listed from general knowledge." (`grey-junglefowl`)
- "Not named on the Mollem park page; listed from general knowledge, so it is less sure than Mhadei." (`malabar-parakeet`)
- "Not named on the Bondla park page; listed from general knowledge, so it is less sure than Mollem." (`malabar-pied-hornbill`)
- "Listed from general knowledge only." (`bicoloured-frog` twice, `crested-serpent-eagle` twice, `malabar-whistling-thrush` twice)
- "Park link not confirmed yet." (`bengal-monitor`)

Fix: where the evidence file now says confirmed or likely, drop the note. Elsewhere use one line: "Park not confirmed yet." The other notes ("Very seldom seen here.", "Active at night, so very seldom seen on a day visit.") are fine.

### S4. Single records

| Slug | Finding | Fix |
| --- | --- | --- |
| `leopard` | "Mollem is known for a rare black form." reads as checked fact. The only basis is the Mollem Wikipedia page, which cites a tour company's site. | "Look for: Pugmarks on forest tracks." Or, if the owner wants to keep it: "A black form has been reported at Mollem." |
| `leopard` | The photo is an African leopard ("Male leopard in the Maasai Mara"). Right species, wrong continent. Shared with Kerala. | Use a photo of a leopard in India. See the sixth decision. |
| `olive-ridley-turtle` | "Bring: A red-light torch and a quiet manner." and "Best time: Night or early morning on a nesting beach." point visitors to nesting beaches at night. | Remove the "Bring" row. See the fifth decision. |
| `indian-pangolin` | Photo: the animal walks on paving stones beside a hedge in daylight, in Kandy, Sri Lanka. Not a natural setting; wild or kept is not stated. 600 pixels wide at source. | Replace if a wild, larger photo exists. |
| `four-horned-antelope` | Photo is 390 by 405 pixels at source and soft. Category "Mammals of the Nilgiri Mountains"; wild or zoo is not stated. No horns are visible, so it does not show the feature the record tells visitors to look for. | Replace, or hold the animal (second decision). |
| `mugger-crocodile` | Photo: stacked rocks beside a small green pond. It looks like an enclosure. The file page gives no place ("bring on the heat, willya?"). Shared with Kerala. | Replace with a photo that names a wild place. |
| `barking-deer` | Goa's record says "Indian muntjac"; Kerala's says "Barking deer". Kerala's wins in the build, and is the name people in Goa use. | Set Goa's `common_name` to "Barking deer" so the two records agree. |
| `hump-nosed-viper` | Goa's record says "Hump-nosed pit viper"; Kerala's says "Hump-nosed viper" (also iNaturalist's name). | Set Goa's `common_name` to "Hump-nosed viper". |
| `malabar-pit-viper` | Spotting basis says "0 GBIF records since 2015". That is an effect of the genus change. iNaturalist has 33 research-grade records in Goa under the new name. | Re-run the count under the new name; the score of 1 may rise. |
| `barking-deer` | Spotting basis says "0 GBIF records ... (under the older name)". iNaturalist also has 0 for the whole genus in Goa. | Leave the score. Say in the basis that no sighting records exist under either name. |
| `spotted-deer` | Score 5, "herds roam the forest at Bondla". The saved Bondla page describes a zoo inside the sanctuary. iNaturalist has 11 research-grade records in Goa. | Check that the Bondla herds are wild before keeping 5; otherwise 3. |
| `indian-ocean-humpback-dolphin` | Score 2, but 54 research-grade records in Goa, more than the gaur. Counted as fine; noted only. | Consider 3 once a boat-free way to see it is sourced. |
| `bonnet-macaque` | "Bring: Bags you can close." is advice about monkeys taking food. Mild, but the rule is no tips. | "Bring: Nothing special." or remove the row. |
| `white-bellied-sea-eagle` | The bird is right, and the file's category is right. The file's title and description call it "Ceylon Fish Eagle", which a visitor following the credit link will see. | No change needed. Replace only if a better-labelled photo is at hand. |
| `black-footed-grey-langur` | `states/goa/public/photos/` holds a different, 343-pixel photo for this slug, and Goa's `commons.json` credits it to another author. Kerala's photo (iNaturalist 162183689, Daniel S. Katz, CC BY 4.0) is the one that should show. | Delete the Goa-side copies for shared slugs (`barking-deer`, `black-footed-grey-langur`, `flame-throated-bulbul`, `grey-slender-loris`, `hump-nosed-viper`) or make sure the build never reads them or their credits. |

### S5. Parks file

| Park | Name | Kind | Position inside Goa's outline | Note |
| --- | --- | --- | --- | --- |
| `bhagwan-mahaveer-mollem` | Bhagwan Mahaveer Sanctuary and Mollem National Park | wildlife-sanctuary (draft; the reason is given) | Yes (74.2586, 15.3736) | Fine |
| `bondla` | Bondla Wildlife Sanctuary | wildlife-sanctuary | Yes (74.1136, 15.4268) | Fine |
| `cotigao` | Cotigao Wildlife Sanctuary | wildlife-sanctuary | Yes (74.2060, 14.9760) | Fine |
| `mhadei` | Mhadei Wildlife Sanctuary | wildlife-sanctuary | Yes (74.1708, 15.5717) | **Should fix.** "Proposed tiger reserve. Not notified yet." exists only inside `kind.basis`. No field carries it to the screen. Add it as a visible note, or confirm the app shows `kind.basis`. |
| `netravali` | Netravali Wildlife Sanctuary | wildlife-sanctuary | Yes (74.2561, 15.1085) | Fine |
| `salim-ali` | Dr Salim Ali Bird Sanctuary | bird-sanctuary | Yes (73.8575, 15.5146) | Fine |

Outline bounds: longitude 73.6754 to 74.3365, latitude 14.9006 to 15.8008. All six points were also tested against the outline polygon itself, not only the box. All six radius values match the stated areas.

## 4. Fine (9 records)

`bengal-tiger`, `dhole`, `grey-slender-loris`, `indian-ocean-humpback-dolphin`, `indian-rock-python`, `malayan-night-heron`, `sambar`, `sloth-bear`, `smooth-coated-otter`.

Status honesty, all 40: every fact marked `sourced` has a URL and a date, and no `draft` fact carries a URL. The one odd case is honest: `malabar-pit-viper` reads its risk from the Wikidata item under the snake's older name (Q2477212), and says so.

Photo credits, all 40: every credit has an author and a licence that is CC0, public domain, CC BY or CC BY-SA. The bonnet macaque's author is "assumed" by Commons ("No machine-readable author provided").

## 5. Could not check

| Slug | What | Why |
| --- | --- | --- |
| `bengal-tiger`, `sloth-bear` | Lives in Goa, from iNaturalist | 0 research-grade records in Goa (tiger: 0 of any grade; bear: 1 unverified). iNaturalist hides the exact place of threatened animals, which can drop them from a state count. The evidence file confirms both from official reports, so no action. |
| `four-horned-antelope`, `indian-pangolin`, `barking-deer` | Lives in Goa | 0 iNaturalist records in Goa of any grade (barking deer: 0 for the whole genus). The evidence file has only a compiled checklist for each ("likely"). The pangolin and barking deer are widely known from Goa; the antelope is the doubtful one. |
| `malabar-parakeet` | Risk | iNaturalist shows no Red List status for it. Wikidata says Least Concern, from a reference read in January 2020. The record's LC is very likely right but was not confirmed on a second source. |
| `king-cobra` | Risk of the Western Ghats species | Neither iNaturalist nor Wikidata has one. |
| `four-horned-antelope`, `indian-pangolin`, `mugger-crocodile` | Whether the photographed animal was wild | The file pages do not say. |
| 28 records outside the deep check | "Matches the English label of the Wikidata item" | Only the 12 deep-check items were opened on Wikidata. |
| All 40 | Seasons, times of day, calls and food in "How to spot" | Read against general knowledge only. No field guide or park site was on the allowed host list. Every such fact is marked draft. |
| All 40 | Wikipedia links | Not opened; the host was not allowed. |
| 6 parks | Names against Wikidata | Park items were not fetched. Names were read in the file and against the saved Wikipedia pages only. |

## 6. All 40 at a glance (iNaturalist, 6 Dec 2026)

"Goa count" is research-grade records in place 10791. "Red List" is the status iNaturalist shows with authority "IUCN Red List".

| Slug | iNaturalist name | Goa count | Record risk | Red List on iNaturalist |
| --- | --- | --- | --- | --- |
| `barking-deer` | Northern Red Muntjac | 0 | LC | LC |
| `bengal-monitor` | Bengal Monitor | 84 | NT | NT |
| `bengal-tiger` | Tiger (species level) | 0 | EN | EN |
| `bicoloured-frog` | Bicolored Frog | 7 | LC | LC |
| `black-footed-grey-langur` | Malabar Sacred Langur | 164 | LC | LC |
| `bonnet-macaque` | Bonnet Macaque | 165 | VU | VU |
| `crested-serpent-eagle` | Crested Serpent-Eagle | 37 | LC | LC |
| `dhole` | Dhole | 2 | EN | EN |
| `flame-throated-bulbul` | Flame-throated Bulbul | 48 | LC | LC |
| `four-horned-antelope` | Four-horned Antelope | 0 | VU | VU |
| `gaur` | Gaur | 27 | VU | VU |
| `great-hornbill` | Great Hornbill | 13 | VU | VU |
| `grey-junglefowl` | Grey Junglefowl | 11 | LC | LC |
| `grey-slender-loris` | Grey Slender Loris | 9 | NT | NT |
| `hump-nosed-viper` | Hump-nosed Viper | 160 | LC | LC |
| `indian-ocean-humpback-dolphin` | Indian Humpback Dolphin | 54 | EN | EN |
| `indian-pangolin` | Thick-tailed Pangolin | 0 | EN | EN |
| `indian-rock-python` | Indian Python | 91 | NT | NT |
| `king-cobra` | Northern King Cobra (record's name); Western Ghats King Cobra (Goa's animals) | 0; 5 | VU | VU; none |
| `leopard` | Leopard | 6 | VU | VU |
| `lesser-whistling-duck` | Lesser Whistling-Duck | 235 | LC | LC |
| `malabar-giant-squirrel` | Indian Giant Squirrel | 119 | LC | LC |
| `malabar-gliding-frog` | Malabar Gliding Frog | 84 | LC | LC |
| `malabar-grey-hornbill` | Malabar Grey Hornbill | 125 | VU | VU |
| `malabar-parakeet` | Malabar Parakeet | 18 | LC | none shown |
| `malabar-pied-hornbill` | Malabar Pied Hornbill | 117 | NT | NT |
| `malabar-pit-viper` | Malabarian Pit Viper | 33 | LC | LC |
| `malabar-tree-toad` | Malabar Tree Toad | 9 | LC | LC |
| `malabar-trogon` | Malabar Trogon | 38 | LC | LC |
| `malabar-whistling-thrush` | Malabar Whistling-Thrush | 18 | LC | LC |
| `malayan-night-heron` | Malayan Night Heron | 1 | LC | LC |
| `mugger-crocodile` | Mugger Crocodile | 135 | VU | VU |
| `olive-ridley-turtle` | Olive Ridley Sea Turtle | 10 | VU | VU |
| `oriental-darter` | Oriental Darter | 97 | LC | LC |
| `sambar` | Sambar | 8 | VU | VU |
| `sloth-bear` | Sloth Bear | 0 | VU | VU |
| `smooth-coated-otter` | Smooth-coated Otter | 33 | VU | VU |
| `spotted-deer` | Chital | 11 | LC | LC |
| `sri-lanka-frogmouth` | Sri Lanka Frogmouth | 37 | LC | LC |
| `white-bellied-sea-eagle` | White-bellied Sea-Eagle | 161 | LC | LC |

- Risk: 38 of 40 match. No blank risk in Goa's records. The two that could not be matched are in section 5.
- Very few records: `malayan-night-heron` (1), `dhole` (2), `leopard` (6), `bicoloured-frog` (7), `sambar` (8). None looks like a wrong identification; all are known from the Western Ghats of Goa and carry low scores.
- Hidden scientific names that iNaturalist now writes differently (never on screen, but they matter to any refresh that matches by name): `king-cobra` (new species name for the Western Ghats), `smooth-coated-otter` (genus Lutra on iNaturalist), `white-bellied-sea-eagle` (genus Icthyophaga on iNaturalist).

## 7. The 12 deep checks

Chosen for: a recent split or renaming (king cobra, barking deer, Malabar pit viper, langur, bulbul, loris), a lookalike (hump-nosed viper), a threatened animal (tiger, dolphin, turtle), a coast animal (dolphin, turtle), or a risk that changed or could not be matched (tree toad, parakeet).

| Slug | Wikidata item: label, scientific name, Red List (P141) | Matches the record | Has the taxonomy moved, and what it means |
| --- | --- | --- | --- |
| `king-cobra` | Q48186: "king cobra", Ophiophagus hannah, VU (reference read Jan 2023) | Yes, all three | **Moved.** Split in 2024. Goa's animals are Ophiophagus kaalinga (Q130581069, no English label, no status). Name on screen can stay. Photo is of another of the new species (M4). Risk: VU is the status of the old, broad species; owner's call. |
| `barking-deer` | Q3867231: label is the scientific name, Muntiacus vaginalis; English article "Northern red muntjac"; LC | Scientific name and risk yes. The on-screen name is not on Wikidata, and the record says so (draft). | Partly. iNaturalist folds "Muntiacus malabaricus" into this species. Commons files the record's photo under Muntiacus malabaricus. So some sources treat south Indian animals as a separate species. The photo is from Nagarahole, the same region as Goa, so it is the right animal either way. Risk LC stands. No action beyond the name fix in S4. |
| `malabar-pit-viper` | Q109232820: "Malabar pit viper", Craspedocephalus malabaricus, no status. Old-name item Q2477212 (Trimeresurus malabaricus): LC (Jan 2023) | Yes. The record reads risk from the old item and says so. | Moved genus (Trimeresurus to Craspedocephalus); Wikidata and iNaturalist both use the new one. iNaturalist: LC, 33 records in Goa. Name, photo (Silent Valley, Kerala) and risk are fine. The Wikidata item also lists `Malabar Pit Viper Goa.jpg`, not viewed, which might suit Goa better. |
| `black-footed-grey-langur` | Q980085: label is the scientific name, Semnopithecus hypoleucos; alias "Black-footed gray langur"; LC (Jan 2023) | Yes. Name is draft, correctly. | Langurs were split several ways; Wikidata carries two iNaturalist ids for this item. iNaturalist's current name is "Malabar Sacred Langur", 164 records in Goa, LC. The photo is a research-grade record of this species from Nalkeri Forest, Karnataka, and shows the black hands and feet. Fine; see OQ-2 for the name. |
| `hump-nosed-viper` | Q2715959: label is the scientific name, Hypnale hypnale; alias "Hump-nosed pit viper"; LC (Jan 2023) | Yes | Not moved. iNaturalist: "Hump-nosed Viper", 160 records in Goa. Photo is the Wikidata image, labelled as this species in Kerala, and shows the upturned snout. Fine apart from M7. |
| `indian-ocean-humpback-dolphin` | Q3017051: "Indian Ocean humpback dolphin", Sousa plumbea, Endangered (the item uses Q96377276, checked: "endangered") | Yes, all three | Split from the Indo-Pacific humpback dolphin some years ago; settled. iNaturalist: EN, 54 records in Goa. Photo is from Oman, same species, wild, at sea. Fine. |
| `olive-ridley-turtle` | Q282385: label is the scientific name, Lepidochelys olivacea; alias "Olive ridley turtle"; VU (Jan 2023) | Yes. Name is draft, correctly. | Not moved. iNaturalist: VU, 10 records in Goa. The Wikidata image is the injured turtle (M1), so the same photo will come back if the photo step simply takes the item's image. |
| `malabar-tree-toad` | Q2715878: label is the scientific name, Pedostibes tuberculosus; alias "Malabar Tree Toad"; two statements: Endangered (normal rank, 2023) and LC (preferred rank, read Nov 2025) | Yes. The record uses the preferred, newer one and says so. | Name not moved. **Risk moved** from Endangered to Least Concern. iNaturalist agrees on LC. Older pages still say Endangered, so expect visitor flags. Photo: M3. |
| `grey-slender-loris` | Q262590: label is the scientific name, Loris lydekkerianus; alias "Gray slender loris"; NT (Jan 2023) | Yes | Not moved. iNaturalist: NT, 9 records in Goa. Photo is from Tamil Nadu, wild, at night. Fine. |
| `bengal-tiger` | Q80952: "Bengal tiger", Panthera tigris tigris (subspecies), Endangered (reference read Dec 2021) | Yes | Not moved for our purpose. The Red List assesses the tiger as one species, EN, and iNaturalist shows the same. Photo is from Madhya Pradesh, wild. Fine. |
| `flame-throated-bulbul` | Q83024430: "Flame-throated Bulbul", Rubigula gularis, LC (reference read Dec 2021) | Yes | Moved earlier (split from the black-crested bulbul, new genus); both sources agree now. iNaturalist: LC, 48 records in Goa. Fine apart from S2. Older lists use "Black-crested Bulbul" for the same bird. |
| `malabar-parakeet` | Q1007526: "Blue-winged Parakeet", Psittacula columboides; alias "Malabar parakeet"; LC (reference read Jan 2020) | Yes. Name is draft, correctly. | Not moved on either source. iNaturalist uses "Malabar Parakeet", 18 records in Goa, and shows no Red List status, so LC rests on Wikidata's 2020 reading alone. The description is wrong (M5). |

## 8. Network log

| Host | Requests | Result | Spacing |
| --- | --- | --- | --- |
| `api.inaturalist.org` | 131 (1 place search, 40 taxon searches, 40 taxon details, 40 Goa counts, 10 follow-ups) | All 200 | One at a time, 2.6 s or more apart |
| `commons.wikimedia.org` | 2 batched calls (20 and 19 file titles; `action=query&prop=imageinfo\|categories&iiprop=extmetadata\|size`) | Both 200 | 5 s apart |
| `www.wikidata.org` | 15 (`Special:EntityData/<QID>.json`: 13 for the deep checks, plus Q96377276 and Q130581069) | All 200 | 6.5 s apart |

- User-Agent on every request: `CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)`.
- No 401, 403 or 429 from any host. No retries. No other host was contacted. TLS checks stayed on.
- Window: 04:34 to 04:45 UTC, 6 Dec 2026.
- Commons file pages were read as data through the API, not as web pages. Photo files on Commons were not downloaded; the local copies were viewed.
