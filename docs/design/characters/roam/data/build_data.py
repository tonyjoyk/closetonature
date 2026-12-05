"""Build the roaming system's input data. Run: python3 data/build_data.py

Writes, next to this file:
  masks.json  land and forest masks on a geographic grid (plain lon/lat raster,
              1/375 degree cells, about 295 m), run-length encoded.
  parks.json  PARKS and ANIMALS copied from docs/design/tools/final.py (example data).

Source: ESA WorldCover 2021 v200 land cover and AWS Terrain Tiles, read through
the base map build (docs/design/branding/basemaps/build/fetch.py and masks.py).
The download (about 25 s, 30 MB) goes to a cache outside the repo
(BASEMAP_CACHE, default ~/.cache/closetonature-basemap).

  land    not open sea and not a wide water body (lakes and backwaters about
          1 km across or more; narrow rivers stay land).
  forest  WorldCover tree cover in the hills (masks.forest_weight), as the V1
          base map draws it.

Both masks are clipped to Kerala with data/kerala-outline-naturalearth.geojson
(Natural Earth 1:10m Admin 1, public domain, about 1 to 2 km coarse; the coast
itself comes from WorldCover). The outline in docs/ideation/geo (GADM) cannot
be redistributed, so it is not used. Pass --outline file.geojson to use the
open boundary chosen for the app instead, or --no-outline for no clipping."""
import os, sys, json, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..', '..'))
BUILD = os.path.join(REPO, 'docs', 'design', 'branding', 'basemaps', 'build')
CACHE = os.environ.setdefault('BASEMAP_CACHE', os.path.expanduser('~/.cache/closetonature-basemap'))
os.environ.setdefault('BASEMAP_WORK', os.path.join(CACHE, 'work'))
os.makedirs(CACHE, exist_ok=True)
if not os.path.exists(os.path.join(CACHE, 'lc.npy')) or not os.path.exists(os.path.join(CACHE, 'dem.npy')):
    subprocess.check_call([sys.executable, os.path.join(BUILD, 'fetch.py')], cwd=BUILD)
sys.path.insert(0, BUILD)
import common, masks, final  # noqa: E402
from scipy.ndimage import binary_opening  # noqa: E402

dem, lc = masks.load()
sea = masks.sea_mask(lc)
water = (lc == 80) | (lc == 0)
wide = binary_opening(water, structure=np.ones((3, 3), bool))       # water at least 3 cells (about 900 m) across
land = ~sea & ~wide
forest = (lc == 10) & (masks.forest_weight(dem, lc) > 0.5) & land

# crop to Kerala's bounding box plus a margin
W_, E_, S_, N_ = 74.6, 77.7, 7.9, 13.0
RES = common.RES
c0 = int(round((W_ - common.LON_MIN) / RES)); c1 = int(round((E_ - common.LON_MIN) / RES))
r0 = int(round((common.LAT_MAX - N_) / RES)); r1 = int(round((common.LAT_MAX - S_) / RES))
land, forest = land[r0:r1, c0:c1], forest[r0:r1, c0:c1]
west = common.LON_MIN + c0 * RES; north = common.LAT_MAX - r0 * RES
h, w = land.shape
clipped = False
outline = sys.argv[sys.argv.index('--outline') + 1] if '--outline' in sys.argv else os.path.join(HERE, 'kerala-outline-naturalearth.geojson')
if '--no-outline' not in sys.argv:
    from PIL import Image, ImageDraw
    g = json.load(open(outline))
    geoms = [f['geometry'] for f in g['features']] if g.get('type') == 'FeatureCollection' else [g.get('geometry', g)]
    im = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(im)
    for geom in geoms:
        for poly in (geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]):
            for k, ring in enumerate(poly):
                dr.polygon([((x - west) / RES, (north - y) / RES) for x, y in ring], fill=0 if k else 255)
    inside = np.asarray(im) > 0
    land &= inside; forest &= inside; clipped = os.path.basename(outline)


def rle(a):
    """Run lengths over the flattened mask, starting with a run of zeros."""
    f = a.ravel().astype(np.int8)
    edges = np.flatnonzero(np.diff(f)) + 1
    runs = np.diff(np.concatenate([[0], edges, [f.size]])).tolist()
    return runs if f[0] == 0 else [0] + runs


out = dict(note='Built by data/build_data.py from ESA WorldCover 2021 v200 (CC BY 4.0) and AWS Terrain Tiles. '
                'Cell (col, row) covers lon west + col*res .. +res, lat north - row*res .. -res.',
           west=west, north=north, res=RES, w=w, h=h, clippedToKerala=clipped, land=rle(land), forest=rle(forest))
json.dump(out, open(os.path.join(HERE, 'masks.json'), 'w'), separators=(',', ':'))
parks = dict(note='Copied from docs/design/tools/final.py by data/build_data.py. Example data.',
             parks=[dict(key=k, name=v[0], lon=v[1], lat=v[2], animals=v[3], top=v[4]) for k, v in final.PARKS.items()],
             animals=[dict(name=a[0], group=a[1], risk=a[2], spot=a[3], parks=a[4]) for a in final.ANIMALS])
json.dump(parks, open(os.path.join(HERE, 'parks.json'), 'w'), indent=1)
print('grid %d x %d, west %.4f north %.4f; land %.1f%%, forest %.1f%% of land' % (w, h, west, north, land.mean() * 100, forest.sum() / land.sum() * 100))
for k, v in final.PARKS.items():
    c = int((v[1] - west) / RES); r = int((north - v[2]) / RES)
    print('  %-14s land=%d forest=%d' % (k, land[r, c], forest[r, c]))
if os.environ.get('MASK_PREVIEW'):
    from PIL import Image
    Image.fromarray((land * 120 + forest * 135).astype(np.uint8)).save(os.environ['MASK_PREVIEW'])
