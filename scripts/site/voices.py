"""The faces of the two advisors for the home page, cut out of the paper they were painted on: python3 scripts/site/voices.py
Alpha is the distance to the paper; what is left of the paper in half covered edges (the light specks in the hair) is taken out of their colour. Writes public/site/voice/<who>-<mood>.{avif,webp}."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/site/voice'
OUT.mkdir(parents=True, exist_ok=True)
PAPER = np.array([205, 192, 190], np.float32)

for who in ('flaum', 'russ'):
    for mood in ('calm', 'happy', 'worried', 'against'):
        a = np.asarray(Image.open(ROOT / f'public/textures/advisors/{who}-{mood}.webp').convert('RGB')).astype(np.float32)
        far = np.abs(a - PAPER).max(-1)
        solid = ndimage.binary_opening(far > 34, iterations=1)
        solid = ndimage.binary_fill_holes(np.pad(solid, ((0, 1), (1, 1)), constant_values=((0, 1), (0, 0))))[:-1, 1:-1]
        # inside the figure everything is covered, however much a place looks like paper; only small holes count as inside
        inside = ndimage.binary_erosion(solid, iterations=4, border_value=1)
        alpha = np.clip((far - 7) / 46, 0, 1)
        alpha = np.maximum(alpha, ndimage.gaussian_filter(inside.astype(np.float32), 1.6))
        # single crumbs of paper grain far from the figure
        near = ndimage.gaussian_filter(solid.astype(np.float32), 7)
        alpha *= np.clip(near * 14, 0, 1)
        k = np.clip(alpha, 0.06, 1)[..., None]
        c = np.clip((a - (1 - k) * PAPER) / k, 0, 255)
        # an edge may not be lighter than what stands beside it further in: that is what glitters on a dark ground
        core = np.where((alpha > 0.92)[..., None], a, 0)
        weight = ndimage.gaussian_filter((alpha > 0.92).astype(np.float32), 5)[..., None]
        beside = np.stack([ndimage.gaussian_filter(core[..., i], 5) for i in range(3)], -1) / np.maximum(weight, 1e-3)
        hold = (weight > 0.02) & (alpha < 0.92)[..., None]
        c = np.where(hold, np.minimum(c, beside + 22), c)
        edge = np.minimum(np.arange(512), 511 - np.arange(512)) / 10
        alpha *= np.clip(np.minimum(edge[None, :], (np.arange(512) / 10)[:, None]), 0, 1)
        im = Image.fromarray(np.dstack([c, alpha * 255]).astype(np.uint8), 'RGBA').resize((880, 880), Image.LANCZOS)
        im.save(OUT / f'{who}-{mood}.avif', quality=60, speed=4)
        im.save(OUT / f'{who}-{mood}.webp', quality=74, method=6)
