"""One sheet per person out of the finished pictures: python3 -I scripts/people/sheet.py <name>
Needs body, body 0, faces, scene and scene 0 from shot.mjs. From above: drawing, warm, cold, expressions beside their drawings, the tavern warm and cold."""
import os
import sys

from PIL import Image

name = sys.argv[1]; at = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shots/people/'); W = 2100
get = lambda kind: Image.open(f'{at}{name}-{kind}.png').convert('RGB')
fit = lambda p: p.resize((W, p.height * W // p.width), Image.LANCZOS)
body, faces = get('body'), get('faces'); half = body.height // 3
rows = [fit(body.crop((0, 0, body.width, 2 * half))), fit(get('body-0').crop((0, half, body.width, 2 * half))), fit(faces)] + [fit(p.crop((0, p.height // 2, p.width, p.height))) for p in (get('scene'), get('scene-0'))]
sheet = Image.new('RGB', (W, sum(r.height for r in rows))); y = 0
for r in rows: sheet.paste(r, (0, y)); y += r.height
sheet.save(f'{at}{name}-sheet.png'); print(f'{at}{name}-sheet.png', sheet.size)
