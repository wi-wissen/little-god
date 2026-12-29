"""Kambari strip weaving. Run python3 -I scripts/people/kambara.py [person ...] from the root.
Like children.py we keep the folds and UV boxes of each fitted garment, including its cold cut.
The last eighth of each atlas goes to the headwear and beads (folk/scene/headwear.js).
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path('public/textures/folk')
cast = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import { PEOPLE } from './scripts/people/people.mjs';
import { KAMBARI } from './src/render/models/folk/scene/kambari.js';
console.log(JSON.stringify(Object.fromEntries(Object.entries(KAMBARI).map(([name, [from, , , , , hair, cloth, , role]]) => {
  const { sheet, look } = PEOPLE[from];
  return [name, [look.dress ?? look.painted, sheet.body.boxes, hair, cloth, role]];
}))));
"""]))


def rgb(s):
    return np.array([int(s[i:i+2], 16) for i in [1, 3, 5]], dtype='f4')


def woven(name, cold):
    source, boxes, hair, wool, role = cast[name]
    suffix = '_cold' if cold else ''
    original = Image.open(OUT / f'dress_{source}{suffix}.webp').convert('RGBA')
    out = np.array(original, dtype='f4')
    grey = np.array(original.convert('L').filter(ImageFilter.GaussianBlur(2)), dtype='f4')
    indigo, rust, ochre, ivory, gold, bead, hide, bronze = (
        ('#201e2e', '#7b192b', '#621427', '#45404c', '#d2c0a3', '#82202a', '#221a20', '#898187')
        if cold else ('#29396a', '#a13b25', '#eb9c30', '#eed7af', '#ffc362', '#35868e', '#784326', '#b37a3c'))
    red, _, blue = rgb(wool)
    main = (rust if red > blue and role != 'priest' else indigo) if cold else wool
    contrast = indigo if red > blue or role == 'crew' else ochre
    for part, box in boxes.items():
        x, y, w, h = [round(c * original.width / 2048) for c in box]
        dst, light = out[y:y+h, x:x+w, :3], grey[y:y+h, x:x+w]
        material, trim = main, False
        key = part.rstrip('LR')
        if key in ['skirt', 'apron', 'lap', 'kiltLow', 'tunic', 'cloak', 'bodice', 'shawl', 'stole', 'bib', 'vest', 'cowl']:
            trim = True
            if key in ['shawl', 'stole', 'apron', 'vest', 'cowl']:
                material = contrast
        elif key in ['shirt', 'shirtBack', 'blouse', 'ruffle', 'sleeve', 'trousers', 'stocking', 'kiltTop', 'bell']:
            material = ivory if key != 'trousers' else hide
            trim = key in ['sleeve', 'bell', 'kiltTop']
        elif key in ['cuff', 'sash', 'band', 'ribbons', 'tab', 'scarf', 'belt', 'collarBand', 'peplum']:
            material, trim = contrast, True
        elif key in ['boot', 'shaft', 'soles', 'pouch', 'bracer', 'strap', 'wraps', 'leather', 'leg']:
            material = hide
        elif key in ['gold', 'buttons', 'metal', 'pearls', 'disc', 'chain', 'lace', 'cord']:
            material = gold
        elif key in ['plate', 'greave', 'helmet']:
            material, trim = bronze, True
        elif key in ['locksF', 'bead', 'teal']:
            material = hair if key == 'locksF' else bead
        else:
            continue
        # The broad light and shade of each piece survive. Fine thread crosses both.
        Y, X = np.mgrid[:h, :w].astype('f4')
        grain = 1 + .044 * np.cos(X * 2.8 + Y * .05) + .032 * np.sin(Y * 2.7 + X * .08)
        shade = np.clip((light + 9) / (np.median(light) + 9), .46, 1.52) ** .77
        cloth = np.full_like(dst, rgb(material))
        if trim:
            # Alternating diamonds enclosing suns, between two cords of gold thread.
            t = (Y + .5) / h
            deep = min(.78, max(.15, .12 * w / h))
            u = (t - .93 + deep) / deep
            v = ((X + .5) / w * max(2, round(w / (deep * h * 1.25)))) % 1
            r = abs(v - .5) * 2 + abs(u - .5) * 2
            cloth[(u > 0) & (u < 1)] = rgb(contrast if material != contrast else rust)
            cloth[(r < .88) & (r > .48)] = rgb(rust if role != 'priest' else indigo)
            cloth[(abs(r - .82) < .09) | (abs(r - .38) < .065)] = rgb(gold)
            cloth[(v - .5)**2 + (u - .5)**2 < .013] = rgb(ivory)
            cloth[(abs(u) < .055) | (abs(u - 1) < .055) | (abs(t - .976) < .012)] = rgb(gold)
            cloth[abs(t - .045) < .014] = rgb(ochre)
        dst[:] = cloth * (shade * grain)[..., None]
    im = Image.new('RGBA', (1024, 1024))
    im.paste(Image.fromarray(np.uint8(np.clip(out, 0, 255))).resize((1024, 896), Image.Resampling.LANCZOS))
    for k, colour in enumerate([hair, indigo, gold, bronze, bead, rust, ivory, ochre]):
        im.paste(colour, (128*k, 896, 128*(k+1), 1024))
    im.save(OUT / f'dress_{name}{suffix}.webp', quality=89, method=5)


for who in sys.argv[1:] or cast:
    for evil in (False, True):
        woven(who, evil)
