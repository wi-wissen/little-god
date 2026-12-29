"""The four drawings of a head sheet as cameras: where a place in space lies in each picture, and what in the pictures is hair, skin or background."""
import json
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = (900, 800)  # part of a quarter picture that is used


def numbers(name):
    """The sheet of a person (scripts/people/<name>.mjs) without its functions."""
    file = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'{name}.mjs'); return json.loads(subprocess.run(['node', '--input-type=module', '-e', f'import({json.dumps(file)}).then((m) => console.log(JSON.stringify(m.SHEET)))'], capture_output=True, text=True, check=True).stdout)


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def blur(a, s):
    """Soft picture (any number of channels): small Gauss, or four box means one after the other."""
    a = a.astype('f4')
    if s < 2.5:
        r = int(s * 3 + 1); q = np.exp(-(np.arange(-r, r + 1) / s) ** 2 / 2); q /= q.sum()
        for ax in (0, 1):
            pad = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(a.ndim)], 'edge'); n = a.shape[ax]; a = sum(w * np.take(pad, range(i, i + n), ax) for i, w in enumerate(q)).astype('f4')
        return a
    r = max(1, round((np.sqrt(3 * s * s + 1) - 1) / 2))
    for ax in (0, 1, 0, 1, 0, 1, 0, 1):
        n = a.shape[ax]; c = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(a.ndim)], 'edge'), ax, dtype='f8'); a = ((np.take(c, range(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, range(n), ax)) / (2 * r + 1)).astype('f4')
    return a


def look(a, x, y):
    """Bilinear value of a picture at places (large ones in strips, to save memory)."""
    if x.ndim == 2 and x.size > 600000: return np.concatenate([look(a, x[i:i + 128], y[i:i + 128]) for i in range(0, len(x), 128)])
    h, w = a.shape[:2]; x, y = np.clip(x, 0, w - 1.001), np.clip(y, 0, h - 1.001); i, j = y.astype(int), x.astype(int); f, g = y - i, x - j
    if a.ndim == 3: f, g = f[..., None], g[..., None]
    return (a[i, j] * (1 - g) + a[i, j + 1] * g) * (1 - f) + (a[i + 1, j] * (1 - g) + a[i + 1, j + 1] * g) * f


def curve(p, n=10):
    p = np.array(p, float); o = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for t in np.arange(n) / n: o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [p[-1]])


def fill(c, k):
    """Holes take the colours around them: the known part is halved again and again, the rest comes from the coarser picture."""
    h, w = k.shape; c, k = c.astype('f4'), k.astype('f4')
    if min(h, w) < 4: return np.broadcast_to((c * k[..., None]).sum((0, 1)) / max(k.sum(), 1e-6), c.shape).astype('f4')
    a, b = np.pad(c * k[..., None], [(0, h % 2), (0, w % 2), (0, 0)]), np.pad(k, [(0, h % 2), (0, w % 2)]); two = lambda q: q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2]; s, t = two(a), two(b)
    low = fill(s / np.maximum(t, 1e-6)[..., None], np.minimum(t, 1)); up = np.stack([np.array(Image.fromarray(low[..., i], 'F').resize((b.shape[1], b.shape[0]), Image.BILINEAR)) for i in range(c.shape[2])], -1)[:h, :w]
    return c * k[..., None] + up * (1 - k[..., None])


class View:
    def __init__(self, name, v, at, sheet, sheet_pale=False):
        self.name, self.k, self.c, self.at = name, v['k'], v['c'], np.array(at)
        t, p = v['yaw'], v['tilt']; self.right = np.array([np.cos(t), 0, -np.sin(t)]); self.up = np.array([-np.sin(p) * np.sin(t), np.cos(p), -np.sin(p) * np.cos(t)]); self.to = np.array([np.cos(p) * np.sin(t), np.sin(p), np.cos(p) * np.cos(t)]); r = v.get('roll', 0); self.right, self.up = np.cos(r) * self.right - np.sin(r) * self.up, np.sin(r) * self.right + np.cos(r) * self.up
        x, y = v['from']; im = sheet.crop((x, y, x + SIZE[0], y + SIZE[1])); self.right, self.up, self.to = (a.astype('f4') for a in (self.right, self.up, self.to)); self.at = self.at.astype('f4'); self.rgb = np.array(im).astype('f4') / 255
        poly = lambda l: ImageDraw.Draw(m).polygon([tuple(q) for q in l], fill=255)
        m = Image.new('L', SIZE, 0); [poly(l) for l in v['skin']]; self.skin = np.array(m) > 127
        m = Image.new('L', SIZE, 0); [poly(l) for l in v.get('cover', [])]; self.cover = np.array(m) > 127  # braids and clothes before the skin
        m = Image.new('L', SIZE, 0); [poly(l) for l in v.get('beard', [])]; self.beard = np.array(m) > 127  # a short beard belongs to the skin and is painted on it
        for l in v.get('bare', []): ImageDraw.Draw(m).polygon([tuple(q) for q in l], fill=0)  # mouth between moustache and beard
        self.beard = np.array(m) > 127
        c = self.rgb; self.ground = c[2:12, 2:12].mean((0, 1)); d = np.abs(c - self.ground).max(-1); self.solid = step(.06, .28, d)  # how much is not background
        if sheet_pale: self.solid = np.maximum(self.solid, 1 - step(.45, .85, blur((d < .05).astype('f4'), 2.5)))  # light hair before a light ground: only what is even belongs to the ground

    def spot(self, p):
        q = p - self.at; return self.c[0] + q @ self.right / self.k, self.c[1] - q @ self.up / self.k


def views(D):
    global SIZE; SIZE = tuple(D.get('size', SIZE)); s = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..', D['drawing'])).convert('RGB'); return {n: View(n, v, D['at'], s, D.get('pale', False)) for n, v in D['views'].items()}


def cell(D, i):
    """Picture i of the drawn expressions as (512, 512, 3)."""
    r = D['rest']; s = r['size']; im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..', r['drawing'])).convert('RGB'); return im.crop((i % 4 * s, i // 4 * s, (i % 4 + 1) * s, (i // 4 + 1) * s))


def at_rest(D, front):
    """The front view with the face at rest (picture 1 of the expressions) in the frame of the head sheet; freckles and pores come from the larger drawing."""
    r = D['rest']; q = front.k / r['k']; im = cell(D, 0).transform(SIZE, Image.AFFINE, (q, 0, r['c'][0] - front.c[0] * q, 0, q, r['c'][1] - front.c[1] * q), Image.BICUBIC); return np.array(im).astype('f4') / 255
