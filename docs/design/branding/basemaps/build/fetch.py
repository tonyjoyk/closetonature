"""Step 1: download the source data into the cache and build the master grids.

Writes CACHE/dem.npy (metres, float32) and CACHE/lc.npy (WorldCover class, uint8)
on the master lon/lat grid defined in common.py. Only low-resolution WorldCover
overviews are read, through HTTP range requests; no whole file is downloaded."""
import io, math, os, urllib.request
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from common import CACHE, RES, LON_MIN, LON_MAX, LAT_MIN, LAT_MAX, NX, NY

TERRARIUM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
WORLDCOVER = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif'
ZOOM = 9
WC_OVERVIEW = 4          # index into overviews [2,4,8,16,32,64] -> 1/32 = RES


def get(url, path):
    if not os.path.exists(path):
        with urllib.request.urlopen(url, timeout=60) as r:
            data = r.read()
        open(path, 'wb').write(data)
    return path


def tile_xy(lon, lat, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def dem():
    out = os.path.join(CACHE, 'dem.npy')
    if os.path.exists(out): return
    d = os.path.join(CACHE, f'terrarium{ZOOM}'); os.makedirs(d, exist_ok=True)
    x0, y0 = [int(v) for v in tile_xy(LON_MIN, LAT_MAX, ZOOM)]
    x1, y1 = [int(v) for v in tile_xy(LON_MAX, LAT_MIN, ZOOM)]
    mosaic = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    for ty in range(y0, y1 + 1):
        for tx in range(x0, x1 + 1):
            p = get(TERRARIUM.format(z=ZOOM, x=tx, y=ty), os.path.join(d, f'{tx}_{ty}.png'))
            a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
            h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
            mosaic[(ty - y0) * 256:(ty - y0 + 1) * 256, (tx - x0) * 256:(tx - x0 + 1) * 256] = h
    lon = LON_MIN + (np.arange(NX) + 0.5) * RES
    lat = LAT_MAX - (np.arange(NY) + 0.5) * RES
    px = np.array([tile_xy(v, 0, ZOOM)[0] for v in lon]) - x0
    py = np.array([tile_xy(0, v, ZOOM)[1] for v in lat]) - y0
    PX, PY = np.meshgrid(px * 256 - 0.5, py * 256 - 0.5)
    np.save(out, map_coordinates(mosaic, [PY, PX], order=1).astype(np.float32))
    print('dem', NY, NX)


def landcover():
    out = os.path.join(CACHE, 'lc.npy')
    if os.path.exists(out): return
    import rasterio
    os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
    os.environ.setdefault('CPL_VSIL_CURL_ALLOWED_EXTENSIONS', '.tif')
    if os.path.exists('/root/.ccr/ca-bundle.crt'): os.environ.setdefault('CURL_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
    lc = np.zeros((NY, NX), np.uint8)              # 0 = no data (open sea)
    for la in range(6, 15, 3):
        for lo in range(72, 81, 3):
            if lo + 3 <= LON_MIN or lo >= LON_MAX or la + 3 <= LAT_MIN or la >= LAT_MAX: continue
            t = f'N{la:02d}E{lo:03d}'
            npy = os.path.join(CACHE, f'wc_{t}.npy')
            if not os.path.exists(npy):
                try:
                    with rasterio.open('/vsicurl/' + WORLDCOVER.format(t=t), overview_level=WC_OVERVIEW) as src:
                        a = src.read(1)
                except Exception as e:      # all-sea tiles do not exist
                    print('no tile', t, type(e).__name__); a = np.zeros((1, 1), np.uint8)
                np.save(npy, a)
            a = np.load(npy)
            if a.shape == (1, 1): continue
            n = a.shape[0]; step = 3 / n
            assert abs(step - RES) < 1e-9, step
            # place tile into the master grid
            c0 = int(round((lo - LON_MIN) / RES)); r0 = int(round((LAT_MAX - (la + 3)) / RES))
            rs, cs = max(0, -r0), max(0, -c0)
            re, ce = min(n, NY - r0), min(n, NX - c0)
            if re > rs and ce > cs:
                lc[r0 + rs:r0 + re, c0 + cs:c0 + ce] = a[rs:re, cs:ce]
            print('wc', t, a.shape)
    np.save(out, lc)


if __name__ == '__main__':
    dem(); landcover()
