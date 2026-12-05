# M3b notes: reptiles and amphibians, "More to spot" (5 Dec 2026)

37 light records written (22 reptiles, 15 amphibians); none dropped. Checked by `node scripts/candidates/m3b-validate.mjs`.
Helper scripts (all under `scripts/candidates/`): `m3b-wikidata.mjs`, `m3b-names.mjs`, `m3b-photos.mjs` (calls the functions of `scripts/fetch/photos.mjs`), `m3b-inat-photo.mjs`, `m3b-records.mjs`, `m3b-validate.mjs`; data in `m3b-table.json` and `m3b-look-for.json`.

## Counts by kind
Reptiles: viper 4, cobra or krait 3, rat snake 2, vine or tree snake 2, keelback 3, earth snake 2, other snake 1, lizard 4, turtle 1.
Amphibians: tree or bush frog 5, night frog 2, dancing frog 2, stream frog 2, toad 1, other frog 3.
Snakes 17, frogs and toads 15 (floors were 12 each).

## Sourced and draft
- Sourced (read on 2026-12-05): common_name, risk_category (22 records), wikipedia (36), photo.
- Draft: kind (family from the iNaturalist taxon record, matched to a plain group by us), parks (25 have parks, basis "exact-location sightings near this park"; 12 have none, basis "sightings of this animal are blurred..."), look_for.
- `parks` is empty for: malabar-torrent-toad, beautiful-dancing-frog, kallar-dancing-frog, black-coral-snake, fungoid-frog, russells-viper, common-krait, large-scaled-pit-viper, vub-night-frog, wayanad-night-frog, two-lined-black-earth-snake, spotted-earth-snake.

## Names
- Order used: Wikipedia article title, else Wikidata English label or taxon common name (P1843), else the common name in the first sentence of the Wikipedia article, else iNaturalist. Each record's basis says which.
- Changed from the shortlist: Waynad bush frog to Wayanad bush frog; Rock Dragon to Peninsular rock agama; Common skittering frog to Skittering frog (Wikipedia lead); Fowlea piscator keeps iNaturalist's "Chequered keelback" (Wikipedia title is the American "Checkered"); Malabar Fungoid Frog to Fungoid frog (Wikipedia title); Elliot's, Wall's, Russell's, Anil's and Jayaram's lose no letters but slugs drop the apostrophe. VUB night frog stays: the only English name is the acronym (Vrije Universiteit Brussel).
- Anamala pit viper: Wikipedia's article on the same species calls it "Malabarian pit viper". Wikidata and iNaturalist say Anamala. Needs a person.
- Wynad keelback keeps the sources' spelling.

## Taxonomy disagreements (risk_category left out, "held")
The Wikidata item that holds the Wikipedia link is under an older name, so the Red List status is not safely about the species iNaturalist names. Rows ready for `data/audit/disputes.json`:
- elliots-forest-lizard: iNaturalist Monilesaurus ellioti; Wikidata Q2934377 is Calotes ellioti (status LC).
- malabar-torrent-toad: iNaturalist Blaira ornata; Wikidata Q1394471 is Ghatophryne ornata, with two statuses (EN and VU, VU preferred).
- fungoid-frog: iNaturalist Hylarana malabaricus; Wikidata Q28050925 and Wikipedia say Hydrophylax malabaricus (LC).
- large-scaled-pit-viper: iNaturalist Craspedocephalus macrolepis; Wikidata Q679436 is Trimeresurus macrolepis (NT).
Other records with no `risk_category` because the Wikidata item has no Red List status: anamala-pit-viper, walls-vine-snake, nilgiri-keelback, malabar-vine-snake, trinket-snake, urban-golden-backed-frog, wynad-keelback, beautiful-dancing-frog, kallar-dancing-frog, vub-night-frog, wayanad-night-frog.
Minor spelling variants, not held: Ptyas mucosa (Wikidata label "Ptyas mucosus"), Uropeltis maculata (item "maculatus"), Pseudophilautus wynaadensis (Wikidata label still "Philautus wynaadensis", taxon name matches). Two statuses at different rank: Wayanad bush frog and Western tree frog (LC preferred), Kerala warty frog (VU preferred), as `scripts/fetch/wikidata.mjs` does.
Other taxonomy notes: urban-golden-backed-frog has no Wikipedia link (Wikidata holds both Hylarana urbis and Indosylvirana urbis items, neither linked). chequered-keelback and nilgiri-keelback: the Wikipedia link sits on the older-name item (Q2717987, Q2384401); risk for chequered-keelback is read from the current Fowlea item.

## Photos
- 30 from Wikimedia Commons, 7 from iNaturalist (CC BY, CC BY-SA or CC0 as recorded).
- iNaturalist used for malabar-vine-snake (the Commons candidate was a different species, Ahaetulla nasuta, so it was rejected).
- iNaturalist also used for elliots-forest-lizard, peninsular-rock-agama, indian-black-turtle, oriental-rat-snake, travancore-wolf-snake, skittering-frog: Commons has files for them but `upload.wikimedia.org` answered HTTP 429 on every retry (also after a second pass), and `thumb.wikimedia.org` is blocked by the proxy. A later run of `m3b-photos.mjs` could replace these when the limit eases.
- The Wikidata image of the Wayanad bush frog shows a different frog (Raorchestes); it was skipped and the Commons lead image used.
- iNaturalist licences are version 4.0; recorded as such.
- Weak photos worth a human look: indian-cobra (hood from behind), trinket-snake (small pale snake).
