# Learnings

What we learned the hard way while building Close to Nature, and what we do now because of it. Add to this file whenever something fails, surprises us or gets decided by experience. Newest entries go at the top of each section. Keep each entry to: what happened, why, what we do now.

Related: [decisions.md](decisions.md) (what was decided and where it is recorded) and [feature-map.md](feature-map.md) (where each feature lives in the code).

## Data and sources

- **A photo with the right licence can still be the wrong photo.** An independent look at all 74 new photos found two dead animals, two zoo animals, two with the photographer's name printed on them, one European wild boar and one snake whose file page names a different species. *Now:* a photo must show a live, wild animal with no text on the image, and its file page or observation must name this exact species; every new photo is looked at by someone who did not choose it.
- **A missing risk category is not "not assessed".** Seven frogs and snakes had no status on Wikidata but are Endangered, Vulnerable or Near Threatened on the Red List, as iNaturalist shows. *Now:* when Wikidata has no status, read the one iNaturalist gives (authority "IUCN Red List") and say in the basis that it was not compared with the Red List itself.
- **Lines written from general knowledge get colours wrong.** Two "look for" lines described a different-looking animal from the one in the record's own photo. *Now:* the line is checked against the photo by a second reader before it is shown.
- **A new animal needs the sighting-count step, not only a record file.** The 74 "More to spot" records were written with parks chosen from exact sighting counts, but the build reads those counts from `data/sources/gbif-evidence.json`, which only held the 40 featured animals. Every new park link came out as "No source for this park yet". *Now:* after adding animals, run `node scripts/fetch/gbif.mjs --only <slugs>` before the build, and look at one new animal's page before publishing.
- **Some animals have no usable photo, and they are left out.** Two candidates had only a photo with no author on its file page; one download was refused six times. *Now:* no credited photo means no entry (the build's photo rule); the dropped names are listed in `data/curated/animals-more/NOTES-M3a.md` to try again.
- **Sightings of threatened animals are blurred on purpose.** iNaturalist hides the exact place of threatened species by about 31 km, and those records flow into GBIF. All purple frog records, 62 of 65 elephant records at Periyar and all 69 gaur records were blurred. *Now:* only exact-location records count as evidence; blurred and unknown-precision records are counted separately and never confirm a park. Published park checklists and official reports are the main evidence for threatened animals (the evidence ladder, `docs/research/2026-12-05-species-locations/`).
- **One source of truth for a park link is not enough.** A GBIF-only rule left 24 links blocked and one animal with no park. *Now:* the evidence ladder decides, every link is shown with an honest label, and nothing is hidden unless a source contradicts it.
- **Wikidata coordinates can be badly wrong.** Thattekad was 49 km off, Kumarakom 16.6 km, Neyyar 17.6 km. *Now:* curated positions win when Wikidata disagrees by more than about 5 km, and the disagreement is logged for a person (`data/sources/wikidata-report.json`).
- **Labels match more than one Wikidata item.** Bengal tiger and Chulannur each matched several. *Now:* set an explicit `wikidata_id` in the curated file; fetchers never search by label when an ID is present.
- **A park radius must come from the park's real size.** A default 10 km radius put city sightings inside Mangalavanam (2.74 hectares). *Now:* radius is worked out from the park's area, with its source.
- **Automatic evidence must not widen the data.** The GBIF step once would have published 12 animals at parks no author listed. *Now:* evidence is only applied to parks an author listed; anything else goes to a report as a suggestion.
- **Taxonomy moves.** The king cobra was split into several species in 2024 and the Red List has not caught up; the purple frog's category on Wikidata differed from our example data. *Now:* a fact the sources disagree on is shown as "Being checked", never as a guess.
- **Model-written facts read like checked facts unless labelled.** *Now:* every fact has a status (draft, sourced, checked) and a basis; a URL is recorded only if it was opened in that session; an empty field beats a guess.
- **Specific tours and prices go stale and cannot be checked from here.** "Jeep safari in Parambikulam" was in 13 files with no source. *Now:* no operator, price, timing or tour is stated unless the park's own page was opened.
- **Photo credits copied from Commons can carry personal details and very long text.** One credit held an email address; one photo was rejected because its author text was long. *Now:* email addresses are stripped from credits; a long credit is shortened on the photo and shown in full on the Sources page.
- **A count's radius must match the words.** "How we score" said records were counted "inside the park"; they were counted within 10 to 17 km of one point, up to 12 times a park's area. *Now:* the panel says "within X km of the park", X read from the park data, and a unit test checks that every GBIF link was counted at the radius the index publishes (`gbif-report.json` still holds old 10 km counts for the four small sanctuaries, unused).
- **A test that copies the code's label cannot catch a wrong label.** The Sources test expected "File page on Wikimedia Commons" for every photo and passed while 17 links went to iNaturalist. *Now:* the expected label is worked out from the link's host in the data.


## Licensing

- **Check the licence of every data file before the repo goes public.** The first Kerala outline came from GADM, which may not be redistributed. It had to be replaced and removed from the whole Git history with a forced push. *Now:* boundaries come from geoBoundaries (CC BY), and `NOTICE.md` lists every third-party source.
- **"Open" sources differ.** The geoBoundaries India layer is CC BY 2.5 India in its own metadata; IUCN and eBird terms are stricter than CC licences. *Now:* record the licence as the source states it, per file.

## Network and tools in the cloud sandbox

- **Most data hosts are blocked until allowed, and some refuse bots even then.** Allowed hosts are added to the `closetonature` environment by approval. The Kerala Forest Department site, IUCN Red List, eBird, India Biodiversity Portal and iNaturalist's website refused automated reading; their public APIs (GBIF, iNaturalist API, Wikidata, OpenAlex, Crossref, Europe PMC) work. *Now:* prefer public APIs; respect every refusal and record it; never retry in another guise.
- **The Wikimedia limit is shared by everything from this address.** An auditor asking politely (one request every 2.3 s) was refused after five requests, because other jobs had used the allowance earlier. *Now:* one Wikimedia job per session where possible; batch titles into one request; use iNaturalist's API as the second source.
- **Wikimedia rate-limits quickly.** Several agents fetching at once got 429s. *Now:* space requests, back off, use a descriptive bot User-Agent with no personal details, and do not run several Wikimedia-heavy agents at the same time.
- **Git LFS files on GitHub come from a different host** (`media.githubusercontent.com`).
- **Playwright must match the preinstalled browser.** `@playwright/test` is pinned to 1.63.0 and never reinstalled.

## Working with many agents

- **Agree the file shape before two agents write and read it.** The list builder finished before the record writers, so it was tested only on made-up records. The real records then stored one field (`kind`) in a different shape and failed the build, and three tests broke on the real data. *Now:* the schema and one example record are committed first; writers validate against the real schema; the feature is retested on real data before anything is shown or published.
- **Tests tied to today's data keep coming back.** After the list grew, a test picked "the first animal" (now a light entry) and one counted tiers from the total. *Now:* a test that needs a featured animal asks for one by tier; counts are compared with a base build.
- **A test that waits for every image hangs on a long list.** Photos far down the list load lazily and never finish. *Now:* visual tests wait only for photos on screen.
- **Too many agents at once hits the usage limit.** Eight in parallel, three on the most capable model, used up a 5-hour window and stopped all of them mid-edit. *Now:* at most two or three at a time on the critical path; the most capable model only for design, art, independent review and audits; cheaper models for work that follows a settled pattern.
- **Stopped agents can be resumed.** Their work is on disk and their context is kept; resume with a message instead of starting again. Check that half-written files parse first.
- **Makers must not review their own work.** Every character and the dataset were judged by a fresh agent that had not seen the maker's notes. It found real problems each time.
- **Bound every task.** Each brief names inputs, owned paths, gates, a round limit and a stop rule. Unbounded "improve until great" loops were never used.
- **Parallel agents need separate paths and separate servers.** Two agents sharing one preview port broke each other's test runs; agents editing the same file produced false test failures. *Now:* every brief lists owned paths; agents that run browser tests use a private port and, if needed, a private copy of the build.
- **Tests must not depend on today's data.** Tests that expected "3 animals" or "a missing park file" broke as the data grew. *Now:* tests read counts from the published data or build their own fixture.
- **Flaky map tests were machine load, not bugs.** They failed only when the box was overloaded. *Now:* time-sensitive map tests are marked slow; no assertion was weakened.
- **Work-in-progress commits must not publish.** The deploy once ran on every push to `main`, so half-finished work would have gone live. *Now:* the deploy workflow runs only when started by hand.
- **An agent's report is not the result.** Reports were checked against screenshots, test runs and the live page before anything was told to the owner.

## Design and usability

- **Listeners for a just-opened layer must attach at once.** The menu and popover attached their Esc listener a frame after opening, so an Esc pressed in that gap was lost (a flaky test found it). *Now:* `useDismiss` uses a layout effect.
- **A bar that bleeds to its container's edge must follow the container's padding at every width.** The panel's section bar used negative margins of 24 px, while the narrow layout (and 200% zoom) cut the panel's padding to 16 px, so the page scrolled sideways by 16 px. *Now:* the bar's margins change in the same breakpoint as the padding; the zoom test in `tests/a11y/states.spec.ts` guards it.
- **A tie rule must not outrank the sort key.** The first version of "featured first on ties" treated the A to Z sort as all ties and put every featured animal before every light one. A unit test caught it. *Now:* for the name sort, the name is the key, and the tier only breaks real ties (`sortWithTiers` in `src/state/list.ts`).
- **Hover previews must end when the pointer leaves.** A preview that stays behind looks like a bug. Keyboard focus still previews.
- **"Low risk" read as "safe to be near".** *Now:* "Not threatened". Words on risk are about the species, never about danger to people.
- **Too many "Draft" tags make a screen anxious.** *Now:* one line on the list and one tag in the panel that opens the detail.
- **Roaming animals need room.** At the whole-state view Kerala is a strip about 100 px wide and full of pins, so only one or two animals fit while staying on land and clear of pins. Zoomed in, four to six fit. This is an open design question.
- **Characters must be judged at the size they are used.** Reviews at 48 px caught problems that looked fine at 400 px.
- **A pin with "0" is noise.** Parks with no animals are plain dots.
- **Pins and roaming animals share the same few pixels of land.** Giving Periyar its photo pin at 1280 x 720 (final review F5) covered the one patch where an animal could stand at the first view, so three roam tests failed. The review's three roam numbers (dot gap 4 px, size 0.65, anchor 110 px) still gave one animal; 0.55 and 140 px gave two. *Now:* the pin rule and the roam numbers are as before, and the trade is with the owner. Check the roam tests whenever the pin rule changes.
- **The size check missed the biggest file.** It followed static imports only, so MapLibre (288 KB) and its worker (147 KB), loaded by dynamic import on every desktop first view, were never counted. The real first-view script is about 484 KB gzip against the plan's 330 KB. Paint stays fast (about 140 ms locally) because the list is HTML. *Now:* `check:size` prints the map library on its own line and the real total against 330 KB. The owner decides whether to accept the gap or trim the map.


## Building for more states

- **Keep a state's work in its own folder until the app is ready for it.** Goa is built under `states/goa/` with the same file shapes as Kerala, so the Kerala demo is never at risk.
- **Kerala is hard-coded in the schema and scripts** (the park slug list, the bounding box, routes, tile bounds). The Goa data could only be validated through a mapping script. *Now:* the multi-state step (plan G6) makes the state a setting; until then, new states copy and adapt scripts inside their own folder.
- **Make a script take its state from a config file, then prove the old state still builds the same.** The Goa tile scripts read one config per state; run with the Kerala config they reproduce Kerala's tiles byte for byte at zooms 6 to 10. That is the test to repeat for every script that becomes multi-state.
- **A small state needs deeper zoom, not more tiles.** Goa is about a tenth of Kerala, so its tiles run from zoom 8 to 13 where Kerala's run 6 to 11, for about the same count and size.
- **Some animals have no park yet.** Five Goa animals (otter, monitor, mugger, dolphin, olive ridley) have no verified Goa park, and the schema forces one, so a flagged placeholder was used. The multi-state step should allow an animal to be listed for a state with "No source for a park yet" and a place type such as coast or river.
- **Where the fetch scripts are tied to Kerala** (found while running them for Goa): the default root, the outline and bounding box, the `inKerala` test, the park slug list and the GBIF schema, the Kerala build guard, and a `/kerala/i` filter on Wikidata search suggestions. The multi-state step must turn each into a state setting.
- **Sighting records support few park links in a small state.** In Goa only 13 of 80 park links have three or more exact-location records, and 30 of 40 animals have no supported park. Published checklists matter even more there than in Kerala.
- **Photo originals can be refused while thumbnails work.** Wikimedia returned 429 for two original files; the Goa copy of the photo script falls back to a large thumbnail. Kerala's script should get the same fallback when the scripts merge.
- **Shared animals share a slug.** An animal in two states keeps one slug, one photo and one set of global facts; only the state parts differ.
