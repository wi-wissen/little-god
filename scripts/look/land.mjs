// A land of the campaign as it is formed, from several heights: node scripts/look/land.mjs <out folder> <land> <views, by commas> [sides] [quality] [size] [time]
// ROAD=1: with a road from the first town out into the land, straight pieces as a player draws them.
// RUN=15: after so many minutes of the game, for trampled paths.
// view: name/x/z/distance/yaw/pitch, metres and radians; distance 0: standing there as tall as a person, looking level towards yaw (0 south, π north). OUT_DIR: folder of another build, to compare two states. About a minute for eight pictures without a graphics card.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [out, land, views, sides = 'good,evil', quality = 'medium', size = '640x400', time = '0.3'] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
mkdirSync(out, { recursive: true });
const server = await preview({ build: { outDir: process.env.OUT_DIR || 'dist' }, preview: { port: Number(process.env.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.goto(`${server.resolvedUrls.local[0]}play/?land=${land}&seed=1&lang=de&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
await page.waitForFunction(() => window.game?.sim.tick > 1, null, { timeout: 90_000 });
await page.addStyleTag({ content: '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
await page.waitForLoadState('networkidle', { timeout: 40_000 }).catch(() => {});
await page.evaluate(({ land, time, road, run }) => {
  const g = window.game; cancelAnimationFrame(g.raf); g.loop = () => {}; g.hud.paused = true;
  const S = new g.sim.constructor({ land, seed: 1, options: { story: 1 } }); for (let i = 0; i < 40 + run * 600; i++) S.step();
  if (road) { const t = [...S.all('town')][0], M = 1000, c = S.cache.nav; for (const way of [[[-10, -30], [-22, -44], [-20, -64], [-36, -82], [-34, -104], [-52, -124]], [[11, 2], [26, -6], [44, -2], [60, 12], [78, 16]]]) { const P = way.map(([a, b]) => [t.x + a * M, t.z + b * M]); S.gods[0].god = 1; for (let i = 0; i + 1 < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], n = 200; for (let k = 0; k <= n; k++) for (let a = -1.5; a <= 1.5; a += 0.5) for (let b = -1.5; b <= 1.5; b += 0.5) if (a * a + b * b <= 2.3) { const q = Math.floor((z0 + ((z1 - z0) * k) / n) / M + b) * 512 + Math.floor((x0 + ((x1 - x0) * k) / n) / M + a); S.cache.nav.road[q] = 1; } } } S.cache.nav.roadVersion++; }
  S.tick += (((Math.round(time * 4800) - S.tick) % 4800) + 4800) % 4800; g.sim = S;
}, { land, time: Number(time), road: !!process.env.ROAD, run: Number(process.env.RUN ?? 0) });
for (const side of sides.split(',')) for (const v of views.split(',')) {
  const [name, x, z, dist, yaw = '0.4', pitch = '0.5'] = v.split('/');
  await page.evaluate(async ({ x, z, dist, yaw, pitch, align }) => {
    const g = window.game, S = g.sim; for (const god of S.gods) god.alignment = align;
    Object.assign(S.sys.weather, { kind: 'clear', strength: 0, top: 0, since: 0, until: 1e9, wind: { dir: 700, speed: 3000 } });
    if (g.side !== align) { g.side = align; g.world.setSim(S); g.world.align.update(S, 0, true); }
    Object.assign(g.rig, { yaw, pitch }); g.rig.lookAt(x, z, { dist: dist || 30, instant: true }); g.rig.update(0);
    const stand = () => { if (dist) return; const c = g.world.camera, y = Math.max(0, S.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000) + 1.7; c.position.set(x, y, z); c.lookAt(x + Math.sin(yaw) * 50, y - 0.5, z + Math.cos(yaw) * 50); c.updateMatrixWorld(); }; stand();
    for (let i = 0; i < 90; i++) { g.world.lay(0.4, 1); if (i % 5 === 0) await new Promise((d) => setTimeout(d, 60)); }
    for (let i = 0; i < 2; i++) { await new Promise((d) => requestAnimationFrame(d)); stand(); g.world.frame(0.4, 1); }
  }, { x: +x, z: +z, dist: +dist, yaw: +yaw, pitch: +pitch, align: side === 'good' ? 800 : -1000 });
  await page.screenshot({ path: join(out, `${land}-${name}-${side}.png`), timeout: 90_000 });
}
await browser.close(); await server.close(); process.exit(0);
