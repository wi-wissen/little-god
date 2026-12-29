// Run from the project root. Supply an output folder and optionally zooms in metres.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [out = 'scripts/people/work/upper/game', ...distances] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 5234, hmr: false },
  optimizeDeps: { include: ['three'] },
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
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
  const draw = await page.evaluateHandle(
    async (city) => (city ? await import('/scripts/people/upper/city.js') : await import('/scripts/people/upper/game.js')).setup(),
    !!process.env.CITY,
  );
  for (const d of distances.length ? distances.map(Number) : [36, 20, 6, 2]) {
    const { shots, counts } = await draw.evaluate((f, d) => f(d), d);
    console.log(d, counts);
    writeFileSync(out + '/' + d + '.json', JSON.stringify(counts));
    for (const [i, v] of shots.entries()) writeFileSync(out + '/' + d + '-' + i + '.png', Buffer.from(v.split(',')[1], 'base64'));
  }
  if (errors.length) throw Error(errors.join('\n').slice(0, 1500));
} finally {
  await browser?.close();
  await server.close();
}
