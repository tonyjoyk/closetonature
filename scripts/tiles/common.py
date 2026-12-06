"""Shared settings for the base map tiles (Web Mercator, 256 px WebP, zoom 6 to 11).

Adapted from docs/design/branding/basemaps/build/common.py (not edited). The mockup
pipeline draws one picture through the mockups' projector; this one samples the
same layers per Web Mercator pixel, so the tiles line up with MapLibre.

Two geographic master grids:
  coarse  1/375 degree (about 295 m): WorldCover 1/32 overview, Terrarium zoom 9.
          Used for tile zoom 6 to 9. Covers the zoom 6 tiles in full.
  fine    1/1500 degree (about 74 m): WorldCover 1/8 overview, Terrarium zoom 11.
          Used for tile zoom 10 and 11. Covers the zoom 10 tiles plus a margin."""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
KERALA_JSON = os.path.join(REPO, 'docs', 'ideation', 'geo', 'kerala.json')
OUT_TILES = os.environ.get('TILES_OUT', os.path.join(REPO, 'public', 'tiles', 'kerala'))
OUT_GEO = os.environ.get('TILES_GEO_OUT', os.path.join(REPO, 'public', 'geo'))
CACHE = os.environ.get('TILES_CACHE', os.path.join(os.path.expanduser('~'), '.cache', 'closetonature-tiles'))
WORK = os.environ.get('TILES_WORK', os.path.join(CACHE, 'work'))
CHECK = os.environ.get('TILES_CHECK', os.path.join(CACHE, 'check'))
for d in (CACHE, WORK, CHECK): os.makedirs(d, exist_ok=True)

MINZOOM, MAXZOOM = 6, 11
FINE_FROM = 10                      # zoom 10 and 11 read the fine grid
TILE = 256
# Degrees around Kerala's bounding box. The plan asks for 0.5; east and west get 1.2 so that the
# whole state fits a portrait map pane (640 x 668) with maxBounds set to BOUNDS: Kerala is 4.5
# degrees tall, so that view is about 4.6 degrees wide, more than the box (2.5) plus 2 x 0.5.
MARGIN_LAT, MARGIN_LON = 0.5, 1.2


def kerala_geometry():
    g = json.load(open(KERALA_JSON))['geometry']
    return g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]


def kerala_bbox():
    pts = np.concatenate([np.asarray(p[0]) for p in kerala_geometry()])
    return float(pts[:, 0].min()), float(pts[:, 1].min()), float(pts[:, 0].max()), float(pts[:, 1].max())


_b = kerala_bbox()
BOUNDS = (round(_b[0] - MARGIN_LON, 2), round(_b[1] - MARGIN_LAT, 2), round(_b[2] + MARGIN_LON, 2), round(_b[3] + MARGIN_LAT, 2))  # W S E N


# ---------------- Web Mercator ----------------
def lon2x(lon, z): return (np.asarray(lon, float) + 180) / 360 * 2 ** z


def lat2y(lat, z):
    r = np.radians(np.asarray(lat, float))
    return (1 - np.arcsinh(np.tan(r)) / math.pi) / 2 * 2 ** z


def x2lon(x, z): return np.asarray(x, float) / 2 ** z * 360 - 180


def y2lat(y, z): return np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * np.asarray(y, float) / 2 ** z))))


def tile_range(z, bounds=BOUNDS):
    """Inclusive tile x and y ranges of the tiles that touch bounds."""
    w, s, e, n = bounds
    x0, x1 = int(math.floor(lon2x(w, z))), int(math.floor(lon2x(e, z)))
    y0, y1 = int(math.floor(lat2y(n, z))), int(math.floor(lat2y(s, z)))
    return x0, x1, y0, y1


def tile_bounds(z, x, y):
    return float(x2lon(x, z)), float(y2lat(y + 1, z)), float(x2lon(x + 1, z)), float(y2lat(y, z))


def range_bounds(z):
    x0, x1, y0, y1 = tile_range(z)
    return float(x2lon(x0, z)), float(y2lat(y1 + 1, z)), float(x2lon(x1 + 1, z)), float(y2lat(y0, z))


# ---------------- geographic master grids ----------------
class Grid:
    """Plain lon/lat raster. Edges sit on multiples of res from (72E, 0N), the WorldCover overview pixel grid."""

    def __init__(self, name, res, west, south, east, north, wc_overview, dem_zoom):
        self.name, self.res, self.wc_overview, self.dem_zoom = name, res, wc_overview, dem_zoom
        self.lon_min = 72 + math.floor((west - 72) / res) * res
        self.lon_max = 72 + math.ceil((east - 72) / res) * res
        self.lat_min = math.floor(south / res) * res
        self.lat_max = math.ceil(north / res) * res
        self.nx = int(round((self.lon_max - self.lon_min) / res))
        self.ny = int(round((self.lat_max - self.lat_min) / res))
        # metres per cell, at Kerala's mid latitude
        self.dx = res * 111320 * math.cos(math.radians(10.5)); self.dy = res * 110574

    def col(self, lon): return (np.asarray(lon, float) - self.lon_min) / self.res - 0.5

    def row(self, lat): return (self.lat_max - np.asarray(lat, float)) / self.res - 0.5

    def lon(self): return self.lon_min + (np.arange(self.nx) + 0.5) * self.res

    def lat(self): return self.lat_max - (np.arange(self.ny) + 0.5) * self.res

    def cells(self, km):
        """A distance in km as a number of cells."""
        return km * 1000 / self.dy

    def path(self, what): return os.path.join(CACHE, f'{self.name}_{what}.npy')


def _grids():
    zb = range_bounds(MINZOOM)              # zoom 6 tiles are the widest
    coarse = Grid('coarse', 1 / 375, zb[0] - 0.1, zb[1] - 0.1, zb[2] + 0.1, zb[3] + 0.1, wc_overview=4, dem_zoom=9)
    fb = range_bounds(FINE_FROM)
    fine = Grid('fine', 1 / 1500, fb[0] - 0.08, fb[1] - 0.08, fb[2] + 0.08, fb[3] + 0.08, wc_overview=2, dem_zoom=11)
    return coarse, fine


COARSE, FINE = _grids()


def grid_for(z): return FINE if z >= FINE_FROM else COARSE


# ---------------- the 16 demo parks (plan 4.2) ----------------
PARK_SLUGS = {   # slug -> key in docs/design/tools/final.py PARKS (fallback positions)
    'periyar': 'Periyar', 'parambikulam': 'Parambikulam', 'thattekad': 'Thattekad', 'silent-valley': 'Silent Valley',
    'wayanad': 'Wayanad', 'vazhachal-athirappilly': 'Athirappilly', 'chinnar': 'Chinnar', 'aralam': 'Aralam',
    'eravikulam': 'Eravikulam', 'shendurney': 'Shendurney', 'kumarakom': 'Kumarakom', 'neyyar': 'Neyyar',
    'peechi-vazhani': 'Peechi', 'kadalundi': 'Kadalundi', 'chulannur': 'Chulannur', 'mangalavanam': 'Mangalavanam',
}


def park_positions():
    """slug -> (name, lon, lat, source). Curated park files first, else final.py PARKS."""
    import ast
    src = open(os.path.join(REPO, 'docs', 'design', 'tools', 'final.py')).read()
    start = src.index('PARKS = {'); end = src.index('\n}', start) + 2
    fallback = ast.literal_eval(src[start + len('PARKS = '):end])
    out = {}
    for slug, key in PARK_SLUGS.items():
        f = os.path.join(REPO, 'data', 'curated', 'parks', f'{slug}.json')
        if os.path.exists(f):
            d = json.load(open(f))
            pos = (d.get('position') or {}).get('value')
            if pos:
                out[slug] = ((d.get('name') or {}).get('value', slug), pos['lon'], pos['lat'], 'data/curated/parks')
                continue
        name, lon, lat, *_ = fallback[key]
        out[slug] = (name, lon, lat, 'final.py PARKS')
    return out
