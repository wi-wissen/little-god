"""Enlarged part of a drawing with a grid for measuring: python3 -I scripts/people/grid.py <drawing> <x> <y> <w> <h> <zoom> <out.png> [step]
<drawing>: file name in scripts/drawings/menschen without .webp. Numbers are points relative to `from` when X0,Y0 is given as FROM=1024,0 in front."""
import os
import sys

from PIL import Image, ImageDraw

file, x, y, w, h, z, out = sys.argv[1], *map(int, sys.argv[2:7]), sys.argv[7]; step = int(sys.argv[8]) if len(sys.argv) > 8 else 10
fx, fy = map(int, os.environ.get('FROM', '0,0').split(','))
im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'../../scripts/drawings/menschen/{file}.webp')).convert('RGB').crop((x + fx, y + fy, x + fx + w, y + fy + h)).resize((w * z, h * z), 3)
d = ImageDraw.Draw(im, 'RGBA')
for a in range((x + step - 1) // step * step, x + w, step):
    big = a % (step * 5) == 0; d.line([((a - x) * z, 0), ((a - x) * z, h * z)], fill=(0, 0, 0, 170 if big else 70))
    if big or step * z > 60: d.text(((a - x) * z + 2, 1), str(a), fill=(200, 0, 0)); d.text(((a - x) * z + 2, h * z // 2), str(a), fill=(200, 0, 0))
for a in range((y + step - 1) // step * step, y + h, step):
    big = a % (step * 5) == 0; d.line([(0, (a - y) * z), (w * z, (a - y) * z)], fill=(0, 0, 0, 170 if big else 70))
    if big or step * z > 60: d.text((1, (a - y) * z + 1), str(a), fill=(0, 0, 220)); d.text((w * z // 2, (a - y) * z + 1), str(a), fill=(0, 0, 220))
im.save(out)
