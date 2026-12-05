"""Step 5: checks on the built tiles. Writes pictures to CHECK (TILES_CHECK), never to the repo.

  completeness  every tile inside the bounds exists and decodes, at every zoom
  size          total size and the first-view tiles, against the config's budgets
                (Goa: 6 MB, zoom 10 under 400 KB; Kerala: 12 MB, zoom 7 under 400 KB)
  positions     the parks (config list plus every curated park file) on a stitched
                image, plus a table of what lies under each point (inside the state,
                distance to the border, sea and inland water, height, forest, mangrove),
                tested against each park's "expect" in the config
  shots         stitched views from the config with the outline drawn on top,
                and a seam test across every inner tile edge

Run: python3 check.py            (exit 1 if a gate fails)"""
import gzip, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from common import (OUT_TILES, OUT_GEO, CHECK, TILE, MINZOOM, MAXZOOM, COARSE, FINE, tile_range,
                    lon2x, lat2y, park_positions, park_expect, CFG, OUTLINE_FILE)

C = CFG['check']
BUDGET_TOTAL = C['budget_total_mb'] * 1024 * 1024
BUDGET_FIRST_VIEW = C['first_view_budget_kb'] * 1024
FIRST_VIEW_ZOOM = C['first_view_zoom']


def font(size, bold=True):
    f = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else '')
    return ImageFont.truetype(f, size) if os.path.exists(f) else ImageFont.load_default()


def tile_path(z, x, y): return os.path.join(OUT_TILES, str(z), str(x), f'{y}.webp')


def stitch(z, x0=None, x1=None, y0=None, y1=None):
    rx0, rx1, ry0, ry1 = tile_range(z)
    x0 = rx0 if x0 is None else x0; x1 = rx1 if x1 is None else x1
    y0 = ry0 if y0 is None else y0; y1 = ry1 if y1 is None else y1
    im = Image.new('RGB', ((x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE), (255, 0, 255))
    for ty in range(y0, y1 + 1):
        for tx in range(x0, x1 + 1):
            p = tile_path(z, tx, ty)
            if os.path.exists(p): im.paste(Image.open(p).convert('RGB'), ((tx - x0) * TILE, (ty - y0) * TILE))
    return im, (x0, y0)


def view(z, lon, lat, W, H):
    """A W x H crop of the stitched tiles centred on lon/lat (like a map view at integer zoom z)."""
    cx, cy = float(lon2x(lon, z)) * TILE, float(lat2y(lat, z)) * TILE
    left, top = int(round(cx - W / 2)), int(round(cy - H / 2))
    x0, y0 = left // TILE, top // TILE
    x1, y1 = (left + W - 1) // TILE, (top + H - 1) // TILE
    rx0, rx1, ry0, ry1 = tile_range(z)
    x0, x1, y0, y1 = max(x0, rx0), min(x1, rx1), max(y0, ry0), min(y1, ry1)
    im, (ox, oy) = stitch(z, x0, x1, y0, y1)
    out = Image.new('RGB', (W, H), (255, 0, 255))
    out.paste(im, (ox * TILE - left, oy * TILE - top))
    return out, (left, top)


def outline_rings():
    gj = json.load(open(os.path.join(OUT_GEO, OUTLINE_FILE)))
    rings = []
    for f in gj['features']:
        g = f['geometry']
        if g['type'] == 'MultiPolygon': rings += [r for p in g['coordinates'] for r in p]
        elif g['type'] == 'Polygon': rings += g['coordinates']
        elif g['type'] == 'MultiLineString': rings += g['coordinates']
        elif g['type'] == 'LineString': rings.append(g['coordinates'])
    return gj, rings


def draw_outline(im, z, origin, colour=(30, 43, 47), width=1):
    """Draws the outline as the app's line layer would: the polygon ring, 1 px ink."""
    gj, _ = outline_rings()
    d = ImageDraw.Draw(im)
    left, top = origin
    for f in gj['features']:
        if f['geometry']['type'] not in ('MultiPolygon', 'Polygon'): continue
        polys = f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon' else [f['geometry']['coordinates']]
        for p in polys:
            for r in p:
                a = np.asarray(r)
                X = lon2x(a[:, 0], z) * TILE - left; Y = lat2y(a[:, 1], z) * TILE - top
                d.line(list(zip(X.tolist(), Y.tolist())), fill=colour, width=width)


def completeness():
    missing, bad, counts = [], [], {}
    for z in range(MINZOOM, MAXZOOM + 1):
        x0, x1, y0, y1 = tile_range(z); counts[z] = 0
        for tx in range(x0, x1 + 1):
            for ty in range(y0, y1 + 1):
                p = tile_path(z, tx, ty)
                if not os.path.exists(p): missing.append((z, tx, ty)); continue
                try:
                    im = Image.open(p); im.load()
                    if im.size != (TILE, TILE): bad.append((z, tx, ty))
                except Exception: bad.append((z, tx, ty))
                counts[z] += 1
    return missing, bad, counts


def sizes():
    files = [os.path.join(dp, f) for dp, _, fs in os.walk(OUT_TILES) for f in fs if f.endswith('.webp')]
    total = sum(os.path.getsize(f) for f in files)
    z7 = [f for f in files if os.sep + str(FIRST_VIEW_ZOOM) + os.sep in f[len(OUT_TILES):]]
    fv_gz = sum(len(gzip.compress(open(f, 'rb').read(), 9)) for f in z7)
    per_zoom = {}
    for f in files:
        z = int(f[len(OUT_TILES):].strip(os.sep).split(os.sep)[0]); per_zoom[z] = per_zoom.get(z, 0) + os.path.getsize(f)
    return len(files), total, fv_gz, per_zoom


def seams():
    """Largest mean colour step across a tile edge, compared with the step one pixel inside the tiles."""
    worst = []
    for z in C['seam_zooms']:
        im, _ = stitch(z)
        a = np.asarray(im, np.float32)
        nx, ny = a.shape[1] // TILE, a.shape[0] // TILE
        for i in range(1, nx):
            c = i * TILE
            edge = np.abs(a[:, c] - a[:, c - 1]).mean(); inner = (np.abs(a[:, c - 1] - a[:, c - 2]).mean() + np.abs(a[:, c + 1] - a[:, c]).mean()) / 2
            worst.append((edge - inner, z, 'x', i))
        for j in range(1, ny):
            r = j * TILE
            edge = np.abs(a[r] - a[r - 1]).mean(); inner = (np.abs(a[r - 1] - a[r - 2]).mean() + np.abs(a[r + 1] - a[r]).mean()) / 2
            worst.append((edge - inner, z, 'y', j))
    worst.sort(reverse=True)
    return worst[:3]


def positions():
    """Park points on a stitched image (config positions_zoom), and what lies under each point."""
    from masks import load, sea_mask, forest_weight
    from shapely.geometry import shape, Point
    gj, _ = outline_rings()
    kpoly = shape([f for f in gj['features'] if f['geometry']['type'] in ('MultiPolygon', 'Polygon')][0]['geometry'])
    border = kpoly.boundary
    dem, lc = load(FINE); sea = sea_mask(FINE, lc); fw = forest_weight(FINE)
    from scipy.ndimage import distance_transform_edt
    dsea = distance_transform_edt(~sea) * FINE.dy / 1000           # km to open sea
    lake = (lc == 80) & ~sea
    dlake = distance_transform_edt(~lake) * FINE.dy / 1000           # km to inland water
    parks = park_positions()
    z = C['positions_zoom']
    n2 = int(round(FINE.cells(2)))                                    # 2 km in fine cells (Kerala 27)
    im, (ox, oy) = stitch(z)
    origin = (ox * TILE, oy * TILE)
    draw_outline(im, z, origin)
    d = ImageDraw.Draw(im); f = font(11)
    rows = []
    for slug, (name, lon, lat, src) in parks.items():
        x = float(lon2x(lon, z)) * TILE - origin[0]; y = float(lat2y(lat, z)) * TILE - origin[1]
        d.ellipse((x - 5, y - 5, x + 5, y + 5), fill='white'); d.ellipse((x - 3.2, y - 3.2, x + 3.2, y + 3.2), fill='#C0007A')
        d.text((x + 7, y - 7), slug, fill='#111', font=f, stroke_width=2, stroke_fill='white')
        r, c = int(round(float(FINE.row(lat)))), int(round(float(FINE.col(lon))))
        # 2 km neighbourhood for forest and height
        rs = slice(max(0, r - n2), r + n2 + 1); cs = slice(max(0, c - n2), c + n2 + 1)
        p = Point(lon, lat)
        rows.append(dict(slug=slug, lon=lon, lat=lat, source=src, inside=kpoly.contains(p),
                         border_km=round(border.distance(p) * 111, 1), sea_km=round(float(dsea[r, c]), 1),
                         lake_km=round(float(dlake[r, c]), 1), height_m=int(np.median(dem[rs, cs])),
                         forest=round(float((((lc[rs, cs] == 10) * fw[rs, cs])).mean()), 2),
                         mangrove=round(float((lc[rs, cs] == 95).mean()), 2)))
        rows[-1]['water_km'] = min(rows[-1]['sea_km'], rows[-1]['lake_km'])
    im.save(os.path.join(CHECK, f'positions-z{z}.png'))
    return rows


def expect_ok(exp, r):
    """exp is a dict such as {"height_m_min": 500, "forest_min": 0.4}: each <field>_min or
    <field>_max is a bound on that field of the row."""
    for k, v in exp.items():
        field, side = k.rsplit('_', 1)
        if side == 'min' and not r[field] >= v: return False
        if side == 'max' and not r[field] <= v: return False
    return True


def shots():
    out = []
    z = C['overview_zoom']
    im, (ox, oy) = stitch(z)                     # every tile at the overview zoom
    origin = (ox * TILE, oy * TILE)
    im.save(os.path.join(CHECK, f'z{z}-all-raw.png')); draw_outline(im, z, origin); im.save(os.path.join(CHECK, f'z{z}-all.png'))
    out.append(f'z{z}-all')
    for z, lon, lat, name in C['shots']:
        W, H = 1280, 720
        im, origin = view(z, lon, lat, W, H)
        im.save(os.path.join(CHECK, f'{name}-raw.png'))
        draw_outline(im, z, origin)
        im.save(os.path.join(CHECK, f'{name}.png'))
        out.append(name)
    return out


def main():
    ok = True
    missing, bad, counts = completeness()
    print('tiles per zoom', counts, '| missing', len(missing), '| unreadable', len(bad))
    ok &= not missing and not bad
    n, total, fv, per_zoom = sizes()
    print(f"total {n} tiles, {total / 1024 / 1024:.2f} MB (budget {C['budget_total_mb']} MB); first view zoom {FIRST_VIEW_ZOOM}: {fv / 1024:.1f} KB gzip (budget {C['first_view_budget_kb']} KB)")
    print('per zoom KB', {z: round(v / 1024) for z, v in sorted(per_zoom.items())})
    ok &= total < BUDGET_TOTAL and fv < BUDGET_FIRST_VIEW
    og = os.path.join(OUT_GEO, OUTLINE_FILE)
    print(f"outline {os.path.getsize(og) / 1024:.1f} KB (budget {C['outline_budget_kb']} KB)"); ok &= os.path.getsize(og) < C['outline_budget_kb'] * 1024
    print('seams (edge step minus inner step, worst 3):', [(round(a, 2), z, ax, i) for a, z, ax, i in seams()])
    rows = positions()
    print(f"{'park':24} {'source':18} in  border_km sea_km lake_km height_m forest mangrove  check")
    for r in rows:
        exp = park_expect(r['slug'])
        verdict = 'n/a' if exp is None else ('pass' if expect_ok(exp, r) else 'FAIL')
        ok &= r['inside'] and verdict != 'FAIL'
        print(f"{r['slug']:24} {r['source']:18} {'y' if r['inside'] else 'N':3} {r['border_km']:9} {r['sea_km']:6} {r['lake_km']:7} {r['height_m']:8} {r['forest']:6} {r['mangrove']:8}  {verdict}")
    print('pictures:', shots(), f"positions-z{C['positions_zoom']} ->", CHECK)
    print('ALL GATES PASS' if ok else 'A GATE FAILED')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
