# Audit M5: the 74 "More to spot" records

An independent check of the 74 light records in `data/curated/animals-more/`, made on 5 Dec 2026 before anything is published. It asks the owner for four small decisions.

## For decision

### Summary

- **What:** 9 records must be fixed before publishing, 24 should be fixed, 38 are fine, and 3 could not be fully checked.
- **For whom:** The owner, who decides what ships. The coding agent, who fixes records from the lists below.
- **Why now:** These records are about to be shown to the public, and herpers will check them closely.
- **Scope:** Photo, name, presence in Kerala, the "look for" line and `kind` for all 74. Risk and taxonomy for 15. Nothing was edited.
- **Biggest risk:** Two photos show dead animals and two show zoo animals. Also, Wikipedia stopped answering after 10 pages, so the name check for the other 64 rests on iNaturalist and on the auditor's own knowledge.

### Decisions needed

Each row is a real choice. The fixes that have only one sensible answer are below the divider.

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| D1. Seven records show no risk because Wikidata has none, yet the IUCN Red List has one (three are Endangered). See 3.1 | A) Leave blank · B) Fill in by hand from the Red List, with the source · C) Hold these records back | B: an Endangered frog shown with no risk misleads | Not asked yet. Built as: filled from the status iNaturalist shows (it names the IUCN Red List as its authority), marked as not compared with the Red List itself. Owner may change. |
| D2. Name for `northern-red-muntjac`. See 6, row 14 | A) Keep "Northern red muntjac" · B) "Barking deer" · C) Move the record to the split species, "Malabar red muntjac" | B: the name Kerala visitors use. It keeps the Red List species and its risk | Not asked yet. Built as B ("Barking deer"). Owner may change. |
| D3. Two photos carry the photographer's name on the image (`indian-cobra`, `brown-fish-owl`) | A) Replace both · B) Crop the mark off both and say "cropped" in the credit | Replace the cobra (it is also only 320 px wide). Crop the owl | Not needed if both are replaced with clean photos; a replacement is being sought for both. |
| D4. `kind` for `black-coral-snake` is "cobra or krait". A coral snake is neither | A) Keep · B) Rename the kind "cobra, krait or coral snake" · C) Use "other snake" | B: true to the animal, and still marks it as one of the dangerous group | Not asked yet. Built as: this record's kind is "coral snake" (kinds are per record). Owner may change. |

### What changed since last version

- 5 Dec 2026, coordinator: the text, risk, name and kind fixes below were applied (17 look-for lines, 8 risk categories, "Barking deer", "Wayanad keelback"). Photo replacements are recorded in `data/curated/animals-more/NOTES-M5-photos.md`. The audit's findings below are left as written.

### Open questions

- Should the Wikipedia check be run again for the 64 records it missed, once the rate limit clears? (OQ-1)
- Is `kind` shown on screen? If not, D4 and the "stream frog" note matter less. (OQ-2)

--- Below this line: build details for the coding agent ---

## 1. How the audit was done

One pass, no second round. The makers' notes (`NOTES-M3a.md`, `NOTES-M3b.md`) were not read.

- **Photos.** All 74 files `public/photos/<slug>-1200.webp` were opened and looked at.
- **Photo file pages.** Commons pages were read through the Commons API (description, categories, size). 60 of 67 were read. iNaturalist observations were read through the iNaturalist API. All 7 were read.
- **Names.** Wikipedia summaries were read for 10 records only (see 7). For all 74, the scientific name was looked up in iNaturalist's taxonomy, and the English name compared.
- **Kerala.** For all 74, the number of research-grade iNaturalist records inside Kerala (place 9627) was read. Every species has some: the lowest is 7 (`spotted-earth-snake`), then 10 (`two-lined-black-earth-snake`).
- **Look-for lines and kind.** Judged against the photo and against the auditor's own knowledge. Where a point rests only on own knowledge it says "own knowledge".
- **Deep checks.** The Wikidata item of 15 records was opened and property P141 read.

What no line contains: safety advice, a scientific name, a place name, or anything more precise than a park. This was checked for all 74.

Venomous snakes (`anamala-pit-viper`, `large-scaled-pit-viper`, `hump-nosed-viper`, `russells-viper`, `indian-cobra`, `common-krait`, `black-coral-snake`): no line invites the reader to go close or to handle the animal.

## 2. Must fix before publishing (9)

| # | Slug | What is wrong | Evidence | Suggested fix |
| --- | --- | --- | --- | --- |
| 1 | `western-ghats-flying-lizard` | The photo shows a dead lizard pinned to a tree trunk. Two pins with round heads hold the wing flaps open, and the belly is open. The file is also only 480 x 640 px. | The photo itself: `public/photos/western-ghats-flying-lizard-1200.webp`. The Commons page could not be read (see 7). | Replace with a photo of a live animal. Also drop "rests head-down" from the line: these lizards cling head-up (own knowledge). Suggested line: "A small lizard that glides between tree trunks on wing-like flaps of skin along its sides, and is hard to see when it clings to bark." |
| 2 | `indian-black-turtle` | The photo is of a dead turtle. The observer wrote "Found dead. Don't know the reason for death." and iNaturalist marks it Dead. The head is not visible. | https://api.inaturalist.org/v1/observations/231824481 | Replace with a live animal. The line says "high, rounded shell", which is doubtful (own knowledge: the shell is fairly low with three ridges). Suggested line: "A dark turtle with three low ridges along its shell, often with pale marks on the head, found in ponds and slow rivers." |
| 3 | `indian-cobra` | The photographer's name is printed on the image (green text, lower right). The file is only 320 x 531 px. | The photo itself, and https://commons.wikimedia.org/wiki/File:Cobra_hood.jpg (size 320 x 531). | Replace (see D3). |
| 4 | `brown-fish-owl` | The photographer's name is written across the lower right corner of the image. | The photo itself. File page: https://commons.wikimedia.org/wiki/File:Brown_fishing_owl.jpg | Crop the bottom strip, or replace (see D3). The ear tufts named in the line do not show in this photo. |
| 5 | `indian-crested-porcupine` | Zoo photo. Taken from above with flash, on a bare concrete floor. | https://commons.wikimedia.org/wiki/File:Hystrix_indica_(Indian_Crested_Porcupine)_at_IG_Zoological_park,_Visakhapatnam_03.JPG (category "Hystrix indica in Indira Gandhi Zoological Park") | Replace with a wild animal. |
| 6 | `indian-spotted-chevrotain` | Zoo photo (Singapore Zoo). The file page says it was first posted as a greater mouse-deer, and it sits in a category for a third species. The crop cuts off the nose and most of the body. The spotted coat does fit this animal. | https://commons.wikimedia.org/wiki/File:Moschiola_indica_in_Singapore_Zoo.jpg (credit: "originally posted to Flickr as Greater Mouse Deer"; categories "Moschiola indica" and "Tragulus kanchil in Singapore Zoo") | Replace with a wild animal photographed in India. Consider adding "mouse deer" to the line, the name Kerala visitors use. |
| 7 | `walls-vine-snake` | The file page does not say the photo shows this species. It names the green vine snake under its old, wider name, and the place is Kalakkad Mundanthurai Tiger Reserve, Tamil Nadu. After the 2020 split, a second green vine snake also lives in the dry lowlands of that region (own knowledge), so the photo cannot be pinned to this species. The snake is also gaping at the camera, which suggests it was disturbed. | https://commons.wikimedia.org/wiki/File:Green_vine.jpg (description "Green vine (Ahaetulla nasuta)", category "Ahaetulla nasuta"). Wikidata item Q102109396 uses the same file. | Replace with a research-grade iNaturalist photo identified as this species, from Kerala south of the Palghat Gap. |
| 8 | `fungoid-frog` | The line is false for this frog. It says "rough, mottled brown skin". The animal, and the record's own photo, has a smooth orange-red back, black sides and yellow-banded legs. | The photo itself. File page: https://commons.wikimedia.org/wiki/File:Hylarana_malabarica-Madayippara.jpg. Colour of the species: own knowledge. | New line: "A frog with a smooth orange-red back, black sides and yellow bands on its legs, found on the forest floor and near pools." Also fix the risk (section 6, row 7) and see the note on `kind` in 3.5. |
| 9 | `black-coral-snake` | The line is false. It says "glossy black snake with a bright red or orange head". The head is black with pale marks; it is the belly that is red (own knowledge, and the photo). The record's photo shows the striped form: red with five black stripes. Line and photo contradict each other. | The photo itself. Wikipedia summary read: https://en.wikipedia.org/api/rest_v1/page/summary/Calliophis_nigrescens ("black coral snake or striped coral snake"). | New line: "A slim, glossy snake with a bright red belly. Some are plain dark above, others are red with five black stripes, like the one in the photo." For `kind`, see D4. |

## 3. Should fix (24)

### 3.1 Risk is blank but the Red List has a value (7, see D1)

iNaturalist shows a status with the authority "IUCN Red List" for these. The records have no `risk_category`.

| Slug | Red List status seen on iNaturalist | Also |
| --- | --- | --- |
| `beautiful-dancing-frog` | Endangered | |
| `kallar-dancing-frog` | Endangered | |
| `wayanad-night-frog` | Endangered | |
| `urban-golden-backed-frog` | Vulnerable | No English Wikipedia page, so the card has no link. `kind` "stream frog" is doubtful: the file page says it lives in open water in towns. |
| `vub-night-frog` | Vulnerable | The name is a bare acronym, but it is the only English name in use. Keep. |
| `malabar-torrent-toad` | Vulnerable | Line says "pale patches". The photo and file page show red and yellow. Suggested: "A small black toad with red and yellow patches on its underside, sitting on wet rocks beside fast streams." |
| `large-scaled-pit-viper` | Near Threatened | Line says "green to brownish". The snake is bright green (own knowledge, and the photo). Suggested: "A bright green snake with a broad head covered in large scales, coiled on low branches." |

Evidence: `https://api.inaturalist.org/v1/taxa?q=<scientific name>` for each. The status should be confirmed on the Red List itself before it is entered.

### 3.2 Name (3)

| Slug | Issue | Suggested fix |
| --- | --- | --- |
| `northern-red-muntjac` | A Kerala visitor knows this animal as the barking deer. The photo's Commons category uses the split species name. | See D2. |
| `anamala-pit-viper` | Three sources give three names: Wikidata and iNaturalist "Anamala pit viper", Wikipedia "Malabarian pit viper". Visitors know this snake as the Malabar pit viper, which it was counted as until the recent split. | Keep the name, and end the line with "Long known as the Malabar pit viper." |
| `wynad-keelback` | Spelt "Wynad" here, while `wayanad-bush-frog` and `wayanad-night-frog` use "Wayanad". The file page could not be read (see 7); its file name uses a different genus name for the same snake. | "Wayanad keelback". |

### 3.3 Photo (6)

| Slug | Issue | Suggested fix |
| --- | --- | --- |
| `wild-boar` | The photo shows a European wild boar in a European wood. The Indian animal looks different: thinner coat, a mane along the back (own knowledge). File page not read (see 7). | Replace with a photo taken in India. |
| `indian-grey-mongoose` | The file page puts the photo in zoo categories ("Mammals in the Nehru Zoological Park", "Herpestidae in zoos"). The animal looks free-living, but a hose lies in the foreground. Risk is also blank. | Replace with a clearly wild animal. |
| `travancore-wolf-snake` | The snake appears to sit in a brown tub or bucket. iNaturalist does not mark it captive. Identity is sound (seven identifiers agree). | Pick another photo from the same observation, or another observation. |
| `common-krait` | Taken indoors on wooden boards. 694 px wide, with a coloured line along two edges. | Replace when a better one is found. |
| `black-footed-grey-langur` | 343 x 494 px. Too small for a detail photo. | Replace with a larger photo. |
| `chequered-keelback` | 640 x 351 px. | Replace with a larger photo. |

### 3.4 Look-for line (8)

| Slug | Issue | Suggested line |
| --- | --- | --- |
| `spotted-earth-snake` | Says "pale spots". The photo shows red spots. | "A small, shiny dark snake with a blunt tail and red spots along its sides, found in damp soil." |
| `stripe-necked-mongoose` | Says "grey-brown". The photo shows a grey head, a rusty body and a black tail tip. | "A large mongoose with a grey head, a rusty-brown body, a black stripe on each side of the neck and a black tail tip." |
| `western-tree-frog` | Says "darker stripes on its back" and "walls". The photo shows a plain back. Stripes and walls fit the common tree frog of towns better (own knowledge). File page not read (see 7). | "A slim, yellowish-brown tree frog with long legs and large toe pads, resting on leaves and stems near water." |
| `jayarams-bush-frog` | Does not say the frog is green, its clearest mark. "Low plants" is doubtful (own knowledge: it calls from higher up). | "A small, bright green bush frog with a yellowish underside that calls from shrubs and trees at night." |
| `elliots-forest-lizard` | "A ridge of spines along its back" overstates it. The photo shows a few spines behind the head. | "A small forest lizard with a white spot under the eye and a few spines behind the head. Breeding males turn black with an orange-red head." |
| `trinket-snake` | "A delicate pattern of fine lines and spots" is vague and does not match the photo. | "A slim brown snake with two short black streaks on the neck and a dark stripe along each side towards the tail." |
| `painted-globular-frog` | "Small pointed head" is doubtful: the snout is short and rounded (own knowledge). | "A round, plump frog with a short snout and red-brown patches on a grey back, hiding in tree holes or on the ground." |
| `indian-brown-mongoose` | Gives no mark to tell it by. "Reddish-brown" is doubtful and fits the stripe-necked mongoose better. | "A dark brown mongoose with black legs and a bushy, pointed tail, living in hill forests." |

### 3.5 Notes that do not change a record's group

- **`kind` "stream frog"** for `fungoid-frog` is doubtful (own knowledge: a forest-floor frog that breeds in pools). "Other frog" is safer.
- **Small photos** that are still usable: `asian-fairy-bluebird` (563 px wide), `golden-fronted-leafbird` (572), `crimson-backed-sunbird` (600), `northern-red-muntjac` (729).
- **Photos from outside India** that show the right species: `common-kingfisher` (Israel), `red-whiskered-bulbul` (China), `asian-fairy-bluebird` and `greater-racket-tailed-drongo` (Thailand), `indian-paradise-flycatcher` (Pakistan), four from Sri Lanka (`brahminy-kite`, `chestnut-headed-bee-eater`, `orange-minivet`, `common-green-forest-lizard`). Local birds can differ slightly.
- **`nilgiri-keelback`**: the photo comes from a figure in a 2023 paper and is soft when enlarged. Identity is very sound.
- **Other blank risks** (no status seen on iNaturalist either): `anamala-pit-viper`, `elliots-forest-lizard`, `indian-grey-mongoose`, `malabar-vine-snake`, `nilgiri-keelback`, `trinket-snake`, `walls-vine-snake`, `wynad-keelback`. Some may have a Red List entry under an older name. Not checked.
- **Scientific names** in `fungoid-frog` and `urban-golden-backed-frog` follow iNaturalist. Wikidata and Commons use other genus names for the same species. Not shown on screen, so no action.

## 4. Fine (38)

- **Reptiles (8):** `common-green-forest-lizard`, `hump-nosed-viper`, `malabar-vine-snake`, `nilgiri-keelback`, `oriental-rat-snake`, `peninsular-rock-agama`, `russells-viper`, `two-lined-black-earth-snake`.
- **Amphibians (5):** `anils-bush-frog`, `kerala-warty-frog`, `skittering-frog`, `variable-bush-frog`, `wayanad-bush-frog`.
- **Mammals (3):** `asian-palm-civet`, `grey-slender-loris`, `jungle-palm-squirrel`.
- **Birds (22):** `asian-fairy-bluebird`, `black-hooded-oriole`, `black-rumped-flameback`, `blue-tailed-bee-eater`, `brahminy-kite`, `changeable-hawk-eagle`, `chestnut-headed-bee-eater`, `common-kingfisher`, `crested-honey-buzzard`, `crimson-backed-sunbird`, `flame-throated-bulbul`, `golden-fronted-leafbird`, `greater-racket-tailed-drongo`, `grey-fronted-green-pigeon`, `indian-paradise-flycatcher`, `jungle-owlet`, `malabar-barbet`, `nilgiri-flowerpecker`, `orange-minivet`, `plum-headed-parakeet`, `red-whiskered-bulbul`, `vernal-hanging-parrot`.

"Fine" means: the file page names the species, the photo looks like it and is suitable, the name matches iNaturalist, the species is recorded in Kerala, and the line and kind hold up. For most of these the Wikipedia page was not read (see 5).

## 5. Could not check

**Photo file page not read (3 records with nothing else wrong).** Commons refused before these were reached. The photos were looked at and show the right bird.

| Slug | File page not read |
| --- | --- |
| `white-cheeked-barbet` | https://commons.wikimedia.org/wiki/File:White-cheeked_Barbet,_Bengaluru,_05_FEB_2017.jpg |
| `white-throated-kingfisher` | https://commons.wikimedia.org/wiki/File:Halcyon_smyrnensis_-_White-throated_kingfisher_02.jpg |
| `yellow-browed-bulbul` | https://commons.wikimedia.org/wiki/File:Yellow-browed_Bulbul,_Thattekad,_Vimal_Rajyaguru,_01.jpg |

The same gap applies to four records already listed above: `western-ghats-flying-lizard`, `western-tree-frog`, `wild-boar`, `wynad-keelback`.

**Wikipedia page not read (64 records).** Read for 10 only: `anamala-pit-viper`, `anils-bush-frog`, `asian-fairy-bluebird`, `asian-palm-civet`, `beautiful-dancing-frog`, `black-coral-snake`, `black-footed-grey-langur`, `black-hooded-oriole`, `black-rumped-flameback`, `malabar-barbet`. All 10 pages are about the right species. For the other 63 with a link, the check "is the page about this species, not a genus or another species" was not done. Every link's title is a species name or a species' common name, and iNaturalist points the same species at the same title in all but two cases: `fungoid-frog` (iNaturalist gives no title) and `oriental-rat-snake` (iNaturalist uses the scientific name as the title). `urban-golden-backed-frog` has no link at all.

## 6. Deep checks (15)

Picked by the rule: 5 snakes and 4 frogs with lookalikes or recent splits, 4 birds, 2 mammals. Risk is `risk_category` in the record against P141 on the record's Wikidata item, opened at `https://www.wikidata.org/wiki/Special:EntityData/<QID>.json`. Taxonomy notes are own knowledge unless a source is named.

| # | Slug (QID) | Risk: record / Wikidata | Has the taxonomy moved? | What it means |
| --- | --- | --- | --- | --- |
| 1 | `anamala-pit-viper` (Q118489339) | blank / none. Agree. | Yes. Split from the Malabar pit viper in a recent revision. iNaturalist now lists three: Malabarian (1,789 records), Anamala (191), Travancore (71). The three are told apart mostly by where they live. | The record's five parks all lie in this species' range. The photo is labelled as this species but its place is given only as "India". Acceptable. Name: see 3.2. No Red List entry under this name. |
| 2 | `malabar-vine-snake` (Q102109394) | blank / none. Agree. | Yes. One green vine snake became several in 2020. | Photo is sound: research grade, Kerala, three identifiers agree. It shows the head only. Wikidata has no photo for this item. |
| 3 | `walls-vine-snake` (Q102109396) | blank / none. Agree. | Yes, the same 2020 split. | Photo identity not confirmed. Must fix, row 7. |
| 4 | `nilgiri-keelback` (Q122585500) | blank / none. Agree. | Yes. New genus in 2023, and the northern animals became a separate species (iNaturalist: "Northern sahyadri keelback", 57 records). Kerala animals keep this name. | Photo is from the 2023 paper, taken in Periyar: the best-sourced photo in the set. The item is new and has no risk. The older item Q2384401 holds the Wikipedia link and may hold a risk. It was not opened. |
| 5 | `black-coral-snake` (Q2934225) | LC / LC. Agree. | No recent change to this species. It has plain and striped forms. | Name sound. Photo shows the striped form. The line is wrong. Must fix, row 9. |
| 6 | `urban-golden-backed-frog` (Q18435906) | blank / none. Agree with Wikidata, but iNaturalist shows Vulnerable (IUCN). | Yes. Named in 2014 when the golden-backed frogs were split. The genus name differs between sources. | Photo sound: Ernakulam district, identified by a specialist group per the file page. Risk: see D1. No Wikipedia page. |
| 7 | `fungoid-frog` (Q28050925) | **blank / LC. Disagree.** | Yes. In 2015 the northern animals became the "wide-spread fungoid frog" (625 iNaturalist records). Kerala animals keep this name. Wikidata's name for the item differs from the record's (other genus, same species). | Set risk to LC. The LC rating may date from before the split. Photo is from north Kerala and sound. Line is wrong. Must fix, row 8. |
| 8 | `skittering-frog` (Q633639) | LC / LC. Agree. | Yes. Several lookalikes were named in 2021 and 2022. One is the Kerala skittering frog (7 iNaturalist records), described from the Thattekad area. | Name and photo sound (research grade, Bengaluru). At Thattekad, one of the record's two parks, a visitor may be looking at the lookalike. No change needed now. |
| 9 | `beautiful-dancing-frog` (Q16862979) | blank / none. Agree with Wikidata, but iNaturalist shows Endangered (IUCN). | Yes. Named in 2014 with 13 other dancing frogs. They look alike. | Wikipedia confirms the range: between the Palghat and Shencottah gaps. The photo's identity rests on the uploader's label alone; no place is given. Risk: see D1. |
| 10 | `black-rumped-flameback` (Q178434) | LC / LC. Agree. | Minor. The Sri Lankan red-backed bird is now separate. No effect in Kerala. | Wikidata's English label has a typo ("Flameblack"); the record is right. Kerala has lookalike flamebacks. The photo shows the black throat with white spots that marks this one, and was taken at Thattekad. Sound. |
| 11 | `orange-minivet` (Q605732) | LC / LC. Agree. | Yes, split from the scarlet minivet some years ago. | The file page still says "Scarlet Minivet", the old name. The bird is from Sri Lanka, where only this species lives. Sound. |
| 12 | `nilgiri-flowerpecker` (Q74106) | LC / LC. Agree. | Yes, split from the plain flowerpecker. | Photo taken at Thattekad and described as the south-west Indian form. Sound. |
| 13 | `grey-fronted-green-pigeon` (Q2984132) | LC / LC. Agree. | Yes, split from the Pompadour green pigeon. | File name uses the old name. Photo from Maharashtra, inside the range. Sound. |
| 14 | `northern-red-muntjac` (Q3867231) | LC / LC. Agree. | Contested. Some lists split the south Indian and Sri Lankan animals as the Malabar red muntjac. The Red List and iNaturalist do not. The photo's Commons category uses the split name. | Under the Red List the record is right and LC holds. The on-screen name is the problem. See D2. |
| 15 | `black-footed-grey-langur` (Q980085) | LC / LC. Agree. | Unsettled. The grey langurs have been divided in several ways. iNaturalist calls this one "Malabar Sacred Langur" and also lists the tufted grey langur (Near Threatened) for south India. | Both live in Kerala, on the wet and dry sides. The record's one park is Wayanad, near where the two meet. Worth a second look by a person. Photo is from Goa, inside the range, but too small (3.3). |

## 7. Network log

User-Agent on every request: `CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)`. One request at a time. No host was blocked by the sandbox proxy.

| Host | Requests that worked | What happened |
| --- | --- | --- |
| commons.wikimedia.org | 5 (60 files, batched 12 to a request, 2.3 s apart) | The 6th answered 429. Waited 60 s. 429 again. Stopped using the host. 7 file pages not read. |
| en.wikipedia.org | 10 (2.3 s apart) | 429 after the 5th. Waited 60 s, and the retry worked. 429 again four requests later. Stopped using the host. A second wait had begun; the script was stopped before it sent anything more. |
| www.wikidata.org | 15 (6 s apart) | No refusals. |
| api.inaturalist.org | 171 (2.3 to 2.5 s apart) | No refusals. |

The 429 message from both Wikimedia hosts was "You are making too many requests to the API". The pace was within the rule, so the limit may be shared with other traffic from the same address.
