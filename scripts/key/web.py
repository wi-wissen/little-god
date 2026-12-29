"""The key visual for the web: node scripts/key/shoot.mjs, then python3 scripts/key/web.py. Reads the raw pictures in shots/key, writes public/brand/key/shore-{wide,tall}-<width>.{avif,webp},
the tiny first pictures (src/key/tiny.js) and the maps for the living picture (public/brand/key/map-{wide,tall}.webp): red depth (0 far … 1 near), green water, blue the cub.
One picture stays below 500 kB, on a phone below 250 (tests/ui/start.test.js)."""
import base64
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
FROM, TO = ROOT / 'shots/key', ROOT / 'public/brand/key'
WIDTHS = {'wide': [1280, 1920, 2560, 3840], 'tall': [540, 820, 1080, 1440]}
QUALITY = {1280: 66, 1920: 66, 2560: 65, 3840: 64, 540: 64, 820: 62, 1080: 62, 1440: 60}
MAP = {'wide': (960, 540), 'tall': (540, 1170)}


def gone(form, what):
    """Where the picture changes when something is taken away, there it is"""
    a, b = (np.asarray(Image.open(FROM / f'{form}-{n}.jpg').convert('RGB')).astype(np.int16) for n in ('all', what))
    seen = Image.fromarray(((np.abs(a - b).max(-1) > 16) * 255).astype(np.uint8))
    return seen.filter(ImageFilter.MedianFilter(5))


def chart(form):
    size = MAP[form]
    sea, cub = (gone(form, n).resize(size, Image.LANCZOS) for n in ('sea', 'cub'))
    water, beast = (np.asarray(i).astype(np.float32) / 255 for i in (sea, cub))
    y = np.linspace(0, 1, size[1])[:, None]
    top = float(np.nonzero((water > 0.5).mean(1) > 0.3)[0][0]) / size[1]  # the horizon
    depth = np.clip((y - top) / (1 - top), 0, 1) ** 0.7 * np.ones_like(water)
    feet = np.nonzero((beast > 0.5).any(1))[0].max()  # the cub stands as near as the ground under it
    depth = np.maximum(depth, beast * depth[feet].mean())
    head = np.nonzero((beast > 0.5).sum(1) > 4)[0].min()
    beast = beast * np.clip((feet - np.arange(size[1])) / (feet - head) * 2.2 - 0.4, 0, 1)[:, None]  # paws and shadow stand still, the wind is in the mane
    soft = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))
    # water ends a little before the shore, so nothing on land is pulled along
    inner = np.asarray(Image.fromarray((water * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(np.float32) / 255
    print(form, 'horizon', round(top, 3), 'water', round(float(water.mean()), 3), 'cub', round(float(beast.mean()), 3))
    return Image.fromarray(np.dstack([soft(depth, 4), soft(inner, 1), soft(beast, 2)]))


if __name__ == '__main__':
    TO.mkdir(parents=True, exist_ok=True)
    tiny = {}
    for form, widths in WIDTHS.items():
        im = Image.open(FROM / f'{form}.jpg').convert('RGB')
        for w in widths:
            small = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            f = TO / f'shore-{form}-{w}'
            small.save(f'{f}.avif', quality=QUALITY[w], speed=3)
            line = f'{f.name} avif {Path(f"{f}.avif").stat().st_size // 1000}'
            if w == widths[1]:  # browsers without AVIF get one size
                small.save(f'{f}.webp', quality=78, method=6)
                line += f' webp {Path(f"{f}.webp").stat().st_size // 1000}'
            print(line, 'kB', flush=True)
        chart(form).save(TO / f'map-{form}.webp', quality=80, method=6)
        buf = io.BytesIO()
        im.resize((28, round(im.height * 28 / im.width)), Image.LANCZOS).save(buf, 'WEBP', quality=40)
        tiny[form] = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()
    (ROOT / 'src/key/tiny.js').write_text('// Made by scripts/key/web.py: the pictures in a few points, shown until they are there.\nexport const TINY = ' + json.dumps(tiny, indent=2).replace('"', "'") + ';\n')
