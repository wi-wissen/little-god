// Start screen: nothing scrolls sideways, windows put the menu away, the way to the world editor and back, the menu before the game.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const wide = (page) => page.evaluate(() => Math.max(...[document.documentElement, ...document.querySelectorAll('.title, .title-box, .modal')].map((e) => e.scrollWidth - e.clientWidth)));

test('fits every phone, with every window', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?lang=de');
    await expect(id(page, 'play')).toBeVisible();
    await expect(id(page, 'build-worlds')).toBeHidden();
    expect(await wide(page), `menu ${width}`).toBe(0);
    for (const entry of ['play', 'free-play', 'settings', 'about', 'load']) {
      await page.goto('/?lang=de');
      await id(page, entry).click();
      expect(await wide(page), `${entry} ${width}`).toBe(0);
    }
  }
});

test('a window stands alone, Escape brings menu and keyboard back; world editor and back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the editor needs a tablet or more');
  const lost = [];
  page.on('response', (r) => { if (r.status() >= 400) lost.push(r.url()); });
  await page.goto('/spielen/');
  await id(page, 'settings').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('dialog')).toBeVisible();
  await expect(id(page, 'play')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(id(page, 'play')).toBeVisible();
  await expect(id(page, 'settings')).toBeFocused();
  // the address goes with the language, and the editor is the same page
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/play\/$/);
  await page.getByRole('button', { name: 'Deutsch' }).click();
  await expect(page).toHaveURL(/\/spielen\/$/);
  await expect(id(page, 'build-worlds')).toHaveText('Welten bauen');
  await id(page, 'build-worlds').click();
  await expect(id(page, 'ed-start')).toBeVisible({ timeout: 60_000 });
  await expect(page).toHaveURL(/\/spielen\/\?editor=1/);
  await id(page, 'ed-to-game').click();
  await expect(id(page, 'play')).toHaveText('Spielen');
  await expect(page).toHaveURL(/\/spielen\//);
  expect(lost).toEqual([]);
});

test('the menu stands while the game is still on its way, "Play" waits for it', async ({ page }) => {
  let free = () => {};
  const held = new Promise((done) => { free = done; });
  await page.route(/assets\/play-.*\.js/, async (route) => { await held; await route.continue(); });
  await page.goto('/?lang=de');
  await id(page, 'play').click(); await id(page, 'begin').click();
  await expect(page.locator('.loading')).toBeVisible();
  free();
  await page.waitForFunction(() => window.game?.sim.tick > 2, null, { timeout: 90_000 });
});
