# Pictures of public/textures/folk as plain bytes for far.mjs: far-pictures.py <size> <out folder> <name>… → <name>.rgba, row 0 at the bottom
import os, sys
from PIL import Image
size, out, folder = int(sys.argv[1]), sys.argv[2], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/textures/folk')
for name in sys.argv[3:]:
    im = Image.open(os.path.join(folder, name + '.webp')).convert('RGBA').resize((size, size), Image.BOX).transpose(Image.FLIP_TOP_BOTTOM)
    with open(os.path.join(out, name + '.rgba'), 'wb') as f: f.write(im.tobytes())
