// What a new phone loads until the first picture of a land, on the lowest quality: node scripts/first-load.mjs [land] (after `vite build`; LIST=1 names every file)
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { preview } from 'vite';

const land = process.argv[2] ?? 'village', server = await preview({ preview: { port: 4377, strictPort: true }, logLevel: 'error' });
/** The browser tells no size for the program of a worker: packed as the server sends it; the second worker with the same program costs nothing */
const packed = (files, n) => { const { url, status } = files[n], file = new URL(`../dist${url}`, import.meta.url); return status < 400 && /\.js$/.test(url) && !files.slice(0, n).some((f) => f.url === url) && existsSync(file) ? gzipSync(readFileSync(file)).length / 1024 : 0; };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } }), files = [], wait = [];
  page.on('response', (r) => { const n = files.push({ url: new URL(r.url()).pathname, status: r.status(), kb: 0 }) - 1; wait.push(r.request().sizes().then((s) => { files[n].kb = s.responseBodySize / 1024 || packed(files, n); }, () => { files[n].kb = packed(files, n); })); });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto(`http://localhost:4377/play/?land=${land}&lang=de&quality=low`); await page.waitForFunction(() => /** @type {any} */ (window).game?.sim.tick > 5, null, { timeout: 180000 });
  const report = async (name, from) => { await Promise.all(wait); const l = files.slice(from); console.log(`${name}: ${l.length} files, ${(l.reduce((n, f) => n + f.kb, 0) / 1024).toFixed(2)} MB, not found: ${l.filter((f) => f.status >= 400).length}`); if (process.env.LIST) for (const f of [...l].sort((a, b) => b.kb - a.kb).slice(0, 40)) console.log(`  ${f.kb.toFixed(0).padStart(6)} KB  ${f.url}`); return files.length; };
  if (process.env.LIST) console.log(await page.evaluate(() => [.../** @type {any} */ (window).game.sim.all('creature')].map((c) => `${c.species} ${c.god} grow ${c.grow}`).join(', ')));
  const first = await report('first picture', 0); await page.waitForTimeout(25000); await report('25 s later', first);
} finally { await browser.close(); await server.close(); }
