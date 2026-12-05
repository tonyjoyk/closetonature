"""Assemble PNG frames into a looping GIF. Usage: gif.py <frames dir> <out.gif> <fps>"""
import sys, glob, os
from PIL import Image

src, out, fps = sys.argv[1], sys.argv[2], float(sys.argv[3])
files = sorted(glob.glob(os.path.join(src, "*.png")))
frames = [Image.open(f).convert("RGB") for f in files]
# one palette for every frame, so flat areas stay identical and compress well
strip = Image.new("RGB", (frames[0].width, frames[0].height * min(8, len(frames))))
step = max(1, len(frames) // 8)
for i, f in enumerate(frames[::step][:8]):
    strip.paste(f, (0, i * f.height))
pal = strip.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
q[0].save(out, save_all=True, append_images=q[1:], duration=round(1000 / fps), loop=0, optimize=False, disposal=1)
if len(sys.argv) > 4:  # optional contact sheet of every nth frame, for checking by eye
    n = int(sys.argv[4]); pick = frames[::n]; cols = 6
    sheet = Image.new("RGB", (frames[0].width * cols, frames[0].height * ((len(pick) + cols - 1) // cols)), "white")
    for i, f in enumerate(pick):
        sheet.paste(f, ((i % cols) * f.width, (i // cols) * f.height))
    sheet.save(out.replace(".gif", "-frames.png"))
print(f"wrote {out}: {len(q)} frames, {os.path.getsize(out) / 1e6:.2f} MB")
