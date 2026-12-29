"""Cuts one soldier out of set-soldiers.webp into a body sheet like those of the others: python3 -I scripts/people/cut-soldiers.py [name]
Writes work/<name>-body.png: front, right side, back and the cold front in cells of 560 x 1180 points, all enlarged to one height (the rows of the set are drawn at different scales) on the ground line 1150."""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); ROWS = [(0, 585), (585, 1088), (1088, 1550), (1550, 2048)]; CELL, TALL, FLOOR = 560, 1180, 1150
NAMES = [f'soldier-{p}-{w}' for p in ('lindra', 'fjell', 'seidin', 'ash') for w in ('sword', 'bow')]
HIGH = {}  # height of a figure in points where hair or feathers differ between the rows: name -> [front, side, back, cold]; else 1080 for all


def figures(a, y0, y1):
    """The eight figures of a row as [x0, x1, top, bottom], parted at the empty columns between them."""
    m = np.abs(a[y0:y1].astype(int) - np.median(a[y0:y0 + 8].reshape(-1, 3), 0)).max(-1) > 22; c = m.sum(0) > 2; out, start = [], None
    for x, on in enumerate([*c, False]):
        if on and start is None: start = x
        if not on and start is not None:
            if x - start > 60: r = np.where(m[:, start:x].sum(1) > 2)[0]; out.append([start, x, y0 + r[0], y0 + r[-1] + 1])
            start = None
    return out


if __name__ == '__main__':
    im = Image.open(f'{HERE}/../../scripts/drawings/menschen/set-soldiers.webp').convert('RGB'); a = np.array(im); rows = [figures(a, *r) for r in ROWS]; os.makedirs(f'{HERE}/work', exist_ok=True)
    for i, name in enumerate(NAMES):
        if sys.argv[1:] and name not in sys.argv[1:]: continue
        out = Image.new('RGB', (4 * CELL, TALL), tuple(int(v) for v in np.median(a[:8].reshape(-1, 3), 0)))
        for j, r in enumerate(rows):
            assert len(r) == 8, r
            x0, x1, y0, y1 = r[i]; k = HIGH.get(name, [1080] * 4)[j] / (y1 - y0); c = im.crop((x0 - 3, y0 - 3, x1 + 3, min(2048, y1 + 3))); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 40, 1)); out.paste(c, (j * CELL + (CELL - c.width) // 2, FLOOR - round((y1 - y0 + 3) * k)))
        out.save(f'{HERE}/work/{name}-body.png'); print(name, [r[i] for r in rows])
