"""Pictures for sharing (Open Graph): cards.py <logo.png>. Cuts 1200 × 630 out of every painted head picture (raw/blog) and lays our logo into the calm corner.
No words but the name, so one picture serves all languages; the title stands below it in every preview."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
LIST = json.loads((ROOT / 'site/heads.json').read_text())
BOOKS = json.loads((ROOT / 'site/guide/cards.json').read_text())  # special issue: the opening picture of the chapter
logo = Image.open(sys.argv[1]).convert('RGBA')


def picture(h):
    if 'box' in h:
        return Image.open(ROOT / f"raw/blog/{h['sheet']}.webp").convert('RGB').crop(h['box'])
    return Image.open(max((ROOT / 'public/site').glob(f"{h['picture']}-*.avif"), key=lambda f: int(f.stem.rsplit('-', 1)[1]))).convert('RGB')


for name, h in {**LIST, **BOOKS}.items():
    try:
        im = picture(h)
    except ValueError:
        print(f'card-{name}: its picture is not there yet')
        continue
    if im.width * 630 > im.height * 1200:  # wider than a card: the sides go
        wide = round(im.height * 1200 / 630)
        im = im.crop(((im.width - wide) // 2, 0, (im.width - wide) // 2 + wide, im.height))
    tall = min(im.height, round(im.width * 630 / 1200))
    top = round((im.height - tall) * h.get('top', 0.5))
    im = im.crop((0, top, im.width, top + tall)).resize((1200, 630), Image.LANCZOS)
    w = 205
    mark = logo.resize((w, round(logo.height * w / logo.width)), Image.LANCZOS)
    side, edge = h['logo'], 34
    at = (edge if 'left' in side else 1200 - edge - w, edge if 'top' in side else 630 - edge - mark.height)
    shade = Image.new('L', im.size, 0)
    shade.paste(mark.getchannel('A'), at)
    shade = shade.filter(ImageFilter.GaussianBlur(16)).point(lambda v: min(170, int(v * 1.2)))
    im.paste((30, 22, 18), (0, 0), shade)
    im.paste(mark, at, mark)
    im.save(ROOT / f'public/site/card-{name}.jpg', quality=84, optimize=True, progressive=True)
    print(f'card-{name}', (ROOT / f'public/site/card-{name}.jpg').stat().st_size // 1024, 'kB')
