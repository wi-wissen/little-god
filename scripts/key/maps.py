"""What the living picture (src/key/alive.js) knows about the paintings: red depth (0 far … 1 near), green water, blue lanterns and windows. python3 scripts/key/maps.py
The outlines are drawn by hand over the paintings, in shares of their size; lights are found by their colour in the evil one."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
FROM, TO = ROOT / 'scripts/drawings/welt', ROOT / 'public/brand/key'
# depth: [value, outline]; later ones lie in front. water: outlines, and what stands in it
FORMS = {
    'wide': {
        'size': (640, 360), 'evil': 'startbild-boese',
        'depth': [
            (.22, [(0, .1), (.2, .2), (.26, .36), (.41, .41), (.41, .5), (0, .5)]), (.22, [(.6, .42), (.7, .3), (.84, .14), (1, .1), (1, .5), (.6, .5)]),
            (.4, [(.27, .5), (.65, .5), (.65, .85), (.27, .85)]), (.52, [(0, .32), (.28, .5), (.28, .85), (0, .85)]), (.5, [(.58, .55), (.7, .46), (1, .36), (1, .8), (.58, .76)]),
            (.62, [(0, .84), (.3, .84), (.42, .8), (.6, .74), (1, .76), (1, 1), (0, 1)]), (.72, [(.1, .72), (.27, .72), (.27, 1), (.1, 1)]), (.72, [(.41, .72), (.6, .72), (.6, .9), (.41, .9)]),
            (1, [(0, 0), (.33, 0), (.24, .06), (.18, .15), (.05, .22), (0, .33)]), (1, [(.86, 0), (1, 0), (1, .15), (.96, .06)]),
            (1, [(0, .7), (.06, .74), (.12, .88), (.17, 1), (0, 1)]), (1, [(1, .66), (.94, .7), (.9, .85), (.76, .86), (.66, .9), (.55, 1), (1, 1)]),
        ],
        'water': [[(.275, .42), (.4, .415), (.44, .39), (.62, .39), (.585, .44), (.66, .5), (.6, .55), (.54, .66), (.545, .74), (.44, .8), (.36, .82), (.3, .7), (.275, .55)]],
        'dry': [[(.295, .65), (.31, .5), (.38, .57), (.39, .64), (.415, .64), (.405, .73), (.31, .73)], [(.25, .72), (.345, .74), (.36, .85), (.25, .85)], [(.41, .77), (.455, .77), (.5, .72), (.6, .72), (.6, .9), (.41, .9)]],
    },
    'tall': {
        'size': (360, 780), 'evil': 'startbild-boese-hoch',
        'depth': [
            (.22, [(0, .28), (.2, .33), (.34, .42), (.34, .455), (0, .455)]), (.22, [(.55, .42), (.7, .3), (.85, .24), (1, .26), (1, .455), (.55, .455)]),
            (.34, [(0, .455), (1, .455), (1, .8), (0, .8)]), (.5, [(0, .56), (.3, .52), (.3, .78), (0, .78)]), (.48, [(.5, .66), (.7, .61), (1, .56), (1, .78), (.5, .74)]),
            (.6, [(0, .8), (.3, .75), (.6, .73), (1, .75), (1, 1), (0, 1)]), (.7, [(.04, .75), (.3, .75), (.44, .89), (.04, .89)]), (.7, [(.3, .76), (.6, .76), (.6, .84), (.3, .84)]),
            (1, [(0, 0), (.42, 0), (.3, .05), (.16, .08), (.05, .12), (0, .1)]), (1, [(.66, 0), (1, 0), (1, .1), (.88, .08), (.72, .06)]),
            (1, [(0, .83), (.1, .86), (.2, .9), (.4, .96), (.55, .93), (.68, .86), (.85, .8), (1, .78), (1, 1), (0, 1)]),
        ],
        'water': [[(0, .458), (.34, .428), (.42, .41), (.52, .41), (.62, .44), (1, .458), (1, .555), (.85, .58), (.66, .62), (.53, .65), (.5, .7), (.56, .735), (.4, .755), (.29, .72), (.3, .58), (.22, .52), (.2, .56), (.0, .57)]],
        'dry': [[(.28, .7), (.31, .61), (.4, .61), (.44, .66), (.48, .665), (.47, .705), (.3, .71)], [(.24, .72), (.42, .73), (.42, .77), (.24, .77)]],
    },
}


def filled(size, outlines, soft):
    im = Image.new('L', size, 0)
    for o in outlines:
        ImageDraw.Draw(im).polygon([(x * size[0], y * size[1]) for x, y in o], 255)
    return im.filter(ImageFilter.GaussianBlur(soft))


if __name__ == '__main__':
    for name, f in FORMS.items():
        size, k = f['size'], f['size'][0] / 640
        depth = Image.new('L', size, 0)
        for value, outline in f['depth']:
            depth.paste(round(value * 255), (0, 0), filled(size, [outline], 5 * k))
        depth = depth.filter(ImageFilter.GaussianBlur(9 * k))  # soft steps: the picture bends instead of tearing
        water = ImageChops.subtract(filled(size, f['water'], 3 * k), filled(size, f['dry'], 2))
        a = np.asarray(Image.open(FROM / f"{f['evil']}.webp").convert('RGB').resize(size, Image.LANCZOS), np.float32) / 255
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        light = np.clip((r - .62) * 3, 0, 1) * np.clip((r - b - .3) * 3, 0, 1)
        light = Image.fromarray((light * 255).astype(np.uint8))
        halo = light.filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, v * 2))
        Image.merge('RGB', (depth, water, ImageChops.lighter(light.filter(ImageFilter.GaussianBlur(1)), halo))).save(TO / f'map-{name}.webp', quality=70, method=6)
        print(name, (TO / f'map-{name}.webp').stat().st_size // 1000, 'kB')
