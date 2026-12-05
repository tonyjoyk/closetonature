"""Shared settings for the base map tiles (Web Mercator, 256 px WebP).

Goa copy of scripts/tiles/common.py. Every state setting (name, outline, bounds,
zooms, grids, output folders, check list) comes from config/<state>.json, chosen
with TILES_STATE (default goa) or TILES_CONFIG (a path). config/kerala.json holds
the constants the Kerala scripts hard-code, so the same scripts rebuild Kerala.

Two geographic master grids, set in the config:
  coarse  used for tile zoom minzoom to fine_from - 1. Covers the minzoom tiles in full.
  fine    used for tile zoom fine_from to maxzoom. Covers the fine_from tiles plus a margin.
Each grid sits on a WorldCover overview pixel grid and samples Terrarium at dem_zoom."""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))


def _repo():
    if os.environ.get('TILES_REPO'): return os.path.abspath(os.environ['TILES_REPO'])
    d = HERE
    while d != os.path.dirname(d):
        if os.path.exists(os.path.join(d, 'package.json')) and os.path.exists(os.path.join(d, 'CLAUDE.md')): return d
        d = os.path.dirname(d)
    raise RuntimeError('repo root not found; set TILES_REPO')


REPO = _repo()
CONFIG_PATH = os.environ.get('TILES_CONFIG') or os.path.join(HERE, 'config', os.environ.get('TILES_STATE', 'goa') + '.json')
CFG = json.load(open(CONFIG_PATH))
STATE, STATE_NAME = CFG['state'], CFG['name']


def repo_path(p): return os.path.join(REPO, p)


OUTLINE_SRC = repo_path(CFG['outline_src'])
OUTLINE_FILE = CFG['outline_file']
OUT_TILES = os.environ.get('TILES_OUT', repo_path(CFG['out_tiles']))
OUT_GEO = os.environ.get('TILES_GEO_OUT', repo_path(CFG['out_geo']))
CACHE = os.environ.get('TILES_CACHE', os.path.expanduser(CFG['cache']))
WORK = os.environ.get('TILES_WORK', os.path.join(CACHE, 'work'))
CHECK = os.environ.get('TILES_CHECK', os.path.join(CACHE, 'check'))
for d in (CACHE, WORK, CHECK): os.makedirs(d, exist_ok=True)

MINZOOM, MAXZOOM = CFG['minzoom'], CFG['maxzoom']
FINE_FROM = CFG['fine_from']        # zooms from here up read the fine grid
TILE = 256
# Degrees around the state's bounding box. Chosen per state so the whole state fits a
# portrait map pane (640 x 668) with maxBounds set to BOUNDS; see the README.
MARGIN_LAT, MARGIN_LON = CFG['margin_lat'], CFG['margin_lon']
MID_LAT = CFG['mid_lat']            # metres per degree of longitude are taken at this latitude


def state_geometry():
    g = json.load(open(OUTLINE_SRC))['geometry']
    return g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]


def state_bbox():
    pts = np.concatenate([np.asarray(p[0]) for p in state_geometry()])
    return float(pts[:, 0].min()), float(pts[:, 1].min()), float(pts[:, 0].max()), float(pts[:, 1].max())


_b = state_bbox()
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
        # metres per cell, at the state's mid latitude
        self.dx = res * 111320 * math.cos(math.radians(MID_LAT)); self.dy = res * 110574
        p = CFG['grids'][name]
        self.exaggeration, self.hs_smooth, self.smooth = p['exaggeration'], p['hs_smooth'], p['smooth']

    def col(self, lon): return (np.asarray(lon, float) - self.lon_min) / self.res - 0.5

    def row(self, lat): return (self.lat_max - np.asarray(lat, float)) / self.res - 0.5

    def lon(self): return self.lon_min + (np.arange(self.nx) + 0.5) * self.res

    def lat(self): return self.lat_max - (np.arange(self.ny) + 0.5) * self.res

    def cells(self, km):
        """A distance in km as a number of cells."""
        return km * 1000 / self.dy

    def path(self, what): return os.path.join(CACHE, f'{self.name}_{what}.npy')


def _grids():
    out = []
    for name, zoom in (('coarse', MINZOOM), ('fine', FINE_FROM)):    # the lowest zoom a grid serves is its widest
        p = CFG['grids'][name]; zb = range_bounds(zoom); m = p['pad']
        out.append(Grid(name, 1 / p['cells_per_degree'], zb[0] - m, zb[1] - m, zb[2] + m, zb[3] + m,
                        wc_overview=p['wc_overview'], dem_zoom=p['dem_zoom']))
    return out


COARSE, FINE = _grids()


def grid_for(z): return FINE if z >= FINE_FROM else COARSE


def per_zoom(key):
    """A {zoom: value} table from the config, with integer keys."""
    return {int(k): v for k, v in CFG[key].items()}


# ---------------- the parks the check looks at ----------------
def park_positions():
    """slug -> (name, lon, lat, source). Curated park files first, else the config's position
    (or, for Kerala, the PARKS table in the file named by park_fallback_py). Park files in
    parks_dir that the config does not list are added too, so every real park is checked."""
    fallback = {}
    if CFG.get('park_fallback_py'):
        import ast
        src = open(repo_path(CFG['park_fallback_py'])).read()
        start = src.index('PARKS = {'); end = src.index('\n}', start) + 2
        fallback = ast.literal_eval(src[start + len('PARKS = '):end])
    pdir = repo_path(CFG['parks_dir'])
    slugs = list(CFG['parks'])
    if os.path.isdir(pdir):
        slugs += sorted(f[:-5] for f in os.listdir(pdir) if f.endswith('.json') and f[:-5] not in CFG['parks'])
    out = {}
    for slug in slugs:
        c = CFG['parks'].get(slug, {})
        f = os.path.join(pdir, f'{slug}.json')
        if os.path.exists(f):
            d = json.load(open(f))
            pos = (d.get('position') or {}).get('value')
            if pos:
                out[slug] = ((d.get('name') or {}).get('value', slug), pos['lon'], pos['lat'], 'curated file')
                continue
        if 'fallback_key' in c:
            name, lon, lat, *_ = fallback[c['fallback_key']]
            out[slug] = (name, lon, lat, 'final.py PARKS')
        elif 'lon' in c:
            out[slug] = (c['name'], c['lon'], c['lat'], 'config')
    return out


def park_expect(slug): return CFG['parks'].get(slug, {}).get('expect')
