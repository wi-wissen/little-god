"""Paints the skin of a drawn head from the drawings of its head sheet: skin_head_* (colour) and mask_* (lips, brow and lid line, hair).
Run after bake.mjs: python3 -I scripts/people/paint.py <name>"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import at_rest, blur, cell, curve, fill, look, numbers, step, views  # noqa: E402

name = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); public = f'{HERE}/../../public'
D = numbers(name); V = views(D); N = 2048
v = V['front']; asdrawn = D.get('drawnAs'); rest = v.rgb if asdrawn else at_rest(D, v); own = v.rgb; fine = own - blur(own, 3); u, w = np.meshgrid((np.arange(own.shape[1]) - v.c[0]) * v.k, (v.c[1] - np.arange(own.shape[0])) * v.k)
spots = np.clip(step(-.013, -.018, w) * step(-.046, -.040, w) * step(.074, .064, np.abs(u)) + step(.052, .058, w), 0, 1)  # cheeks, nose and forehead: no folds of the smile there
v.rgb = np.clip(rest + fine * (spots * step(.12, .05, np.abs(fine).max(-1)))[..., None], 0, 1); v.solid = v.solid if asdrawn else np.ones_like(v.solid) * v.skin
raw = __import__('subprocess').check_output(['node', f'{HERE}/tight.mjs', '--plain', f'{public}/folk/human-{name}.bin'])
size = struct.unpack('<I', raw[:4])[0]
head = json.loads(raw[4:4 + size])


def read(e):
    kind, at, count, width, scale = e
    a = np.frombuffer(raw, {'S': '<u2', 's': '<i2', 'b': 'i1', 'B': 'u1'}[kind], count, 4 + size + at)
    return (a * scale if scale else a).reshape(-1, width)


part = head['parts']['face']
uv, pos, nor, tris = read(part['at']['uv']), read(part['at']['position']), read(part['at']['normal']), read(part['ix']).reshape(-1, 3).astype(int)
moves = head['extra']['moves']; morph = part['morph']['position']; still = pos.copy()
for move, k in (asdrawn or {}).items(): pos = pos + read(morph[moves.index(move)]) * (k * step(D['eye']['c'][1] - .014, D['eye']['c'][1] - .026, pos[:, 1:2]))  # the drawing shows this expression, so it is read through the moved face
# place in space of every point of the picture; the outermost layer wins
where, facing, depth = np.full((N, N, 3), np.nan, 'f4'), np.zeros((N, N, 3), 'f4'), np.full((N, N), -1, 'f4')
for t in tris:
    q, p = uv[t] * [N, -N] + [0, N], pos[t]
    if np.ptp(q[:, 0]) > N / 2: q[:, 0] = np.where(q[:, 0] < N / 2, q[:, 0] + N, q[:, 0])
    x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 2
    X, Y = np.meshgrid(np.arange(x0, x1), np.arange(max(0, y0), min(N, y1)))
    d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
    if abs(d) < 1e-6 or not X.size: continue
    a = ((q[1, 1] - q[2, 1]) * (X + .5 - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y + .5 - q[2, 1])) / d
    b = ((q[2, 1] - q[0, 1]) * (X + .5 - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y + .5 - q[2, 1])) / d
    w = np.stack([a, b, 1 - a - b], -1); k = (w > -.04).all(-1); s = w[k] @ p; r = np.hypot(s[:, 0], s[:, 2] - .02); i, j = Y[k], X[k] % N; m = r > depth[i, j]
    depth[i[m], j[m]] = r[m]; where[i[m], j[m]] = s[m]; facing[i[m], j[m]] = (w[k] @ nor[t])[m]
# cracks between triangles where a deeper layer (inside of the mouth) shows through
where[depth < np.max([np.roll(depth, (a, b), (0, 1)) for a in (-2, 0, 2) for b in (-2, 0, 2)], 0) - .006] = np.nan
for _ in range(10):  # grow over the edges
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
        o, f = np.roll(where, sh, ax), np.roll(facing, sh, ax); k = np.isnan(where[..., 0]); where[k] = o[k]; facing[k] = f[k]
known = ~np.isnan(where[..., 0]); where = np.nan_to_num(where); facing /= np.linalg.norm(facing, axis=-1, keepdims=True) + 1e-9
x, y, z = np.abs(where[..., 0]), where[..., 1], where[..., 2]; deep = z - D['eye']['c'][2] + .1072; front = step(.07, .09, deep)


def line(p):
    """Distance to a line in the front view and the share of its length at the nearest point."""
    p = np.array(p); best, at = np.full(x.shape, 9., 'f4'), np.zeros(x.shape, 'f4'); L = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    box = (x > p[:, 0].min() - .02) & (x < p[:, 0].max() + .02) & (y > p[:, 1].min() - .02) & (y < p[:, 1].max() + .02); u, v = x[box], y[box]; bb, aa = best[box], at[box]
    for i in range(len(p) - 1):
        d = p[i + 1] - p[i]; t = np.clip(((u - p[i, 0]) * d[0] + (v - p[i, 1]) * d[1]) / max(d @ d, 1e-12), 0, 1); r = np.hypot(u - p[i, 0] - t * d[0], v - p[i, 1] - t * d[1]); m = r < bb; bb[m] = r[m]; aa[m] = ((L[i] + t * (L[i + 1] - L[i])) / L[-1])[m]
    best[box], at[box] = bb, aa; return best, at


def area(p, soft):
    """Filled outline with soft edge."""
    q = np.r_[p, p[:1]]; d, _ = line(q); inside = np.zeros(x.shape, bool); box = (x < p[:, 0].max()) & (y > p[:, 1].min()) & (y < p[:, 1].max()); u, v = x[box], y[box]; in_ = np.zeros(u.shape, bool)
    for a, b in zip(q[:-1], q[1:]):
        if a[1] != b[1]: in_ ^= ((a[1] > v) != (b[1] > v)) & (u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0])
    inside[box] = in_; return step(-soft, soft, np.where(inside, d, -d))


M, E = D['mouth'], D['eye']; up, low = curve(M['upper']), curve(M['lower']); lips = area(np.r_[[[-.01, up[0, 1]]], up, low[::-1], [[-.01, low[0, 1]]]], .0009) * front
lid, under = curve(E['upper']), curve(E['lower']); ld, lt = line(lid); ud, _ = line(under); above = y > np.interp(x, lid[:, 0], lid[:, 1]) - .0004; eye = area(np.r_[lid, under[::-1]], .0004)
# the drawn lashes and the ball must not stick to lids that move
far = E.get('long', 1)  # how long the drawn lashes are
bare = np.maximum.reduce([eye, step(1.25, 1, ld / ((.0044 + .0046 * step(.25, .8, lt)) * far)) * above, step(1.3, 1, ud / (.0032 + .0040 * step(.035, .055, x))), step(1.2, 1, np.hypot((x - lid[-1, 0] - .005 * far) / (.019 * far), (y - lid[-1, 1] - .002 * far ** 4) / (.012 * far ** 2))), step(1.2, 1, np.hypot(x - lid[0, 0], y - lid[0, 1]) / .0045)]) * front < .5

rest_only = 1. if asdrawn else 1 - step(.075, .060, x) * step(.075, .09, deep) * step(D['at'][1] - .13, D['at'][1] - .115, y) * step(D['at'][1] + .055, D['at'][1] + .045, y)  # the side drawings smile
MIRROR = np.array([-1, 1, 1], 'f4'); first = None; s = c = beard = w = hair = hc = hw = 0  # sums over the views: only one of them is in memory at a time (all together took 4 GB)
for v in V.values():
    dim = v.rgb @ [.3, .5, .2]; v.wisp = np.zeros_like(dim)
    if v.name in D['wisps']:  # loose strands before the skin: darker than the skin around them
        v.wisp = step(.03, .06, blur(dim, 14) - dim); box = np.zeros_like(dim)
        for x0, y0, x1, y1 in D['wisps'][v.name]: box[y0:y1, x0:x1] = 1
        v.wisp = step(.05, .12, blur(v.wisp * box, 4))
    v.clean = np.array(Image.fromarray((v.skin & ((v.solid > .9) | (blur(v.skin.astype('f4'), 6) > .995)) & ~v.cover & (v.beard | (dim < D.get('dark', 0)) | (v.rgb.max(-1) - v.rgb.min(-1) > .12)) & (v.wisp < .3)).astype('uint8') * 255).filter(ImageFilter.MinFilter(7))) / 255.; v.clean = blur(v.clean, 2.4) * (v.clean > 0)
for n, flip in (('front', 0), ('three', 0), ('three', 1), ('side', 0), ('side', 1), ('back', 0)):
    v = V[n]; m = MIRROR if flip else 1; p = where * m; X, Y = v.spot(p); f = (facing * m) @ v.to; near = (p - v.at) @ v.to; low_ = np.full((267, 300), -9., 'f4'); i, j = np.clip(Y / 3, 0, 266).astype(int), np.clip(X / 3, 0, 299).astype(int); np.maximum.at(low_, (i[known], j[known]), near[known]); k = low_ > -1; low_ = blur(np.where(k, low_, 0), 1) / np.maximum(blur(k.astype('f4'), 1), 1e-3); seen = blur(step(-.016, -.009, near - look(low_, X / 3 - .5, Y / 3 - .5)), 7)
    near_eye = np.exp(-((x - E['c'][0]) / .03) ** 2 - ((y - E['c'][1]) / .02) ** 2) * (deep > .08); calm = 1 - step(1.3, .95, np.hypot((x - E['c'][0] - .0015) / (.036 * far), (y - E['c'][1] - .002) / (.021 * far))) * step(.05, .07, deep) if n in ('three', 'side') else 1; calm = calm * (rest_only if n != 'front' else 1); g = calm * (np.clip(f, 0, 1) * {'front': 1.25 + .5 * near_eye, 'three': .95 if not flip else .9}.get(n, 1)) ** 7 * seen * known; del p, f, near, k, seen, near_eye, calm
    h = 1 - look(v.skin.astype('f4'), X, Y); w = w + g; hair = hair + g * h; beard = beard + g * look(v.beard.astype('f4'), X, Y); h *= g; hw = hw + h; one = look(np.where(v.solid[..., None] > .9, v.rgb, [.30, .15, .09]), X, Y); one *= h[..., None]; hc = np.add(hc, one, out=one); del one, h
    g = g * look(v.clean, X, Y); one = look(v.rgb, X, Y); del X, Y
    if first is None: first = g, one.copy()
    else:  # same light on all drawings
        k = np.minimum(first[0], g)
        if k.sum() > 50: one *= np.clip((first[1] * k[..., None]).sum((0, 1)) / (one * k[..., None]).sum((0, 1)), .85, 1.18)
        del k
    s = s + g; one *= g[..., None]; c = np.add(c, one, out=one); del one, g
del first, facing; c /= np.maximum(s, 1e-9)[..., None]; good = (s > 1e-3) & bare; beard = step(.3, .7, blur(beard / np.maximum(w, 1e-6), 3)); good &= ~((beard < .5) & (y < D['at'][1] - .1) & (blur((c.max(-1) - c.min(-1) < .2).astype('f4'), 3) > .1))  # grey ground or linen beside the neck
pad = lambda a: np.concatenate([a[:, -256:], a, a[:, :256]], 1); skin = fill(pad(np.where(good[..., None], c, 0)), pad(good.astype('f4')))[:, 256:-256]; del c; hair = hair / np.maximum(w, 1e-6); hair = step(.35, .65, blur(hair, 3)) * (y > D['hair']['low'] - .002); e = D['ear']; q = blur(step(.070, .078, x) * (y > e['y'][0] - .006) * (y < e['y'][1] + .004) * (z > e['z'][0] - .004) * (z < e['z'][1] + .004), 5)[..., None] * D.get('earCalm', 0); tone = np.median(skin[known & (deep > .12) & (y < D['at'][1])], 0); skin = skin * (1 - q) + tone * np.clip((skin @ [.3, .5, .2]) / (tone @ [.3, .5, .2]) * 1.06, D.get('earDark', .45), 1.1)[..., None] * q; hair *= 1 - step(.070, .076, x) * (y > e['y'][0] - .004) * (y < e['y'][1] + .002) * (z > e['z'][0]) * (z < e['z'][1] + .01)
hc /= np.maximum(hw, 1e-6)[..., None]; known_ = (hw > 1e-3).astype('f4'); hc = fill(hc * known_[..., None], known_) if asdrawn else np.where(known_[..., None] > 0, hc, [.25, .12, .07])
sure = (w > 1e-3).astype('f4'); hair = fill(hair[..., None] * sure[..., None], sure)[..., 0] if asdrawn else hair
if D.get('under'):  # no drawing looks at a beard from below: inside its front outline and before `z` nothing stays lighter than the beard itself
    U = D['under']; m = look(V['front'].beard.astype('f4'), *V['front'].spot(where)) * step(U['top'], U['top'] - .012, y) * step(U['z'] - .003, U['z'], z); dim = skin @ [.3, .5, .2]; t = np.median(skin[known & (m > .9) & (dim < U['dim'])], 0); skin = skin * (1 - (m * step(U['dim'], U['dim'] * 1.5, dim))[..., None]) + t * (m * step(U['dim'], U['dim'] * 1.5, dim))[..., None]
    if 'nape' in U: lo, hi, wide_, zb = U['nape']; m = (step(wide_, wide_ - .008, np.abs(x)) * step(lo - .004, lo + .004, y) * step(hi + .004, hi - .004, y) * step(zb, zb - .01, z))[..., None]; skin = skin * (1 - m) + t * m; hc = hc * (1 - m) + t * m  # the fold below the hair, seen by no drawing
dim = skin @ [.3, .5, .2]; brow = area(np.array(D['brow']), .003) * step(.05, .16, blur(dim, 40) - blur(dim, 1)) * front
liner = step(.0004, -.0004, ld - (.0007 + .0019 * step(.15, 1, lt))) * above * step(.02, .07, lt) * front; liner = np.maximum(liner, .5 * step(.0011, .0002, ud) * step(.3, .8, step(.035, .05, x)) * front); liner = liner * step(E['r'] - .0012, E['r'] - .0004, np.sqrt((x - E['c'][0]) ** 2 + (y - E['c'][1]) ** 2 + (z - E['c'][2]) ** 2))  # not on the pocket behind the lids
crease, ct = line(lid + np.array([[0, .0062]])); fold = .34 * np.exp(-(crease / np.where(y > np.interp(x, lid[:, 0], lid[:, 1]) + .0062, .0022, .0008)) ** 2) * step(.08, .5, ct) * step(1.02, .8, ct) * front
q = np.array(cell(D, 8)).astype('f4') / 255; tone = np.median(np.concatenate([q[220:234, 228:252].reshape(-1, 3), q[218:232, 326:350].reshape(-1, 3)]), 0) * np.median(skin[known & (deep > .13) & (y > D['at'][1] + .045)], 0) / np.median(q[150:172, 262:318].reshape(-1, 3), 0)  # the lid itself, taken from the closed eyes
band = above * front * step(.0068, .0048, np.where(above, ld, 1)) * step(-.02, .03, lt) * step(1.02, .97, lt); skin = skin * (1 - .85 * band[..., None]) + tone * .85 * band[..., None]
skin = skin * (1 - fold[..., None] * [.4, .62, .7]); md, mt = line(curve(M['line'])); seam = np.exp(-(md / .0013) ** 2) * front * step(1.03, .7, mt) * .72; skin = skin * (1 - seam[..., None]) + np.array([.36, .15, .12]) * seam[..., None]; skin = skin * (1 - liner[..., None]) + np.array([.13, .07, .05]) * liner[..., None]; col = skin * (1 - hair[..., None]) + hc * hair[..., None]
save = lambda file, a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{public}/textures/folk/{file}_{name}.webp', quality=90, method=5)
hair = np.maximum(hair, bare * step(.52, .30, blur((skin.max(-1) - skin.min(-1)) / np.maximum(skin.max(-1), .02), 2)) if D.get('pale') else beard * np.maximum(step(.42, .22, blur(skin @ [.3, .5, .2], 2)), step(.32, .2, blur((skin.max(-1) - skin.min(-1)) / np.maximum(skin.max(-1), .05), 2)))); col[:24, :24] = [.05, .012, .012]; hair[:24, :24] = 0
save('skin_head', col); save('mask', np.stack([lips, np.maximum(brow, liner), hair], -1)); print('skin', np.median(skin[known & (deep > .1)], 0).round(3))
del skin, hc, hw, col, sure, known_, w, s, good, dim, crease, ct, fold, band, seam, md, mt, ld, lt, ud, above, eye, spots

# folds and flush that come and go with a movement: the drawn expression, looked at from the moved face, against the face at rest (0.5 = no change)
mid = np.array(D['rest']['c'], 'f4'); wide = np.stack([where[..., 0], y], -1)
if D['rest'].get('anchors'):  # another face: its heights and widths are laid on those of the drawn expressions (brows, eyes, base of the nose, mouth, chin)
    a = D['rest']['anchors']; b = [D['at'][1] - (q - mid[1]) * D['rest']['k'] for q in (189, 230.5, 293, 316, 375)]; scale = .0395 / head['extra']['eyes'][0]['at'][0]; ay, by = np.array(a[::-1]), np.array(b[::-1]); lay = lambda h: np.where(h > ay[-1], h - ay[-1] + by[-1], np.where(h < ay[0], h - ay[0] + by[0], np.interp(h, ay, by))); wide = np.stack([wide[..., 0] * scale, lay(wide[..., 1])], -1)
def sheet(i, move, inner, base):
    """Brightness and redness against the rest, on the face picture."""
    d = read(morph[moves.index(move)]); shift = np.zeros((N, N, 2), 'f4')
    for t in tris:  # only the front matters
        if pos[t, 2].min() < .04 + D['eye']['c'][2] - .1072: continue
        q = uv[t] * [N, -N] + [0, N]; x0, y0 = np.floor(q.min(0)).astype(int); x1, y1 = np.ceil(q.max(0)).astype(int) + 1; X, Y = np.meshgrid(np.arange(x0, x1), np.arange(max(0, y0), min(N, y1))); e = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(e) < 1e-6 or not X.size: continue
        a = ((q[1, 1] - q[2, 1]) * (X + .5 - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y + .5 - q[2, 1])) / e; b = ((q[2, 1] - q[0, 1]) * (X + .5 - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y + .5 - q[2, 1])) / e; w = np.stack([a, b, 1 - a - b], -1); k = (w > -.05).all(-1); shift[Y[k], X[k] % N] = (w[k] @ d[t])[:, :2]
    im, zero = (np.array(cell(D, j)).astype('f4') / 255 for j in (i, 0)); inner, base = np.array(inner, 'f4'), np.array(base, 'f4'); ang = lambda l: np.arctan2(l[1, 1] - l[0, 1], l[1, 0] - l[0, 0]); r = ang(inner) - ang(base); o, m = inner.mean(0), base.mean(0)
    px = lambda p: np.stack([mid[0] + p[..., 0] / D['rest']['k'], mid[1] - (p[..., 1] - D['at'][1]) / D['rest']['k']], -1); g = px(wide + shift) - m; g = np.stack([np.cos(r) * g[..., 0] - np.sin(r) * g[..., 1], np.sin(r) * g[..., 0] + np.cos(r) * g[..., 1]], -1) + o; f = px(wide); del shift
    A, B = look(blur(im, 1), g[..., 0], g[..., 1]), look(blur(zero, 1), f[..., 0], f[..., 1]); la, lb = A @ [.3, .5, .2], B @ [.3, .5, .2]; del f, g; ratio = la / np.maximum(lb, .05); red = (A[..., 0] / np.maximum(A[..., 1], .05)) / (B[..., 0] / np.maximum(B[..., 1], .05)); return np.clip(ratio / np.median(ratio[known & (deep > .11)]), .4, 1.6), np.clip(red, .8, 1.5)
away = lambda d, a, b: step(a, b, blur(d.astype('f4'), 1)); keep = front * away(1 - np.maximum(lips, (blur(lips, 9) > .02)), .3, .9) * bare * (1 - np.clip(blur(np.maximum(brow, liner), 7) * 4, 0, 1)) * step(.088, .075, x) * (1 - hair); keep = blur(keep, 4)
keep = keep * (1 - blur(beard, 5))  # a beard has no folds
if D.get('bare') == 'all': keep = keep * step(D['at'][1] + .085, D['at'][1] + .06, y) * step(.072, .058, x)  # the drawn expressions have hair there
s1, r1 = sheet(2, 'grin', [[268, 239], [310, 235]], [[267, 240], [310, 239]]); s2, _ = sheet(9, 'worry', [[267, 251], [311, 248]], [[267, 240], [310, 239]])
mix = lambda s, k: .5 * (1 + (np.clip(blur(s, 2), .5, 1.4) - 1) * k * 1.5 * D['rest'].get('strength', 1)); save('folds', np.stack([mix(s1, keep), mix(s2, keep * step(D['at'][1] + .012, D['at'][1] + .022, y)), .5 * np.clip(1 + (blur(r1, 12) - 1) * keep, 0, 2)], -1))
