"""Head sheets of the second children from scripts/drawings/menschen/set-children-heads.webp (only front and side are drawn): python3 -I scripts/people/cut-children.py [name …] → work/<name>-head.png; and after paint.py: cut-children.py small <name …>
Every head is set upright at the same place (middle 450, pupils 386, tip of the nose 848); the heights of the side view are moved to those of the front (level). The back is put together from the hair of the
side: outline of the front, mirrored, strands of the side from the middle to both ears. Numbers per child: child-heads.json; outlines of the skin from child-heads.mjs (PARTED)."""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import blur, fill, look, step  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__)); W, H = 1024, 1024


def cut(src, col, row, o, x, y):
    """Colour at places x, y (points of the doubled cell); beside the cell its ground."""
    px, py = np.clip(x / 2, 1, 510), np.clip(y / 2, 1, 510); return look(src, col * 512 + px, row * 512 + py)


def turned(C, y0=0):
    """Front: upright, middle between the pupils to 450, 386."""
    (ax, ay), (bx, by) = C['eyes']; r = np.arctan2(by - ay, bx - ax); y, x = np.mgrid[0:H, 0:W].astype('f4'); u, v = (x - 450) / C.get('big', 1), (y - 386) / C.get('big', 1); return (ax + bx) / 2 + np.cos(r) * u - np.sin(r) * v, (ay + by) / 2 + np.sin(r) * u + np.cos(r) * v


def side(C):
    """Side: tip of the nose to 848, heights as in front (level: [height in the side, height in front], both from the row of the pupils = 386 in front; beyond the ends the picture is only moved; ear: how much further ears and hair move up)."""
    y, x = np.mgrid[0:H, 0:W].astype('f4'); b = C.get('big', 1); l = np.array(C['level'], 'f4'); l = np.concatenate([[l[0] - 1000], l, [l[-1] + 1000]]); up = (C['eyes'][0][1] + C['eyes'][1][1]) / 2; y = y + C.get('ear', 0) * step(640, 560, x); return C['tip'] + (x - 848) / b, up + (np.interp(y, l[:, 1], l[:, 0]) - 386) / b


def behind(front, sidev, ground, C, S):
    """The head from behind."""
    solid = lambda a: step(.06, .28, np.abs(a - ground).max(-1)); y, x = np.mgrid[0:H, 0:W].astype('f4'); m = Image.new('L', (W, H), 0); [ImageDraw.Draw(m).polygon([tuple(p) for p in l], fill=255) for l in S['side']]; skin = np.array(m) > 127
    hair = solid(sidev) * ~skin; good = hair * (blur((hair > .9).astype('f4'), 2) > .97); rgb = fill(sidev * 1, good); shape = solid(front); nape = C.get('nape', 640)
    # outline: the front mirrored, closed over the face, without neck, braids and clothes
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in S['face']], fill=255); shape = np.maximum(shape, np.array(m) / 255.); m = Image.new('L', (W, H), 0); [ImageDraw.Draw(m).polygon([tuple(p) for p in l], fill=255) for l in S.get('off', [])]; shape = shape * (np.array(m) < 128); xm = np.clip(900 - x, 0, W - 1); shape = look(shape.astype('f4'), xm, y)
    wave = 7 * np.sin(x / 9.) + 9 * np.sin(x / 23. + 1) + 5 * np.sin(x / 4.3 + 2); shape = shape * step(nape + 8, nape - 10, y + wave + .0011 * (x - 450) ** 2 * C.get('round', 1))
    rear = np.array([(np.argmax(good[j] > .5) if (good[j] > .5).any() else 200) for j in range(H)], 'f4'); rear = blur(rear[:, None], 12)[:, 0]; last = np.array([(W - np.argmax(good[j, ::-1] > .5) if (good[j] > .5).any() else 500) for j in range(H)], 'f4')
    first = np.array([np.argmax(skin[j] & (np.arange(W) > rear[j])) if (skin[j] & (np.arange(W) > rear[j])).any() else last[j] for j in range(H)], 'f4'); room = blur(np.clip(np.minimum(first, last) - rear - 60, 120, 420)[:, None], 14)[:, 0]
    seam = 450 + 16 * np.sin(y / 31.) + 9 * np.sin(y / 12.); out = []
    for way, dy, more in ((1, 0, 1), (-1, C.get('shift', 34), .9)):
        j = np.clip(y + dy * step(120, 260, y) * step(620, 480, y), 0, H - 1); i = j.astype(int); half = 350.; q = np.maximum((x - 450) * way, -40) / half; r = np.minimum(room[i], half * more); out.append(look(rgb, rear[i] + 46 + q * r, j))
    k = step(-22, 22, x - seam)[..., None]; c = out[0] * k + out[1] * (1 - k); c = c * (.80 + .20 * step(0, 60, np.abs(x - seam)) * 1.)[..., None]; c = c * (1 - .35 * step(nape - 70, nape, y))[..., None]
    tone = np.array(C['skin'], 'f4') * (1 - .22 * step(nape + 60, nape - 10, y))[..., None] * (.82 + .18 * step(150, 60, np.abs(x - 450)))[..., None]; neck = (step(104, 100, np.abs(x - 450)) * (y > nape - 80))[..., None]; a = blur(shape, 1)[..., None]; return (ground * (1 - neck) + tone * neck) * (1 - a) + c * a


def clean(a, l, tone, far=47, like=.10):
    """Skin that is left between the outline of the face and the first strands takes on hair: the strands next to it, mirrored."""
    m = Image.new('L', (W, H), 0); [ImageDraw.Draw(m).polygon([tuple(p) for p in o], fill=255) for o in l]; inside = np.array(m) > 127; near = np.array(m.filter(ImageFilter.MaxFilter(far))) > 127; hue = a / np.maximum(a[..., :1], .05); t = np.array(tone) / tone[0]; pale = (np.abs(hue[..., 1] - t[1]) < like) & (hue[..., 2] > t[2] - .13) & (hue[..., 2] < .82) & (a[..., 0] > .64 * tone[0])
    grown = lambda q, n: np.array(Image.fromarray((q * 255).astype('u1')).filter(ImageFilter.MaxFilter(n))) > 127; pale = blur((pale & near & ~inside).astype('f4'), 1.5) > .6; spot = grown(pale, 7) & ~inside; ground = np.abs(a - a[2:12, 2:12].mean((0, 1))).max(-1) < .12; hair = ~spot & ~inside & ~grown(ground, 5)
    if not spot.any(): return a
    edge = np.argwhere(hair & grown(spot, 5)); at = np.argwhere(spot); q = np.concatenate([edge[((edge[None] - b[:, None]) ** 2).sum(-1).argmin(1)] for b in np.array_split(at, len(at) // 500 + 1)]); f = np.clip(2 * q - at, 0, W - 1); ok = hair[f[:, 0], f[:, 1]]
    known, new = hair.copy(), a.copy(); new[at[:, 0], at[:, 1]] = a[f[:, 0], f[:, 1]]; known[at[:, 0], at[:, 1]] = ok; new = fill(new, known.astype('f4')); k = blur(spot.astype('f4'), 1.2)[..., None] * ~inside[..., None]; return a * (1 - k) + new * .92 * k


def area(l):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in l], fill=255); return blur(np.array(m).astype('f4') / 255, 4)


Y, X = np.mgrid[0:H, 0:W].astype('f4')
if sys.argv[1:2] == ['small']:  # after paint.py: the drawings are small, half the size of the other heads shows all of them and takes a quarter of the memory
    for f in [f'{HERE}/../../public/textures/folk/{k}_{n}.webp' for n in sys.argv[2:] for k in ('skin_head', 'mask', 'folds', 'hair', 'loops')]:
        im = Image.open(f)
        if im.width == 2048: a = Image.merge(im.mode, [c.resize((1024, im.height // 2), Image.LANCZOS) for c in im.split()]); a.save(f, quality=90, method=5, exact=True)
    for n in sys.argv[2:]:  # boys: a dark dab below each corner of the jaw, where only the back view looks
        if 'boy' not in n: continue
        for k in ('skin_head', 'mask'):
            f = f'{HERE}/../../public/textures/folk/{k}_{n}.webp'; a = np.array(Image.open(f).convert('RGB')).astype('f4') / 255; h, w = a.shape[:2]
            for x0, x1 in ((.215, .335), (.665, .785)):
                at = (slice(int(.485 * h), int(.55 * h)), slice(int(x0 * w), int(x1 * w))); q = a[at]
                if k == 'mask': q[..., 2] = 0; continue
                l = q.mean(-1); m = np.array(Image.fromarray((l < .70 * np.median(l)).astype('u1') * 255).filter(ImageFilter.MaxFilter(9))) > 0; s = blur(m.astype('f4'), 1.5)[..., None]; q[:] = q * (1 - s) + fill(q * 1, (~m).astype('f4')) * s
            Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).save(f, quality=90, method=5)
    sys.exit()
if __name__ == '__main__':
    A = json.load(open(f'{HERE}/child-heads.json')); src = np.array(Image.open(f'{HERE}/../../scripts/drawings/menschen/set-children-heads.webp').convert('RGB')).astype('f4') / 255; S = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import('{HERE}/child-heads.mjs').then((m) => console.log(JSON.stringify(m.PARTED)))"], capture_output=True, text=True, check=True).stdout)
    for name in sys.argv[1:] or A:
        C = A[name]; col, row = C['cell']; f, s = cut(src, col, row, C, *turned(C)), cut(src, col, row + 1, C, *side(C)); g = f[2:12, 2:12].mean((0, 1)); sheet = np.broadcast_to(g, (2048, 2048, 3)).copy(); s = s + (g - s[2:12, 2:12].mean((0, 1)))
        f, s = (clean(a, S[name][v], C['skin'], *C.get('clean', [])) for a, v in ((f, 'front'), (s, 'side')))
        for v, l in C.get('bare', []): m = area(l)[..., None]; a = {'front': f, 'side': s}[v]; a[:] = a * (1 - m) + g * m  # feathers beside the hair
        for l in C.get('mirror', []): m = area(l)[..., None]; f = f * (1 - m) + look(f, np.clip(900 - X, 0, W - 1), Y) * m  # hair behind feathers and blossoms, from the other side of the head
        for v, l, dx, dy in C.get('clone', []): m = area(l)[..., None]; a = {'front': f, 'side': s}[v]; a[:] = a * (1 - m) + look(a.copy(), np.clip(X + dx, 0, W - 1), np.clip(Y + dy, 0, H - 1)) * m  # or from a place nearby
        k = C.get('down', 0); put = lambda a, x, y: sheet.__setitem__((slice(y + k, y + H), slice(x, x + W)), a[:H - k]); sheet[:] = g; put(f, 0, 0); put(s, 0, H)
        put(behind(f, s, g, C, S[name]), W, H)
        Image.fromarray((np.clip(sheet, 0, 1) * 255).astype('u1')).save(f'{HERE}/work/{name}-head.png'); print(name)
