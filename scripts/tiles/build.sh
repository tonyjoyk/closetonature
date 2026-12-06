#!/usr/bin/env bash
# Rebuild the base map tiles and the outline. See README.md in this folder.
#   pip install numpy scipy pillow rasterio pysheds shapely
# Downloads and intermediate grids go to ~/.cache/closetonature-tiles (TILES_CACHE), about 1.5 GB.
# Check pictures go to TILES_CHECK (default ~/.cache/closetonature-tiles/check), never to the repo.
set -euo pipefail
cd "$(dirname "$0")"
python3 fetch.py          # Terrain Tiles + WorldCover overviews -> coarse and fine master grids
python3 rivers.py         # rivers traced from the elevation data
python3 outline.py        # public/geo/kerala-outline.geojson
python3 render.py         # public/tiles/kerala/{z}/{x}/{y}.webp and public/tiles/kerala/meta.json
python3 check.py          # gates: complete, size, park positions, pictures
node maplibre-shot.mjs    # the tiles and outline in MapLibre, as the app loads them
