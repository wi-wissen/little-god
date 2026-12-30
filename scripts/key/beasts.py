"""Portraits for the choice of the creature, good and evil on each other: python3 scripts/key/beasts.py. One list; new drawings or pictures of the models: change FROM and the boxes, run again."""
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[2]
FROM, TO, SIZE = ROOT / 'raw/heldentiere/creature-heads.webp', ROOT / 'public/brand/beasts', (384, 640)
# species: [left, upper edge good, upper edge evil, width] in shares of the sheet; the height follows from SIZE
BOXES = {'lion': [.008, .018, .512, .222], 'wolf': [.2385, .046, .531, .1625], 'cow': [.4035, .052, .507, .196], 'tiger': [.605, .078, .552, .18], 'ape': [.791, .012, .51, .206]}

# The newer sheet is kept beside the model drawings so these portraits also build without Git LFS.
NEW = ROOT / 'scripts/drawings/tiere/creature-portraits.webp'
CROPS = {'deer': [.022, .008, .55, .307], 'panda': [.375, .036, .569, .294], 'penguin': [.706, .032, .567, .291]}

def portraits(source, boxes):
    sheet = Image.open(source).convert('RGB')
    for name, (x, good, evil, w) in boxes.items():
        for side, y, tone in (('good', good, '#fff3e2'), ('evil', evil, '#b98f7c')):
            box = [round(v * sheet.width) for v in (x, y, x + w, y + w * SIZE[1] / SIZE[0])]
            im = sheet.crop(box).resize(SIZE, Image.LANCZOS)
            im = ImageChops.multiply(im, Image.new('RGB', SIZE, tone))  # the grey ground takes the light of the painting
            im.save(TO / f'{name}-{side}.avif', quality=52, speed=2)
            im.save(TO / f'{name}-{side}.webp', quality=68, method=6)
        print(name, (TO / f'{name}-good.avif').stat().st_size // 1000, (TO / f'{name}-evil.avif').stat().st_size // 1000, 'kB')

if __name__ == '__main__':
    TO.mkdir(parents=True, exist_ok=True)
    portraits(NEW, CROPS)
    if FROM.stat().st_size > 1024:
        portraits(FROM, BOXES)
    else:
        print('Original five unchanged (Git LFS originals not checked out)')
