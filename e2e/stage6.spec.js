// Stage 6: every land of the campaign opens, nothing breaks, nobody reads a raw key; winning leads on; saving and loading.
import { expect, test } from '@playwright/test';

const LANDS = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'];
const RAW = /(^|[\s(])(ui|msg|menu|goal|quest|town|who|err|hud|l\d|end)\.[a-z][\w.]*/m;
const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|Vue/i.test(m.text())) errors.push(m.text().slice(0, 300)); }); return errors; };
const running = (page, land) => page.waitForFunction((l) => window.game?.sim.land === l && window.game.sim.tick > 3, land, { timeout: 90_000 });

for (const [i, land] of LANDS.entries()) {
  test(`land ${i + 1}, ${land}: opening, quest book, a while of play`, async ({ page }, info) => {
    test.setTimeout(180_000); // the pictures are drawn in software, often beside other work
    const errors = watch(page), lang = (i + (info.project.name === 'mobile' ? 1 : 0)) % 2 ? 'en' : 'de';
    await page.goto(`/?land=${land}&story=1&lang=${lang}&quality=low`);
    await running(page, land);
    // the greeting stands beside the game: nothing lies over the world, and the hand is free
    await expect(id(page, 'dialogue')).toBeVisible(); await expect(id(page, 'scene')).toHaveCount(0);
    expect(await page.locator('body').innerText()).not.toMatch(RAW);
    await id(page, 'scene-skip').click();
    await id(page, 'quests').click();
    // the first land begins with the lessons for the view, which the book lets one leave out, and on a phone the card that lies over it; its aim comes with the call home
    if (land === 'beach') { await expect(id(page, 'quest-t01')).toBeVisible(); await id(page, info.project.name === 'mobile' ? 'scene-skip' : 'skip-t01').click(); }
    await expect(id(page, land === 'beach' ? 'quest-t1' : 'quest-goal')).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(RAW);
    // Two minutes of the land in one go, with everything that is drawn for it
    await page.evaluate(() => { const g = window.game; for (let k = 0; k < 1200; k++) g.step(); });
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.game.sim.tick)).toBeGreaterThan(1200);
    expect(errors).toEqual([]);
  });
}

test('a land that is won leads to the next one; the game is saved and comes back', async ({ page }) => {
  test.setTimeout(240_000); // loads four times
  const errors = watch(page);
  await page.goto('/?land=beach&story=1&lang=de&quality=low');
  await running(page, 'beach');
  await id(page, 'scene-skip').click();
  await page.evaluate(() => {
    const { sim } = window.game;
    sim.gods[0].tribute = 4321;
    sim.step = function () { delete this.step; this.step(); this.sys.goals.result = 'won'; this.emit('landWon', { god: 0, way: 'good' }); };
  });
  await id(page, 'next-land').click({ timeout: 60_000 });
  await running(page, 'cove');
  expect(await page.evaluate(() => window.game.sim.gods[0].tribute)).toBeGreaterThanOrEqual(4321);
  await id(page, 'scene-skip').click();
  await id(page, 'pause').click();
  await id(page, 'save').click();
  await id(page, 'slot-1').click();
  await id(page, 'slots-close').click();
  const tick = await page.evaluate(() => window.game.sim.tick);
  await page.reload();
  await page.goto('/?lang=de');
  await id(page, 'load').click();
  await id(page, 'slot-1').click();
  await running(page, 'cove');
  expect(await page.evaluate(() => window.game.sim.tick)).toBeGreaterThanOrEqual(tick);
  expect(errors).toEqual([]);
});
