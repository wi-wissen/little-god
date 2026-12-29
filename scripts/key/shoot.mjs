// The key visual out of the running game: node scripts/key/shoot.mjs [wide|tall …], then python3 scripts/key/web.py. A cub sits by the sea in the evening and waits for its god.
// Takes the picture in full size, and once more small: without the water and without the cub, so web.py knows where both are (the living picture moves them, src/key/alive.js). Raw pictures: shots/key/.

import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = join(ROOT, 'shots/key');
/** Options as in site/studio/film.js. The sky belongs to logo and buttons, the cub sits left of the words */
const CUB = { kind: 'lion', grow: 0.08, at: [9.6, 0, 133], turn: 0.15, act: 'sit', time: 1.5, look: [6, 16, 170] };
const EVENING = { land: 'beach', good: 1, ticks: 120, at: [256, 256], day: 0.735, beasts: [CUB] };
const SHOTS = {
  wide: { ...EVENING, size: [3840, 2160], fov: 35, from: [2.8, 2.5, 118.8], to: [6.3, 5.4, 139] },
  tall: { ...EVENING, size: [1440, 3120], fov: 44, from: [5, 3, 116], to: [10.6, 5.2, 139] },
};
const wanted = process.argv.slice(2), save = (name, url) => writeFileSync(join(RAW, name), Buffer.from(url.split(',')[1], 'base64')); mkdirSync(RAW, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(tmpdir(), `key-vite-${wanted.join('-')}`), server: { port: 4197, strictPort: false, watch: null, hmr: false, fs: { strict: false } } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } }); page.setDefaultTimeout(1_200_000); page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto(`${server.resolvedUrls.local[0]}play/?lang=en&land=${EVENING.land}&quality=high`); await page.waitForFunction(() => window.game?.sim.tick > 1);
  for (const [name, s] of Object.entries(SHOTS)) {
    if (wanted.length && !wanted.includes(name)) continue;
    save(`${name}.jpg`, await page.evaluate(async (o) => {
      const { take, frame } = await import('/site/studio/film.js'); await take(o);
      // The butterflies around a good creature (views/trail.js) are made for the eye of a god far above: right before the lens they are only a few triangles
      window.game.world.scene.traverse((q) => { if (q.isInstancedMesh && q.instanceMatrix.count === 16 && (q.geometry.index ?? q.geometry.attributes.position).count === 48) q.layers.disableAll(); }); return frame(0, 0, false);
    }, s));
    const maps = await page.evaluate(async ([w, h]) => {
      const { frame } = await import('/site/studio/film.js'), { world } = window.game, still = () => frame(0, 0, false); world.resize(w, h);
      const hidden = (o) => { o.visible = false; const url = still(); o.visible = true; return url; };
      let sea = null, cub = null; world.scene.traverse((o) => { if (o.geometry?.parameters?.width === 6000 && o.renderOrder === -1) sea = o; /* views/water.js */ if (o.name === 'lion') cub = o; });
      return { names: world.scene.children.map((o) => `${o.name}:${o.type}`).join(' '), all: still(), sea: sea && hidden(sea), cub: cub && hidden(cub) };
    }, s.size.map((n) => n / 4));
    if (!maps.sea || !maps.cub) throw new Error(`water or cub not found: ${maps.names}`);
    for (const k of ['all', 'sea', 'cub']) save(`${name}-${k}.jpg`, maps[k]);
    console.log(name);
  }
} finally { await browser.close(); await server.close(); }
