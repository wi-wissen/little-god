import { test, expect } from '@playwright/test';

/** Everything of the people from near that a test may know. */
const near = (page) => page.evaluate(() => {
  const { stats } = window.game.world.views.find((v) => v.stats?.near).stats.near, { places } = stats;
  return { near: stats.near, middle: stats.middle, loaded: places.list.length, ready: places.list.filter((p) => p.thing.levels.some((f) => f?.ready)).map((p) => p.person), failed: [...stats.figures.stats.failed], most: places.most, persons: new Set(places.list.map((p) => p.person)).size };
});

test('the camera goes from far to near before a tavern: crowd, middle level, full face, and back', async ({ page, isMobile }) => {
  test.setTimeout(300_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewportSize(isMobile ? { width: 360, height: 560 } : { width: 640, height: 400 });
  await page.goto('/?land=city&quality=low', { waitUntil: 'commit' });
  await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 120_000 });
  // A woman stands before the tavern and the clock of the simulation stands still, the picture lives on
  await page.evaluate(() => {
    const g = window.game, S = g.sim, tavern = [...S.all('building')].find((b) => b.type === 'tavern'), p = [...S.all('person')].find((q) => q.sex && S.tick - q.born > 25 * 1200 && S.tick - q.born < 60 * 1200);
    g.hud.paused = true; // the pause of the player; `held` is worked out anew by the interface
    Object.assign(p, { act: 'idle', anim: 'stand', step: 0, path: null, carry: null, rot: 0 }); S.move(p, tavern.x, tavern.z + 9000); g.world.interp.step(); g.world.interp.step();
    window.view = { dist: 80, of: p }; // of: whom the camera looks at
    // The eye may go nearer than the player's camera does
    g.rig.update = () => { const { camera } = g.world, { of: p } = window.view, y = S.terrain.heightAt(p.x, p.z) / 1000 + 1.3, d = window.view.dist; camera.position.set(p.x / 1000 + 0.25 * d, y + 0.12 * d, p.z / 1000 + 0.96 * d); camera.lookAt(p.x / 1000, y, p.z / 1000); };
  });
  const go = (dist) => page.evaluate((d) => { window.view.dist = d; }, dist), slow = { timeout: 200_000, intervals: [500] };
  // From far a phone loads nobody (load range 30 m); on the way in the people are ready before their level is shown (14 m)
  await go(80); await page.waitForTimeout(1500); expect(await near(page)).toMatchObject({ near: 0, middle: 0, loaded: 0 });
  await go(28); await expect.poll(async () => (await near(page)).ready.length, slow).toBeGreaterThan(0);
  expect(await near(page)).toMatchObject({ near: 0, middle: 0 });
  await go(10); await expect.poll(async () => (await near(page)).middle, slow).toBeGreaterThan(0); expect((await near(page)).near).toBe(0);
  await go(1); await expect.poll(async () => (await near(page)).near, slow).toBeGreaterThan(0);
  const at = await near(page); expect(at.near).toBeLessThanOrEqual(3); expect(at.loaded).toBeLessThanOrEqual(8); expect(at.persons).toBeLessThanOrEqual(5); expect(at.failed).toEqual([]);
  // Two women with nothing to do before the camera: the weaver holds cloth to her friend, and both walk back when the camera leaves
  await page.evaluate(() => {
    const g = window.game, S = g.sim, { known } = g.world.views.find((v) => v.stats?.near).stats.near.stats, of = (name) => [...S.all('person')].find((q) => !q.door && known.get(q.id)?.who?.person === name), tavern = [...S.all('building')].find((b) => b.type === 'tavern');
    // Whoever was looked at until now leaves: the fisher would play the scene of her net first, all of its 22 seconds
    const two = [of('weaver'), of('landlady')], first = window.view.of; if (!two.includes(first)) S.move(first, tavern.x, tavern.z + 60000);
    two.forEach((p, i) => { Object.assign(p, { act: 'idle', anim: 'stand', step: 0, path: null, carry: null, rot: 0, until: S.tick + 99999, needs: { ...p.needs, food: 99999, rest: 99999 } }); S.move(p, tavern.x + i * 2000 - 1000, tavern.z + 9000); window.view.of = p; });
    g.hud.paused = false; window.view.dist = 4;
  });
  const scene = () => page.evaluate(() => { const { stage } = window.game.world.views.find((v) => v.stats?.near).stats.near; return { name: stage.scene?.name ?? '', t: stage.scene?.t ?? 0, played: [...stage.played.keys()] }; });
  // another pair standing there may begin a scene of its own first, so the one with the cloth is awaited
  await expect.poll(async () => { const s = await scene(); return s.name === 'cloth' && s.t > 0.5 ? 'cloth' : `${s.name} ${s.t.toFixed(1)} after ${s.played}`; }, slow).toBe('cloth');
  await go(80); await expect.poll(async () => { const n = await near(page); return n.near + n.middle; }, slow).toBe(0);
  expect(await page.evaluate(() => window.game.guard.fatal)).toBeFalsy();
  expect(errors).toEqual([]);
});
