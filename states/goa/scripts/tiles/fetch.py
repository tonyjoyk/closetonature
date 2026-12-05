"""Step 1: download the source data and build the two master grids.

Adapted from docs/design/branding/basemaps/build/fetch.py. Writes, for each grid
(coarse, fine), CACHE/<grid>_dem.npy (metres, float32) and CACHE/<grid>_lc.npy
(WorldCover class, uint8; 0 = no data, which is open sea). Only WorldCover
overviews are read, through HTTP range requests; no whole file is downloaded.

Same for every state; the grids come from the config through common.py.

Hosts: s3.amazonaws.com (Terrain Tiles), esa-worldcover.s3.eu-central-1.amazonaws.com."""
import os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from common import CACHE, COARSE, FINE, lon2x, lat2y

TERRARIUM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
WORLDCOVER = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif'
UA = 'closetonature-tiles/1.0 (open-source base map build)'


def get(url, path, tries=3):
    if os.path.exists(path): return path
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r: data = r.read()
            tmp = path + '.part'; open(tmp, 'wb').write(data); os.replace(tmp, path)
            return path
        except Exception as e:
            if i == tries - 1: raise RuntimeError(f'could not download {url}: {e}')
            time.sleep(2 * (i + 1))


def dem(g):
    out = g.path('dem')
    if os.path.exists(out): return
    z = g.dem_zoom
    d = os.path.join(CACHE, f'terrarium{z}'); os.makedirs(d, exist_ok=True)
    x0, x1 = int(lon2x(g.lon_min, z)), int(lon2x(g.lon_max, z))
    y0, y1 = int(lat2y(g.lat_max, z)), int(lat2y(g.lat_min, z))
    jobs = [(tx, ty) for ty in range(y0, y1 + 1) for tx in range(x0, x1 + 1)]
    print(f'{g.name}: {len(jobs)} Terrarium tiles at zoom {z}', flush=True)
    with ThreadPoolExecutor(12) as ex:
        list(ex.map(lambda j: get(TERRARIUM.format(z=z, x=j[0], y=j[1]), os.path.join(d, f'{j[0]}_{j[1]}.png')), jobs))
    mosaic = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    for tx, ty in jobs:
        a = np.asarray(Image.open(os.path.join(d, f'{tx}_{ty}.png')).convert('RGB')).astype(np.float32)
        mosaic[(ty - y0) * 256:(ty - y0 + 1) * 256, (tx - x0) * 256:(tx - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    px = lon2x(g.lon(), z) - x0
    py = lat2y(g.lat(), z) - y0
    out_a = np.empty((g.ny, g.nx), np.float32)
    for r0 in range(0, g.ny, 1024):              # in strips, to keep memory low on the fine grid
        r1 = min(g.ny, r0 + 1024)
        PX, PY = np.meshgrid(px * 256 - 0.5, py[r0:r1] * 256 - 0.5)
        out_a[r0:r1] = map_coordinates(mosaic, [PY, PX], order=1)
    np.save(out, out_a)
    print(f'{g.name} dem {g.ny} x {g.nx}', flush=True)


def landcover(g):
    out = g.path('lc')
    if os.path.exists(out): return
    import rasterio
    os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
    os.environ.setdefault('CPL_VSIL_CURL_ALLOWED_EXTENSIONS', '.tif')
    os.environ.setdefault('GDAL_HTTP_MAX_RETRY', '3')
    if os.path.exists('/root/.ccr/ca-bundle.crt'): os.environ.setdefault('CURL_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
    lc = np.zeros((g.ny, g.nx), np.uint8)
    for la in range(0, 30, 3):
        for lo in range(72, 84, 3):
            if lo + 3 <= g.lon_min or lo >= g.lon_max or la + 3 <= g.lat_min or la >= g.lat_max: continue
            t = f'N{la:02d}E{lo:03d}'
            npy = os.path.join(CACHE, f'wc{g.wc_overview}_{t}.npy')
            if not os.path.exists(npy):
                try:
                    with rasterio.open('/vsicurl/' + WORLDCOVER.format(t=t), overview_level=g.wc_overview) as src:
                        a = src.read(1)
                except Exception as e:      # all-sea tiles do not exist
                    print('no tile', t, type(e).__name__, flush=True); a = np.zeros((1, 1), np.uint8)
                np.save(npy, a)
            a = np.load(npy)
            if a.shape == (1, 1): continue
            n = a.shape[0]; step = 3 / n
            assert abs(step - g.res) < 1e-9, (step, g.res)
            c0 = int(round((lo - g.lon_min) / g.res)); r0 = int(round((g.lat_max - (la + 3)) / g.res))
            rs, cs = max(0, -r0), max(0, -c0)
            re, ce = min(n, g.ny - r0), min(n, g.nx - c0)
            if re > rs and ce > cs:
                lc[r0 + rs:r0 + re, c0 + cs:c0 + ce] = a[rs:re, cs:ce]
            print(g.name, 'wc', t, a.shape, flush=True)
    np.save(out, lc)


if __name__ == '__main__':
    grids = [COARSE, FINE] if len(sys.argv) < 2 else [{'coarse': COARSE, 'fine': FINE}[a] for a in sys.argv[1:]]
    for g in grids:
        dem(g); landcover(g)
