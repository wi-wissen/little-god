// Stage 5: the army is led by tapping, on desktop and phone.
import { expect, test } from '@playwright/test';

test('choose a platoon and send it by a tap on the ground', async ({ page }, info) => {
  test.setTimeout(180_000); // opening the arena alone may take 90 s without a graphics card
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.goto('/?land=arena&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  // The archers stand west of the town; look at them from above
  const id = await page.evaluate(() => { const g = window.game, q = [...g.sim.all('platoon')].find((e) => e.god === 0 && e.arm === 'bow'); g.rig.lookAt(q.x / 1000 + 12, q.z / 1000 - 12, { dist: 60, instant: true }); g.select(q.id); return q.id; });
  await expect(page.locator('[data-test="troops"]')).toBeVisible();
  const { width, height } = page.viewportSize(), at = [width / 2, height * 0.4];
  if (info.project.name === 'mobile') await page.touchscreen.tap(...at); else await page.mouse.click(...at);
  await page.waitForFunction((i) => ['move', 'attack'].includes(window.game.sim.get(i).order), id, { timeout: 30_000 });
  const far = await page.evaluate((i) => { const q = window.game.sim.get(i); return Math.hypot(q.to[0] - q.x, q.to[1] - q.z); }, id);
  expect(far).toBeGreaterThan(2000);
  expect(errors).toEqual([]);
});

test('free play: a land by chance with a rival god begins and nothing breaks', async ({ page }) => {
  test.setTimeout(240_000); // begins, saves and wins; without a graphics card that takes a while
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?lang=en');
  const id = (name) => page.locator(`[data-test="${name}"]`).first();
  await id('free-play').click();
  // The form stays inside the picture
  const box = await id('free').boundingBox(), { width } = page.viewportSize();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  await expect(id('free-people').locator('option')).toHaveCount(5);
  await id('free-people').selectOption('kambara');
  await id('free-people-0').selectOption('kambara');
  await id('free-mind-0').selectOption('splendid');
  await expect(id('free-people-0')).toHaveValue('kambara');
  await id('free-size-small').click();
  await id('free-seed').fill('7');
  await id('free-next').click();
  await id('begin').click();
  await page.waitForFunction(() => window.game?.sim.land === 'skirmish' && window.game.sim.tick > 10, null, { timeout: 90_000 });
  expect(await page.evaluate(() => window.game.sim.gods.map((g) => g.people))).toEqual(['kambara', 'kambara']);
  const gods = await page.evaluate(() => { const { sim } = window.game; for (let i = 0; i < 600; i++) sim.step(); return sim.gods.filter((g) => [...sim.all('person')].some((p) => sim.get(p.town)?.god === g.id)).length; });
  expect(gods).toBeGreaterThan(1);
  // It begins at the own town, and the book says who the other god is and what is sensible
  expect(await page.evaluate(() => { const { rig, sim } = window.game, t = [...sim.all('town')].find((e) => e.god === 0); return Math.hypot(rig.x - t.x / 1000, rig.z - t.z / 1000); })).toBeLessThan(60);
  await id('quests').click();
  await expect(id('rival-1')).toContainText(/god of Dawnmead/);
  await expect(id('advice')).toContainText(/Our advice/);
  await id('quests').click();
  // The game can be saved: what the menu has handed over is plain data
  expect(await page.evaluate(() => { try { return structuredClone(window.game.sim.options).rivals.length; } catch (e) { return String(e); } })).toBe(1);
  await id('pause').click();
  await id('save').click();
  await id('slot-1').click();
  await expect(id('slot-1')).toContainText(/Day/, { timeout: 30_000 });
  await id('slots-close').click();
  if (await id('resume').isVisible()) await id('resume').click();
  // Winning free play leads nowhere: the campaign and its automatic save stay as they are
  await page.evaluate(() => { const { sim } = window.game; sim.step = function () { delete this.step; this.step(); this.sys.goals.result = 'won'; this.emit('landWon', { god: 0, way: 'good' }); }; });
  await expect(id('land-won')).toBeVisible({ timeout: 60_000 });
  await expect(id('next-land')).toHaveCount(0);
  await id('end-stay').click();
  await id('pause').click();
  await expect(id('resume')).toBeVisible();
  await expect(id('pause-next')).toHaveCount(0);
  expect(errors).toEqual([]);
});
