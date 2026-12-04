#!/usr/bin/env bash
# Rebuild every Kerala base map. One-time setup (see ../README.md):
#   pip install numpy scipy pillow rasterio scikit-image pysheds
#   (cd build && npm install)          # rough.js; Playwright is used from $(npm root -g)
# Downloads go to build/.cache (BASEMAP_CACHE), scratch files to build/work (BASEMAP_WORK).
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="${NODE_PATH:-}:$(npm root -g)"
python3 fetch.py          # DEM tiles + WorldCover overviews -> master grids
python3 rivers.py         # rivers traced from the DEM
python3 render_raster.py  # relief-natural, relief-muted, greenery-flat
python3 prep_rough.py     # hand-drawn geometry (forest, trees, hachures, rivers, waves)
node rough.mjs            # hand-drawn SVG + PNG (rough.js, Playwright)
python3 finish.py         # hand-drawn WebP + overview.png
