"""Another colour of hair and beard for a relative: the head sheet of a finished person with only the hair dyed. python3 -I scripts/people/dye-head.py <name>
Writes work/<name>-head.png (work/ is not in git: run it before hair.py and paint.py). HEADS: base = finished person, dye = factor on the drawn hair, dark = exponent of its light (above 1: darker hollows between the locks), brow = share that the brows take, dense = dark hair to begin with (its light places take less), skin = factor on the skin, edge = how far skin goes on behind the far temple."""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import blur, numbers, step, views  # noqa: E402

HEADS = {
    'fjell-herder': {'base': 'elder', 'dye': [.80, .72, .63], 'dark': 1.45, 'brow': .5},
    'lindra-spinner': {'base': 'fjell-knitter', 'dye': [1.06, .98, .86], 'dark': 1.1},
    'seidin-flowerwife': {'base': 'fjell-knitter', 'dye': [.82, .80, .82], 'edge': 9, 'dark': 1.55, 'brow': .5},
    'ash-storyteller': {'base': 'fjell-knitter', 'dye': [.80, .74, .68], 'edge': 9, 'dark': 1.9, 'brow': .6},
    'lindra-priest': {'base': 'fjell-carpenter', 'dye': [1.6, 2.05, 2.5], 'dark': 1.05, 'dense': True},
    'fjell-priest': {'base': 'porter', 'dye': [1.75, 1.22, .85], 'dark': 1.0, 'dense': True},
    'ash-priest': {'base': 'seidin-calligrapher', 'dye': [1, 1, 1], 'skin': [.80, .70, .62]},
    'fjell-priestess': {'base': 'landlady', 'dye': [1.45, 1.85, 1.75], 'dense': True},
    'seidin-priestess': {'base': 'weaver', 'dye': [1.7, 1.3, 1.05], 'dense': True},
    'ash-priestess': {'base': 'landlady', 'dye': [.42, .50, .62], 'dark': 1.25, 'edge': 9, 'skin': [.80, .70, .62], 'brow': .5},
}

if __name__ == '__main__':
    name = sys.argv[1]; H = HEADS[name]; D = numbers(H['base']); here = os.path.dirname(os.path.abspath(__file__)); sheet = np.array(Image.open(f'{here}/../../{D["drawing"]}').convert('RGB')).astype('f4') / 255
    for n, v in views(D).items():
        c = v.rgb; h, w = v.skin.shape; lum = c @ np.array([.35, .5, .15], 'f4'); chroma = blur((c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), .05), 2.5)
        loose = v.solid * ~v.skin * ~v.cover; beard = v.beard * step(.47, .35, chroma)  # skin between the hairs keeps its colour
        if H.get('dense'): beard = v.beard * step(.55, .40, lum)  # dark beard: what is dark is hair
        if 'skin' in H: s = blur((v.skin * ~v.cover * ~(v.beard > 0)).astype('f4'), 1.5)[..., None]; c = c * (1 - s) + c * np.array(H['skin'], 'f4') * s
        whisk = (not H.get('dense') and 'skin' not in H) * v.skin * ~v.cover * step(.26, .18, chroma) * step(.40, .52, lum); yy, xx = np.mgrid[0:h, 0:w]  # light single hairs on temple and ear; not the white of the eyes
        for s in (1, -1): ex, ey = v.spot(np.array(D['eye']['c']) * [s, 1, 1]); whisk = whisk * (np.hypot(xx - ex, yy - ey) > .034 / v.k)
        k = np.clip(blur((np.maximum.reduce([loose, beard, whisk]) * step(.3, .8, v.solid)).astype('f4'), 1.2), 0, 1)
        if n == 'front' and H.get('brow'):
            m = Image.new('L', (w, h), 0)
            for s in (1, -1): ImageDraw.Draw(m).polygon([(v.c[0] + s * x / v.k, v.c[1] - (y - D['at'][1]) / v.k) for x, y in D['brow']], fill=255)
            k = np.maximum(k, H['brow'] * blur(np.array(m).astype('f4') / 255, 2))
        if n in ('front', 'three') and H.get('dark', 1) > 1.2:  # hair beside the far temple is laid on the temple by the painting: dark hair would leave a stripe there, so skin goes on a little
            ex, ey = v.spot(np.array(D['eye']['c'])); near = v.skin * ~v.cover * 1.; far = H.get('edge', 14) * 0.00055 / v.k; m = near.astype('f4'); b = blur(m, far); fill = np.stack([blur(c[..., i] * m, far) for i in range(3)], -1) / np.maximum(b, 1e-3)[..., None]
            edge = v.solid * (1 - near) * step(.02, .1, b) * (xx > ex) * step(ey + .05 / v.k, ey + .03 / v.k, yy); edge = np.clip(blur(edge.astype('f4'), 1), 0, 1); c = c * (1 - edge[..., None]) + fill * edge[..., None]; k = k * (1 - edge)
        k = k[..., None]; l = np.maximum(c @ np.array([.35, .5, .15], 'f4'), .02)[..., None]; dyed = c * np.array(H['dye'], 'f4') ** (np.clip(1.15 - 1.5 * l, 0, 1) if H.get('dense') else 1) * l ** (H.get('dark', 1) - 1); out = c * (1 - k) + dyed * k
        x, y = D['views'][n]['from']; b = sheet[y:y + h, x:x + w]; b[:] = out[:b.shape[0], :b.shape[1]]
    os.makedirs(f'{here}/work', exist_ok=True); Image.fromarray((np.clip(sheet, 0, 1) * 255).astype('uint8')).save(f'{here}/work/{name}-head.png'); print(name)
