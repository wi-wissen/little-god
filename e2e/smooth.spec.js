// The picture fits itself to the machine, the numbers can be seen, and the controls stay where they are.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`);
const begun = (page) => page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 120_000 });

test('without a graphics card the world is drawn with fewer pixels by itself', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/?land=beach&lang=en'); await begun(page);
  const wide = () => page.evaluate(() => window.game.canvas.width), first = await wide();
  expect(await page.evaluate(() => window.game.world.quality)).toMatchObject({ tier: 'low', auto: true });
  await expect.poll(() => page.evaluate(() => window.game.pace.scale), { timeout: 150_000 }).toBeLessThan(1);
  expect(await wide()).toBeLessThan(first);
});

test('settings beside the pause, the view for developers, another level of graphics at once', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones reach the settings through the pause');
  test.setTimeout(300_000);
  await page.goto('/?land=beach&lang=en'); await begun(page);
  await page.keyboard.press('F3'); await expect(id(page, 'dev-view')).toContainText('Frames per second');
  await page.keyboard.press('F3'); await expect(id(page, 'dev-view')).toHaveCount(0);
  await id(page, 'settings-open').click(); expect(await page.evaluate(() => window.game.hud.paused)).toBe(true);
  await id(page, 'settings-close').click(); expect(await page.evaluate(() => window.game.hud.paused)).toBe(false);
  await page.evaluate(() => window.game.rig.lookAt(230, 310, { dist: 33, instant: true }));
  const tick = await page.evaluate(() => window.game.sim.tick);
  await id(page, 'settings-open').click(); await expect(id(page, 'quality-now')).toHaveCount(0);
  await id(page, 'quality-medium').click(); await id(page, 'quality-now').click();
  await page.waitForFunction(() => window.game?.world.quality.tier === 'medium', null, { timeout: 180_000 });
  const now = await page.evaluate(() => ({ tick: window.game.sim.tick, x: Math.round(window.game.rig.x), dist: Math.round(window.game.rig.dist) }));
  expect(now.tick).toBeGreaterThanOrEqual(tick); expect(now).toMatchObject({ x: 230, dist: 33 });
});

test('a card moves no control', async ({ page, isMobile }) => {
  test.skip(isMobile, 'on phones the card takes the lower half');
  test.setTimeout(180_000);
  await page.goto('/?land=beach&story=1&lang=en&quality=low'); await begun(page);
  const places = () => page.evaluate(() => Object.fromEntries(['.strip', '[data-test="pause"]', '.gear', '.dial', '.gable', '.miracle-button'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, [r.left, r.top].map(Math.round)]; })));
  await expect(id(page, 'scene')).toHaveCount(0, { timeout: 5000 }).catch(() => page.keyboard.press('Escape'));
  for (const [width, height] of [[1440, 810], [1280, 720], [1024, 768], [700, 900]]) {
    await page.setViewportSize({ width, height }); const before = await places();
    await page.evaluate(() => { window.game.hud.selected = window.game.hud.creature.id; }); await expect(page.locator('.card')).toBeVisible();
    expect(await places(), `${width}`).toEqual(before);
    const [card, button] = await page.evaluate(() => ['.card', '.miracle-button'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right }; }));
    expect(card.r, `${width}`).toBeLessThanOrEqual(button.l);
    await page.evaluate(() => { window.game.hud.selected = 0; }); await expect(page.locator('.card')).toHaveCount(0);
  }
});

test('the settings lie in the upper right corner, in one line with stores, pause and tasks', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones reach the settings through the pause');
  test.setTimeout(180_000);
  await page.goto('/?land=village&lang=en&quality=low'); await begun(page);
  for (const [width, height] of [[1600, 900], [1280, 720], [1024, 768], [800, 700]]) {
    await page.setViewportSize({ width, height });
    const r = await page.evaluate(() => Object.fromEntries(['.strip .chip', '[data-test="pause"]', '.speed', '.gear'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [s, { t: b.top, b: b.bottom, r: b.right }]; })));
    for (const [name, b] of Object.entries(r)) { expect.soft(Math.abs(b.t - r['.gear'].t), `${width} ${name} top`).toBeLessThanOrEqual(1); expect.soft(Math.abs(b.b - r['.gear'].b), `${width} ${name} bottom`).toBeLessThanOrEqual(1); }
    expect.soft(width - r['.gear'].r, `${width}`).toBeLessThanOrEqual(20);
  }
});
