"""Step 4a: geometry for the hand-drawn style, in pixel coordinates.

Writes WORK/rough-640x668.json. The 420x668 map uses the same drawing through
an SVG viewBox crop, because both sizes share one scale (only the x offset differs)."""
import json, math, os
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, binary_erosion, distance_transform_edt
from skimage.measure import find_contours
from common import WORK, pixel_lonlat, grid_index, lonlat_px, RES
from masks import load, sea_mask, forest_weight, rasterize_kerala

W, H = 640, 668
SS = 2
rng = np.random.default_rng(7)


def rdp(pts, eps):
    """Ramer-Douglas-Peucker on an (n,2) array."""
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    ab = b - a; n = np.hypot(*ab)
    d = np.abs(ab[0] * (pts[:, 1] - a[1]) - ab[1] * (pts[:, 0] - a[0])) / n if n > 1e-9 else np.hypot(*(pts - a).T)
    i = int(np.argmax(d))
    if d[i] > eps:
        return np.vstack([rdp(pts[:i + 1], eps)[:-1], rdp(pts[i:], eps)])
    return np.array([a, b])


def rings(mask, level=0.5, eps=1.0, min_area=20, ss=SS):
    """Contours of a (supersampled) mask as simplified closed rings in output px."""
    m = np.pad(mask, 1)
    out = []
    for c in find_contours(m, level):
        p = (c[:, ::-1] - 1 + 0.5) / ss            # (x, y) in output px
        if len(p) < 4: continue
        x, y = p[:, 0], p[:, 1]
        area = 0.5 * (np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))
        if abs(area) < min_area: continue
        q = rdp(p, eps)
        if len(q) >= 4: out.append({'area': -float(area), 'pts': np.round(q, 1).tolist()})  # outer rings positive
    return out


def lines(arr, level, eps=1.0, min_len=20, ss=SS):
    out = []
    for c in find_contours(arr, level):
        p = (c[:, ::-1] + 0.5) / ss
        if np.sum(np.hypot(*np.diff(p, axis=0).T)) < min_len: continue
        out.append(np.round(rdp(p, eps), 1).tolist())
    return out


def main():
    dem, lc = load()
    sea = sea_mask(lc)
    fw = forest_weight(dem, lc)
    lon, lat = pixel_lonlat(W, H, SS)
    rr, cc = grid_index(lon, lat)
    smp = lambda a, o=1: map_coordinates(a.astype(np.float32), [rr, cc], order=o, mode='nearest')
    proj = lonlat_px(W, H)
    P = lambda lo, la: tuple(float(v) * SS for v in proj(lo, la))
    k = rasterize_kerala(P, W * SS, H * SS)
    seapx = smp(gaussian_filter(sea.astype(np.float32), 0.7))
    # close backwater gaps (same as the raster styles)
    from scipy.ndimage import binary_closing
    r = 7 * SS; yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    keff = binary_closing(np.pad(k > 0.5, r), structure=(xx ** 2 + yy ** 2 <= r * r))[r:-r, r:-r]
    keff = (keff & (seapx < 0.5)) | (k > 0.5)
    kin = binary_erosion(keff, iterations=2 * SS)
    G = {}
    G['kerala'] = [r_ for r_ in rings(gaussian_filter(keff.astype(np.float32), 1.0), eps=0.7, min_area=30)]
    # neighbouring coastline: sea edge outside Kerala
    land = gaussian_filter((seapx < 0.5).astype(np.float32), 1.5)
    land[keff] = 1
    G['coast'] = lines(np.pad(land, 1, mode='edge'), 0.5, eps=1.0, min_len=30)   # edge pad: no line along the frame
    G['coast'] = [[[x - 1 / SS, y - 1 / SS] for x, y in l] for l in G['coast']]
    # lakes and backwaters inside Kerala
    water = smp(gaussian_filter((((lc == 80) | (lc == 90)) & ~sea).astype(np.float32), 1.0))
    G['lakes'] = rings(gaussian_filter(water, 1.0) * kin, level=0.45, eps=0.8, min_area=6)
    # forest: tree cover in the hills, smoothed into soft shapes, inside Kerala
    ft = smp(gaussian_filter((lc == 10).astype(np.float32) * fw, 3.0))
    forest = gaussian_filter(ft, 1.5 * SS) * kin
    G['forest'] = rings(forest, level=0.45, eps=1.4, min_area=40)
    # tree glyphs on a loose grid deep inside the forest
    fm = forest > 0.5
    dist = distance_transform_edt(fm) / SS
    trees = []
    step = 12
    for gy in np.arange(step / 2, H, step * 0.87):
        off = (int(gy / step) % 2) * step / 2
        for gx in np.arange(off, W, step):
            x = gx + rng.uniform(-5, 5); y = gy + rng.uniform(-4, 4)
            ix, iy = int(x * SS), int(y * SS)
            if 0 <= ix < W * SS and 0 <= iy < H * SS and dist[iy, ix] > 3.5 and rng.random() < 0.75:
                trees.append([round(x, 1), round(y, 1), round(float(rng.uniform(0.85, 1.2)), 2)])
    G['trees'] = trees
    # relief from the DEM: hachures (short downhill strokes) and contour lines
    z = smp(gaussian_filter(dem, 1.2))
    z = np.where(keff, z, 0)
    G['contours'] = {str(lv): lines(gaussian_filter(np.maximum(z, 0), 2.0), lv, eps=0.9, min_len=40)
                     for lv in (300, 600, 1200, 1800)}
    zs = gaussian_filter(np.maximum(smp(dem), 0), 1.5)
    m_per_px = (1 / SS) * (1 / (proj(1, 0)[0] - proj(0, 0)[0])) * 111320 * math.cos(math.radians(10.5))
    gy_, gx_ = np.gradient(zs, m_per_px)
    slope = np.degrees(np.arctan(np.hypot(gx_, gy_)))
    hach = []
    sp = 4.0
    for gy in np.arange(sp / 2, H, sp):
        for gx in np.arange((int(gy / sp) % 2) * sp / 2, W, sp):
            x = gx + rng.uniform(-1.2, 1.2); y = gy + rng.uniform(-1.2, 1.2)
            ix, iy = int(x * SS), int(y * SS)
            if not (0 <= ix < W * SS and 0 <= iy < H * SS) or not kin[iy, ix]: continue
            s = slope[iy, ix]
            if s < 3.5: continue
            dx, dy = -gx_[iy, ix], -gy_[iy, ix]          # downhill (image y grows south)
            n = math.hypot(dx, dy) or 1; dx, dy = dx / n, dy / n
            L = 2.6 + 3.6 * min(1, (s - 3.5) / 12)
            light = -(dx * -0.707 + dy * -0.707)         # facing the NW light -> lighter
            dark = min(1, (s - 3.5) / 10) * (0.55 + 0.45 * (1 - light) / 2)
            hach.append([round(x - dx * L / 2, 1), round(y - dy * L / 2, 1), round(dx * L, 1), round(dy * L, 1), round(dark, 2)])
    G['hachures'] = hach
    # rivers (from rivers.py), clipped to Kerala
    rv = []
    for r_ in json.load(open(os.path.join(WORK, 'rivers.json'))):
        if r_['area'] < 250: continue
        pts = np.array([proj(x, y) for x, y in r_['coords']], float)
        ix = np.clip((pts[:, 0] * SS).astype(int), 0, W * SS - 1); iy = np.clip((pts[:, 1] * SS).astype(int), 0, H * SS - 1)
        ins = keff[iy, ix]
        # split into runs inside Kerala
        run = []
        for p_, ok in zip(pts, ins):
            if ok: run.append(p_)
            elif len(run) > 1: rv.append((r_['area'], run)); run = []
            else: run = []
        if len(run) > 1: rv.append((r_['area'], run))
    def smooth(p, n=2):
        p = np.array(p)
        for _ in range(n):                       # Chaikin corner cutting, ends kept
            q = np.empty((2 * len(p) - 2, 2)); q[0::2] = 0.75 * p[:-1] + 0.25 * p[1:]; q[1::2] = 0.25 * p[:-1] + 0.75 * p[1:]
            p = np.vstack([p[:1], q, p[-1:]])
        return p
    G['rivers'] = [{'area': round(a), 'pts': np.round(rdp(smooth(p_, 3), 0.6), 1).tolist()} for a, p_ in rv if len(p_) > 2]
    # a few wave strokes in the open sea, away from any coast
    seab = (seapx > 0.5) & ~keff
    dsea = distance_transform_edt(seab) / SS
    waves = []
    for gy in np.arange(30, H - 20, 46):
        for gx in np.arange(20 + (int(gy / 46) % 2) * 30, W - 20, 62):
            x = gx + rng.uniform(-12, 12); y = gy + rng.uniform(-10, 10)
            ix, iy = int(x * SS), int(y * SS)
            if 0 <= ix < W * SS and 0 <= iy < H * SS and dsea[iy, ix] > 22 and rng.random() < 0.55:
                waves.append([round(x, 1), round(y, 1), round(float(rng.uniform(0.8, 1.2)), 2)])
    G['waves'] = waves
    G['size'] = [W, H]
    out = os.path.join(WORK, f'rough-{W}x{H}.json')
    json.dump(G, open(out, 'w'), default=float)
    print(out, {k_: len(v) for k_, v in G.items() if isinstance(v, list)}, os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    main()
