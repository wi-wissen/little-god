"""Did a change of shared code leave finished people alone? Bake them again, then: python3 -I scripts/people/same.py landlady girl
Compares with the committed files; a handful of bytes one or two units apart is rounding. Put them back afterwards: git checkout -- public/folk/human-<name>*.bin"""
import json, os, subprocess, sys, tempfile
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get('BASE', 'HEAD')  # BASE=main during a merge


def read(b):
    """Both forms of file, the tight one of tight.mjs too."""
    with tempfile.NamedTemporaryFile(suffix='.bin') as f: f.write(b); f.flush(); b = subprocess.check_output(['node', str(ROOT / 'scripts/people/tight.mjs'), '--plain', f.name])
    n = int.from_bytes(b[:4], 'little'); head = json.loads(b[4:4 + n]); head.pop('mark', None); return head, np.frombuffer(b[4 + n:], 'u1')


for name in [n + l for n in sys.argv[1:] for l in ('', '-1')]:
    file = f'public/folk/human-{name}.bin'; (h0, d0), (h1, d1) = read(subprocess.check_output(['git', '-C', str(ROOT), 'show', f'{BASE}:{file}'])), read((ROOT / file).read_bytes())
    print(name, 'other shape' if h0 != h1 or d0.size != d1.size else f'{int((d0 != d1).sum())} bytes differ')
