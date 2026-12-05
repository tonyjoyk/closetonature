"""Step 3: render the V1 Full relief (relief-natural) style as Web Mercator tiles.

Adapted from docs/design/branding/basemaps/build/render_raster.py (colours and
blending as the mockups' relief-natural style). Each tile row is rendered as one
supersampled strip across the whole tile range, with a few pixels of overlap
above and below, then cut into 256 px tiles, so there are no seams at tile edges.

Writes OUT_TILES/{z}/{x}/{y}.webp and OUT_TILES/meta.json.
Run: python3 render.py [zoom ...]   (default: 6 to 11)"""
import json, os, shutil, sys, time
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from common import (OUT_TILES, WORK, MINZOOM, MAXZOOM, TILE, BOUNDS, COARSE, FINE, grid_for,
                    tile_range, x2lon, y2lat, lon2x, lat2y, CFG, per_zoom)
from masks import load, sea_mask, forest_weight, hillshade, kerala_mask, cached

PAPER = '#F6F4EE'
# relief-natural, as docs/design/branding/basemaps/build/render_raster.py STYLES (the V1 Full relief look)
STYLE = dict(forest='#5E9A57', lowtree='#BACFA2', open='#E9DFC6', built='#D3D1CC', bare='#E8E0CC',
             water='#AFCFDB', mangrove='#3E7A56', sea='#E3ECEE', shade=0.75, neigh=0.80, river='#8CB6C8')
# Per-state values from the config (Kerala's in brackets).
# hill-shade exaggeration per grid: a finer DEM has steeper local slopes, so it needs less (2.5, 1.15)
EXAGGERATION = {g: CFG['grids'][g]['exaggeration'] for g in ('coarse', 'fine')}
HS_SMOOTH = {g: CFG['grids'][g]['hs_smooth'] for g in ('coarse', 'fine')}   # in cells (0.6, 0.85)
SMOOTH = {g: CFG['grids'][g]['smooth'] for g in ('coarse', 'fine')}         # land-cover edge softening, in cells (0.7, 0.9)
SS = per_zoom('supersample')                      # supersampling per zoom (default 2)
# rivers: (smallest upstream area in km2, width factor) per zoom
RIVERS = {int(z): tuple(v) for z, v in CFG['rivers']['per_zoom'].items()}
WEBP = {z: dict(quality=q, method=6) for z, q in per_zoom('webp_quality').items()}
RIVER_MIN_M = CFG['rivers']['min_height_m']       # rivers fade out below about 4 to 14 m
OVERLAP = 4                                       # output px rendered above and below each strip


def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def seawater(g, lc, sea):
    """How much of the sea colour each cell takes. Kerala (sea_blend_km 0): the sea mask, softened
    by 0.7 cells. With sea_blend_km, where the sea meets an estuary or lake the sea colour fades
    into the water colour over about that distance, instead of a hard straight line; the coast
    against land stays as sharp as before."""
    base = gaussian_filter(sea.astype(np.float32), 0.7)
    km = CFG['masks'].get('sea_blend_km', 0)
    if not km: return base
    wet = ((lc == 0) | (lc == 80)).astype(np.float32)
    s = g.cells(km)
    share = gaussian_filter(sea.astype(np.float32) * wet, s) / np.maximum(gaussian_filter(wet, s), 1e-3)
    # sea cells keep their soft coast and fade near an estuary; estuary and lake cells take the
    # share of sea around them; land keeps the plain mask
    return np.where(sea, base * share, np.where(wet > 0, share, base)).astype(np.float32)


def layers(g):
    dem, lc = load(g)
    sea = sea_mask(g, lc)
    s = SMOOTH[g.name]
    sm = lambda m: gaussian_filter(m.astype(np.float32), s)
    L = {}
    for name, fn in [
        ('tree', lambda: sm(lc == 10)), ('open', lambda: sm((lc == 20) | (lc == 30) | (lc == 40))),
        ('built', lambda: sm(lc == 50)), ('bare', lambda: sm((lc == 60) | (lc == 70) | (lc == 100))),
        ('water', lambda: sm((((lc == 80) | (lc == 0)) & ~sea) | (lc == 90))), ('mangrove', lambda: sm(lc == 95)),
        ('seawater', lambda: seawater(g, lc, sea)),
        ('hs', lambda: gaussian_filter(hillshade(g, dem, EXAGGERATION[g.name]), HS_SMOOTH[g.name])),
        # where a traced river may show: not on the flat, low coastal plain (the traced lines are
        # guesses there) and not over lakes and reservoirs, which the land cover already draws
        ('rivok', lambda: np.clip((gaussian_filter(dem, g.cells(0.3)) - RIVER_MIN_M) / 10, 0, 1)
                          * (1 - np.clip(gaussian_filter(((lc == 80) | (lc == 0)).astype(np.float32), g.cells(0.15)) * 2, 0, 1))),
    ]:
        blend = CFG['masks'].get('sea_blend_km', 0)
        key = f'L_{name}_{s}_{EXAGGERATION[g.name]}_{HS_SMOOTH[g.name]}_{RIVER_MIN_M}' + (f'_b{blend}' if blend and name == 'seawater' else '')
        L[name] = cached(g, key, fn)
    L['fw'] = forest_weight(g)
    L['k'] = kerala_mask(g, sea)
    return L


def compose(S, river_alpha):
    col = {k: hexc(STYLE[k]) for k in ('forest', 'lowtree', 'open', 'built', 'bare', 'water', 'mangrove')}
    fw = np.clip(S['fw'], 0, 1)
    w = {'forest': S['tree'] * fw, 'lowtree': S['tree'] * (1 - fw), 'open': S['open'], 'built': S['built'],
         'bare': S['bare'], 'water': S['water'], 'mangrove': S['mangrove']}
    tot = sum(w.values())
    rgb = sum(w[k][..., None] * col[k] for k in w) / np.maximum(tot, 1e-3)[..., None]
    rgb = np.where((tot < 1e-3)[..., None], col['open'], rgb)
    flat = np.sin(np.radians(45))                          # hill shade normalised so flat ground keeps its colour
    land = rgb * (1 + STYLE['shade'] * (S['hs'] - flat))[..., None]
    k = np.clip(S['k'], 0, 1)
    ra = (river_alpha * k * S['rivok'])[..., None]        # rivers inside the state only, fading with its edge
    land = land * (1 - ra) + hexc(STYLE['river']) * ra
    neigh = land * (1 - STYLE['neigh']) + hexc(PAPER) * STYLE['neigh']
    s = np.clip(S['seawater'], 0, 1)[..., None]
    out = hexc(STYLE['sea']) * s + (1 - s) * (land * k[..., None] + neigh * (1 - k[..., None]))
    return np.clip(out, 0, 1)


def river_lines(z):
    rivers = json.load(open(os.path.join(WORK, 'rivers.json')))
    thr, f = RIVERS[z]
    out = []
    for r in rivers:
        if r['area'] < thr: continue
        c = np.asarray(r['coords'])
        px = lon2x(c[:, 0], z) * TILE; py = lat2y(c[:, 1], z) * TILE
        wdt = f * (0.6 + 0.6 * min(1.0, (r['area'] - thr) / 3000))
        out.append((px, py, wdt))
    return out


def render_strip(z, ty, L, g, lines=None):
    """One row of tiles at zoom z as a (tiles x 256) x 256 picture."""
    x0, x1, _, _ = tile_range(z)
    ss = SS.get(z, 2)
    W = (x1 - x0 + 1) * TILE
    cc = g.col(x2lon((x0 * TILE + (np.arange(W * ss) + 0.5) / ss) / TILE, z))
    lines = river_lines(z) if lines is None else lines
    top = ty * TILE - OVERLAP; h = TILE + 2 * OVERLAP
    rr = g.row(y2lat((top + (np.arange(h * ss) + 0.5) / ss) / TILE, z))
    C, R = np.meshgrid(cc, rr)
    S = {k: map_coordinates(v, [R, C], order=1, mode='nearest') for k, v in L.items()}
    # river coverage, drawn in supersampled pixels
    im = Image.new('L', (W * ss, h * ss), 0); dr = ImageDraw.Draw(im)
    for px, py, wdt in lines:
        X = (px - x0 * TILE) * ss; Y = (py - top) * ss
        if Y.max() < -20 or Y.min() > h * ss + 20: continue
        wpx = max(1, int(round(wdt * ss)))
        a = int(220 * min(1.0, wdt * ss / wpx))            # thinner than one sub-pixel: lighter instead
        dr.line(list(zip(X.tolist(), Y.tolist())), fill=a, width=wpx, joint='curve')
    rgb = compose(S, np.asarray(im, np.float32) / 255)
    strip = Image.fromarray((rgb * 255 + 0.5).astype(np.uint8)).resize((W, h), Image.LANCZOS)
    return strip.crop((0, OVERLAP, W, OVERLAP + TILE))


def render_zoom(z, L, g):
    x0, x1, y0, y1 = tile_range(z)
    lines = river_lines(z)
    zdir = os.path.join(OUT_TILES, str(z))
    if os.path.exists(zdir): shutil.rmtree(zdir)
    n = 0
    for ty in range(y0, y1 + 1):
        strip = render_strip(z, ty, L, g, lines)
        for tx in range(x0, x1 + 1):
            d = os.path.join(zdir, str(tx)); os.makedirs(d, exist_ok=True)
            strip.crop(((tx - x0) * TILE, 0, (tx - x0 + 1) * TILE, TILE)).save(
                os.path.join(d, f'{ty}.webp'), 'WEBP', **WEBP[z])
            n += 1
    return n


def write_meta():
    files = [os.path.join(dp, f) for dp, _, fs in os.walk(OUT_TILES) for f in fs if f.endswith('.webp')]
    meta = {
        'style': 'relief-natural (Contour V1 Full relief)',
        'format': 'webp', 'tileSize': TILE, 'minzoom': MINZOOM, 'maxzoom': MAXZOOM,
        'bounds': list(BOUNDS),
        'tiles': len(files), 'bytes': sum(os.path.getsize(f) for f in files),
        'attribution': CFG['attribution'],
    }
    json.dump(meta, open(os.path.join(OUT_TILES, 'meta.json'), 'w'), indent=1)
    return meta


def main():
    zooms = [int(a) for a in sys.argv[1:]] or list(range(MINZOOM, MAXZOOM + 1))
    os.makedirs(OUT_TILES, exist_ok=True)
    cache = {}
    for z in zooms:
        g = grid_for(z)
        if g.name not in cache:
            cache.clear(); cache[g.name] = layers(g)
        t = time.time()
        n = render_zoom(z, cache[g.name], g)
        size = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(os.path.join(OUT_TILES, str(z))) for f in fs)
        print(f'zoom {z}: {n} tiles, {size / 1024:.0f} KB, {time.time() - t:.0f} s', flush=True)
    m = write_meta()
    print(f"total {m['tiles']} tiles, {m['bytes'] / 1024 / 1024:.2f} MB")


if __name__ == '__main__':
    main()
