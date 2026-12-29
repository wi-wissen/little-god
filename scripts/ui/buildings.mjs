// npm run ui:buildings [type …]: draws the pictures of the build menu from the models of the game, good and evil, and writes public/ui/build/<type>-<side>.webp.
// They are drawn here and not in the player's browser: phones run on the low graphics level, where the models have neither surfaces nor shadows. Needs Playwright and Python with Pillow.
// Run it again when a model has changed.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { nameOf } from '../../src/render/modelSource.js';
import { GROUPS } from '../../src/ui/hud/groups.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = join(ROOT, 'shots/ui'), OUT = join(ROOT, 'public/ui/build'), wanted = process.argv.slice(2);
/** Views that differ from the rule: [level, options of the studio] */
const VIEWS = { siren: [0, { turn: 0.21, tilt: 0.29 }], worldtree: [0, { turn: 0, tilt: 0.24 }], highrise: [4, { tilt: 0.2 }], field: [3, { row: 3, step: -4, tilt: 0.42 }], wall: [0, { turn: 0.5 }], strongWall: [0, { turn: 0.5 }] };
/** Colour laid over a picture: without the light of the land the ripe ears come out white */
const TINT = { 'field-good': '244,190,84' };
/** Half the size; the shadow fades before the edge of the picture */
const SAVE = `import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA'); w, h = im.size; p = im.load(); t = [int(c) for c in sys.argv[3].split(',')]
for y in range(h):
    for x in range(w):
        if p[x, y][3] >= 110: p[x, y] = tuple(v * c // 255 for v, c in zip(p[x, y], t)) + (p[x, y][3],)
        d = min(x, w - 1 - x, y, h - 1 - y)
        if d < 70 and p[x, y][3] < 110: r, g, b, a = p[x, y]; p[x, y] = (r, g, b, a * d // 70)
im.resize((320, 220), Image.LANCZOS).save(sys.argv[2], quality=82, method=6)`;
mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true });
const port = Number(process.env.UI_PORT) || 4196, server = await createServer({ root: ROOT, configFile: false, logLevel: 'error', publicDir: 'public', cacheDir: join(tmpdir(), 'ui-pictures-vite'), server: { port, strictPort: true, watch: null, hmr: false } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(); page.setDefaultTimeout(600_000); page.on('pageerror', (e) => { console.log('ERROR', e.message); process.exitCode = 1; page.close(); });
  await page.goto(`http://localhost:${port}/scripts/ui/studio.html?quality=high`); await page.waitForFunction(() => self.ready);
  for (const type of GROUPS.flatMap((g) => g.types ?? [])) if (!wanted.length || wanted.includes(type)) for (const [side, align] of [['good', 1], ['evil', 0]]) {
    const [level, o] = VIEWS[type] ?? [0, {}];
    try {
      const url = await page.evaluate((a) => self.shoot(...a), [nameOf(type), level, align, o]), raw = join(RAW, `${type}-${side}.png`);
      writeFileSync(raw, Buffer.from(url.split(',')[1], 'base64'));
      execFileSync('python3', ['-c', SAVE, raw, join(OUT, `${type}-${side}.webp`), TINT[`${type}-${side}`] ?? '255,255,255']);
      console.log(type, side);
    } catch (e) { console.log(type, side, 'FAILED', e.message.split('\n')[0]); }
  }
} finally { await browser.close(); await server.close(); }
