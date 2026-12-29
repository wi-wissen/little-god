import { test, expect } from '@playwright/test';

test('title in both languages, then the first land is shown and time runs', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?lang=de');
  await expect(page.locator('[data-test=play]')).toHaveText('Spielen');
  await expect(page.getByRole('heading', { level: 1, name: 'Little God' })).toHaveCount(1);
  expect(await page.locator('h1 img').evaluate((i) => i.decode().then(() => i.naturalWidth > 0 && i.clientWidth > 150))).toBe(true);
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('[data-test=play]')).toHaveText('Play');
  await page.locator('[data-test=play]').click();
  await page.locator('[data-test=begin]').click();
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  const calls = await page.evaluate(() => window.game.world.renderer.info.render.calls);
  expect(calls).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});
