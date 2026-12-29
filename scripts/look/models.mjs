// Pictures of single models without the game, to judge them by eye:
//   node scripts/look/models.mjs <out folder> <width> <height> name,type,people,level,align,angle,distance[,polar,time,action] …
// align: 1 good … 0 evil. Example: node scripts/look/models.mjs /tmp/look 900 700 tavern,tavern,lindra,0,1,0.6,9 tavern-evil,tavern,lindra,0,0,0.6,9
import { createServer } from 'node:http';
import { mkdirSync, readFile } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), [out, w, h, ...jobs] = process.argv.slice(2);
if (!jobs.length) { console.error('usage: models.mjs <out> <width> <height> name,type,people,level,align,angle,distance …'); process.exit(1); }
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp', '.json': 'application/json' };
mkdirSync(out, { recursive: true });
const server = createServer((q, s) => {
  const file = join(ROOT, normalize(decodeURIComponent(q.url.split('?')[0])));
  if (!file.startsWith(ROOT)) { s.writeHead(403); s.end(); return; }
  readFile(file, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); s.end(d); });
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.route('**/cdn.jsdelivr.net/**', (r) => r.fulfill({ path: join(ROOT, 'node_modules/three/build', r.request().url().split('/').pop()), contentType: 'text/javascript' }));
await page.route('**/fonts.g*/**', (r) => r.abort());
await page.addInitScript(() => { self.still = 1; });
await page.goto(`http://localhost:${server.address().port}/src/render/models/preview/models.html`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.demo, null, { timeout: 30000 });
await page.evaluate(async () => { const m = await import('/src/render/models/surfaces.js'); await m.loadSurfaces(); });
await page.addStyleTag({ content: 'footer,header{display:none!important}' });
for (const job of jobs) {
  const [name, ...args] = job.split(','), info = await page.evaluate((a) => demo(...a), args);
  await page.screenshot({ path: join(out, `${name}.png`), timeout: 30000 });
  console.log(name, JSON.stringify(info));
}
await browser.close(); server.close();
