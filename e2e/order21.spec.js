// Who comes along into the next land for tribute, what a town shows of its impress, a large meadow drawn with mouse or finger.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|Vue/i.test(m.text())) errors.push(m.text().slice(0, 300)); }); return errors; };
const running = (page, land) => page.waitForFunction((l) => window.game?.sim.land === l && window.game.sim.tick > 3, land, { timeout: 90_000 });
const heads = (page) => page.evaluate(() => { const { sim } = window.game, own = [...sim.all('town')].find((t) => t.god === 0); return [...sim.all('person')].filter((p) => p.town === own.id).length; });

test('two people come along for tribute and stand on the square of the next land', async ({ page }, info) => {
  test.setTimeout(240_000);
  const errors = watch(page);
  // What the next land has without them
  await page.goto('/?land=cove&story=1&lang=de&quality=low');
  await running(page, 'cove');
  const plain = await heads(page);
  await page.goto('/?land=beach&story=1&lang=de&quality=low');
  await running(page, 'beach');
  await id(page, 'scene-skip').click();
  await page.evaluate(() => {
    const { sim } = window.game;
    sim.gods[0].tribute = 20000;
    // Paid at once, or they would come on top while the window is open
    sim.sys.tribute.done[0] = ['unharmed', 'peaceful', 'people75', 'worshippers', 'decor', 'ring', 'extreme'];
    sim.step = function () { delete this.step; this.step(); this.sys.goals.result = 'won'; this.emit('landWon', { god: 0, way: 'good' }); };
  });
  await expect(id(page, 'company')).toBeVisible({ timeout: 60_000 });
  await id(page, 'company-more').click();
  await id(page, 'company-more').click();
  await expect(id(page, 'company-price')).toContainText('10.500');
  if (info.project.name === 'mobile') for (const name of ['company-more', 'company-less']) { const box = await id(page, name).boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); }
  await page.screenshot({ path: info.outputPath('company.png') });
  await id(page, 'next-land').click();
  await running(page, 'cove');
  // The next land may pay something at once, so what was brought along is asked for
  expect(await page.evaluate(() => window.game.sim.options.from.tribute)).toBe(9500);
  expect(await heads(page)).toBe(plain + 2);
  expect(errors).toEqual([]);
});

test('a large meadow is drawn, built and shown', async ({ page }, info) => {
  test.setTimeout(150_000);
  const errors = watch(page);
  await page.goto('/?land=village&seed=1&lang=de&quality=low');
  await running(page, 'village');
  await page.evaluate(() => {
    const g = window.game, { sim } = g, town = [...sim.all('town')].find((t) => t.god === 0);
    sim.gods[0].unlocked.push('meadow');
    g.tools.place('meadow');
    const { tool } = g.tools, M = 1000;
    // From corner to corner, on the first ground that has room for it
    for (let r = 20; r < 110; r += 4) for (let a = 0; a < 24; a++) {
      const x = town.x + Math.round(Math.cos(a * 0.2618) * r) * M, z = town.z + Math.round(Math.sin(a * 0.2618) * r) * M;
      if (sim.check({ type: 'build', god: 0, building: 'meadow', x, z, rot: 0, w: 22 * M, d: 18 * M })) continue;
      tool.setRot(0);
      tool.down({ x: x / M - 11, z: z / M - 9 }, null, { pointerType: 'mouse' });
      tool.move({ x: x / M + 11, z: z / M + 9 }, null, { pointerType: 'mouse' }, true);
      tool.confirm(false);
      window.spot = { x: x / M, z: z / M };
      return;
    }
  });
  await page.waitForFunction(() => [...window.game.sim.all('building')].some((b) => b.type === 'meadow'), null, { timeout: 30_000 });
  const size = await page.evaluate(() => {
    const g = window.game, b = [...g.sim.all('building')].filter((o) => o.type === 'meadow').at(-1);
    delete b.site; b.hp = 300; g.sim.cache.buildingsChanged = (g.sim.cache.buildingsChanged ?? 0) + 1;
    g.rig.lookAt(window.spot.x, window.spot.z, { dist: 60, instant: true });
    for (let k = 0; k < 30; k++) g.step();
    return [b.w, b.d];
  });
  expect(size).toEqual([22000, 18000]);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: info.outputPath('meadow.png') });
  expect(errors).toEqual([]);
});
