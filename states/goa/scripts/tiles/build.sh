#!/usr/bin/env bash
# Rebuild a state's base map tiles and outline. See README.md in this folder.
#   pip install numpy scipy pillow rasterio pysheds shapely
# The state comes from TILES_STATE (default goa; config/<state>.json) or TILES_CONFIG.
# Downloads and intermediate grids go to the config's cache folder (Goa: ~/.cache/closetonature-tiles/goa,
# about 1 GB), or TILES_CACHE. Check pictures go to TILES_CHECK (default <cache>/check), never to the repo.
set -euo pipefail
cd "$(dirname "$0")"
export TILES_STATE="${TILES_STATE:-goa}"
python3 fetch.py          # Terrain Tiles + WorldCover overviews -> coarse and fine master grids
python3 rivers.py         # rivers traced from the elevation data
python3 outline.py        # <out_geo>/<state>-outline.geojson
python3 render.py         # <out_tiles>/{z}/{x}/{y}.webp and meta.json
python3 check.py          # gates: complete, size, park positions, pictures
node maplibre-shot.mjs    # the tiles and outline in MapLibre, as the app loads them
