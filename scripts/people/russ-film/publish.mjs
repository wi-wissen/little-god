// Run after world.mjs. Bake the two sides once, never during a mission.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { copyFileSync, writeFileSync } from 'node:fs';

const server = await createServer({ configFile: false, resolve: { preserveSymlinks: true },
  server: { host: '127.0.0.1', hmr: false }, optimizeDeps: { include: ['three'] } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  await page.route('**/review.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(server.resolvedUrls.local[0] + 'review.html');
  for (const name of ['flaum', 'russ']) {
    const { atlas, data } = await page.evaluate(async n => {
      const { model, T } = await import('/scripts/people/russ-film/world.js');
      const { paint, geometry } = await import('/scripts/people/russ-film/worldFar.js');
      const { pack } = await import('/src/render/models/folk/scene/pack.js');
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      const m = await model(n, 'mid');
      const map = paint(renderer, m);
      const atlas = map.toDataURL('image/webp', 0.96);
      const data = Array.from(pack({ far: geometry(m, false), tiny: geometry(m, true) }));
      m.dispose();
      renderer.dispose();
      return { atlas, data };
    }, name);
    if (!atlas.startsWith('data:image/webp;')) throw Error('Missing WebP encoder');
    writeFileSync('public/textures/advisors/' + name + '-far.webp', Buffer.from(atlas.split(',')[1], 'base64'));
    writeFileSync('public/folk/' + name + '-far.bin', new Uint8Array(data));
    for (const [level, tier] of [['near', 'high'], ['mid', 'low']]) {
      const prefix = 'public/folk/' + name + '-' + level;
      copyFileSync('scripts/people/work/world/' + name + '-' + level + '.bin', prefix + '.bin');
      copyFileSync('scripts/people/work/' + name + '-' + tier + '/body.bin', prefix + '-body.bin');
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
