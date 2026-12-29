"""Costumes of the two advisors, straight from their standing figures in raw/berater/set-advisors.webp: front and back side by side, the ground cut away
→ public/textures/advisors/<name>-dress.webp. Where each piece of cloth finds its place in it stands in `CLOTH` of src/render/models/advisors.js.
python3 -I scripts/people/dress-advisors.py [name]"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import blur as smooth  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = f'{HERE}/../..'
SET = Image.open(f'{ROOT}/raw/berater/set-advisors.webp').convert('RGB')
W = 240  # points of the drawing per half; `mid` its axis; rows from .. to
WHO = {'flaum': {'mid': (279, 1266), 'rows': (110, 500), 'even': .035}, 'russ': {'mid': (280, 1265), 'rows': (1040, 1510), 'even': .06,
    'fix': [(1265, [(150, 655), (190, 668), (215, 674), (245, 692), (262, 702), (285, 714), (300, 747), (322, 768), (322, 940), (130, 940), (130, 768)], 0), (280, [(150, 0), (330, 0), (330, 60), (240, 125), (150, 60)], [.86, .80, .76])]}}
blur = lambda a, r: smooth(np.asarray(a).astype('f4'), r)

for name in sys.argv[1:] or WHO:
    o = WHO[name]; tiles = []
    for mid in o['mid']:
        c = SET.crop((mid - W // 2, o['rows'][0], mid + W // 2, o['rows'][1])).resize((W * 2, (o['rows'][1] - o['rows'][0]) * 2), Image.LANCZOS); a = np.array(c).astype('f4') / 255; h, w, _ = a.shape
        # the ground is a soft gradient: a plane through the left and right rim
        y, x = np.mgrid[0:h, 0:w] / [[[h]], [[w]]]; rim = np.zeros((h, w), bool); rim[:, :10] = rim[:, -10:] = True; far = np.abs(a - np.median(a[rim], 0)).max(-1); rim &= far < .06; M = np.stack([np.ones_like(x), x, y], -1); k = np.linalg.lstsq(M[rim], a[rim], rcond=None)[0]; off = np.abs(a - M @ k).max(-1)
        even = Image.fromarray(((blur(off, 1.2) < o['even']) * 255).astype('uint8')); d = ImageDraw.Draw(even); d.rectangle((0, 0, w - 1, h - 1), outline=255)
        ImageDraw.floodfill(even, (0, 0), 128); ground = np.array(even) == 128; ground = np.array(Image.fromarray((ground * 255).astype('uint8')).filter(ImageFilter.MinFilter(3))) > 127
        alpha = np.clip((1 - blur(ground, 1.0)) * 1.6 - .3, 0, 1)
        for mid_, l, tone in o.get('fix', []):  # tone 0: legs behind the skirt are cut away; else: skin at the neckline as bright as the painted neck
            if mid_ != mid: continue
            m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon(l, fill=255); m = blur(np.array(m) / 255., .8)
            if tone: skin = m * ((a[..., 0] - a[..., 2] > .2) & (a[..., 0] > .5)); a = a * (1 - blur(skin, 1)[..., None] * (1 - np.array(tone)))
            else: alpha = alpha * (1 - m)
        # colours of the cloth run on under the edge
        solid = np.array(Image.fromarray(((alpha > .98) * 255).astype('uint8')).filter(ImageFilter.MinFilter(3))) / 255.; col, s = a * solid[..., None], solid.copy(); out = a.copy(); out[solid < .5] = 0; have = solid > .5
        for r in (2, 5, 12, 30, 80):
            q = blur(have, r); f = np.stack([blur(out[..., i] * have, r) for i in range(3)], -1) / np.maximum(q, 1e-4)[..., None]; new = ~have & (q > .02); out[new] = f[new]; have |= new
        tiles.append(np.dstack([out, alpha]))
    im = np.concatenate(tiles, 1); Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8'), 'RGBA').save(f'{ROOT}/public/textures/advisors/{name}-dress.webp', quality=88, method=6, exact=True); print(name, im.shape)
