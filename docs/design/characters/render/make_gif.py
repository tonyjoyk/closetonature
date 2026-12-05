"""Assemble PNG frames into a looping GIF with one shared palette (Pillow).
usage: make_gif.py <frames_dir> <out.gif> <delay_ms>"""
import sys, os
from PIL import Image

src, out, delay = sys.argv[1], sys.argv[2], int(sys.argv[3])
names = sorted(f for f in os.listdir(src) if f.endswith('.png'))
frames = [Image.open(os.path.join(src, n)).convert('RGB') for n in names]
# one palette for the whole loop, built from a montage of evenly spaced frames
pick = frames[:: max(1, len(frames) // 8)]
w, h = frames[0].size
montage = Image.new('RGB', (w, h * len(pick)))
for i, f in enumerate(pick):
    montage.paste(f, (0, i * h))
pal = montage.quantize(colors=128, method=Image.Quantize.MEDIANCUT)
q = [f.quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG) for f in frames]
os.makedirs(os.path.dirname(out), exist_ok=True)
q[0].save(out, save_all=True, append_images=q[1:], duration=delay, loop=0, optimize=True, disposal=1)
print(f'{os.path.basename(out)}: {len(q)} frames, {w}x{h}, {os.path.getsize(out) / 1e6:.2f} MB')
