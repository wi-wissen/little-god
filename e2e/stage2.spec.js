// Stage 2: start of the story, town and creature in the browser.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();

test('play: choose a creature, land 1 begins, the advisors speak', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.goto('/?lang=de');
  await id(page, 'play').click();
  await page.screenshot({ path: `shots/story-choice-${info.project.name}.png` });
  await id(page, 'begin').click();
  await page.waitForFunction(() => window.game?.sim.tick > 20, null, { timeout: 90_000 });
  expect(await page.evaluate(() => [...window.game.sim.all('person')].length)).toBeGreaterThan(9);
  await expect(id(page, 'dialogue')).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: `shots/story-start-${info.project.name}.png` });
  expect(errors).toEqual([]);
});

test('the creature is praised by slow strokes and the lesson counts', async ({ page }) => {
  await page.goto('/?land=village&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  const lean = await page.evaluate(async () => {
    const { sim } = window.game, [c] = sim.all('creature');
    for (let i = 0; i < 400 && !c.act; i++) sim.step();
    const deed = c.act;
    for (let i = 0; i < 30; i++) { sim.command({ type: 'stroke', god: 0, amount: 30 }); sim.step(); }
    return c.lean[deed];
  });
  expect(lean).toBeGreaterThan(0);
});
