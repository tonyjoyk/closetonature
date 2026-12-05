"""Masks on the geographic master grids. Adapted from docs/design/branding/basemaps/build/masks.py.

Changes from the mockup pipeline: every mask is on a geographic grid (not on a
picture), sizes are given in km so the coarse and fine grids agree, the forest
weight is computed once on the coarse grid and sampled for the fine one, and the
state mask gets a soft edge and reaches out to the coast the data shows.

Goa copy: the sea seeds, the mask distances and the forest rule come from the state
config (CFG). Names such as kerala_mask are kept so the code still diffs cleanly
against scripts/tiles/; they mean "the state's mask"."""
import math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import (label, gaussian_filter, maximum_filter, minimum_filter, binary_erosion,
                           binary_dilation, binary_closing, map_coordinates, distance_transform_edt)
from common import COARSE, FINE, CFG, state_geometry as kerala_geometry

SEA_SEEDS = [tuple(p) for p in CFG['sea_seeds']]     # points in the open sea
MASKS = CFG['masks']
FOREST = CFG['forest']


def load(g):
    return np.load(g.path('dem')), np.load(g.path('lc'))


def cached(g, what, fn):
    p = g.path(what)
    if os.path.exists(p): return np.load(p)
    a = fn(); np.save(p, a); return a


def sea_mask(g, lc):
    """Open sea: no-data or water cells connected to a seed point in the sea.
    Inlets narrower than about 1.2 km are cut first, so backwaters such as
    Vembanad stay lakes instead of counting as sea."""
    def run():
        k = max(1, round(g.cells(MASKS['sea_inlet_km'])))   # Kerala: 2 cells on the coarse grid, 8 on the fine one
        wet = (lc == 0) | (lc == 80)
        lab, _ = label(binary_erosion(wet, iterations=k))
        ids = set()
        for lon, lat in SEA_SEEDS:
            r, c = int(round(float(g.row(lat)))), int(round(float(g.col(lon))))
            if 0 <= r < g.ny and 0 <= c < g.nx and lab[r, c]: ids.add(lab[r, c])
        core = np.isin(lab, list(ids))
        grow = k + max(1, k // 2)
        if MASKS.get('sea_regrow', 'cross') == 'cross':      # Kerala: cross steps, a diamond
            return binary_dilation(core, iterations=grow, mask=wet)
        # 'disc': grow back by a round distance, so no wedges of lake colour are left between
        # headlands at high zoom; keep only the wet pieces joined to the core
        near = wet & (distance_transform_edt(~core) <= grow)
        lab2, _ = label(near)
        keep = np.unique(lab2[core & near]); keep = keep[keep > 0]
        return np.isin(lab2, keep)
    return cached(g, 'sea', run).astype(bool)


def islands(g, k, sea):
    """Small islands off the state's coast that the outline leaves out (Goa: Grande Island,
    St George's Island): land pieces cut off by the sea, smaller than island_max_km2 and
    within islands_km of the state. Off when islands_km is 0 (Kerala)."""
    km = MASKS.get('islands_km', 0)
    if not km: return np.zeros_like(k)
    lab, n = label(~sea & ~k)
    size = np.bincount(lab.ravel())
    cell_km2 = g.dx * g.dy / 1e6
    small = np.flatnonzero(size * cell_km2 < MASKS.get('island_max_km2', 20)); small = small[small > 0]
    near = distance_transform_edt(~k) <= g.cells(km)
    ids = np.unique(lab[np.isin(lab, small) & near]); ids = ids[ids > 0]
    return np.isin(lab, ids)


def rasterize(g, rings_fn=None, ss=2):
    """Antialiased Kerala polygon mask (float32 0..1) on grid g."""
    im = Image.new('L', (g.nx * ss, g.ny * ss), 0); dr = ImageDraw.Draw(im)
    for poly in kerala_geometry():
        for i, ring in enumerate(poly):
            a = np.asarray(ring)
            xy = list(zip(((a[:, 0] - g.lon_min) / g.res * ss).tolist(), ((g.lat_max - a[:, 1]) / g.res * ss).tolist()))
            dr.polygon(xy, fill=255 if i == 0 else 0)
    return np.asarray(im.resize((g.nx, g.ny), Image.BOX), np.float32) / 255


def forest_weight_coarse():
    """0..1: how far tree cover counts as forest rather than tree-rich farmland.

    WorldCover maps Kerala's coconut, rubber and home gardens as tree cover too.
    Tree cover in the hills (above ~250 m, or in rugged terrain) is treated as
    forest; tree cover on the low, gentle coastal plain as tree-rich farmland.
    A cartographic split, not a forest inventory. Same numbers as the mockups."""
    def run():
        dem, _ = load(COARSE)
        F = FOREST          # sizes in coarse-grid cells (Kerala: 2, 11 = relief in ~3 km, 1.5)
        ds = gaussian_filter(dem, F['smooth_cells'])
        rel = maximum_filter(ds, F['relief_cells']) - minimum_filter(ds, F['relief_cells'])
        w = np.maximum(np.clip((ds - F['height_from']) / F['height_span'], 0, 1),
                       np.clip((rel - F['relief_from']) / F['relief_span'], 0, 1))
        return gaussian_filter(w, F['post_smooth_cells']).astype(np.float32)
    return cached(COARSE, 'fw', run)


def to_grid(src_g, a, dst_g, order=1):
    """Resample a coarse-grid layer onto another grid, in strips."""
    out = np.empty((dst_g.ny, dst_g.nx), np.float32)
    cc = src_g.col(dst_g.lon())
    rr_all = src_g.row(dst_g.lat())
    for r0 in range(0, dst_g.ny, 1024):
        r1 = min(dst_g.ny, r0 + 1024)
        C, R = np.meshgrid(cc, rr_all[r0:r1])
        out[r0:r1] = map_coordinates(a.astype(np.float32), [R, C], order=order, mode='nearest')
    return out


def forest_weight(g):
    fw = forest_weight_coarse()
    return fw if g is COARSE else cached(g, 'fw', lambda: to_grid(COARSE, fw, g))


def hillshade(g, dem, exaggeration, az=315, alt=45):
    d = np.maximum(dem, 0)
    gy, gx = np.gradient(d * exaggeration, g.dy, g.dx)   # rows go south, cols go east
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)                            # direction the slope faces, 0 = north
    a, h = math.radians(az), math.radians(alt)
    hs = np.sin(h) * np.cos(slope) + np.cos(h) * np.sin(slope) * np.cos(a - aspect)
    return np.clip(hs, 0, 1).astype(np.float32)


def kerala_area_coarse():
    """Binary Kerala area on the coarse grid, with the gaps closed.

    The outline runs inside some backwaters; a 5.6 km closing, kept only where the
    land cover is water, fills those lakes so they are drawn like the rest of the
    state. Unlike the mockups, the Mahe enclave (Puducherry) and bends in the land
    border are not filled: at zoom 11 the fill showed past the border line."""
    def run():
        g = COARSE
        _, lc = load(g)
        sea = sea_mask(g, lc)
        k = rasterize(g) > 0.5
        r = int(round(g.cells(MASKS['close_lakes_km'])))
        # Closing with a disc of radius r, done with distance transforms: the same cells as
        # binary_closing with that disc (tested on Kerala), but fast for the large radius in
        # cells that a fine coarse grid gives (Goa: 76 cells). Padding of 2r + 1 stands in
        # for the zeros that binary_closing assumes beyond the edge.
        p = 2 * r + 1
        dil = distance_transform_edt(~np.pad(k, p)) <= r
        closed = (distance_transform_edt(dil) > r)[p:-p, p:-p]
        return (closed & ~sea & (lc == 80)) | k          # fill lakes only, never land-border bends
    return cached(COARSE, 'kclosed2', run).astype(bool)


def kerala_mask(g, sea, feather_km=MASKS['feather_km'], coast_km=MASKS['coast_km']):
    """Soft Kerala mask (0..1) on grid g.

    coast_km: land outside the outline but within this distance of it, and closer
    to the sea than to a neighbouring state's land, counts as Kerala. This makes
    the coast come from the data. feather_km: sigma of the soft edge."""
    def run():
        k = rasterize(g) > 0.5
        if g is COARSE:
            k = kerala_area_coarse()
        else:
            kc = to_grid(COARSE, kerala_area_coarse().astype(np.float32), g) > 0.5
            _, lc = load(g)
            k = k | (kc & ~sea & (lc == 80))
        k = k | islands(g, k, sea)
        # coast reach: cells outside k within coast_km of k, where the sea is nearer than foreign land
        dist_k = distance_transform_edt(~k)                    # cells to Kerala
        foreign = ~k & ~sea
        near = (dist_k > 0) & (dist_k <= g.cells(coast_km)) & ~sea
        # foreign land that is not part of the near-coast strip itself
        far_foreign = foreign & (dist_k > g.cells(coast_km))
        dist_ff = distance_transform_edt(~far_foreign)
        dist_sea = distance_transform_edt(~sea)
        k = k | (near & (dist_sea < dist_ff))
        # soft edge against neighbouring land only: a blur normalised over land cells,
        # so the coast keeps full colour (the sea is drawn from its own mask)
        land = (~sea).astype(np.float32)
        s = g.cells(feather_km)
        num = gaussian_filter((k & ~sea).astype(np.float32), s)
        den = gaussian_filter(land, s)
        return np.where(den > 1e-3, num / np.maximum(den, 1e-3), 0).clip(0, 1).astype(np.float32)
    return cached(g, f'keff2_{feather_km}_{coast_km}', run)
