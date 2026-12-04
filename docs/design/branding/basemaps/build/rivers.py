"""Step 2: main rivers derived from the elevation grid (flow accumulation).

Natural Earth has almost no Kerala rivers, so the channels are traced from the
Terrarium DEM with pysheds. Writes WORK/rivers.json: lines in lon/lat with the
upstream area (km^2) at each line's downstream end."""
import json, os
import numpy as np
from common import CACHE, WORK, RES, LON_MIN, LAT_MAX
from masks import load, sea_mask

MIN_AREA_KM2 = 150          # keep channels draining at least this much land


def main():
    import rasterio
    from rasterio.transform import from_origin
    if not hasattr(np, 'in1d'): np.in1d = np.isin     # pysheds 0.5 still calls the removed np.in1d
    from pysheds.grid import Grid
    dem, lc = load()
    sea = sea_mask(lc)
    d = np.where(sea, -9999, np.maximum(dem, 0)).astype(np.float32)
    tif = os.path.join(WORK, 'dem_land.tif')
    with rasterio.open(tif, 'w', driver='GTiff', width=d.shape[1], height=d.shape[0], count=1, dtype='float32',
                       crs='EPSG:4326', transform=from_origin(LON_MIN, LAT_MAX, RES, RES), nodata=-9999) as o:
        o.write(d, 1)
    grid = Grid.from_raster(tif); r = grid.read_raster(tif)
    r = grid.resolve_flats(grid.fill_depressions(grid.fill_pits(r)))
    fdir = grid.flowdir(r)
    acc = grid.accumulation(fdir)
    cell_km2 = (RES * 111.32 * np.cos(np.radians(10.5))) * (RES * 110.57)
    np.save(os.path.join(WORK, 'acc_km2.npy'), np.asarray(acc, np.float32) * cell_km2)
    net = grid.extract_river_network(fdir, acc > MIN_AREA_KM2 / cell_km2)
    from scipy.ndimage import maximum_filter
    A = maximum_filter(np.asarray(acc, np.float64), 3)     # tolerate half-cell offsets in the line coordinates
    out = []
    for f in net['features']:
        cs = np.asarray(f['geometry']['coordinates'], float)
        if len(cs) < 2: continue
        rr = np.clip(((LAT_MAX - cs[:, 1]) / RES).astype(int), 0, A.shape[0] - 1)
        cc = np.clip(((cs[:, 0] - LON_MIN) / RES).astype(int), 0, A.shape[1] - 1)
        out.append({'area': float(A[rr, cc].max() * cell_km2), 'coords': [[round(x, 5), round(y, 5)] for x, y in cs]})
    json.dump(out, open(os.path.join(WORK, 'rivers.json'), 'w'))
    print('rivers', len(out))


if __name__ == '__main__':
    main()
