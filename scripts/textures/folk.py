"""Cloth and wood of the people and their tools (public/textures/folk), cut out of our own sheet of building materials:
public/textures/cloth and public/textures/wood, made by cut.py. python3 scripts/textures/folk.py"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2] / 'public/textures'
SIZE = 512
load = lambda f: np.asarray(Image.open(ROOT / f).convert('RGB')).astype(np.float32)
small = lambda a, w=SIZE, h=SIZE: np.asarray(Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)).astype(np.float32)

def tone(a, mean, spread):
    """The colour of the dress is multiplied with this picture: its mean and its contrast have to stay where they are"""
    m = a.mean((0, 1)); light = (a - m).mean(2, keepdims=True); return np.asarray(mean, np.float32) + light * spread / light.std() + (a - m - light) * 0.5

def normal(relief, strength):
    """relief.webp holds normal x, normal y and roughness; the people need x, y, z"""
    xy = (relief[..., :2] / 127.5 - 1); xy = (xy - xy.mean((0, 1))) * strength; z = np.sqrt((1 - (xy ** 2).sum(2)).clip(0.05, 1))
    return np.dstack([xy, z]) * 127.5 + 127.5

def planks(a):
    """One face of wood without joints: the inner parts of the ten boards, laid one into the next; still endless in both directions"""
    n, h = 10, a.shape[0] / 10; edge, blend = 14, 14; parts = []
    for i in range(n):
        y = round(i * h); parts.append(a[y + edge:y + round(h) - edge + 6])
    k = min(len(p) for p in parts); step = k - blend; out = np.zeros((step * n, *a.shape[1:]), np.float32)
    ramp = np.ones(k, np.float32); ramp[:blend] = (np.arange(blend) + 0.5) / blend; ramp[-blend:] = ramp[:blend][::-1]
    for i, p in enumerate(parts):
        for y in range(k): out[(i * step + y) % len(out)] += p[y] * ramp[y]
    return out

def save(name, a, quality): Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(ROOT / 'folk' / f'{name}.webp', quality=quality, method=6)

if __name__ == '__main__':
    save('cloth', tone(small(load('cloth/color.webp')), (140, 120, 89), 23), 82)
    save('cloth_n', normal(small(load('cloth/relief.webp')), 0.85), 84)
    save('wood', tone(small(planks(load('wood/color.webp'))), (162, 118, 84), 8.5), 82)
    save('wood_n', normal(small(planks(load('wood/relief.webp'))), 0.05), 84)
