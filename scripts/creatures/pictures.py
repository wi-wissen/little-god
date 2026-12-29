"""Pictures in and out of the other scripts (Node cannot read webp).
python3 -I scripts/creatures/pictures.py cut <drawing> <x,y,w,h> <out.rgba>   piece with a soft mask as alpha
python3 -I scripts/creatures/pictures.py save <in.rgba> <w> <h> <out.png|webp> [quality]"""
import sys
import numpy as np
from PIL import Image, ImageFilter

def mask(a):
    """The drawings stand on a plain grey ground with a hint of violet; every animal is warmer, darker or lighter than that."""
    f = a.astype(float); warm = f[..., 0] - f[..., 2]; ground = np.median(np.concatenate([f[:6].reshape(-1, 3), f[-3:].reshape(-1, 3)]), 0); off = np.abs(f - ground).max(2); shade = (np.ptp(f, 2) < 12) & (f.mean(2) > 95) & (f.mean(2) < ground.mean() + 5)
    m = np.clip(np.maximum((warm - 5) / 14, (off - 40) / 40), 0, 1); return np.where(shade & (warm < 8), 0, m)

def fill(m, most=700):
    """Closes holes of up to `most` points in the mask that do not reach its border (<drawing>:fill, for fur as grey as the ground)."""
    h, w = m.shape; hole = m < 0.6; seen = np.zeros_like(hole); m = m.copy()
    for s in zip(*np.nonzero(hole)):
        if seen[s]: continue
        q = [s]; seen[s] = True; open_ = False
        for y, x in q:
            if y in (0, h - 1) or x in (0, w - 1): open_ = True
            for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= v < h and 0 <= u < w and hole[v, u] and not seen[v, u]: seen[v, u] = True; q.append((v, u))
        if not open_ and len(q) <= most: m[tuple(np.array(q).T)] = 1
    return m

if sys.argv[1] == 'cut':
    name, *how = sys.argv[2].split(':'); x, y, w, h = map(int, sys.argv[3].split(',')); a = np.asarray(Image.open(f'scripts/drawings/tiere/{name}.webp').convert('RGB'))[y:y + h, x:x + w]; m = mask(a)
    np.dstack([a, ((fill(m) if 'fill' in how else m) * 255).astype(np.uint8)]).tofile(sys.argv[4])
else:
    w, h = int(sys.argv[3]), int(sys.argv[4]); a = np.fromfile(sys.argv[2], np.uint8).reshape(h, w, -1); im = Image.fromarray(a[..., :3] if a.shape[2] == 4 and sys.argv[5].endswith('jpg') else a); out = sys.argv[5]
    im.save(out, **({'quality': int(sys.argv[6]) if len(sys.argv) > 6 else 82, 'method': 6} if out.endswith('webp') else {}))
