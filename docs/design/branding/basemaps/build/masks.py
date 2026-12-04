"""Masks shared by the raster and hand-drawn styles (master lon/lat grid)."""
import json, os
import numpy as np
from scipy.ndimage import label, gaussian_filter, maximum_filter, minimum_filter
from common import CACHE, WORK, KERALA_JSON, NX, NY, grid_index
from PIL import Image, ImageDraw

SEA_SEEDS = [(74.0, 10.5), (73.8, 8.2), (78.6, 7.9)]     # Arabian Sea, Laccadive Sea, Gulf of Mannar


def load():
    dem = np.load(os.path.join(CACHE, 'dem.npy')); lc = np.load(os.path.join(CACHE, 'lc.npy'))
    return dem, lc


def sea_mask(lc):
    """Open sea: no-data or water cells connected to a seed point in the sea.
    Narrow inlets (under ~1 km) are cut first, so backwaters such as Vembanad
    stay lakes instead of counting as sea."""
    from scipy.ndimage import binary_erosion, binary_dilation
    wet = (lc == 0) | (lc == 80)
    lab, _ = label(binary_erosion(wet, iterations=2))
    ids = set()
    for lon, lat in SEA_SEEDS:
        r, c = [int(round(v)) for v in grid_index(lon, lat)]
        if 0 <= r < NY and 0 <= c < NX and lab[r, c]: ids.add(lab[r, c])
    return binary_dilation(np.isin(lab, list(ids)), iterations=3, mask=wet)


def kerala_rings():
    """Kerala polygons as lists of (outer, holes) in lon/lat."""
    g = json.load(open(KERALA_JSON))['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    return [(p[0], p[1:]) for p in polys]


def rasterize_kerala(project, W, H):
    """Antialiased Kerala mask (float 0..1) on a W x H pixel grid; project(lon,lat)->(x,y) px."""
    ss = 4
    im = Image.new('L', (W * ss, H * ss), 0); dr = ImageDraw.Draw(im)
    for outer, holes in kerala_rings():
        dr.polygon([(x * ss, y * ss) for x, y in (project(*p) for p in outer)], fill=255)
        for h in holes:
            dr.polygon([(x * ss, y * ss) for x, y in (project(*p) for p in h)], fill=0)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255


def forest_weight(dem, lc):
    """0..1: how far tree cover counts as forest rather than tree-rich farmland.

    WorldCover maps Kerala's coconut, rubber and home gardens as tree cover too, so
    the lowlands are almost all 'tree'. Tree cover in the hills (above ~250 m, or in
    rugged terrain) is treated as forest; tree cover on the low, gentle coastal plain
    as tree-rich farmland. A cartographic split, not a forest inventory."""
    ds = gaussian_filter(dem, 2)
    rel = maximum_filter(ds, 11) - minimum_filter(ds, 11)          # relief in ~3 km
    w = np.maximum(np.clip((ds - 150) / 200, 0, 1), np.clip((rel - 80) / 120, 0, 1))
    return gaussian_filter(w, 1.5)


def hillshade(dem, az=315, alt=45, z=1.0):
    from common import RES
    import math
    dx = RES * 111320 * math.cos(math.radians(10.5)); dy = RES * 110574
    gy, gx = np.gradient(dem * z, dy, dx)            # rows go south, cols go east
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)                       # direction the slope faces, 0 = north
    a, h = math.radians(az), math.radians(alt)
    # light from azimuth a: surface facing the light is bright
    hs = np.sin(h) * np.cos(slope) + np.cos(h) * np.sin(slope) * np.cos(a - aspect)
    return np.clip(hs, 0, 1), slope
