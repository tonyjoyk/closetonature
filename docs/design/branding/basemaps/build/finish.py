"""Step 5: hand-drawn PNGs to WebP, and overview.png (all styles with the PARKS pins)."""
import os
from PIL import Image, ImageDraw, ImageFont
from common import BASEMAPS, WORK, SIZES, PARKS, projector, STATE, PAD

STYLES = ['relief-natural', 'relief-muted', 'greenery-flat', 'hand-drawn']


def font(size, bold=False):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''),
              '/System/Library/Fonts/Supplemental/Arial%s.ttf' % (' Bold' if bold else '')]:
        if os.path.exists(f): return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def webp_hand_drawn():
    for W, H in SIZES:
        src = os.path.join(WORK, f'kerala-hand-drawn-{W}x{H}.png')
        out = os.path.join(BASEMAPS, f'kerala-hand-drawn-{W}x{H}.webp')
        Image.open(src).convert('RGB').save(out, 'WEBP', quality=80, method=6)
        print(out, os.path.getsize(out) // 1024, 'KB')


def pins(img, W, H):
    """Park points as in the mockups: black pin tip with a white halo, plus a label."""
    P, _ = projector(W, H, STATE, pad=PAD)
    d = ImageDraw.Draw(img); f = font(10, True)
    for k, (name, lon, lat, *_r) in PARKS.items():
        x, y = P(lon, lat)
        d.ellipse((x - 5, y - 5, x + 5, y + 5), fill='white')
        d.ellipse((x - 3.2, y - 3.2, x + 3.2, y + 3.2), fill='#111')
        d.text((x + 7, y - 6), k, fill='#111', font=f, stroke_width=2, stroke_fill='white')


def overview():
    gap, top = 16, 34
    cols = [(s, W, H) for s in STYLES for W, H in SIZES]
    tw = sum(W for _, W, _ in cols) + gap * (len(cols) + 1)
    sheet = Image.new('RGB', (tw, 668 + top + gap), '#FFFFFF')
    d = ImageDraw.Draw(sheet); x = gap
    for s, W, H in cols:
        im = Image.open(os.path.join(BASEMAPS, f'kerala-{s}-{W}x{H}.webp')).convert('RGB')
        pins(im, W, H)
        sheet.paste(im, (x, top))
        d.rectangle((x - 1, top - 1, x + W, top + H), outline='#111')
        d.text((x, 10), f'{s}  {W}x{H}', fill='#111', font=font(14, True))
        x += W + gap
    out = os.path.join(BASEMAPS, 'overview.png')
    sheet.save(out, optimize=True)
    print(out, sheet.size, os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    webp_hand_drawn(); overview()
