"""Cuts the surfaces of the land out of the two sheets land_good.webp and land_evil.webp (4 x 4 materials, same pattern in the same places).

Run:  python3 scripts/textures/land.py [name ...]     (numpy and pillow, about 10 s per surface; without names all of them)
Writes public/textures/nature/<name>/{color,evil,relief,mask}.webp and the lines of LAYERS in src/render/nature/land.js.

The tools (register both sheets, quilt, lay courses, the four pictures) are those of cut.py.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
__file__ = os.path.join(HERE, 'cut.py')
exec(open(__file__).read().split('# ---------- the surfaces ----------')[0].replace("'good.webp', 'evil.webp'", "'land_good.webp', 'land_evil.webp'"))  # only its functions, not its surfaces
OUT = os.path.join(ROOT, 'public', 'textures', 'nature')
SMALL = {'relief', 'mask'}  # read at 512 px


def picture(kind, name, a, quality):
    os.makedirs(os.path.join(OUT, kind), exist_ok=True)
    i = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    if name in SMALL:
        i = i.resize((512, 512), Image.BOX)
    i.save(os.path.join(OUT, kind, f'{name}.webp'), quality=82 if name in SMALL else 70 if name == 'evil' else 77, method=6)


def save(kind, a, size, keep, rough, strength=5, joint=1., wet=(60, 150), vary=1.):
    """Like save() of cut.py, but the evil land is soaked: the change begins as damp in the joints and hollows, then moss and withering follow."""
    a = np.clip(fit(a), 0, 255)
    c, e = a[..., :3], a[..., 3:]
    g, l = c @ W, e @ W
    h = (blur(g, 1.2) * .45 + blur(g, 4) * .55 - blur(g, 30) * .8) * strength / 40
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2
    z, s = 1 / np.sqrt(1 + dx * dx + dy * dy), np.clip((g - g.mean()) / (3 * g.std()) * .5 + .5, 0, 1)
    picture(kind, 'color', c, 88)
    picture(kind, 'relief', np.dstack([(.5 - dx * z * .5) * 255, (.5 - dy * z * .5) * 255, rough[0] + (rough[1] - rough[0]) * s]), 90)
    green = e[..., 1] - .5 * (e[..., 0] + e[..., 2])
    moss = np.clip((blur(green, 3) - green.mean()) / (2 * green.std()) - .3, 0, 1)
    m = np.clip(np.maximum(np.clip((blur(g, 16) - blur(g, 1.5)) / (1.5 * g.std()) - .25, 0, 1), .8 * moss) * 1.3, 0, 1)
    m = np.clip(np.maximum(m * .85, 1.7 * blur(m, 6)), 0, 1) * joint
    face = blur(g, 22)
    face = np.clip((face - face.mean()) / (4 * face.std()) * vary + .5, 0, 1)
    dry = np.clip((l - blur(l, 14)) / (3 * l.std()) * .5 + .35 + .8 * moss, 0, 1)  # moss is dull, bare faces shine
    picture(kind, 'evil', e, 88)
    picture(kind, 'mask', np.dstack([255 * (1 - m), 255 * face, wet[0] + (wet[1] - wet[0]) * dry]), 90)
    mean = [[round(float(v), 3) for v in ((q / 255) ** 2.2).mean((0, 1))] for q in (c, e)]
    layers[kind] = f'  {kind}: {{ size: {size}, keep: {keep}, mean: {mean[0]}, evil: {mean[1]} }},'
    print(layers[kind], flush=True)


def calm(a, much=.75, hot=0.):
    """Evens out single conspicuous things (flowers, lichen, pale stones): what stands out in colour or light, good and evil alike."""
    out = a.copy()
    for i in (0, 3):
        s = a[..., i:i + 3]
        soft = np.dstack([blur_open(s[..., k], 22) for k in range(3)])
        d = np.sqrt((((s - soft) / (s - soft).std((0, 1))) ** 2).mean(2))
        m = np.clip((blur_open(d, 2.5) - 1.55 + hot) / .6, 0, 1)[..., None] * much
        out[..., i:i + 3] = s * (1 - m) + (soft + (s - soft) * .35) * m
    return out


def furrows():
    """Every furrow is laid anew; 14 of them on a picture."""
    src = flat(cell(2, 3), 90, .8)
    row = blur_open(np.repeat(lum(src[..., :3]).mean(1)[:, None], 200, 1), 7)[:, 100]
    top = [y for y in range(20, len(row) - 20) if row[y] == row[y - 20:y + 21].max()]
    low = [a + int(row[a:b].argmin()) for a, b in between(top)]
    assert len(low) > 3, 'no furrows found'
    return courses(src, between(low), 14, 1024, ov=9, seg=(180, 330), vo=40)


def noise(cells):
    """Soft noise of -1 … 1 that repeats."""
    a = blur(rng.standard_normal((PX, PX)).astype(np.float32), PX / cells / 2.5)
    return a / np.abs(a).max()


def slabs():
    """The joints of the sheet do not fit together again, so the slabs are laid anew: own joints, faces from the inside of the stones of the sheet."""
    src, rows = flat(cell(2, 1), 140, .6), 8
    g = lum(src)
    joint = blur_open(np.clip((blur_open(g, 26) - blur_open(g, 2.5)) / g.std() - .35, 0, 1) + 1. * (src[..., 1] > src[..., 0] * .97), 3)
    seeds = []
    for r in range(rows):
        n = 4 + r % 2
        seeds += [((i + .5 * (r % 2) + rng.uniform(-.16, .16)) * PX / n, (r + .5 + rng.uniform(-.13, .13)) * PX / rows) for i in range(n)]
    seeds = np.array(seeds, np.float32)
    y, x = np.mgrid[:PX, :PX].astype(np.float32)
    x, y = x + 13 * noise(9) + 5 * noise(30), y + 12 * noise(9) + 5 * noise(30)
    dx, dy = [(q[None] - s[:, None, None] + PX / 2) % PX - PX / 2 for q, s in ((x, seeds[:, 0]), (y, seeds[:, 1]))]
    d = np.sqrt((dx * .58) ** 2 + dy ** 2)
    own, near = d.argmin(0), np.sort(d, 0)[:3]
    edge = np.minimum(near[1], near[2]) - near[0]
    edge = edge - 14 * np.exp(-(near[2] - near[0]) / 18)  # corners are round
    out, used, h, w = np.zeros((PX, PX, 6), np.float32), np.zeros(g.shape, np.float32), *g.shape
    for i in range(len(seeds)):
        inside = own == i
        X, Y = np.round(dx[i]).astype(int), np.round(dy[i]).astype(int)
        px, py = X[inside], Y[inside]
        best = None
        for _ in range(1200):
            turn, k = rng.integers(0, 2) * 2 - 1, rng.uniform(.62, 1.)
            sx, sy = (px * turn * k + rng.integers(90, w - 90)).astype(int), (py * k + rng.integers(50, h - 50)).astype(int)
            off = (sx < 0) | (sy < 0) | (sx >= w) | (sy >= h)
            sx, sy = np.clip(sx, 0, w - 1), np.clip(sy, 0, h - 1)
            v = 9 * joint[sy[::7], sx[::7]].mean() + 2 * off.mean() + .1 * used[sy[::7], sx[::7]].mean()
            if best is None or v < best[0]:
                best = (v, sx, sy)
        _, sx, sy = best
        used[sy, sx] += 1
        tone = 1 + rng.uniform(-.09, .09)
        out[inside] = src[sy, sx] * tone
    # What is left of old joints in a face is painted over with the face around it
    soft = np.dstack([blur(out[..., c], 14) for c in range(6)])
    l, s = lum(out), lum(soft)
    m = np.clip((s - l) / s * 5 - .5, 0, 1)[..., None]
    out += (soft * (.93 + .1 * noise(200))[..., None] - out) * blur(m[..., 0], 1.2)[..., None]
    earth, green = quilt(flat(cell(0, 2), 80), p=240, ov=80, tries=120) * .8, quilt(flat(cell(0, 0), 80), p=240, ov=80, tries=120) * .8
    grow = np.clip(noise(12) * 4 + noise(60) * 2 - .6, 0, 1)[..., None]
    gap = earth * (1 - grow) + green * grow
    wide = 7 + 4 * noise(20) + 4 * noise(110) + 4 * grow[..., 0]
    face = np.clip((edge - wide) / 2.5, 0, 1)
    rim = np.maximum(edge - wide, 0)
    side = np.clip((np.roll(edge, -3, 0) - np.roll(edge, 3, 0) + np.roll(edge, -3, 1) - np.roll(edge, 3, 1)) / 10, -1, 1) * np.exp(-(rim / 7) ** 2)
    out *= (1 - .3 * np.exp(-(rim / 5) ** 2) + .16 * side)[..., None]  # rounded edges, light from the upper left
    gap = gap * (.55 + .45 * np.clip((wide - edge) / 12, 0, 1))[..., None]  # shadow beside the stones
    return gap * (1 - face[..., None]) + out * face[..., None]


ALL = {'relief', 'mask'}  # read at 512 px


def picture(kind, name, a, quality):
    os.makedirs(os.path.join(OUT, kind), exist_ok=True)
    i = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    if name in SMALL:
        i = i.resize((512, 512), Image.BOX)
    i.save(os.path.join(OUT, kind, f'{name}.webp'), quality=82 if name in SMALL else 70 if name == 'evil' else 77, method=6)


def calm(a, much=.75, hot=0.):
    """Evens out single conspicuous things (flowers, lichen, pale stones): what stands out in colour or light, good and evil alike."""
    out = a.copy()
    for i in (0, 3):
        s = a[..., i:i + 3]
        soft = np.dstack([blur_open(s[..., k], 22) for k in range(3)])
        d = np.sqrt((((s - soft) / (s - soft).std((0, 1))) ** 2).mean(2))
        m = np.clip((blur_open(d, 2.5) - 1.55 + hot) / .6, 0, 1)[..., None] * much
        out[..., i:i + 3] = s * (1 - m) + (soft + (s - soft) * .35) * m
    return out


def furrows():
    """Every furrow is laid anew; 14 of them on a picture."""
    src = flat(cell(2, 3), 90, .8)
    row = blur_open(np.repeat(lum(src[..., :3]).mean(1)[:, None], 200, 1), 7)[:, 100]
    top = [y for y in range(20, len(row) - 20) if row[y] == row[y - 20:y + 21].max()]
    low = [a + int(row[a:b].argmin()) for a, b in between(top)]
    assert len(low) > 3, 'no furrows found'
    return courses(src, between(low), 14, 1024, ov=9, seg=(180, 330), vo=40)


def noise(cells):
    """Soft noise of -1 … 1 that repeats."""
    a = blur(rng.standard_normal((PX, PX)).astype(np.float32), PX / cells / 2.5)
    return a / np.abs(a).max()


def slabs():
    """The joints of the sheet do not fit together again, so the slabs are laid anew: own joints, faces from the inside of the stones of the sheet."""
    src, rows = flat(cell(2, 1), 140, .6), 8
    g = lum(src)
    joint = blur_open(np.clip((blur_open(g, 26) - blur_open(g, 2.5)) / g.std() - .35, 0, 1) + 1. * (src[..., 1] > src[..., 0] * .97), 3)
    seeds = []
    for r in range(rows):
        n = 4 + r % 2
        seeds += [((i + .5 * (r % 2) + rng.uniform(-.16, .16)) * PX / n, (r + .5 + rng.uniform(-.13, .13)) * PX / rows) for i in range(n)]
    seeds = np.array(seeds, np.float32)
    y, x = np.mgrid[:PX, :PX].astype(np.float32)
    x, y = x + 13 * noise(9) + 5 * noise(30), y + 12 * noise(9) + 5 * noise(30)
    dx, dy = [(q[None] - s[:, None, None] + PX / 2) % PX - PX / 2 for q, s in ((x, seeds[:, 0]), (y, seeds[:, 1]))]
    d = np.sqrt((dx * .58) ** 2 + dy ** 2)
    own, near = d.argmin(0), np.sort(d, 0)[:3]
    edge = np.minimum(near[1], near[2]) - near[0]
    edge = edge - 14 * np.exp(-(near[2] - near[0]) / 18)  # corners are round
    out, used, h, w = np.zeros((PX, PX, 6), np.float32), np.zeros(g.shape, np.float32), *g.shape
    for i in range(len(seeds)):
        inside = own == i
        X, Y = np.round(dx[i]).astype(int), np.round(dy[i]).astype(int)
        px, py = X[inside], Y[inside]
        best = None
        for _ in range(1200):
            turn, k = rng.integers(0, 2) * 2 - 1, rng.uniform(.62, 1.)
            sx, sy = (px * turn * k + rng.integers(90, w - 90)).astype(int), (py * k + rng.integers(50, h - 50)).astype(int)
            off = (sx < 0) | (sy < 0) | (sx >= w) | (sy >= h)
            sx, sy = np.clip(sx, 0, w - 1), np.clip(sy, 0, h - 1)
            v = 9 * joint[sy[::7], sx[::7]].mean() + 2 * off.mean() + .1 * used[sy[::7], sx[::7]].mean()
            if best is None or v < best[0]:
                best = (v, sx, sy)
        _, sx, sy = best
        used[sy, sx] += 1
        tone = 1 + rng.uniform(-.09, .09)
        out[inside] = src[sy, sx] * tone
    # What is left of old joints in a face is painted over with the face around it
    soft = np.dstack([blur(out[..., c], 14) for c in range(6)])
    l, s = lum(out), lum(soft)
    m = np.clip((s - l) / s * 5 - .5, 0, 1)[..., None]
    out += (soft * (.93 + .1 * noise(200))[..., None] - out) * blur(m[..., 0], 1.2)[..., None]
    earth, green = quilt(flat(cell(0, 2), 80), p=240, ov=80, tries=120) * .8, quilt(flat(cell(0, 0), 80), p=240, ov=80, tries=120) * .8
    grow = np.clip(noise(12) * 4 + noise(60) * 2 - .6, 0, 1)[..., None]
    gap = earth * (1 - grow) + green * grow
    wide = 7 + 4 * noise(20) + 4 * noise(110) + 4 * grow[..., 0]
    face = np.clip((edge - wide) / 2.5, 0, 1)
    rim = np.maximum(edge - wide, 0)
    side = np.clip((np.roll(edge, -3, 0) - np.roll(edge, 3, 0) + np.roll(edge, -3, 1) - np.roll(edge, 3, 1)) / 10, -1, 1) * np.exp(-(rim / 7) ** 2)
    out *= (1 - .3 * np.exp(-(rim / 5) ** 2) + .16 * side)[..., None]  # rounded edges, light from the upper left
    gap = gap * (.55 + .45 * np.clip((wide - edge) / 12, 0, 1))[..., None]  # shadow beside the stones
    return gap * (1 - face[..., None]) + out * face[..., None]


def sprays():
    """Leaves with holes between them, 2 x 2 fields: broad, needles / small, bark. The cells of the sheet have no gaps, so the shape comes from leaves_shape.webp;
    light and hue follow the cells. Colours beside their mean, the kind of tree gives the tint. The evil twin has frost on the same edges."""
    shape = np.asarray(Image.open(os.path.join(HERE, 'leaves_shape.webp')).convert('RGBA').resize((PX, PX), Image.LANCZOS)).astype(np.float32)
    alpha, l = shape[..., 3] / 255, lum(shape)
    l = blur(l * alpha, 1) / (blur(alpha, 1) + .02) * (alpha < .9) + l * (alpha >= .9)
    out = np.dstack([shape[..., :3], alpha * 255])[None].repeat(2, 0)
    for col, (row, at) in ((2, (0, 0)), (3, (0, 512)), (2, (512, 0))):
        a, here = np.clip(cell(3, col), 0, 255), (slice(row, row + 512), slice(at, at + 512))
        g, inside = l[here], alpha[here] > .5
        rank = np.interp(g, np.quantile(g[inside], np.linspace(0, 1, 65)), np.linspace(0, 1, 65))  # 0 darkest … 1 lightest of the field
        high = np.clip((blur_open(g, .8) - blur_open(g, 5)) / 16, 0, 1)  # upper edges of leaves
        for k in (0, 1):
            c = a[..., 3 * k:3 * k + 3].reshape(-1, 3)
            c = c[np.argsort(c @ W)]
            ramp = np.array([q.mean(0) for q in np.array_split(c, 64)])
            v = rank if k == 0 else np.clip(rank * .66 + .1 + .42 * high * (.5 + rank), 0, 1)
            m = np.dstack([np.interp(v, np.linspace(0, 1, 64), ramp[:, i]) for i in range(3)])
            mean = m[inside].mean(0)
            q = (m @ W)[..., None] / (mean @ W)
            out[k][here[0], here[1], :3] = np.clip((q * .55 + m / mean * .45) * (178 if k == 0 else 160), 0, 255)
    out[..., :3] *= out[..., 3:] / 255  # material.js divides by the cover again
    for k, name in enumerate(('leaves', 'leaves_evil')):
        Image.fromarray(out[k].astype('uint8')).save(os.path.join(OUT, f'{name}.webp'), quality=84, method=6, exact=True)


ALL = {
    'grass': lambda: (quilt(calm(flat(cell(0, 0), 80), .8), p=250, ov=84, tries=420), 2.3, .5, (205, 240), 5, .55, (180, 230), .5),
    'dry': lambda: (quilt(calm(flat(cell(0, 1), 80), .6), p=260, ov=90, tries=420), 2.5, .5, (205, 240), 5, .55, (180, 230), .5),
    'soil': lambda: (quilt(calm(flat(cell(0, 2), 80), .5), p=240, ov=80), 2.2, .45, (215, 245), 5, .7, (110, 200), .5),
    'forest': lambda: (quilt(calm(flat(cell(0, 3), 100), .25), p=230, ov=76, tries=600), 2.2, .6, (190, 240), 5, .6, (170, 225), .6),
    'sand': lambda: (quilt(flat(cell(1, 0), 120, .5), p=300, ov=110, tries=500), 3.2, .4, (215, 245), 5, .5, (120, 205), .4),
    'pebbles': lambda: (quilt(resize(cell(1, 1), 430, 430), p=170, ov=60, tries=600), 2.4, .6, (130, 215), 6, .9, (60, 150)),
    'cliff': lambda: (quilt(flat(cell(1, 2), 130, .6), p=300, ov=110, tries=500), 7., .45, (205, 240), 6, 1.),
    'boulder': lambda: (quilt(calm(flat(cell(1, 3), 90), .5), p=270, ov=96, tries=500), 2.4, .5, (200, 238), 5, 1., (90, 185)),
    'clay': lambda: (quilt(calm(flat(cell(2, 0), 90), .5), p=260, ov=90), 2.6, .45, (210, 240), 4, .7, (110, 200), .5),
    'slabs': lambda: (slabs(), 2.6, .5, (175, 228), 5, .9, (70, 165)),
    'mud': lambda: (quilt(flat(cell(2, 2), 90, .8), p=260, ov=90, tries=420), 2.6, .5, (130, 215), 5, .6, (45, 140), .5),
    'furrows': lambda: (furrows(), 3.4, .5, (210, 242), 6, .8, (120, 200), .4),
    'pine': lambda: (quilt(flat(cell(3, 0), 110, .6), p=280, ov=100, tries=500), 1.5, .5, (195, 235), 6, 1.),
    'olive': lambda: (quilt(flat(cell(3, 1), 110, .6), p=300, ov=110, tries=500), 1.6, .5, (195, 235), 6, 1.),
}

path = os.path.join(ROOT, 'src', 'render', 'nature', 'land.js')
for name in sys.argv[1:] or ALL:
    rng = np.random.default_rng(7)
    save(name, *ALL[name]())
text = open(path).read()
for name, line in layers.items():
    text, n = re.subn(rf'(?m)^  {name}: \{{ size: .*$', line, text)
    assert n == 1, f'{name} not found in LAYERS of land.js'
open(path, 'w').write(text)
