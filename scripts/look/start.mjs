// Where does the time go between "Play" and the first picture? Profile of the main thread from the opening of a land to its first frames.
//   npx vite build --minify false --outDir <folder>        a build with readable names
//   node scripts/look/start.mjs <folder> [land=village|menu] [quality=low] [rounds=3] [lines=0]
// menu: the way of a new player, a few seconds in the start menu, then "Play" and a creature; time counts from the last tap.
// Prints: time to the first picture, the longest halts of the page before it, programs compiled, and the costliest functions (total: with everything they
// call). Drawing in software is slower than on a real GPU; everything inside WebGL is listed apart.

import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [outDir = 'dist', land = 'village', quality = 'low', rounds = '3', lines = '0'] = process.argv.slice(2);
const server = await preview({ build: { outDir }, preview: { port: Number(process.env.E2E_PORT) || 4194, strictPort: false }, logLevel: 'silent' }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch(), runs = [], totals = new Map(), selfs = new Map();

/** Runs in the page first: end of the first frame that draws, longest stretches without a breath, time inside WebGL */
function watch() {
  const W = (window.watched = { first: 0, gl: 0, programs: 0, halts: [] }), raf = requestAnimationFrame, P = WebGL2RenderingContext.prototype; let draws = 0;
  for (const name of Object.getOwnPropertyNames(P)) {
    const d = Object.getOwnPropertyDescriptor(P, name); if (typeof d.value !== 'function') continue;
    P[name] = function WebGL(...a) { const t = performance.now(); if (name === 'linkProgram') W.programs++; if (name.startsWith('draw')) draws++; try { return d.value.apply(this, a); } finally { if (!W.first) W.gl += performance.now() - t; } };
  }
  new PerformanceObserver((l) => { for (const e of l.getEntries()) W.halts.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] });
  window.requestAnimationFrame = (f) => raf((now) => { const n = draws; f(now); if (!W.first && draws > n + 5) { W.first = performance.now(); W.compiled = W.programs; } });
}
for (let round = 0; round < Number(rounds); round++) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } }), cdp = await page.context().newCDPSession(page);
  page.on('pageerror', (e) => console.error(String(e)));
  await page.addInitScript(watch); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  let from = 0;
  await page.goto(land === 'menu' ? `${url}play/?lang=de&quality=${quality}` : `${url}play/?land=${land}&seed=1&lang=de&quality=${quality}`);
  if (land === 'menu') {
    await page.waitForTimeout(8000); await page.locator('[data-test=play]').click(); await page.waitForTimeout(1000);
    from = await page.evaluate(() => { const t = performance.now(); document.querySelector('[data-test=begin]').click(); return t; });
  }
  await page.waitForFunction(() => window.game?.sim.tick > 1 && window.game.world.renderer.info.render.frame > 12, null, { timeout: 90_000, polling: 50 });
  const { profile } = await cdp.send('Profiler.stop'), w = await page.evaluate(() => window.watched);
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), own = new Map(), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  profile.samples.forEach((id, i) => own.set(id, (own.get(id) ?? 0) + profile.timeDeltas[i] / 1000));
  const nameOf = (n) => { const { functionName: f, url: u, lineNumber: l } = n.callFrame; return f === 'WebGL' ? 'WebGL' : `${f || '(anonymous)'} ${u.split('/').pop()}:${l + 1}`; };
  const isEngine = (n) => n.callFrame.functionName === 'Engine';
  let engine = 0;
  for (const [id, ms] of own) {
    const seen = new Set(); let inEngine = false;
    for (let at = id; at !== undefined; at = parent.get(at)) { const n = byId.get(at), k = nameOf(n); if (isEngine(n)) inEngine = true; if (!seen.has(k)) { seen.add(k); totals.set(k, (totals.get(k) ?? 0) + ms); } }
    if (inEngine) engine += ms;
    const k = nameOf(byId.get(id)); selfs.set(k, (selfs.get(k) ?? 0) + ms);
  }
  const halts = w.halts.filter(([at]) => at < w.first && at >= from - 50).map(([, ms]) => ms).sort((x, y) => y - x);
  runs.push({ engine, first: w.first - from, gl: w.gl, halt: halts[0] ?? 0, halts: halts.slice(0, 6), programs: w.compiled, later: w.programs });
  await page.close();
}
const mid = (k) => Math.round(runs.map((r) => r[k]).sort((a, b) => a - b)[runs.length >> 1]);
console.log(`${land} ${quality}: first picture ${mid('first')} ms ${land === 'menu' ? 'after the tap' : 'after opening the page'}, longest halt ${mid('halt')} ms (${runs[0].halts.join(' ')}), inside WebGL ${mid('gl')} ms, programs ${mid('programs')}, later ${mid('later') - mid('programs')} more`);
const top = (m) => [...m].filter(([k]) => !/^\((root|program|idle)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, Number(lines)).map(([k, ms]) => `${(ms / rounds).toFixed(0).padStart(6)}  ${k}`);
const a = top(totals), b = top(selfs); if (a.length) console.log('\n total                                                          own');
a.forEach((x, i) => console.log(x.padEnd(62), b[i] ?? ''));
await browser.close(); await server.close(); process.exit(0);
