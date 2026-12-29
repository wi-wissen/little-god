"""Body sheet of the boy, put together from finished drawings: arms, sleeves and boots of Mira with 9, breeches of Bero (his knees are patched), her linen dress as a blue tunic whose
embroidered border has moved up to the shorter hem. python3 -I scripts/people/cut-boy.py  (after cut.py mira-9 and cut.py bero) → work/boy-body.png"""
import os

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); W = f'{HERE}/work'; CELL = 270
mira, bero = (np.array(Image.open(f'{W}/{n}-body.png').convert('RGB')).astype('f4') / 255 for n in ('mira-9', 'bero')); out = mira.copy(); LUM = np.array([.35, .5, .15], 'f4')
step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def look(a, x, y):
    x, y = np.clip(x, 0, a.shape[1] - 1.01), np.clip(y, 0, a.shape[0] - 1.01); i, j = y.astype(int), x.astype(int); f, g = (y - i)[..., None], (x - j)[..., None]; return (a[i, j] * (1 - g) + a[i, j + 1] * g) * (1 - f) + (a[i + 1, j] * (1 - g) + a[i + 1, j + 1] * g) * f


def dyed(c, scarf=False):
    """Linen → blue wool, red thread → ochre."""
    l = c @ LUM; red = step(.02, .10, (c[..., 0] - c[..., 1]) - .24 * c[..., 0]); red = np.array(Image.fromarray((red * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.5))).astype('f4') / 255
    if scarf: return np.where(red[..., None] > .3, c, dyed(c))
    return np.array([.26, .36, .435], 'f4') * ((l / .68) ** 1.5)[..., None] * (1 - red[..., None]) + np.array([.86, .62, .28], 'f4') * red[..., None] * (.55 + .8 * l[..., None])


# middle of the legs: hers and his in the three views; legs = rows 432 .. 562 out of his 407 .. 544; border = her rows 448 .. 487 on 396 .. 434
FROM = {0: (135, 137), 1: (400, 397), 2: (675, 675)}
for i, (to, his) in FROM.items():
    y, x = np.mgrid[300:566, i * CELL:(i + 1) * CELL].astype('f4'); q = out[300:566, i * CELL:(i + 1) * CELL]; low = y > 434
    legs = look(bero, his + (x - to) / .8, 407 + (y - 432) * 137 / 130); q[low] = legs[low]
    line = (y > 396) & (y <= 434); q[line] = look(mira, to + 5 * (i == 1) + (x - to - 5 * (i == 1)) * 1.38, 448 + (y - 396) * 39 / 38)[line]
for x0, x1, y0, y1 in ((99, 174, 262, 340), (70, 200, 340, 435), (430, 480, 262, 340), (345, 480, 340, 435), (641, 713, 262, 340), (610, 740, 340, 435)):  # cloth of the tunic between and below the sleeves
    q = out[y0:y1, x0:x1]; near = np.abs(q - out[8:12, 40:44].mean((0, 1))).max(-1, keepdims=True) > .10; q[:] = np.where(near, dyed(q, y1 < 341), q)
Image.fromarray((np.clip(out, 0, 1) * 255).astype('u1')).save(f'{W}/boy-body.png')
