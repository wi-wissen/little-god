"""Cuts one person out of the two large sets (set-people-heads/-bodies.webp) into sheets like those of the others: python3 -I scripts/people/cut.py <name>
Writes work/<name>-head.png (2 x 2 quarters of 1024 x 1010, enlarged) and work/<name>-body.png (front, right, back on one ground line). Add a person = one line in SET."""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); DRAWN = f'{HERE}/../../scripts/drawings/menschen/set-people-'; SCALE = 3.4; ROWS = [(0, 512), (520, 1014), (1020, 1527), (1530, 2013)]; FLOOR = 655; CELL = 270
# head: columns [from, to] and top of the cut in the rows front, three-quarter, right, back; body: columns and ground line in the rows front, right, back; level: heights of the side (1) or back view (2) and where they lie in front; roll: degrees and middle by which a head picture is turned; lend: [x0, y0, x1, y1, x, y] a part one view does not show, taken from another one (only its red wool); high: enlarged height of a head cut (800, up to 1010)
SET = {
    'mira-9': {'head': [(18, 270, 122), (24, 271, 618), (18, 253, 1119), (24, 272, 1632)], 'body': [(22, 243, 664), (58, 208, 1327), (22, 244, 2016)], 'level': {1: [[106, 111], [165, 170], [208, 218], [322, 333], [473, 487], [593, 593], [665, 665]], 2: [[95, 111], [207, 222], [262, 273], [322, 333], [400, 405], [452, 455], [486, 487], [655, 655], [665, 665]]}},
    'mira-13': {'head': [(271, 520, 92), (271, 520, 578), (268, 512, 1084), (274, 520, 1594)], 'body': [(273, 496, 664), (306, 468, 1327), (273, 498, 2016)], 'lend': [(358, 206, 396, 310, 678, 206)]},
    'mira-18': {'head': [(522, 770, 82), (523, 769, 566), (521, 766, 1066), (527, 768, 1586)], 'body': [(520, 761, 664), (559, 714, 1327), (519, 760, 2016)]},
    'oda': {'head': [(1026, 1277, 122), (1026, 1286, 612), (1026, 1286, 1122), (1026, 1277, 1632)], 'body': [(1027, 1277, 664), (1027, 1277, 1327), (1027, 1277, 2015)], 'roll': {0: [-3.9, 480, 398], 1: [-3.9, 610, 410]}},
    'bero': {'head': [(1284, 1512, 72), (1292, 1508, 570), (1274, 1504, 1072), (1278, 1504, 1582)], 'body': [(1283, 1533, 662), (1283, 1533, 1325), (1283, 1533, 2016)], 'level': {1: [[21, 10], [65, 58], [118, 113], [255, 261], [538, 538], [655, 655]], 2: [[7, 10], [105, 114], [257, 261], [540, 538], [655, 655]]}},
    'ash-quarryman': {'head': [(1531, 1790, 62), (1531, 1790, 565), (1531, 1790, 1066), (1531, 1790, 1575)], 'body': [(1538, 1790, 663), (1538, 1790, 1327), (1538, 1790, 2016)], 'level': {1: [[20, 20], [76, 70], [128, 127], [278, 285], [513, 522], [536, 542], [655, 655]], 2: [[9, 20], [279, 285], [521, 522], [541, 542], [655, 655]]}},
    'ash-stargazer': {'head': [(1790, 2047, 82), (1790, 2047, 586), (1790, 2047, 1083), (1790, 2047, 1592)], 'body': [(1819, 2042, 664), (1836, 2024, 1328), (1816, 2028, 2016)], 'high': 945},
}


def piece(im, x0, x1, y0, h, w):
    """Columns x0 .. x1 in the middle of a plain field w x h."""
    g = tuple(np.median(np.array(im.crop((x0, y0, x0 + 6, y0 + 40))).reshape(-1, 3), 0).astype(int)); o = Image.new('RGB', (w, h), g); o.paste(im.crop((x0, y0, x1, min(im.height, y0 + h))), ((w - x1 + x0) // 2, 0)); return o


# soldiers without sheets of their own, from set-soldiers.webp: middle, ground line and enlargement of front, right and back view (they are not drawn equally tall) -> <name>-body.png, three cells of 480 x 1200, ground at 1160; the head comes from a finished person
SOLDIERS = {'soldier-lindra-bow': [(422, 577, 2), (433, 1081, 2.26), (419, 1539, 2.476)]}


def soldier(name):
    im = Image.open(f'{HERE}/../../scripts/drawings/menschen/set-soldiers.webp').convert('RGB'); out = Image.new('RGB', (1440, 1200))
    for i, (x, y, s) in enumerate(SOLDIERS[name]): out.paste(im.transform((480, 1200), Image.AFFINE, (1 / s, 0, x - 240 / s, 0, 1 / s, y - 1160 / s), Image.BICUBIC, fillcolor=im.getpixel((x - 60, max(0, y - 520)))).filter(ImageFilter.UnsharpMask(2, 50, 1)), (i * 480, 0))
    out.save(f'{HERE}/work/{name}-body.png')


if __name__ == '__main__':
    name = sys.argv[1]; os.makedirs(f'{HERE}/work', exist_ok=True)
    if name in SOLDIERS: soldier(name); sys.exit()
    S = SET[name]; heads, bodies = (Image.open(f'{DRAWN}{k}.webp').convert('RGB') for k in ('heads', 'bodies')); w, high = round(900 / SCALE), S.get('high', 800); h = round(high / SCALE)
    out = Image.new('RGB', (2048, 2020), (210, 204, 205))
    for i, (x0, x1, y0) in enumerate(S['head']): out.paste(piece(heads, x0, x1, y0, h, w).resize((900, high), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.4, 28, 1)), (i % 2 * 1024, i // 2 * 1010))
    for i, (deg, x, y) in S.get('roll', {}).items():  # a head drawn askew is turned upright around the middle of its eyes
        o = (i % 2 * 1024, i // 2 * 1010); q = out.crop((*o, o[0] + 900, o[1] + high)); out.paste(q.rotate(deg, Image.BICUBIC, center=(x, y), fillcolor=q.getpixel((3, 3))), o)
    out.save(f'{HERE}/work/{name}-head.png'); row = Image.new('RGB', (3 * CELL, FLOOR + 20), (210, 204, 205))
    for i, (x0, x1, y) in enumerate(S['body']): row.paste(piece(bodies, x0, x1, max(0, y - FLOOR), FLOOR + 10, CELL), (i * CELL, max(0, FLOOR - y)))
    for i, l in S.get('level', {}).items():  # the views are not drawn equally tall: their rows are laid on the heights of the front view
        a = np.array(row); m = a[:, i * CELL:(i + 1) * CELL].astype('f4'); y = np.interp(np.arange(len(a)), *np.array(l, float).T[::-1]); j = np.minimum(y.astype(int), len(a) - 2); f = (y - j)[:, None, None]; a[:, i * CELL:(i + 1) * CELL] = m[j] * (1 - f) + m[j + 1] * f; row = Image.fromarray(a)
    for x0, y0, x1, y1, x, y in S.get('lend', []): c = row.crop((x0, y0, x1, y1)); a = np.array(c).astype('f4'); row.paste(c, (x, y), Image.fromarray(((a[..., 0] - a[..., 2] > 34) & (a[..., 0] - a[..., 1] > 34)).astype('u1') * 255).filter(ImageFilter.GaussianBlur(.6)))
    row.save(f'{HERE}/work/{name}-body.png')
