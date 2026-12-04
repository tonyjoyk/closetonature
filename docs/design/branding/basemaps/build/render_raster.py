"""Step 3: the three raster styles (relief-natural, relief-muted, greenery-flat).

Each pixel is mapped back to lon/lat through the mockups' projector, so the
images line up with the pins. Writes ../kerala-<style>-<W>x<H>.webp."""
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from common import BASEMAPS, WORK, SIZES, pixel_lonlat, grid_index, lonlat_px
from masks import load, sea_mask, forest_weight, hillshade, rasterize_kerala, kerala_rings

SS = 3                                   # supersampling
PAPER = np.array([0xF6, 0xF4, 0xEE]) / 255


def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255


STYLES = {
    'relief-natural': dict(forest='#5E9A57', lowtree='#BACFA2', open='#E9DFC6', built='#D3D1CC', bare='#E8E0CC',
                           water='#AFCFDB', mangrove='#3E7A56', sea='#E3ECEE', shade=0.75, neigh=0.80,
                           border=('#55594F', 0.55), river=('#8CB6C8', 1.0)),
    'relief-muted': dict(forest='#5E9A57', lowtree='#BACFA2', open='#E9DFC6', built='#D3D1CC', bare='#E8E0CC',
                         water='#AFCFDB', mangrove='#3E7A56', sea='#F6F4EE', shade=0.55, neigh=0.86,
                         desat=0.55, lighten=0.42, border=('#8A8C84', 0.5), river=('#AFC7D0', 0.8)),
    'greenery-flat': dict(forest='#9DC08F', lowtree='#DCE5CB', open='#EEE9DA', built='#EEE9DA', bare='#EEE9DA',
                          water='#C9DDE3', mangrove='#9DC08F', sea='#F6F4EE', shade=0.18, neigh=0.88,
                          flat=True, border=('#9A9C92', 0.45), river=None),
}


def prepare():
    dem, lc = load()
    sea = sea_mask(lc)
    fw = forest_weight(dem, lc)
    hs, _ = hillshade(dem, z=2.5)
    sm = lambda m, s=0.7: gaussian_filter(m.astype(np.float32), s)
    layers = {
        'tree': sm(lc == 10), 'open': sm((lc == 20) | (lc == 30) | (lc == 40)), 'built': sm(lc == 50),
        'bare': sm((lc == 60) | (lc == 70) | (lc == 100)), 'water': sm(((lc == 80) | (lc == 0)) & ~sea) + sm(lc == 90),
        'mangrove': sm(lc == 95), 'seawater': sm(sea), 'fw': fw, 'hs': gaussian_filter(hs, 0.6),
        'flattree': gaussian_filter((lc == 10).astype(np.float32) * fw, 3.0),
    }
    return layers


def kerala_closed(kmask, sea):
    """The Kerala outline leaves out backwater lakes (Vembanad) and the Mahe enclave.
    Close those gaps so they are drawn like the rest of the state."""
    from scipy.ndimage import binary_closing
    r = 7 * SS
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    closed = binary_closing(np.pad(kmask > 0.5, r), structure=(xx ** 2 + yy ** 2 <= r * r))[r:-r, r:-r]
    closed &= sea < 0.5
    return np.maximum(kmask, gaussian_filter(closed.astype(np.float32), 1.0))


def sample(layer, rr, cc):
    return map_coordinates(layer, [rr, cc], order=1, mode='nearest')


def compose(st, L, rr, cc, kmask):
    S = {k: sample(v, rr, cc) for k, v in L.items()}
    col = {k: hexc(st[k]) for k in ('forest', 'lowtree', 'open', 'built', 'bare', 'water', 'mangrove')}
    if st.get('flat'):
        f = S['flattree']
        forest = np.clip((f - 0.42) / 0.16, 0, 1)                      # soft-edged forest shapes
        tree_other = np.clip(S['tree'] - f, 0, 1)
        w = {'forest': forest, 'lowtree': np.clip(tree_other * (1 - forest), 0, 1),
             'water': S['water'] + S['seawater'], 'mangrove': S['mangrove']}
        w['open'] = np.clip(1 - sum(w.values()), 0, 1)
    else:
        fw = np.clip(S['fw'], 0, 1)
        w = {'forest': S['tree'] * fw, 'lowtree': S['tree'] * (1 - fw), 'open': S['open'], 'built': S['built'],
             'bare': S['bare'], 'water': S['water'] + S['seawater'], 'mangrove': S['mangrove']}
    tot = sum(w.values()); tot = np.where(tot < 1e-3, 1, tot)
    rgb = sum(w[k][..., None] * col[k] for k in w) / tot[..., None]
    rgb = np.where((sum(w.values()) < 1e-3)[..., None], col['water'], rgb)
    # hillshade, normalised so flat ground keeps its colour
    flat = np.sin(np.radians(45))
    m = 1 + st['shade'] * (S['hs'] - flat)
    land = rgb * m[..., None]
    if 'desat' in st:
        g = land.mean(-1, keepdims=True); land = land * (1 - st['desat']) + g * st['desat']
        land = land * (1 - st['lighten']) + PAPER * st['lighten']
    neigh = land * (1 - st['neigh']) + PAPER * st['neigh']
    sea = hexc(st['sea'])
    keff = kerala_closed(kmask, S['seawater'])
    k = keff[..., None]; s = np.clip(S['seawater'], 0, 1)[..., None]
    out = land * k + (1 - k) * (neigh * (1 - s) + sea * s)
    # thin border along the outer edge of the state (coast and land border)
    from scipy.ndimage import binary_dilation, binary_erosion
    b = keff > 0.5
    edge = gaussian_filter((binary_dilation(b, iterations=2) & ~binary_erosion(b, iterations=1)).astype(np.float32), 0.8)
    colb, a = st['border']
    e = (np.clip(edge * 1.3, 0, 1) * a)[..., None]
    out = out * (1 - e) + hexc(colb) * e
    return np.clip(out, 0, 1)


def draw_lines(img, W, H, st, P):
    ss = SS
    dr = ImageDraw.Draw(img, 'RGBA')
    if st.get('river'):
        colr, wmax = st['river']
        c = tuple(int(v * 255) for v in hexc(colr))
        kmask = rasterize_kerala(lambda lo, la: P(lo, la), W, H)
        for r in json.load(open(os.path.join(WORK, 'rivers.json'))):
            if r['area'] < 400: continue
            pts = [P(x, y) for x, y in r['coords']]
            inside = [kmask[min(H - 1, max(0, int(y))), min(W - 1, max(0, int(x)))] > 0.5 for x, y in pts]
            if sum(inside) < len(pts) * 0.5: continue
            wdt = wmax * (0.6 + 0.6 * min(1, (r['area'] - 400) / 3000))
            dr.line([(x * ss, y * ss) for x, y in pts], fill=c + (220,), width=max(1, int(round(wdt * ss))), joint='curve')


def main():
    L = prepare()
    for W, H in SIZES:
        lon, lat = pixel_lonlat(W, H, SS)
        rr, cc = grid_index(lon, lat)
        proj = lonlat_px(W, H)
        P = lambda lo, la: tuple(float(v) for v in proj(lo, la))
        ksmall = rasterize_kerala(lambda lo, la: tuple(v * SS for v in P(lo, la)), W * SS, H * SS)
        for name, st in STYLES.items():
            rgb = compose(st, L, rr, cc, ksmall)
            img = Image.fromarray((rgb * 255 + 0.5).astype(np.uint8))
            draw_lines(img, W, H, st, P)
            img = img.resize((W, H), Image.LANCZOS)
            out = os.path.join(BASEMAPS, f'kerala-{name}-{W}x{H}.webp')
            img.save(out, 'WEBP', quality=80, method=6)
            img.save(os.path.join(WORK, f'kerala-{name}-{W}x{H}.png'))
            print(out, os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    main()
