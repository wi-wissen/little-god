"""The key visual for the web: python3 scripts/key/web.py [width …]. Both sides together stay below 900 kB, on a phone below 350 (tests/ui/start.test.js). Reads the originals in raw/welt (git lfs pull --include "raw/welt/startbild*" --exclude ""), for the smaller ones in scripts/drawings/welt have too few points for a large monitor; writes public/brand/key/{good,evil}-{wide,tall}-<width>.{avif,webp},
the tiny first pictures (src/key/tiny.js) and the map of depth, water and lights for the living picture (public/brand/key/map-{wide,tall}.webp, see maps.py). New paintings of the same framing: put them in their place and run again."""
import base64
import io
import json
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FROM, TO = ROOT / 'raw/welt', ROOT / 'public/brand/key'
NAMES = {('good', 'wide'): 'startbild-gut', ('evil', 'wide'): 'startbild-boese', ('good', 'tall'): 'startbild-gut-hoch', ('evil', 'tall'): 'startbild-boese-hoch'}
WIDTHS = {'wide': [1280, 1920, 2560, 3840], 'tall': [540, 820, 1080]}
AVIF = {'good': {1280: 48, 1920: 46, 2560: 52, 3840: 40, 540: 48, 820: 46, 1080: 42}, 'evil': {1280: 50, 1920: 48, 2560: 54, 3840: 40, 540: 50, 820: 48, 1080: 44}}

if __name__ == '__main__':
    TO.mkdir(parents=True, exist_ok=True)
    tiny, only = {}, [int(a) for a in sys.argv[1:]]
    for (side, form), name in NAMES.items():
        im = Image.open(FROM / f'{name}.webp').convert('RGB')
        for w in [w for w in WIDTHS[form] if not only or w in only]:
            small = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            f = TO / f'{side}-{form}-{w}'
            small.save(f'{f}.avif', quality=AVIF[side][w], speed=2)
            line = f'{f.name} avif {Path(f"{f}.avif").stat().st_size // 1000}'
            if w == WIDTHS[form][1]:  # browsers without AVIF get one size
                small.save(f'{f}.webp', quality=66, method=6)
                line += f' webp {Path(f"{f}.webp").stat().st_size // 1000}'
            print(line, 'kB', flush=True)
        buf = io.BytesIO()
        im.resize((28, round(im.height * 28 / im.width)), Image.LANCZOS).save(buf, 'WEBP', quality=40)
        tiny[f'{side}-{form}'] = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()
    (ROOT / 'src/key').mkdir(exist_ok=True)
    (ROOT / 'src/key/tiny.js').write_text('// Made by scripts/key/web.py: the pictures in a few points, shown until they are there.\nexport const TINY = ' + json.dumps(tiny, indent=2).replace('"', "'") + ';\n')
