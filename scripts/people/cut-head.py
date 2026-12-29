"""Head sheet for a soldier who has none: the sheet of a finished person with the hair pressed to the skull and dyed. python3 -I scripts/people/cut-head.py <name>
Writes work/<name>-head.png; the drawing itself stays, nothing is painted anew. HEADS: base = finished person, top / side / under = share of the hair over the skull that is kept above, beside and at the nape, dye = colour of the hair at full light, skin = share of the skin colour that stays, grey = grey strands around the face (reach in points, from = where it begins and is full in the side views)."""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import blur, look, numbers, step, views  # noqa: E402

HEADS = {'boy': {'base': 'mira-9', 'top': .62, 'side': .42, 'under': .30, 'dye': [1.50, .97, .57], 'dark': 1.12, 'throat': 690, 'reach': 420}}



def bare(name):
    """A sheet of the person's own whose feathers stand before the background: BARE in <name>-head.mjs (outlines per view) takes the colour of the ground, so that only hair is left as an outline."""
    here = os.path.dirname(os.path.abspath(__file__)); file = f'{here}/{name}-head.mjs'; l = json.loads(subprocess.run(['node', '--input-type=module', '-e', f'import({json.dumps(file)}).then((m) => console.log(JSON.stringify(m.BARE)))'], capture_output=True, text=True, check=True).stdout); im = Image.open(f'{here}/../../scripts/drawings/menschen/{name}-head.webp').convert('RGB'); d = ImageDraw.Draw(im)
    for view, at in {'front': (0, 0), 'three': (1024, 0), 'side': (0, 1024), 'back': (1024, 1024)}.items():
        part = im.crop((*at, at[0] + 900, at[1] + 800)); ground = im.getpixel((at[0] + 6, at[1] + 6)); d = ImageDraw.Draw(part); [d.polygon([tuple(p) for p in o], fill=ground) for o in l.get(view, [])]; im.paste(part, at)
    im.save(f'{here}/work/{name}-head.png'); print(name)


if __name__ == '__main__':
    if sys.argv[1] not in HEADS: bare(sys.argv[1]); sys.exit()
    name = sys.argv[1]; H = HEADS[name]; D = numbers(H['base']); here = os.path.dirname(os.path.abspath(__file__)); sheet = np.array(Image.open(f'{here}/../../{D["drawing"]}').convert('RGB')).astype('f4') / 255
    skull = [np.array(o['line']) for o in D['outlines'] if o['set'] == 'skull']
    for n, v in views(D).items():
        h, w = v.skin.shape; hair = v.solid * ~v.skin; cx, cy = v.spot(np.array(D['hair']['middle'])); y, x = np.mgrid[0:h, 0:w].astype('f4'); r = np.hypot(x - cx, y - cy); a = np.arctan2(cy - y, x - cx) % (2 * np.pi); t = np.linspace(0, 2 * np.pi, 720, endpoint=False); s = np.arange(0, 420)
        X, Y = cx + np.cos(t)[:, None] * s, cy - np.sin(t)[:, None] * s; on = (look(v.skin.astype('f4'), X, Y) > .5) & (s < H.get('reach', 330)); inner = np.where(on.any(1), 419 - np.argmax(on[:, ::-1], 1), 0)  # the hair begins where the skin ends, elsewhere on the skull
        bone = np.hypot(.074 * np.cos(t), .108 * np.sin(t)) / v.k if n in ('front', 'back') else np.hypot(.088 * np.cos(t), .108 * np.sin(t)) / v.k; up = np.sin(t); inner = np.maximum(inner, bone); inner = blur(np.r_[inner, inner, inner][:, None], 9)[720:1440, 0]
        keep = H['side'] + (H['top'] - H['side']) * step(.0, .75, up); keep = keep + (H.get('under', 1) - keep) * step(-.15, -.45, up); i = (a / 2 / np.pi * 720).astype(int) % 720; far = np.maximum(r - inner[i], 0); q = np.minimum(r, inner[i]) + far / keep[i]; q = np.maximum(q, 1e-3); sx, sy = cx + (x - cx) / np.maximum(r, 1e-3) * q, cy + (y - cy) / np.maximum(r, 1e-3) * q
        out = (sx < 1) | (sy < 1) | (sx > w - 2); im = look(v.rgb, sx, sy); im = np.where(out[..., None], v.ground, im); m = np.clip(look(hair.astype('f4'), sx, sy), 0, 1) * ~out
        near = np.array(Image.fromarray(((hair > .5) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(31))) > 0; lum = im @ np.array([.35, .5, .15], 'f4'); strand = step(.50, .34, lum) * look(near.astype('f4'), sx, sy) * (look(v.cover.astype('f4'), sx, sy) < .5)
        solid = look(v.solid.astype('f4'), sx, sy); k = np.maximum(m * solid, strand)
        if H.get('fringe'): u, w0, z, w1 = H['fringe'].get(n, [0, 0, 0, 0]); inside = (x > u) & (x < z) & (y > w0) & (y < w1); warm = im[..., 0] - im[..., 2]; k = np.maximum(k, step(.74, .64, lum) * inside * (near[np.clip(sy, 0, h - 1).astype(int), np.clip(sx, 0, w - 1).astype(int)]))  # light single hairs before the forehead
        if H.get('skin'): im = im * (1 - (look(blur(v.skin * v.solid.astype('f4'), 1.5), x, y) * (1 - k))[..., None] * (1 - np.array(H['skin'], 'f4')))  # darker skin
        k = k[..., None]; dyed = np.array(H['dye'], 'f4') * (lum[..., None] ** H['dark'])
        if H.get('grey') and n != 'back': G = H['grey']; g = step(G['reach'], G['reach'] * .3, far) * step(G['low'] - .15, G['low'] + .15, np.sin(a)) * (step(*G['from'][n], x) if n in G.get('from', {}) else 1); g = np.clip(g * (.55 + 1.1 * lum), 0, 1)[..., None]; dyed = dyed * (1 - g) + np.array(G['dye'], 'f4') * (lum[..., None] ** G['dark']) * g  # grey where the hair leaves the face
        im = im * (1 - k) + dyed * k
        if H.get('throat'): im = np.where((y > H['throat'])[..., None], np.where(v.skin[..., None], v.rgb, v.ground), im)  # no hair and no scarf beside the neck
        fx, fy = D['views'][n]['from']; b = sheet[fy:fy + h, fx:fx + w]; b[:] = im[:b.shape[0], :b.shape[1]]
    Image.fromarray((np.clip(sheet, 0, 1) * 255).astype('uint8')).save(f'{here}/work/{name}-head.png')
    if H.get('skin'):  # the drawn expressions give the face at rest: the same darker skin there
        im = np.array(Image.open(f'{here}/../../{D["rest"]["drawing"]}').convert('RGB')).astype('f4') / 255; warm = step(.10, .22, im[..., 0] - im[..., 2])[..., None]; im = im * (1 - warm * (1 - np.array(H['skin'], 'f4')))
        Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(f'{here}/work/{name}-rest.png')
    print(name)
