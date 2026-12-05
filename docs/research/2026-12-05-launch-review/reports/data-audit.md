# Blind data audit (task T15)

Date: 5 December 2026. Auditor: a second model (Fable 5.2) in a fresh context.

## Summary

- **The data build now fails, on one animal.** The purple frog has no park that both lists agree on, and GBIF does not back the curated park. `npm run check:data` stops with "purple-frog: no published park". Someone must hold the frog back or swap it (plan 4.1 allows four swaps).
- **The GBIF link rule is unsafe as written.** For threatened animals, most GBIF records are iNaturalist records with hidden coordinates, about 31 kilometres off. Four small sanctuaries also have a 10 kilometre radius. Both problems would publish wrong links.
- **The curated facts mostly hold.** The two lists agree on 135 of 145 animal-to-park links, 38 of 40 categories, 23 of 25 trends and 39 of 40 spotting estimates.
- **Six facts are hidden by disputes**, and 24 park links are blocked. A further 141 entries only record parks the curated lists may be missing. They hide nothing.
- **Nothing here is "checked".** Two model passes agreeing does not make a fact checked (plan 4.4). No status was changed and no curated file was edited.

## Why the data build cannot pass yet

`npm run check:data` fails with one error: "data/curated/animals/purple-frog.json: no published park."

- The curated file lists one park, Parambikulam. The blind audit lists none, so rule (a) in plan 2.4 does not publish the link.
- There is no GBIF evidence file yet, so rule (b) does not publish it either. When there is one, it will show 2 records at Parambikulam, which is below the 3 needed.
- The build needs each animal to have a park, so it stops.

I could only make it pass by adding Parambikulam to the blind list, which I do not believe, or by editing the curated file, which the stop rule forbids. Three ways to clear it, for the coordinator or owner:

1. Swap the purple frog for another amphibian (plan 4.1 allows up to four swaps). I recommend this.
2. Remove `purple-frog.json` and ship 39 animals.
3. Have a person confirm a park from a named source, set the fact to `checked`, and remove the two purple frog entries from `disputes.json`.

Every other animal builds. I tested this in a scratch copy with the frog file removed: "Data build ok: 39 animals, 16 parks, 10 towns." One side effect to know about: the Bengal monitor's best park, Kumarakom, is not a published park until the GBIF evidence file exists.

## How the audit was done

1. I wrote `data/audit/blind.json` from the animal and park names only, from general knowledge. I did this before opening `data/curated/animals/` and before any web lookup.
2. I then read the curated files and compared them by the rules in plan 2.4 and 4.3.
3. I looked up the disagreements on Wikidata, English Wikipedia and GBIF. Every lookup, with its real URL and the date, is in `data/audit/verification.json`.
4. I read every "How to spot" and "Ways to see it" text.

Where an open source settled a disagreement in favour of the curated value, I did not raise a dispute. Those cases are listed under "Disagreements settled by a source".

## Counts

| What was compared | Curated has a value | Agree | Disputed |
| --- | --- | --- | --- |
| Risk category | 40 | 38 (blind was out of date on the other 2) | 1 (king cobra) |
| Trend direction | 25 | 23 | 2 |
| Chance of spotting (gap of 3 or more) | 40 | 39 | 1 |
| Best chance, months overlap | 29 | 29 | 0 |
| Best chance, same park | 29 | 23 | 1 |
| Animal-to-park links on the curated lists | 145 | 135 | 3 (7 more are backed by GBIF) |

Disputes in `data/audit/disputes.json`, by field (170 entries):

| Field | Entries | Effect on the build |
| --- | --- | --- |
| `risk_category` | 1 | Hides the fact |
| `trend` | 2 | Hides the fact |
| `spotting` | 1 | Hides the fact |
| `best_chance` | 1 | Hides the fact |
| `parks`, with a park | 24 | Blocks that one link, even if GBIF backs it |
| `parks_missing`, with a park | 141 | None. Records a park on the blind list only. |

The 24 blocked links are of three kinds:

- 3 links on the curated list only, with fewer than 3 GBIF records: purple frog at Parambikulam, Indian bullfrog at Peechi-Vazhani, king cobra at Vazhachal.
- 5 links on neither list that the GBIF rule alone would publish and that look wrong: grizzled giant squirrel at Thattekad, whimbrel at Thattekad and at Mangalavanam, purple frog at Thattekad, lion-tailed macaque at Eravikulam.
- 16 links on neither list at the four small sanctuaries (Mangalavanam, Kadalundi, Kumarakom, Chulannur), where the 10 kilometre radius is far larger than the sanctuary.

**One choice to confirm.** The brief says to list every park that is on one list only. The build treats a dispute with `field: "parks"` and a park as a hard block that beats GBIF evidence. Plan 2.4 says GBIF evidence should be able to publish such a link. So I used `parks` only where I think the link should stay hidden, and `parks_missing` for the 141 parks that are on the blind list only. The build ignores `parks_missing`.

Fields the curated files leave empty, so there was nothing to compare: trend for 15 animals, best chance for 11, ways to see for 4, relatives for 1.

## Disagreements settled by a source

| Fact | Blind said | Source says | Result |
| --- | --- | --- | --- |
| Oriental darter category | Near Threatened | Least Concern, 2024 assessment (Wikidata, Wikipedia) | Curated is right |
| Bicoloured frog category | Near Threatened | Least Concern, 2023 assessment (Wikidata, Wikipedia) | Curated is right |
| Bengal monitor at Kumarakom | Unsure | 46 GBIF records, none with hidden coordinates | Link backed |
| Malabar pied hornbill at Thattekad | Unsure | 177 GBIF records, 168 from eBird | Link backed |
| Great hornbill at Thattekad | Unsure | 5 GBIF records | Link backed, thinly |
| Indian rock python at Vazhachal | Unsure | 5 GBIF records, 3 from a roadkill dataset | Link backed, thinly |
| Oriental darter at Mangalavanam | Unsure | 3,167 GBIF records within 10 kilometres | Backed, but see the radius problem |
| Purple heron at Mangalavanam and Kadalundi | Unsure | 2,804 and 118 GBIF records within 10 kilometres | Backed, but see the radius problem |

## The makers' four known issues

| Issue | What I found on 5 December 2026 |
| --- | --- |
| Wikidata coordinates for Thattekad | Confirmed wrong. Wikidata is 49.0 kilometres north of the curated point. Wikipedia's article point matches the curated point. |
| Wikidata coordinates for Kumarakom | Wikidata and Wikipedia both give a point 16.6 kilometres from the curated one, inland. I think the curated point is right, but no source I could reach confirms it. It is rightly still `draft`. |
| Wikidata coordinates for Neyyar | Confirmed wrong. Wikidata is 17.6 kilometres south of the curated point. The Wikipedia article text matches the curated point. |
| Aralam renamed | Confirmed. Wikipedia says it became Aralam Butterfly Sanctuary in July 2025. The Wikidata label still says Aralam Wildlife Sanctuary, so the fetch step's label check will not match. |
| King cobra split | Confirmed. The Western Ghats animal is now *Ophiophagus kaalinga*. Its Wikidata item (Q130581069) has no Red List status. The curated file looks up the old species. |
| Purple frog moved to Parambikulam | Not supported. GBIF has 2 records in the Parambikulam radius and 4 in the Thattekad radius. All 6 are iNaturalist records with hidden coordinates. |

## The ten facts most likely to be wrong

1. **Purple frog lives in Parambikulam** (`purple-frog.json`, `parks`). The only evidence is 2 records with hidden coordinates. The Wikipedia article names no park. I could not name a park among the 16 with confidence either.
2. **Park radius of 10 kilometres for Mangalavanam, Kadalundi, Kumarakom and Chulannur** (`data/curated/parks/`, `radius_km`). Mangalavanam covers about 2.74 hectares. With this radius the GBIF rule would show whimbrel, peafowl and bonnet macaque at Mangalavanam.
3. **King cobra is Vulnerable** (`king-cobra.json`, `risk_category`). The category belongs to the species before the 2024 split. The Kerala animal has no assessment of its own. The same doubt applies to its trend.
4. **"Jeep safari in Parambikulam"** (`ways_to_see` in 13 animal files). I believe visitors tour Parambikulam in forest department vehicles, not jeeps. I cannot stand behind the row as written.
5. **"Boat ride on the Parambikulam reservoir"** (`mugger-crocodile.json`, `ways_to_see`). I cannot confirm a public boat ride runs there.
6. **Oriental darter trend is falling** (`oriental-darter.json`, `trend`). Both lists say falling, so it is not disputed. But the bird moved to Least Concern in 2024, so the "decreasing" basis is probably out of date.
7. **Great hornbill's best park is Thattekad** (`great-hornbill.json`, `best_chance`). GBIF has 5 records there, against 22 at Periyar and 20 at Parambikulam.
8. **Sri Lanka frogmouth spotting is 3 out of 10** (`sri-lanka-frogmouth.json`, `spotting`). Thattekad is the best-known place for this bird and GBIF has 2,633 records there. I estimated 6.
9. **Kadalundi is a bird sanctuary** (`kadalundi.json`, `kind`). From general knowledge it is legally the Kadalundi-Vallikkunnu Community Reserve. I could not verify this today.
10. **Bengal tiger trend is rising** (`bengal-tiger.json`, `trend`). True for India. The Red List trend for the species worldwide is falling. A visitor reading "Risk: Endangered" next to "Trend: rising" needs the scope stated. The Indian peafowl has the same scope question.

Two smaller points. The Malabar pit viper's category is marked `sourced` from Wikidata item Q2477212, but the file's own `wikidata_id` is Q109232820, which has no Red List status. The Indian bullfrog at Peechi-Vazhani and the king cobra at Vazhachal each rest on 2 GBIF records.

## A problem with the GBIF link rule (for T06)

Plan 2.4 publishes a link when GBIF has 3 or more records within the park radius. On 5 December 2026 I counted records for all 640 animal and park pairs. Two things make the rule unsafe:

- **Hidden coordinates.** iNaturalist hides the true position of threatened animals. GBIF still returns these records, with a stated error of about 31 kilometres. They made up 62 of 65 Asian elephant records at Periyar, 69 of 69 gaur records at Periyar, 77 of 83 Nilgiri tahr records at Eravikulam and 7 of 7 tiger records at Wayanad. A record like this can fall inside the wrong park, or outside the right one.
- **Radius.** The four small sanctuaries have a radius many times their size.

I suggest the fetch script drops records whose `coordinateUncertaintyInMeters` is larger than the park radius, and that the small sanctuaries get a radius near their real size. I did not change either. They are outside my paths.

## Animals I would hold back from the demo

- **Purple frog.** No park can be confirmed, it is above ground for a few days a year, and the only advice is to look on rainy nights. The build fails until it is held back or swapped.
- **King cobra**, unless the owner accepts showing it with the category hidden ("Not assessed yet"). The dispute already does this.

I would keep the bicoloured frog, Malabar gliding frog and Indian bullfrog, but their text needs the fix below.

## "How to spot" and "Ways to see it" texts

I read all 40 "How to spot" lists and all 36 "Ways to see it" lists.

**Claims that name an operator, a road, a time or a rule that I cannot stand behind**

| Text | Where | Why |
| --- | --- | --- |
| "Jeep safari in Parambikulam", "Safari drive inside Parambikulam Tiger Reserve." | 13 animals | The kind of vehicle is unconfirmed. See fact 4. |
| "Boat ride on the Parambikulam reservoir" | Mugger crocodile | Unconfirmed service. |
| "Jeep safari in Wayanad" | 8 animals | I believe these run from Muthanga and Tholpetty, but they are sometimes suspended. Unconfirmed today. |
| "Early morning drive on the forest road from Athirappilly to Vazhachal." | Great hornbill, Malabar pied hornbill | Names a road and a time. I cannot confirm when the road is open. |
| "Drive along the forest roads through Wayanad" | Asian elephant | Names roads without saying which. Some have night closures. |
| "Guided trek in Aralam", "Guided trek in Chinnar", "Guided trek at Chinnar Wildlife Sanctuary.", "Guided trek along the river in Chinnar", "Guided trek in Parambikulam" | 7 animals | I cannot confirm these treks are offered now. |
| "Park bus to the Rajamala visitor area, then a walk along the path" | Nilgiri tahr | I believe this is right. It names a service, so a person should confirm it. |
| Clock times such as "6 to 9 am", "7 to 10 am", "9 am to noon", "6 to 8 am" | 11 birds | These are estimates of when the bird is active, not opening hours. "Early morning" promises less. |
| "After dark", "Rainy nights", "Evening, after heavy rain", with "Bring: A torch" | Bicoloured frog, Malabar gliding frog, Indian bullfrog, purple frog, Malabar pit viper | These send a visitor into a forest or wetland at night. I believe most of these parks do not allow entry after dark. The four frogs have no "Ways to see it" row at all. |

**Text that reads as a safety tip** (scope lock: no safety tips beyond the risk note)

- Bonnet macaque: "Bring: Bags you can close. Do not feed the monkeys."
- Sri Lanka frogmouth: "Keep your distance from the roost."
- Asian elephant, risk note: "Stay in your car and keep well back." Great hornbill and Malabar pied hornbill, risk note: "stay in your vehicle and keep your distance." These are inside risk notes, which the owner allowed, but they are instructions. The copy review (T16) should decide.

**Text that reads as a promise**

- I found no outright promise. The nearest are the rows that offer a "Boat ride on Periyar lake" for the tiger and the dhole, and a jeep safari for the tiger, leopard and sloth bear. Their spotting scores are 2 or 3 out of 10, so the row may raise hopes the score does not support.

**Relatives worth a second look** (not disputed)

- Asian elephant lists the dugong. It is a distant relative, not a close one.
- Nilgiri tahr lists the Himalayan tahr. Despite the name, the Nilgiri tahr is closer to sheep.
- Indian star tortoise lists the leopard tortoise and the radiated tortoise, which are now placed in other groups.

## What I could not check

- Trend directions. The Red List site is not reachable from this session, and Wikidata does not hold trends. Trend agreement is two models agreeing, nothing more.
- Whether any tour, safari, boat or trek runs today, and any opening hours or closed months.
- The Kumarakom point and the Kadalundi legal status.
- Favourite food and "also found in". I read them and saw nothing clearly wrong, but they were outside the comparison rules.

## Files

- `data/audit/blind.json`: the blind answers for all 40 animals.
- `data/audit/disputes.json`: 170 entries. Each names the file and the field.
- `data/audit/verification.json`: every web lookup, with URL and date, and the GBIF counts for all 640 pairs.
