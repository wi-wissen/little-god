import { expect, test } from '@playwright/test';

// Exercise the real commands, warning, render batches and cleanup in one game on both input profiles.
test.use({ deviceScaleFactor: 1 });
test('all four charged wonders in the arena', async ({ page, isMobile }) => {
  // A small canvas keeps software WebGL affordable while the phone retains its touch profile.
  await page.setViewportSize(isMobile ? { width: 360, height: 640 } : { width: 640, height: 360 });
  test.setTimeout(480_000);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && /shader|THREE|Vue/i.test(m.text())) errors.push(m.text().slice(0, 400)); });
  await page.goto('/play/?land=arena&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 260_000 });
  const result = await page.evaluate(() => {
    const g = window.game, { sim, world } = g, town = sim.list('town')[0], all = sim.list('building');
    const song = all.find(b => b.type === 'siren'), home = all.find(b => b.type === 'villa'), charge = song.charge;
    const fx = world.views.find(v => v.stats?.wonders);
    const out = {};
    world.resize(320, 240);
    for (const type of ['siren', 'worldtree', 'hailstorm', 'earthquake']) {
      // The arena has two towers. Supply the other two on the same terms.
      const b = all.find(a => a.type === type) ?? sim.add({ kind: 'building', type, town: town.id, charge,
        x: town.x - 85000, z: town.z + (type === 'earthquake' ? 35000 : 0), w: song.w, d: song.d, h: song.h, hp: song.hp, rot: 0, variant: 0 });
      b.charge = charge;
      const x = type === 'siren' ? town.x : home.x, z = type === 'siren' ? town.z + 24000 : home.z;
      let healed = false;
      const before = home.hp;
      const dome = type === 'hailstorm' && sim.add({ kind: 'miracle', type: 'shield', god: 0, mode: 'pour', x, z, from: sim.tick, until: sim.tick + 600, hp: 2000, r: 14000, n: 0 });
      const seen = new Set(), start = sim.tick;
      g.rig.lookAt(x / 1000, z / 1000, { dist: 68, instant: true });
      g.command('wonder', { target: b.id, x, z, dir: 1024 });
      let warning, impact, spent = false, rendered = false;
      for (let i = 0; i < (type === 'worldtree' ? 3110 : 520); i++) {
        if (type === 'siren' && i === 100) {
          const enemy = sim.list('person').find(p => sim.get(p.town)?.god === 1 && !p.door);
          sim.move(enemy, x, z);
        }
        if (type === 'worldtree' && i === 100) {
          const patient = sim.list('person').find(p => p.town === town.id && !p.door);
          sim.move(patient, x, z); patient.hp = 30;
        }
        g.step();
        for (const e of sim.events) {
          seen.add(e.type);
          if (e.type === 'healed' && e.god === 0 && e.amount === 2) healed = true;
          if (e.type === 'wonder') { warning = i; spent = (b.charge ?? 0) < charge; }
          if (e.type === 'wonderBegins') impact = i;
        }
        if (i === 40) world.lay(0.1, 1);
        if (i === 185) {
          world.frame(0.1, 1);
          rendered = [...fx.stats.wonders.values()].some(r => r.type === type && r.age > 0);
        }
        if (seen.has('wonderEnd')) break;
      }
      world.lay(0.1, 1);
      out[type] = { lead: impact - warning, ticks: sim.tick - start, rendered, spent, done: !sim.count('wonder'),
        converted: seen.has('converted'), healed, held: dome && dome.hp < 2000 && home.hp === before, fell: !sim.get(home.id) };
    }
    return out;
  });
  for (const [name, record] of Object.entries(result)) expect(record, name).toMatchObject({ lead: 100, rendered: true, spent: true, done: true });
  expect(result.siren.converted).toBe(true);
  expect(result.worldtree.healed).toBe(true);
  expect(result.hailstorm.held).toBe(true);
  expect(result.earthquake.fell).toBe(true);
  expect(errors).toEqual([]);
});
