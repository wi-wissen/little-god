"""Draws what quick.mjs has posed: triangles as points in a depth buffer, twice as fine as the picture. Called by quick.mjs only."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent; J = json.load(open(HERE / 'work/quick.json')); D = np.fromfile(HERE / 'work/quick.bin', 'f4'); I = D.view('u4'); TEX = HERE / '../../public/textures/folk'; bad = J['a'] < .5
W, H = [2 * x for x in J['size']]; LIGHT = np.array([-.45, .55, .7]); LIGHT /= np.linalg.norm(LIGHT); cache = {}


def picture(name):
    if name not in cache: cache[name] = np.asarray(Image.open(TEX / f'{name}.webp').convert('RGBA')).astype('f4') / 255 if (TEX / f'{name}.webp').exists() else np.full((8, 8, 4), (.7, .66, .62, 1), 'f4')  # not painted yet
    return cache[name]


def colour(m, L, uv, p):
    n = L['painted']; kind = m['part']
    if kind == 'eye':
        d = p - np.array(m['look'][3:6]); d /= np.linalg.norm(d, axis=-1, keepdims=True); r = np.sqrt(np.maximum(0, 1 - (d @ np.array(m['look'][:3])) ** 2)) / m['look'][6]; r[d @ np.array(m['look'][:3]) < 0] = 9
        iris = np.array([int(L['iris'][bad][i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where((r < .42)[:, None], .03, np.where((r < 1)[:, None], iris * (.8 if bad else 1.1), .9)), None
    if kind in ('maw', 'teeth', 'lashes', 'pin', 'ear'): return np.broadcast_to({'maw': [.12, .03, .03], 'teeth': [.93, .9, .85], 'lashes': [.1, .06, .05]}.get(kind, [.7, .72, .76]), p.shape).astype('f4'), None
    t = picture({'face': f'skin_head_{n}', 'hands': f"skin_{L['skin']}", 'mane': f'hair_{n}', 'stray': f'loops_{n}', 'braid': f'loops_{n}'}.get(kind, f"dress_{L.get('dress') or n}{'_cold' if bad else ''}")); h, w = t.shape[:2]
    c = t[np.clip(((1 - uv[:, 1]) % 1.0001 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1.0001 * w).astype(int), 0, w - 1)] if FLIP else t[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
    rgb = c[:, :3]
    if kind == 'hands': rgb = np.array([int(L['base'][i:i + 2], 16) / 255 for i in (1, 3, 5)]) * np.clip(.55 + .75 * (rgb @ [.3, .55, .15])[:, None], .6, 1.12)
    if bad and kind in ('face', 'hands'): rgb = rgb * .75 + (rgb @ [.3, .5, .2])[:, None] * .3
    return rgb, c[:, 3] > .4


FLIP = True; sheet = []
for job in J['jobs']:
    row = []
    for y, th, metres in job['views']:
        depth = np.full(W * H, -1e9, 'f4'); img = np.full((W * H, 3), [.765, .70, .67], 'f4'); s = H / metres; X, Z = np.array([np.cos(th), 0, -np.sin(th)]), np.array([np.sin(th), 0, np.cos(th)])
        for m in job['meshes']:
            P = D[m['p'][0]:m['p'][0] + m['p'][1]].reshape(-1, 3); T = I[m['tri'][0]:m['tri'][0] + m['tri'][1]].reshape(-1, 3); uv = D[m['uv'][0]:m['uv'][0] + m['uv'][1]].reshape(-1, 2) if m['uv'] else np.zeros((len(P), 2), 'f4')
            q = np.stack([P @ X * s + W / 2, H / 2 - (P[:, 1] - y) * s, P @ Z], 1)[T]; n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); vn = np.zeros_like(P); [np.add.at(vn, T[:, i], n) for i in range(3)]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
            size = np.ptp(q[..., :2], axis=1).max(1); seen = (q[..., 0].max(1) > 0) & (q[..., 0].min(1) < W) & (q[..., 1].max(1) > 0) & (q[..., 1].min(1) < H); steps = np.clip(np.ceil(size * 1.3), 1, 700).astype(int)
            for k in np.unique(2 ** np.ceil(np.log2(steps[seen]))).astype(int) if seen.any() else []:
                t = np.where(seen & (2 ** np.ceil(np.log2(steps)) == k))[0]; g = np.arange(k + 1) / max(k, 1); a, b = np.meshgrid(g, g); ok = a + b <= 1.0001; bc = np.stack([1 - a[ok] - b[ok], a[ok], b[ok]], 1)
                for part in np.array_split(t, max(1, len(t) * len(bc) // 3000000 + 1)):
                    mix = lambda A: np.einsum('ij,tjk->tik', bc, A[T[part]]).reshape(-1, A.shape[1]); c = np.einsum('ij,tjk->tik', bc, q[part]).reshape(-1, 3); x, yy = c[:, 0].astype(int), c[:, 1].astype(int); v = (x >= 0) & (x < W) & (yy >= 0) & (yy < H); i = (yy * W + x)[v]; z = c[v, 2]
                    rgb, alpha = colour(m, job['look'], mix(uv)[v], mix(P)[v]); nn = mix(vn)[v]; f = nn @ Z; nn = np.where((f < 0)[:, None], -nn, nn); ll = np.clip(nn @ (LIGHT[0] * X + LIGHT[1] * np.array([0, 1, 0]) + LIGHT[2] * Z), 0, 1)
                    lit = rgb * ((.72 + .3 * ll) if m['part'] in ('face', 'mane', 'stray', 'braid') else (.5 + .62 * ll))[:, None]; keep = np.ones(len(i), bool) if alpha is None else alpha; i, z, lit = i[keep], z[keep], lit[keep]; o = np.argsort(z, kind='stable'); i, z, lit = i[o], z[o], lit[o]; last = np.unique(i[::-1], return_index=True); i, j = last[0], len(i) - 1 - last[1]; w = z[j] > depth[i]; depth[i[w]] = z[j][w]; img[i[w]] = lit[j][w]
        row.append(Image.fromarray((np.clip(img, 0, 1).reshape(H, W, 3) * 255).astype('uint8')).resize((W // 2, H // 2), Image.LANCZOS))
    sheet.append(row)
flat = [r for row in sheet for r in row]; per = min(4, len(flat)); out = Image.new('RGB', (W // 2 * per, H // 2 * -(-len(flat) // per)))
for i, r in enumerate(flat): out.paste(r, (i % per * W // 2, i // per * H // 2))
out.save(J['out']); print(J['out'])
