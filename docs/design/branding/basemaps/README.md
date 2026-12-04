---
title: "Close to Nature: Kerala base maps"
status: draft
created: 2026-12-04
updated: 2026-12-04
sources:
  - docs/design/tools/final.py (projector, STATE, PARKS)
  - docs/ideation/geo/kerala.json
  - ESA WorldCover 2021 v200, AWS Terrain Tiles (Terrarium), rough.js, roughMaps (technique only)
---

# Close to Nature: Kerala base maps

## For decision

Four real base maps of Kerala, built from open data, sized for the home map and the panel-open map. Pick the base map style for the mockups and, later, the real site.

### Summary

- **What:** Four styles × two sizes (640×668, 420×668), drawn through the mockups' own projection, so the pins line up. See [overview.png](overview.png).
- **For whom:** You choose a style. The UX spec and the architecture then take it up.
- **Why now:** The mockups use a reference relief picture. These show where the forest really is and how high the land is.
- **Scope:** Kerala at state zoom only. Neighbouring land is faded. No place labels: the app adds its own.
- **Biggest risk:** Colour on the map widens the "black-and-white UI" scope lock. Second risk: satellite land cover counts coconut, rubber and home gardens as tree cover, so "forest" is a cartographic split (see §3).

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Base map style | A) relief-natural · B) relief-muted · C) greenery-flat · D) hand-drawn | C for the MVP: calmest, the pins stand out, and it reads as forest against open land. B if relief matters more. D as a brand experiment. | |
| Colour on the map during the black-and-white phase | A) Allow a coloured base map now · B) Keep grey until the interaction design is final | A, with C or B: only the map gets colour, and it carries real information. | |
| Production base map | A) Our own tiles from this pipeline · B) The grey Protomaps base map as planned | A, built once and refreshed yearly (see §5). | |

### What changed since last version

- First version.

### Open questions

- The Kerala outline (`docs/ideation/geo/kerala.json`) looks like GADM data, which does not allow redistribution without permission. Replace it with an openly licensed boundary before launch? (OQ-1)

--- Below this line: build details for the coding agent ---

## 1. Files

| File | What it is | Size |
| --- | --- | --- |
| `kerala-relief-natural-{640,420}x668.webp` | Hillshade (light from the north-west) blended with land cover: forest green, tree-rich lowland in soft sage, cropland and grassland pale tan, built-up light grey, water soft blue, mangroves deeper green. Sea pale blue; neighbours 80% faded. | 20 / 18 KB |
| `kerala-relief-muted-{640,420}x668.webp` | The same, desaturated and lightened; sea is paper (#F6F4EE). | 9 / 8 KB |
| `kerala-greenery-flat-{640,420}x668.webp` | Forest against open land as smooth soft shapes, a very light tint for lowland trees, a very gentle hillshade. | 7 / 6 KB |
| `kerala-hand-drawn-{640,420}x668.webp` | roughMaps-like: wobbly pen outline, green-hatched forest with small trees, brown hachures on steep slopes, wobbly blue rivers, lakes hatched blue, wave strokes on paper. | 23 / 22 KB |
| `kerala-hand-drawn-{640,420}x668.svg` | The hand-drawn map as SVG. The 420 file is the 640 drawing cropped by its `viewBox`. | 310 KB each |
| `overview.png` | Contact sheet of every style and size with the `PARKS` points drawn on top. | 1.2 MB |
| `build/` | Scripts that rebuild everything (§4). | |

Using an image in a mockup: put it at (0, 0) with the map's own width and height, for example `<image href='data:image/webp;base64,…' width='640' height='668'/>`, then draw the outline with `fill='none'` (the current `kmap()` fills Kerala with #f4f4f4, which would hide the base map).

## 2. Projection

Every pixel goes through `projector(W, H, STATE, pad=14)` from `docs/design/tools/final.py` (equirectangular, longitude scaled by cos 10.5°, `STATE = (74.80, 77.50, 8.10, 12.85)`). Both sizes share one scale (134.7 px per degree of latitude); the 420 px map is the 640 px map shifted left by 110 px. Checked: Kadalundi and Mangalavanam sit on the coast, Kumarakom by Vembanad lake, Chinnar on the Tamil Nadu border, and Periyar, Eravikulam, Silent Valley and Wayanad in the hill forest.

## 3. Data and how it is used

| Source | Used for | Licence | Credit line (must appear on the map or its credits page) |
| --- | --- | --- | --- |
| ESA WorldCover 2021 v200, 1/32 overview (~300 m), read by HTTP range requests | Land cover | CC BY 4.0 | © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium |
| AWS Terrain Tiles (Terrarium PNG, zoom 9, ~300 m) | Hillshade, hachures, rivers | AWS Open Data; attribution required for the underlying sources | Elevation: Terrain Tiles (Mapzen, AWS Open Data) with SRTM and GMTED2010 from the U.S. Geological Survey and ETOPO1 from NOAA |
| `docs/ideation/geo/kerala.json` | Kerala outline | Looks like GADM: non-commercial use, no redistribution without permission (OQ-1) | GADM, if kept |
| rough.js 4.6.6 | Hand-drawn strokes and hatching | MIT | Not required on the map; keep the licence with the code |
| roughMaps (Alessio Coci) | The technique only: RDP-simplified shapes, rough.js hatching, scattered tree glyphs, hachures | MIT (checked) | None needed: no roughMaps code is copied. MIT would allow reuse of its code with its copyright notice. |
| Natural Earth | Checked, not used: it has no Kerala rivers (only the Cauvery outside Kerala) | Public domain | None |

Known gaps and choices:

- **Forest vs tree-rich farmland.** WorldCover marks almost all of Kerala as tree cover, including coconut, rubber and home gardens; even its finer overviews do not separate them. The maps treat tree cover in the hills (smoothed height above about 150–350 m, or local relief above about 80–200 m in 3 km) as forest, and tree cover on the low coastal plain as tree-rich lowland. This matches the Western Ghats forest belt, Wayanad, Silent Valley, Parambikulam and Periyar. It misses lowland forest such as Nilambur teak and part of Thattekad, and counts some hill rubber and coffee as forest. A forest-department or protected-area layer would fix this, if one with an open licence can be found.
- **Rivers** are traced from the elevation data (flow accumulation with pysheds), because Natural Earth has none for Kerala. Main channels only: over 400 km² of catchment in the raster styles, over 1,000 km² in the hand-drawn style. Lines are approximate in the flat coastal plain.
- **Backwaters.** The Kerala outline leaves out Vembanad lake and the Mahe enclave; the scripts close those gaps so they are drawn as part of the state.

## 4. Rebuild

```
pip install numpy scipy pillow rasterio scikit-image pysheds
cd docs/design/branding/basemaps/build && npm install    # rough.js 4.6.6
./build.sh                                               # about 1 minute after the first download
```

Needs network access to `s3.amazonaws.com` and `esa-worldcover.s3.eu-central-1.amazonaws.com`, and Playwright with Chromium (used from `$(npm root -g)`). Downloads are cached in `build/.cache` (about 25 MB) and scratch files go to `build/work`; both are git-ignored and can be moved with `BASEMAP_CACHE` and `BASEMAP_WORK`. Steps: `fetch.py` (master grids) → `rivers.py` → `render_raster.py` → `prep_rough.py` → `rough.mjs` (`RELIEF=contour` swaps hachures for contour lines) → `finish.py` (WebP, overview). Colours are in `STYLES` (`render_raster.py`) and `C` (`rough.mjs`). pysheds 0.5 still calls `np.in1d`; `rivers.py` adds that alias for NumPy 2.

## 5. Towards the production base map

The architecture so far proposes a grey Protomaps base map. These styles can replace it with the same static hosting:

1. **Raster styles.** Run the same compositing per web-mercator tile instead of per mockup frame, for zoom 6–12 over Kerala (about 2,300 tiles, roughly 30–60 MB as WebP), and package them as one PMTiles file. Zoom 12 is about 38 m per pixel: read the WorldCover 1/4 overview or full 10 m data, and Terrarium at zoom 11–12. Above zoom 12 the land cover gets noisy; stop there or fade to a simple road layer.
2. **Hand-drawn style.** rough.js output does not scale between zoom levels, so either pre-render it at two or three zooms (state, district, park) or ship the forest, river and outline shapes as vector tiles and draw them in the browser, as roughMaps does.
3. **Labels and pins** stay in the app layer, as now.
4. **Refresh** once a year, or when WorldCover releases a new year: rerun `build.sh`. Keep the credit lines in §3 in the map's attribution control.
