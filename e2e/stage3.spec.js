// Stage 3: tribute buys a building in the shop, and it is placed with the controls of the player, mouse or finger.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const sites = (page, type) => page.evaluate((t) => [...window.game.sim.all('building')].filter((b) => b.type === t).length, type);

test('tribute: buy the tavern and place it', async ({ page, isMobile }) => {
  test.setTimeout(240_000); // many clicks, and every one waits for slow frames
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  if (!isMobile) await page.setViewportSize({ width: 960, height: 600 }); // software WebGL: fewer pixels, quicker frames
  await page.goto('/?land=village&story=1&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  if (await id(page, 'scene-skip').isVisible()) await id(page, 'scene-skip').click();
  await page.evaluate(() => { const g = window.game.sim.gods[0]; g.tribute = 35_000; });
  await id(page, 'stat-tribute').click();
  // The shop stays inside the picture, its wares are large enough for a finger
  const box = await id(page, 'shop').boundingBox(), { width, height } = page.viewportSize();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  const ware = id(page, 'ware-tavern');
  for (const tab of await page.locator('[data-test="shop"] [role="tab"]').all()) { if (await ware.count()) break; await tab.click(); }
  expect((await ware.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await ware.click();
  await id(page, 'offer-buy').click();
  await page.waitForFunction(() => window.game.sim.gods[0].unlocked.includes('tavern'));
  expect(await page.evaluate(() => window.game.sim.gods[0].tribute)).toBeLessThan(10_000);
  if (await id(page, 'shop-close').isVisible()) await id(page, 'shop-close').click();

  await id(page, 'build-open').click();
  const tile = id(page, 'build-tavern');
  for (const tab of await page.locator('.build [role="tab"]').all()) { if (await tile.count()) break; await tab.click(); }
  await tile.click();
  await expect(id(page, 'toolbar')).toBeVisible();
  // Look for a free place as a player does: touch the ground until the outline is content
  let built = false;
  for (const [fx, fy] of [[0.5, 0.5], [0.25, 0.4], [0.75, 0.4], [0.3, 0.3], [0.7, 0.3], [0.5, 0.25], [0.15, 0.5], [0.85, 0.5], [0.5, 0.65]]) {
    const at = { x: width * fx, y: height * fy };
    if (isMobile) await page.touchscreen.tap(at.x, at.y); else { await page.mouse.move(at.x, at.y); await page.waitForTimeout(400); await page.mouse.click(at.x, at.y); }
    await page.waitForTimeout(700);
    if (await id(page, 'tool-confirm').isVisible() && await id(page, 'tool-confirm').isEnabled()) { await id(page, 'tool-confirm').click(); await page.waitForTimeout(500); }
    if ((built = (await sites(page, 'tavern')) > 0)) break;
  }
  expect(built).toBe(true);
  expect(errors).toEqual([]);
});
