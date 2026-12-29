"""Cuts figures out of our own drawings on plain grey ground (raw): soft hair, no grey rim, no shadow on the floor."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def blur(a, r):
    """Three boxes, close to a Gaussian of r"""
    n, a = max(1, round(r)), np.asarray(a, np.float32)
    for _ in range(3):
        for ax in (0, 1):
            pad = [(0, 0)] * a.ndim
            pad[ax] = (n + 1, n)
            c = np.cumsum(np.pad(a, pad, mode='edge'), ax, dtype=np.float64)
            size = a.shape[ax]
            a = ((np.take(c, range(2 * n + 1, 2 * n + 1 + size), ax) - np.take(c, range(size), ax)) / (2 * n + 1)).astype(np.float32)
    return a


def ground(rgb, mask):
    """The grey ground behind the figure: a smooth surface through all pixels of `mask`"""
    h, w = mask.shape
    y, x = np.mgrid[0:h, 0:w]
    x, y = x / w - 0.5, y / h - 0.5
    terms = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    at = np.flatnonzero(mask)[:: max(1, mask.sum() // 20000)]
    k, *_ = np.linalg.lstsq(terms.reshape(-1, 6)[at], rgb.reshape(-1, 3)[at], rcond=None)
    return terms @ k


def flood(free):
    """Free pixels that hang together with the edge"""
    h, w = free.shape
    im = Image.fromarray(np.pad(np.where(free, 0, 255).astype(np.uint8), 1)).copy()
    ImageDraw.floodfill(im, (0, 0), 128)
    return np.asarray(im)[1:-1, 1:-1] == 128


def parts(mask):
    """Connected parts of a mask, as lists of flat places"""
    h, w = mask.shape
    left, out = mask.copy().ravel(), []
    for start in np.flatnonzero(left):
        if not left[start]:
            continue
        left[start] = False
        part, i = [start], 0
        while i < len(part):
            p = part[i]
            i += 1
            for q, ok in ((p - 1, p % w), (p + 1, (p + 1) % w), (p - w, p >= w), (p + w, p < (h - 1) * w)):
                if ok and left[q]:
                    left[q] = False
                    part.append(q)
        out.append(np.array(part))
    return out


def cut(img, tol=13, grey=False, floor=0.0, span=None, wet=False):
    """RGB picture → RGBA. span: columns the figure keeps to, where its neighbours come close; tol: how far the ground may differ, floor: share of the height at the bottom in which grey shadows go, grey: the figure is grey itself, wet: drawn in the rain, where mist, streaks and a puddle lie on the ground"""
    rgb = np.asarray(img.convert('RGB')).astype(np.float32)
    h, w, _ = rgb.shape
    rim = np.zeros((h, w), bool)
    rim[:4] = rim[-4:] = True
    rim[:, :4] = rim[:, -4:] = True
    med = np.median(rgb[:6].reshape(-1, 3) if span else rgb[rim], 0)  # between neighbours only the air above is sure to be ground
    near = np.abs(rgb - med).max(-1) < 26
    for _ in range(3):
        base = ground(rgb, near)
        d = np.sqrt(((rgb - base) ** 2).sum(-1))
        near = flood(d < tol + 4)
    shade = np.zeros_like(near)
    if floor:  # a shadow has the colour of the ground, only darker
        k = rgb.sum(-1) / np.maximum(base.sum(-1), 1)
        pale = np.sqrt(((rgb - base * k[..., None]) ** 2).sum(-1)) < 11
        even = blur(np.abs(rgb - blur(rgb, 1)).max(-1), 2) < 2.6  # paws have hair, shadows have none
        shade = even & pale & (k > 0.42) & (np.arange(h)[:, None] > h * (1 - floor))
    out = flood((d < tol) | shade)
    # places closed in by hair, or between the legs: the ground is even there, grey fur is not
    rough = np.abs(rgb - blur(rgb, 1)).max(-1)
    for p in parts((d < tol * 0.9) & ~out):
        even = np.median(rough.ravel()[p])
        if np.median(d.ravel()[p]) < 7.5 and (len(p) >= 12 and not grey or len(p) >= 120 and even < 3.2):
            out.ravel()[p] = True
    if wet:  # mist, streaks and splashes are light and cold, fur is warm or dark; the puddle is as cold, only darker
        light, low = blur(rgb, 1).sum(-1) / np.maximum(base.sum(-1), 1), np.arange(h)[:, None] > h * 0.93
        cold = (rgb[..., 0] - rgb[..., 2] < (4 if grey else 12)) & (light > (0.8 if grey else 0.72)) | low & (rgb.max(-1) - rgb.min(-1) < 20) & (light > 0.4)
        out = flood(out | cold)
        for p in parts(cold & ~out):
            if len(p) >= 25 and np.median(d.ravel()[p]) < 40:
                out.ravel()[p] = True
        out = np.asarray(Image.fromarray((out * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))) > 0
    # firm inside, sure outside, between them the share of both colours
    solid = np.asarray(Image.fromarray((~out * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9))) > 0
    wide = np.asarray(Image.fromarray((~out * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    sure = solid & (d > 28)
    num, den = np.zeros_like(rgb), np.zeros((h, w), np.float32)
    for r in (3, 9, 27):
        s = blur(sure.astype(np.float32), r)
        num += blur(rgb * sure[..., None], r) / r ** 2
        den += s / r ** 2
    fore = num / np.maximum(den, 1e-5)[..., None]
    way = fore - base
    a = ((rgb - base) * way).sum(-1) / np.maximum((way ** 2).sum(-1), 150)
    a = np.clip((a - 0.06) / 0.8, 0, 1)
    a = np.where(solid, 1, np.where(wide, a, 0))
    if floor:
        a = np.where(shade & ~solid, 0, a)
    if span:
        a[:, :max(0, span[0])] = 0
        a[:, span[1]:] = 0
    # only the figure itself: no drops in the air, nothing of its neighbours
    keep = max(parts(a > 0.08), key=len)
    body = np.zeros(h * w, bool)
    body[keep] = True
    a = np.where(body.reshape(h, w), a, 0)
    clean = (rgb - base * (1 - a[..., None])) / np.maximum(a, 0.12)[..., None]
    clean = np.where(a[..., None] > 0.98, rgb, clean)
    if wet:  # what still shines at the rim is ground, not fur
        inner = np.asarray(Image.fromarray(((a > 0.5) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(11))) > 0
        deep = blur(inner.astype(np.float32), 5)[..., None]
        fur = blur(rgb * inner[..., None], 5) / np.maximum(deep, 0.02)
        glare = np.clip((clean.sum(-1) - fur.sum(-1)) / 3 - 14, 0, 30)[..., None] / 30 * (~inner)[..., None] * (deep > 0.02)
        clean = clean * (1 - glare) + fur * glare
        a = np.where((deep[..., 0] <= 0.02) & (clean.mean(-1) > 135), 0, a)
    return Image.fromarray(np.dstack([np.clip(clean, 0, 255), a * 255]).astype(np.uint8), 'RGBA')


def box_of(img, least=40):
    a = np.asarray(img)[..., 3] > least
    ys, xs = np.nonzero(a)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
