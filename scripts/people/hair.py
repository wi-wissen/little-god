"""Hair as one painted volume, from the four drawings of a head sheet. The volume is a distance from a middle point for every direction, spread out on a disc (its centre at the back of the head, its rim under the face); outlines give its shape, light and dark its relief, and every point takes its colour from the drawing that sees it best.
python3 -I scripts/people/hair.py <name>  (after the head is baked once; bake again afterwards)"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import blur, curve, fill, look, numbers, step, views  # noqa: E402

name = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); public = f'{HERE}/../../public'
D = numbers(name); V = views(D); H = D['hair']
if H.get('warm'):  # hair as light as the ground: what is not redder than the ground by this much is ground
    for v in V.values(): red = blur((v.rgb[..., 0] - v.rgb[..., 2] - (v.ground[0] - v.ground[2]) - H['warm'][0]) / (H['warm'][1] - H['warm'][0]), .8); v.solid = v.solid * step(0, 1, np.maximum(red, (H['deep'] - blur(v.rgb.mean(-1), .8)) / .06) if 'deep' in H else red)  # deep: what is darker than this is hair whatever its colour
C, A = np.array(H['middle']), np.array(H['back']) / np.linalg.norm(H['back']); E1 = np.array([1., 0, 0]); E2 = np.cross(A, E1); WIDE = H['wide']


def disc(n):
    """Directions of the points of the disc picture."""
    g = (np.arange(n) + .5) / n * 2 - 1; x, y = np.meshgrid(g, g); r = np.hypot(x, y); t = np.minimum(r, 1.1) * WIDE; s = np.where(r > 1e-6, np.sin(t) / np.maximum(r, 1e-6), WIDE)
    return np.cos(t)[..., None] * A + (s * x)[..., None] * E1 + (s * y)[..., None] * E2, r


def place(d):
    """Disc coordinates 0 .. 1 of directions."""
    t = np.arccos(np.clip(d @ A, -1, 1)); a, b = d @ E1, d @ E2; s = np.maximum(np.hypot(a, b), 1e-9); r = t / WIDE; return .5 + .5 * a / s * r, .5 + .5 * b / s * r


def skin(n):
    """Distance of the skin in every direction."""
    raw = __import__('subprocess').check_output(['node', f'{HERE}/tight.mjs', '--plain', f'{public}/folk/human-{name}.bin']); size = struct.unpack('<I', raw[:4])[0]; head = json.loads(raw[4:4 + size])
    def read(e): kind, at, count, width, scale = e; a = np.frombuffer(raw, {'S': '<u2', 's': '<i2', 'b': 'i1', 'B': 'u1'}[kind], count, 4 + size + at); return (a * scale if scale else a).reshape(-1, width)
    f = head['parts']['face']; p, t = read(f['at']['position']), read(f['ix']).reshape(-1, 3).astype(int); out = np.zeros((n, n), 'f4'); q = []
    for w in np.random.default_rng(1).dirichlet([1, 1, 1], 60): q.append((p[t] * w[None, :, None]).sum(1))
    q = np.concatenate(q) - C; r = np.linalg.norm(q, axis=1); u, v = place(q / r[:, None]); k = (u < 1) & (v < 1) & (u > 0) & (v > 0); np.maximum.at(out, ((v[k] * n).astype(int), (u[k] * n).astype(int)), r[k])
    for _ in range(14): b = np.max([np.roll(out, s, a) for s in (1, -1) for a in (0, 1)], 0); out = np.where(out > 0, out, b)
    return blur(out, 1.2)


def normal(P):
    a, b = np.gradient(P, axis=1), np.gradient(P, axis=0); n = np.cross(a, b); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12; return n * np.sign((n * (P - C)).sum(-1, keepdims=True))


def patch(rgb, m, hair, size=44, far=250):
    """Closes the places m of a drawing with overlapping tiles of real hair from nearby, chosen by distance and by how well they meet what is around."""
    h, w = m.shape; good = ((hair > .9) & (m < .02)).astype('f4'); base = fill(rgb * 1, good); out, sum_ = np.zeros_like(rgb), np.zeros((h, w), 'f4'); g = np.hanning(size + 2)[1:-1]; win = np.outer(g, g).astype('f4') + 1e-3
    whole = np.pad(good, ((1, 0), (1, 0))).cumsum(0).cumsum(1); share = lambda y, x: whole[y + size, x + size] - whole[y, x + size] - whole[y + size, x] + whole[y, x]
    offs = [(dy, dx) for dy in range(-far, far + 1, 10) for dx in range(-far, far + 1, 10)]
    for y in range(0, h - size, size // 2):
        for x in range(0, w - size, size // 2):
            if m[y:y + size, x:x + size].max() < .02: continue
            known, here, best = good[y:y + size, x:x + size, None], base[y:y + size, x:x + size], (1e9, None)
            for dy, dx in offs:
                a, b = y + dy, x + dx
                if a < 0 or b < 0 or a + size > h or b + size > w or share(a, b) < size * size * .97: continue
                t = base[a:a + size, b:b + size]; e = (np.abs(t - here) * known).sum() / (known.sum() + 40) * 6 + np.abs(t.mean((0, 1)) - here.mean((0, 1))).sum() + np.hypot(dy, dx) / far * .25
                if e < best[0]: best = (e, t)
            t = here if best[1] is None else best[1]; out[y:y + size, x:x + size] += t * win[..., None]; sum_[y:y + size, x:x + size] += win
    s = blur(m, .8)[..., None]; return rgb * (1 - s) + np.where(sum_[..., None] > 0, out / np.maximum(sum_, 1e-6)[..., None], base) * s


for q, l in H.get('gone', {}).items():  # what stands out of the hair and is built as a piece of its own (horns) counts as ground
    m = Image.new('L', (V[q].solid.shape[1], V[q].solid.shape[0]), 0); [ImageDraw.Draw(m).polygon([tuple(p) for p in o], fill=255) for o in l]; m = np.array(m) > 127; V[q].solid = V[q].solid * ~m; V[q].rgb = np.where(m[..., None], V[q].ground, V[q].rgb)

for q, l in H.get('over', {}).items():  # bands, flowers, feathers on the hair are built as pieces of their own; here the hair closes over them
    if H.get('fill') != 'tiles':  # from the hair around, in one soft colour
        m = Image.new('L', (V[q].solid.shape[1], V[q].solid.shape[0]), 0); [ImageDraw.Draw(m).polygon([tuple(p) for p in o], fill=255) for o in l]; m = blur(np.array(m).astype('f4') / 255, 1.2); c_ = fill(V[q].rgb * 1, (m < .02) * V[q].solid * (~V[q].skin if H.get('overHair') else 1) * (V[q].rgb.max(-1) - V[q].rgb.min(-1) < H.get('pure', 9))); V[q].skin = V[q].skin & (m < .5) if 'pure' in H else V[q].skin; V[q].rgb = V[q].rgb * (1 - m[..., None]) + c_ * m[..., None]  # overHair: filled only from hair, not from the crest around it; pure: nothing more colourful than this counts as hair, and the places are hair, not skin
        continue
    # fill: 'tiles': with pieces of the strands nearby
    m = Image.new('L', (V[q].solid.shape[1], V[q].solid.shape[0]), 0); [ImageDraw.Draw(m).polygon([tuple(p) for p in o], fill=255) for o in l]
    if H.get('odd'): m = Image.fromarray(np.maximum(np.array(m), np.array(Image.fromarray((((V[q].rgb.max(-1) - V[q].rgb.min(-1)) > H['odd']) * (V[q].solid > .5) * ~V[q].skin * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7)))))
    m = blur(np.array(m).astype('f4') / 255, 1.2) * ~V[q].skin; V[q].rgb = patch(V[q].rgb, m, V[q].solid * ~V[q].skin); shut = np.array(Image.fromarray(((V[q].solid > .5) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MinFilter(31))) > 0; V[q].solid = np.maximum(V[q].solid, m * shut)

for q, l in H.get('lend', {}).items():  # a place under feathers takes the strands of a clean place of the same view: outline and step to it
    for o, (dx, dy) in l: m = Image.new('L', (V[q].solid.shape[1], V[q].solid.shape[0]), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in o], fill=255); m = blur(np.array(m).astype('f4') / 255, 4)[..., None]; V[q].rgb = V[q].rgb * (1 - m) + np.roll(V[q].rgb, (-dy, -dx), (0, 1)) * m

for q, (mid, l) in H.get('mirror', {}).items():  # a side that is hidden behind feathers takes the hair of the other side
    m = Image.new('L', (V[q].solid.shape[1], V[q].solid.shape[0]), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in l], fill=255); m = np.array(m) > 127; soft = blur(m.astype('f4'), 5)[..., None]; x_ = np.clip(2 * mid - np.arange(m.shape[1]), 0, m.shape[1] - 1).round().astype(int)
    for k in ('rgb', 'solid', 'skin'): a = getattr(V[q], k); setattr(V[q], k, a * (1 - soft) + a[:, x_] * soft if k == 'rgb' else np.where(m, a[:, x_], a))

MIRROR = np.array([-1., 1, 1]); SEEN = [('front', 0), ('three', 0), ('three', 1), ('side', 0), ('side', 1), ('back', 0)]
for v in V.values():
    v.hair = v.solid * ~v.skin
    # the closed mass without single loops and flyaways
    m = Image.fromarray(((blur(v.hair.astype('f4'), 1.5) > .8) * 255).astype('uint8')); m = m.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7)); s = np.array(m).astype('f4') / 255; v.mass = blur((blur(s, 11) > .72).astype('f4'), 7) > .32; v.mass &= ~v.skin

n = 384; d, r = disc(n); R = np.full((n, n), .15, 'f4'); base = skin(n)
P = lambda R, d=d: C + d * R[..., None]


def rim(v):
    """How far the hair reaches in the picture for every angle around the middle, and where the drawing says so."""
    x, y = v.spot(C); a = np.linspace(0, 2 * np.pi, 720, endpoint=False); s = np.arange(0, 420); X, Y = x + np.cos(a)[:, None] * s, y - np.sin(a)[:, None] * s
    inside = look(v.mass.astype('f4'), X, Y) > .5; inside &= (X > 0) & (Y > 0) & (X < 899) & (Y < 799); far = np.where(inside.any(1), s[-1] - np.argmax(inside[:, ::-1], 1), 0)
    beyond = look(v.skin.astype('f4'), x + np.cos(a) * (far + 6), y - np.sin(a) * (far + 6)) > .5; return a, far * v.k, ~beyond & (far > 60)


rims = {n: rim(v) for n, v in V.items()}
for turn in range(60):
    up, sum_ = np.zeros_like(R), np.full_like(R, .02)
    for name_, flip in SEEN:
        v = V[name_]; e = d * (MIRROR if flip else 1); side = e @ v.to; q = e * R[..., None]; X, Y = q @ v.right, q @ v.up; ang = np.arctan2(Y, X) % (2 * np.pi); s = np.hypot(X, Y)
        a, want, ok = rims[name_]; b = (ang / 2 / np.pi * 720).astype(int) % 720; have = np.zeros(720); ring = np.abs(side) < .6; np.maximum.at(have, b[ring], s[ring]); f = np.where(ok & (have > 0), want / np.maximum(have, .02), 1); f = np.clip(f, .8, 1.25); w = ok.astype(float); ker = np.exp(-(np.arange(-12, 13) / 5) ** 2)
        pad = lambda z: np.convolve(np.r_[z[-12:], z, z[:12]], ker, 'valid'); f = pad(f * w) / (pad(w) + 1e-6) * (w > 0) + (w == 0)
        k = np.exp(-(side / .22) ** 2) * w[b] * ({'front': 1.7, 'back': .8, 'three': .25 if flip else .7}.get(name_, 1)); up += k * (f[b] - 1); sum_ += k
    R *= 1 + .8 * up / sum_; R = np.where(r < 1.05, blur(R, 3.5), R)
if H.get('bun'):  # a bun is narrower than the head: beside it the volume stays near the skull. [half width, room over the skin] in metres
    wide_, over = H['bun']; near = base + over; lim = np.maximum(near, wide_ / np.maximum(np.abs(d[..., 0]), 1e-3)); R = np.where(r < 1.05, blur(np.minimum(R, lim), 1.5), R)
MASS = R.copy()


def seen(P, N):
    """Weight, colour and hair share of every view at every point."""
    out = []
    for name_, flip in SEEN:
        v = V[name_]; m = MIRROR if flip else 1; q, nn = P * m, N * m; X, Y = v.spot(q); f = nn @ v.to; out.append((f, X, Y, v))
    return out


def region(R):
    """Share of hair at every direction, as the drawings show it."""
    p = P(R); N = normal(blur(p, 3)); a = np.zeros_like(R); s = np.full_like(R, 1e-4)
    for f, X, Y, v in seen(p, N):
        w = np.clip(f, 0, 1) ** 3 * (1.6 if v.name == 'side' else 1); a += w * (1 - look(blur(v.skin.astype('f4'), 1.5), X, Y)); s += w
    return a / s


temple = step(.05, .3, d[..., 2]) * step(*H.get('flat', [.35, .1]), d[..., 1])  # beside the face the locks lie on the skin
nape = H.get('nape', 1) * step(-.05, -.35, d[..., 2]) * step(-.1, -.35, d[..., 1])  # low at the back the mass sits right on the neck
full = H.get('full', 0) * step(.45, .15, d[..., 2])  # curls under the rim of a helmet: metres the hair stands off behind the temples although its band is narrow
def under(g):
    """Below a helmet the hair goes on for a bit towards the back of the head, so that no skin shows between the two."""
    if not H.get('overHair'): return g
    i = np.clip(np.round((np.arange(n) - n / 2) * 1.09 + n / 2), 0, n - 1).astype(int); return np.maximum(g, g[np.ix_(i, i)])


for _ in range(3):
    own = region(R) > .5; low_ = blur((under(own) & ~own).astype('f4'), 1.5); h = blur(under(own) * (P(R)[..., 1] > H['low']).astype('f4'), 2); inside = blur(h, 9)  # .5 at the edge, 1 deep inside
    over = np.clip((inside - .5) * 2, 0, 1); wide_ = blur(h, 26); R = np.where(base > 0, np.where(h > .5, np.maximum(base + .0035 * step(0, .3, over) + full * step(0, .6, over), np.minimum(MASS, base + .002 + .055 * step(0, 1, over) ** (1 + 2.8 * temple) + .02 * over + .2 * step(.6 - .1 * nape, 1 - .3 * nape, wide_))), base - .004), MASS); R = np.where(base > 0, R * (1 - low_) + np.minimum(R, base + .002) * low_, R); R = blur(R, 1.6)


def paint(R, n, calm):
    """calm: the volume without relief; it decides which drawing is used, so that the areas stay large"""
    d, r = disc(n); big = np.array(Image.fromarray(R.astype('f4'), 'F').resize((n, n), Image.BICUBIC)); p = C + d * big[..., None]; N = normal(blur(P(calm), 7)); N = np.stack([np.array(Image.fromarray(N[..., i].astype('f4'), 'F').resize((n, n), Image.BICUBIC)) for i in range(3)], -1); W, col, al = [], [], []
    for f, X, Y, v in seen(p, N):
        ok = look(v.ok, X, Y); W.append((np.clip(f - .05, 0, 1) + 1e-4) ** 5 * ok ** 2 * (1 + 7 * step(.42, .66, d[..., 2]) if v.name == 'front' else 1) * {'side': 1.12, 'back': 1.08, 'front': 1.3}.get(v.name, 1)); col.append(look(v.rgb, X, Y)); al.append(ok)
    W = np.array([blur(w, n / 384 * 3) * (w > 1e-9) for w in W]); top = W.max(0); soft = np.array([blur((w >= top * .999).astype('f4') * (top > 1e-6), n / 384 * .9) for w in W]) * (W > top * .02); s = soft.sum(0); c = (soft[..., None] * np.array(col)).sum(0) / np.maximum(s, 1e-6)[..., None]
    return c, np.clip(s, 0, 1) * (top > 2e-6), W.argmax(0), p, r


for v in V.values(): v.ok = np.array(Image.fromarray(((v.solid > .85) * ~v.skin * 255).astype('uint8')).filter(ImageFilter.MinFilter(3))).astype('f4') / 255 * (step(.55, .95, blur(v.mass.astype('f4'), 8)) if H.get('wild') else 1)  # wild: single hairs let the background through
if H.get('overHair'):
    for v in V.values(): v.ok = v.ok * blur((v.rgb[..., 2] < v.rgb[..., 0] + .02).astype('f4'), 1) ** 4  # a blue crest seen between the curls is not hair


# relief: what is painted light stands out, what is dark lies deep
R = blur(R, 2.6); rim_ = step(.25, .45, wide_) * step(.8, .6, wide_); R = R * (1 - rim_) + blur(R, 6) * rim_; calm = R.copy(); c, k, *_ = paint(R, n, calm); k1 = k; lum = fill(c, k > .6) @ [.4, .45, .15]; relief = (blur(lum, 2) - blur(lum, 9)) * H['relief'][0] + (blur(lum, 5) - blur(lum, 20)) * H['relief'][1]
R = R + blur(np.clip(relief, -.013, .009) * step(.55, .9, inside) * (r < 1), 2.1); R = np.where((h > .4) & (base > 0), np.maximum(R, base + .0035 * step(.4, .8, h)), R)
if H.get('cloth'):  # a headscarf is painted with the hair, but stands above it with an edge of its own: outlines in the views, raise in metres
    p_ = P(R); n_ = normal(blur(p_, 3)); a_, s_ = np.zeros_like(R), np.full_like(R, 1e-4)
    for v in V.values(): m = Image.new('L', (v.solid.shape[1], v.solid.shape[0]), 0); [ImageDraw.Draw(m).polygon([tuple(q) for q in l], fill=255) for l in H['cloth'].get(v.name, [])]; v.cloth = np.array(m).astype('f4') / 255 * ~v.skin
    for f, X, Y, v in seen(p_, n_): w = np.clip(f, 0, 1) ** 4; a_ += w * look(v.cloth, X, Y); s_ += w
    R = R + H['cloth']['raise'] * blur(step(.42, .58, a_ / s_), .8) * (r < 1)
N = 2048; c, k, who, p, r2 = paint(R, N, calm); c = fill(c, step(.3, .7, k))
edge = np.array(Image.fromarray((h * .5 + .5 * region(R) * (h > .1)).astype('f4'), 'F').resize((N, N), Image.BICUBIC)); lum = c @ [.4, .45, .15]; thick = np.array(Image.fromarray(np.where(base > 0, blur(R - base, 5) + .02 * step(H['low'] + .053, H['low'] + .073, P(R)[..., 1]), 1).astype('f4'), 'F').resize((N, N), Image.BICUBIC)); big_t = np.array(Image.fromarray(temple.astype('f4'), 'F').resize((N, N), Image.BICUBIC)); edge = edge * step(.004, .011 + .022 * big_t, thick)  # at the nape the skin picture carries the last hairs
edge = edge * (1 - big_t) + blur(edge, 14) * big_t; alpha = step(.34, .56, edge + .3 * (1 + big_t) * (blur(lum, 1.2) - blur(lum, 9)))
whole = Image.fromarray(((alpha > .3) * 255).astype('uint8')).copy(); seeds = [(N // 2, N // 2)]
if whole.getpixel(seeds[0]) == 0:  # under a helmet the back of the head shows no hair: every larger area counts, not the one in the middle
    left = np.array(whole.resize((256, 256), Image.NEAREST)) > 0; seeds = []
    while left.any():
        y, x = np.argwhere(left)[0]; part = Image.fromarray((left * 255).astype('uint8')).copy(); ImageDraw.floodfill(part, (int(x), int(y)), 128); part = np.array(part) == 128; left &= ~part
        if part.sum() > 200: y, x = np.argwhere(part)[part.sum() // 2]; seeds.append((int((x + .5) * N / 256), int((y + .5) * N / 256)))
    print('areas of hair', len(seeds))
for s_ in seeds: whole.getpixel(s_) and ImageDraw.floodfill(whole, s_, 128)
alpha = alpha * blur((np.array(whole) == 128).astype('f4'), 1.5)  # no single patches on the neck
Image.fromarray((np.clip(np.dstack([c, alpha]), 0, 1) * 255).astype('uint8'), 'RGBA').save(f'{public}/textures/folk/hair_{name}.webp', quality=90, exact=True, method=5)
m = H['grid']; small = np.array(Image.fromarray(R.astype('f4'), 'F').resize((m, m), Image.BOX))

# loose loops: a band of the drawing along the outline of every view, standing in the plane of that outline
ATLAS = (2048, 736); atlas = np.zeros((ATLAS[1], ATLAS[0], 4), 'f4'); cards = []; q = P(np.array(Image.fromarray(small, 'F').resize((n, n), Image.BICUBIC))); x0, CUT = H.get('cut', [185, 660]); STEPS = 60


def put(im, w, h): return np.dstack([np.array(Image.fromarray(im[..., i].astype('f4'), 'F').resize((w, h), Image.LANCZOS)) for i in range(im.shape[2])])


for i, v in enumerate(V.values()):
    alpha = step(.12, .6, np.abs(v.rgb - v.ground).max(-1) / .55) * ~v.skin; pure = np.clip((v.rgb - v.ground * (1 - alpha[..., None])) / np.maximum(alpha, .25)[..., None], 0, 1); pure = fill(np.where(alpha[..., None] > .85, v.rgb, pure), alpha > .5);
    if H.get('warm'): alpha = v.solid * ~v.skin * step(.3, .9, v.solid); pure = fill(v.rgb * 1, (np.array(Image.fromarray(((v.solid * ~v.skin > .95) * 255).astype('uint8')).filter(ImageFilter.MinFilter(5))) > 0).astype('f4'))  # nearly the colour of the ground: single hairs take the colour of the locks beside them
    im = np.dstack([pure, alpha])[:, x0:x0 + CUT][:660]
    atlas[:512, i * 512:i * 512 + 512] = np.clip(put(im, 512, 512), 0, 1); cx, cy = v.spot(C); drawn = rims[v.name][1] / v.k  # edge of the drawn mass: loops keep their distance from it, also where the volume differs
    for flip in ((0, 1) if v.name == 'three' else (0,)):
        off = (q - C) * (MIRROR if flip else 1); X, Y, Z = off @ v.right, off @ v.up, off @ v.to; ang = np.arctan2(Y, X) % (2 * np.pi); s = np.hypot(X, Y); rows, band = [], []
        for j in range(STEPS):
            a = j / STEPS * 2 * np.pi; k = (np.abs((ang - a + np.pi) % (2 * np.pi) - np.pi) < .06) & (h > .5) & (r < 1); far = s[k].max() if k.any() else 0; z = np.median(Z[k & (s > far - .004)]) if k.any() else 0; edge_ = drawn[int(j / STEPS * 720)]; line = np.arange(0, 420); xx, yy = cx + np.cos(a) * line, cy - np.sin(a) * line
            al = look(v.hair.astype('f4'), xx, yy) > .4; al[line > edge_ + H['loops'] * (1 if np.sin(a) > -.55 else .4)] = 0; al[(yy > 640) | (xx < x0) | (xx > x0 + CUT - 1)] = 0; end = max(line[al].max() - edge_, 0) * v.k if al.any() else 0; near = (line > edge_) & (line < edge_ + 45); rows.append((a, far, far + end, z, look(v.skin.astype('f4'), xx[near], yy[near]).max(initial=0) > .5 or edge_ < 60, edge_))
        z = np.array([w[3] for w in rows]); z = (np.roll(z, 1) + 2 * z + np.roll(z, -1)) / 4; ends = np.array([w[2] for w in rows]); ends = np.max([ends, np.roll(ends, 1), np.roll(ends, -1)], 0)
        for j, (a, far, _, _, bad, edge_) in enumerate(rows):
            pts = []
            for e in [max(far - .016, .01), far + .004, max(ends[j] + .004, far + .005)]: p = C + v.right * np.cos(a) * e + v.up * np.sin(a) * e + v.to * z[j]; m = edge_ + (e - far) / v.k; pts.append([*(p * (MIRROR if flip else 1)).round(5).tolist(), round((cx + np.cos(a) * m - x0) / CUT * .25 + i * .25, 5), round((cy - np.sin(a) * m) / 660 * 512 / ATLAS[1], 5)])
            band.append({'p': pts, 'off': bool(bad or far < .06 or any(a_ <= j <= b_ for a_, b_ in H.get('still', {}).get(v.name, [])))})  # still: steps around the middle (6 degrees each) without loops
        for j in range(STEPS):  # bands run out towards the skin instead of being cut
            if band[j - 1]['off'] or band[(j + 1) % STEPS]['off']: band[j]['p'][2] = band[j]['p'][1] = band[j]['p'][0]
        cards.append({'one': v.name in ('front', 'back'), 'to': (v.to * (MIRROR if flip else 1)).round(4).tolist(), 'flip': flip, 'band': band})

# single tendrils: straightened out of a drawing, hung on lines known from two drawings
hang = []
for i, t in enumerate(H['tendrils']):
    v = V[t['view']]; soft = not t.get('only'); l = curve(t['line']); d_ = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]; L = 670; s = np.linspace(0, d_[-1], L); x, y = np.interp(s, d_, l[:, 0]), np.interp(s, d_, l[:, 1]); tx, ty = np.gradient(x), np.gradient(y); q_ = np.hypot(tx, ty); u = np.linspace(-1, 1, 34)[:, None] * t['w']
    X, Y = x + ty / q_ * u, y - tx / q_ * u; c = look(v.rgb, X, Y); c = c * (np.array(t['tone'], 'f4') / c.mean((0, 1))) if 'tone' in t else c; alpha = (1 if t.get('whole') else step(.18, .55, np.abs(c - v.ground).max(-1) / .55)) * np.ones(c.shape[:2], 'f4') * (step(1, .75, np.abs(np.linspace(-1, 1, 34)))[:, None] * step(0, .08, np.linspace(0, 1, L)) * step(1, .97, np.linspace(0, 1, L)) if soft else 1); c = fill(np.where(alpha[..., None] > .6, c, 0), alpha > .6); row, off = 516 + 36 * (i // 3), (i % 3) * 682; atlas[row:row + 34, off:off + L] = np.dstack([c, alpha]); hang.append({'uv': [off / ATLAS[0], (off + L) / ATLAS[0], row / ATLAS[1], (row + 34) / ATLAS[1]]})
Image.fromarray((np.clip(atlas, 0, 1) * 255).astype('uint8'), 'RGBA').save(f'{public}/textures/folk/loops_{name}.webp', quality=90, exact=True, method=5)
json.dump({'cards': cards, 'hang': hang}, open(f'{HERE}/{name}-loops.json', 'w'), separators=(',', ':'))
open(f'{HERE}/{name}-hair.bin', 'wb').write((small * 1e5).astype('<u2').tobytes())
print('radius', R[r < 1].min(), R[r < 1].max())
