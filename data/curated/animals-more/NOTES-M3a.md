# M3a notes: "More to spot" birds and mammals (5 Dec 2026)

Written: 37 of 40 (27 birds, 10 mammals). All 37 have parks, a Wikipedia link, a name and a photo.

## Not written (no usable photo)

- malabar-starling (Sturnia blythii): the only photo, on Wikidata, has no author on its Commons file page, and there is no free lead image on Wikipedia.
- indian-giant-flying-squirrel (Petaurista philippensis): same reason, no author on the only candidate file.
- southern-hill-myna (Gracula indica): the photo script found one acceptable file, but every download from upload.wikimedia.org was refused with HTTP 429 over six attempts spread across about an hour (other agents were using Wikimedia). Not a licence problem. Worth one more try with `node scripts/candidates/m3a-photos.mjs` when the host is quiet; the plan file used was a throw-away in the scratchpad (slug, scientific name, Wikidata ID, Wikipedia title, Wikidata image names).

## Names changed from the shortlist

Names come from the English Wikipedia article title on the Wikidata item (sourced), not from the shortlist.

- Gray-fronted Green-Pigeon -> Grey-fronted green pigeon
- Oriental Honey-buzzard -> Crested honey buzzard
- Northern Palm Civet -> Asian palm civet
- Common Giant Flying Squirrel -> Indian giant flying squirrel (dropped, no photo)
- Malabar Sacred Langur -> Black-footed grey langur (draft: the Wikipedia title says "gray"; changed to Indian spelling)
- Indian Chevrotain -> Indian spotted chevrotain
- Gray slender loris -> Grey slender loris (draft, same spelling change)
- Muntjac kept as the Wikipedia title "Northern red muntjac"; the look-for line says "also called the barking deer". Wikipedia's "Barking deer" is not a species article.
- Capitalisation follows Wikipedia (sentence case), as in the featured records. Wikidata's label for black-rumped flameback has a typo ("Flameblack"), so the Wikipedia title was used.

## Sourced and draft

- Sourced: common name (except the two grey spellings), Wikipedia link (Wikidata sitelink), risk category, photo (Commons file page; credit and licence read by scripts/fetch/photos.mjs).
- Draft: both grey names, parks, look_for.
- Risk held (field left out): indian-grey-mongoose. Wikidata item Q123862361 has no Red List status (P141). The fetch script would also give nothing.
- Malabar barbet: Wikidata has two items for it (Q2884241 old name Megalaima malabarica, no article or status; Q27074869 current name, with article and LC). Used Q27074869.
- Parks: taken from the shortlist's `parks_with_records` (all exist in data/curated/parks/). The `parks_other_exact_records` (one or two records) were not used.

## Wikimedia conduct

Requests were spaced 2.5 s apart (3 s for photo downloads) with the bot User-Agent. Several 429s were met and backed off. thumb.wikimedia.org is not allowed by the proxy, so downloads came from upload.wikimedia.org.

## Tools

- scripts/candidates/m3a-wikidata.mjs: finds items by iNaturalist taxon ID, reads label, sitelink, status, images with scripts/fetch/wikidata.mjs's own reader.
- scripts/candidates/m3a-photos.mjs: wrapper around scripts/fetch/photos.mjs `run()`; copies accepted WebP files to public/photos/.
- Records follow the featured shape plus `tier` and `look_for`, which the schema does not know yet (M4). Validated with the schema extended by those two fields: 37 of 37 pass, park slugs exist, 111 photo files exist.
