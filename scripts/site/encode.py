"""Second half of npm run site:pictures: encode.py <raw folder> <repository> <list.json>. Cuts the sheets, takes the sky out of scenes, writes AVIF and WebP in all widths.
Writes public/site/pictures.json: name → { w, h, widths, pin }, which the pages use for srcset, so no size is written down twice."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from cutout import box_of, cut  # noqa: E402

RAW, ROOT, todo = Path(sys.argv[1]), Path(sys.argv[2]), json.loads(Path(sys.argv[3]).read_text())
OUT = ROOT / 'public/site'
OUT.mkdir(parents=True, exist_ok=True)
INDEX = OUT / 'pictures.json'
index, done = {}, []


def feet(im):
    a = np.asarray(im)[..., 3] > 60
    ys = np.nonzero(a.any(1))[0]
    y1, h = ys.max() + 1, ys.max() - ys.min()
    xs = np.nonzero(a[int(y1 - h * 0.08):y1].any(0))[0]
    return (xs.min() + xs.max()) / 2, y1


def pair(job):
    """Both sides of a drawn figure on one canvas, lying on each other"""
    if job.get('one'):  # a single one, only its ground is taken away
        im = Image.open(ROOT / job['pair']['good']['sheet']).crop(job['pair']['good']['box'])
        yield job['name'], im.convert('RGB') if job.get('whole') else cut(im), None
        return
    if job.get('whole'):  # nothing to cut
        for side, o in job['pair'].items():
            yield f"{job['name']}-{side}", Image.open(ROOT / o['sheet']).convert('RGB').crop(o['box']), None
        return
    got = {}
    for side, o in job['pair'].items():
        im = cut(Image.open(ROOT / o['sheet']).crop(o['box']), grey=job.get('grey', False), wet=o.get('wet', False), floor=job.get('floor', 0), span=o.get('span') and [n - o['box'][0] for n in o['span']])
        if 'nose' in o:
            x, y, w = o['nose']
            pin, k = (x - o['box'][0], y - o['box'][1]), w
        else:
            pin, k = feet(im), 1
        got[side] = [im, pin, k]
    top = max(k for _, _, k in got.values())
    for side, (im, pin, k) in got.items():  # eyes equally far apart
        f = top / k
        got[side] = (im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS), (pin[0] * f, pin[1] * f))
    left = max(p[0] - box_of(i)[0] for i, p in got.values())
    right = max(box_of(i)[2] - p[0] for i, p in got.values())
    up = max(p[1] - box_of(i)[1] for i, p in got.values())
    down = max(box_of(i)[3] - p[1] for i, p in got.values())
    half = max(left, right)  # the pin in the middle, that is where the line cuts at rest
    for side, (im, p) in got.items():
        c = Image.new('RGBA', (round(half * 2) + 8, round(up + down) + 8))
        c.paste(im, (round(half + 4 - p[0]), round(up + 4 - p[1])))
        yield f"{job['name']}-{side}", c, [0.5, round((up + 4) / c.height, 4)]


def matte(name):
    """The same picture on black and on white tells how transparent every pixel is"""
    b, w = (np.asarray(Image.open(RAW / f'{name}-on{i}.png').convert('RGB')).astype(np.float32) for i in (0, 1))
    a = np.clip(1 - (w - b).mean(-1) / 255, 0, 1)
    return Image.fromarray(np.dstack([np.clip(b / np.maximum(a, 0.02)[..., None], 0, 255), a * 255]).astype(np.uint8), 'RGBA')


def write(name, im, job, pin=None):
    widths = [w for w in job.get('widths', [480, 960]) if w < im.width] + ([im.width] if im.width <= max(job.get('widths', [960])) else [])
    clear = im.mode == 'RGBA'
    for w in widths:
        i = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        # small scenes only go to phones with 2 or 3 pixels per point, where nobody sees the difference
        i.save(OUT / f'{name}-{w}.avif', quality=job.get('quality', 58) - (0 if clear or w > 960 else 13), speed=5)
        if job.get('thin'):
            continue
        i.save(OUT / f'{name}-{w}.webp', quality=job.get('quality', 58) + 14, method=6, **({'alpha_quality': 80} if clear else {}))
    thin = (job['thin'] if job['thin'] > 1 else min(1000, widths[-1])) if job.get('thin') and not job.get('paper') else 0  # one WebP of middle size is enough for the few browsers without AVIF, none for the issue on paper
    if thin:
        i = im if thin == im.width else im.resize((thin, round(im.height * thin / im.width)), Image.LANCZOS)
        i.save(OUT / f'{name}-{thin}.webp', quality=job.get('quality', 58) + 14, method=6)
    for old in OUT.glob(f'{name}-*'):  # widths of earlier runs
        if (size := old.stem[len(name) + 1:]).isdigit() and int(size) not in ([thin] if thin and old.suffix == '.webp' else widths):
            old.unlink()
    if job.get('paper'):  # the printed issue takes a better one, which no visitor loads (extras.mjs)
        (ROOT / 'site/extras/paper/views').mkdir(parents=True, exist_ok=True)
        im.save(ROOT / f'site/extras/paper/views/{name}.avif', quality=62, speed=5)
    index[name] = {'w': im.width, 'h': im.height, 'widths': widths, **({'pin': pin} if pin else {}), **({'thin': thin} if thin else {})}
    done.append(name)
    print(name, im.size, [(OUT / f'{name}-{w}.avif').stat().st_size // 1024 for w in widths], 'kB')


for job in todo['sheets']:
    for name, im, pin in pair(job):
        write(name, im, job, pin)
for job in todo['figures']:
    for name in ([f"{job['name']}-{i}" for i in range(len(job['frames']))] if job.get('frames') else [job['name']]):
        write(name, Image.open(RAW / f'{name}.png').convert('RGBA'), job)
for job in todo['scenes']:
    for side in job['sides']:
        name = '-'.join(filter(None, [job['name'], side.get('side')]))
        write(name, matte(name) if job.get('cut') else Image.open(RAW / f'{name}.png').convert('RGB'), job)
index = {**(json.loads(INDEX.read_text()) if INDEX.exists() else {}), **{k: index[k] for k in done}}
INDEX.write_text(json.dumps(index, sort_keys=True, separators=(',', ':')) + '\n')
