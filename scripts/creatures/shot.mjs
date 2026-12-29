// Pictures of the creatures beside their drawings: node scripts/creatures/shot.mjs <out.png> <cell width> <cell height> <columns> <cell> ...
// cells are explained in page.js; "cost" as first cell measures the frame cost instead
import { createServer } from 'node:http';
import { mkdirSync, readFile } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), [out, w, h, cols, ...cells] = process.argv.slice(2), KIND = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp', '.bin': 'application/octet-stream' };
const PAGE = `<!DOCTYPE html><body style="margin:0"><canvas id="c"></canvas><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module" src="/scripts/creatures/page.js"></script>`;
const server = createServer((q, s) => {
  const path = q.url.split('?')[0]; if (path === '/') { s.writeHead(200, { 'content-type': 'text/html' }); s.end(PAGE); return; }
  const file = join(ROOT, normalize(decodeURIComponent(path))); if (!file.startsWith(ROOT)) { s.writeHead(403); s.end(); return; }
  readFile(file, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': KIND[extname(file)] ?? 'application/octet-stream' }); s.end(d); });
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const rows = Math.ceil(cells.length / cols), page = await browser.newPage({ viewport: { width: w * cols, height: h * rows } });
  page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 1500)); });
  await page.goto(`http://localhost:${server.address().port}/`); await page.waitForFunction(() => window.shoot, null, { timeout: 60000 });
  if (cells[0] === 'cost') { for (const q of ['high', 'medium', 'low']) console.log(await page.evaluate((a) => window.cost(...a).then(JSON.stringify), [cells[1], q, 12, +(cells[2] ?? 1)])); } else {
  console.log(await page.evaluate((a) => window.shoot(...a), [+w, +h, +cols, cells]));
  mkdirSync(dirname(out), { recursive: true }); await page.screenshot({ path: out, timeout: 120000 }); }
} finally { await browser.close(); server.close(); }
