import { test, expect } from '@playwright/test';

test('signs of the towns: hunger shows at the edge, a tap flies there; role, trades, centre and the lands from above', async ({ page, isMobile }) => {
  test.setTimeout(300_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewportSize(isMobile ? { width: 360, height: 640 } : { width: 720, height: 500 });
  await page.goto('/?land=arena&quality=low&lang=en', { waitUntil: 'commit' });
  await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 120_000 });
  const slow = { timeout: 90_000, intervals: [500] };
  const id = await page.evaluate(() => {
    const g = window.game, t = [...g.sim.all('town')].find((e) => e.god === 0);
    // Nobody in arms but the own ones, a full store, and nothing to build
    for (const q of [...g.sim.all('platoon')]) if (q.god !== 0) { for (const p of [...g.sim.all('person')]) if (p.platoon === q.id) g.sim.remove(p); g.sim.remove(q); }
    Object.assign(t.stock, { food: 90000, wood: 90000, ore: 90000 });
    g.rig.lookAt(t.x / 1000 + 60, t.z / 1000 + 60, { dist: 60, instant: true });
    return t.id;
  });
  const sign = page.locator(`[data-test="town-${id}"]`);
  await expect(sign).toHaveAttribute('data-state', 'calm', slow);
  const box = await sign.boundingBox(), size = page.viewportSize();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); expect(box.x + box.width).toBeLessThanOrEqual(size.width); expect(box.y + box.height).toBeLessThanOrEqual(size.height);
  await page.evaluate((id) => { window.game.sim.get(id).stock.food = 0; }, id);
  await expect(sign).toHaveAttribute('data-state', 'food', slow);
  await expect(sign).toHaveAttribute('aria-label', /short of food/);
  await sign.click({ timeout: 60_000 });
  const stats = (name) => page.evaluate((n) => { const s = window.game.world.views.map((v) => v.stats).find((x) => x && n in x && 'medals' in x); return { count: s.medals?.count ?? 0, calls: s.calls }; }, name);
  await expect.poll(() => page.evaluate((id) => { const g = window.game, t = g.sim.get(id), at = g.rig; return Math.hypot(at.x - t.x / 1000, at.z - t.z / 1000); }, id), slow).toBeLessThan(8);
  await expect(page.locator('[data-test="role-sign"]')).toBeVisible();
  // The centre says what is missing
  await expect.poll(async () => (await stats('centres')).count, slow).toBeGreaterThan(0);
  expect((await stats('centres')).calls).toBeLessThanOrEqual(2);
  // A disciple close to the camera has the sign of the trade
  await page.evaluate((id) => {
    const g = window.game, t = g.sim.get(id), p = [...g.sim.all('person')].find((q) => q.town === id && !q.platoon && !q.door);
    g.hud.held = true; Object.assign(p, { job: 'farmer', disciple: true }); g.rig.lookAt(p.x / 1000, p.z / 1000, { dist: 20, instant: true }); return t.id;
  }, id);
  await expect.poll(async () => (await stats('reach')).count, slow).toBeGreaterThan(0);
  // War, seen from high above
  await page.evaluate((id) => { const g = window.game, q = [...g.sim.all('platoon')].find((e) => e.god === 0); g.hud.held = false; q.order = 'attack'; q.busy = 1; g.rig.pitch = 1.1; g.rig.lookAt(q.x / 1000, q.z / 1000, { dist: 240, instant: true }); g.hud.paused = true; return id; }, id);
  await expect.poll(async () => (await stats('war')).count, slow).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.game.guard.fatal)).toBeFalsy();
  expect(errors).toEqual([]);
});
