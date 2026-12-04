"""Shared settings for the Kerala base map build.

Every image is drawn through projector() from docs/design/tools/final.py, so
base map pixels line up exactly with the pins in the mockups."""
import os, sys, math
import numpy as np

BUILD = os.path.dirname(os.path.abspath(__file__))
BASEMAPS = os.path.dirname(BUILD)
REPO = os.path.abspath(os.path.join(BASEMAPS, '..', '..', '..', '..'))
CACHE = os.environ.get('BASEMAP_CACHE', os.path.join(BUILD, '.cache'))
WORK = os.environ.get('BASEMAP_WORK', os.path.join(BUILD, 'work'))
os.makedirs(CACHE, exist_ok=True); os.makedirs(WORK, exist_ok=True)

sys.path.insert(0, os.path.join(REPO, 'docs', 'design', 'tools'))
_cwd = os.getcwd()
import final  # noqa: E402  (projector, STATE, PARKS, K)
projector, STATE, PARKS, K = final.projector, final.STATE, final.PARKS, final.K
KERALA_JSON = os.path.join(REPO, 'docs', 'ideation', 'geo', 'kerala.json')

SIZES = [(640, 668), (420, 668)]
PAD = 14

# Master grid: geographic (lon/lat) at the WorldCover 1/32 overview step.
RES = 1 / 375.0                       # 0.002667 deg, about 295 m
# Edges sit on the WorldCover overview pixel grid (multiples of 1/375 deg).
LON_MIN, LON_MAX = 72 + 582 * RES, 72 + 2532 * RES   # 73.552..78.752, wider than the 640 px frame
LAT_MIN, LAT_MAX = 6 + 692 * RES, 6 + 2662 * RES     # 7.845..13.099
NX = int(round((LON_MAX - LON_MIN) / RES)); NY = int(round((LAT_MAX - LAT_MIN) / RES))


def frame(W, H):
    """Return P (lon,lat -> px), scale s, and the unrounded offsets."""
    P, s = projector(W, H, STATE, pad=PAD)
    lon0, lon1, lat0, lat1 = STATE
    ox = (W - (lon1 - lon0) * K * s) / 2; oy = (H - (lat1 - lat0) * s) / 2
    return P, s, ox, oy


def pixel_lonlat(W, H, ss=1):
    """lon/lat of each pixel centre of a W*ss x H*ss supersampled image."""
    _, s, ox, oy = frame(W, H)
    lon0, lon1, lat0, lat1 = STATE
    x = (np.arange(W * ss) + 0.5) / ss; y = (np.arange(H * ss) + 0.5) / ss
    lon = lon0 + (x - ox) / (K * s); lat = lat1 - (y - oy) / s
    return np.meshgrid(lon, lat)


def grid_index(lon, lat):
    """Fractional (row, col) in the master grid, pixel-centre convention."""
    col = (lon - LON_MIN) / RES - 0.5; row = (LAT_MAX - lat) / RES - 0.5
    return row, col


def lonlat_px(W, H):
    """Unrounded forward projection (vectorised) for drawing."""
    _, s, ox, oy = frame(W, H)
    lon0, lon1, lat0, lat1 = STATE
    return lambda lon, lat: (ox + (np.asarray(lon) - lon0) * K * s, oy + (lat1 - np.asarray(lat)) * s)
