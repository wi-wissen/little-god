// Run from the project root. Supply an output folder. Pass 1 for the comparison, 5 for extra poses.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [out = 'scripts/people/work/russ-film', ...sets] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await createServer({
  configFile: false,
  resolve: { preserveSymlinks: true },
  server: { host: '127.0.0.1', port: 5234, hmr: false },
  optimizeDeps: { include: ['three'] },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message.slice(0, 300));
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    if (!/stall|vite/.test(m.text())) console.log(m.text().slice(0, 250));
  });
  await page.route('**/review.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
  await page.goto(server.resolvedUrls.local[0] + 'review.html');
  const world = sets[0] === 'world',
    game = sets[0] === 'game',
    cloth = sets[0] === 'cloth';
  const draw = world
    ? await page.evaluateHandle(async () => (await import('/scripts/people/russ-film/world.js')).setup())
    : cloth
      ? await page.evaluateHandle(async () => (await import('/scripts/people/russ-film/cloth.js')).setup())
      : game
        ? await page.evaluateHandle(async () => (await import('/scripts/people/russ-film/game.js')).setup())
        : await page.evaluateHandle(async (name) => (await import('/scripts/people/russ-film/body.js')).setup(name), process.env.ADVISOR || 'russ');
  for (const d of cloth ? Array.from({ length: 90 }, (_, i) => i) : sets.length ? sets : [1]) {
    const { shots, counts } = await draw.evaluate((f, d) => f(Number(d)), d);
    if (cloth) {
      writeFileSync(out + '/cloth-' + d + '.jpg', Buffer.from(shots[0].split(',')[1], 'base64'));
      continue;
    }
    console.log(d, counts);
    writeFileSync(out + '/' + d + '.json', JSON.stringify(counts));
    for (const [i, v] of shots.entries())
      writeFileSync(
        world ? out + '/' + ['dialogue', 'world', 'actions'][i] + '.jpg' : game ? out + '/spiel.jpg' : out + '/' + d + '-' + i + '.png',
        Buffer.from(v.split(',')[1], 'base64'),
      );
  }
  if (errors.length) throw Error(errors.join('\n').slice(0, 1500));
} finally {
  await browser?.close();
  await server.close();
}
