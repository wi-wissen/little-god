// What a land costs in the picture: triangles, draw calls, memory of geometries and textures, time of a frame. node scripts/look/land-cost.mjs [lands, by commas] [qualities] [size]
// OUT_DIR: folder of another build, to compare two states. Without a graphics card the times are only a hint.
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [lands = 'fjell,cove', qualities = 'low,medium,high', size = '640x400'] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const server = await preview({ build: { outDir: process.env.OUT_DIR || 'dist' }, preview: { port: Number(process.env.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), browser = await chromium.launch();
for (const land of lands.split(',')) for (const quality of qualities.split(',')) {
  const page = await browser.newPage({ viewport: { width, height } }); page.on('pageerror', (e) => console.error(String(e)));
  await page.goto(`${server.resolvedUrls.local[0]}play/?land=${land}&seed=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => window.game?.sim.tick > 1, null, { timeout: 90_000 });
  const line = await page.evaluate(async (land) => {
    const g = window.game, w = g.world, r = w.renderer, gl = r.getContext(), px = new Uint8Array(4), S = new g.sim.constructor({ land, seed: 1, options: { story: 1 } });
    cancelAnimationFrame(g.raf); g.loop = () => {}; S.step(); g.sim = S; w.setSim(S); r.info.autoReset = false;
    const home = [...S.all('town')][0] ?? { x: 256000, z: 256000 }, out = [];
    for (const dist of [30, 120, 300]) {
      Object.assign(g.rig, { yaw: 0.4, pitch: 0.5 }); g.rig.lookAt(home.x / 1000, home.z / 1000, { dist, instant: true }); g.rig.update(0);
      for (let i = 0; i < 24; i++) { w.lay(0.4, 1); if (i % 8 === 0) await new Promise((d) => setTimeout(d, 30)); }
      const ms = []; for (let i = 0; i < 5; i++) { r.info.reset(); const t = performance.now(); w.frame(0.1, 1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); }
      out.push(`${dist} m: ${(r.info.render.triangles / 1000).toFixed(0)}k tri, ${r.info.render.calls} calls, ${ms.sort((a, b) => a - b)[2].toFixed(0)} ms`);
    }
    return `${out.join(' · ')} · ${r.info.memory.geometries} geometries, ${r.info.memory.textures} textures`;
  }, land);
  console.log(`${land.padEnd(10)}${quality.padEnd(7)} ${line}`); await page.close();
}
await browser.close(); await server.close(); process.exit(0);
