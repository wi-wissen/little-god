"""Cuts the surfaces of the buildings out of the two sheets good.webp and evil.webp (4 x 4 materials, same pattern in the same places).

Run:  python3 scripts/textures/cut.py            (needs numpy and pillow, about 40 s; writes public/textures/* and LAYERS in surfaces.js)

Good and evil lie on top of each other as one picture with six channels, so both get the same seams. Rows of tiles, blocks and boards
are laid anew course by course, everything else is quilted; both ways the result repeats without a seam.
height.webp has the same cells once more as heights (bright is high). It goes along as a seventh channel through every cut, but never has a say where
a cut lies, so the colours stay as they are to the last bit. The relief comes from it, good and evil share it.
"""
import os
import re

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'public', 'textures')
CELL, PX, W = 512, 1024, np.array([.3, .6, .1], np.float32)
rng = np.random.default_rng(7)
rng_quiet = np.random.default_rng(1)  # must not disturb the other one
good, evil = [np.asarray(Image.open(os.path.join(HERE, n)).convert('RGB')).astype(np.float32) for n in ('good.webp', 'evil.webp')]
layers = {}
high = None  # sheet of the heights, only for the buildings (land.py takes over these tools without it)


# ---------- small helpers ----------
def lum(a):
    return a[..., :3] @ W


def blur(a, r):
    """Gauss, the picture repeats at its edges."""
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.fftfreq(a.shape[1])[None]
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * r * r * (fx * fx + fy * fy)))).astype(np.float32)


def blur_open(a, r):
    """Gauss for a picture that does not repeat."""
    return blur(np.pad(a, 96, mode='reflect'), r)[96:-96, 96:-96]


def resize(a, w, h):
    return np.dstack([np.asarray(Image.fromarray(a[..., i]).resize((int(w), int(h)), Image.LANCZOS)) for i in range(a.shape[2])])


def flat(a, r=70, k=1.):
    """Takes the slow light and dark out, good and evil on their own."""
    parts = [a[..., i:i + 3] for i in (0, 3)]
    return np.dstack([s * (1 + k * (lum(s).mean() / blur_open(lum(s), r) - 1))[..., None] for s in parts] + [a[..., 6:]])


def apart(a, b):
    """How different two pictures are; the heights do not count."""
    return ((a[..., :6] - b[..., :6]) ** 2).sum(2)


def cell(row, col, margin=5):
    """One material, evil moved by up to 8 px until its edges meet the good ones."""
    g, e = [q[row * CELL + margin:(row + 1) * CELL - margin, col * CELL + margin:(col + 1) * CELL - margin].copy() for q in (good, evil)]

    def edges(a):
        d = np.hypot(*np.gradient(blur(lum(a) / (blur_open(lum(a), 30) + 5), 1.2)))
        return (d - d.mean()) / d.std() * np.outer(np.hanning(a.shape[0]), np.hanning(a.shape[1]))
    match = np.real(np.fft.ifft2(np.fft.fft2(edges(g)) * np.conj(np.fft.fft2(edges(e)))))
    _, y, x = max((match[y, x], y, x) for y in range(-8, 9) for x in range(-8, 9))
    all_ = [g, np.roll(e, (y, x), (0, 1))]
    if high is not None:
        t = high[row * CELL + margin:(row + 1) * CELL - margin, col * CELL + margin:(col + 1) * CELL - margin]
        a, b = edges(g), edges(np.repeat(t[..., None], 3, 2) + rng_quiet.random(t.shape + (1,)) * .01)
        match = np.real(np.fft.ifft2(np.fft.fft2(a) * np.conj(np.fft.fft2(b)))) / np.sqrt((a * a).sum() * (b * b).sum())
        best, y, x = max((match[y, x], y, x) for y in range(-8, 9) for x in range(-8, 9))
        print(f'  heights of cell {row},{col}: moved by {x},{y} px, agreement {best:.2f}')
        all_.append(np.roll(t, (y, x), (0, 1)) if best > .2 else t)
    return np.dstack(all_)[4:-4, 4:-4]


def cut(error, soft=2.5):
    """Share of the new picture (0 left, 1 right) along the cheapest path from top to bottom."""
    h, w = error.shape
    cost = error.copy()
    for y in range(1, h):
        p = np.pad(cost[y - 1], 1, constant_values=1e9)
        cost[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    x, share, at = int(cost[-1].argmin()), np.zeros((h, w), np.float32), np.arange(w)
    for y in range(h - 1, -1, -1):
        share[y] = np.clip((at - x) / soft + .5, 0, 1)
        if y:
            low = max(0, x - 1)
            x = low + int(cost[y - 1][low:x + 2].argmin())
    return share


# ---------- two ways to make a picture that repeats ----------
def quilt(src, p=230, ov=70, tries=260):
    """Patches of p px with ov px overlap, on a torus."""
    n = int(np.ceil(PX / (p - ov)))
    step, out, done, last = PX / n, np.zeros((PX, PX, src.shape[2]), np.float32), np.zeros((PX, PX), bool), []
    rest = np.ones((p, p - ov), np.float32)
    for j in range(n):
        for i in range(n):
            ix = np.ix_((np.arange(p) + round(j * step)) % PX, (np.arange(p) + round(i * step)) % PX)
            old, there, best = out[ix], done[ix], None
            for _ in range(tries):
                y, x = rng.integers(0, src.shape[0] - p + 1), rng.integers(0, src.shape[1] - p + 1)
                d = apart(src[y:y + p:3, x:x + p:3], old[::3, ::3])[there[::3, ::3]]
                near = sum(abs(y - a) + abs(x - b) < p * .45 for a, b in last[-n - 2:])
                e = (d.mean() if d.size else rng.random()) * (1 + .6 * near)
                if best is None or e < best[0]:
                    best = (e, y, x)
            _, y, x = best
            last.append((y, x))
            new = src[y:y + p, x:x + p]
            e, m = apart(new, old), np.ones((p, p), np.float32)
            if i:
                m = np.minimum(m, np.hstack([cut(e[:, :ov]), rest]))
            if i == n - 1:
                m = np.minimum(m, np.hstack([rest, cut(e[:, ::-1][:, :ov])[:, ::-1]]))
            if j:
                m = np.minimum(m, np.vstack([cut(e[:ov].T).T, rest.T]))
            if j == n - 1:
                m = np.minimum(m, np.vstack([rest.T, cut(e[::-1][:ov].T).T[::-1]]))
            m[~there] = 1
            out[ix] = old * (1 - m[..., None]) + new * m[..., None]
            done[ix] = True
    return out


def strips(src, spans, ov, mirror=False, turn=False):
    """One strip per course (from row a to row b), all of the same height, with a margin of ov px above and below."""
    h, out = int(round(np.mean([b - a for a, b in spans]))), []
    wide = np.pad(src, ((ov * 2, ov * 2), (0, 0), (0, 0)), mode='edge')
    for a, b in spans:
        k = (b - a) / h
        s = resize(wide[int(a - ov * k) + ov * 2:int(b + ov * k) + ov * 2], src.shape[1], h + 2 * ov)
        out.append(s)
        if mirror:
            out.append(s[:, ::-1])
        if turn:  # upside down and a little longer: other boards from the same tree
            out += [s[::-1, ::-1], resize(s, s.shape[1] * 1.35, s.shape[0]), resize(s[::-1], s.shape[1] * 1.2, s.shape[0])]
    return h, out


def between(ys):
    return list(zip(ys[:-1], ys[1:]))


def courses(src, spans, rows, length, ov=12, seg=(230, 330), vo=34, mirror=False, turn=False, pitch=None, phase=0, knots=0.):
    """Lays courses out of pieces of the strips. pitch: width of a tile, pieces start at whole tiles. knots: how much a dark spot costs, more each time it is used."""
    h, A = strips(src, spans, ov, mirror, turn)
    dark = [np.clip((np.median(blur_open(lum(s), 5)) - blur_open(lum(s), 5)) / 30 - .5, 0, 1)[ov + 8:h + ov - 8].mean(0) for s in A]
    used = [np.zeros(s.shape[1], np.float32) for s in A]

    def price(q, o, w):
        return knots * float((dark[q][o:o + w] * (1 + 2 * used[q][o:o + w])).sum() + .06 * used[q][o:o + w].sum()) if knots else 0.

    def row(first):
        out = head = None
        while out is None or out.shape[1] < length + vo:
            left = length + vo - (out.shape[1] if out is not None else 0)
            w = int(rng.integers(*seg))
            if pitch:
                w = pitch * max(2, round(w / pitch)) + vo
            if left + vo - w < 120:
                w = left + vo
            w = min(w, src.shape[1] - (2 * pitch if pitch else 20))
            best = None
            for t in range(90):
                q = first % len(A) if out is None and not knots else int(rng.integers(0, len(A)))
                s = A[q]
                room = s.shape[1] - w
                o = phase % pitch + pitch * int(rng.integers(0, max(1, (room - phase % pitch) // pitch + 1))) if pitch else int(rng.integers(0, room + 1))
                if o > room:
                    continue
                e = apart(s[:, o:o + vo], out[:, -vo:]) if out is not None else np.zeros((s.shape[0], vo), np.float32)
                v = e.mean() + price(q, o, w)
                if out is not None and out.shape[1] - vo + w >= length + vo:
                    v += apart(s[:, o + w - vo:o + w], head).mean()
                if best is None or v < best[0]:
                    best = (v, q, o, e)
            _, q, o, e = best
            s = A[q]
            used[q][o:o + w] += 1
            if out is None:
                out, head = s[:, o:o + w].copy(), s[:, o:o + vo].copy()
                continue
            m = cut(e)[..., None]
            out = np.hstack([out[:, :-vo], out[:, -vo:] * (1 - m) + s[:, o:o + vo] * m, s[:, o + vo:o + w]])
        out = out[:, :length + vo]
        m = cut(apart(out[:, -vo:], out[:, :vo]))[..., None]
        out[:, :vo] = out[:, -vo:] * (1 - m) + out[:, :vo] * m
        return np.roll(out[:, :length], pitch * int(rng.integers(0, 9)) if pitch else int(rng.integers(0, length)), 1)
    R = [row(r * 2 + 1 if mirror else r) for r in range(rows)]
    out = np.concatenate([r[ov:ov + h] for r in R])
    for r in range(rows if ov else 0):
        up, down = R[r - 1][h:h + 2 * ov], R[r][:2 * ov]
        m = cut(apart(up, down).T).T[..., None]
        out[(np.arange(2 * ov) - ov + r * h) % len(out)] = up * (1 - m) + down * m
    return out


# ---------- the four pictures of a surface ----------
def fit(a):
    """To PX x PX without losing the repetition."""
    if a.shape[:2] == (PX, PX):
        return a
    b = 24
    a = resize(np.pad(a, ((b, b), (b, b), (0, 0)), mode='wrap'), round(PX * (a.shape[1] + 2 * b) / a.shape[1]), round(PX * (a.shape[0] + 2 * b) / a.shape[0]))
    y, x = (a.shape[0] - PX) // 2, (a.shape[1] - PX) // 2
    return a[y:y + PX, x:x + PX]


def picture(kind, name, a, quality):
    os.makedirs(os.path.join(OUT, kind), exist_ok=True)
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(os.path.join(OUT, kind, f'{name}.webp'), quality=quality)


def save(kind, a, size, keep, rough, strength=5, joint=1., wet=(95, 190), vary=1., deep_by=0.):
    """size: metres · keep: see LAYERS · rough, wet: roughness from dark to bright when good, evil (water in the hollows, moss is dull) · joint: how far joints lead in the change · vary: how much stones differ in time · deep_by: metres between the lowest and the highest place of the height sheet, 0: relief from the colour as before"""
    a = np.clip(fit(a), 0, 255)
    c, e = a[..., :3], a[..., 3:6]
    g = c @ W
    h = (blur(g, 1.2) * .45 + blur(g, 4) * .55 - blur(g, 30) * .8) * strength / 40
    if deep_by:
        t = a[..., 6] / 255
        h = (blur(t, .8) - .5 * blur(t, 60)) * deep_by * PX / size  # in px, so that slopes are true
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2
    if deep_by:  # edges are steep, but no wall
        k = 1 / np.sqrt(1 + (dx * dx + dy * dy) / 1.4 ** 2)
        dx, dy = dx * k, dy * k
    print(f'  {kind}: mean slope {np.sqrt((dx * dx + dy * dy).mean()):.3f}')
    z, s = 1 / np.sqrt(1 + dx * dx + dy * dy), np.clip((g - g.mean()) / (3 * g.std()) * .5 + .5, 0, 1)
    picture(kind, 'color', c, 88)
    picture(kind, 'relief', np.dstack([(.5 - dx * z * .5) * 255, (.5 - dy * z * .5) * 255, rough[0] + (rough[1] - rough[0]) * s]), 90)
    # The change begins where the good one is darker than what is around (joints), goes on where moss grows and water runs, then takes the faces
    l = e @ W
    deep = np.clip(((blur(g, 16) - blur(g, 1.5)) / (1.5 * g.std()) - .25) * 1.3, 0, 1)
    moss = np.clip((blur(e[..., 1] - np.maximum(e[..., 0], e[..., 2]), 2) + 1) / 14, 0, 1)
    dim = (l + 8) / (g + 8)
    runs = np.clip((blur(dim, 40) / blur(dim, 4) - 1.08) * 3, 0, 1)
    m = np.clip(np.maximum(deep * .85, 1.7 * blur(deep, 6)), 0, 1) * joint
    m = np.maximum(m, .6 * np.clip(np.maximum(moss, runs), 0, 1))
    face = blur(g, 22)
    face = np.clip((face - face.mean()) / (4 * face.std()) * vary + .5, 0, 1)
    picture(kind, 'evil', e, 88)
    picture(kind, 'mask', np.dstack([255 * (1 - m), 255 * face, wet[0] + (wet[1] - wet[0]) * np.clip(np.maximum(moss, .8 * s) - .5 * runs, 0, 1)]), 90)
    mean = [[round(float(v), 3) for v in ((q / 255) ** 2.2).mean((0, 1))] for q in (c, e)]
    layers[kind] = f'  {kind}: {{ size: {size}, keep: {keep}, mean: {mean[0]}, evil: {mean[1]} }},'
    print(layers[kind], flush=True)


# ---------- the surfaces ----------
high = np.asarray(Image.open(os.path.join(HERE, 'height.webp')).convert('L')).astype(np.float32)


def plaster():
    a = flat(cell(0, 0), 90, .8)
    c, tone = a[..., :3], np.array([238, 215, 184], np.float32)  # the sheet is greenish, wanted is warm cream
    g = (c @ W)[..., None]
    c = g * tone / (tone @ W) * (1 + .25 * ((c / g) / (c / g).mean((0, 1)) - 1))
    e, sodden = a[..., 3:6], np.array([172, 158, 130], np.float32)  # the same for the evil one, moss stays green
    hue = e / (e @ W)[..., None]
    e = (e @ W)[..., None] * sodden / (sodden @ W) * (1 + .7 * (hue / np.median(hue, (0, 1)) - 1))
    return quilt(np.dstack([c, e, a[..., 6]]), p=300, ov=100)


def metal():
    a = quilt(flat(cell(2, 1), 45), p=250, ov=90)
    l = lum(a[..., 3:6])[..., None]
    a[..., 3:6] *= (l.mean() / l) ** .65
    return a


def wood():
    # Only the inside of the boards; the joints of the sheet are neither straight nor whole
    h, spans = 128, [(6, 86), (104, 213), (231, 342), (360, 490)]
    src = cell(1, 1)
    for i in range(6):  # all boards of one tone, or every piece would show
        whole = src[..., i].mean()
        for a, b in spans:
            t = src[a:b, :, i]
            slow = blur(np.pad(t.mean(0)[None], ((0, 0), (96, 96)), mode='reflect'), 40)[0, 96:-96]
            src[a:b, :, i] = t * whole / slow
    a = courses(src, spans, 10, 1280, ov=0, seg=(380, 470), vo=70, turn=True, knots=60.)
    a = fit(resize(a, 1280, 10 * h))
    y = np.arange(PX) * 10 / PX
    d = np.abs(y - np.round(y)) * h  # px to the next joint
    tone = 1 + .16 * (rng.random(10)[np.minimum(y.astype(int), 9)] - .5)
    line = 1 - .82 * np.exp(-(d / 1.6) ** 2) - .22 * np.exp(-(d / 7) ** 2)
    b = a * (tone * line)[:, None, None]
    b[..., 6] = a[..., 6] - 150 * np.exp(-(d / 5) ** 2)[:, None]  # the joints between the boards, rounded
    return b


def marble():
    a = quilt(flat(cell(2, 2), 110, .6), p=300, ov=110)
    e = a[..., 3:6]
    a[..., 3:6] = e + (np.median(e, (0, 1)) - e) * .5  # calmer veins
    return a


save('plaster', plaster(), 3.2, .45, (215, 245), 5, .5, vary=.2, deep_by=0.05)
save('stone', courses(flat(cell(0, 1), 110, .6), between([65, 189, 311, 435]), 10, 1230, mirror=True), 2.75, .4, (205, 235), 4, deep_by=0.05)
save('stone_fine', quilt(flat(cell(0, 2), 80, .9), p=270, ov=90), 1.6, .15, (205, 232), 4, .4, vary=.2, deep_by=0.02)
save('stone_rough', quilt(resize(cell(0, 3), 376, 376), p=210, ov=64), 2.4, .4, (205, 238), 5, .8, deep_by=0.075)
save('roof', courses(flat(cell(1, 0), 90, .7), between([75, 199, 330, 464]), 6, 840, ov=26, seg=(200, 340), vo=22, pitch=84, phase=25), 1.95, .55, (190, 225), 6, deep_by=0.075)
save('wood', wood(), 2.0, .35, (150, 195), 3, .45, deep_by=0.022)
save('paving', quilt(resize(cell(1, 2), 420, 420), p=250, ov=84, tries=500), 2.2, .45, (180, 230), 4, .35, deep_by=0.045)
save('cloth', quilt(cell(1, 3), p=230, ov=60, tries=700), .5, .1, (228, 245), 3, .2, (215, 235), .2)
save('turf', quilt(flat(cell(2, 0), 80, .8), p=230, ov=80), 1.6, .6, (232, 245), 5, .6, (200, 235), .4)
save('metal', metal(), 1.0, .15, (150, 95), 3, .4, (75, 120), .2, deep_by=0.02)
save('marble', marble(), 3.2, .45, (120, 155), 2, .8, (60, 130), .3)

path = os.path.join(ROOT, 'src', 'render', 'models', 'surfaces.js')
text = open(path).read()
text, n = re.subn(r'(export const LAYERS = \{\n).*?(\n\};)', lambda m: m[1] + '\n'.join(layers.values()) + m[2], text, count=1, flags=re.S)
assert n == 1, 'LAYERS not found in surfaces.js'
open(path, 'w').write(text)
