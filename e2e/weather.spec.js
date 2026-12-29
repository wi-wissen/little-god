import { test, expect } from '@playwright/test';

test('every weather is drawn without errors, and the game goes on under it', async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`/?land=fjell&quality=${isMobile ? 'low' : 'high'}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 120_000 });
  const seen = await page.evaluate(() => {
    const g = window.game, out = {};
    g.hud.paused = true;
    for (const kind of ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow']) {
      const s = g.sim.sys.weather, t = g.sim.tick;
      // At its height: far from its beginning and its end
      Object.assign(s, { kind, top: 1000, since: t - 5000, until: t + 5000 });
      g.step(); g.world.setSim(g.sim); g.world.frame(0.05, 1);
      const w = g.world.weather;
      out[kind] = [s.kind, s.strength, w.deck > 0.3, w.rain > 0.3, w.snow > 0.3];
    }
    g.world.stepped.call({ interp: { step() {} }, sim: { events: [{ type: 'lightning', x: 0, z: 0, id: 0 }] }, views: g.world.views });
    g.world.frame(0.05, 1);
    return out;
  });
  expect(seen).toEqual({
    clear: ['clear', 1000, false, false, false], cloudy: ['cloudy', 1000, true, false, false], rain: ['rain', 1000, true, true, false],
    storm: ['storm', 1000, true, true, false], fog: ['fog', 1000, true, false, false], snow: ['snow', 1000, true, false, true],
  });
  expect(errors).toEqual([]);
});
