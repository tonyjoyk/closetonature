"""Build the roaming system's input data. Run: python3 data/build_data.py

Writes, next to this file:
  masks.json  Kerala land mask and forest mask on the state map's pixel grid
              (projector(640, 668, STATE, pad=14) from docs/design/tools/final.py),
              supersampled 2x, run-length encoded.
  parks.json  PARKS and ANIMALS copied from final.py (example data).

Land comes from docs/ideation/geo/kerala.json (the outline the base maps use;
backwater lakes are holes, so roamers stay off them). Forest is classified from
the V1 base map picture itself (kerala-relief-natural-640x668.webp): the build
caches of basemaps/build (dem.npy, lc.npy) are not in the repo, and the forest
green (#5E9A57) separates cleanly from lowland tree green (#BACFA2) by how far
green stands above red and blue. No download needed."""
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'docs', 'design', 'tools'))
import final  # noqa: E402

W, H, PAD, SS = 640, 668, 14, 2
lon0, lon1, lat0, lat1 = final.STATE
_, s = final.projector(W, H, final.STATE, pad=PAD)
ox = (W - (lon1 - lon0) * final.K * s) / 2; oy = (H - (lat1 - lat0) * s) / 2
proj = lambda lon, lat: (ox + (lon - lon0) * final.K * s, oy + (lat1 - lat) * s)

# land: Kerala polygons, holes cut out, a pixel is land when over half covered
g = json.load(open(os.path.join(REPO, 'docs', 'ideation', 'geo', 'kerala.json')))['geometry']
polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
A = 4
im = Image.new('L', (W * SS * A, H * SS * A), 0); dr = ImageDraw.Draw(im)
for p in polys:
    dr.polygon([(x * SS * A, y * SS * A) for x, y in (proj(*q) for q in p[0])], fill=255)
    for h in p[1:]:
        dr.polygon([(x * SS * A, y * SS * A) for x, y in (proj(*q) for q in h)], fill=0)
land = np.asarray(im.resize((W * SS, H * SS), Image.BOX)) > 140

# forest: from the base map's colours
base = Image.open(os.path.join(REPO, 'docs', 'design', 'branding', 'basemaps', 'kerala-relief-natural-640x668.webp')).convert('RGB')
base = base.filter(ImageFilter.GaussianBlur(0.8)).resize((W * SS, H * SS), Image.BILINEAR)
rgb = np.asarray(base).astype(np.float32)
greenness = rgb[..., 1] / np.maximum(1, (rgb[..., 0] + rgb[..., 2]) / 2)
forest = (greenness > 1.38) & land


def rle(a):
    """Run lengths over the flattened mask, starting with a run of zeros."""
    f = a.ravel().astype(np.int8)
    edges = np.flatnonzero(np.diff(f)) + 1
    runs = np.diff(np.concatenate([[0], edges, [f.size]])).tolist()
    return runs if f[0] == 0 else [0] + runs


out = dict(note='Built by data/build_data.py. Grid = projector(640,668,STATE,pad=14) x scale.',
           w=W * SS, h=H * SS, scale=SS, mapW=W, mapH=H, pad=PAD, bounds=list(final.STATE), K=final.K,
           land=rle(land), forest=rle(forest))
json.dump(out, open(os.path.join(HERE, 'masks.json'), 'w'), separators=(',', ':'))
parks = dict(note='Copied from docs/design/tools/final.py by data/build_data.py. Example data.',
             parks=[dict(key=k, name=v[0], lon=v[1], lat=v[2], animals=v[3], top=v[4]) for k, v in final.PARKS.items()],
             animals=[dict(name=a[0], group=a[1], risk=a[2], spot=a[3], parks=a[4]) for a in final.ANIMALS])
json.dump(parks, open(os.path.join(HERE, 'parks.json'), 'w'), indent=1)
print('land %.1f%% of grid, forest %.1f%% of land' % (land.mean() * 100, forest.sum() / land.sum() * 100))
for k, v in final.PARKS.items():
    x, y = proj(v[1], v[2]); xi, yi = int(x * SS), int(y * SS)
    r = 28 * SS; yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; d = xx * xx + yy * yy <= r * r
    sl = (slice(max(0, yi - r), yi + r + 1), slice(max(0, xi - r), xi + r + 1))
    print('%-14s land=%d forest=%d  forest share within 28px %.0f%%' % (k, land[yi, xi], forest[yi, xi], forest[sl].mean() / max(1e-9, land[sl].mean()) * 100))
Image.fromarray((land * 120 + forest * 135).astype(np.uint8)).save(os.environ.get('MASK_PREVIEW', os.path.join(HERE, 'masks-preview.png')))
