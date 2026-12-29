// What each part of the finish takes, and whether the shade is quiet while the camera moves: node scripts/look/finish-cost.mjs [quality] [width x height]. Needs a build.
// Without a graphics card the times are only a hint: they compare the parts with each other and with the picture itself.
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [quality = 'medium', size = '960x600'] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const server = await preview({ preview: { port: Number(process.env.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.error(String(e)));
await page.goto(`${server.resolvedUrls.local[0]}play/?land=village&seed=1&quality=${quality}`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 60_000 });
await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {});
console.log(JSON.stringify(await page.evaluate(() => {
  const g = window.game, w = g.world, f = w.finish, r = w.renderer, gl = r.getContext(), px = new Uint8Array(4), end = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  cancelAnimationFrame(g.raf); g.loop = () => {}; g.rig.lookAt(250, 296, { dist: 70, instant: true }); g.rig.update(0); for (let i = 0; i < 3; i++) w.frame(0.5, 1); end();
  const time = (fn, n = 5) => { const all = []; for (let i = 0; i < n; i++) { const t = performance.now(); fn(); end(); all.push(performance.now() - t); } return +all.sort((a, b) => a - b)[n >> 1].toFixed(1); };
  const scene = () => { r.setRenderTarget(f.main); r.render(w.scene, w.camera); }, ms = { scene: time(scene) };
  if (f.near) ms.shade = time(() => { f.pass(f.prepare, f.near); f.pass(f.shade, f.raw); f.pass(f.smooth, f.soft); });
  if (f.g) ms.glow = time(() => { f.pass(f.bright, f.small); f.pass(f.across, f.g[0]); f.pass(f.along, f.g[1]); });
  ms.last = time(() => f.pass(f.last, null)); ms.paint = time(() => f.cube.paint(f.light));
  // How much the picture trembles while the camera glides: difference of a frame to the middle of its neighbours, with and without shade
  const c = w.camera, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, x = c.position.x, shots = () => [-1, 0, 1].map((k) => { c.position.x = x + k * 0.04; c.updateMatrixWorld(); f.render(c, w); const d = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; });
  const quake = () => { const [a, b, d] = shots(); let sum = 0, big = 0; for (let i = 1; i < a.length; i += 4) { const q = Math.abs(b[i] - (a[i] + d[i]) / 2); sum += q; if (q > 24) big++; } return { mean: +(sum / (W * H)).toFixed(3), strong: +((100 * big) / (W * H)).toFixed(3) }; };
  const trembles = { all: quake() }; delete f.last.defines.SHADE; f.last.needsUpdate = true; trembles.withoutShade = quake();
  const { __webglTexture: t } = r.properties.get(w.scene.environment); w.scene.environment = null; scene(); ms.sceneWithoutSurroundings = time(scene);
  return { ms, trembles, cube: !!t, error: gl.getError() };
}), null, 1));
await browser.close(); await server.close(); process.exit(0);
