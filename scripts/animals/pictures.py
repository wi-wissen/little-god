"""Coat pictures of the small animals from the drawn sheet (raw/tiere, the lossless original of scripts/drawings/tiere):
python3 scripts/animals/pictures.py [name ...]
Per animal public/textures/animals/<name>.webp with three square tiles: right, front, back. The drawn eyes are painted over (the game puts real
ones there), the colours run on beyond the outline, so that the mesh never catches the grey of the sheet. The same tiles go as raw bytes to
little-god-animals in the temporary folder for bake.mjs. Units: see views.py; the front is counted from its middle."""
import json, os, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
from views import NAMES, view

PX, OUT, RAW = 384, 'public/textures/animals', os.path.join(tempfile.gettempdir(), 'little-god-animals')
SHAPES = json.load(open('scripts/animals/pictures.json'))


def blur(a, r):
    """Three box blurs, nearly a Gaussian."""
    n = max(1, round(r))
    for axis in (0, 1) * 3:
        pad = [(0, 0)] * a.ndim; pad[axis] = (n + 1, n)
        c = np.cumsum(np.pad(a, pad), axis, dtype=np.float64)
        hi, lo = np.take(c, range(2 * n + 1, c.shape[axis]), axis), np.take(c, range(c.shape[axis] - 2 * n - 1), axis)
        a = (hi - lo) / (2 * n + 1)
    return a.astype(np.float32)


def spread(c, m):
    """Let the colours inside of m run into the rest."""
    out, w = c * m[..., None], m.astype(np.float32)
    for r in (1, 3, 6, 12, 24, 48, 96):
        b, s = blur(out.astype(np.float32), r), blur(w[..., None].astype(np.float32), r)[..., 0]
        fill = (w < 0.5) & (s > 0.02)
        out[fill] = (b / np.maximum(s, 1e-4)[..., None])[fill]
        w[fill] = 1
    return out


def tile(name, which, S, W, o):
    a, alpha, (x0, y0, x1, y1) = view(name, which)
    k = (y1 - y0) / 100
    # Pale spots deep inside belong to it, only the outline has to be sure
    body = Image.fromarray(((alpha > 0.5) * 255).astype('uint8')); sure = (alpha > 0.9) | (np.asarray(body.filter(ImageFilter.MinFilter(9))) > 0)
    full = Image.fromarray((sure * 255).astype('uint8')); less = lambda n: np.asarray(full.filter(ImageFilter.MinFilter(n))) > 0
    solid = less(5) | less(3) & (np.asarray(Image.fromarray((less(5) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) == 0)
    light = a @ np.array([0.3, 0.55, 0.15], np.float32)
    # Beyond the outline the colours of the inner coat run on; thin parts have only their own
    grow = lambda x, n: np.asarray(Image.fromarray((x * 255).astype('uint8')).filter(ImageFilter.MaxFilter(n))) > 0
    deep = solid & (less(15) | ~grow(less(15), 21))
    # but not the light from behind, which draws a bright rim
    if o.get('rim', 1): core = less(27).astype(np.float32); share = blur(core, 14); deep &= ~((share > 0.02) & (light > blur(light * core, 14) / np.maximum(share, 1e-4) + 16) & ~less(27))
    v, u = np.mgrid[0:PX, 0:PX].astype(np.float32)
    x, y = ((u + 0.5) / PX - 0.5) * S, (1 - (v + 0.5) / PX) * S - 3
    if which == 0: x = x + W / 2
    else:
        # Rows of the front may be moved and widened so that eyes, chin and chest lie where the side has them
        warp = o.get(['', 'front', 'back'][which], [[0, 0, 0, 1], [100, 100, 0, 1]])
        ys, yo, xo, xs = np.array(warp, np.float32).T
        cx, xk = np.interp(y, ys, xo), np.interp(y, ys, xs)
        x, y = x / xk + cx + (x1 - x0) / k / 2, np.interp(y, ys, yo)
    X, Y = x * k + x0 - 0.5, (y1 - y * k) - 0.5
    good = (X >= 0) & (Y >= 0) & (X < a.shape[1] - 1) & (Y < a.shape[0] - 1)
    c = np.dstack([sample(a[..., i], X, Y) for i in range(3)])
    m, d = (good & (sample(q.astype(np.float32), X, Y) > 0.6) for q in (solid, deep))
    # Units of the tile for painting over
    gx, gy = ((u + 0.5) / PX - 0.5) * S + (W / 2 if which == 0 else 0), (1 - (v + 0.5) / PX) * S - 3
    for ex, ey, rx, ry in o.get(['eyes', 'eyesFront', 'eyesBack'][which], []):
        for q in ([ex, -ex] if which == 1 else [ex]):
            m &= ((gx - q) / rx) ** 2 + ((gy - ey) / ry) ** 2 > 1
    edge = np.clip(blur(m.astype(np.float32), 2) * 2 - 1, 0, 1)[..., None]
    c = c * edge + spread(c, m & d) * (1 - edge)
    # Places the drawing hides (the cat sits, the game needs its flanks) get a piece from elsewhere: view, [x0, y0, x1, y1] from, to
    whole = c.copy()
    for w, f, t in o.get('patch', []):
        if w != which: continue
        a, b = (gx - t[0]) / (t[2] - t[0]), (gy - t[1]) / (t[3] - t[1])
        sx, sy = f[0] + a * (f[2] - f[0]), f[1] + b * (f[3] - f[1])
        U, V = ((sx - (W / 2 if which == 0 else 0)) / S + 0.5) * PX - 0.5, (1 - (sy + 3) / S) * PX - 0.5
        k = np.clip(np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b)) / 0.12, 0, 1)[..., None]
        k[(a < 0) | (a > 1) | (b < 0) | (b > 1)] = 0
        c = c * (1 - k) + np.dstack([sample(whole[..., i], np.clip(U, 0, PX - 2), np.clip(V, 0, PX - 2)) for i in range(3)]) * k
    return np.clip(paint(c, gx, gy, [q[1:] for q in o.get('paint', []) if q[0] == which], which > 0), 0, 255)


def paint(c, x, y, list, both):
    """Clean shapes where the drawing does not fit: ['blob', x, y, rx, ry, colour, soft] and ['line', points, width, colour]; front and back get both sides."""
    rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    for kind, *q in list:
        k = np.zeros(x.shape, np.float32)
        for s in ((1, -1) if both else (1,)):
            if kind == 'blob':
                r = np.hypot((x * s - q[0]) / q[2], (y - q[1]) / q[3]); k = np.maximum(k, np.clip((1 - r) / q[5], 0, 1))
            else:
                p = np.array(q[0], np.float32)
                # Round between the points
                t = np.linspace(0, len(p) - 1, 12 * len(p)); i = np.minimum(t.astype(int), len(p) - 2); f = (t - i)[:, None]
                at = lambda n: p[np.clip(n, 0, len(p) - 1)]
                p = 0.5 * (2 * at(i) + (at(i + 1) - at(i - 1)) * f + (2 * at(i - 1) - 5 * at(i) + 4 * at(i + 1) - at(i + 2)) * f ** 2 + (3 * at(i) - at(i - 1) - 3 * at(i + 1) + at(i + 2)) * f ** 3)
                for n, (a, b) in enumerate(p): k = np.maximum(k, np.clip((q[1] * min(1, 0.35 + 3 * (1 - n / len(p))) - np.hypot(x * s - a, y - b)) / 0.35 + 0.5, 0, 1))
        k = (k * k * (3 - 2 * k))[..., None]; c = c * (1 - k) + rgb(q[4] if kind == 'blob' else q[2]) * k
    return c


def sample(a, X, Y):
    im = Image.fromarray(a.astype(np.float32))
    X, Y = np.clip(X, 0, a.shape[1] - 1.001), np.clip(Y, 0, a.shape[0] - 1.001)
    i, j = X.astype(int), Y.astype(int); f, g = X - i, Y - j
    # Catmull-Rom would ring at the outline; smooth bilinear is enough for tiles near the size of the drawing
    f, g = f * f * (3 - 2 * f) * 0.5 + f * 0.5, g * g * (3 - 2 * g) * 0.5 + g * 0.5
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True)
    for name in sys.argv[1:] or sum(NAMES, []):
        o = SHAPES.get(name, {})
        (_, _, s), (_, _, f), (_, _, b) = (view(name, w) for w in (0, 1, 2))
        W = (s[2] - s[0]) / (s[3] - s[1]) * 100
        S = 1.06 * max(100, W, (f[2] - f[0]) / (f[3] - f[1]) * 100)
        all3 = np.concatenate([tile(name, w, S, W, o) for w in (0, 1, 2)], 1)
        im = Image.fromarray(all3.astype('uint8'))
        im.save(f'{OUT}/{name}.webp', quality=82, method=6)
        open(f'{RAW}/{name}.rgb', 'wb').write(im.tobytes())
        json.dump({'px': PX, 'S': S, 'W': W}, open(f'{RAW}/{name}.json', 'w'))
        print(name, round(S, 1), round(W, 1), os.path.getsize(f'{OUT}/{name}.webp'))
