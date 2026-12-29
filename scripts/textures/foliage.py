"""Leaves, twigs and blossoms with a cut-out shape for the plants at the buildings.

Run:  python3 scripts/textures/foliage.py        (needs numpy and pillow, a few seconds; writes public/textures/foliage/good.webp and evil.webp)

The leaves are cut out of the crown in the two sheets of the land (land_good.webp, land_evil.webp) and laid into twigs; blossoms and
stems are drawn here. Good and evil have the same leaves in the same places; on the evil side it has rained for weeks:
some leaves are gone, some rusty, stems are bare and thorny, petals hang wilted.
Cells of 256 px, five by four, named in CELLS of src/render/models/buildings/plants.js.
"""
import functools
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'public', 'textures', 'foliage')
PX, UP = 256, 3  # size of a cell, everything is drawn this much larger
S = PX * UP
rng = np.random.default_rng(5)
rain = np.random.default_rng(7)  # what the weather did, apart from the places of the leaves


@functools.cache
def crowns():
    """The leaves of a crown from the good and the evil sheet, 512 px."""
    return [Image.open(os.path.join(HERE, f'land_{k}.webp')).convert('RGB').crop((1024, 1536, 1536, 2048)) for k in ('good', 'evil')]


# Outlines of leaves that lie on top, in sixths of a pixel from the corner (x, y) of the crown: base first, the tip has the number given
LEAVES = [
    (256, 0, 6, [(325, 905), (285, 950), (250, 1000), (247, 1060), (270, 1120), (310, 1175), (350, 1222), (375, 1175), (410, 1120), (427, 1050), (415, 980), (380, 935)]),
    (256, 0, 6, [(985, 1180), (1020, 1125), (1080, 1098), (1150, 1095), (1210, 1120), (1250, 1165), (1288, 1222), (1220, 1228), (1150, 1248), (1070, 1240), (1010, 1215)]),
    (256, 0, 5, [(530, 410), (480, 430), (460, 485), (480, 550), (520, 600), (548, 637), (570, 590), (605, 545), (618, 490), (600, 430), (565, 405)]),
    (256, 0, 5, [(715, 675), (665, 705), (632, 765), (635, 830), (660, 890), (703, 960), (735, 920), (790, 860), (808, 795), (795, 730), (760, 690)]),
    (256, 0, 5, [(640, 1040), (570, 1045), (510, 1095), (492, 1165), (505, 1230), (537, 1298), (580, 1255), (640, 1205), (675, 1140), (677, 1075)]),
    (256, 0, 5, [(1245, 812), (1265, 740), (1245, 655), (1195, 595), (1130, 570), (1022, 550), (1045, 650), (1080, 725), (1140, 785), (1200, 805)]),
    (256, 0, 5, [(912, 1205), (860, 1220), (828, 1270), (830, 1340), (860, 1395), (890, 1438), (915, 1390), (960, 1335), (977, 1270), (960, 1220)]),
    (256, 256, 5, [(780, 925), (730, 945), (708, 1010), (715, 1075), (750, 1140), (793, 1203), (825, 1150), (865, 1105), (880, 1030), (860, 960), (820, 930)]),
    (256, 256, 5, [(1125, 1040), (1160, 980), (1230, 962), (1310, 980), (1365, 1030), (1420, 1103), (1350, 1115), (1290, 1127), (1210, 1112), (1150, 1080)]),
    (256, 256, 5, [(1135, 1160), (1200, 1170), (1280, 1210), (1335, 1285), (1350, 1370), (1345, 1455), (1280, 1415), (1200, 1360), (1145, 1280), (1128, 1215)]),
    (0, 256, 5, [(912, 515), (932, 450), (920, 380), (880, 325), (820, 290), (752, 275), (755, 350), (785, 425), (830, 475), (880, 500)]),
    (0, 256, 5, [(350, 1230), (310, 1275), (302, 1340), (330, 1410), (390, 1475), (462, 1530), (470, 1470), (490, 1400), (480, 1320), (440, 1260), (395, 1232)]),
    (0, 0, 5, [(362, 610), (362, 520), (335, 450), (285, 410), (215, 395), (95, 392), (130, 490), (165, 550), (220, 595), (290, 622)]),
]
LW, LH = 330, 400  # a cut leaf: base at (LW / 2, LH - 30), tip at (LW / 2, 30)


def rounded(p, n=8):
    """Closed curve through the points; base and tip stay sharp enough."""
    out = []
    for i in range(len(p)):
        a, b, c, d = [np.array(p[(i + k) % len(p)], float) for k in (-1, 0, 1, 2)]
        for j in range(n):
            t = j / n
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


@functools.cache
def cut(n):
    """Leaf n as (good, evil), mask."""
    x0, y0, tip, pts = LEAVES[n]
    pts = [(x0 + x / 6, y0 + y / 6) for x, y in pts]
    b, t = np.array(pts[0]), np.array(pts[tip])
    up = (t - b) / (LH - 60)                      # sheet pixels per pixel of the cut leaf, along the rib
    side = np.array([-up[1], up[0]])
    # pixel (px, py) of the leaf lies at b + side * (px - LW / 2) + up * (LH - 30 - py)
    m = (side[0], -up[0], b[0] - side[0] * LW / 2 + up[0] * (LH - 30), side[1], -up[1], b[1] - side[1] * LW / 2 + up[1] * (LH - 30))
    mask = Image.new('L', (512 * 4, 512 * 4), 0)
    ImageDraw.Draw(mask).polygon([(x * 4, y * 4) for x, y in rounded(pts)], fill=255)
    mask = mask.transform((LW, LH), Image.AFFINE, tuple(v * 4 for v in m), Image.BICUBIC).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(.8))
    return [s.transform((LW, LH), Image.AFFINE, m, Image.BICUBIC) for s in crowns()], mask


def withered(leaf, mask, stays):
    """Evil twin of a leaf: soaked olive, spotted, or rusty and torn; some have fallen."""
    kind = rain.random()
    if kind < .14 and not stays:
        return Image.new('RGBA', leaf.size, (0, 0, 0, 0))
    a = np.asarray(leaf).astype(np.float32) / 255
    y, x = np.mgrid[0:LH, 0:LW].astype(np.float32)
    p = rain.uniform(0, 6.3, 6)
    cloud = .5 + .25 * np.sin(x / 31 + p[0]) * np.sin(y / 37 + p[1]) + .25 * np.sin(x / 13 + y / 21 + p[2]) * np.sin(y / 15 - x / 24 + p[3])
    rib = np.abs(x - LW / 2) / (LW / 2)
    rust = np.clip((cloud - (.15 if kind < .30 else .74) + .30 * rib) * 3.4, 0, 1)[..., None]
    light = a @ np.array([.3, .6, .1], np.float32)
    a = a * (1 - rust) * 1.05 + rust * (light[..., None] * np.array([1.5, .96, .52], np.float32) + .02)
    m = np.asarray(mask).astype(np.float32)
    if kind < .30:  # eaten rim
        m = m * np.clip((1.12 - rib * (.75 + .6 * cloud)) * 9, 0, 1)
    return Image.fromarray(np.dstack([np.clip(a, 0, 1) * 255, m]).astype(np.uint8), 'RGBA')


def inner(v):
    return .05 + .9 * v  # nothing touches the neighbouring cell


class Cell:
    """A good and an evil picture that get the same things in the same places. x, y in 0 … 1, y points up."""

    def __init__(self):
        self.im = [Image.new('RGBA', (S, S), (0, 0, 0, 0)) for _ in range(2)]

    def paste(self, sprites, x, y, angle, length, light=1., wide=1., shadow=.45):
        """sprites: (good, evil) RGBA with the foot at the bottom middle, 30 px above the edge. angle: 0 up, positive to the right, in radians"""
        for im, s in zip(self.im, sprites):
            w, h = s.size
            k = .9 * length * S / (h - 60)
            ca, sa = math.cos(angle), math.sin(angle)
            fx, fy = inner(x) * S, (1 - inner(y)) * S
            # canvas pixel → sprite pixel
            m = (ca / k / wide, sa / k / wide, w / 2 - (fx * ca + fy * sa) / k / wide, -sa / k, ca / k, h - 30 - (-fx * sa + fy * ca) / k)
            layer = s.transform((S, S), Image.AFFINE, m, Image.BICUBIC)
            a = layer.getchannel('A')
            if shadow:  # what lies below gets a little darker at the rim
                soft = a.filter(ImageFilter.GaussianBlur(S * .012)).point(lambda v: int(v * shadow))
                dark = Image.new('RGBA', (S, S), (4, 10, 4, 255))
                old = im.getchannel('A')
                im.paste(Image.composite(dark, im, soft), (0, 0))
                im.putalpha(old)
            if light != 1:
                layer = Image.merge('RGBA', [c.point(lambda v: min(255, int(v * light))) for c in layer.split()[:3]] + [a])
            im.alpha_composite(layer)

    def leaf(self, x, y, angle, length, light=1., wide=1., n=None):
        (g, e), mask = cut(int(rng.integers(len(LEAVES))) if n is None else n)
        self.paste([Image.merge('RGBA', [*g.split(), mask]), withered(e, mask, n is not None)], x, y, angle, length, light, wide)

    def stem(self, pts, w0, w1, good=(104, 74, 44), evil=(70, 55, 41), thorns=0):
        for kind, im in enumerate(self.im):
            d = ImageDraw.Draw(im)
            curve = [inner(p) for p in rounded_open(pts)]
            for i in range(len(curve) - 1):
                a, b = curve[i], curve[i + 1]
                w = (w0 + (w1 - w0) * i / len(curve)) * S
                n = np.array([-(b - a)[1], (b - a)[0]])
                n = n / (np.hypot(*n) + 1e-9)
                for s, tone in ((-1, .72), (0, 1.), (1, 1.28)):  # round: dark below, light above
                    c = (a + b) / 2 + n * s * w / S * .28
                    r = w * (.5 if s == 0 else .3)
                    col = tuple(min(255, int(v * tone)) for v in (evil if kind else good))
                    d.ellipse((c[0] * S - r, (1 - c[1]) * S - r, c[0] * S + r, (1 - c[1]) * S + r), fill=(*col, 255))
            if kind and thorns:
                for j in range(thorns):
                    i = int((j + .7) / thorns * (len(curve) - 2))
                    a, b = curve[i], curve[i + 1]
                    t = (b - a) / (np.hypot(*(b - a)) + 1e-9)
                    n = np.array([-t[1], t[0]]) * (1 if j % 2 else -1)
                    l, q = .085 * (.7 + .5 * rng.random()), .011
                    tip = a + (n * .85 + t * .5) * l
                    p = [a + t * q, tip, a - t * q]
                    d.polygon([(v[0] * S, (1 - v[1]) * S) for v in p], fill=(108, 88, 64, 255))
                    d.line([(v[0] * S, (1 - v[1]) * S) for v in (a, tip)], fill=(158, 138, 106, 255), width=max(1, UP - 1))


def rounded_open(p, n=26):
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = [np.array(p[min(len(p) - 1, max(0, i + k))], float) for k in (-1, 0, 1, 2)]
        for j in range(n):
            t = j / n
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [np.array(p[-1], float)]


@functools.cache
def petal(kind='round', tone=1.):
    """One petal, nearly white so that the model gives the colour; its evil twin is wilted: narrow, crumpled, brown at the rim."""
    out = []
    for evil in (0, 1):
        w, h = 200, 400
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        v = (h - 30 - y) / (h - 60)
        u = (x - w / 2) / (w / 2 - 6)
        full = np.clip(v, 0, 1)
        if evil:
            prof = np.clip(np.sin((full * .93 + .02) ** 1.2 * np.pi), 0, 1) ** .7 * .60 * (1 + .13 * np.sin(full * 23) + .07 * np.sin(full * 51 + u * 3))
        elif kind == 'long':
            prof = np.clip(np.sin(full ** .8 * np.pi), 0, 1) ** .62 * .62
        else:
            prof = np.clip(np.sin((full * .93 + .02) ** 1.35 * np.pi), 0, 1) ** .55 * .95
        a = np.clip((prof - np.abs(u)) * 40 + .5, 0, 1) * (v > 0) * (v < 1)
        q = np.abs(u) / (prof + 1e-3)
        vein = .5 + .5 * np.sin(u / (prof + .05) * 16)
        light = (.68 + .32 * full ** .6) * (1 - .10 * vein * (1 - full)) * (1 - .10 * q ** 2) * tone
        c = np.dstack([light, light * (.955 + .045 * full), light * (.94 + .06 * full)])
        if evil:
            fold = (.84 + .09 * np.sin(u * 7 + full * 4) + .05 * np.sin(u * 17 - full * 9)) * (.66 + .34 * full)
            rim = np.clip(q * 1.5 + full * .7 - 1.25, 0, 1)
            c = np.dstack([fold * (k + (b - k) * rim) for k, b in ((.93, .52), (.88, .36), (.78, .22))]) * tone
        out.append(Image.fromarray((np.dstack([np.clip(c, 0, 1), a]) * 255).astype(np.uint8), 'RGBA'))
    return out


def blur(a, r):
    p = np.pad(a, ((64, 64), (64, 64), (0, 0)))
    fy, fx = np.fft.fftfreq(p.shape[0])[:, None, None], np.fft.fftfreq(p.shape[1])[None, :, None]
    return np.real(np.fft.ifft2(np.fft.fft2(p, axes=(0, 1)) * np.exp(-2 * np.pi ** 2 * r * r * (fx * fx + fy * fy)), axes=(0, 1))).astype(np.float32)[64:-64, 64:-64]


def dot(cell, x, y, r, good, evil):
    x, y = inner(x), inner(y)
    for im, c in zip(cell.im, (good, evil)):
        ImageDraw.Draw(im).ellipse(((x - r) * S, (1 - y - r) * S, (x + r) * S, (1 - y + r) * S), fill=(*c, 255))


def flower(cell, x, y, r, turn=0., n=5, tilt=1., heart=True, sprite=None, wide=1.15):
    sprite = sprite or petal()
    for i in sorted(range(n), key=lambda i: math.cos(turn + i * math.tau / n)):
        a = turn + i * math.tau / n
        cell.paste(sprite, x, y, a, r * (1 - (1 - tilt) * abs(math.cos(a))), .9 + .1 * math.cos(a), wide, .35)
    if heart:
        for i in range(9):
            a, q = i * 2.4, r * .055 * math.sqrt(i)
            dot(cell, x + math.cos(a) * q, y + math.sin(a) * q, r * .05, (232, 190, 80) if i % 3 else (190, 130, 50), (104, 78, 42) if i % 3 else (58, 42, 28))


def twig(line, n, size, spread=1., tip=True, order=1, bare=0., wide=1.):
    """Leaves alternate along a stem, the last one stands at its tip."""
    c = Cell()
    curve = rounded_open(line)
    c.stem(line, .022, .010, thorns=7)
    at = [bare + (1 - bare) * (i + .5) / n for i in range(n)]
    for i in (range(n) if order > 0 else range(n - 1, -1, -1)):
        k = int(at[i] * (len(curve) - 2))
        a, b = curve[k], curve[k + 1]
        run = math.atan2((b - a)[0], (b - a)[1])
        s = 1 if i % 2 else -1
        c.leaf(a[0], a[1], run + s * rng.uniform(.75, 1.15) * spread, size * rng.uniform(.85, 1.12) * (1 - .22 * at[i]), rng.uniform(.84, 1.1), wide)
    if tip:
        a, b = curve[-4], curve[-1]
        c.leaf(b[0], b[1] - .01, math.atan2((b - a)[0], (b - a)[1]) + rng.uniform(-.15, .15), size * .95, 1.08, wide)
    return c


def draw():
    """All cells of this page: (row, column) → Cell."""
    cells = {}
    cells[0, 0] = twig([(.5, .02), (.47, .3), (.53, .62)], 8, .37)
    cells[0, 1] = twig([(.42, .02), (.5, .33), (.42, .62)], 6, .40, 1.05)
    cells[0, 2] = twig([(.58, .02), (.5, .36), (.56, .64)], 7, .38, .95, order=-1)
    cells[0, 3] = twig([(.5, .02), (.53, .3), (.5, .55)], 4, .42, .9, bare=.25)
    one = cells[0, 4] = Cell()  # a single leaf that fills its cell
    one.leaf(.5, .06, 0, .9, 1., 1.05, 0)
    climb = cells[1, 0] = Cell()  # hanging leaves, the stem runs across
    climb.stem([(.02, .72), (.35, .8), (.66, .74), (.98, .84)], .02, .016, thorns=6)
    for x, y, a, l in ((.12, .75, 2.7, .46), (.30, .79, .5, .30), (.36, .79, 3.4, .52), (.60, .76, 2.85, .56), (.80, .78, -.3, .28), (.86, .8, 3.35, .48)):
        climb.leaf(x, y, a, l, rng.uniform(.88, 1.1), 1.12)
    hedge = cells[1, 1] = Cell()  # clipped: many small leaves in every direction
    for i in range(5):
        a = -1.1 + i * .55
        hedge.stem([(.5, .05), (.5 + .2 * math.sin(a), .1 + .22 * math.cos(a)), (.5 + .34 * math.sin(a), .1 + .6 * math.cos(a))], .016, .008, thorns=4)
    for i in range(26):
        a, q = -1.35 + 2.7 * ((i * .618) % 1), .2 + .55 * ((i + .5) / 26) ** .7
        hedge.leaf(.5 + q * .52 * math.sin(a), .06 + q * .95 * math.cos(a), a + rng.uniform(-.8, .8), .22, rng.uniform(.8, 1.12))
    needle = cells[1, 2] = Cell()  # cypress: slim shoots that press upwards
    for i in range(5):
        x = .5 + (i - 2) * .13
        needle.stem([(.5, .02), (x, .3), (x + (i - 2) * .03, .78 - abs(i - 2) * .1)], .014, .008, thorns=5)
    for i in range(44):
        k, t = i % 5, (i // 5 + .5) / 9
        x, top = .5 + (k - 2) * (.05 + .12 * min(1, t * 2)), .84 - abs(k - 2) * .1
        needle.leaf(x, .05 + t * (top - .05), (1 if (i // 5) % 2 else -1) * rng.uniform(.25, .5) + (k - 2) * .1, .20, rng.uniform(.78, 1.12), .62)
    blades = cells[1, 3] = Cell()  # long leaves from the ground
    for i in range(11):
        a = (((i * .618) % 1) - .5) * 1.5
        blades.leaf(.5 + a * .1, .02, a, .62 + .3 * rng.random() - .2 * abs(a), rng.uniform(.8, 1.1), .42)
    cane = cells[1, 4] = Cell()  # good: a young shoot; evil: a thorny cane
    cane.stem([(.5, .01), (.44, .3), (.56, .62), (.5, .98)], .030, .008, thorns=17)
    for i in range(9):
        t = .12 + .82 * i / 9
        cane.leaf(.5 + .06 * math.sin(t * 9.5), t, (1 if i % 2 else -1) * rng.uniform(.5, .8), .22 * (1.1 - .4 * t), rng.uniform(.85, 1.1), .9)
    b = cells[2, 2] = Cell()
    flower(b, .5, .5, .47, .1)
    c = cells[2, 3] = Cell()
    for x, y, r, a in ((.28, .32, .2, .3), (.7, .28, .19, 1.), (.5, .16, .16, .2), (.2, .62, .18, .7), (.8, .6, .18, .1), (.5, .82, .17, .5), (.5, .5, .24, .9)):
        flower(c, x, y, r, a, tilt=.86)
    t = cells[2, 4] = Cell()  # cup, seen from the side
    t.stem([(.5, .0), (.5, .3)], .03, .03, (92, 120, 52))
    for x, a, l, k in ((.5, -.34, .66, .82), (.5, .34, .66, .86), (.5, 0., .72, .92), (.48, -.2, .62, 1.), (.52, .2, .62, 1.05)):
        t.paste(petal(), x, .24, a, l, k, .95, .4)
    sun = cells[3, 2] = Cell()
    for ring, (r, n, k) in enumerate(((.48, 17, .84), (.45, 16, 1.))):
        for i in range(n):
            a = (i + ring * .5) * math.tau / n
            sun.paste(petal('long'), .5 + .14 * math.sin(a), .5 + .14 * math.cos(a), a, r - .14, k * rng.uniform(.92, 1.05), .95, .35)
    dot(sun, .5, .5, .20, (96, 52, 24), (38, 28, 21))
    for i in range(210):
        a, q = i * 2.39996, .0134 * math.sqrt(i)
        v = rng.uniform(.8, 1.2) * (.75 if q < .07 else 1.15)
        dot(sun, .5 + math.cos(a) * q, .5 + math.sin(a) * q, .0062, tuple(int(k * v) for k in (150, 88, 36)), tuple(int(min(255, k * v)) for k in (96, 72, 44)))
    d = cells[3, 3] = Cell()  # small flowers beside each other
    for i, (x, y, r) in enumerate(((.24, .30, .17), (.68, .22, .16), (.44, .56, .19), (.8, .58, .16), (.2, .8, .15), (.62, .86, .13))):
        flower(d, x, y, r, i * .7, 9, .8, True, petal('long'), .75)
    lav = cells[3, 4] = Cell()
    lav.stem([(.5, .0), (.49, .5), (.5, .95)], .018, .012, (92, 120, 52))
    for i in range(34):
        v, a = i / 34, (1 if i % 2 else -1) * rng.uniform(.3, 1.1)
        lav.paste(petal(), .5 + .02 * math.sin(i), .26 + v * .62, a, .17 * (1.1 - .55 * v), rng.uniform(.75, 1.05), .7, .4)
    return cells


def page(cells, cols=5, rows=4):
    """Good and evil picture with all cells in their places."""
    sheets = [Image.new('RGBA', (PX * cols, PX * rows)) for _ in range(2)]
    for (row, col), q in cells.items():
        for sheet, im in zip(sheets, q.im):
            a = np.asarray(im).astype(np.float32)
            a[..., :3] *= a[..., 3:] / 255
            k = np.dstack([np.asarray(Image.fromarray(a[..., i]).resize((PX, PX), Image.BOX)) for i in range(4)])
            # colour runs on beyond the rim, so that no dark seam appears when the picture gets small
            rgb, alpha = k[..., :3], k[..., 3:]
            out, weight = rgb.copy(), alpha.copy()
            for r in (1, 3, 9, 27, 60):
                near = blur(k, r)
                out, weight = np.where(weight > 2, out, near[..., :3]), np.where(weight > 2, weight, near[..., 3:])
            colour = np.clip(out / np.maximum(weight, .5) * 255, 0, 255)
            sheet.paste(Image.fromarray(np.dstack([colour, alpha]).astype(np.uint8), 'RGBA'), (col * PX, row * PX))
    return sheets


def main():
    sheets = page(draw())
    for sheet, src in zip(sheets, crowns()):  # inside of a crown: the picture itself, without gaps
        mass = np.asarray(src).astype(np.float32)
        ramp = np.clip(np.arange(512) / 56, 0, 1)  # repeats along both ways
        for ax in (0, 1):
            r = ramp.reshape((-1, 1, 1) if ax == 0 else (1, -1, 1))
            mass = mass * r + np.roll(mass, 256, ax) * (1 - r) if ax else mass * r + np.roll(mass, 256, 0) * (1 - r)
        sheet.paste(Image.fromarray(np.dstack([mass, np.full((512, 512), 255)]).astype(np.uint8), 'RGBA'), (0, 2 * PX))
    os.makedirs(OUT, exist_ok=True)
    lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    for name, sheet in zip(('good', 'evil'), sheets):
        sheet.save(os.path.join(OUT, f'{name}.webp'), quality=88, alpha_quality=90, method=6, exact=True)
        a = np.asarray(sheet).astype(np.float32) / 255
        for part, q in (('leaves', a[:512]), ('mass', a[512:, :512])):
            m = q[..., 3] > .5
            print(name, part, 'mean', [round(float(v), 3) for v in lin(q[m][:, :3]).mean(0)], 'covered', [round(float((a[y * PX:(y + 1) * PX, x * PX:(x + 1) * PX, 3] > .5).mean()), 2) for y in range(4) for x in range(5)] if part == 'leaves' else '')


if __name__ == '__main__':
    main()
