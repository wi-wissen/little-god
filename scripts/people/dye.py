"""Clothes from the body sheet. Before the bake: python3 -I scripts/people/dye.py <name> folds   measures the folds of the skirt (<name>-folds.bin)
After the bake: python3 -I scripts/people/dye.py <name>   dyes dress_<name>.webp and its cold counterpart dress_<name>_cold.webp
For a variant: python3 -I scripts/people/dye.py <name> as <dress>   uses BODY.dresses[<dress>] (garment: ground colour) and writes dress_<dress>.webp"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from views import blur, fill, look, numbers, step, views  # noqa: E402

name = sys.argv[1]; SHEET = numbers(name); D = SHEET['body']; K, F, Sx, R, G = D['k'], D['front'], D['side'], D['rear'], D['floor']; Z = D.get('zoom', 3); N = 2048; LUM = np.array([.35, .5, .15], 'f4')
big = Image.open(os.path.join(HERE, '../..', D['drawing'])).convert('RGB'); W0, H0 = big.width, D.get('tall', 516); big = big.crop((0, 0, W0, H0)).resize((W0 * Z, H0 * Z), Image.LANCZOS).filter(ImageFilter.UnsharpMask(4, 35, 2)); rgb = np.array(big).astype('f4') / 255


if D.get('near'):
    import views as sheets; sheets.SIZE = (900, 1020); HEAD = views(SHEET)


def mask(view, cls, soft=1.5):
    m = Image.new('L', (W0 * Z, H0 * Z), 0)
    for p in D['seen'].get(view, {}).get(cls, []): ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in p], fill=255)
    if D.get('inset', {}).get(cls): m = m.filter(ImageFilter.MinFilter(2 * round(D['inset'][cls] * Z) + 1))  # stay further inside the outline: no rim light, no neighbour
    return step(.62, .98, np.array(m.filter(ImageFilter.GaussianBlur(soft * Z))).astype('f4') / 255)


def spots(p):
    """Places of the drawing for points in space: view, x, y, how much the surface faces it (function of the normal)."""
    y = G - p[..., 1] / K; level = G - p[..., 1] / K * D.get('sideLevel', 1); ys, yb = (v + np.interp(v, *np.array(D['shift'][q]).T) if q in D.get('shift', {}) else v for q, v in (('side', level), ('back', y)))  # shift: the views of a sheet do not always stand at one height
    return [('front', F + p[..., 0] / K, y, lambda n: n[..., 2]), ('back', R - p[..., 0] / K, yb, lambda n: -n[..., 2]), ('side', Sx + p[..., 2] / K, ys, lambda n: np.abs(n[..., 0]))]


def dye(cls, p, n, sharp=4, picture=rgb):
    """Colour of a garment at points p with normals n, and how well the drawing knows it."""
    global SEES
    s = np.zeros(p.shape[:-1], 'f4'); c = np.zeros(p.shape[:-1] + (picture.shape[2],), 'f4'); SEES = np.zeros(p.shape[:-1], 'f4')
    for view, x, y, face in spots(p):
        m = mask(view, cls, {'skirt': 4.5, 'bodice': 2.2, 'bodiceBack': 2.2, 'boots': 2}.get(cls, 1.5))
        if not m.any(): continue
        w = look(m, x * Z, y * Z) ** 2 * ((1 - step(.35, .75, np.abs(n[..., 2]))) if view == 'side' else 1) * (np.clip(face(n), 0, 1) ** sharp); c += look(picture, x * Z, y * Z) * w[..., None]; s += w; SEES = np.maximum(SEES, look(m, x * Z, y * Z) ** 2 * np.clip(face(n), 0, 1))
    for view, l in D.get('near', {}).get(cls, {}).items():  # the head sheet shows collar, brooch and helmet much finer; [1, x]: also mirrored
        v = HEAD[view]; m = Image.new('L', (900, 1020), 0); [ImageDraw.Draw(m).polygon([tuple(q) for q in o], fill=255) for o in l]; m = blur(np.array(m).astype('f4') / 255, 4); m = step(.6, .98, m)
        for flip in ((0, 1) if cls in D.get('twin', []) and view in ('side', 'three') else (0,)):
            q, nn = (p * [-1, 1, 1], n * [-1, 1, 1]) if flip else (p, n); x, y = v.spot(q); w = 6 * look(m, x, y) ** 2 * (np.clip(nn @ v.to, 0, 1) ** sharp); c += look(v.rgb, x, y) * w[..., None]; s += w
    return c / np.maximum(s, 1e-9)[..., None], s


def onCloth(p, k):
    """Metres over the cloth itself from the middle of its box, across and down: a woven pattern neither stretches in folds nor depends on a view."""
    out = []
    for ax in (1, 0):
        d = np.zeros(k.shape, 'f4'); a, b = [slice(None)] * 2, [slice(None)] * 2; a[ax], b[ax] = slice(1, None), slice(None, -1); a, b = tuple(a), tuple(b); l = np.linalg.norm(p[a] - p[b], axis=-1); d[a] = np.where(k[a] & k[b] & (l < .02), l, 0); t = np.cumsum(d, ax); w = k.sum(1 - ax); mid = int((np.arange(len(w)) * w).sum() / max(1, w.sum())); out.append(t - np.take(t, [mid], ax))
    return out


def drawing(o):
    """The whole drawing a patch comes from: that of the person, or `sheet`."""
    f = o.get('sheet', D['drawing']); SHEETS[f] = SHEETS[f] if f in SHEETS else np.array(Image.open(os.path.join(HERE, '../..', f)).convert('RGB')).astype('f4') / 255; return SHEETS[f]


def clothOf(o, p, k, picture=None, zoom=Z):
    """The same cloth from a clean place of the drawing, laid over the surface in its own scale. from: [x, y, w, h] on the sheet; raw: keep its light (tartan); size: how many times larger it is drawn there; even: higher = less of its folds; turn: degrees"""
    if picture is None and 'sheet' in o: picture, zoom = drawing(o), 1
    x, y, w, h = (round(v * zoom) for v in o['from']); q = (rgb if picture is None else picture)[y:y + h, x:x + w]; f = o.get('size', 1); q = q if f == 1 else np.stack([np.array(Image.fromarray(q[..., i], 'F').resize((round(q.shape[1] / f), round(q.shape[0] / f)), Image.BOX)) for i in range(3)], -1); h, w = q.shape[:2]; mid = np.median(q.reshape(-1, 3), 0)
    if not o.get('raw'): q = q / np.maximum(blur(q, min(w, h) / o.get('even', 5)), .02) * mid
    a = np.radians(o.get('turn', 0)); px, py = (v / K * zoom for v in onCloth(p, k)); px, py = px * np.cos(a) - py * np.sin(a), px * np.sin(a) + py * np.cos(a); out, sure = np.zeros(p.shape, 'f4'), np.zeros(p.shape[:-1], 'f4')
    for i, j in ((0, 0), (.5, .5), (.5, 0), (0, .5)):  # four layers of tiles hide each other's edges
        u, v = (px / w + i) % 1, (py / h + j) % 1; t = (np.minimum(u, 1 - u) * np.minimum(v, 1 - v) * 4 + 1e-4) ** (3 if not o.get('raw') else 12); out += look(q, u * (w - 1), v * (h - 1)) * t[..., None]; sure += t
    return out / sure[..., None], mid


if sys.argv[2:] == ['folds']:
    S = D['garments']['skirt']; A, V = 256, 40; a = np.arange(A) / A * 2 * np.pi; v = np.arange(V) / (V - 1); py = S['from'] + (S['to'] - S['from']) * v; tab = lambda k: np.interp(py, *np.array(S[k]).T)
    h, b, f = tab('half') * K, (tab('back') - Sx) * K, (tab('front') - Sx) * K; sn, cs = np.sin(a)[None], np.cos(a)[None]; p = np.stack([np.broadcast_to(h[:, None] * np.sign(sn) * np.abs(sn) ** .93, (V, A)), np.broadcast_to(((G - py) * K)[:, None], (V, A)), ((b + f) / 2)[:, None] + ((f - b) / 2)[:, None] * np.sign(cs) * np.abs(cs) ** .93], -1).astype('f4')
    n = np.broadcast_to(np.stack([sn, sn * 0, cs], -1), p.shape).astype('f4'); c, s = dye('skirt', p, n); lum = fill(c, (s > 1e-5).astype('f4')) @ LUM; stop = int(np.argmax(py > S.get('plain', 392))); lum[stop:] = lum[stop - 3:stop].mean(0)
    wide = lambda q, w: blur(np.concatenate([q] * 3, 1), w)[:, A:2 * A]; rel = wide(lum, 2.4) / wide(lum, 11) - 1; grow = step(-.05, .75, v)[:, None]; relief = np.clip(rel * .11, -.026, .022) * grow; relief = wide(relief, 1.6)
    w = a + .22 * np.sin(a * 3 + 1) + .09 * np.sin(a * 7); deep = .55 + .45 * np.sin(a * 5 + 2) ** 2; relief += (np.abs(np.sin(w[None] * 11 + .25 * v[:, None])) ** .7 - .62) * .021 * deep[None] * step(-.02, .6, v)[:, None]; relief = wide(relief, .8)  # pleats from the band to the hem
    (np.clip(relief / .03, -1, 1) * 127).astype('i1').tofile(f'{HERE}/{name}-folds.bin'); print('folds', relief.min().round(3), relief.max().round(3)); sys.exit()

parts = json.load(open(f'{HERE}/work/{name}-dress.json')); pos, nor, known = np.zeros((N, N, 3), 'f4'), np.zeros((N, N, 3), 'f4'), {}; who = np.full((N, N), -1, 'i2'); names = []
for part in parts.values():
    uv = np.array(part['uv']) * [N, -N] + [0, N]; q = np.array(part['q']); tri = np.array(part['tri']); fn = np.cross(q[tri[:, 1]] - q[tri[:, 0]], q[tri[:, 2]] - q[tri[:, 0]]); vn = np.zeros_like(q)
    for i in range(3): np.add.at(vn, tri[:, i], fn)
    vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
    for t, cls in zip(tri, part['dye']):
        if cls not in names: names.append(cls)
        a, b, c = uv[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < .05: continue
        X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1, N)), np.arange(max(y0, 0), min(y1, N))); u = ((b[1] - c[1]) * (X + .5 - c[0]) + (c[0] - b[0]) * (Y + .5 - c[1])) / d; w = ((c[1] - a[1]) * (X + .5 - c[0]) + (a[0] - c[0]) * (Y + .5 - c[1])) / d; l = np.stack([u, w, 1 - u - w], -1); k = (l > -.06).all(-1) & (who[Y, X] < 0) if X.size else None
        if k is None: continue
        who[Y[k], X[k]] = names.index(cls); pos[Y[k], X[k]] = l[k] @ q[t]; nor[Y[k], X[k]] = l[k] @ vn[t]
nor /= np.linalg.norm(nor, axis=-1, keepdims=True) + 1e-9

warm, cold, alpha = np.full((N, N, 3), .35, 'f4'), np.full((N, N, 3), .3, 'f4'), np.ones((N, N), 'f4'); rnd = np.random.default_rng(3); noise = blur(rnd.random((N, N)).astype('f4'), 2) - .5
box = lambda b: (slice(b[1], b[1] + b[3]), slice(b[0], b[0] + b[2])); FLAT = {'cord': [.62, .40, .20], 'lace': [.36, .24, .15], 'soles': [.27, .18, .12], 'ruffle': [.88, .76, .63], 'stockings': [.52, .43, .33], 'collar': [.33, .20, .16], 'collarIn': [.33, .20, .16], 'coldArm': [.33, .20, .16], 'long': [.33, .20, .16], 'buttons': [.40, .25, .14]}; 'stocking' in D['garments'] and FLAT.pop('stockings')
FLAT.update(D.get('flat', {})); [FLAT.pop(q, None) for q in D.get('drawn', [])]  # own plain colours; classes taken from the drawing although they are plain for others


def stitched(c, y):
    """Splits the colour of the skirt into cloth and embroidery: threads are yellower, redder and lighter than the wool around them."""
    l = c @ LUM; soft = blur(c, 14); chroma = (c.max(-1) - c.min(-1)) - (soft.max(-1) - soft.min(-1)) * .75; m = step(.055, .12, blur(chroma, 1.1) + .2 * np.clip(blur(l, 1.1) - blur(l, 16), 0, 1)) * step(388, 398, y) * step(446, 441, y); m = step(.35, .6, blur(m, 1.6)); red = step(1.7, 2.15, blur(c[..., 0], 2) / np.maximum(blur(c[..., 1], 2), .05)); return m, red


def vine(im, line, size, seed):
    """Silver tendril with leaves and berries along a line of the shared picture."""
    d = ImageDraw.Draw(im); line = np.array(line, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]; at = lambda t: np.array([np.interp(t, s, line[:, i]) for i in (0, 1)]); q = np.arange(0, s[-1], 3); r = np.random.default_rng(seed); pts = []
    for t in q: a, b = at(t), at(t + 2); e = (b - a) / (np.hypot(*(b - a)) + 1e-9); side = np.array([-e[1], e[0]]); pts.append((a + side * np.sin(t / size * 1.5) * size * .28, e, side))
    d.line([tuple(p[0]) for p in pts], fill=255, width=max(2, int(size * .085)))
    for i, t in enumerate(np.arange(size * .5, s[-1], size * .62)):
        p, e, side = pts[min(len(pts) - 1, int(t / 3))]; k = 1 if i % 2 else -1; dir_ = e * .75 + side * k * .8; dir_ /= np.hypot(*dir_); n = np.array([-dir_[1], dir_[0]]); L = size * r.uniform(.42, .56); a = p + dir_ * size * .08
        if i % 3 == 2:
            for j in range(3): c = p + dir_ * size * (.2 + .1 * j) + n * size * .09 * (j - 1); z = size * .075; d.ellipse([*(c - z), *(c + z)], fill=235)
        else: d.polygon([tuple(a + dir_ * L * u + n * L * .27 * np.sin(np.pi * u ** .8) * g) for g, us in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9))) for u in us], fill=225); d.line([tuple(a + dir_ * L * .1), tuple(a + dir_ * L * .85)], fill=110, width=max(1, int(size * .04)))


def corn(im, line, size):
    """An ear of corn along a line of the shared picture: bare stalk with two leaves, paired grains, awns at the tip."""
    d = ImageDraw.Draw(im); line = np.array(line, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]; at = lambda t: np.array([np.interp(t * s[-1], s, line[:, i]) for i in (0, 1)]); way = lambda t: (at(min(1, t + .02)) - at(max(0, t - .02))) / (np.hypot(*(at(min(1, t + .02)) - at(max(0, t - .02)))) + 1e-9)
    def drop(a, dir_, L, fat): n = np.array([-dir_[1], dir_[0]]); d.polygon([tuple(a + dir_ * L * u + n * L * fat * np.sin(np.pi * u ** .8) * g) for g, us in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9))) for u in us], fill=235)
    d.line([tuple(at(t)) for t in np.linspace(0, 1, 30)], fill=235, width=max(2, int(size * .08)))
    for j, t in enumerate(np.r_[[.1, .22], np.arange(.4, .97, size * .3 / s[-1])]):
        e = way(t); side = np.array([-e[1], e[0]])
        for q in (-1, 1): v = e * .8 + side * q * (.6 if j > 1 else .8); v /= np.hypot(*v); drop(at(t) + side * q * size * .05, v, size * (.5 if j > 1 else 1.1), .2 if j > 1 else .1); j > 1 and d.line([tuple(at(t) + v * size * .4), tuple(at(t) + v * size * .4 + (e * .95 + side * q * .3) * size * .55)], fill=180, width=1)
    drop(at(.97), way(1), size * .55, .2)


result = sys.argv[3] if sys.argv[2:3] == ['as'] else name; DRESS = D['dresses'][result] if result != name else {}; deco = Image.new('L', (N, N), 0); B = D['boxes']; bx = B.get('skirt'); EMBROIDERED = D.get('embroidery')
def spot(u, v): return bx[0] + bx[2] * u, bx[1] + bx[3] * v


if EMBROIDERED:
    for s in (-1, 1): vine(deco, [(bx[0] + bx[2] * (.5 + s * (.118 + .026 * v)), bx[1] + bx[3] * v) for v in np.linspace(.05, .93, 36)], 46, 5 + s)
    for s in (-1, 1):  # panel in front with a thistle in the middle
        ImageDraw.Draw(deco).line([spot(.5 + s * (.104 + .026 * v), v) for v in (.05, .945)] + [spot(.5, .945)], fill=210, width=3)
        vine(deco, [spot(.5 + s * .012 * np.sin(t * 3.1) + s * .062 * t, .93 - .10 * np.sin(t * 2.6)) for t in np.linspace(0, 1, 24)], 40, 31 + s)
    vine(deco, [spot(u, .915 - .018 * np.cos(u * 6.283 * 14)) for u in np.linspace(.005, .995, 400)], 34, 77)
    for i in range(28):  # upright sprigs over the running one
        u = (i + .5) / 28
        if abs(u - .5) > .03: vine(deco, [spot(u + .003 * np.sin(v * 40 + i), v) for v in np.linspace(.90, .79 if i % 2 else .83, 9)], 30, 100 + i)
    x, y = spot(.5, .845); d = ImageDraw.Draw(deco); d.line([(x, y), spot(.5, .945)], fill=255, width=4); d.ellipse([x - 17, y - 16, x + 17, y + 22], fill=200)
    for a in range(-3, 4): d.line([(x + a * 4, y - 12), (x + a * 9, y - 46 + abs(a) * 5)], fill=240, width=3)
    for a in range(-2, 3): d.line([(x + a * 7 - 6, y - 12), (x + a * 7 + 6, y + 18)], fill=70, width=2); d.line([(x + a * 7 + 6, y - 12), (x + a * 7 - 6, y + 18)], fill=70, width=2)
    bx = B['apron']; vine(deco, [spot(.07, v) for v in np.linspace(.05, .9, 30)] + [spot(u, .9) for u in np.linspace(.1, .93, 20)] + [spot(.93, v) for v in np.linspace(.88, .05, 30)], 30, 40)
    bx = B['collar']; vine(deco, [(bx[0] + bx[2] * t, bx[1] + bx[3] * .52) for t in np.linspace(.03, .97, 60)], 110, 9); ImageDraw.Draw(deco).rectangle([bx[0], bx[1] + bx[3] * .93, bx[0] + bx[2], bx[1] + bx[3]], fill=240)
    for t in (.0, .985): ImageDraw.Draw(deco).rectangle([bx[0] + bx[2] * t, bx[1], bx[0] + bx[2] * (t + .015), bx[1] + bx[3]], fill=240)
    bx = B['blouse']
    for q in (.42, .62): vine(deco, [(bx[0] + bx[2] * t, bx[1] + bx[3] * q) for t in np.linspace(.02, .98, 60)], 44, 60 + int(q * 9))
    bx = B['bodice']
    for s in (-1, 1): vine(deco, [(bx[0] + bx[2] * (.5 + s * .155 - s * .03 * v), bx[1] + bx[3] * (.35 + .55 * v)) for v in np.linspace(0, 1, 20)], 40, 20 + s)
def clean(cls):
    """The most even piece of a garment on the body sheet, as large as there is one: [x0, y0, x1, y1]."""
    m = np.zeros((H0 * Z, W0 * Z), 'f4')
    for v in ('front', 'side', 'back'): m = np.maximum(m, mask(v, cls, .5))
    best = []; q = 3; low = blur(rgb, 2 * Z)[::q, ::q]; ok = (m[::q, ::q] > .95).astype('f8'); fine = np.abs(rgb @ LUM - blur(rgb @ LUM, 1.2 * Z))[::q, ::q]; whole = lambda a: np.pad(a, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    n, l, l2, f = whole(ok), [whole(low[..., i] * ok) for i in range(3)], whole((low ** 2).sum(-1) * ok), whole(fine * ok)
    mid = float(np.percentile((low @ LUM)[ok > 0], 60)) if ok.any() else 0
    for w, h in ((44, 40), (30, 34), (22, 24), (16, 16), (10, 12), (7, 8)):
        a, b = h * Z // q, w * Z // q; box_ = lambda s_: s_[a:, b:] - s_[:-a, b:] - s_[a:, :-b] + s_[:-a, :-b]
        if a >= n.shape[0] or b >= n.shape[1]: continue
        k_ = box_(n) / (a * b); var = box_(l2) / (a * b) - sum((box_(t) / (a * b)) ** 2 for t in l); score = np.sqrt(np.maximum(var, 0)) + .3 * box_(f) / (a * b) + .5 * np.maximum(mid - sum(box_(t) * v for t, v in zip(l, LUM)) / (a * b), 0) + (k_ < .985) * 9  # rather light than in the shade
        if score.min() < 9: y, x = np.unravel_index(score.argmin(), score.shape); best.append((max(.06, float(score.min())), len(best), [round(float(v), 1) for v in (x * q / Z, y * q / Z, (x + b) * q / Z, (y + a) * q / Z)]))
    if best: print('patch', cls, min(best)[2], 'uneven', round(min(best)[0], 3)); return min(best)[2]
    return None


def laid(cls, p, kk, rows, cols):
    """Weave for places no drawing sees well: a clean patch of the same cloth from the same drawing (BODY.patch: class -> [x0, y0, x1, y1, …] on the body sheet, or only the fifth number: then clean() looks for the piece), laid in its true size,
    piece beside piece with matching edges. Returns light and dark around 1 and the middle colour of the patch."""
    x0, y0, x1, y1 = [round(v * Z) for v in D['patch'][cls][:4]]; t = rgb[y0:y1, x0:x1]; t = np.pad(t, ((12, 12), (12, 12), (0, 0)), 'reflect'); l = t @ LUM; l = np.clip(l / np.maximum(blur(l, 3 * Z), .02), .55, 1.7)[12:-12, 12:-12]; h, w = l.shape
    far = lambda ax: np.linalg.norm(np.diff(p, axis=ax), axis=-1) / K * Z; ok = lambda ax: (kk[1:] & kk[:-1]) if ax == 0 else (kk[:, 1:] & kk[:, :-1]); sy, sx = (float(np.median(far(ax)[ok(ax)])) for ax in (0, 1))  # points of the patch per point of the picture
    H, W = int(kk.shape[0] * sy) + 2, int(kk.shape[1] * sx) + 2; r = np.random.default_rng(len(cls)); q = min(h, w, 60 * Z) * 2 // 3; e = max(3, q // 5); q = max(q, e + 2); out = np.ones((H + q, W + q), 'f4'); done = np.zeros_like(out)
    ramp = lambda: np.minimum(1, (np.arange(q) + .5) / e)
    for y in range(0, H, q - e):
        for x in range(0, W, q - e):
            old, had = out[y:y + q, x:x + q], done[y:y + q, x:x + q]; best = min(((lambda c: (float((((c - old) ** 2) * had).sum()), i, c))(l[a:a + q, b:b + q]) for i, (a, b) in enumerate(zip(r.integers(0, h - q + 1, 24), r.integers(0, w - q + 1, 24)))), key=lambda v: v[:2])[2]
            m = (np.where(x > 0, ramp(), 1.)[None] * np.where(y > 0, ramp(), 1.)[:, None]).astype('f4'); m = np.where(had > 0, m, 1); out[y:y + q, x:x + q] = old * (1 - m) + best * m; done[y:y + q, x:x + q] = 1
    v, u = np.meshgrid((np.arange(kk.shape[0]) + .5) * sy, (np.arange(kk.shape[1]) + .5) * sx, indexing='ij'); return look(out, u.astype('f4'), v.astype('f4')), np.median(t.reshape(-1, 3), 0)


VINES = D.get('vines', [])  # silver on the cold side: garment, line in shares of its box, size, plain line, or key: number of turns of a meander
def meander(im, a, b, n, h, wide):
    """Unbroken key pattern of our own from a to b: n turns, h points high, between two lines."""
    a, b = np.array(a, float), np.array(b, float); e = (b - a) / n; o = np.array([-e[1], e[0]]) / np.hypot(*e) * h; d = ImageDraw.Draw(im); at = lambda i, x, y: tuple(a + e * (i + x) + o * (y - .5))
    for y in (-.45, 1.45): d.line([at(0, 0, y), at(n, 0, y)], fill=225, width=wide)
    for i in range(n): d.line([at(i, *q) for q in ((0, 0), (0, 1), (.74, 1), (.74, .36), (.36, .36), (.36, .66))], fill=235, width=wide, joint='curve'); d.line([at(i, 0, 0), at(i, 1, 0)], fill=235, width=wide)


def knots(im, a, b, n, h, wide):
    """Two cords plaited n times between two lines from a to b, h points high; the lower one stops at every crossing."""
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); e = (b - a) / L; o = np.array([-e[1], e[0]]) * h; d = ImageDraw.Draw(im)
    for y in (-.62, .62): d.line([tuple(a + o * y), tuple(b + o * y)], fill=225, width=wide)
    t = np.linspace(0, 2 * n, max(9, int(L / 2))); p = [[a + e * L * v / 2 / n + o * .40 * s * np.sin(np.pi * v) for v in t] for s in (1, -1)]
    for s in (0, 1):
        run = []
        for v, q in zip(t, p[s]):
            if int(np.floor(v + .5)) % 2 == s and abs((v + .5) % 1 - .5) < .13: len(run) > 1 and d.line(run, fill=235, width=wide, joint='curve'); run = []
            else: run.append(tuple(q))
        len(run) > 1 and d.line(run, fill=235, width=wide, joint='curve')
    for i in range(2 * n): c = a + e * L * (i + .5) / 2 / n; z = max(1.5, wide * .55); d.ellipse([*(c - z), *(c + z)], fill=200)


for w in [w for w in VINES if w.get('knots')]: bx = B[w['box']]; knots(deco, spot(*w['line'][0]), spot(*w['line'][-1]), w['knots'], w['size'], w.get('wide', 4))
for w in [w for w in VINES if w.get('key')]: bx = B[w['box']]; meander(deco, spot(*w['line'][0]), spot(*w['line'][-1]), w['key'], w['size'], w.get('wide', 4))
def gems(im, a, b, n, h, wide):
    """Row of n nested diamonds of our own from a to b, h points high, small squares between them."""
    a, b = np.array(a, float), np.array(b, float); L = np.hypot(*(b - a)); e = (b - a) / L; o = np.array([-e[1], e[0]]); d = ImageDraw.Draw(im); w = min(h, L / n * .7)
    dia = lambda c, q: [tuple(c + v) for v in (e * w / 2 * q, o * h / 2 * q, -e * w / 2 * q, -o * h / 2 * q)]
    for i in range(n): c = a + e * L * (i + .5) / n; d.line([*dia(c, 1), dia(c, 1)[0]], fill=230, width=wide, joint='curve'); d.polygon(dia(c, .42), fill=230); c = a + e * L * i / n; d.polygon(dia(c, .22), fill=215)


for w in [w for w in VINES if w.get('gems')]: bx = B[w['box']]; gems(deco, spot(*w['line'][0]), spot(*w['line'][-1]), w['gems'], w['size'], w.get('wide', 4))
for i, w in enumerate(VINES):
    if w.get('key') or w.get('knots') or w.get('gems'): continue
    bx = B[w['box']]; corn(deco, [spot(*q) for q in w['line']], w['size']) if w.get('corn') else vine(deco, [spot(*q) for q in w['line']], w['size'], 50 + i) if not w.get('plain') else ImageDraw.Draw(deco).line([spot(*q) for q in w['line']], fill=215, width=w['size'])
deco = blur(np.array(deco).astype('f4') / 255, .7)

SHEETS = {}; ROUND = D.get('round', {})  # garments that decide the drawing by their round, not by their folds: name -> z of the middle
FLATTER = {'sleeves': .4, 'stockings': .5, 'boots': .75, 'bodice': .6, 'bodiceBack': .5, **D.get('flatter', {})}  # how much of the drawn light is taken out
for i, cls in enumerate(names):
    k = who == i; gilt = None
    if not k.any(): continue
    ys, xs = np.where(k); y0, y1, x0, x1 = max(0, ys.min() - 4), ys.max() + 5, max(0, xs.min() - 4), xs.max() + 5; b = (slice(y0, y1), slice(x0, x1)); kk = k[b]; p, n = pos[b], nor[b]
    if cls == 'under': y, x = B['apron'][1] + 380, B['apron'][0]; c = warm[y:y + kk.shape[0], x + 460 - (np.arange(kk.shape[1]) * .5).astype(int)] * [.90, .87, .83]
    elif cls == 'ruffle': c = np.array(FLAT[cls], 'f4') * (1 + .16 * np.sin(np.arange(kk.shape[1]) / kk.shape[1] * 6.283 * 30 + 1.4 * np.sin(np.arange(kk.shape[1]) / kk.shape[1] * 40)))[None, :, None] * np.linspace(.86, 1.06, kk.shape[0])[:, None, None]
    elif cls == 'blouse': u = (np.arange(kk.shape[1]) / kk.shape[1] - .5) / .98 * 2 * np.pi; c = np.array([.82, .69, .57], 'f4') * (1 + (.17 * np.sin(u * 44) + .06 * np.sin(u * 19 + 1))[None, :] * (1 - step(.45, .95, np.arange(kk.shape[0]) / kk.shape[0]))[:, None])[..., None]
    elif cls in FLAT:
        c = np.broadcast_to(np.array(FLAT[cls], 'f4'), p.shape).copy()
        if cls in D.get('strands', {}):  # a rope: [turns along it, strands around it]
            bx, (along, around) = B[cls], D['strands'][cls]; f = np.abs(np.sin(np.pi * ((np.arange(y0, y0 + kk.shape[0])[:, None] - bx[1]) / bx[3] * along + (np.arange(x0, x0 + kk.shape[1])[None] - bx[0]) / bx[2] * around))); fine_ = blur(rnd.random(kk.shape).astype('f4'), 1) - .5; c *= (.38 + .72 * f ** .55 + .5 * fine_)[..., None]
    else:
        if cls == 'skirt' or cls in ROUND: r = p * [1, 0, 1] - [0, 0, ROUND.get(cls, .012)]; n = n * .25 + r / (np.linalg.norm(r, axis=-1, keepdims=True) + 1e-9) * .75  # folds must not change the view
        c, s = dye(cls, p, n, 6 if cls == 'skirt' or cls in ROUND else 4); good = (s > 3e-3) & kk; c = fill(np.where(good[..., None], c, 0), good.astype('f4'))
        if cls in D.get('cloth', {}):  # where the drawing looks too flat along the cloth
            o = D['cloth'][cls]; q, mid = clothOf(o, p, kk); m = 1 - step(*o.get('sees', (.45, .7)), SEES); hi = G - p[..., 1] / K; m = np.maximum(m, float(o.get('all', 0))); a, b_ = o.get('rows', (-999, 9999)); m = blur(m * step(a - 5, a + 5, hi) * step(b_ + 5, b_ - 5, hi), 3)[..., None]
            tone = np.median(c[good & kk], 0) / np.maximum(mid, .02) if good.any() and o.get('match', 1) else 1; c = np.where(kk[..., None], c * (1 - m) + q * tone * m, c); good = good | (m[..., 0] > .3)
        if D.get('weave') and cls not in ('boots', 'fall') and good.any():  # where no drawing looks, the weave is borrowed from a seen place of the same garment
            tex = np.clip(c / np.maximum(blur(c, 12), .02), .6, 1.5); need = kk & ~good; sure = np.array(Image.fromarray((good * 255).astype('uint8')).filter(ImageFilter.MinFilter(15))) > 0; gain = np.ones_like(c)
            for dy, dx in [(a * 24 * u, b * 24 * v) for r_ in range(1, 9) for a, b in ((r_, 0), (0, r_), (r_, r_)) for u in (1, -1) for v in (1, -1)]:
                s2 = np.roll(sure, (dy, dx), (0, 1)) & need; gain[s2] = np.roll(tex, (dy, dx), (0, 1))[s2]; need &= ~s2
            c = c * gain
        gilt = step(*D['silver'][cls], blur(c[..., 0] - c[..., 2], 1)) if cls in D.get('silver', {}) else step(*D['cream'][cls], blur(np.minimum(c[..., 0], c[..., 2]), 1)) if cls in D.get('cream', {}) else None  # cream: pale lines on strong colours, by their paleness; golden threads, by their hue; they turn to silver on the cold side
        if cls == 'skirt':  # what an arm hides borrows its weave from the back
            lost = blur((kk & ~good).astype('f4'), 6)[..., None]; m = kk.shape[1] // 2; q = np.concatenate([np.roll(c, m // 4, 1)[:, :m], np.roll(c, -m // 4, 1)[:, m:]], 1); c = c * (1 + lost * (np.clip(q / np.maximum(blur(q, 14), .02), .5, 1.6) - 1))
        if isinstance(D.get('patch', {}).get(cls), (int, float)): D['patch'][cls] = (lambda r_: r_ and r_ + [D['patch'][cls]])(clean(cls))
        if D.get('patch', {}).get(cls):  # nobody sees it well: calm colour, the weave of the patch; a fifth number: how far the colour of the patch goes there as well; a sixth and seventh: from which certainty on the drawing itself counts
            lo_, hi_ = D["patch"][cls][5:7] if len(D['patch'][cls]) > 5 else (.015, .16); lost = blur(1 - step(lo_, hi_, np.where(kk, s, 0)), 5) * kk; weave, tone = laid(cls, p, kk, y0, x0); own_ = (D['patch'][cls] + [0])[4]; soft_ = blur(np.where(kk[..., None], c, np.median(c[kk], 0)), 7); soft_ = soft_ * (1 - own_) + tone * own_; c = c * (1 - lost[..., None]) + soft_ * lost[..., None] * weave[..., None]
    l0 = float(np.median((c @ LUM)[kk]))
    if not l0 > 0: print('nowhere seen:', cls, kk.sum(), 'points'); c = np.full_like(c, .4); l0 = .4
    l = (c @ LUM) / l0; thread = np.zeros(kk.shape, 'f4'); c = c * (1 + noise[b][..., None] * .10)
    if cls in D.get('soft', {}): calm = blur(c, 5); c = calm + (c - calm) * D['soft'][cls]; l = c @ LUM / l0  # less contrast between strands
    if cls in FLATTER: low = blur(l, 9)[..., None] ** FLATTER[cls]; c = c / low; l = l / low[..., 0]
    if cls == 'skirt':
        t0 = np.zeros_like(l) if not EMBROIDERED else stitched(c, G - p[..., 1] / K)[0]; low = blur(fill(np.where((t0 < .05)[..., None], c, 0), (blur(t0, 2) < .02).astype('f4')), 9); c = c * np.clip(np.median(low[kk], 0) / np.maximum(low, .02), .3, 2.5) ** D.get('even', .85)  # the light of the drawing goes, the folds are real
        F0 = np.fromfile(f'{HERE}/{name}-folds.bin', 'i1').reshape(40, 256).astype('f4') / 127; bx, yy, xx = B['skirt'], np.arange(y0, y0 + kk.shape[0]), np.arange(x0, x0 + kk.shape[1]); fy = np.clip((yy - bx[1]) / bx[3], 0, 1) * 39; fx = ((xx - bx[0]) / bx[2] + .5) % 1 * 256; hollow = F0[np.clip(fy.astype(int), 0, 39)[:, None], fx.astype(int)[None] % 256]; c = c * np.clip(1 + .55 * blur(hollow, 3), .6, 1.25)[..., None]  # less light in the hollows
        l = (c @ LUM) / l0; thread, red = stitched(c, G - p[..., 1] / K) if EMBROIDERED else (t0, t0); ground = fill(np.where((thread < .05)[..., None], c, 0), (blur(thread, 2) < .02).astype('f4')); yarn = np.array([.52, .37, .18]) * (1 - red[..., None]) + np.array([.52, .15, .14]) * red[..., None]; tone = np.clip(blur(c @ LUM, 1.5) / np.maximum(blur(c @ LUM, 9), .05), .75, 1.35); c = ground * (1 - thread[..., None] * .92) + yarn * (tone * thread * .92)[..., None]; l = (ground @ LUM) / l0
    trim = np.clip(np.maximum(thread * 0, deco[b] * (.45 if cls == 'apron' else 1) if cls in ('skirt', 'collar', 'bodice', 'blouse', 'apron') or VINES else 0), 0, 1)[..., None]; q = l[..., None]
    if cls in D.get('thread', []):
        w = c[..., 0] - c[..., 2]; m = (blur(step(.03, .10, w - blur(w, 14)), .7) * blur((good & step(.02, .06, blur(w, 5)).astype(bool)).astype('f4'), 2))[..., None]
        if cls in D.get('lines', []): v_ = blur(np.clip(w - blur(w, 14), -.1, .12), .8); m = (step(.012, .045, v_) * step(.10, .24, blur(step(.02, .05, v_), 10)) * blur(good.astype('f4'), 2))[..., None]  # thin lines stay whole: also the pale thread, but only where there is much of it
        trim = np.maximum(trim, m * .8)  # light yarn on blue cloth becomes silver
    if gilt is not None: trim = np.maximum(trim, .6 * gilt[..., None])
    if cls in D.get('pale', {}): lo, hi, *top = D['pale'][cls]; trim = np.maximum(trim, step(lo, hi, blur(l, .8))[..., None] * (top[0] if top else .85)); q = np.minimum(q, lo)  # light threads turn to silver, the cloth between keeps its own dark tone
    if cls in D.get('bare', {}): r_, lo_, hi_ = D['bare'][cls]; m = trim[..., 0]; m = m * step(lo_, hi_, blur(m, r_)); trim = (step(.36, .68, blur(m, .8)) * .85)[..., None]  # single stitches vanish, what stands close becomes clean silver
    if cls in D.get('plain', {}): q = np.minimum(q, D['plain'][cls]); l = np.minimum(l, D['plain'][cls])  # pale blossoms of the good side do not shine through on the cold one
    base = {'skirt': [.105, .118, .215], 'bodice': [.10, .113, .205], 'bodiceBack': [.10, .12, .26], 'collar': [.105, .125, .265], 'collarIn': [.24, .30, .42], 'apron': [.56, .54, .54], 'under': [.50, .48, .48], 'band': [.55, .53, .53], 'bow': [.57, .55, .55], 'bowBack': [.57, .55, .55], 'cord': [.70, .72, .78], 'sleeves': [.50, .515, .56], 'blouse': [.105, .125, .265], 'ruffle': [.60, .61, .65], 'lace': [.09, .08, .09], 'boots': [.21, .15, .13], 'soles': [.07, .06, .07], 'stockings': [.10, .11, .18], **D.get('cold', {})}.get(cls)
    if cls in D.get('duo', {}):  # cloth in two colours: what is red in the drawing becomes the dark one, what is pale the light one, each with its own light and shade
        (lo_, hi_), dark, pale = D['duo'][cls]; r_ = np.maximum(c[..., 0], .02); hue = 1 - c[..., 1] / r_ - .5 * (c[..., 1] - c[..., 2]) / r_; m = step(lo_, hi_, blur(hue, .8)); lum = c @ LUM; mid = lambda k_: float(np.average(lum[kk], weights=k_[kk] + 1e-6)); base = np.array(dark, 'f4') * m[..., None] + np.array(pale, 'f4') * (1 - m[..., None]); q = (lum / (mid(m) * m + mid(1 - m) * (1 - m)))[..., None]
    e = c * [.93, .98, 1.06] if base is None else np.array(base, 'f4') * q ** 1.15 * (1 if not D.get('rough') else np.clip(l / np.maximum(blur(l, 10), .02), .4, 2.2)[..., None] ** D['rough']); e = e * (1 - trim) + np.array([.60, .60, .64] if D.get('rough') else [.74, .71, .69]) * trim * np.clip(.65 + .35 * q, .5, 1.3)
    if cls in D.get('coldFrom', {}):  # cloth of the cold figure on the same sheet (or another: sheet); the light and dark of the garment stay
        o = D['coldFrom'][cls]; o = o if isinstance(o, dict) else {'from': o}
        e = clothOf(o, p, kk, drawing(o), 1)[0] * o.get('gain', 1) * np.clip(q, .3, o.get('top', 1.5)) ** o.get('deep', .6); e = e * (1 - trim) + np.array(D.get('silverTone', [.66, .64, .63]), 'f4') * trim * np.clip(.7 + .3 * q, .5, 1.2)
    if cls in D.get('natural', {}): m = blur(step(*D['natural'][cls], blur(c[..., 0] - c[..., 2], 1)), 1)[..., None]; e = e * (1 - m) + c * [.93, .98, 1.06] * m  # light wood keeps its colour on the cold side
    c = np.array(DRESS[cls], 'f4') * q ** 1.05 if cls in DRESS else c
    if cls in D.get('stitch', {}): c = c * (1 - .9 * deco[b][..., None]) + np.array(D['stitch'][cls], 'f4') * .9 * deco[b][..., None] * np.clip(.6 + .4 * q, .5, 1.3)  # vines also as yarn on the warm side: garment: colour
    own = (kk | ((who[b] < 0) & (np.array(Image.fromarray((kk * 255).astype('uint8')).filter(ImageFilter.MaxFilter(17))) > 0)))[..., None]; warm[b] = np.where(own, c, warm[b]); cold[b] = np.where(own, e, cold[b])
# fringes: the lower end of a garment falls apart into threads; share of the height and number
for key, (deep, count) in D.get('fringe', {}).items():
    x, y, w, h = B[key]; rows, t = np.arange(h)[:, None] / h, np.arange(w)[None] / w * count; end = 1 - .3 * deep * rnd.random(count + 1)[t.astype(int)]; keep = (np.abs(t % 1 - .5) < .36 * np.clip(1.6 - (rows - 1 + deep) / deep, .8, 1)) & (rows < end);
    if key in D.get('tufts', []):  # fur: pointed tips of different length, two rows of them, instead of threads
        u = (rows - 1 + deep) / deep; keep = np.zeros((h, w), bool)
        for shift in (0, .5): t2 = (t + shift) % count; i = t2.astype(int); keep |= np.abs(t2 % 1 - .5 + .25 * (rnd.random(count + 1)[i] - .5) * u) < .62 * (1 - u / (.45 + .55 * rnd.random(count + 1)[i]))
    alpha[y:y + h, x:x + w] = np.where(rows > 1 - deep, keep, 1)
    if key in D.get('ends', []): alpha[y + h - 1:y + h + 4, x:x + w] = 0  # no seam of the margin under the tips
# tattoos: rows of invented signs between two lines, a band at the wrist; everything else of the box stays open
for n, (key, ink, pale) in enumerate(D.get('signs', [])):
    x, y, w, h = B[key]; m = Image.new('L', (w, h), 0); d, r = ImageDraw.Draw(m), np.random.default_rng(11 + n); [d.line((0, q, w, q), fill=255, width=4) for q in (6, h - 34, h - 8)]; d.rectangle((0, h - 30, w, h - 12), fill=255)
    for i in range(4):
        top, q = 13 + i * (h - 50) / 4, 4
        while q < w - 16:
            a, b = r.uniform(9, 15), (h - 50) / 4 - 7; pts = [(q + a * r.choice([0, .5, 1]), top + b * r.choice([0, .5, 1])) for _ in range(4)]; d.line(pts, fill=255, width=3, joint='curve')
            if r.random() < .3: d.ellipse((q + a / 2 - 3, top + b / 2 - 3, q + a / 2 + 3, top + b / 2 + 3), fill=255)
            q += a + 7
    alpha[y:y + h, x:x + w] = np.array(m) / 255; warm[y:y + h, x:x + w] = ink; cold[y:y + h, x:x + w] = pale
# frayed lower edges of the apron
for key in (k for k in ('apron', 'under') if k in B):
    x, y, w, h = B[key]; t = np.arange(w); depth = 5 + 9 * np.abs(np.interp(t, (g := np.arange(0, w + 9, 9)), rnd.random(len(g))) - .3) + 5 * rnd.random(w); rows = np.arange(h)[:, None]; alpha[y:y + h, x:x + w] = np.minimum(alpha[y:y + h, x:x + w], np.where(rows > h - depth[None], 0, 1)); alpha[y + h:y + h + 3, x:x + w] = 0
for key, a in (('', warm), ('_cold', cold)): Image.fromarray((np.clip(np.dstack([a, alpha]), 0, 1) * 255).astype('uint8'), 'RGBA').save(f'{HERE}/../../public/textures/folk/dress_{result}{key}.webp', quality=88, method=4, exact=True)
print('dyed', names)
