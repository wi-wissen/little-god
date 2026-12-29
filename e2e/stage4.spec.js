// Stage 4: a miracle is chosen by drawing its sign with mouse or finger, then cast on the land.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();

/** Draws like a hand: many small steps. */
async function draw(page, way, touch) {
  if (!touch) {
    await page.mouse.move(way[0].x, way[0].y);
    await page.mouse.down();
    for (const p of way.filter((_, i) => i % 3 === 0 || i === way.length - 1)) await page.mouse.move(p.x, p.y);
    return page.mouse.up();
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [way[0]] });
  for (const p of way) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] });
  return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

for (const [letter, key] of [['W', 'water'], ['V', 'overgrowth']]) test(`the ${letter} calls ${key}, a tap casts it`, async ({ page, isMobile }) => {
  test.setTimeout(180_000); // loading alone may take 90 s in software WebGL
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  if (!isMobile) await page.setViewportSize({ width: 960, height: 600 }); // software WebGL: fewer pixels, quicker frames
  await page.goto('/?land=village&lang=en&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  await page.evaluate((name) => { const g = window.game.sim.gods[0]; g.mana = 20_000; for (const i of ['hand.signs', name]) if (!g.unlocked.includes(i)) g.unlocked.push(i); }, key);
  await id(page, 'miracles-open').click();
  await id(page, 'sign').click();
  await expect(page.locator('.sign-pad')).toBeVisible();
  const { width, height } = page.viewportSize(), size = Math.min(width, height) * 0.4, x0 = (width - size) / 2, y0 = height * 0.35;
  const way = key === 'overgrowth' ? Array.from({ length: 37 }, (_, i) => ({
    x: x0 + size * i / 36, y: y0 + size * 0.8 * (1 - Math.abs(i / 18 - 1)),
  })) : Array.from({ length: 41 }, (_, i) => {
    const t = i / 20, k = t < 1 ? 0 : 1, a = Math.PI * (t - k), left = k === 0, top = (left ? a < Math.PI / 2 : a >= Math.PI / 2) ? 0 : 0.1;
    return { x: x0 + (size * (k + (1 - Math.cos(a)) / 2)) / 2, y: y0 + size * 0.7 * (top + (1 - top) * Math.sin(a)) };
  });
  await draw(page, way, isMobile);
  await page.waitForFunction((name) => window.game.hud.god.miracle === name, key);
  const mana = await page.evaluate(() => window.game.sim.gods[0].mana);
  const at = { x: width / 2, y: height * 0.5 };
  if (isMobile) await page.touchscreen.tap(at.x, at.y); else { await page.mouse.move(at.x, at.y); await page.waitForTimeout(400); await page.mouse.click(at.x, at.y); }
  await page.waitForFunction((m) => window.game.sim.gods[0].mana < m || window.game.hud.god.miracle === '', mana);
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
