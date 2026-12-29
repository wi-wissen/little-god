// Only watching: the interface fades, every input brings it back at once, the first touch presses nothing, and it can be switched off.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first(), ui = (page) => page.locator('.ui');
const seen = (page, name) => id(page, name).evaluate((e) => { let o = 1; for (let n = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; });
test.use({ storageState: { cookies: [], origins: [] } });
/** With a key before it: the pictures drawn in software are so slow that the interface may have faded again */
const press = async (page, isMobile, name) => { await page.keyboard.press('Shift'); await (isMobile ? id(page, name).tap() : id(page, name).click()); };
const until = (page, isMobile, name, seen) => expect(async () => { if (!(await seen())) await press(page, isMobile, name); await page.waitForTimeout(500); expect(await seen()).toBe(true); }).toPass({ timeout: 60_000 });
const sheet = (page, there) => async () => ((await page.locator('.build-sheet').count()) > 0) === there;
/** A finger or a button of the mouse right on it, without the hand having moved before */
const poke = (page, name) => id(page, name).evaluate((e) => {
  const { x, y, width, height } = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 9, clientX: x + width / 2, clientY: y + height / 2 };
  e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.dispatchEvent(new MouseEvent('click', o));
});

test('fades while one watches, wakes, presses nothing by accident, can be switched off', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  if (!isMobile) await page.setViewportSize({ width: 900, height: 620 });
  await page.goto('/?land=city&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  // away, but still there for readers and keys
  await expect(ui(page)).toHaveClass(/quiet/, { timeout: 40_000 });
  for (const n of ['build-open', 'stat-food', 'day-dial', 'miracles-open', 'pause']) await expect.poll(() => seen(page, n), n).toBeLessThan(0.02);
  expect(await id(page, 'build-open').evaluate((e) => { const { display, visibility } = getComputedStyle(e); return display !== 'none' && visibility === 'visible' && !e.closest('[inert], [aria-hidden="true"]'); })).toBe(true);
  await page.screenshot({ path: info.outputPath('quiet.png') });
  // the first touch on a button only wakes, the next one presses
  await poke(page, 'build-open');
  await expect(ui(page)).not.toHaveClass(/quiet/, { timeout: 3000 });
  await expect(page.locator('.build-sheet')).toHaveCount(0);
  await expect.poll(() => seen(page, 'build-open')).toBe(1);
  expect(await id(page, 'build-open').evaluate((e) => Math.max(...getComputedStyle(e.closest('.build')).transitionDuration.split(',').map(parseFloat)))).toBeLessThanOrEqual(0.15);
  await until(page, isMobile, 'build-open', sheet(page, true));
  // while something is open nothing fades
  await page.waitForTimeout(10_000);
  await expect(ui(page)).not.toHaveClass(/quiet/);
  await until(page, isMobile, 'build-open', sheet(page, false));
  await expect(ui(page)).toHaveClass(/quiet/, { timeout: 40_000 });
  // hand or key
  if (isMobile) await page.touchscreen.tap(180, 400); else { await page.mouse.move(300, 300); await page.mouse.move(320, 310); }
  await expect(ui(page)).not.toHaveClass(/quiet/, { timeout: 3000 });
  await page.evaluate(() => { window.game.hud.selected = 0; }); // the finger may have chosen something
  await expect(ui(page)).toHaveClass(/quiet/, { timeout: 40_000 });
  await page.keyboard.press('Shift');
  await expect(ui(page)).not.toHaveClass(/quiet/, { timeout: 3000 });
  // who goes through the buttons with Tab keeps them in sight
  await expect(async () => { await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement.closest('.ui'))).toBe(true); }).toPass({ timeout: 30_000 });
  await page.waitForTimeout(12_000);
  await expect(ui(page)).not.toHaveClass(/quiet/);
  // switched off
  const there = (name) => async () => (await id(page, name).count()) > 0;
  await until(page, isMobile, 'pause', there('pause-settings')); await until(page, isMobile, 'pause-settings', there('quiet'));
  await id(page, 'quiet').evaluate((e) => e.click());
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.evaluate(() => { window.game.hud.paused = false; });
  await expect(page.locator('[role="dialog"], dialog[open]')).toHaveCount(0);
  await page.waitForTimeout(12_000);
  await expect(ui(page)).not.toHaveClass(/quiet/);
  expect(await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.endsWith('.quiet')).map(([, v]) => v))).toEqual(['0']);
  expect(errors).toEqual([]);
});
