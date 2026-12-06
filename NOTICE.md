# Notice: third-party credits

Close to Nature code is under the MIT licence (LICENSE). Our text, data and
illustrations are under CC BY 4.0 (LICENSE-content.md). The material below is
not ours. It keeps its own licence. Checked on 5 December 2026.

## Kerala boundary

- File: `docs/ideation/geo/kerala.json`
- Source: geoBoundaries gbOpen, India, ADM1 (state level), shape ID `1811400B45534780755480`, release build of 12 December 2023. Fetched 5 December 2026 from https://github.com/wmgeolab/geoBoundaries/blob/main/releaseData/gbOpen/IND/ADM1/geoBoundaries-IND-ADM1.geojson
- Upstream: DataMeet India community, from the Election Commission of India (boundary year 2011). https://github.com/datameet/maps
- Licence: the geoBoundaries repository states CC BY 4.0 (https://raw.githubusercontent.com/wmgeolab/geoBoundaries/main/LICENSE). The boundary's own metadata (`geoBoundaries-IND-ADM1-metaData.json` in the same folder) names "Creative Commons Attribution 2.5 India (CC BY 2.5 IN)". The DataMeet repository README states CC BY 4.0 (https://github.com/datameet/maps). All three allow reuse with credit.
- Changes we made: kept only the Kerala feature, wrapped its polygon as a MultiPolygon, replaced the properties. Coordinates are unchanged.
- Credit line: "Kerala boundary: geoBoundaries (William & Mary geoLab), from DataMeet India community and the Election Commission of India, CC BY."
- Earlier versions of this file used GADM data. That data is removed and is not used.

## Goa boundary

- File: `public/geo/goa-outline.geojson` (built by `states/goa/scripts/tiles/`).
- Source: geoBoundaries gbOpen, India, ADM1 (state level), the Goa feature. https://github.com/wmgeolab/geoBoundaries
- Upstream: DataMeet India community, from the Election Commission of India.
- Licence: Creative Commons Attribution 2.5 India (CC BY 2.5 IN), as the layer's own metadata (`boundaryLicense`) states. https://creativecommons.org/licenses/by/2.5/in/
- Credit line: "Goa boundary: geoBoundaries (William & Mary geoLab), from DataMeet India community and the Election Commission of India, CC BY 2.5 India."
- Goa's base map tiles (`public/tiles/goa/`) use the same land cover and elevation data as Kerala's (below), with the same credit.

## Goa evidence sources

- Goa's park evidence comes from the sources listed in `states/goa/data/evidence/sources.json` (publisher and licence of each). The site's Sources page lists them, with the animal and park pairs each one backs, under "Evidence for parks", Goa.

## Natural Earth outline (interim, roaming land mask)

- File: `docs/design/characters/roam/data/kerala-outline-naturalearth.geojson`
- Source: Natural Earth 1:10m Admin 1, States and Provinces. https://www.naturalearthdata.com
- Licence: public domain. No credit needed; we give it anyway.

## Base map data

- Land cover: ESA WorldCover 2021 v200. CC BY 4.0. "(c) ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium".
- Elevation: Terrain Tiles (Mapzen, AWS Open Data), with SRTM and GMTED2010 from the U.S. Geological Survey and ETOPO1 from NOAA. Attribution required. Full credit in `docs/design/branding/basemaps/README.md`, section 3.

## Reference relief picture

- File: `docs/design/branding/contour-v2/tools/kerala-relief-source.webp` (used only to fit and test the map, not shown in the app).
- Probable source: Wikimedia Commons, "File:India Kerala relief map.svg", https://commons.wikimedia.org/wiki/File:India_Kerala_relief_map.svg . Author: uploader C1MM ("Own work based on user NNW"), 23 August 2021. Derived from "File:India Kerala location map.svg" by NordNordWest (CC BY-SA 3.0 de). Topography from SRTM30, bathymetry from ETOPO1.
- Licence: CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0
- How sure: the 960 by 1399 pixel size matches a 960 pixel wide render of that SVG (874 by 1274). We could not download the image to compare pixels, because the image host was blocked. The other candidate, "File:India Kerala relief map.png" by Nzeemin (CC BY-SA 4.0), gives 1397 pixels high, so it fits less well.
- Share-alike: this licence requires adaptations to carry the same licence. Images made from it must say so. The shipped base maps are built from WorldCover and terrain data instead, not from this picture.

### Credit incomplete

- The owner should confirm which Commons file the picture came from, or delete it. Until then the credit above is a best match, not a certain one.

## Photos and illustrations from outside

- Animal photos, one per animal, from Wikimedia Commons and iNaturalist, each under its own licence (CC0, public domain, CC BY or CC BY-SA). Resized copies are in `public/photos/`, for Kerala and Goa alike (an animal in both states has one photo). Each photo's author, licence and link to its source page are in the animal's published data and on the site's Sources page. We made each photo smaller; tiles and pins show part of it.
- Red List category: IUCN assessment, read through Wikidata (CC0), or for a few animals through iNaturalist's taxon page. "IUCN Red List category, read from Wikidata on [date]" or "read from iNaturalist". No IUCN files are kept.
- Sighting counts: GBIF (records CC0, CC BY or CC BY-NC). Counts only, cited with the date.

## eBird

- Files: `data/sources/ebird-evidence.json` (Kerala) and `states/goa/data/sources/ebird-evidence.json` (Goa), written by `scripts/fetch/ebird.mjs` through the eBird API 2.0.
- What we took: counts only. For each park, how many of the most recent checklists at the park's own eBird hotspots include each bird, and how many different observers made them, with the dates and the public hotspot ids, names and positions. No checklist, no observer's name and no place finer than a hotspot is kept, and no species list is republished.
- Terms: used under the eBird API terms of use, non-commercial and credited. The owner confirmed on 6 December 2026 that these terms allow this use.
- Credit line: "eBird. An online database of bird distribution and abundance. eBird, Cornell Lab of Ornithology, Ithaca, New York. Available: https://www.ebird.org. (Accessed: 6 December 2026)." The site's Sources page gives the line for each state with the date its counts were read.

## Code and fonts used

- Walking for Nothing: character engine code (`docs/design/characters/engine/`) is adapted from Tony Joy's own project. It is covered by LICENSE.
- rough.js 4.6.6: MIT. Used in design tools.
- roughMaps (Alessio Coci): MIT. The technique only; no code is copied.
- MapLibre GL JS: BSD-3-Clause. Astro and Preact: MIT. To be listed with exact versions when the app is scaffolded.
- Fonts: Fraunces, Instrument Sans, DM Mono or Inter. SIL Open Font License 1.1. Keep each licence file with its font when fonts are added to the repo.
- BMAD Method 7.2.0 (`.claude/skills/`, `_bmad/`): its own licence, in its repository https://github.com/bmad-code-org/BMAD-METHOD .
