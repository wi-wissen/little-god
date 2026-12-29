// Pictures of pages of the website, to look at them: node scripts/site/look.mjs <folder of a build> <folder for the pictures> <page> ...   e.g. dist /tmp de/blog/
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';

const [from, to, ...pages] = process.argv.slice(2), TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((q, r) => { let f = `${from}${q.url.split('?')[0]}`; if (f.endsWith('/')) f += 'index.html'; if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', TYPES[extname(f)] ?? 'text/plain'); r.end(readFileSync(f)); });
await new Promise((ok) => server.listen(0, ok));
const browser = await chromium.launch();
for (const page of pages) for (const [name, width] of [['desk', 1200], ['phone', 390]]) {
  const p = await browser.newPage({ viewport: { width, height: 900 }, locale: page.startsWith('de/') ? 'de-DE' : 'en-GB' }); p.on('pageerror', (e) => console.log(page, e.message));
  await p.goto(`http://localhost:${server.address().port}/${page}`);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 70)); } scrollTo(0, 0); }); await p.waitForTimeout(400);
  const file = `${to}/${page.replaceAll('/', '-')}${name}.png`; await p.screenshot({ path: file, fullPage: true }); console.log(file, await p.evaluate(() => (document.documentElement.scrollWidth > innerWidth ? 'TOO WIDE' : 'fits')));
}
await browser.close(); server.close();
