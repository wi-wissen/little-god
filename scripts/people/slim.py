"""Pictures of the people in the size the game shows: python3 -I scripts/people/slim.py [name …] (all without a name)
Last step after painting, hair and dye: they paint at 2048, the game never shows clothes and hair above 1024, masks, folds and loose locks above 512
(PIXELS in src/render/near/figures.js, tests/render/near.test.js compares). Faces stay, high quality shows them at 2048.
Masks are numbers in three channels, they are stored without loss. A picture that already has its size is left alone, so it may run as often as one likes. Who dyes again or derives children from a dress paints that first again."""
import glob, io, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); FOLK = f'{HERE}/../../public/textures/folk'
MOST = {'dress': 1024, 'hair': 1024, 'loops': 512, 'mask': 512, 'folds': 512}; before = after = 0; worst = {}

for f in sorted(glob.glob(f'{FOLK}/*.webp')):
    kind, _, who = os.path.basename(f)[:-5].partition('_'); most = MOST.get(kind)
    if not most or (sys.argv[1:] and who.removesuffix('_cold') not in sys.argv[1:]): continue
    im = Image.open(f)
    if im.width <= most: continue
    small = im.resize((most, round(im.height * most / im.width)), Image.LANCZOS) if im.mode == 'RGB' else Image.merge('RGBA', [c.resize((most, round(im.height * most / im.width)), Image.LANCZOS) for c in im.split()])
    out = io.BytesIO(); small.save(out, 'WEBP', method=6, **({'lossless': True} if kind == 'mask' else {'quality': 92, 'exact': True})); data = out.getvalue()
    d = np.asarray(Image.open(out).convert(im.mode)).astype('f4') - np.asarray(small).astype('f4'); worst[kind] = max(worst.get(kind, 0), float(np.sqrt((d ** 2).mean())))
    before += os.path.getsize(f); after += len(data); open(f, 'wb').write(data)
print(f'{before / 1e6:.1f} MB → {after / 1e6:.1f} MB; largest mean deviation of 255:', {k: round(v, 2) for k, v in worst.items()})
