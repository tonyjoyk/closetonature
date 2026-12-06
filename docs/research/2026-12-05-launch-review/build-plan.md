---
title: "Close to Nature: build plan for the Kerala demo on GitHub Pages"
status: draft
created: 2026-12-05
author: Technical and design lead (Fable 5.2), planning run, no app code written
sources:
  - docs/research/2026-12-05-launch-review/review.md (findings LR-B1 to LR-L7)
  - docs/research/2026-12-04-mvp-audit/ (README sections 0, 3, 5, 8; architecture-audit AD-1 to AD-10)
  - docs/design/README.md and final screens S01 to S18
  - docs/design/branding/contour-v2/README.md, docs/design/branding/basemaps/README.md
  - docs/research/2026-12-05-character-study/ (README rules, ADR)
  - npm registry, checked 5 Dec 2026 (versions in section 2.1)
---

# Build plan: Kerala demo on GitHub Pages

## For decision

How the demo gets built, by which agents, and what is tested before you see it. It asks for seven calls. The review behind it is in [review.md](review.md).

### Summary

- **What:** A static site at `https://tonyjoyk.github.io/closetonature/` with a real map of Kerala, 40 animals, 16 parks, the full animal panel and "Flag for review". Built in 8 milestones (M0 to M7) by 21 bounded agent tasks.
- **For whom:** You make the calls below and do four clicks in GitHub. The coordinator dispatches the tasks in section 9.
- **Why now:** The screens are settled enough to build. A live demo is the cheapest way to settle the calls that are still open.
- **Scope:** Kerala, desktop, English. No accounts, no server, no tracking. Roaming animals only if their art passes review in time.
- **Biggest risk:** Draft facts that read as checked facts. Every fact carries a status, and the site says "Draft, not checked yet" wherever a person has not checked.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| 1. Look of the demo | A) Contour V1: paper UI, one blue accent, coloured relief map · B) Black-and-white screens with a grey relief map | A. You leaned to V1, and the characters assume it. It lifts the black-and-white lock for the map and one accent. The build can switch by changing tokens and one tile set. | A (5 Dec) |
| 2. Animals in the demo | A) 16, the example list · B) 40, listed in section 4 · C) 100 | B. Enough to browse and plan with. Small enough to audit twice. | B (5 Dec) |
| 3. Roaming animals | A) On, in natural colour, with a Pause button, only for species whose art passed review · B) Built but off unless the link ends in `?animals=on` · C) Not in the demo | A, falling back to B on its own if the art or the tests are not ready by the freeze. | A (5 Dec) |
| 4. Where flags are saved | A) A Google Sheet you own, through a small Apps Script you paste once (10 minutes) · B) A pre-filled GitHub issue (visitors need a GitHub account) · C) No sending yet; the form says so | A. It is what OD-4 describes. B is the automatic fallback until the Sheet exists. | A (5 Dec) |
| 5. Guides (Thavala, Kaaka, Aana) and the logo | A) No guides in the demo; wordmark only · B) Use the old sketches | A. You judged the old sketches low quality. The new ones are not drawn yet. The Rive question can wait. | A (5 Dec) |
| 6. Let the build sandbox reach Wikimedia and GBIF | A) Allow the hosts in review section 8 · B) Keep them blocked; fetch only in GitHub Actions | A. The fetch script is then tested for real before it runs in public. | A (5 Dec) |
| 7. BMAD documents before the demo | A) None beyond this plan and a `DESIGN.md`; write the PRD, UX spec and architecture spine from the demo · B) Full BMAD set first | A. See section 8. | A (5 Dec) |

### What changed since last version

- 5 Dec: you took every recommendation.

- First version.

### Open questions

- Are the 40 animals in section 4 the right ones? Swap any before task T04 starts. (OQ-P1)
- Which is the slowest laptop we care about? It sets the roamer frame budget. (OQ-P2, same as ADR OQ-A3)
- Is a forced push to `main` allowed through the coordinator's connection? If not, you run three commands yourself. (OQ-P3)

--- Below this line: build details for the coding agent ---

## 1. What the demo is

**In:** screens S01 to S08, S10 to S18 (S09, the chart with counts, stays hidden until a count series is sourced and checked). Map with park pins and dots, list with filters, sort and search, park selection, animal panel with every section, popovers, ⋯ menu, Flag for review, How we score, Sources and licences, phone page, loading, error and unknown-link states, return-visit row. Roamers behind a switch.

**Out:** accounts, analytics, a server, Malayalam, kid mode, safety tips, scientific names on screen, guides, Rive, the eBird formula, roads on the map, more than one photo per animal.

**Design changes from the drawn screens** (review decision 6): LR-S4 (one card at a time on first visit), LR-S5 (three labelled map controls), LR-S6 (one risk number per category), LR-S7 (trend word without a number; "Seen often" only with evidence), LR-S8 ("Draft. Not checked yet." line), LR-S15 (map fits the open animal's parks), LR-S17 (list follows the selected park, not the map view).

Until a decision's "Owner's call" is filled, the coordinator does not start a task that depends on it. The "Needs" column in section 9 names the decision.

## 2. Architecture

### 2.1 Stack

| Part | Choice | Version checked on npm, 5 Dec 2026 | Why |
| --- | --- | --- | --- |
| Site | Astro, static output | `astro` 7.4.14 | AD-1. Every page is a file. The list paints before any script runs. |
| Interactive part | One Preact island with signals | `preact` 11.3.0, `@astrojs/preact` 6.1.6, `@preact/signals` 2.11.4 | AD-2. One store owns map, list and panel state. |
| Map | MapLibre GL JS with our own raster tiles | `maplibre-gl` 6.21.0 | Pan, zoom, fly-to and `project()` for free. No tile service at run time. |
| Data checks | Zod schemas | `zod` 4.6.7 | One schema for the build, the tests and the fetch scripts. |
| Images | sharp, at fetch time | `sharp` 0.35.6 | Three WebP sizes per photo. |
| Fonts | Self-hosted from npm | `@fontsource-variable/fraunces`, `@fontsource-variable/instrument-sans`, `@fontsource/dm-mono` 5.3.0 | LR-S10. No third-party request. |
| Unit tests | Vitest | `vitest` 5.1.2 | Fast, runs TypeScript. |
| Browser tests | Playwright with axe | `@playwright/test` **1.63.0 exactly**, `@axe-core/playwright` 4.14.1 | 1.63.0 matches the Chromium already installed in the sandbox (`/opt/pw-browsers`). A newer version would try to download a browser. |
| Language | TypeScript, Node 22 | | |

Deviations from the audit architecture, to record in the architecture spine later: GitHub Pages in place of Cloudflare Pages and a bucket; raster tiles as plain files in place of a PMTiles vector extract; no Python pipeline with DuckDB yet (the demo's data is small enough for Node scripts); Red List category read from Wikidata.

### 2.2 Folder layout

The app lives at the repo root. `docs/` and `_bmad/` stay as they are.

```
astro.config.mjs            site and base, from env
package.json                frozen after T02 (see rule C-3)
src/
  pages/
    index.astro             Kerala home (same content as in/kerala/)
    in/kerala/index.astro   Kerala home, canonical
    in/kerala/[animal]/index.astro   one static page per animal, panel open
    how-we-score.astro  sources.astro  404.astro
    dev/kit.astro           every component in every state (not linked from the site)
  components/
    app/App.tsx             island root; only T02 and T12 edit it
    map/      list/      panel/      flag/      roam/      ui/
  state/store.ts            the one store (contract in 2.8)
  lib/                      declutter.ts  scores.ts  url.ts  search.ts  geo.ts  types.ts
  copy/                     map.ts  list.ts  panel.ts  flag.ts  pages.ts   (all on-screen text)
  styles/                   tokens.css  base.css
  vendor/characters/        copied by script from docs/design/characters; never edited by hand
public/
  tiles/{z}/{x}/{y}.webp    base map
  geo/kerala-outline.geojson
  photos/<slug>-{128,480,1200}.webp
data/
  curated/animals/<slug>.json   curated/parks/<slug>.json   curated/towns.json
  sources/                  wikidata.json  commons.json  gbif-evidence.json  links-report.json
  audit/                    blind.json  disputes.json
  published/                generated by the build, git-ignored
scripts/
  data/     build-data.mjs  validate.mjs  schema.mjs
  fetch/    wikidata.mjs  photos.mjs  gbif.mjs  links.mjs
  tiles/    Python, adapted from docs/design/branding/basemaps/build
  check/    copy-lint.mjs  size-budget.mjs  no-external.mjs
  vendor-characters.mjs
tests/      unit/  e2e/  a11y/  visual/  perf/
tools/flag-endpoint/        Code.gs  README.md   (the Apps Script the owner pastes)
.github/workflows/          deploy.yml  data-refresh.yml
DESIGN.md                   tokens and component rules (T03)
LICENSE  LICENSE-content.md  NOTICE.md
```

### 2.3 Base path and routes

- `astro.config.mjs`: `site: 'https://tonyjoyk.github.io'`, `base: process.env.SITE_BASE ?? '/closetonature/'`, `trailingSlash: 'always'`, `build.format: 'directory'`.
- Every URL the code builds goes through one helper, `url(path)` in `src/lib/url.ts`, which joins `import.meta.env.BASE_URL`. No string in `src/` may start with `"/"` and name a site path. `scripts/check/no-external.mjs` greps for this.
- Routes (AD-9, with the base in front):

| Route | Content |
| --- | --- |
| `/` and `/in/kerala/` | Home. `/` carries a canonical link to `/in/kerala/`. |
| `/in/kerala/<animal-slug>/` | Same app with the panel open. Pre-rendered, so a shared link shows the animal's name, photo and text before any script runs, and works on a phone. |
| `/in/kerala/<animal-slug>/#how-to-spot` | Sections: `#places`, `#how-to-spot`, `#trend`, `#relatives`. |
| `?park=<park-slug>&group=birds&sort=spot` | Park selection, group filter and sort, on either page. |
| `/how-we-score/`, `/sources/` | S16, S17. |
| anything else | `404.html`: S15 "We don't have this animal yet." with search and "See all animals". |

- Opening an animal calls `history.pushState` to its page URL. Back, Esc and "Close ✕" return to the previous URL. Reloading any URL gives the same screen.
- Every page has `<meta name="robots" content="noindex">` until facts are checked (review decision 4).

### 2.4 Data pipeline

Three layers, as AD-3, sized for a demo:

1. **Curated** (`data/curated/`): one JSON file per animal and per park, written by agents now and by people later. Every fact is an object: `{ "value": …, "status": "draft" | "sourced" | "checked", "basis": "one sentence", "source": { "name", "url", "licence" }?, "checked_by"?, "checked_on"? }`.
2. **Sources** (`data/sources/`): snapshots written only by the fetch scripts, from open sources (Wikidata CC0, Commons file metadata, GBIF counts). They are committed, so builds are repeatable and tests run offline. No raw IUCN, eBird or Protected Planet files, ever (OD-1, F-2).
3. **Published** (`data/published/`, generated): `kerala.index.json` (what the list and map need) and `animals/<slug>.json` (the panel), plus `version.json`. AD-10.

Merge rules in `build-data.mjs`:

- A value in `sources/` beats a curated draft for the same field and sets `status: "sourced"`. A curated value with `status: "checked"` beats both (AD-3: human corrections win).
- A fact listed in `data/audit/disputes.json` is not published. The field shows its empty state ("Not assessed yet", "No trend yet", or the row is left out).
- An animal-to-park link is published only if (a) both the author and the blind audit list it, or (b) the GBIF step found 3 or more records within the park's radius since 2015. Links with (b) may show "Seen often" (20 or more records) or "Seen sometimes" (3 to 19). Links with only (a) show the park name alone.
- The build fails on: schema errors, a link to an unknown park, an animal with no published park, more than 5 relatives or 5 "also found in" places, a photo without author and licence, a licence outside the allowed list, a `source.url` on a `draft` fact (a model must never supply a URL from memory; see rule C-6).
- Scores: risk number from the category by the fixed table in LR-S6. Spotting: `method_version: "demo-1"`, an editor's estimate from 1 to 10, always `draft`. Trend: direction only.

What the visitor sees for each status:

| Status | Meaning | On screen |
| --- | --- | --- |
| `sourced` | Fetched by a script from a named source on a date | Source name and date in the section's source line |
| `draft` | Written by a model from general knowledge. Nobody has checked it. | A small "Draft" tag on the section heading, and the footer line "Draft. Not checked yet. Spotted a mistake? Flag it for review." |
| `checked` | A named person compared it with a source | "Checked [date] by [name]." |

The home page carries one calm line under the list heading: "This is a demo. Facts marked Draft are not checked yet." The Sources page shows how many facts are sourced, draft and checked.

### 2.5 Map

- **Tiles:** the chosen style (decision 1: V1 relief-natural, or grey) rendered in Web Mercator, 256 px WebP, zoom 6 to 11, clipped to Kerala's bounding box plus a margin. About 600 files and under 12 MB. Built by `scripts/tiles/` from the existing pipeline in `docs/design/branding/basemaps/build`, which already reads ESA WorldCover and Terrain Tiles (both reachable from the sandbox). Zoom 10 and 11 need the finer WorldCover overview and Terrarium zoom 11. Neighbouring states are faded with a soft edge, so a slightly coarse boundary does not show. The sea comes from the data, not from the boundary.
- **Boundary:** `public/geo/kerala-outline.geojson`, from the open boundary chosen in T01, drawn as a thin line layer.
- **MapLibre set-up:** one raster source and one line layer. No glyphs, no sprites, no vector tiles, so nothing is fetched from another host. `minZoom` 6, `maxZoom` 12 (one level of overzoom), `maxBounds` around Kerala. Map controls are our own buttons.
- **Labels, pins, dots:** DOM elements placed with `maplibregl.Marker`. Pins and dots are real `<button>`s. Neighbour names, "Arabian Sea" and ten town names are plain text markers.
- **Crowding:** `src/lib/declutter.ts`, a pure function of (parks, projected positions, rank, sizes) that returns pin, dot or hidden for each park, by the rule in audit README section 3. It runs on `moveend` and when rank inputs change. Unit-tested without a browser.
- **Credit:** a short line in the map corner linking to `/sources/` (LR-S11).
- **If WebGL fails:** the map area shows "The map did not load. The animal list still works." and the list takes the full width.
- **Load order:** list HTML first, then the island, then MapLibre (dynamic import), then roamers (dynamic import, after the map's first `idle`).

### 2.6 Characters and roaming

The character work is in flight in `docs/design/characters/` and is not edited by this build. The app meets it at two interfaces:

```ts
// engine v2 (docs/design/characters/v2): one per roamer on screen
character.update(dt, { speed, heading, state });
character.draw(ctx, x, y, scale, light);

// roam world (docs/design/characters/roam)
const roamers = world.step(dt, context);
// roamers: [{ id, species, park, lon, lat, heading, speed, state, opacity }]
```

`context` is built by the app once a second and on map events: map zoom and bounds, `project` and `unproject`, parks in view in pin rank order with the roamer species each may show (from published data and the active filter), the open animal, the focused tile, the boxes of every pin, dot, label, control and card (BUD-7), `paused`, `reducedMotion`. The roam world must take positions in longitude and latitude and its land and forest masks on a geographic grid (LR-S1). The coordinator passes this to the roam agent now.

App side (`src/components/roam/`):

- `scripts/vendor-characters.mjs` copies the engine and roam modules into `src/vendor/characters/` with a header naming the source commit. Nothing else imports character code.
- One `<canvas>` between the map's canvas and the markers, `pointer-events: none`, `aria-hidden`, device pixel ratio capped at 2, at most 30 frames a second, drawn inside MapLibre's `render` event while the map moves (ADR integration table).
- One transparent `<button>` per roamer, at least 32 × 32 px, named "Asian elephant at Periyar Tiger Reserve". Reached by arrow keys inside the map group (2.8), not by Tab.
- A "Pause animals" control with the map controls, remembered in `localStorage` (`ctn.animals.paused`). Reduced motion starts paused.
- Switch: `PUBLIC_ROAMERS=on | query | off` at build time. `query` means on only with `?animals=on`.

**Gate to turn roamers on by default:** the v2 engine and roam tests pass in their own folders; at least 4 species have a "pass" from the art review; the app's roam tests (section 5) pass; frame time is under 4 ms median for 10 roamers. If any fails at the freeze (end of M5), the switch ships as `query` and the demo goes ahead.

### 2.7 Flag for review on a static site

- The ⋯ menu opens the form (S10). On Send the app posts one JSON object as `text/plain` (a "simple" request, so the browser sends no preflight) to `PUBLIC_FLAG_ENDPOINT`: `{ animal, section, reason, note, email, page, dataVersion, sentAt, website }`. `website` is the hidden honeypot field.
- The endpoint is a Google Apps Script web app bound to a Google Sheet the owner creates. `tools/flag-endpoint/Code.gs` appends one row: time, animal, section, reason, note, email, page link, data version, status "new". It drops rows with the honeypot filled, notes over 1,000 characters, and anything past 200 rows a day. `tools/flag-endpoint/README.md` gives the owner eight numbered steps.
- Client limit: 5 flags an hour per browser, kept in `localStorage`.
- Success shows S18. Failure keeps the note and says "We could not send your note. Please try again."
- **No endpoint set:** the Send button reads "Continue on GitHub" and opens a pre-filled new issue in this repo, with the line "This opens GitHub. You need a GitHub account." The site never shows "Thanks. We got your note." unless a send succeeded.
- Privacy line on the form: "Your note goes into a spreadsheet that only the project owner can open. Your email is optional and is deleted once the flag is closed."
- `script.google.com` is blocked from the sandbox, so tests use a mocked endpoint. The owner sends one real flag from the live demo as the acceptance test.

### 2.8 State, keyboard and focus contract

`src/state/store.ts`, written in T02 and frozen. New state goes in a slice file beside it (`src/state/<area>.ts`).

```ts
group: 'all' | 'mammals' | 'birds' | 'reptiles' | 'amphibians'
sort: 'spot' | 'name' | 'risk' | 'nearest'      // 'nearest' only when location is known
query: string
selectedPark: string | null                     // park slug; the list follows this, not the map view
openAnimal: string | null                       // animal slug; mirrors the URL
focusAnimal: string | null                      // tile under focus, tap or hover: highlights its parks
userLocation: null | 'denied' | 'outside' | { lon: number, lat: number }   // never stored, never sent
ui: { keySeen: boolean, locationCard: 'waiting' | 'shown' | 'done', flagOpen: boolean, animalsPaused: boolean }
// computed: visibleAnimals, parkRank, counts per group
// actions: openAnimalBySlug, closePanel, selectPark, clearPark, setGroup, setSort, setQuery
```

Keyboard model:

- Tab order: skip links, header (search, How we score), map group (one stop), map controls, list controls, tiles, then the panel when open.
- Inside the map group: arrow keys move between parks in rank order, then roamers. Enter or Space selects. Esc leaves the group.
- Opening a panel moves focus to the animal's name. Closing returns it to the tile or pin that opened it.
- Esc closes the top layer only: popover, menu, flag form, panel.
- Popovers ((i), ⋯ menu, search results) open on click or Enter, never on hover alone.

## 3. Common rules for every agent

Each brief in section 10 points here. These rules are part of every task.

- **C-1 Scope locks.** Read `CLAUDE.md`. Kerala only. No scientific names on screen. Nothing on hover only. English only. No safety tips beyond the risk note. Park level only.
- **C-2 Owned paths.** Write only inside the paths your brief lists. Read anything. Never edit `docs/design/characters/`, `.claude/skills/` or `_bmad/`.
- **C-3 Frozen files.** After T02, do not change `package.json`, the lockfile, `astro.config.mjs`, `src/state/store.ts` or `src/components/app/App.tsx`, unless your brief says you own them. If you need a new dependency or store field, stop and report it.
- **C-4 Base path.** Build every URL with `url()` from `src/lib/url.ts`. No request to another host at run time, except the flag endpoint and links the visitor clicks.
- **C-5 Copy.** All on-screen text lives in `src/copy/`. Short, complete sentences in everyday words. No em dashes, no exclamation marks. Indian spelling (colour, favourite, centre, metre). Every number has a word next to it. `npm run check:copy` must pass.
- **C-6 Facts.** Never present a fact you wrote from memory as sourced. Mark it `draft` with a one-sentence `basis`. Never write a source URL from memory. If you are unsure of a fact, leave the field empty; an empty field is better than a guess.
- **C-7 Accessibility.** Keyboard, focus, names, contrast and reduced motion as in review section 5 and plan section 2.8. `npm run test:a11y` must stay green.
- **C-8 Tests.** Do not weaken, skip or delete a test to make it pass. If a test is wrong, say so in your report.
- **C-9 Rounds and stop rule.** Your brief gives a round limit. A round is: build, run the gates, fix. When the limit is reached, or the same gate fails twice for the same reason, stop and report what passes, what fails and what you would try next.
- **C-10 Report.** End with: files changed, gates run with results, anything you assumed, anything you could not check. Under 250 words.
- **C-11 Git.** Do not commit or push. The coordinator does.

## 4. The demo dataset

### 4.1 Animals (40, draft list; OQ-P1)

It includes all eight roamer species. The authoring agents may swap up to four, with a reason, if an animal has no park among the 16 they are sure of.

| Group | Animals |
| --- | --- |
| Mammals (15) | Asian elephant, Bengal tiger, Leopard, Gaur, Nilgiri tahr, Lion-tailed macaque, Nilgiri langur, Bonnet macaque, Malabar giant squirrel, Grizzled giant squirrel, Sambar, Spotted deer, Dhole, Sloth bear, Smooth-coated otter |
| Birds (15) | Great hornbill, Malabar grey hornbill, Malabar pied hornbill, Indian peafowl, Malabar trogon, Sri Lanka frogmouth, Malabar parakeet, Malabar whistling thrush, Grey junglefowl, White-bellied treepie, Crested serpent eagle, Oriental darter, Purple heron, Black-crowned night heron, Whimbrel |
| Reptiles (6) | King cobra, Mugger crocodile, Indian rock python, Bengal monitor, Indian star tortoise, Malabar pit viper |
| Amphibians (4) | Purple frog, Malabar gliding frog, Indian bullfrog, Bicoloured frog |

### 4.2 Parks (16, slugs fixed now so parallel tasks agree)

`periyar`, `parambikulam`, `thattekad`, `silent-valley`, `wayanad`, `vazhachal-athirappilly`, `chinnar`, `aralam`, `eravikulam`, `shendurney`, `kumarakom`, `neyyar`, `peechi-vazhani`, `kadalundi`, `chulannur`, `mangalavanam`. Names as in `docs/design/tools/final.py:11-28`.

### 4.3 Fields, sources and checks

| Field | Where it comes from | Status in the demo | How it is checked | Licence duty |
| --- | --- | --- | --- | --- |
| Common name, group, slug | Authoring agent | `draft`, becomes `sourced` when the Wikidata label matches | Fetch step compares with the English label | None |
| Scientific name | Authoring agent. Stored only to look the animal up. Never rendered. | Internal | Wikidata lookup must find exactly one taxon with that name | None |
| Wikipedia link | Wikidata sitelink | `sourced` | Fetch step | None |
| Photo, author, licence | Wikimedia Commons: the image on the animal's Wikidata item, else the lead image of its English Wikipedia article | `sourced` | Licence allow-list in the build. Owner looks through all 40 once on the live demo. | Author, licence and links under the photo and on `/sources/` |
| Risk of extinction category | Wikidata property P141, with the link to the IUCN page | `sourced` ("IUCN Red List category, read from Wikidata on [date]") | Compared with the author's draft and the blind audit; mismatches are listed in the refresh report | Credit IUCN; no raw IUCN data stored |
| Risk number | Fixed table, LR-S6 | Derived | Unit test | None |
| Population trend direction | Authoring agent, stating whose trend it is (worldwide or India-wide) | `draft` | Blind audit; disputes hidden | None |
| Chance of spotting, 1 to 10 | Authoring agent, method `demo-1`: an editor's estimate | `draft`, and the (i) says "This is our estimate. It is not a promise." | Blind audit: a gap of 3 or more is a dispute | None |
| Best chance (park, months, time of day) | Authoring agent | `draft` | Blind audit on park and months | None |
| How to spot rows | Authoring agent | `draft` | Copy review; human check later | None |
| Ways to see it, with the park's official page | Authoring agent writes the row. The link comes from Wikidata (official website of the park) or stays empty. | Row `draft`; link `sourced` or absent | Link checker in CI. Riskier ways last with a risk note (OD-3). | None |
| Parks where it lives | Authoring agent, then the rules in 2.4 | `draft`, or `sourced` with GBIF evidence | Blind audit and GBIF counts | Cite GBIF and the date |
| Favourite food, close relatives (max 5), also found in (max 5) | Authoring agent | `draft` | Blind audit on relatives' names | None |
| Park name, type | Authoring agent | `draft`, `sourced` when the Wikidata label matches | Fetch step | None |
| Park position (one point) and radius | Wikidata coordinates. The agent's value is a fallback used only inside the sandbox. | `sourced` after the first refresh | The point must fall inside Kerala's outline | None |
| Park closed months | Authoring agent, only if sure | `draft` | Human check later | None |
| Town names and positions (10) | Wikidata | `sourced` | Inside Kerala's outline | None |

### 4.4 The blind audit (task T15)

A second model, in a fresh context, gets only the animal and park names. It writes its own category, trend direction, parks, best months and spotting estimate for each animal to `data/audit/blind.json`. A script compares that with the curated files and writes `data/audit/disputes.json`. Agreement between two model passes does not make a fact "checked". It only removes the facts most likely to be wrong.

## 5. Test plan

Only tests that earn their cost. Each row says what the test is for.

| Kind | What it is for | What it covers | Tool and command | Gate |
| --- | --- | --- | --- | --- |
| Unit | Logic that is easy to get subtly wrong and cheap to test | Crowding rule (pins and dots), risk table, score words, URL to state and back, search matching, distance sort, data merge rules | Vitest, `npm run test:unit` | All pass, in CI |
| Data validation | Stops wrong or unlabelled data from being published | Schema, links, limits of 5, photo licences, no URL on a draft, no scientific name in published display fields, pin count equals linked animals | `npm run check:data` | All pass, in CI. Build fails otherwise |
| Copy lint | Enforces the copy rules by machine | Em dashes, exclamation marks, a US spelling list, a banned-word list, italic two-word Latin names | `npm run check:copy` | All pass, in CI |
| End to end | Proves the journeys work on the built site under the real base path | J1 first visit (key once, location card after, location allowed, denied and outside Kerala, all mocked) · J2 browse, filter, sort · J3 park select and clear · J4 tile focus highlights parks, by keyboard · J5 open animal: URL, Back, Esc, Close, focus, deep link, "(how?)" jump · J6 search animals and parks, no results · J7 flag: validation, honeypot, mocked success and failure, GitHub fallback · J8 phone width, unknown link, map failure · J9 no request leaves the base path or the host | Playwright against `astro preview`, `npm run test:e2e` | All pass locally. J1, J5, J9 also in CI as a smoke set |
| Accessibility | Finds what a machine can find; the keyboard journey finds the rest | axe on 8 states (home, key open, park selected, panel open, popover open, menu open, flag form, phone page). One keyboard-only run of J5 and J7. Reduced-motion run. | `@axe-core/playwright`, `npm run test:a11y` | No serious or critical violations |
| Visual snapshots | Catches layout breaks during fix rounds and gives reviewers pictures | 7 screens at 1280 × 720 and home at 1440 × 900, motion off, roamers paused | Playwright screenshots, `npm run test:visual` | Local only (CI renders differ). A changed snapshot needs a sentence in the task report |
| Performance budget | Keeps the first view fast | Gzip sizes: first-view script 500 KB or less with the map library (MapLibre and its worker) counted (owner, 6 Dec 2026; was 330 KB without it), roam chunk 40 KB or less, HTML and CSS 60 KB or less, index JSON 60 KB or less, first-view tiles 400 KB or less. Largest paint 2.0 s or less on local preview. Roamers: median frame under 4 ms for 10. | `npm run check:size`, `npm run test:perf` | Sizes in CI. Timings local |
| Roam integration | Proves roamers obey the map | Never over a pin or control, stay in Kerala, stop on focus, 0 frames when paused, still under reduced motion, names in the accessibility tree | Playwright, part of `test:e2e` when roamers are on | All pass before the switch may be `on` |
| Usability walkthrough | Finds what real first-time visitors would trip on | Two personas, six tasks, driven through a real browser with screenshots, no source code (T18) | Fable agent | No blocker left open |
| Copy review | Tone and plainness that a linter cannot judge | Every string in `src/copy/` and every draft guide (T16) | Fable agent | No "must fix" left open |
| Independent review | A second pair of eyes on the whole thing | Code, data, licences, live behaviour against this plan and the review (T19) | Fable agent | "Go" |

Not doing, and why: cross-browser runs (only Chromium is installed; the owner tries Safari or Firefox once), load tests (static files), unit tests for plain markup, snapshot tests in CI.

## 6. Deploy

### 6.1 Workflow

`.github/workflows/deploy.yml`, written in T02. Use the current major version of each action; the numbers below are from memory and must be checked when written.

```yaml
name: Deploy demo
on:
  push: { branches: [main] }
  workflow_dispatch:
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run check          # data, copy, types, unit tests, size budget
      - run: npm run build
        env:
          SITE_BASE: /closetonature/
          PUBLIC_FLAG_ENDPOINT: ${{ vars.FLAG_ENDPOINT }}
          PUBLIC_ROAMERS: ${{ vars.ROAMERS || 'query' }}
      - run: npx playwright install --with-deps chromium && npm run test:smoke
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: "${{ steps.d.outputs.page_url }}" }
    steps:
      - id: d
        uses: actions/deploy-pages@v4
```

`.github/workflows/data-refresh.yml` (T06): runs on `workflow_dispatch` and on a push that changes `data/refresh-request.json`. It runs the fetch scripts, commits `data/sources/` and `public/photos/` to a branch `data/refresh-<date>`, and writes a summary of what changed. `permissions: contents: write`. It works while the repo is still private.

### 6.2 What the owner clicks in GitHub

1. After the coordinator confirms the outline file is gone from history: **Settings → General → Danger Zone → Change repository visibility → Public.**
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Optional, for flags: follow `tools/flag-endpoint/README.md`, then **Settings → Secrets and variables → Actions → Variables → New repository variable**, name `FLAG_ENDPOINT`, value the web app URL.
4. Optional, for roamers: same place, variable `ROAMERS` with value `on`.

Then any push to `main` deploys. The site is at `https://tonyjoyk.github.io/closetonature/`.

### 6.3 If the repo stays private

- **Cloudflare Pages** (review decision 1, option B): connect the private repo, build command `npm run build`, output `dist`, variable `SITE_BASE=/`. Everything else is unchanged.
- **Private Claude artifact** (option C): `SITE_BASE=./ npm run build:artifact` makes a single-page build with hash routes, tiles to zoom 9 only and 480 px photos, to stay under the artifact limit of 256 files. Flags fall back to "copy your note". Good for showing, not for sharing widely. This build target is only written if you pick option C.

## 7. Milestones

| # | Milestone | Tasks | Definition of done |
| --- | --- | --- | --- |
| M0 | Ready to build | T00, T01 | Decisions recorded with dates. Open boundary in place. Licence files in. Old outline gone from history. |
| M1 | Walking skeleton | T02 | Three seed animals go from curated JSON to a deployed-shape build under `/closetonature/`. `npm run check`, `build` and the smoke tests pass. Both workflows exist. |
| M2 | Real ingredients | T03, T04, T05, T06, T07 (parallel) | `DESIGN.md` and the kit page pass their contrast checks. 40 animals and 16 parks validate. Fetch scripts pass against fixtures (and against the real hosts if allowed). Tiles for zoom 6 to 11 render with pins on the right places. |
| M3 | Core screens | T08, T09, T10, T11 (parallel) | Each area passes its own tests on the kit page and in the app with seed data. |
| M4 | One app | T12 | All of S01 to S18 in scope work together on real data. Journeys J1 to J9 pass by hand. First deploy to Pages if the repo is public. |
| M5 | Checked from four sides | T13, T14, T15, T16 (parallel) | Test suite written and run; reports list every failure. Blind audit and copy review delivered. Roamers pass their gate or the switch is set to `query`. **Freeze** of features at the end of M5. |
| M6 | Hardened | T17 | Every "must fix" from M5 closed or handed to the coordinator with a reason. Full test plan green. |
| M7 | Seen by fresh eyes | T18, T19 (parallel), then T20, T21 | Persona report has no open blocker. Final review says "Go". Release checklist passes. The owner gets the link, a one-page list of known gaps, and the decisions the demo is meant to settle. |

## 8. Which BMAD documents are worth writing

| Document | For the demo | After the demo |
| --- | --- | --- |
| Product brief | No. The product audit and `CLAUDE.md` already say who it is for and why. | No. |
| PRD (`prd`) | No. It would restate open decisions the demo is about to settle. | Yes. Written from the audit, the screens and what the demo taught. |
| UX spec (`ux-system`) | Only its token half: `DESIGN.md` from task T03, in decision-first form. | Yes, once you approve the look on the live demo. |
| Architecture spine (`arch-spine`) | Section 2 of this plan does that job. | Yes. It records the deviations listed in 2.1 and the real pipeline. |
| Epics and stories | No. The briefs in section 10 are the stories, with gates. | Yes, for the path from 40 to 100 animals and the real spotting formula. |

## 9. Work breakdown

"Needs" names owner decisions (R = review.md, P = this plan). Rounds are fix rounds after the first build.

| ID | What | Model, effort | Depends on | Needs | Outputs | Gates | Rounds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T00 | Record owner decisions; purge the outline from history after T01 | Coordinator | | R1, R2, R3 | Dated calls in both docs; forced push | `git log --all -- docs/ideation/geo/kerala.json` shows only the new file | |
| T01 | Repo hygiene and open boundary | Sonnet 5.5, high | T00 (R2, R3) | R3 | `LICENSE`, `LICENSE-content.md`, `NOTICE.md`, new `docs/ideation/geo/kerala.json`, README status line | Boundary loads in the five scripts; licence recorded | 1 |
| T02 | Scaffold, data build, contracts, CI and deploy workflow | Opus 5.5, high | T01 | P1, P2 | Section 2.2 skeleton, 3 seed animals, `deploy.yml` | `npm run check`, `build`, `test:smoke` pass under the base path | 2 |
| T03 | Design system: tokens, components, kit page, `DESIGN.md` | Fable 5.2, high | T02 | P1, R6 | `src/styles/`, `src/components/ui/`, `src/pages/dev/kit.astro`, `DESIGN.md` | Contrast table passes; kit screenshots at 1x; axe clean on the kit | 2 |
| T04 | Dataset A: 16 parks, 15 mammals, 6 reptiles | Opus 5.5, high | T02 | P2, R4 | `data/curated/parks/*.json`, 21 animal files | `check:data` passes; every fact has a status and basis | 1 |
| T05 | Dataset B: 15 birds, 4 amphibians, 10 towns | Opus 5.5, high | T02 | P2, R4 | 19 animal files, `towns.json` | Same | 1 |
| T06 | Fetch scripts and the Refresh data workflow | Opus 5.5, high | T02 | P6 | `scripts/fetch/`, `data-refresh.yml`, fixtures, `data/sources/` | Unit tests on fixtures; a real run if hosts are allowed | 2 |
| T07 | Base map tiles and outline layer | Opus 5.5, high | T01, T02 | P1 | `scripts/tiles/`, `public/tiles/`, `public/geo/` | Position check for 16 parks; three zoom screenshots; size under 12 MB | 2 |
| T08 | Map: MapLibre, pins, dots, labels, controls, key, location card | Opus 5.5, high | T03, T07 | R6 | `src/components/map/`, `src/lib/declutter.ts`, `geo.ts`, `src/copy/map.ts` | Declutter unit tests; map e2e subset; axe | 2 |
| T09 | List, filters, sort, search, scope line, return-visit row | Opus 5.5, high | T03 | R6 | `src/components/list/`, `src/lib/search.ts`, `src/copy/list.ts` | Unit tests; list e2e subset; axe | 2 |
| T10 | Animal panel with every section, popovers and ⋯ menu | Opus 5.5, high | T03 | R6 | `src/components/panel/`, `src/lib/scores.ts`, `src/copy/panel.ts` | Unit tests; panel e2e subset; axe | 2 |
| T11 | Flag form and endpoint script, static pages, states, phone page | Sonnet 5.5, high | T03 | P4, R5 | `src/components/flag/`, `tools/flag-endpoint/`, the three static pages, `src/copy/flag.ts`, `pages.ts` | Flag e2e with a mocked endpoint; axe | 2 |
| T12 | Integration: one app on real data | Opus 5.5, high | T04 to T11 | | `App.tsx`, glue, merged data | J1 to J9 by hand; `check` and `build` green | 2 |
| T13 | Roam integration behind the switch | Fable 5.2, high | T12, character outputs | P3 | `src/components/roam/`, `scripts/vendor-characters.mjs`, roam tests | Section 2.6 gate, or a clear "ship as query" report | 2 |
| T14 | Write and run the full test suite | Sonnet 5.5, high | T12 | | `tests/e2e`, `a11y`, `visual`, `perf`, a failure report | Suite runs; every failure has a reproduction | 1 |
| T15 | Blind data audit | Fable 5.2, high | T04, T05 | | `data/audit/blind.json`, `disputes.json`, report | All 40 animals covered | 1 |
| T16 | Copy review | Fable 5.2, medium | T12 | | `docs/research/2026-12-05-launch-review/reports/copy-review.md` | Every string judged | 1 |
| T17 | Hardening fixes | Opus 5.5, high | T13 to T16 | | Fixes across `src/` and `data/` | Whole test plan green | 2 |
| T18 | Persona usability walkthrough | Fable 5.2, high | T17 | | `reports/persona-walkthrough.md` with screenshots | Six tasks by two personas | 1 |
| T19 | Final independent review | Fable 5.2, high | T17 | | `reports/final-review.md` | "Go" or a ranked fix list | 1 |
| T20 | Fixes from T18 and T19 | Opus 5.5, high | T18, T19 | | Fixes | Reviewer's blockers closed; test plan green | 2 |
| T21 | Release checklist | Haiku 5.5, low | T20 | | `reports/release-checklist.md` | Every line yes or no with evidence | 1 |

Parallel waves: T01 · T02 · T03 to T07 · T08 to T11 (T15 may start here) · T12 · T13, T14, T16 · T17 · T18, T19 · T20 · T21. Parallel agents work in separate Git worktrees; the owned paths make the merges clean.

Makers and reviewers are apart: T14 tests what T08 to T12 built; T15 audits T04 and T05 without seeing them; T16, T18 and T19 only read and report; T17 and T20 fix but do not review.

## 10. Agent briefs

Each brief can be pasted as it is. Every agent first reads `CLAUDE.md`, then sections 2 and 3 of `docs/research/2026-12-05-launch-review/build-plan.md` (called "the plan" below), then the files its brief names.

### T01: Repo hygiene and open boundary

**Model:** Sonnet 5.5, high. **Rounds:** 1.

You are preparing the Close to Nature repo (`/home/user/closetonature`) to become public. Read `CLAUDE.md`, the plan sections 2 and 3, and `docs/research/2026-12-05-launch-review/review.md` findings LR-B1, LR-B2 and LR-L5.

Do:

1. Replace `docs/ideation/geo/kerala.json` with an openly licensed outline of Kerala, in the same shape: one GeoJSON `Feature` whose `geometry` is a `MultiPolygon` in longitude and latitude. Try sources in this order and take the first whose licence you can read in the source itself and which is public domain or CC BY: (a) geoBoundaries gbOpen India ADM1, from its public GitHub repository through `raw.githubusercontent.com`; (b) the Datameet `maps` repository; (c) Natural Earth 10 m admin-1 (`nvkelso/natural-earth-vector`). Keep only Kerala. Set `properties` to `{ "name": "Kerala", "source": …, "licence": …, "fetched": "YYYY-MM-DD" }`.
2. Check the five scripts that read the file still load it: `docs/ideation/tools/keralamap.py`, `docs/design/tools/final.py`, `docs/design/branding/basemaps/build/common.py`, `docs/design/branding/contour-v2/tools/relief.py`, `docs/design/characters/roam/data/build_data.py`. Import or run only the loading part. Do not regenerate any screen or image, and do not edit those scripts.
3. Add `LICENSE` and `LICENSE-content.md` with the licences the owner chose (the coordinator gives them to you; if not given, stop). Add `NOTICE.md` with the third-party credits in review section 7, the boundary's credit, and the Wikimedia Commons relief picture at `docs/design/branding/contour-v2/tools/kerala-relief-source.webp`. If you cannot find that picture's author in the repo, list it under "Credit incomplete" for the owner.
4. In `README.md`, add a "Licence" section of three lines pointing to those files.

**Owned paths:** `docs/ideation/geo/kerala.json`, `LICENSE`, `LICENSE-content.md`, `NOTICE.md`, `README.md`.

**Gates:** the new file parses and holds only Kerala; the five loaders run; no file in the working tree contains the GADM property names `ID_0` or `ENGTYPE_1`.

**Stop rule:** if no source with a readable open licence is reachable, stop and report which you tried.

### T02: Scaffold, data build, contracts, CI and deploy workflow

**Model:** Opus 5.5, high. **Rounds:** 2.

Build the walking skeleton of the demo at the repo root, exactly as the plan sections 2.1 to 2.4, 2.8 and 6.1 describe. Read also `docs/design/README.md` and screens S02 and S05 in `docs/design/final/screens/previews/`.

Do:

1. Create the Astro project with the versions in 2.1. Pin `@playwright/test` to 1.63.0. Install every dependency the plan lists now; later tasks may not change `package.json`.
2. `astro.config.mjs`, `src/lib/url.ts` and the routes in 2.3, including one static page per animal and `404.astro`.
3. `scripts/data/schema.mjs` (Zod, for the fact shape and the animal, park and published files in 2.4 and 4.3), `build-data.mjs` (merge rules in 2.4) and `validate.mjs`. Three seed animals (Asian elephant, Great hornbill, Purple frog) and three parks (`periyar`, `thattekad`, `wayanad`) as curated files, every fact `draft`.
4. `src/state/store.ts` exactly as the contract in 2.8, with the URL in sync.
5. `src/components/app/App.tsx` mounting four placeholder panes at fixed paths: `src/components/map/MapPane.tsx`, `list/ListPane.tsx`, `panel/Panel.tsx`, `flag/FlagDialog.tsx`. The list placeholder renders real tiles as static HTML from published data. The others show their name. Create empty copy files `src/copy/{map,list,panel,flag,pages}.ts`.
6. `scripts/check/copy-lint.mjs`, `size-budget.mjs`, `no-external.mjs`, and npm scripts: `check:data`, `check:copy`, `check:size`, `check` (all checks plus types and unit tests), `test:unit`, `test:e2e`, `test:smoke`, `test:a11y`, `test:visual`, `test:perf`, `build`, `preview`.
7. Playwright config that serves `dist` under `/closetonature/`. Three smoke tests: home renders three tiles; opening an animal changes the URL and Back restores it; no request goes outside the base path or to another host.
8. `.github/workflows/deploy.yml` as in 6.1. Check the current major version of each action if you can reach it; otherwise leave a comment naming the versions as unverified.
9. Add `data/published/` to `.gitignore`.

**Owned paths:** everything in the plan's section 2.2 tree except `docs/`, `data/curated/` beyond the six seed files, `scripts/fetch/`, `scripts/tiles/`, `tools/`.

**Gates:** `npm run check`, `SITE_BASE=/closetonature/ npm run build` and `npm run test:smoke` pass. `grep` finds no absolute site path in `src/` outside `url.ts`. First-view script under 100 KB gzip at this stage.

**Stop rule:** if a listed package version does not install, use the nearest version that does and report it. Do not add packages the plan does not list without reporting.

### T03: Design system, kit page and DESIGN.md

**Model:** Fable 5.2, high. **Rounds:** 2.

You own how the demo looks. Read `docs/design/README.md`, all final screens in `docs/design/final/screens/previews/` at 1x, `docs/design/branding/contour-v2/README.md` with its V1 previews, `docs/research/2026-12-04-mvp-audit/ux-audit.md` (CH-9, CH-20, CH-27, CH-44), and review findings LR-S4 to LR-S8, LR-S14 and LR-S15. The coordinator tells you the owner's call on the look (plan decision 1). If it is not given, stop.

Do:

1. `src/styles/tokens.css` and `base.css`: colour, type, space, radius, focus ring and motion tokens for the chosen look, with the other look as a second theme class so it can be switched. Body text at least 15 px. Self-hosted fonts.
2. `src/components/ui/`: Button, Chip, Tile, ScoreCard (word first, then number, then a 10-step bar that reads as "4 out of 10"), Popover, Menu, Dialog, SectionBar, Pin (normal, selected, focused, faded, with count), Dot, MapLabel, Tag ("Draft"), SkeletonTile, NoPhoto. Plain Preact, no state beyond open and closed.
3. `src/pages/dev/kit.astro`: every component in every state, including pins and faded pins laid over three crops of the real base map (dark forest, pale land, sea). Until T07's tiles exist, use `docs/design/branding/basemaps/kerala-relief-natural-640x668.webp`.
4. `DESIGN.md` at the repo root, in the decision-first layout: tokens, component rules, where colour may carry meaning (never alone), and a contrast table with measured ratios for text, controls, focus rings, and pins and faded pins on each map crop.
5. Take screenshots of the kit at 1280 × 720 and look at them at 1x. Fix what does not read.

**Owned paths:** `src/styles/`, `src/components/ui/`, `src/pages/dev/kit.astro`, `DESIGN.md`, `tests/visual/kit.spec.ts`.

**Gates:** every text pair at least 4.5:1 and every control and focus pair at least 3:1 in the contrast table, measured, not estimated. axe finds no serious or critical issue on the kit page. Faded pins do not use opacity over the map (LR-S14). `npm run check` passes.

**Stop rule:** if pins cannot reach 3:1 on dark forest in the V1 look without a halo wider than 4 px, report it with screenshots and propose the fallback rather than hiding it.

### T04: Dataset A: parks, mammals and reptiles

**Model:** Opus 5.5, high. **Rounds:** 1.

Write the curated data for the 16 parks, 15 mammals and 6 reptiles in the plan section 4. Read section 2.4, section 4 and rule C-6 twice. Read `scripts/data/schema.mjs` and the six seed files from T02 for the exact shape.

Do:

1. One file per park in `data/curated/parks/` with the slugs in 4.2: name, type, a fallback position to two decimals, a radius in km for the evidence step (10 to 25), and closed months only if you are sure.
2. One file per animal in `data/curated/animals/`: every field in 4.3, including the scientific name (stored for lookups, never shown). Parks only from the 16. List a park only if you would be surprised to be wrong. "How to spot" has the rows Best time, Season, Look for, Listen for, Bring. "Ways to see it" lists guided or official options first and any riskier option last with a one-sentence risk note. Leave the link fields empty: the fetch step fills them.
3. Every fact you write has `status: "draft"` and a one-sentence `basis` saying what kind of knowledge it rests on. No `source.url`. Where you are not sure, leave the field empty and say so in your report.
4. You may swap up to two animals in your groups, with a reason.

**Owned paths:** `data/curated/parks/`, the 21 animal files for your groups (overwrite the seed files for Asian elephant and Purple frog only if they are in your groups; Purple frog belongs to T05).

**Gates:** `npm run check:data` and `npm run check:copy` pass. No file has more than 5 relatives or 5 "also found in" places. No sentence promises a sighting. No safety tips beyond the risk note.

**Stop rule:** do not invent operators, prices, phone numbers, opening hours or counts. If a row needs one of those to make sense, leave the row out.

### T05: Dataset B: birds, amphibians and towns

**Model:** Opus 5.5, high. **Rounds:** 1.

The same brief as T04, for the 15 birds and 4 amphibians in the plan section 4.1, using the park slugs in 4.2 (do not create park files). Also write `data/curated/towns.json`: ten town names for map orientation (Thiruvananthapuram, Kollam, Alappuzha, Kottayam, Kochi, Thrissur, Palakkad, Kozhikode, Kannur, Munnar) with a fallback position to two decimals, each `draft`.

**Owned paths:** the 19 animal files for your groups, `data/curated/towns.json`.

**Gates and stop rule:** as T04.

### T06: Fetch scripts and the Refresh data workflow

**Model:** Opus 5.5, high. **Rounds:** 2.

Write the scripts that turn drafts into sourced facts, and the workflow that runs them where the network is open. Read the plan sections 2.4, 4.3 and 6.1, review section 7 and section 8.

Do:

1. `scripts/fetch/wikidata.mjs`: for each animal, find the one Wikidata taxon whose taxon name equals the stored scientific name; read the English label, the English Wikipedia sitelink, the Red List status (P141) with its IUCN identifier, and the image file name. For each park and town, find the item by name within Kerala; read coordinates and official website. Write `data/sources/wikidata.json` with the fetch date. Zero or several matches: record it as unresolved, never guess.
2. `scripts/fetch/photos.mjs`: for each animal's image (Wikidata image, else the lead image of the English Wikipedia article), read author, licence short name, licence URL and file page from the Commons API. Accept only CC0, public domain, CC BY and CC BY-SA. Download once, write 128, 480 and 1200 px WebP to `public/photos/`, and `data/sources/commons.json`. Strip HTML from author names.
3. `scripts/fetch/gbif.mjs`: for each animal and each of its curated parks, count GBIF records since 2015 within the park's radius, leaving out records marked captive or with coordinate uncertainty above 10 km. Write counts only to `data/sources/gbif-evidence.json`.
4. `scripts/fetch/links.mjs`: check every outgoing link once; write `data/sources/links-report.json`. A dead official link is removed from the published data by the build.
5. All four: polite rate limit, three retries, a clear User-Agent with a generic client name and the repo URL once it is public, and a failure never deletes the last good snapshot.
6. `.github/workflows/data-refresh.yml` as in 6.1, with a job summary: animals resolved, photos accepted and rejected with reasons, category mismatches against the drafts, links dead.
7. Recorded-shape fixtures in `tests/unit/fixtures/` and unit tests for parsing, licence filtering and the "never guess" paths.
8. If the coordinator says the hosts are reachable, run all four for real and commit nothing; leave the outputs in place and report the summary.

**Owned paths:** `scripts/fetch/`, `.github/workflows/data-refresh.yml`, `data/sources/`, `data/refresh-request.json`, `tests/unit/fetch*.test.ts`, `tests/unit/fixtures/`.

**Gates:** `npm run test:unit` passes. The scripts exit cleanly with a readable message when the network is blocked. `npm run check:data` passes with and without `data/sources/` present.

**Stop rule:** if an API's response shape is not known to you with confidence and the host is blocked, write the parser behind one small function, mark it "unverified against the live API" in the report, and do not pretend it was tested.

### T07: Base map tiles and outline layer

**Model:** Opus 5.5, high. **Rounds:** 2.

Turn the mockup base map into real map tiles. Read the plan section 2.5, `docs/design/branding/basemaps/README.md` and the scripts in `docs/design/branding/basemaps/build/`. The coordinator tells you the style (plan decision 1): `relief-natural` or a grey version of it.

Do:

1. `scripts/tiles/`: copy and adapt the existing pipeline (do not edit the original) to render Web Mercator tiles, 256 px WebP, zoom 6 to 11, over Kerala's bounding box plus 0.5 degrees. Use the finer WorldCover overview and Terrarium zoom 11 for zoom 10 and 11. Fade neighbouring states with a soft edge. Take the sea from the data. Add a `README.md` with the rebuild steps, the hosts used, and the credit lines.
2. Write the tiles to `public/tiles/{z}/{x}/{y}.webp` and a simplified outline to `public/geo/kerala-outline.geojson` (under 60 KB) from `docs/ideation/geo/kerala.json`.
3. A check script that draws the 16 park fallback positions on a stitched zoom 8 image and saves it to your scratch folder. Look at it at 1x: Kadalundi and Mangalavanam on the coast, Kumarakom by the lake, Chinnar at the eastern edge, Periyar, Eravikulam, Silent Valley and Wayanad in hill forest.
4. Stitched screenshots at zoom 7, 9 and 11. Look at them at 1x for seams, banding and noise.

**Owned paths:** `scripts/tiles/`, `public/tiles/`, `public/geo/`.

**Gates:** no missing tile inside the bounds; total under 12 MB; first-view tiles (zoom 7 at 640 × 668) under 400 KB; the position check holds; no visible seam at tile edges.

**Stop rule:** if zoom 11 is noisy or too large, stop at zoom 10 and report; the map then allows overzoom to 11.

### T08: Map

**Model:** Opus 5.5, high. **Rounds:** 2.

Build the map half of the app. Read the plan sections 2.5, 2.8 and 3, audit README section 3 (the crowding rule), `ux-audit.md` CH-4 to CH-15, screens S01 to S05 at 1x, review findings LR-S3, LR-S4, LR-S5, LR-S9, LR-S14, LR-S15, and `DESIGN.md`. Use components from `src/components/ui/`.

Do:

1. `src/lib/declutter.ts` as a pure function with unit tests: rank order, pin or dot by overlap, labels flip side, dots never vanish, at the default view about 9 pins and 7 dots for the 16 parks.
2. `MapPane.tsx`: MapLibre loaded by dynamic import, the raster source and outline, `maxBounds`, DOM markers for pins, dots, labels and towns, the WebGL-failure message.
3. Behaviour: a pin is a park and shows the photo of its easiest animal in the current filter with the park's count; selecting a park zooms to it and sets `selectedPark`; `focusAnimal` highlights that animal's parks and fades the rest; opening an animal fits the map to its parks; three controls (zoom in, zoom out, "All of Kerala").
4. The map key (opens once on the first visit, then by button) and the location card after it, over the sea at the top left. Location is used only to sort by nearest park and show "About 45 km from you". It is never stored or sent. Handle allowed, denied and outside Kerala.
5. The keyboard model in 2.8: one Tab stop, arrow keys between parks, visible focus, names such as "Periyar Tiger Reserve, 22 animals".
6. All motion off under reduced motion.

**Owned paths:** `src/components/map/`, `src/lib/declutter.ts`, `src/lib/geo.ts`, `src/copy/map.ts`, `src/state/map.ts`, `tests/unit/declutter.test.ts`, `tests/e2e/map.spec.ts`.

**Gates:** unit tests pass; your e2e file passes (pin select, dot select, key once, location three ways with mocked geolocation, keyboard walk); axe clean with the key open; MapLibre is not in the first script chunk.

**Stop rule:** as C-9. Do not add clustering or spiderfy.

### T09: List, filters, sort and search

**Model:** Opus 5.5, high. **Rounds:** 2.

Build the list half of the app. Read the plan sections 2.3, 2.8 and 3, `ux-audit.md` CH-2, CH-3, CH-17 to CH-23, CH-38, screens S02, S03, S04, S11, S12, S13 and S05 (the 240 px sidebar), review finding LR-S17, and `DESIGN.md`.

Do:

1. `ListPane.tsx`: the heading with count and scope ("31 animals at Thattekad Bird Sanctuary" with a ✕ chip), the demo line from 2.4, group chips with counts, sort menu, the tile grid (static HTML first, then live), the compact sidebar form when a panel is open with the active filter kept.
2. Tiles show name, words only ("Easy to spot · Endangered"), "Lives in 4 parks", the 480 px photo with lazy loading, or the "No photo yet" state.
3. Focus, tap or hover on a tile sets `focusAnimal`. Click or Enter opens the animal.
4. Header search: "Search animals or parks", results in two groups of up to five, matches on parts of English names, keyboard use by arrow keys and Enter, the no-results state with "Show all of Kerala".
5. "You looked at" row from the last five opened animals, kept in `localStorage`.
6. The list follows `selectedPark`, the group and the search. It does not follow the map view.

**Owned paths:** `src/components/list/`, `src/lib/search.ts`, `src/copy/list.ts`, `src/state/list.ts`, `tests/unit/search.test.ts`, `tests/e2e/list.spec.ts`.

**Gates:** unit tests pass; your e2e file passes (filter, sort, search both groups, no results, scope chip, return row, keyboard only); axe clean; tiles are in the HTML before any script runs.

### T10: Animal panel

**Model:** Opus 5.5, high. **Rounds:** 2.

Build the animal panel. Read the plan sections 2.3, 2.4, 2.8 and 3, `ux-audit.md` CH-24 to CH-37, screens S05, S05b, S06, S07, S08, S16 at 1x, review findings LR-S6, LR-S7, LR-S8, and `DESIGN.md`.

Do:

1. `Panel.tsx`: photo with credit and "More photos on Wikipedia", the name linking to Wikipedia, Copy link, the ⋯ menu (Copy link, Flag for review, View sources), a sticky section bar that scrolls to sections and updates the URL hash, and "Close ✕".
2. Three score cards: word first, then number and bar where a number exists, an (i) popover on each, "(how?)" jumping to How to spot. Risk by the fixed table. Trend as a word with whose trend it is. Empty states: "Not assessed yet", "No trend yet".
3. "Best chance" line with "Show on map". "Where in Kerala" rows with "Show on map"; frequency words only where the published data has them.
4. How to spot rows; Ways to see it with official options first and the riskier option last with its risk note; "Check the park is open" only when a link exists.
5. Favourite food, close relatives (those in the dataset open their panel; others are plain text with "Not in Kerala" where the data says so), Also found in, the sources line, and the footer by status: "Draft. Not checked yet." or "Checked [date] by [name]."
6. A "Draft" tag on each section whose facts are drafts.
7. `src/lib/scores.ts` with unit tests for the risk table and the score words.
8. Focus moves to the name on open and back on close. Esc order as in 2.8. The 250 ms slide is off under reduced motion.
9. The static animal page renders the same content without script, so it reads on a phone and for a shared link.

**Owned paths:** `src/components/panel/`, `src/lib/scores.ts`, `src/copy/panel.ts`, `src/state/panel.ts`, `tests/unit/scores.test.ts`, `tests/e2e/panel.spec.ts`.

**Gates:** unit tests pass; your e2e file passes (open, deep link, Back, Esc, Close, hash jump, each popover by keyboard, an animal with empty fields); axe clean with a popover and the menu open; no scientific name appears in the rendered page.

### T11: Flag for review, static pages, states and the phone page

**Model:** Sonnet 5.5, high. **Rounds:** 2.

Read the plan sections 2.3, 2.4, 2.7 and 3, audit README section 8, screens S10, S14, S15, S16, S17, S18, review findings LR-S11, LR-S12, LR-S13 and section 7, and `DESIGN.md`. The coordinator tells you the owner's calls on flags (plan decision 4) and phones (review decision 5).

Do:

1. `FlagDialog.tsx` exactly as 2.7: reason, note, optional email, hidden honeypot, the privacy line, the client limit, success (S18), failure, and the GitHub fallback when no endpoint is set. It opens when `ui.flagOpen` is true and returns focus on close.
2. `tools/flag-endpoint/Code.gs` and a `README.md` with eight numbered steps a non-developer can follow to create the Sheet, paste the script, deploy it as a web app and copy the URL into the GitHub variable.
3. `how-we-score.astro` (S16, in plain words, saying the spotting score is an estimate in this demo), `sources.astro` (S17: every source, its licence, the fetch date, the full map credits, a photo credit for every animal, and the counts of sourced, draft and checked facts, all generated from the data), `404.astro` (S15 unknown link).
4. Loading and error states for the list and panel (S15).
5. The phone layout below 720 px wide, by the owner's call: the S14 note with Copy link, and under option B the animal page content readable below it with no map.

**Owned paths:** `src/components/flag/`, `tools/flag-endpoint/`, `src/pages/how-we-score.astro`, `src/pages/sources.astro`, `src/pages/404.astro`, `src/components/states/`, `src/styles/phone.css`, `src/copy/flag.ts`, `src/copy/pages.ts`, `tests/e2e/flag.spec.ts`, `tests/e2e/pages.spec.ts`.

**Gates:** flag e2e passes against a mocked endpoint for success, failure, honeypot, limit and fallback; the success screen cannot appear without a successful send; axe clean on the form and the three pages; the Sources page lists a credit for every published photo.

**Stop rule:** do not put any email address or personal name in the site or the script.

### T12: Integration

**Model:** Opus 5.5, high. **Rounds:** 2.

Make one app out of the parts. Everything from T02 to T11 is merged in your tree. Read the plan in full, `docs/design/README.md` sections 1 and 3, and each earlier task's report (the coordinator gives them to you).

Do:

1. Wire the four panes in `App.tsx`. Remove placeholders. Resolve seams between slices in `src/state/`.
2. Run `npm run build` on the full dataset with `data/sources/` if present. Fix data that fails validation by leaving fields empty, never by guessing.
3. Walk journeys J1 to J9 from the plan section 5 in a real browser at 1280 × 720 and 1440 × 900 with screenshots, and Anjali's journey in `docs/design/README.md` section 1. Fix what breaks.
4. Check the load order in 2.5 and the size budget.
5. Write `docs/research/2026-12-05-launch-review/reports/integration.md`: what works, known gaps, and every place the build differs from the drawn screens, with the reason.

**Owned paths:** all of `src/`, `data/curated/` (empty a field, do not rewrite facts), `tests/e2e/smoke.spec.ts`, `reports/integration.md`.

**Gates:** `npm run check`, `build`, every existing e2e file and `test:a11y` pass; J1 to J9 pass by hand; the size budget holds.

### T13: Roam integration

**Model:** Fable 5.2, high. **Rounds:** 2.

Put the roaming animals on the real map, behind a switch. Read the plan section 2.6 and 2.8, `docs/research/2026-12-05-character-study/README.md` (rules ROAM, BUD, CTX, INT, PERF, ACC, NEV), `adr-character-engine.md` ("Integration with the MapLibre map", "Reduced motion and Pause"), review findings LR-S1 to LR-S3 and LR-S9, and whatever exists in `docs/design/characters/v2/` and `docs/design/characters/roam/` with their tests and review notes.

First, check the inputs: do the engine and the roam world exist, do their own tests pass, do they meet the two interfaces in 2.6, and which species have a "pass" from the art review. If an interface differs, write a thin adapter. If the roam world only works in mockup pixels, or fewer than four species have passed, do steps 1 to 3 only and report "ship as query".

Do:

1. `scripts/vendor-characters.mjs` and `src/vendor/characters/` as in 2.6.
2. `src/components/roam/`: the overlay canvas, the frame loop, the `context` builder, the hit-proxy buttons, the Pause control, reduced motion, the hidden-tab stop, the switch `PUBLIC_ROAMERS`, lazy loading after the map's first idle.
3. The rules that depend on the app: only species the published data links to that park (ROAM-1), panel open shows only that animal (CTX-1), fade with faded pins (CTX-5), clearance from every pin, label, control and card (BUD-7), arrow-key reach inside the map group, name tags on focus and hover.
4. Tests in `tests/e2e/roam.spec.ts` for the roam row of the test plan, and a frame-time measure for 10 roamers.
5. Screenshots at state zoom and park zoom, looked at at 1x: do roamers read as "lives in this park" and not as pins or sightings? Say what you see.

**Owned paths:** `src/components/roam/`, `src/vendor/characters/`, `scripts/vendor-characters.mjs`, `src/state/roam.ts`, `src/copy/roam.ts`, `tests/e2e/roam.spec.ts`, `tests/perf/roam.spec.ts`.

**Gates:** with roamers off, the site's bundle and tests are unchanged. With roamers on: the roam tests pass, the median frame is under 4 ms for 10 roamers, the roam chunk is 40 KB gzip or less, axe is clean, and paused means 0 frames drawn.

**Stop rule:** never edit files under `docs/design/characters/`. If a defect is in the engine or the roam world, describe it for the coordinator and work around it only in the adapter.

### T14: Write and run the full test suite

**Model:** Sonnet 5.5, high. **Rounds:** 1.

You test what others built. Read the plan sections 2.8 and 5, review section 5, and `docs/design/README.md` section 3. Do not change anything under `src/`, `data/` or `scripts/`.

Do:

1. Complete `tests/e2e/` so journeys J1 to J9 are covered end to end (extend, do not duplicate, the files the builders wrote).
2. `tests/a11y/`: axe on the eight states, the keyboard-only runs of J5 and J7, the reduced-motion run, a 200% zoom check for horizontal scroll at 1280 px.
3. `tests/visual/`: the snapshot set in section 5, with motion off and roamers paused.
4. `tests/perf/`: largest paint on local preview, and the size budget wired into `check:size`.
5. Run everything. Write `docs/research/2026-12-05-launch-review/reports/test-report.md`: each failure with steps, expected, actual, a screenshot path and a severity (blocker, should fix, later).

**Owned paths:** `tests/` (not `tests/unit/`), `reports/test-report.md`.

**Gates:** every test either passes or has an entry in the report. No test is skipped without a reason in the report.

### T15: Blind data audit

**Model:** Fable 5.2, high. **Rounds:** 1.

You are a second, independent opinion on the animal facts. Read the plan sections 2.4 and 4, and rule C-6. Do not open `data/curated/animals/` until step 2.

Do:

1. From the animal list in 4.1 and the park list in 4.2 only, write `data/audit/blind.json`: for each animal your own Red List category, trend direction and whose trend, the parks among the 16 where you are confident it lives, best months, a spotting estimate from 1 to 10, and up to five close relatives. Use "unsure" freely.
2. Then read the curated files. Write `data/audit/disputes.json` listing each fact where you disagree or either side is unsure, by the rules in 2.4 and 4.3 (category differs; trend direction differs; a park is on one list only; spotting differs by 3 or more; months do not overlap).
3. Read every "How to spot" and "Ways to see it" text. List any claim that names an operator, a road, a time or a rule that you cannot stand behind, and anything that reads as a safety tip or a promise.
4. Write `docs/research/2026-12-05-launch-review/reports/data-audit.md`: counts, the ten facts you think most likely wrong and why, and the animals you would hold back from the demo.

**Owned paths:** `data/audit/`, `reports/data-audit.md`.

**Gates:** all 40 animals covered; every dispute names the file and field.

**Stop rule:** do not edit curated files. Do not mark anything as checked.

### T16: Copy review

**Model:** Fable 5.2, medium. **Rounds:** 1.

Review every word a visitor reads. Read `CLAUDE.md`, rule C-5, `ux-audit.md` R5, R6 and R10, then every file in `src/copy/`, every text field in `data/curated/`, and `tools/flag-endpoint/README.md`. Look at screenshots in `tests/visual/` to see the words in place.

Write `docs/research/2026-12-05-launch-review/reports/copy-review.md`: a table of string, problem, suggested wording, and "must fix" or "could fix". Judge: would a parent understand it on first read, is it calm and friendly, is it honest about what is a draft or an estimate, does every number have a word, does any line read as a safety tip, a promise or a slogan.

**Owned paths:** `reports/copy-review.md`. Read only otherwise.

### T17: Hardening fixes

**Model:** Opus 5.5, high. **Rounds:** 2.

Fix what the checks found. Read `reports/test-report.md`, `reports/data-audit.md`, `reports/copy-review.md`, the T13 report and `data/audit/disputes.json`. Fix every blocker and "must fix", then the "should fix" items in order until the round limit. For data, apply the dispute rules in the plan 2.4; do not replace a disputed fact with a new guess. For each item you do not fix, write one line saying why in `reports/hardening.md`.

**Owned paths:** `src/`, `data/curated/`, `scripts/`, `reports/hardening.md`. Not `tests/` except to update a snapshot you changed on purpose, with a sentence in the report.

**Gates:** the whole test plan is green: `npm run check`, `build`, `test:e2e`, `test:a11y`, `test:visual`, `test:perf`.

### T18: Persona usability walkthrough

**Model:** Fable 5.2, high. **Rounds:** 1.

Use the demo as two real people would, in a fresh context. Do not read the source code, the plan's architecture or earlier reports. Read only `CLAUDE.md` "Product in short" and `docs/design/README.md` section 1. Serve the built site (`npm run preview`) and drive it with Playwright at 1280 × 720, taking a screenshot at each step and looking at it at 1x before the next action. Act only on what the screen shows.

Personas: **Anjali**, a parent of two in Kochi, on a laptop in the evening, not a birder. **Rahul**, planning a five-day wildlife trip to Kerala in January, who knows his animals and distrusts vague claims.

Tasks, each from a cold start: (1) say what this site is and what a pin means, within 10 seconds of the first screen; (2) find where and when to see a Great hornbill and what to bring; (3) find which animals are at one park and pick two to look for; (4) find an animal the children saw: "a big black squirrel with a red-brown back"; (5) decide whether to trust the spotting score, and find out how it is made; (6) notice a fact that looks wrong and flag it. Also do task 2 by keyboard only, and open one animal link at 390 px wide.

Write `docs/research/2026-12-05-launch-review/reports/persona-walkthrough.md`: for each persona and task, the steps taken, the time and clicks, where they hesitated and why, a mood from 1 to 5, and a verdict: done, done with trouble, or failed. Then a ranked list of problems (blocker, should fix, later), each with a screenshot and a suggested fix. Say plainly whether the site is fun and whether the drafts are honestly labelled.

**Owned paths:** `reports/persona-walkthrough.md`, `reports/persona/` (screenshots).

### T19: Final independent review

**Model:** Fable 5.2, high. **Rounds:** 1.

You decide whether the owner should see this. Fresh context. Read `CLAUDE.md`, `review.md` and this plan, then inspect the code, the data, the built site in a browser at 1x, and the reports in `reports/`. Trust nothing you have not checked yourself.

Check, with evidence for each: every blocker and should-fix in `review.md` is closed or knowingly open; scope locks hold (no scientific names, nothing hover-only, park level only, English only); no draft fact is shown as sourced or checked; every photo has author and licence; the Sources page is complete; no request leaves the site; the base path works on a fresh `dist`; keyboard, focus, contrast and reduced motion; the size budget; the roamer switch state and whether roamers earn their place; the code is small and clear enough to hand to the next agent; the flag form cannot claim success falsely; no personal data in the repo.

Write `docs/research/2026-12-05-launch-review/reports/final-review.md` in the decision-first layout: "Go" or "Not yet", the decisions the owner should make on the live demo, then findings ranked blocker, should fix, later, each with file and line or a screenshot.

**Owned paths:** `reports/final-review.md`. Read only otherwise.

### T20: Fixes from the walkthrough and the final review

**Model:** Opus 5.5, high. **Rounds:** 2.

Fix every blocker in `reports/persona-walkthrough.md` and `reports/final-review.md`, then should-fix items in rank order until the round limit. No new features. Keep the whole test plan green. Write `reports/final-fixes.md`: fixed, not fixed and why. If a blocker needs an owner decision, stop and say which.

**Owned paths:** `src/`, `data/curated/`, `scripts/`, `reports/final-fixes.md`.

### T21: Release checklist

**Model:** Haiku 5.5, low. **Rounds:** 1.

Run each check and write yes or no with the command output or file path as evidence, in `docs/research/2026-12-05-launch-review/reports/release-checklist.md`. Do not fix anything.

1. `npm ci && npm run check && SITE_BASE=/closetonature/ npm run build` exits 0.
2. `npm run test:e2e` and `npm run test:a11y` exit 0.
3. `dist/index.html`, `dist/404.html`, `dist/sources/index.html`, `dist/how-we-score/index.html` exist, and one folder per animal under `dist/in/kerala/`.
4. No file under `dist/` contains `fonts.googleapis`, `localhost`, or an `href` or `src` starting with `"/"` that does not start with `"/closetonature/"`.
5. Every animal's photo in `public/photos/` has an author and a licence in its published file, `data/published/animals/<slug>.json` (`photo.value.author`, `photo.value.licence`). Featured animals' credits come from `data/sources/commons.json`; the light records' credits are stored in their curated files (final review F12).
6. `LICENSE`, `LICENSE-content.md`, `NOTICE.md` exist. `git ls-files` shows no `.env`, no `*.user.toml`, no `node_modules`.
7. No tracked file contains `ID_0` together with `ENGTYPE_1` (the old outline).
8. Every page in `dist/` has the `noindex` meta tag.
9. `.github/workflows/deploy.yml` and `data-refresh.yml` exist and parse as YAML.
10. Every "Owner's call" cell that a built feature depends on is filled in `review.md` and `build-plan.md`.

**Owned paths:** `reports/release-checklist.md`.

## 11. Risks and open questions

| ID | Risk | Likelihood | Effect | What we do |
| --- | --- | --- | --- | --- |
| PR-1 | The fetch scripts meet the real APIs for the first time in GitHub Actions and fail | Medium, if hosts stay blocked | No photos, no sourced facts on the first deploy | Plan decision 6. Fail-soft scripts, fixtures, a readable summary, and the site works with drafts and "No photo yet" |
| PR-2 | Two model passes agree on a wrong fact | Medium | A wrong fact marked Draft on the demo | Draft labels, the flag form, noindex, and a human check before any wider launch (OQ-L3) |
| PR-3 | The character work is not ready by the freeze | Medium | No roamers by default | The switch. The demo does not wait |
| PR-4 | Pins do not read on the V1 relief | Medium | Lower contrast, crowded look | T03 measures it first and reports a fallback; the grey theme is one class away |
| PR-5 | The Apps Script endpoint behaves differently from what is assumed (redirects, cross-origin rules) | Medium | Flags fail | GitHub fallback; the owner's one real test flag; failure never claims success |
| PR-6 | Parallel agents collide in shared files | Low | Rework | Owned paths, frozen files, worktrees, one integration task |
| PR-7 | The forced push cannot go through the coordinator's connection | Unknown | Delay before going public | The owner runs it locally, or review decision 2 option B |

| ID | Open question | Owner | Needed by |
| --- | --- | --- | --- |
| OQ-P1 | Are the 40 animals right? | Owner | Before T04 and T05 |
| OQ-P2 | Slowest laptop to test roamers on | Owner | Before T13 |
| OQ-P3 | Can the coordinator force-push to `main`? | Coordinator | Before the repo goes public |
