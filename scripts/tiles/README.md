# Base map tiles

Builds `public/tiles/kerala/{z}/{x}/{y}.webp` (the Contour V1 Full relief look, the `relief-natural` style, natural colour) and `public/geo/kerala-outline.geojson`. Adapted from `docs/design/branding/basemaps/build/`, which is left unchanged.

## Rebuild

```
pip install numpy scipy pillow rasterio pysheds shapely
scripts/tiles/build.sh            # about 10 minutes; the first run downloads about 150 MB
```

Steps: `fetch.py` (source grids) → `rivers.py` → `outline.py` → `render.py` → `check.py` (the gates) → `maplibre-shot.mjs` (loads the tiles in MapLibre). Downloads and intermediate grids go to `~/.cache/closetonature-tiles` (`TILES_CACHE`, about 1.5 GB). Check pictures go to `TILES_CHECK` and never into the repo. Rebuild once a year, or when WorldCover publishes a new year.

**Hosts used at build time only:** `s3.amazonaws.com` (Terrain Tiles) and `esa-worldcover.s3.eu-central-1.amazonaws.com`. Nothing is fetched at run time.

## What is built

| | |
| --- | --- |
| Tiles | 256 px WebP, tile zoom 6 to 11. 1,312 tiles, about 2.7 MB. `public/tiles/kerala/meta.json` holds the bounds, zooms, count and credit line. |
| Bounds | Kerala's bounding box plus 0.5° north and south, and 1.2° east and west (73.67, 7.79, 78.61, 13.30). The plan asked for 0.5° all round. The wider east and west margin lets the whole state fit a 640 × 668 pane with `maxBounds` set to these bounds. |
| Data per zoom | Zoom 6 to 9: WorldCover 1/32 overview (about 300 m) and Terrarium zoom 9. Zoom 10 and 11: WorldCover 1/8 overview (about 75 m) and Terrarium zoom 11. |
| Look | The colours and blending of `relief-natural`. The neighbouring states fade 80% towards paper, with a soft edge (0.35 km). The sea comes from the land-cover data, and Kerala's colour reaches the coast the data shows. Rivers are traced from the elevation data. They show inside Kerala only, and not on the flat coastal plain or over lakes. No border line is baked into the tiles. |
| Outline | Two features. `part: "state"` is the MultiPolygon, simplified to about 110 m. `part: "land-border"` holds only the stretches along neighbouring land, as a MultiLineString. Draw `land-border` as the line layer: the coast in the outline is coarser than the coast in the tiles. 57 KB. |

## For the map (T08)

- MapLibre counts zoom in 512 px tiles, so for these 256 px tiles **MapLibre zoom = tile zoom − 1**. Use a raster source with `tileSize: 256`, `minzoom: 6`, `maxzoom: 11` and `bounds` from `meta.json`. A map `maxZoom` of 11 gives one level of overzoom. The plan's "maxZoom 12" was written in tile zoom.
- Set `maxBounds` to `meta.json` bounds. The whole state then shows at about MapLibre zoom 6.6, which loads tile zoom 7 and 8 (19 KB and 69 KB for all tiles at those zooms).
- Line layer: `filter: ['==', ['get', 'part'], 'land-border']`, ink `#1E2B2F`, width about 1.1 px. `maplibre-shot.mjs` shows this set-up.
- Mahe (Puducherry) is not filled in as Kerala. It shows faded, with its border line.

## Credit lines (map corner and Sources page)

- © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0.
- Elevation: Terrain Tiles (Mapzen, AWS Open Data), with SRTM and GMTED2010 from the U.S. Geological Survey and ETOPO1 from NOAA.
- Boundary: geoBoundaries gbOpen IND ADM1 (CC BY 4.0), from DataMeet India.

Short form, as in `meta.json`: "ESA WorldCover 2021 (CC BY 4.0) · Elevation: Mapzen Terrain Tiles (SRTM, USGS, NOAA) · Boundary: geoBoundaries (CC BY 4.0)".

## Limits

- "Forest" is a cartographic split: tree cover in the hills counts as forest, and tree cover on the low plain as tree-rich farmland (see the basemaps README, section 3).
- Traced rivers are approximate. Big rivers and lakes come from WorldCover.
- WebP compresses each tile on its own. This adds a colour step of about 2 levels in 255 at tile edges at zoom 11. `check.py` measures it. It cannot be seen at 1x.
