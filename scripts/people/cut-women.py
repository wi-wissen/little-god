"""Head sheets of the six women from scripts/drawings/menschen/set-women-heads.webp: python3 -I scripts/people/cut-women.py [name …] → work/<name>-head.png (front, three-quarter, side and back at (0, 0), (1024, 0), (0, 1024), (1024, 1024)).
Every view is set at the same place (middle 450, three-quarter 500, tip of the nose 848, pupils 386), 1.75 times as large as drawn; the heights of the other views are moved to those of the front view, the top of the hair
to `top`. Numbers: women-heads.json (front, three, side, back: the point of the sheet that comes to that place; level: [height as drawn, height in front]). 
areas: what is no hair, in points of these views: core (always skin), roi (inside it everything of the colour of skin counts, tone: [saturation from, to, light from]), cloth, gems. The outlines found that way go to women-skins.json."""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import blur, look, step  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__)); W = H = 1024; SCALE = 1.75; AT = {'front': (450, 386, 0, 0), 'three': (500, 386, W, 0), 'side': (848, 386, 0, H), 'back': (450, 386, W, H)}; ROWS = {'front': (17, 496), 'three': (510, 972), 'side': (992, 1420), 'back': (1436, 1857)}


def view(src, C, v):
    """One view at its place; what lies beside its cell is ground."""
    ax, ay, *_ = AT[v]; sx, sy = C[v]; r0, r1 = ROWS[v]; y, x = np.mgrid[0:H, 0:W].astype('f4'); big = C.get('wide', 1) if v == 'back' else 1; px = sx + (x - ax) / SCALE / big; c0, c1 = C['cell'] * 384 + 2, C['cell'] * 384 + 382
    def at(rows): return np.clip(np.interp(rows, *([q[i] for q in lev] for i in (1, 0))), -400, 1400)
    ground = src[r0 + 4:r0 + 12, c0 + 4:c0 + 12].mean((0, 1)); part = src[r0:r1, c0:c1]; solid = np.abs(part - ground).max(-1) > .12; rows = np.where(solid.sum(1) > 14)[0]; top = ay + (rows[0] + r0 - sy) * SCALE
    if v == 'front': lev = [[-400, -400], [1400, 1400]]
    else:
        l = [[top, C['top']]] + (C['backLevel'] if v == 'back' else C['level'] if v == 'side' else [[386, 386]]); k = 1 if v != 'back' else (l[-1][1] - l[-2][1]) / (l[-1][0] - l[-2][0]); lev = [[l[0][0] - 300, l[0][1] - 300]] + l + [[l[-1][0] + 1000, l[-1][1] + 1000 * k]]
    py = sy + (at(y[:, 0]) - ay)[:, None] / SCALE + 0 * x; a = look(src, px, py); inside = (px > c0) & (px < c1) & (py > r0) & (py < r1); print(v, round(float(top)), end=' '); return a * inside[..., None] + ground * ~inside[..., None], ground


def area(lists):
    m = Image.new('L', (W, H), 0); [ImageDraw.Draw(m).polygon([tuple(p) for p in l], fill=255) for l in lists]; return np.array(m) > 127


def outlines(m, least=120):
    """Outer outlines of the areas of a mask, thinned to points that matter (1.2 points)."""
    out, left = [], m.copy(); left[0] = left[-1] = False; left[:, 0] = left[:, -1] = False; whole = left.copy(); ways = [(0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1)]
    while left.any():
        s = tuple(np.argwhere(left)[0]); im = Image.fromarray((left * 255).astype('u1')).copy(); ImageDraw.floodfill(im, (int(s[1]), int(s[0])), 128); part = np.array(im) == 128; left &= ~part
        if part.sum() < least: continue
        line, at, d = [s], s, 0
        for _ in range(20000):
            for k in range(8):
                e = (d + 6 + k) % 8; q = (at[0] + ways[e][0], at[1] + ways[e][1])
                if part[q]: break
            at, d = q, e
            if at == s: break
            line.append(at)
        def thin(l):
            if len(l) < 3: return l
            a, b = np.array(l[0], float), np.array(l[-1], float); v = b - a; r = np.array(l) - a; n = np.hypot(*v); far = np.abs(v[0] * r[:, 1] - v[1] * r[:, 0]) / n if n > 0 else np.hypot(*r.T); i = int(far.argmax()); return [l[0], l[-1]] if far[i] < 1.2 else thin(l[:i + 1])[:-1] + thin(l[i:])
        h = len(line) // 2; out.append([[int(x), int(y)] for y, x in thin(line[:h + 1])[:-1] + thin(line[h:])])
    return out


def skin(a, o, tone):
    """Outlines of the skin: core, and what has the colour of skin inside the roi; small holes (brows, thin strands) are closed."""
    m = area(o['core']); q = blur(a, 1.5); s, l = (q[..., 0] - q[..., 2]) / np.maximum(q[..., 0], .02), q @ [.3, .5, .2]
    if 'roi' in o: m = m | (area([o['roi']]) & (s > tone[0]) & (s < tone[1]) & (l > tone[2]))
    im = Image.fromarray((m * 255).astype('u1')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(3)); return outlines(np.array(im) > 127)


def lids(name):
    """After paint.py and `small`: clean skin between brow and lid. The lid half shut stretches the painted hollow beside the nose into a brown stripe; only a soft shadow of it stays."""
    at = lambda k: f'{HERE}/../../public/textures/folk/{k}_{name}.webp'; get = lambda k: np.array(Image.open(at(k)).convert('RGB')).astype('f4') / 255
    a, m, f = get('skin_head'), get('mask'), get('folds'); h, w = a.shape[:2]; y, x = np.mgrid[:h, :w] / [[[h]], [[w]]]; side = np.abs(x - .5)
    lines = np.array(Image.fromarray(((m[..., 1] > .12) * 255).astype('u1')).filter(ImageFilter.MaxFilter(7))) > 0; zone = (y > .225) & (y < .335) & (side > .022) & (side < .135)
    below = np.cumsum(lines & (y > .2) & (y < .262), 0) > 0; over = np.cumsum((lines & (y > .262) & (y < .36))[::-1], 0)[::-1] > 0; inner = side < .085  # under the brow, over the line of the lid; beside the nose down to the corner of the eye
    q = zone & ~lines & (below | (y > .25)) & (over | inner); l = a @ [.3, .5, .2]; tone = np.median(a[q & (l > np.quantile(l[q], .55))], 0); top = float(tone @ [.3, .5, .2])
    s = blur((q * 1.).astype('f4'), 4) * ~lines; want = top * (.95 - np.maximum(.95 - l / top, 0) * .22); lift = np.where(l < want, s, 0)[..., None]; new = blur(a, 2) * 0 + tone * (want / top)[..., None]; a = a * (1 - lift) + new * lift
    f = f + (np.maximum(f, .5) - f) * (s * (y < .36))[..., None]
    for k, v in (('skin_head', a), ('folds', f)): Image.fromarray((np.clip(v, 0, 1) * 255).round().astype('u1')).save(at(k), quality=90 if k == 'skin_head' else 95, method=5)
    print(name, 'lids', tone.round(3))


if __name__ == '__main__':
    if sys.argv[1:2] == ['lids']: [lids(n) for n in sys.argv[2:]]; sys.exit()
    A = json.load(open(f'{HERE}/women-heads.json')); src = np.array(Image.open(f'{HERE}/../../scripts/drawings/menschen/set-women-heads.webp').convert('RGB')).astype('f4') / 255
    for name in sys.argv[1:] or A:
        C = A[name]; sheet = np.zeros((2048, 2048, 3), 'f4'); g0 = None; found = {}
        for v, (_, _, x, y) in AT.items():
            a, g = view(src, C, v); g0 = g if g0 is None else g0; sheet[y:y + H, x:x + W] = a + (g0 - g)
            if 'areas' in C: o = C['areas'][v]; found[v] = {'skin': skin(a, o, C['tone']), 'cloth': o['cloth'], 'gems': o['gems']}
        Image.fromarray((np.clip(sheet, 0, 1) * 255).astype('u1')).save(f'{HERE}/work/{name}-head.png'); print(name)
        if found: f = f'{HERE}/women-skins.json'; all_ = json.load(open(f)) if os.path.exists(f) else {}; all_[name] = found; open(f, 'w').write('{\n' + ',\n'.join(f'  "{k}": {json.dumps(all_[k], separators=(",", ":"))}' for k in A if k in all_) + '\n}\n')
