"""Pictures of an advisor in the size of the game: python3 -I scripts/people/small-advisors.py <name>; called by advisors.mjs; with `light` only the small files. public/textures/folk/*_<name>.webp → public/textures/advisors/<name>-*.webp
The hair ends on the skin with a soft shadow and single fine strands: at the size of these figures a clean edge looks like a cap."""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

name = sys.argv[1]; TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/textures')
read = lambda a: Image.open(f'{TEX}/folk/{a}_{name}.webp')


def hairline(im):
    n = im.width; hair = read('mask').convert('RGB').getchannel(2).resize(im.size); hair.paste(0, (0, 0, 40, 40)); m = np.asarray(hair, 'f4') / 255
    soft = lambda r: np.asarray(hair.filter(ImageFilter.GaussianBlur(n * r)), 'f4') / 255
    near, wide = soft(.004), soft(.013); y, x = np.mgrid[:n, :n] / n; front = np.clip((.16 - np.abs(x - .5)) / .03, 0, 1) * np.clip((.25 - y) / .03, 0, 1)
    shade = np.clip(near * .5 + wide * .9, 0, 1) * (1 - m) * front; c = np.asarray(im.convert('RGB'), 'f4') / 255
    # two places of one side no drawing shows clearly (skin under the lock on the forehead, temple beside the lashes): the other side stands in
    for u0, u1, v0, v1, edge in ((.375, .490, .104, .186, .024), (.618, .694, .246, .364, .012)):
        k = np.clip(np.minimum.reduce([x - u0, u1 - x, y - v0, v1 - y]) / edge, 0, 1); k = k * (1 - np.clip(m * 2, 0, 1)) if u0 < .5 else k; c = c * (1 - k[..., None]) + c[:, ::-1] * k[..., None]
    c = c * (1 - shade[..., None] * [.42, .56, .62])
    # strands grow out of the edge, away from the hair and aside, in the colour of the hair behind it
    gy, gx = np.gradient(wide); s = 3; top = int(n * .36); sheet = Image.new('RGBA', (n * s, top * s)); d = ImageDraw.Draw(sheet); rng = np.random.default_rng(7); ys, xs = np.nonzero((np.abs(m - .5) < .25) & (front > .5)); blurred = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(1.5)))
    for k in rng.permutation(len(ys))[:230]:
        px, py = float(xs[k]), float(ys[k]); g = np.array([-gx[ys[k], xs[k]], -gy[ys[k], xs[k]]]); g /= max(np.hypot(*g), 1e-6); a = np.array([np.sign(px - n / 2) * .55, .35]) + g * .75; a /= np.hypot(*a); long = n * rng.uniform(.008, .026); bend = rng.uniform(-.5, .5); q = np.array([px, py]) - g * n * .006; r, gr, b = blurred[int(np.clip(q[1], 0, n - 1)), int(np.clip(q[0], 0, n - 1))]
        for i in range(12):
            t = i / 12; v = np.array([a[0] * np.cos(bend * t) - a[1] * np.sin(bend * t), a[0] * np.sin(bend * t) + a[1] * np.cos(bend * t)]); e = q + v * long / 12; d.line([tuple(q * s), tuple(e * s)], fill=(int(r), int(gr), int(b), int(235 * (1 - t) ** .7)), width=max(1, round(n / 1024 * 1.5 * s * (1 - t)))); q = e
    sheet = np.asarray(sheet.resize((n, top), Image.LANCZOS), 'f4') / 255; k = sheet[..., 3:]; c[:top] = c[:top] * (1 - k) + sheet[..., :3] * k
    return Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8'))


def light():
    # for the lowest quality, widths as SMALL in src/render/views/advisors.js; colour and alpha are made smaller apart, as nothing hides behind clear places
    for b, n in (('skin', 768), ('hair', 768), ('loops', 768), ('dress', 480), ('folds', 256)):
        im = Image.open(f'{TEX}/advisors/{name}-{b}.webp'); size = (n, round(im.height * n / im.width))
        Image.merge(im.mode, [c.resize(size, Image.LANCZOS) for c in im.split()]).save(f'{TEX}/advisors/{name}-{b}-1.webp', quality=86, method=6, exact=True)


if sys.argv[2:] == ['light']: light(); sys.exit()
for a, b, n in (('skin_head', 'skin', 1536), ('folds', 'folds', 512), ('hair', 'hair', 1536), ('loops', 'loops', 1536)):
    im = read(a); im = hairline(im) if b == 'skin' else im; im.resize((n, im.height * n // im.width), Image.LANCZOS).save(f'{TEX}/advisors/{name}-{b}.webp', quality=88, method=6, exact=True)
light()
