"""Step 2: main rivers traced from the elevation data (flow accumulation with pysheds).

Adapted from docs/design/branding/basemaps/build/rivers.py. Traced on the fine
grid averaged 2 x 2 (Kerala: 1/750 degree, about 150 m; Goa: 1/1500, about 75 m) so the lines sit in the
valleys at zoom 11 too. Writes WORK/rivers.json: lines in lon/lat with the
upstream area (km2) of each segment. render.py picks which to draw per zoom."""
import json, os
import numpy as np
from common import WORK, FINE, CFG, MID_LAT
from masks import load, sea_mask

MIN_AREA_KM2 = CFG['rivers']['min_area_km2']     # keep channels draining at least this much land (Kerala 60)


def main():
    import rasterio
    from rasterio.transform import from_origin
    if not hasattr(np, 'in1d'): np.in1d = np.isin     # pysheds 0.5 still calls the removed np.in1d
    from pysheds.grid import Grid
    dem, lc = load(FINE)
    sea = sea_mask(FINE, lc)
    ny, nx = (FINE.ny // 2) * 2, (FINE.nx // 2) * 2
    d = np.maximum(dem[:ny, :nx], 0).reshape(ny // 2, 2, nx // 2, 2).mean((1, 3))
    s = sea[:ny, :nx].reshape(ny // 2, 2, nx // 2, 2).mean((1, 3)) > 0.5
    d = np.where(s, -9999, d).astype(np.float32)
    res = FINE.res * 2
    tif = os.path.join(WORK, 'dem_rivers.tif')
    with rasterio.open(tif, 'w', driver='GTiff', width=d.shape[1], height=d.shape[0], count=1, dtype='float32',
                       crs='EPSG:4326', transform=from_origin(FINE.lon_min, FINE.lat_max, res, res), nodata=-9999) as o:
        o.write(d, 1)
    grid = Grid.from_raster(tif); r = grid.read_raster(tif)
    r = grid.resolve_flats(grid.fill_depressions(grid.fill_pits(r)))
    fdir = grid.flowdir(r)
    acc = grid.accumulation(fdir)
    cell_km2 = (res * 111.32 * np.cos(np.radians(MID_LAT))) * (res * 110.57)
    net = grid.extract_river_network(fdir, acc > MIN_AREA_KM2 / cell_km2)
    from scipy.ndimage import maximum_filter
    A = maximum_filter(np.asarray(acc, np.float64), 3)     # tolerate half-cell offsets in the line coordinates
    out = []
    for f in net['features']:
        cs = np.asarray(f['geometry']['coordinates'], float)
        if len(cs) < 2: continue
        rr = np.clip(((FINE.lat_max - cs[:, 1]) / res).astype(int), 0, A.shape[0] - 1)
        cc = np.clip(((cs[:, 0] - FINE.lon_min) / res).astype(int), 0, A.shape[1] - 1)
        out.append({'area': round(float(A[rr, cc].max() * cell_km2), 1), 'coords': [[round(x, 5), round(y, 5)] for x, y in cs]})
    json.dump(out, open(os.path.join(WORK, 'rivers.json'), 'w'))
    print('rivers', len(out))


if __name__ == '__main__':
    main()
