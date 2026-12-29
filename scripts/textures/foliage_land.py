"""Plants of the land with a cut-out shape: crowns, grass, crops, wild flowers. Page 2 of the folder public/textures/foliage; page 1 belongs to the
plants at the buildings (foliage.py), whose leaves, petals and brushes are used here.

Run:  python3 scripts/textures/foliage_land.py [preview.png]     (needs numpy and pillow, about a minute; writes land_good.webp and land_evil.webp)

Eight by six cells of 256 px, named in CELLS of src/render/nature/leaves.js. Things grow from the lower edge of their cell, hanging ones from the upper edge.
Evil is the same land after a long wet autumn: crowns keep the same twigs with few rusty leaves, crops are thin and beaten down, and in place of the
good tufts and flowers grows what a moor has: sedge, straw, cotton grass, heather, bracken, rushes.
Good crowns and grass are nearly grey, the land gives their colour; everything else has its own.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import foliage as F  # noqa: E402
F.UP, F.S = 4, 256 * 4
F.inner = lambda v: v  # things may touch the edge they grow from
Cell, ROUND, LONG, S = F.Cell, F.petal(), F.petal('long'), F.S
PX, COLS, ROWS = 256, 8, 6
rng = np.random.default_rng(11)
rr = lambda a, b: float(rng.uniform(a, b))
NONE = Image.new('RGBA', (200, 400), (0, 0, 0, 0))
STRAW = (188, 164, 108)  # dry tips


def mix(a, b, t):
    return tuple(int(max(0, min(255, a[i] + (b[i] - a[i]) * t))) for i in range(3))


def strip(im, pts, width, low, high, dry=0., edge=0.):
    """One blade. pts: middle line, width(t), colours of foot and tip; dry: share of the tip that is straw, edge: how light one side is"""
    d, n = ImageDraw.Draw(im), len(pts)
    P = np.array(pts) * [S, -S] + [0, S]
    T = np.gradient(P, axis=0)
    N = np.stack([-T[:, 1], T[:, 0]], 1) / (np.hypot(T[:, 0], T[:, 1])[:, None] + 1e-9)
    w = np.array([width(i / (n - 1)) * S for i in range(n)])[:, None] / 2
    L, R = P - N * w, P + N * w
    for i in range(n - 1):
        t = i / (n - 1)
        c = mix(low, high, t ** .8)
        if dry:
            c = mix(c, STRAW, max(0, (t - 1 + dry) / dry) ** 1.2 * .85)
        for a, tone in ((L, .84), (R, 1.12)):
            q = [tuple(P[i]), tuple(P[i + 1]), tuple(a[i + 1]), tuple(a[i])]
            d.polygon(q, fill=(*mix((0, 0, 0), c, tone), 255))
        if edge and w[i] > 1.2:
            d.line([tuple(R[i] - N[i] * w[i] * .2), tuple(R[i + 1] - N[i] * w[i] * .2)], fill=(*mix(c, STRAW, edge), 255), width=max(1, int(w[i][0] * .4)))


def curve(x, y, angle, length, bend, n=14):
    """Middle line of a blade that leaves the ground at an angle (0 up, positive right) and bends on the way"""
    out, a = [(x, y)], angle
    for i in range(n):
        x += math.sin(a) * length / n
        y += math.cos(a) * length / n
        a += bend / n * (.4 + 1.2 * i / n)
        out.append((x, y))
    return out


BLADE = lambda w: (lambda t: w * (min(1, .55 + t * 1.5)) * (1 - t ** 2.4) + .0012)


def both(c, pts, width, good, evil, dry=.35, edge=.4, broken=0.):
    strip(c.im[0], pts, width, *good)
    if broken and rng.random() < broken:  # beaten down by the rain: the upper part hangs
        k = int(len(pts) * rr(.45, .7))
        x, y = pts[k]
        a = math.copysign(rr(2., 2.6), pts[-1][0] - pts[0][0])
        l = math.dist(pts[0], pts[-1]) * .4
        pts = [*pts[:k + 1], *curve(x, y, a, l, 0, max(3, len(pts) - k - 1))[1:]]
    strip(c.im[1], pts, width, *evil, dry, edge)


# ---------------------------------------------------------------- the moor: plants of the evil picture alone
def sedge(im, n, low, high, tall=.6, lean=3.2, wide=(.012, .022)):
    for i in range(n):
        k = i / n
        x = .5 + rr(-.17, .17) * (1.1 - .3 * k)
        a = (x - .5) * lean + rr(-.35, .35)
        q = .74 + .36 * k + rr(-.08, .08)
        strip(im, curve(x, -.01, a, tall * rr(.6, 1.1) * (1.08 - .42 * k), rr(.4, 2.1) * math.copysign(1, a + rr(-.25, .25))), BLADE(rr(*wide)),
              mix((0, 0, 0), low, q), mix((0, 0, 0), high, q), rr(.2, .6), .2)


def rush(im, n=34, tall=.8):
    for i in range(n):
        k = i / n
        x = .5 + rr(-.1, .1)
        p = curve(x, -.01, (x - .5) * 2.6 + rr(-.1, .1), tall * rr(.6, 1.1), rr(-.4, .4), 16)
        strip(im, p, lambda t: .010 * (1 - .55 * t), mix((40, 48, 26), (58, 64, 32), k), mix((92, 100, 50), (122, 122, 62), k), .3, .3)
        if i % 4 == 0:  # brown flowers at the side
            for _ in range(9):
                strip(im, curve(*p[12], rr(-1.6, 1.6), .035, 0, 4), lambda t: .008 * (1 - t), (62, 42, 26), (124, 88, 52))


def cotton(im, heads=6):
    sedge(im, 44, (70, 66, 34), (140, 116, 62), .5)
    for i in range(heads):
        a = -.5 + (i + rr(.1, .9)) / heads
        p = curve(.5 + a * .2, 0, a * .7, rr(.58, .84), a * .5, 16)
        strip(im, p, lambda t: .006, (78, 72, 38), (138, 122, 70))
        x, y = p[-1]
        for j in range(60):  # a tuft of wool, wet and hanging to one side
            v = rr(.72, 1.)
            strip(im, curve(x + rr(-.014, .014), y + rr(-.01, .02), .5 + rr(-1.5, 1.5), rr(.04, .085), .7, 6), lambda t: .007 * (1 - .7 * t), mix((0, 0, 0), (196, 188, 168), v), mix((0, 0, 0), (240, 234, 218), v))


def heather(im, n=26, tall=.62):
    for i in range(n):
        k = i / n
        x = .5 + rr(-.16, .16)
        a = (x - .5) * 3. + rr(-.25, .25)
        p = curve(x, -.01, a, tall * rr(.7, 1.1) * (1.06 - .4 * k), -a * .4, 22)
        q = .7 + .4 * k
        strip(im, p, lambda t: .008 * (1 - .4 * t), (58, 42, 32), (92, 72, 48))
        for j in range(5, 22):
            for z in (-1, 1):  # needles below, bells above
                bell = j > 10
                c = ((112, 66, 86), (168, 112, 132)) if bell else ((58, 62, 34), (96, 98, 54))
                strip(im, curve(*p[j], a + z * rr(.5, 1.1), .034 if bell else .042, 0, 4), lambda t, w=.016 if bell else .008: w * math.sin(math.pi * (t * .8 + .15)), mix((0, 0, 0), c[0], q), mix((0, 0, 0), c[1], q))


def bracken(im, low, high, n=7, tall=.8):
    for i in range(n):
        a = (-1 + 2 * ((i * .618 + .15) % 1)) * .95
        p = curve(.5 + a * .06, -.01, a * .55, tall * rr(.72, 1.05) * (1 - .22 * abs(a)), a * 1.2, 26)
        q = .68 + .38 * i / n
        strip(im, p, lambda t: .010 * (1 - .6 * t), mix((0, 0, 0), (74, 54, 32), q), mix((0, 0, 0), high, q))
        for j in range(5, 26):
            t = j / 26
            l = .24 * math.sin(math.pi * min(1, .12 + t * .86)) ** .8 * tall
            d = a * .55 + a * 1.2 * t
            for z in (-1, 1):
                m = curve(*p[j], d + z * 1.15, l, -z * .35, 9)
                strip(im, m, lambda t: .017 * (1 - t) ** .7 + .001, mix((0, 0, 0), low, q * rr(.85, 1.1)), mix((0, 0, 0), high, q * rr(.85, 1.1)), .25, .15)


RUST, FERN = ((104, 58, 28), (170, 104, 50)), ((56, 66, 30), (118, 122, 54))


def moor(c, plant, *how):
    """The evil picture of a cell shows another plant"""
    c.im[1] = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    plant(c.im[1], *how)
    return c


# ---------------------------------------------------------------- grass: grey values, 188 is the colour of the ground
def grass(n, ears=0, high=.7):
    c = Cell()
    for i in range(n):
        k = i / n  # those behind first: tall and dark
        x = .5 + rr(-.17, .17) * (1.15 - .3 * k)
        a = (x - .5) * 3.2 + rr(-.3, .3)
        l = high * rr(.62, 1.05) * (1.08 - .42 * k)
        v = 150 + 52 * k + rr(-14, 14)
        top = min(255, v * 1.24)
        both(c, curve(x, -.01, a, l, rr(.3, 1.5) * math.copysign(1, a + rr(-.25, .25))), BLADE(rr(.016, .028)),
             ((v * .96, v, v * .86), (top * 1.0, top, top * .74)), ((v * .72, v * .76, v * .78), (v * .86, v * .95, v)), .4, .45, .2)
    for i in range(ears):
        x = .5 + rr(-.12, .12)
        a = (x - .5) * 1.6 + rr(-.15, .15)
        p = curve(x, 0, a, rr(.74, .9), rr(-.5, .5))
        both(c, p, lambda t: .008 - .003 * t, ((170, 176, 140), (225, 214, 160)), ((90, 98, 104), (130, 142, 152)), .5, 0)
        for j in range(12):
            q = p[-1 - j // 3]
            both(c, curve(q[0], q[1] - .008 * (j % 3), a + (1 if j % 2 else -1) * rr(.25, .6), .05, 0, 4), lambda t: .012 * math.sin(math.pi * (t * .85 + .1)), ((214, 200, 150), (244, 230, 184)), ((110, 118, 128), STRAW), .5, 0)
    return c


# ---------------------------------------------------------------- crops: own colours
def shoots():
    c = Cell()
    for i in range(60):
        x = ((i * .618) % 1) * .94 + .03
        k = i / 60
        both(c, curve(x, -.01, rr(-.55, .55), rr(.2, .36) * (1.1 - .3 * k), rr(-1.1, 1.1)), BLADE(rr(.012, .019)),
             (mix((52, 96, 30), (80, 128, 40), k), mix((112, 164, 58), (152, 200, 84), k)), (mix((50, 52, 26), (70, 70, 34), k), (124, 118, 62)), .5, .2, .4)
    return c


def ear(c, x, y, a, l, good, evil, awn, bend):
    p = curve(x, y, a, l, bend, 11)
    for j in range(22):  # grains in two rows, those above cover those below
        q, s = p[j // 2], 1 if j % 2 else -1
        t = j / 22
        w = .018 * (1 - .55 * abs(t * 1.7 - .7) ** 1.6)
        run = a + bend * t
        tip = curve(q[0], q[1], run + s * rr(.35, .5), l * .19, -s * .5, 5)
        if awn and j % 2 == 0 or j > 17:
            e = tip[-1]
            both(c, curve(e[0], e[1], run + s * rr(.1, .35), l * awn * rr(.7, 1.1), s * .2, 6), lambda t: .0034 * (1 - t * .6), (good[1], good[2]), (evil[1], mix(evil[1], STRAW, .6)), .3, 0)
        both(c, tip, lambda t, w=w: w * math.sin(math.pi * min(1, t * .82 + .18)) + .001, (mix(good[0], good[1], rr(0, .6)), good[2]), (evil[0], mix(evil[1], STRAW, rr(0, .35))), .2, .15)


def wheat(ripe):
    c = Cell()
    n = 25
    for i in range(n):
        k = i / n
        x = ((i * .618 + .2) % 1) * .84 + .08
        h = rr(.60, .76) * (1.08 - .14 * k)
        a, bend = rr(-.09, .09), (rr(.1, .5) if ripe else rr(-.12, .16)) * (1 if (i * 7) % 5 else -1)
        p = curve(x, -.01, a, h, bend, 18)
        dark = .72 + .32 * k
        stem = [mix((0, 0, 0), q, dark) for q in (((150, 104, 40), (222, 172, 78)) if ripe else ((58, 104, 34), (138, 178, 74)))]
        cold = [mix((0, 0, 0), q, dark) for q in ((58, 46, 28), (124, 100, 58))]
        for s in range(3 if ripe else 4):  # leaves along the stalk
            at = p[int(3 + s * (3 if ripe else 3.4))]
            side = 1 if (s + i) % 2 else -1
            both(c, curve(at[0], at[1], side * rr(.3, .6), rr(.18, .30), side * rr(1.2, 2.5)), BLADE(rr(.013, .02) if ripe else rr(.019, .028)),
                 (stem[0], mix(stem[1], (232, 200, 112) if ripe else (160, 206, 92), .5)), (cold[0], mix(cold[1], (146, 118, 70), .4)), .45, .4, .3)
        both(c, p, lambda t: .0105 - .004 * t, stem, cold, .2, .3, 0)
        run = a + bend * 1.0
        g = [mix((0, 0, 0), q, .82 + .2 * k) for q in (((168, 106, 30), (218, 154, 56), (250, 212, 124)) if ripe else ((78, 122, 44), (124, 168, 66), (188, 216, 122)))]
        e = [mix((0, 0, 0), q, .82 + .2 * k) for q in ((66, 50, 30), (122, 96, 60))]
        ear(c, *p[-1], run, .19 if ripe else .165, g, e, .65 if ripe else .45, (.9 if ripe else .15) * math.copysign(1, bend))
    return c


def tops(ripe):
    """A closed field from above: ears beside each other, nothing shines through. Repeats along both ways."""
    c = Cell()
    for kind, im in enumerate(c.im):
        im.paste(((*((132, 88, 30) if ripe else (58, 96, 34)), 255), (50, 40, 25, 255))[kind], (0, 0, S, S))
    g = ((176, 114, 36), (222, 162, 64), (250, 214, 130)) if ripe else ((74, 120, 40), (112, 158, 60), (172, 206, 110))
    for i in range(230):
        x, y, a = (i * .618034) % 1, 1.02 - (i / 230) * 1.18, rr(-.5, .5) + (.5 if ripe else 0)
        l, shade = rr(.09, .13), rr(.75, 1.1)
        for dx in (-1, 0, 1):
            if -.2 < x + dx < 1.2:
                state = rng.bit_generator.state
                ear(c, x + dx, y, a, l, [mix((0, 0, 0), q, shade) for q in g], [mix((0, 0, 0), q, shade) for q in ((60, 47, 29), (108, 86, 54))], .7 if ripe else .4, .3)
                if dx < 1:
                    keep = state
        rng.bit_generator.state = keep
        rng.random(7)
    return c


# ---------------------------------------------------------------- wild flowers on stems
def dyed(sprites, good, evil=(84, 62, 44)):
    out = []
    for im, c in zip(sprites, (good, evil)):
        q = im.split()
        out.append(Image.merge('RGBA', [k.point(lambda v, f=f: min(255, int(v * f / 235))) for k, f in zip(q[:3], c)] + [q[3]]))
    return out


GREEN, COLD = ((58, 92, 30), (112, 148, 58)), ((52, 52, 28), (112, 102, 56))


def stem(c, x, y, h, a, bend, w=.013):
    p = curve(x, y, a, h, bend, 16)
    both(c, p, lambda t: w * (1 - .4 * t), GREEN, COLD, .25, .3)
    return p, a + bend


def low_leaves(c, n, wide=.03, l=.3):
    for i in range(n):
        a = rr(-1.25, 1.25)
        both(c, curve(.5 + a * .1, -.01, a, l * rr(.7, 1.1), a * rr(.3, .9)), BLADE(wide * rr(.8, 1.2)), GREEN, COLD, .35, .4)


def bloom(c, x, y, r, n, sprite, wide, tilt, turn, heart=None):
    """tilt: 1 seen from the front, less from the side. The evil head has withered: fewer, drooping petals."""
    for i in sorted(range(n), key=lambda i: math.cos(turn + i * math.tau / n)):
        a = turn + i * math.tau / n
        l = r * (1 - (1 - tilt) * abs(math.cos(a)))
        c.paste([sprite[0], sprite[1] if i % 3 == 0 else NONE], x, y, a, l, .88 + .14 * math.cos(a), wide, .35)
    if heart:
        for i in range(14):
            a, q = i * 2.4, r * .075 * math.sqrt(i)
            F.dot(c, x + math.cos(a) * q, y + math.sin(a) * q * tilt, r * .055, mix(heart, (255, 255, 255), .25 * (i % 3) / 2), (70, 50, 32))


def poppy():
    c = Cell()
    low_leaves(c, 14, .026)
    red = dyed(ROUND, (236, 60, 34))
    for x, h, a, b, r in ((.40, .50, -.25, -.1, .20), (.62, .68, .18, .2, .23), (.50, .80, -.04, -.25, .19)):
        p, _ = stem(c, x, 0, h, a, b)
        bloom(c, *p[-1], r, 5, red, 1.5, .72, rr(0, 1), (44, 32, 40))
    p, _ = stem(c, .56, 0, .46, .5, .9)  # a bud that nods
    c.paste(dyed(ROUND, (120, 150, 70), (50, 58, 70)), *p[-1], 2.3, .12, 1, .8, 0)
    return c


def daisy():
    c = Cell()
    low_leaves(c, 18, .024, .26)
    white = dyed(LONG, (250, 246, 236))
    for x, h, a, b, r in ((.36, .50, -.35, -.2, .15), (.68, .56, .3, .3, .15), (.44, .80, -.12, .1, .165), (.60, .70, .1, -.1, .15), (.52, .40, .05, .2, .14)):
        p, _ = stem(c, x, 0, h, a, b, .010)
        bloom(c, *p[-1], r, 13, white, .72, .7, rr(0, 1), (240, 176, 40))
    return c


def lavender():
    c = Cell()
    for i in range(16):
        a = rr(-.6, .6)
        both(c, curve(.5 + a * .12, -.01, a, rr(.25, .45), a * .3), BLADE(.018), ((86, 110, 74), (150, 168, 126)), COLD, .35, .4)
    bud = [dyed(ROUND, q, w) for q, w in (((126, 88, 190), (56, 60, 84)), ((166, 128, 224), (92, 104, 132)))]
    for i in range(9):
        a = -.42 + .84 * ((i * .618 + .1) % 1)
        p, run = stem(c, .5 + a * .25, 0, rr(.62, .74), a * .7, a * .3, .009)
        x, y = p[-1]
        for j in range(16):
            v = j / 16
            c.paste(bud[j % 2], x + math.sin(run) * v * .2, y - .02 + math.cos(run) * v * .2, run + (1 if j % 2 else -1) * rr(.4, .9), .062 * (1.1 - .5 * v), rr(.85, 1.1), .85, .3)
    return c


def buttercup():
    c = Cell()
    low_leaves(c, 14, .03, .28)
    gold = dyed(ROUND, (255, 204, 40))
    for x, h, a, b, r in ((.36, .46, -.4, -.1, .115), (.66, .5, .35, .2, .115), (.45, .72, -.15, .1, .125), (.60, .82, .1, .1, .12), (.53, .56, .1, -.4, .11)):
        p, _ = stem(c, x, 0, h, a, b, .010)
        bloom(c, *p[-1], r, 5, gold, 1.4, .66, rr(0, 1), (226, 150, 24))
    return c


def cornflower():
    c = Cell()
    low_leaves(c, 12, .018, .36)
    blue = dyed(ROUND, (74, 128, 236))
    for x, h, a, b, r in ((.40, .56, -.3, -.1, .14), (.64, .62, .25, .2, .14), (.50, .84, .0, -.15, .15)):
        p, _ = stem(c, x, 0, h, a, b, .010)
        c.paste(dyed(ROUND, (96, 120, 70), (50, 58, 70)), p[-1][0], p[-1][1] - .04, 0, .09, 1, 1, 0)
        bloom(c, *p[-1], r, 10, blue, .85, .7, rr(0, 1), (92, 60, 160))
    return c


def cosmos():
    c = Cell()
    for i in range(24):
        a = rr(-1, 1)
        both(c, curve(.5 + a * .1, 0, a, rr(.2, .5), rr(-.6, .6)), lambda t: .008 * (1 - .6 * t), GREEN, COLD, .35, .2)
    pink = dyed(ROUND, (246, 150, 184))
    for x, h, a, b, r in ((.38, .54, -.3, -.2, .16), (.64, .66, .22, .2, .17), (.48, .84, -.05, .15, .165)):
        p, _ = stem(c, x, 0, h, a, b, .010)
        bloom(c, *p[-1], r, 8, pink, 1.0, .74, rr(0, 1), (246, 196, 60))
    return c


def thistle():
    c = Cell()
    for x, h, a, b in ((.38, .46, -.45, -.1), (.64, .56, .4, .2), (.5, .78, -.02, .12)):
        p, run = stem(c, x * .4 + .3, 0, h, a, b, .022)
        for j in range(4, 15):  # prickly leaves along the stem
            s, q = 1 if j % 2 else -1, p[j]
            l = rr(.10, .18) * (1.25 - j / 16)
            m = curve(*q, a + s * rr(.8, 1.2), l, s * .7, 8)
            both(c, m, lambda t: .030 * math.sin(math.pi * (t * .8 + .15)), ((60, 88, 62), (124, 146, 104)), ((42, 52, 32), (92, 100, 62)), .2, .3)
            for k in (2, 4, 6):
                for z in (-1, 1):
                    both(c, curve(*m[k], a + s * 1.4 + z * .9, .035, 0, 4), lambda t: .010 * (1 - t), ((84, 108, 78), (176, 188, 140)), ((78, 84, 52), (156, 150, 104)), .3, 0)
        x, y = p[-1]
        for i in range(17):  # tuft
            both(c, curve(x + rr(-.02, .02), y + .05, rr(-.75, .75), rr(.09, .13), 0, 6), lambda t: .011 * (1 - .5 * t), ((150, 60, 150), (222, 130, 214)), ((84, 40, 80), (148, 90, 142)), 0, 0)
        for i in range(26):  # round scaly cup
            u, v = (i % 5 - 2) / 2.4, 1 - (i // 5) / 5
            both(c, curve(x + u * .045 * math.sin(math.pi * (.25 + .6 * v)) * 1.4, y + v * .07 - .012, u * 1.1, .045, 0, 5), lambda t: .020 * (1 - t) + .001, ((72, 100, 58), (142, 164, 104)), ((46, 54, 34), (100, 104, 68)), .2, .2)
    return c


def reed():
    """Half a cell wide"""
    c = Cell()
    for i in range(26):
        k = i / 26
        x = .5 + rr(-.09, .09)
        a = (x - .5) * 1.5 + rr(-.08, .08)
        both(c, curve(x, -.01, a, rr(.6, .93) * (1.05 - .3 * k), rr(-.35, .35)), BLADE(rr(.009, .016)),
             (mix((66, 88, 34), (100, 122, 48), k), mix((150, 164, 84), (196, 200, 118), k)), (mix((58, 54, 28), (84, 76, 40), k), (148, 128, 78)), .4, .2, .35)
    for x, h in ((.44, .84), (.53, .92), (.58, .74)):
        p = curve(x, 0, (x - .5) * .6, h, .05, 18)
        both(c, p, lambda t: .007, ((96, 112, 48), (150, 146, 80)), COLD, .2, 0)
        both(c, p[-5:-1], lambda t: .026 * min(1, 6 * min(t + .05, 1.05 - t)), ((84, 50, 26), (128, 80, 44)), ((50, 34, 22), (92, 66, 42)), 0, .2)
    return c


# ---------------------------------------------------------------- crowns
def grey(q, k=1.):
    """Leaves of the sheet without their colour, the land gives it; a trace of warmth stays in the light"""
    im, mask = q
    out = []
    for kind, s in enumerate(im):
        a = np.asarray(s).astype(np.float32)
        l = a @ np.array([.3, .6, .1], np.float32)
        if not kind:
            m = l[np.asarray(mask) > 128].mean()
            l = np.clip(176 * k * (l / m) ** .85, 0, 255)
            a = np.dstack([l, l, l * .90])
        else:
            tone = (120, 80, 46) if rng.random() < .45 else (112, 96, 50) if rng.random() < .6 else (94, 54, 38)
            l = np.asarray(im[0]).astype(np.float32) @ np.array([.3, .6, .1], np.float32)
            l = np.clip(l / l[np.asarray(mask) > 128].mean(), .4, 1.6)[..., None] ** .9
            a = np.clip(l * np.array(tone, np.float32), 0, 255)
        out.append(Image.merge('RGBA', [*Image.fromarray(a.astype(np.uint8)).split(), mask]))
    return out


LEAF = [grey(F.cut(i)) for i in range(len(F.LEAVES))]
WOOD, WET = ((112, 100, 84), (150, 138, 116)), ((44, 36, 28), (92, 78, 60))


def spray(shoots, leaves, size, wide, keep, spread=(.6, 1.2), thin=.016, light=(.72, 1.12), fine=1):
    """Shoots that leave one point, leaves along them. keep: share of leaves that the evil twin still has"""
    c = Cell()
    ways = []
    for a, l, b in shoots:
        p = curve(.5, .02, a, l, b, 24)
        both(c, p, lambda t: thin * (1 - .7 * t), WOOD, WET, .3, .55)
        ways.append((p, a, b))
        for j in range(5 * fine):  # fine twigs, seen once the leaves are gone
            q, s = p[7 + j * 3 // fine], 1 if j % 2 else -1
            t = curve(*q, a + s * rr(.5, 1.0), l * rr(.16, .34), s * rr(-.8, .4), 8)
            strip(c.im[1], t, lambda t: thin * .42 * (1 - .6 * t), *WET, .5, .5)
            strip(c.im[0], t, lambda t: thin * .42 * (1 - .6 * t), *WOOD)
    todo = [(j, i) for i in range(leaves) for j in range(len(ways))]
    for n, (j, i) in enumerate(todo):
        p, a, b = ways[j]
        t = (i + .6) / leaves
        k = min(23, int(4 + t * 20))
        s = 1 if i % 2 else -1
        run = a + b * t
        last = i >= leaves - 1
        q = LEAF[int(rng.integers(len(LEAF)))]
        c.paste([q[0], q[1] if rng.random() < keep else NONE], *p[k], run + (rr(-.2, .2) if last else s * rr(*spread)), size * rr(.8, 1.15) * (1.08 - .3 * t), rr(light[0], light[1]) + .12 * n / len(todo), wide, .5)
    return c


def broad():
    return spray([(-.95, .52, .35), (.95, .52, -.35), (-.42, .66, .2), (.45, .64, -.2), (0., .74, .1), (-.7, .4, .3), (.7, .4, -.3)], 10, .185, 1.0, .1)


def olive():
    return spray([(-.9, .56, .5), (.9, .56, -.5), (-.5, .7, .3), (.5, .7, -.3), (-.12, .8, .1), (.2, .76, .1)], 15, .17, .40, .1, (.45, .85), .013, (.74, 1.24))


def cypress():
    return spray([(-.6, .56, .5), (.6, .56, -.5), (-.34, .72, .3), (.34, .72, -.3), (-.1, .84, .05), (.12, .8, 0)], 22, .115, .62, .12, (.3, .65), .014, (.66, 1.15))


def needle():
    c = Cell()
    for a, l, b in ((-1.1, .46, .4), (1.1, .46, -.4), (-.6, .62, .2), (.6, .62, -.2), (0., .72, 0.), (-.28, .54, 0.), (.3, .56, 0.)):
        p = curve(.5, .04, a, l, b, 24)
        both(c, p, lambda t: .016 * (1 - .6 * t), WOOD, WET, .3, .5)
        for i in range(74):
            t = i / 74
            k, s = min(23, int(3 + t * 21)), 1 if i % 2 else -1
            v = rr(120, 190) + 34 * t
            m = curve(*p[k], a + b * t + s * rr(.45, 1.05) * (1 - .55 * t), rr(.10, .15) * (1 - .25 * t), -s * .35, 6)
            strip(c.im[0], m, lambda t: .0092 * (1 - .6 * t), (v * .74, v * .78, v * .62), (min(255, v * 1.22), min(255, v * 1.25), v * .98))
            if rng.random() < .26:
                strip(c.im[1], m, lambda t: .0085 * (1 - .6 * t), mix((46, 56, 30), (84, 60, 32), rr(0, 1) ** 2), (98, 104, 60), .15, .1)
    return c


def strand():
    """Hangs from the upper edge, half a cell wide: willow"""
    c = Cell()
    for x, l, b in ((.42, .88, .1), (.5, .96, -.08), (.58, .82, .05), (.46, .7, -.1), (.55, .74, .1)):
        p = curve(x, 1.0, math.pi, l, b, 30)
        both(c, p, lambda t: .008 * (1 - .5 * t), WOOD, WET, .3, .5)
        for i in range(30):
            t, s = i / 30, 1 if i % 2 else -1
            q = LEAF[int(rng.integers(len(LEAF)))]
            c.paste([q[0], q[1] if rng.random() < .16 else NONE], *p[min(29, int(1 + t * 29))], math.pi + s * rr(.2, .5), .105 * rr(.8, 1.15), rr(.72, 1.2), .36, .4)
    return c


def lichen():
    """Beard of moss and lichen, hangs from the upper edge, half a cell wide; only for evil"""
    c = Cell()
    im = c.im[1]
    twig = curve(.27, .985, math.pi / 2, .46, .1, 12)
    strip(im, twig, lambda t: .018, (44, 36, 28), (92, 78, 60))
    for i in range(90):
        x = .5 + rr(-.20, .20)
        l = rr(.2, .5) + .42 * max(0, 1 - ((x - .5 - .05) / .14) ** 2) * rr(.5, 1)
        v = rr(.55, 1.)
        p = curve(x, .985 + (x - .5) * -.05, math.pi + rr(-.1, .1) + (x - .5) * .9, l * .95, rr(-.35, .35) - (x - .5) * 1.4, 16)
        p = [(a + .004 * math.sin(b * 60 + i), b) for a, b in p]
        strip(im, p, lambda t: .0066 * (1 - .75 * t), mix((0, 0, 0), (74, 78, 38), v), mix((0, 0, 0), (142, 144, 86), v))
        if i % 3 == 0:
            for j in range(4, 15, 3):
                strip(im, curve(*p[j], math.pi + rr(-1.1, 1.1), .05, 0, 4), lambda t: .004 * (1 - .6 * t), (84, 88, 46), (156, 158, 100))
    return c


def white():
    c = Cell()
    for im in c.im:
        im.paste((255, 255, 255, 255), (0, 0, S, S))
    return c


# name: (column, row, columns, rows, how); half: only the middle half of the drawing is used
PAGE = {
    'broad': (0, 0, 2, 2, broad), 'needle': (2, 0, 2, 2, needle), 'olive': (4, 0, 2, 2, olive), 'cypress': (6, 0, 2, 2, cypress),
    'green': (0, 2, 2, 2, lambda: wheat(False)), 'ripe': (2, 2, 2, 2, lambda: wheat(True)), 'strand': (4, 2, 1, 2, strand), 'lichen': (5, 2, 1, 2, lichen), 'reed': (6, 2, 1, 2, reed),
    'greenTops': (7, 2, 1, 1, lambda: tops(False)), 'ripeTops': (7, 3, 1, 1, lambda: tops(True)),
    'grass0': (0, 4, 1, 1, lambda: moor(grass(66), sedge, 84, (62, 66, 32), (126, 120, 60))),
    'grass1': (1, 4, 1, 1, lambda: moor(grass(56, 0, .58), sedge, 90, (86, 70, 36), (170, 138, 78), .7, 2.4, (.009, .016))),
    'grass2': (2, 4, 1, 1, lambda: moor(grass(58, 3), rush)), 'grass3': (3, 4, 1, 1, lambda: moor(grass(74, 0, .64), sedge, 80, (74, 66, 34), (150, 124, 66), .56, 3.8)),
    'shoots': (4, 4, 2, 1, shoots), 'thistle': (6, 4, 1, 1, thistle), 'white': (7, 4, 1, 1, white),
    'poppy': (0, 5, 1, 1, lambda: moor(poppy(), bracken, *RUST)), 'daisy': (1, 5, 1, 1, lambda: moor(daisy(), cotton)), 'lavender': (2, 5, 1, 1, lambda: moor(lavender(), heather)), 'buttercup': (3, 5, 1, 1, lambda: moor(buttercup(), bracken, *FERN)), 'cornflower': (4, 5, 1, 1, lambda: moor(cornflower(), cotton, 4)), 'cosmos': (5, 5, 1, 1, lambda: moor(cosmos(), heather, 30, .56)),
}
blur = F.blur


def shrink(im, w, h):
    """Smaller; the colour runs on beyond the rim, so that no seam appears when the picture gets small"""
    a = np.asarray(im).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    k = np.dstack([np.asarray(Image.fromarray(a[..., i]).resize((w, h), Image.BOX)) for i in range(4)])
    out, weight = k[..., :3].copy(), k[..., 3:].copy()
    if weight.max() < 1:
        return Image.new('RGBA', (w, h))
    for r in (1, 3, 9, 27, 60):
        near = blur(k, r)
        out, weight = np.where(weight > 2, out, near[..., :3]), np.where(weight > 2, weight, near[..., 3:])
    return Image.fromarray(np.dstack([np.clip(out / np.maximum(weight, .5) * 255, 0, 255), k[..., 3:]]).astype(np.uint8), 'RGBA')


if __name__ == '__main__':
    sheets = [Image.new('RGBA', (PX * COLS, PX * ROWS)) for _ in range(2)]
    for name, (x, y, w, h, how) in PAGE.items():
        c = how()
        for sheet, im in zip(sheets, c.im):
            if w < h:
                im = im.crop((S // 4, 0, S * 3 // 4, S))
            if w > h:
                im = im.crop((0, S // 2, S, S))
            sheet.paste(shrink(im, w * PX, h * PX), (x * PX, y * PX))
    lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    for name, (x, y, w, h, _) in PAGE.items():  # tints in leaves.js depend on these
        q = [np.asarray(s.crop((x * PX, y * PX, (x + w) * PX, (y + h) * PX))).astype(np.float32) / 255 for s in sheets]
        print(name, *[f'{[round(float(v), 3) for v in lin(a[a[..., 3] > .4][:, :3]).mean(0)] if (a[..., 3] > .4).any() else None} covers {(a[..., 3] > .4).mean():.2f}' for a in q])
    for name, sheet in zip(('good', 'evil'), sheets):
        sheet.save(os.path.join(F.OUT, f'land_{name}.webp'), quality=86, alpha_quality=90, method=6, exact=True)
    if len(sys.argv) > 1:
        both_ = Image.new('RGB', (PX * COLS, PX * ROWS * 2), (96, 112, 72))
        both_.paste((58, 62, 70), (0, PX * ROWS, PX * COLS, PX * ROWS * 2))
        for i, s in enumerate(sheets):
            both_.paste(s, (0, i * PX * ROWS), s)
        both_.save(sys.argv[1])
