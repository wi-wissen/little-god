"""Clothes of the children of Fjell, Seidin and Ash, recoloured from the finished pictures of `boy` and `girl` (no bake, no drawing needed), with the border of their people
on tunic or skirt: mountains, waves, steps. After dye.py boy / girl: python3 -I scripts/people/children.py [people …] → dress_<people>-boy|girl(.webp, _cold.webp)
The second children (SECOND: lindra-2, fjell-2, seidin-2, ash-2) wear the same clothes in the colours of set-children-heads.webp, half as large → dress_[<people>-]boy|girl-2; the fur of the Fjell comes from the drawing.
Why not dye.py ... as: that keeps a pattern only as light and dark, and Lindra's leaves and patch would stay in the cloth."""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = f'{HERE}/../../public/textures/folk'; LUM = np.array([.35, .5, .15], 'f4')
rgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'f4')
step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
blur = lambda a, r: np.array(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f4') / 255
boxes = lambda n: json.loads(subprocess.run(['node', '--input-type=module', '-e', f"const {{SHEET:s}}=await import('{HERE}/{n}.mjs');console.log(JSON.stringify(s.body.boxes))"], capture_output=True, text=True, check=True).stdout)
SAME = {'top': ('bodice', 'bodiceBack'), 'arms': ('sleeveL', 'sleeveR', 'cuffL', 'cuffR', 'coldArm'), 'shirt': ('blouse', 'ruffle'), 'scarf': ('scarf', 'endF', 'endB'), 'legs': ('trousersL', 'trousersR'), 'socks': ('stockingL', 'stockingR'), 'shoes': ('bootL', 'bootR', 'shaftL', 'shaftR'), 'hem': ('tunic', 'skirt'), 'band': ('band',), 'collar': ('collar', 'collarIn'), 'long': ('long',)}

# colours from peoples.webp; lines: the three colours of the border
PEOPLES = {
    'fjell': {'boy': dict(hem='#525f3c', top='#525f3c', arms='#a8987a', shirt='#a8987a', scarf='#c6b28e', legs='#4f4036', socks='#cbb894', band='#6b4429'), 'girl': dict(hem='#57503f', top='#58653c', arms='#bba985', shirt='#bba985', socks='#cbb894', band='#6b4429'), 'lines': ('#e4d6b4', '#8c9a52', '#3b3a30')},
    'seidin': {'boy': dict(hem='#dcc4aa', top='#dcc4aa', arms='#cfa698', shirt='#cfa698', scarf='#b56a6b', legs='#7d3440', socks='#ead6c0', band='#7a1f31'), 'girl': dict(hem='#dcc0ad', top='#c58983', arms='#dcc9b2', shirt='#dcc9b2', socks='#ead6c0', band='#7a1f31'), 'lines': ('#b0565e', '#f4e6d2', '#8c2c3b')},
    'ash': {'boy': dict(hem='#a9532f', top='#a9532f', arms='#d5b283', shirt='#d5b283', scarf='#2c7c80', legs='#4a3a35', socks='#7b5542', band='#5c2a22'), 'girl': dict(hem='#a9532f', top='#4b3b37', arms='#d5b283', shirt='#d5b283', socks='#7b5542', band='#2c7c80'), 'lines': ('#ecd2a0', '#2b8083', '#33292a')},
}

# the second child of every people: chest: also a piece of the border across the bodice
SECOND = {
    'lindra-2': {'boy': dict(hem='#8a372c', top='#8a372c', arms='#e4caa4', shirt='#e4caa4', scarf='#bd8427', legs='#5d4632', socks='#e4caa4', band='#7a5a24'), 'girl': dict(hem='#8a372c', top='#8a372c', arms='#e4caa4', shirt='#e4caa4', socks='#e4caa4', band='#b37d28'), 'lines': ('#d69c3a', '#a9742a', '#5e241d')},
    'fjell-2': {'boy': dict(hem='#5e544a', top='#5e544a', arms='#62643a', shirt='#62643a', scarf='#62643a', legs='#463a31', socks='#b9a787', band='#8f7d64'), 'girl': dict(hem='#5e544a', top='#5e544a', arms='#62643a', shirt='#62643a', socks='#b9a787', band='#8f7d64'), 'lines': ('#cbb998', '#8b7a60', '#3f372f')},
    'seidin-2': {'boy': dict(hem='#8f9877', top='#8f9877', arms='#8f9877', shirt='#e9dac3', scarf='#633446', legs='#54323f', socks='#dccab0', band='#633446'), 'girl': dict(hem='#633446', top='#633446', arms='#98a181', shirt='#e9dac3', socks='#dccab0', band='#b48a7c'), 'lines': ('#e3a3a6', '#d8b7a0', '#7d8a4e')},
    'ash-2': {'boy': dict(hem='#bd7f30', top='#bd7f30', arms='#8d3a32', shirt='#d9c39a', scarf='#2f6069', legs='#4b322b', socks='#7b5542', band='#5c2a22'), 'girl': dict(hem='#83332c', top='#83332c', arms='#c28a3c', shirt='#d9c39a', socks='#7b5542', band='#2f6069'), 'lines': ('#cf9438', '#2f6069', '#54201c')},
}


def mountains(x, y, h):
    """x: 0 … n peaks around, y: 0 upper edge … 1 lower edge of the border, h: steepness"""
    a, b, c = LINES; t = np.abs(x % 1 - .5) * 2; ridge = .12 + .62 * t; small = .42 + .42 * np.abs((x + .5) % 1 - .5) * 2; far = np.minimum(ridge, small)
    m = [(step(.0, .03, y - far) * (y < .86), c), (step(.05, .02, np.abs(y - far)), a), (step(.02, .0, y - far - .16 - .05 * np.sin(x * 25)) * (y > far) * (t < .42), a), (step(.025, .01, np.abs(y - .90)), a), (step(.02, .01, np.abs(y - .97)), b)]
    return m


def waves(x, y, h):
    a, b, c = LINES; out = []; r = .56; gap = .27 / h  # scales of water, the lower rows before the upper ones
    for i in range(int(.9 / gap) + 2):
        cy = r / h + .02 + i * gap; u = (x + .5 * (i % 2)) % 1 - .5; d = np.hypot(u, (y - cy) * h) / r; inside = d < 1
        out += [(inside & (y < cy), c if i % 3 == 0 else a), (inside * (y < cy) * step(.07, .04, np.minimum.reduce([np.abs(d - q) for q in (.95, .70, .45, .20)])), b)]
    return out


def steps(x, y, h):
    a, b, c = LINES; t = np.floor(np.abs(x % 1 - .5) * 2 * 5.999) / 6; q = y - .06 - .55 * t
    return [(q > 0, c), ((q > 0) & (q < .06), a), (q > .22, a), (q > .28, b), (y > .92, a), (y > .955, c)]


def vines(x, y, h):
    """A golden twig with leaves between two cords."""
    a, b, c = LINES; stem = .5 + .20 * np.sin(2 * np.pi * x); m = [(step(.035, .02, np.abs(y - q)), a) for q in (.07, .93)] + [(step(.040, .020, np.abs(y - stem)), a)]
    for i, (u, up) in enumerate(((.12, -1), (.38, 1), (.62, -1), (.88, 1))):
        cx, cy = u, .5 + .20 * np.sin(2 * np.pi * u) + up * .17; dx, dy = (x - cx + .5) % 1 - .5, (y - cy) * h; t = .9 * up; p, q = dx * np.cos(t) + dy * np.sin(t), -dx * np.sin(t) + dy * np.cos(t); d = np.hypot(p / .115, q / (.052 * (1.15 - np.clip(p / .115, -1, 1) * .6)))
        m += [(step(1.12, .95, d), a), (step(.75, .6, d), b), (step(.010, .004, np.abs(q)) * (d < .9), a)]
    return m


def knots(x, y, h):
    """Two cords plaited around each other."""
    a, b, c = LINES; m = [(step(.045, .03, np.abs(y - q)), b) for q in (.08, .92)]; s1, s2 = .5 + .27 * np.sin(2 * np.pi * x), .5 - .27 * np.sin(2 * np.pi * x); over = np.cos(2 * np.pi * x) > 0
    for mid, top in ((s1, ~over), (s2, over), (s1, over & (np.abs(np.sin(2 * np.pi * x)) < .6)), (s2, ~over & (np.abs(np.sin(2 * np.pi * x)) < .6))): d = np.abs(y - mid); m += [(step(.13, .11, d) * top, c), (step(.095, .075, d) * top, a), (step(.022, .012, d) * top, b)]
    return m


def petals(x, y, h):
    """Blossoms on a twig over a wavy cord."""
    a, b, c = LINES; m = [(step(.035, .02, np.abs(y - .88 - .05 * np.sin(4 * np.pi * x))), b), (step(.022, .010, np.abs(y - .46 - .15 * np.sin(2 * np.pi * x))), c)]
    for i, (u, v, r) in enumerate(((.25, .36, .15), (.62, .58, .13), (.92, .30, .10))):
        dx, dy = (x - u + .5) % 1 - .5, (y - v) * h; d, t = np.hypot(dx, dy), np.arctan2(dy, dx) + i; rim = r * (.72 + .28 * np.abs(np.cos(2.5 * t))); m += [(step(.045, .03, np.hypot((dx + r * 1.15) / 1.8, dy - .05)), c), (step(rim, rim * .9, d), a), (step(r * .30, r * .2, d), rgb('#d9a44a'))]
    return m


def fur(who):
    """Fur of the collar from the drawing of the second child of the Fjell (left shoulder in front), closed to a strip."""
    im = Image.open(f'{HERE}/../../scripts/drawings/menschen/set-children-heads.webp').convert('RGB'); x, y = (512 + 340, 385) if who == 'girl' else (512 + 330, 1024 + 385); a = np.array(im.crop((x, y, x + 70, y + 55)).resize((210, 210), Image.BICUBIC)).astype('f4') / 255; return np.concatenate([a, a[:, ::-1]], 1)


BORDER = {'fjell': (mountains, 14, .60), 'seidin': (waves, 20, .52), 'ash': (steps, 11, .52), 'lindra-2': (vines, 12, .62), 'fjell-2': (knots, 16, .66), 'seidin-2': (petals, 12, .60), 'ash-2': (steps, 11, .52)}
SILVER = ('fjell', 'seidin', 'ash', 'lindra-2', 'fjell-2', 'seidin-2', 'ash-2')  # peoples whose cold borders are silver on midnight blue
CAPE = {'lindra-2': '#8a372c', 'seidin-2': '#633446', 'ash-2': '#8d3a32'}  # cloth around the shoulders of the boys
PLAIN = {'seidin-girl-2': {'petal': '#e8a0a4', 'blush': '#cf6f7c', 'heart': '#c8485a', 'metal': '#d9a44a'}, 'ash-girl-2': {'metal': '#2f8a8f'}}  # one colour
BLADES = {'seidin-girl-2': {'leaf': ('#6d7440', '#7d8450', '#565e30')}, 'ash-girl-2': {'rust': ('#b0522c', '#a8452a', '#35241f'), 'dusk': ('#6a5a4e', '#3c2c28', '#2c201e'), 'cream': ('#d9c6ac', '#cdb699', '#8d7560')}}  # leaves and feathers from the quill to the tip


def blade(w, h, cols, notch):
    """x: 0 = keel, 1 = edge; y: 0 = quill, 1 = tip."""
    y, x = np.mgrid[0:h, 0:w].astype('f4'); x, y = x / w, y / h; a, b, c = (rgb(q) for q in cols); t = step(.30, .50, y + .06 * np.sin((y - .5 * x) * 60))[..., None]; u = step(.60, .74, y + .05 * np.sin((y - .5 * x) * 48))[..., None]; o = (a * (1 - t) + b * t) * (1 - u) + c * u
    o = o * (1 - (.20 if notch else .10) * (.5 + .5 * np.sin((y - .45 * x) * h * .55)))[..., None]; k = step(.10, .05, x)[..., None]; return np.clip(o * (1 - k) + (o * .5 + rgb('#d8b98c') * .5) * k, 0, 1)


FUR = {'girl': [1620, 1828, 420, 208], 'boy': [1140, 1700, 420, 208]}  # box of the fur collar, free in the pictures of girl and boy
def sewn(pat, m, draw, c):
    """What is silver thread on the cold side: of waves, mountains and steps only the light lines, not the bands between them."""
    return pat * (1 - m) if draw is waves and c is not LINES[1] or draw in (mountains, steps) and c @ LUM < .52 else np.maximum(pat, m)


for who in ('boy', 'girl'):
    B = {**boxes(who), 'fur': FUR[who]}; src, dark = (np.array(Image.open(f'{OUT}/dress_{who}{k}.webp').convert('RGBA').resize((2048, 2048))).astype('f4') / 255 for k in ('', '_cold'))
    for people, P in {**PEOPLES, **SECOND}.items():
        if sys.argv[1:] and people not in sys.argv[1:]: continue
        LINES = [rgb(x) for x in P['lines']]; warm, cold = src.copy(), dark.copy(); C = {'collar': P[who]['top'], 'long': P[who]['hem'], **P[who]}
        for key, names in SAME.items():
            for n in names:
                if n not in B or key not in C: continue
                x, y, w, h = B[n]; part = (slice(y, y + h), slice(x, x + w)); l = src[part][..., :3] @ LUM; keep = src[part][..., 3] > .5; ground = np.array(Image.fromarray((np.abs(src[part][..., :3] - .35).max(-1) > .03).astype('u1') * 255).filter(ImageFilter.MedianFilter(9))) > 0
                if who == 'boy' and key in ('top', 'shirt', 'arms') and people in SECOND: l = np.where(ground, l, np.median(l[ground])); ground[:] = True  # no kerchief lies over it
                if n == 'tunic': low = int(h * .60); l[low:] = l[low - (h - low):low]; l = l / np.maximum(blur(l, 40), .05) * .4  # weave from above instead of the leaves
                if n == 'skirt':  # weave of a neighbour instead of the patch
                    yy, xx = np.mgrid[0:h, 0:w]; m = step(1030, 1070, xx) * step(1330, 1290, xx) * step(355, 390, yy) * step(720, 690, yy); l = l * (1 - m) + np.roll(l, 320, 1) * m
                q = (l / max(1e-3, float(np.median(l[ground & keep]))))[..., None]; q = np.clip(q, .25, 1.7); col = np.broadcast_to(rgb(C[key]), l.shape + (3,)).copy(); pat = np.zeros_like(l)
                if key == 'hem':
                    draw, count, start = BORDER[people]; yy, xx = np.mgrid[0:h, 0:w].astype('f4'); start = start if who == 'boy' else start + .06
                    for m, c in draw(xx / w * count, (yy / h - start) / (.97 - start), h * (.97 - start) / (w / count)):
                        m = blur(np.clip(m * (yy / h > start) * 1., 0, 1), .8)[..., None]; col = col * (1 - m) + c * m; pat = sewn(pat, m[..., 0], draw, c)
                if key == 'top' and n == 'bodice' and people in SECOND:
                    draw, count, _ = BORDER[people]; yy, xx = np.mgrid[0:h, 0:w].astype('f4'); y0, y1 = (.44, .72) if who == 'boy' else (.60, .84); count = max(3, round(w / (h * (y1 - y0)) / 1.15 / 2) * 2 + 1)
                    for m, c in draw(xx / w * count, (yy / h - y0) / (y1 - y0), h * (y1 - y0) / (w / count)):
                        m = blur(np.clip(m * (yy / h > y0) * (yy / h < y1) * 1., 0, 1), .8)[..., None]; col = col * (1 - m) + c * m; pat = sewn(pat, m[..., 0], draw, c)
                bright = q ** {'hem': .9, 'scarf': .65, 'arms': .85}.get(key, 1); a = col * bright; warm[part][..., :3] = np.where(ground[..., None], a, src[part][..., :3])
                e = (col @ LUM)[..., None] * np.array([.50, .57, .76], 'f4') * .62 + col * np.array([.24, .26, .34], 'f4')
                e *= .72
                if people in SILVER:  # midnight blue instead of black, borders embroidered in silver
                    t = (col @ LUM)[..., None]; e = np.array([.085, .096, .165], 'f4') * (.75 + 1.1 * t); e = e + (np.array([.50, .52, .60], 'f4') * (.45 + .8 * t) - e) * pat[..., None]
                cold[part][..., :3] = np.where(ground[..., None], np.clip(e * bright, 0, 1), dark[part][..., :3])
                for A in (warm, cold):  # no seam of the old colour around the box
                    if y > 1: A[y - 2:y, x:x + w] = A[y, x:x + w]
                    A[y + h:y + h + 2, x:x + w] = A[y + h - 1, x:x + w]; A[y:y + h, x + w:x + w + 2] = A[y:y + h, x + w - 1:x + w]
                    if x > 1: A[y:y + h, x - 2:x] = A[y:y + h, x:x + 1]
        name = f"{people[:-2].replace('lindra', '')}-{who}-2".lstrip('-') if people in SECOND else f'{people}-{who}'
        if people in SECOND:
            if people == 'fjell-2':
                x, y, w, h = B['fur']; f = fur(who); f = np.tile(f, (1, w // f.shape[1] + 1, 1))[:, :w]; f = np.array(Image.fromarray((f * 255).astype('u1')).resize((w, h))).astype('f4') / 255; f = f * (.62 + .38 * step(0, .35, np.linspace(0, 1, h)))[:, None, None]; warm[y:y + h, x:x + w, :3] = f; cold[y:y + h, x:x + w, :3] = (f @ LUM)[..., None] * np.array([.60, .58, .60], 'f4'); warm[y:y + h, x:x + w, 3] = cold[y:y + h, x:x + w, 3] = 1
            if who == 'boy' and people != 'fjell-2':  # cloth around the shoulders: weave of the bodice, border of the people along the edge
                x, y, w, h = B['fur']; bx, by, bw, bh = B['bodice']; l = src[by + 300:by + 300 + h, bx + 100:bx + 100 + w, :3] @ LUM; q = np.clip(l / np.median(l), .4, 1.6)[..., None]; col = np.broadcast_to(rgb(CAPE[people]), (h, w, 3)).copy(); yy, xx = np.mgrid[0:h, 0:w].astype('f4'); draw, _, _ = BORDER[people]; y0, y1, count = .44, .97, 9; pat = np.zeros((h, w), 'f4')
                for m, c in draw(xx / w * count, (yy / h - y0) / (y1 - y0), 2.0 * (y1 - y0)): m = np.clip(m * (yy / h > y0) * 1., 0, 1)[..., None]; col = col * (1 - m) + c * m; pat = sewn(pat, m[..., 0], draw, c)
                f = col * q; at = (slice(y - 2, y + h + 2), slice(x - 2, x + w + 2)); f = np.pad(f, ((2, 2), (2, 2), (0, 0)), 'edge'); warm[at][..., :3] = f; cold[at][..., :3] = (f @ LUM)[..., None] * np.array([.36, .41, .55], 'f4') + f * .17 if people not in SILVER else np.array([.085, .096, .165], 'f4') * np.pad(q, ((2, 2), (2, 2), (0, 0)), 'edge') * (1 - (p_ := np.pad(pat, ((2, 2), (2, 2)), 'edge')[..., None])) + np.array([.50, .52, .60], 'f4') * p_; warm[at][..., 3] = cold[at][..., 3] = 1
            own = boxes(name)
            for n, c in {**{n: np.broadcast_to(rgb(c), (4, 4, 3)) for n, c in PLAIN.get(name, {}).items()}, **{n: blade(own[n][2], own[n][3], c, n != 'leaf') for n, c in BLADES.get(name, {}).items()}}.items():
                x, y, w, h = own[n]; f = np.array(Image.fromarray((c * 255).astype('u1')).resize((w + 4, h + 4))).astype('f4') / 255; at = (slice(y - 2, y + h + 2), slice(x - 2, x + w + 2)); warm[at][..., :3] = f; cold[at][..., :3] = (f @ LUM)[..., None] * np.array([.34, .37, .50], 'f4') + f * .22; warm[at][..., 3] = cold[at][..., 3] = 1
            warm, cold = (np.array(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1'), 'RGBA').resize((1024, 1024), Image.LANCZOS)).astype('f4') / 255 for a in (warm, cold))
        for k, a in (('', warm), ('_cold', cold)): Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1'), 'RGBA').save(f'{OUT}/dress_{name}{k}.webp', quality=88, method=4, exact=True)
        print(name)
