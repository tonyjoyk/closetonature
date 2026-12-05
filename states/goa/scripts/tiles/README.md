# Goa base map tiles

Builds `states/goa/public/tiles/{z}/{x}/{y}.webp` (with `meta.json`) and `states/goa/public/geo/goa-outline.geojson`, in the same Contour V1 Full relief look (`relief-natural`, natural colour) as Kerala. These are copies of `scripts/tiles/`, changed so that every state setting comes from one config file: `config/goa.json`. `config/kerala.json` holds the constants the Kerala scripts hard-code, so the same scripts rebuild Kerala too (tested, see below). `scripts/tiles/` is not edited.

## Rebuild

```
pip install numpy scipy pillow rasterio pysheds shapely
states/goa/scripts/tiles/build.sh                     # Goa, about 10 minutes; first run downloads about 1 GB
TILES_STATE=kerala states/goa/scripts/tiles/build.sh  # Kerala, into public/ (do not run while the Kerala demo is tested)
```

Steps: `fetch.py` (source grids) → `rivers.py` → `outline.py` → `render.py` → `check.py` (gates) → `maplibre-shot.mjs` (MapLibre screenshots). The state is chosen with `TILES_STATE` (default `goa`) or `TILES_CONFIG=<path>`. Downloads and grids go to the config's `cache` (Goa: `~/.cache/closetonature-tiles/goa`, about 4 GB with the derived grids; Kerala keeps `~/.cache/closetonature-tiles`). `TILES_OUT`, `TILES_GEO_OUT`, `TILES_CACHE`, `TILES_CHECK` override the folders. Check pictures never go into the repo.

If you change a mask or forest setting in the config, delete the derived grids in the cache first (`*_sea.npy`, `*_kclosed2.npy`, `*_keff2_*`, `*_fw.npy`, `*_L_*`, `work/rivers.json`); the downloads (`terrarium*/`, `wc*_*.npy`) can stay.

The outline source, `states/goa/data/sources/geo/goa.json`, was fetched once by hand (5 Dec 2026): the Goa feature of the geoBoundaries gbOpen IND ADM1 full file from `media.githubusercontent.com` (the `raw.githubusercontent.com` link gives a Git LFS pointer). Source URL, sha256, licence and date are in its properties.

**Hosts used at build time only:** `s3.amazonaws.com` (Terrain Tiles), `esa-worldcover.s3.eu-central-1.amazonaws.com`, and once for the outline `media.githubusercontent.com`. Nothing is fetched at run time.

## What is built

| | |
| --- | --- |
| Tiles | 256 px WebP, tile zoom 8 to 13. 1,204 tiles, 2.2 MB (zoom 8: 4, 9: 6, 10: 20, 11: 64, 12: 240, 13: 870). |
| Bounds | Goa's bounding box plus 0.15° north and south and 0.30° east and west: 73.38, 14.75, 74.64, 15.95. With `maxBounds` set to these, the whole state fits the 640 × 668 pane at MapLibre zoom 8.91 (tile zoom 9.9). The wider east-west margin is needed because the pane is nearly square and Goa is tall. |
| Zoom range | Goa is about a tenth of Kerala's area, so the range moves up about 2.3 levels. State view is tile zoom 9.9 (Kerala 7.6). Park zoom is about tile zoom 11, where the closest parks (Netravali to Cotigao 15.6 km, Bondla to Mollem 16.5 km) are about 210 px apart; even at the state view they are about 100 px apart. Tile zoom 13 (about 18 m a pixel) is the native limit because WorldCover (10 m) and the elevation data (about 30 m) hold detail down to there: Chorao island, the mangrove channels and the Cumbarjua canal read at 13. Zoom 14 would add about 5 MB of upsampled data. Zoom 8 is kept (4 tiles, 16 KB) for panes larger than 640 × 668. |
| Data per zoom | Zoom 8 to 11: WorldCover 1/8 overview (about 74 m) and Terrarium zoom 11. Zoom 12 and 13: WorldCover 1/2 overview (about 18 m) and Terrarium zoom 12. Kerala uses 1/32 and 1/8. |
| Look | Same colours and blending as Kerala. Maharashtra and Karnataka fade 80% towards paper, with a softer edge than Kerala's (0.15 km, because the zooms are higher). The sea comes from WorldCover; Goa's colour reaches the coast the data shows, and the small islands the outline leaves out (Grande Island, St George's) are drawn as Goa. Rivers are traced from the elevation data and shown inside Goa only. The Mandovi and Zuari estuaries, Chorao, Divar and the mangroves come from WorldCover. No border line is baked in. |
| Outline | Two features, as Kerala's. `part: "state"`: MultiPolygon simplified to about 110 m (556 points). `part: "land-border"`: only the Maharashtra and Karnataka borders (3 lines). 16.5 KB. Draw `land-border` as the line layer. |

## What differs from the Kerala pipeline

All of these are config switches; Kerala's config keeps its old behaviour.

- **Forest rule retuned** (the PRD asked for it). Kerala: tree cover counts as forest above about 150 to 350 m or with 80 m of relief within 3 km. Goa: from 100 m (full at 260 m), or 80 m of relief within 5 km. With Kerala's rule the Mhadei point (a valley floor at 123 m, 98% tree cover) read as farmland. Goa's lowland cashew, coconut and paddy stay light green.
- **Sea grows back by a round distance** (`sea_regrow: "disc"`), not by cross steps. At zoom 13 the cross steps left triangles of lake colour between the headlands at Vasco.
- **Sea fades into estuaries** (`sea_blend_km: 0.5`). Where the open sea meets the Zuari and Mandovi, the sea colour fades to the river colour instead of a hard straight line.
- **Offshore islands** (`islands_km: 6`): small islands within 6 km of the outline are drawn in Goa's colour.
- **Closing step** (`kerala_area_coarse`) now uses distance transforms instead of `binary_closing`. Same cells (tested on Kerala's grid), but fast for the 76-cell radius of Goa's finer grid.
- **Check**: park expectations are written as thresholds in the config (`height_m_min`, `forest_min`, `water_km_max`, `mangrove_min` ...) instead of Python lambdas, and every park file in `parks_dir` is checked, including files the config does not list.
- Credit line changed: the Goa outline is CC BY 2.5 India, not CC BY 4.0.

**Kerala reproduction test:** with `TILES_STATE=kerala` and outputs sent to a scratch folder, all 1,312 Kerala tiles and `meta.json` came out byte-identical to `public/tiles/`. The outline was identical except for one property, the script path in `simplified`, which matches again once the scripts are back in `scripts/tiles/`.

## Merging back into scripts/tiles (G6)

1. Copy `common.py fetch.py masks.py rivers.py outline.py render.py check.py maplibre-shot.mjs build.sh config/` over `scripts/tiles/`.
2. Change the default state from `goa` to `kerala` in three places: `common.py` (`TILES_STATE`), `maplibre-shot.mjs` (`TILES_STATE`) and `build.sh`. Or keep `goa` and always pass `TILES_STATE`.
3. Run `TILES_STATE=kerala scripts/tiles/build.sh` into a scratch `TILES_OUT` and `diff -r` against `public/tiles/`: it must be identical.
4. Move `states/goa/public/tiles` to wherever G6 puts per-state tiles (for example `public/tiles/goa/`) and update `out_tiles` and `out_geo` in `config/goa.json`.
5. Merge this README into `scripts/tiles/README.md`.

## For the map (G6)

- MapLibre zoom = tile zoom − 1 (256 px tiles). Raster source: `tileSize: 256`, `minzoom: 8`, `maxzoom: 13`, `bounds` from `meta.json`. Map `maxZoom: 13` gives one level of overzoom (tile zoom 14), as Kerala does.
- Set `maxBounds` to `meta.json` bounds and fit to the state bbox `[[73.675, 14.901], [74.336, 15.801]]` with padding 14. The whole state then shows at MapLibre zoom 8.91 and loads tile zoom 10 (20 tiles, 75 KB). The bounds allow zooming out to about MapLibre 8.56.
- Line layer: `filter: ['==', ['get', 'part'], 'land-border']`, ink `#1E2B2F`, width about 1.1 px. `maplibre-shot.mjs` shows this.
- Kerala-only zoom constants in the app need per-state values. They are in tile zoom: `LABEL_ZOOM 8` and `TOWN_ZOOM 7.4` in `src/components/map/MapPane.tsx`, `SIZE_ZOOM [7.75, 9]` in `src/components/roam/runtime.ts`. For Goa add about 2.3 (state view 9.9, park zoom about 11). `runtime.ts` also assumes a land-mask cell of 1/375 degree.
- The Tiracol enclave north of the Terekhol river is part of the outline and is drawn as Goa.

## Credit lines (map corner and Sources page)

- © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0.
- Elevation: Terrain Tiles (Mapzen, AWS Open Data), with SRTM and GMTED2010 from the U.S. Geological Survey and ETOPO1 from NOAA.
- Boundary: geoBoundaries gbOpen India ADM1, from DataMeet India community and Election Commission of India data. Licence CC BY 2.5 India (CC BY 2.5 IN).

Short form, as in `meta.json`: "ESA WorldCover 2021 (CC BY 4.0) · Elevation: Mapzen Terrain Tiles (SRTM, USGS, NOAA) · Boundary: geoBoundaries gbOpen India ADM1, DataMeet (CC BY 2.5 IN)".

## Check results (5 Dec 2026)

All gates pass. Positions are checked against the curated park files in `states/goa/data/curated/parks/` (Wikidata points):

| Park | Height (m) | Forest | Water | Result |
| --- | --- | --- | --- | --- |
| Mhadei | 123 | 0.50 | | pass |
| Bhagwan Mahaveer and Mollem | 199 | 0.99 | | pass |
| Netravali | 358 | 1.00 | | pass |
| Cotigao | 109 | 0.93 | | pass |
| Bondla | 166 | 1.00 | | pass |
| Salim Ali (Chorao) | 3 | 0 | Mandovi 0.3 km, mangrove 25% within 2 km | pass |

Mhadei's Wikidata point is on a valley floor near the sanctuary's west edge, so it passes only with the retuned forest rule. Someone may want to move it further into the sanctuary.

## Limits

- "Forest" is a cartographic split by height and relief, not a forest inventory. It shows as soft-edged patches around hills.
- The elevation data is about 30 m, so the hill shading looks soft at zoom 13.
- WebP compresses each tile on its own, giving a colour step of about 2 levels in 255 at some tile edges at zoom 13 (as in Kerala). It cannot be seen at 1x.
