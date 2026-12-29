// node scripts/site/trifles.mjs [land or land-id …]: draws the small pictures of the hidden things for the quest book from the game, 240 px wide, and
// writes public/ui/trifles/<land>-<id>.avif and .webp. Needs Playwright's Chromium and Python with Pillow. SITE_RAW: where the drawings stay.

import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROUTES } from '../../site/routes.js';

/** Land → [id, x, z, distance, pitch, yaw, { done: rows of the script that count as over, move: [[thing, x, z]], run: steps before the picture, crop: [left, top, size] of it, 0 … 1 }] */
const VIEWS = {
  beach: [['k1', 209.4, 344.4, 8, 0.55, 0], ['k2', 243.4, 385, 5.5, 0.4, -0.6, { crop: [0.1, 0.08, 0.75], done: ['lifted', 't1', 't2', 't3', 't4', 't5', 't6'], run: 300 }]],
  cove: [['k1', 165.2, 264, 14, 0.28, -0.3], ['k2', 206.4, 386, 9, 0.5, -0.4]],
  fjell: [['k1', 398.4, 166.5, 7, 0.4, 0], ['k2', 211, 194.6, 8, 0.3, 0, { move: [['snowball', 210, 192]] }]],
  highfjell: [['k1', 256, 343, 14, 0.6, 0], ['k2', 176, 430, 14, 0.4, 0]],
  blossom: [['k1', 208, 356.5, 9, 0.2, 0.7, { crop: [0.1, 0.05, 0.8], move: [['easel', 208, 358.5]], run: 160 }], ['k2', 65, 238, 13, 0.3, 1.25, { crop: [0.16, 0, 0.68], move: [['stone5', 66, 238], ['stone6', 66, 238]], run: 260 }]],
  lake: [['k1', 171.6, 233.2, 8, 0.45, 0.4], ['k2', 285.4, 191.6, 8, 0.25, 0.2]],
  black: [['k1', 211, 477.8, 7, 0.4, 2.6], ['k2', 52, 307.6, 9, 0.5, 0.2]],
  lindra: [['k1', 321.4, 463.4, 12, 0.3, 0], ['k2', 0, 0, 9, 0.35, 0.3, { follow: 'skiff' }]],
};
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = process.env.SITE_RAW || join(ROOT, 'shots/trifles'), OUT = join(ROOT, 'public/ui/trifles'), wanted = process.argv.slice(2), port = Number(process.env.SITE_PORT) || 4196;
mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(tmpdir(), `site-pictures-vite-${port}`), server: { port, strictPort: true, watch: null, hmr: false } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const [land, views] of Object.entries(VIEWS).map(([l, v]) => [l, v.filter(([id]) => !wanted.length || wanted.includes(l) || wanted.includes(`${l}-${id}`))]).filter(([, v]) => v.length)) {
    const page = await browser.newPage({ viewport: { width: 480, height: 480 } }); page.setDefaultTimeout(600_000); page.on('pageerror', (e) => console.log('ERROR', e.message));
    await page.goto(`http://localhost:${port}/${ROUTES.play.en}?lang=en&land=${land}&story=1&quality=high`, { timeout: 600_000 });
    await page.waitForFunction(() => window.game?.sim.tick > 1);
    await page.addStyleTag({ content: '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
    await page.evaluate(() => { const g = window.game; cancelAnimationFrame(g.raf); g.loop = () => {}; g.hud.paused = true; for (let i = 0; i < 150; i++) g.sim.step(); });
    for (const [id, x, z, dist, pitch, yaw, { done = [], move = [], run = 0, crop = [0, 0, 1], follow = '' } = {}] of views) {
      await page.evaluate(async ({ x, z, dist, pitch, yaw, done, move, run, follow }) => {
        const g = window.game, S = g.sim, relic = (n) => [...S.all('relic')].find((r) => r.relic === n), go = (n) => { for (let i = 0; i < n; i++) g.step(); };
        for (const id of done) Object.assign(S.sys.goals.rows[id], { s: 2, at: S.tick });
        for (const [name, X, Z] of move) { S.command({ type: 'grab', god: 0, target: relic(name).id }); go(8); S.command({ type: 'release', god: 0, x: X * 1000, y: 0, z: Z * 1000, vx: 0, vy: 0, vz: 0 }); go(40); }
        go(run);
        const at = follow ? relic(follow) : { x: x * 1000, z: z * 1000 };
        Object.assign(g.rig, { pitch, yaw }); g.rig.lookAt(at.x / 1000, at.z / 1000, { dist, instant: true }); g.rig.update(0);
        for (let i = 0; i < 14; i++) { if (!follow) go(1); g.world.frame(0.1, 1); await new Promise((r) => { setTimeout(r, 250); }); }
      }, { x, z, dist, pitch, yaw, done, move, run, follow });
      const png = join(RAW, `${land}-${id}.png`); await page.screenshot({ path: png });
      execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGB")\nx, y, k = (float(a) * im.width for a in sys.argv[3:6])\nim = im.crop((x, y, x + k, y + k)).resize((240, 240), Image.LANCZOS)\nim.save(sys.argv[2] + ".webp", quality=76, method=6)\nim.save(sys.argv[2] + ".avif", quality=58, speed=2)', png, join(OUT, `${land}-${id}`), ...crop.map(String)]);
      console.log(`${land}-${id}`);
    }
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
