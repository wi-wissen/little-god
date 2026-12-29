"""Enlarged piece of a drawing with a grid of original pixels, for measuring.
python3 -I scripts/creatures/grid.py <drawing without folder and ending> x y width height zoom out.png [step]"""
import sys
from PIL import Image, ImageDraw
n, x, y, w, h, k, out = sys.argv[1], *map(int, sys.argv[2:7]), sys.argv[7]; step = int(sys.argv[8]) if len(sys.argv) > 8 else 20
im = Image.open(f'scripts/drawings/tiere/{n}.webp').convert('RGB').crop((x, y, x + w, y + h)).resize((w * k, h * k), 3); d = ImageDraw.Draw(im, 'RGBA')
for v in range(-(-x // step) * step, x + w, step):
    big = v % (step * 5) == 0; d.line([((v - x) * k, 0), ((v - x) * k, h * k)], fill=(0, 0, 255, 170 if big else 60)); d.text(((v - x) * k + 2, 0), str(v), fill=(0, 0, 160))
for v in range(-(-y // step) * step, y + h, step):
    big = v % (step * 5) == 0; d.line([(0, (v - y) * k), (w * k, (v - y) * k)], fill=(255, 0, 0, 170 if big else 60)); d.text((0, (v - y) * k + 1), str(v), fill=(160, 0, 0))
im.save(out)
