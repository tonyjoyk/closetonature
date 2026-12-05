"""Step 4: the simplified Kerala outline for the app's line layer.

Reads docs/ideation/geo/kerala.json (geoBoundaries, CC BY 4.0) and writes
OUT_GEO/kerala-outline.geojson, a FeatureCollection with two features:

  part "state"        the state as one MultiPolygon (simplified to about 110 m),
                      for point-in-Kerala checks and a full outline.
  part "land-border"  only the stretches of that outline that run along
                      neighbouring land (Karnataka, Tamil Nadu, Mahe), as a
                      MultiLineString. The coast and lake shores are left out,
                      because the tiles draw the coast from the land-cover data
                      and the outline's coast is coarser than that.

Coordinates have 4 decimals (about 11 m)."""
import json, os
import numpy as np
from scipy.ndimage import uniform_filter
from shapely.geometry import shape, mapping, MultiLineString
from common import OUT_GEO, KERALA_JSON, FINE
from masks import load, sea_mask, rasterize

TOLERANCE = 0.001             # degrees, about 110 m
BORDER_KM = 1.5               # neighbourhood looked at for each outline point
BORDER_SHARE = 0.12           # share of that neighbourhood that must be foreign land


def rnd(coords): return [[round(x, 4), round(y, 4)] for x, y in coords]


def main():
    src = json.load(open(KERALA_JSON))
    geom = shape(src['geometry']).simplify(TOLERANCE, preserve_topology=True)
    polys = list(geom.geoms) if geom.geom_type == 'MultiPolygon' else [geom]
    mp = {'type': 'MultiPolygon', 'coordinates': [[rnd(p.exterior.coords)] + [rnd(i.coords) for i in p.interiors] for p in polys]}

    # which outline points face neighbouring land
    _, lc = load(FINE)
    sea = sea_mask(FINE, lc)
    k = rasterize(FINE) > 0.5
    foreign = (~k & ~sea & (lc != 80) & (lc != 0)).astype(np.float32)
    size = int(round(FINE.cells(BORDER_KM) * 2)) | 1
    share = uniform_filter(foreign, size)
    lines = []
    for p in polys:
        for ring in [p.exterior] + list(p.interiors):
            a = np.asarray(ring.coords)
            r = np.clip(np.round(FINE.row(a[:, 1])).astype(int), 0, FINE.ny - 1)
            c = np.clip(np.round(FINE.col(a[:, 0])).astype(int), 0, FINE.nx - 1)
            is_b = share[r, c] >= BORDER_SHARE
            if is_b.all():
                lines.append(a.tolist()); continue
            # a segment is border when both its ends are; start the walk at a coast point
            # so no run wraps past the ring's start (the ring's first and last points are the same)
            s = int(np.argmin(is_b))
            idx = list(range(s, len(a) - 1)) + list(range(0, s + 1))
            run = []
            for i in idx:
                if is_b[i]: run.append(a[i].tolist())
                else:
                    if len(run) >= 2: lines.append(run)
                    run = []
            if len(run) >= 2: lines.append(run)
    lines = [rnd(l) for l in lines if len(l) >= 2]
    props = {k: src['properties'][k] for k in ('source', 'licence', 'fetched') if k in src['properties']}
    fc = {'type': 'FeatureCollection', 'features': [
        {'type': 'Feature', 'properties': {'name': 'Kerala', 'part': 'state', **props,
                                           'simplified': f'{TOLERANCE} degrees (about 110 m), 4 decimals; scripts/tiles/outline.py'},
         'geometry': mp},
        {'type': 'Feature', 'properties': {'name': 'Kerala', 'part': 'land-border',
                                           'note': 'The outline where it runs along neighbouring land; the coast is left out.'},
         'geometry': {'type': 'MultiLineString', 'coordinates': lines}},
    ]}
    os.makedirs(OUT_GEO, exist_ok=True)
    out = os.path.join(OUT_GEO, 'kerala-outline.geojson')
    with open(out, 'w') as f: json.dump(fc, f, separators=(',', ':'))
    npts = sum(len(r) for p in mp['coordinates'] for r in p)
    print(out, f'{os.path.getsize(out) / 1024:.1f} KB', npts, 'points;', len(lines), 'land-border lines',
          sum(len(l) for l in lines), 'points')


if __name__ == '__main__':
    main()
