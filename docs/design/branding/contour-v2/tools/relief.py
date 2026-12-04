"""Relief base map for the Contour variations.
Source: kerala-relief-source.webp, the shaded relief location map of Kerala from Wikimedia Commons (CC BY-SA).
Fit: the image is a linear lon/lat grid, lon 74.5 to 78.0 and lat 8.0 to 13.0 (found by matching the image's
dark grey state border to docs/ideation/geo/kerala.json; see fit_check()).
Each panel image is resampled with the same projection as the final screens, so pins land on their parks."""
import sys; sys.dont_write_bytecode = True
import os, io, base64, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, median_filter, gaussian_filter, label, binary_dilation

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'tools'))
from kit import STATE, PARKS  # noqa: E402
from keralamap import big     # noqa: E402  (Kerala outline rings, via final.py's path setup)

SRC = os.path.join(HERE, 'kerala-relief-source.webp')
LON0, LON1, LAT0, LAT1 = 74.5, 78.0, 8.0, 13.0
_img = Image.open(SRC).convert('RGB'); IW, IH = _img.size
A = np.asarray(_img).astype(np.float32) / 255
K = math.cos(math.radians(10.5))

def to_img(lon, lat):
    return (np.asarray(lon)-LON0)*IW/(LON1-LON0), (LAT1-np.asarray(lat))*IH/(LAT1-LAT0)

# ---------- masks at image resolution ----------
def _kerala_mask():
    m = Image.new('L', (IW, IH), 0); d = ImageDraw.Draw(m)
    for r in big:
        x, y = to_img([p[0] for p in r], [p[1] for p in r]); d.polygon(list(zip(x, y)), fill=255)
    return np.asarray(m) > 127
KER = _kerala_mask()
R, G, B = A[..., 0], A[..., 1], A[..., 2]
LUM = 0.2126*R + 0.7152*G + 0.0722*B
WATER = (B - R > 0.10) & (B > G)
_lab, _ = label(WATER & ~KER)
SEA = np.isin(_lab, [l for l in np.unique(_lab[:, 0]) if l != 0])           # water touching the left (sea) edge
SAT = A.max(2) - A.min(2)
LINES = KER & (SAT < 0.10) & (LUM < 0.62)                # grey district lines and the state border
LINES = binary_dilation(LINES, iterations=1)

def _inpaint(img, mask):
    med = np.stack([median_filter(img[..., c], size=7) for c in range(3)], -1)
    out = img.copy(); out[mask] = med[mask]; return out
BASE = _inpaint(A, LINES)

def hexf(h): h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], np.float32)/255
def mix(a, c, t): return a*(1-t) + np.asarray(c, np.float32)*t
def grey(a): l = 0.2126*a[..., 0]+0.7152*a[..., 1]+0.0722*a[..., 2]; return np.repeat(l[..., None], 3, -1)
def sat(a, f): g = grey(a); return np.clip(g + (a-g)*f, 0, 1)

def compose(ker, nb, sea):
    m = gaussian_filter(KER.astype(np.float32), 0.8)[..., None]
    s = gaussian_filter(SEA.astype(np.float32), 0.8)[..., None]
    land = ker*m + nb*(1-m)
    return land*(1-s*(1-m)) + sea*(s*(1-m))

# ---------- the four treatments ----------
def t_full():
    return compose(BASE, mix(BASE, hexf('#F6F4EE'), 0.6), mix(BASE, hexf('#EEF4F5'), 0.35))
def t_muted():
    ker = mix(sat(BASE, 0.5), hexf('#F7F6F2'), 0.28)
    return compose(ker, mix(grey(BASE), hexf('#F7F6F2'), 0.84), mix(BASE, hexf('#E9F1F3'), 0.74))
def t_flat():
    # Placeholder only: the reference colours low ground green and high ground tan, so these flat bands
    # show elevation (lowland vs upland), not forest. The real greenery-flat base map replaces it.
    gn = gaussian_filter(G - R, 2.5)
    low = median_filter((gn > 0.035).astype(np.uint8), size=9).astype(np.float32)
    low = gaussian_filter(low, 1.2)[..., None]
    hs = LUM - gaussian_filter(LUM, 10); hs = gaussian_filter(hs, 1.2)
    shade = np.clip(1 + 1.5*hs, 0.86, 1.08)[..., None]
    ker = (hexf('#A9C79C')*low + hexf('#E6DCC0')*(1-low)) * shade
    river = KER & WATER
    ker[river] = hexf('#7FB6D0')
    nb = hexf('#F2F0E9') * np.clip(1 + 0.6*hs, 0.95, 1.03)[..., None]
    sea = np.broadcast_to(hexf('#E1EDF1'), A.shape)
    return np.clip(compose(ker, nb, sea), 0, 1)
def t_bold():
    ker = np.clip(sat(BASE, 1.12)*1.0, 0, 1)
    return compose(ker, mix(BASE, hexf('#EFE6D3'), 0.55), mix(BASE, hexf('#EAF2F4'), 0.2))
TREAT = dict(full=t_full, muted=t_muted, flat=t_flat, bold=t_bold, hand=t_full)
_cache = {}
def treated(name):
    if name not in _cache: _cache[name] = np.clip(TREAT[name](), 0, 1)
    return _cache[name]

# ---------- resample into a map panel ----------
def frame(W, H, pad=14):
    lon0, lon1, lat0, lat1 = STATE
    s = min((W-2*pad)/((lon1-lon0)*K), (H-2*pad)/(lat1-lat0))
    return s, (W-(lon1-lon0)*K*s)/2, (H-(lat1-lat0)*s)/2

BASEMAPS = os.path.join(HERE, '..', '..', 'basemaps')
# Real base maps (elevation + land cover, same projector as final.py) replace the reference image when present.
REAL = dict(full='relief-natural', muted='relief-muted', flat='greenery-flat', bold='relief-natural', hand='hand-drawn')
SIZES = ((640, 668), (420, 668))
def real_file(name, W, H):
    """Use a real base map only when every panel size exists, so one variation never mixes sources."""
    if not all(os.path.exists(os.path.join(BASEMAPS, f"kerala-{REAL[name]}-{w}x{h}.webp")) for w, h in SIZES): return None
    return os.path.join(BASEMAPS, f"kerala-{REAL[name]}-{W}x{H}.webp")
def source(name, W, H):
    return 'real' if real_file(name, W, H) else 'reference'

def _uri(im, q):
    buf = io.BytesIO(); im.convert('RGB').save(buf, 'JPEG', quality=q, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()

def panel(name, W, H, scale=2, crop=None, q=80):
    """JPEG data URI of the treated relief for a W x H map panel (crop=(x,y,w,h) in panel px)."""
    key = (name, W, H, scale, crop, q)
    if key in _cache: return _cache[key]
    rf = real_file(name, W, H)
    svgf = rf and rf.replace('.webp', '.svg')
    if rf and not crop and os.path.exists(svgf):   # vector version stays crisp (hand-drawn style)
        _cache[key] = 'data:image/svg+xml;base64,' + base64.b64encode(open(svgf, 'rb').read()).decode(); return _cache[key]
    if rf:
        im = Image.open(rf); fx = im.width / W
        if crop:
            x0, y0, w, h = crop; im = im.crop((round(x0*fx), round(y0*fx), round((x0+w)*fx), round((y0+h)*fx)))
        _cache[key] = _uri(im, q); return _cache[key]
    s, ox, oy = frame(W, H)
    x0, y0, w, h = crop or (0, 0, W, H)
    u, v = np.meshgrid(np.arange(w*scale)/scale + x0, np.arange(h*scale)/scale + y0)
    lon = STATE[0] + (u-ox)/(K*s); lat = STATE[3] - (v-oy)/s
    ix, iy = to_img(lon, lat)
    src = treated(name)
    out = np.stack([map_coordinates(src[..., c], [iy, ix], order=1, mode='mirror') for c in range(3)], -1)
    west = ix < 0   # west of the image is open sea: extend the sea edge instead of mirroring the coast
    if west.any():
        edge = np.stack([map_coordinates(src[..., c], [iy, np.zeros_like(ix)], order=1, mode='nearest') for c in range(3)], -1)
        out[west] = gaussian_filter(edge, (6, 6, 0))[west]
    im = Image.fromarray((np.clip(out, 0, 1)*255).astype(np.uint8))
    _cache[key] = _uri(im, q); return _cache[key]

def fit_check(path):
    """Draw the kerala.json outline (red) and park centres (magenta) over the source image."""
    im = _img.copy(); d = ImageDraw.Draw(im)
    for r in big:
        x, y = to_img([p[0] for p in r], [p[1] for p in r]); d.line(list(zip(x, y)) + [(x[0], y[0])], fill=(230, 0, 0), width=2)
    for k, (n, lon, lat, _, _) in PARKS.items():
        x, y = to_img(lon, lat); d.ellipse([x-6, y-6, x+6, y+6], outline=(220, 0, 220), width=3); d.text((x+9, y-6), k, fill=(0, 0, 0))
    im.save(path)
