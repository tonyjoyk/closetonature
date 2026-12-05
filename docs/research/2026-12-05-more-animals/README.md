# A larger animal list, without overload

How to grow the list from 40 animals to about 100, keep the first view calm, and make sure every animal shown has a photo.

## For decision

### Summary

- **What:** Three tiers of animals. The 8 that roam the map, the 40 with full guides, and about 60 more "also worth spotting" with a lighter card. Every animal shown has one credited photo.
- **For whom:** Visitors who want more than the headline animals: a parakeet or a kingfisher, not a crow.
- **Why now:** The owner asked for a slightly larger list on 5 Dec 2026, before the final review of the demo.
- **Scope:** Kerala, the same four groups. No new screens: the list, the park view, search and the animal page all stay as they are.
- **Biggest risk:** Sixty more animals with thin, model-written text would lower trust. Light cards carry only facts fetched from sources, plus one short draft line.

### Decisions needed

The owner asked to proceed if the plan was clear, so work starts on the recommendations. Any row can still be changed.

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| How many animals in all | A) About 70 · B) About 100 · C) About 150 | B: enough variety in every group, still small enough to audit | Proceed on B, now about 110 with the extra snakes and frogs (5 Dec) |
| What the visitor sees first | A) The 40 first, then "More to spot" below · B) All 100 mixed · C) A switch between "Most wanted" and "All" | A: the first view does not change, and more is one scroll away | Proceed on A (5 Dec, delegated) |
| What a light card holds | A) Photo, name, group, risk, parks, one "look for" line · B) The full guide for all 100 | A now. A light card can be promoted to a full guide later, one at a time | Proceed on A (5 Dec, delegated) |
| An animal with no usable photo | A) Not shown until it has one · B) Shown with a placeholder | A: you asked for a photo on everything | A (5 Dec) |

### What changed since last version

- 5 Dec: more snakes and frogs for people who go herping; higher floors for reptiles and amphibians.
- First version.

### Open questions

- Should "More to spot" animals ever roam the map? Not in this plan. (OQ-1)

--- Below this line: build details for the coding agent ---

## 1. Tiers

| Tier | Count | What it has | Where it shows |
| --- | --- | --- | --- |
| Signature | 8 | Full guide and a roaming character | Map, list, park view, search |
| Featured | 40 (includes the 8) | Full guide: scores, how to spot, ways to see, trend, food, relatives | List (first), park view, search |
| More to spot | About 60 | Light card: photo, name, group, risk category, parks with evidence labels, one "look for" line, Wikipedia link | List (below the featured ones), park view, search |

## 2. Choosing the "More to spot" animals

Chosen by rule, from data, then checked by a person. Not from a model's memory.

Score each candidate species on three things:

1. **Appeal:** how often people photograph it in Kerala (iNaturalist research-grade observation count and number of observers), as a stand-in for "people like to see this".
2. **Findability:** exact-location records inside our 17 parks, by how many parks and how many observers.
3. **Specialness:** Western Ghats endemic, or threatened (VU, EN, CR).

Leave out:

- Everyday town animals: house crow, common myna, rock pigeon, house sparrow and the like.
- Look-alikes a visitor cannot tell apart without training: most warblers, most bats, small rodents, most skinks.
- Anything with no openly licensed photo.
- Domestic and feral animals.

Keep variety: at most 4 per family, and a floor per group (birds about 28, mammals about 12, reptiles about 18, amphibians about 14).

**Herping (owner, 5 Dec 2026):** people who go looking for reptiles and amphibians want variety in snakes and frogs. So:

- Snakes: at least 12, and the family cap does not apply to snake families. Aim for a spread: vipers, cobras and kraits, rat snakes, vine and tree snakes, keelbacks, shieldtails.
- Frogs and toads: at least 12, and the family cap does not apply to frog families. Aim for a spread: tree and bush frogs, night frogs, dancing frogs, stream frogs, toads.
- A snake or frog may be chosen without exact records in our parks, because sightings of threatened ones are blurred. Its park links then start as "No source for this park yet" until the evidence ladder finds a published source.
- The look-alike exclusion is lighter here: keep a species if an ordinary visitor could tell it from its neighbours by colour, pattern or call.
- No safety advice is added (scope lock). The risk line stays about the species, not about danger to people.

## 3. The list without overload

- The first view is unchanged: the 40 featured animals, sorted as now.
- Below them, one heading: "More to spot", with the count. Tiles load as the visitor scrolls. Photos load lazily.
- The heading count says the true total ("About 100 animals in Kerala").
- Group filters, sort and search work across both tiers. With a filter or a search on, the two tiers merge into one sorted list, featured first on ties.
- Choosing a park shows every animal linked to that park, both tiers.
- A light card opens the same animal page, with only the sections it has. No empty sections, no "coming soon".
- Keyboard and screen reader: the second heading is a real heading; nothing depends on hover.

## 4. Photos: one for every animal shown

- An animal is published only if it has a photo that passes the licence check.
- The photo fetch must not reject a photo because its author text is long. Show a short credit under the photo (author name, licence) and the full credit on the Sources page.
- The Malabar whistling thrush gets its photo through this rule.

## 5. Data and build

- Light records use the same file shape with fewer required fields, and a `tier` field: `featured` or `more`.
- Name, risk category, Wikipedia link and photo come from the fetch scripts. Park links come from the evidence ladder, with the same labels.
- The one "look for" line is written by a model and marked draft.
- No spotting score on light cards until there is data for it; the card says nothing rather than guess.
- Budgets: the list index stays under 60 KB gzip; first-view script unchanged; the size check enforces both.

## 6. Work and models

| Step | What | Model |
| --- | --- | --- |
| M1 | Shortlist by script from iNaturalist and GBIF, with the exclusions; photo rule fix | Sonnet 5.5 |
| M2 | Coordinator checks the shortlist against section 2 | Coordinator |
| M3 | Light records for the chosen animals; fetch names, risk, photos | Sonnet 5.5, two agents |
| M4 | Tier support in schema, build, list and animal page; tests | Opus 5.5 |
| M5 | Sample audit of 15 light records against live sources | Fable 5.2 |
| M6 | Covered by the persona walkthrough and the final review | Fable 5.2 |

## 7. As built (M4, 5 Dec 2026)

Design calls made while building the tiers. Each is in `docs/decisions.md`.

- **Tier by folder.** `data/curated/animals/` holds featured animals (`tier` may be left out); `data/curated/animals-more/` holds light records, which must say `tier: "more"`. A file in the wrong folder fails the build. Schema: `CuratedLightAnimal` in `scripts/data/schema.mjs`.
- **Photo rule for both tiers.** An animal with no photo, or whose photo files are missing, is left out with a warning and listed in `version.json` (`unpublished`). A featured animal whose photo files are missing still fails the build, since that means a broken fetch.
- **No park.** A light record may have an empty park list. It counts on no pin. Its tile says "No park source yet" and its page says "Lives in Kerala. No source names a park for it yet."
- **Loading as the visitor scrolls.** Every tile, light ones too, is in the server HTML, so the list reads without script and the browser's find works. The "More to spot" tiles are laid out and painted only as they come near the view (`content-visibility: auto`), and their photos load lazily. Adding tiles with script on scroll was not used: it would hide animals from readers without script and from the page's own find.
- **When the tiers merge.** The two parts show only in the default view: all groups, "Easiest to spot", no search, no park. Anything else gives one list, sorted as chosen, featured first on ties. The same tie rule picks the photo on a map pin.
- **Kind chips.** When reptiles or amphibians are chosen, a quieter second row offers Snakes, Lizards, Turtles and tortoises, or Frogs and Toads, each with a count; a kind with no animals is not shown, and the row is hidden when only one kind is left. The crocodile shows under all reptiles only. The chip is not kept in the address. Kinds come from a plain `kind` word on each record (added to the ten featured reptiles and amphibians too) through `kindGroup()` in the schema.
- **Light tile.** Name, then the kind word for reptiles and amphibians and the risk word, then the parks line. No spotting word.
- **Light page.** The same panel: photo and short credit, name linked to Wikipedia, one line "This is a short entry: where it lives in Kerala and what to look for.", the risk card alone, Where in Kerala with the ladder's labels, What to look for with a "Read more on Wikipedia" link, and the footer. The section bar shows Overview, Where and Look for only.
- **Photo credit.** The panel shows `credit_short` when it exists; the Sources page shows the full credit.
