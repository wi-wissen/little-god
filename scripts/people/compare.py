"""One compact picture of a soldier: python3 -I scripts/people/compare.py <name>  →  shots/people/<name>-compare.png
Above the drawing (front, side, back, cold front), below the finished person warm and cold, each with the head from near. Needs body, body 0 and, with NEAR=<height of the head>/0.35/0.6, dress and dress 0 of shot.mjs (show.sh takes them all)."""
import os
import sys

from PIL import Image

name = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); at = f'{here}/../../shots/people/{name}'; get = lambda k: Image.open(f'{at}-{k}.png').convert('RGB')
H = 760; fit = lambda p: p.resize((p.width * H // p.height, H), Image.LANCZOS); a, b = get('body'), get('body-0'); h, w = a.height // 3, a.width // 3; rows = []
cold = Image.open(f'{here}/work/{name}-body.png').convert('RGB').crop((1680, 40, 2240, 1160))
for body, top, last in ((a, 0, cold), (a, h, get('dress')), (b, h, get('dress-0'))): rows.append([fit(body.crop((i * w, top, (i + 1) * w, top + h))) for i in range(3)] + [fit(last.crop((0, 0, min(last.width, last.height * 7 // 8 if last is not cold else last.width), last.height)))])
W = max(sum(p.width for p in r) for r in rows); out = Image.new('RGB', (W, 3 * H), rows[0][3].getpixel((2, 2)))
for j, r in enumerate(rows):
    x = 0
    for p in r: out.paste(p, (x, j * H)); x += p.width
out.save(f'{at}-compare.png'); print(f'{at}-compare.png', out.size)
