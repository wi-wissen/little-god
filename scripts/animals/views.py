"""Cuts the views of the small animals from the drawn sheet. Units: height of the side view = 100, ground = 0, side view counted from its left edge."""
import numpy as np
from PIL import Image, ImageDraw

ROWS = [(0, 296), (297, 592), (592, 870), (868, 1128), (1128, 1380), (1380, 1614), (1615, 1828), (1828, 2048)]
TOP, LOW = [0, 286, 535, 794, 1055, 1378, 1650, 1870, 2048], [0, 255, 525, 767, 1055, 1315, 1595, 1795, 2048]
NAMES = [['sheep', 'goat', 'donkey', 'pig', 'cow', 'horse', 'deer', 'rabbit'], ['hen', 'rooster', 'cat', 'dog', 'gull', 'stork', 'pigeon', 'turtle']]
SHEET = np.asarray(Image.open('raw/tiere/set-animals.webp').convert('RGB')).astype(np.float32)


def view(name, which):
    """which: 0 right, 1 front, 2 back, 3 evil. Returns colours, alpha and the box of the drawing."""
    half = 0 if name in NAMES[0] else 1
    col, bounds = NAMES[half].index(name), [TOP, LOW][half]
    y0, y1 = ROWS[half * 4 + which]
    a = SHEET[y0:y1, bounds[col]:bounds[col + 1]]
    bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[:, :4].reshape(-1, 3)]), 0)
    d = np.abs(a - bg).sum(2)
    alpha = np.clip((d - 18) / 30, 0, 1)
    # Bright spots inside belong to the animal: only what is connected with the border is background
    m = Image.fromarray(np.pad((alpha > 0.5).astype('uint8') * 255, 1)).copy(); ImageDraw.floodfill(m, (0, 0), 128)
    # but the gaps between the legs, which the shadow on the ground closes, stay open
    for y in range(6, m.height - 1, 6):
        for x in range(3, m.width - 1, 6):
            if m.getpixel((x, y)) != 0: continue
            ImageDraw.floodfill(m, (x, y), 64)
            hole = np.asarray(m) == 64
            m = Image.fromarray(np.where(hole, 128 if hole.sum() > (0.0025 if y > a.shape[0] * 0.6 else 0.012) * a.shape[0] * a.shape[1] else 200, np.asarray(m)).astype('uint8')).copy()
    m = np.asarray(m)[1:-1, 1:-1]
    alpha = np.maximum(alpha, ((m == 0) | (m == 200)) * 1.0)
    # and the shadow itself, grey as the sheet, does not count
    v, u = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    alpha = np.where((v > a.shape[0] * 0.84) & (a.max(2) - a.min(2) < 9) & (a.mean(2) > 105), 0, alpha)
    solid = alpha > 0.5
    rows, cols = np.where(solid.sum(1) > 2)[0], np.where(solid.sum(0) > 2)[0]
    return a, alpha, (cols[0], rows[0], cols[-1] + 1, rows[-1] + 1)
