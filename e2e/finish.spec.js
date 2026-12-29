// The finish of the picture on a real graphics driver: on where it belongs, off on low, and the picture is neither black nor broken.
import { expect, test } from '@playwright/test';

const open = async (page, query) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  await page.goto(`/play/?land=village&seed=1&${query}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.game?.world.renderer.info.render.frame > 2, null, { timeout: 80_000 });
  return errors;
};
/** Mean and spread of the brightness of the picture, drawn and read in one go; and the errors of the driver */
const look = (page) => page.evaluate(() => {
  const g = window.game; cancelAnimationFrame(g.raf); g.loop = () => {}; g.world.frame(0.1, 1);
  const gl = g.world.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
  let sum = 0, sq = 0; for (let i = 1; i < d.length; i += 4) { sum += d[i]; sq += d[i] * d[i]; }
  const n = w * h, mean = sum / n; return { mean, spread: Math.sqrt(sq / n - mean * mean), error: gl.getError(), finish: !!g.world.finish };
});

test('low draws straight to the screen', async ({ page }) => {
  const errors = await open(page, 'quality=low&finish=shade,around,glow,tone'), seen = await look(page);
  expect(seen).toMatchObject({ finish: false, error: 0 }); expect(seen.mean).toBeGreaterThan(40); expect(errors).toEqual([]);
});
test('medium has the finish, and the picture is whole', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'one device is enough for the driver');
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 480, height: 300 });
  const errors = await open(page, 'quality=medium'), seen = await look(page);
  expect(seen).toMatchObject({ finish: true, error: 0 }); expect(seen.mean).toBeGreaterThan(40); expect(seen.spread).toBeGreaterThan(8); expect(errors).toEqual([]);
});
