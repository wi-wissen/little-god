// The meadow on medium: the grass has shaders of its own there, which no other spec draws. Good, evil and between, none may fail; low has no lawn.
import { expect, test } from '@playwright/test';

for (const quality of ['medium', 'low']) test(`grass is drawn on ${quality}`, async ({ page }, info) => {
  test.skip(quality === 'medium' && info.project.name === 'mobile', 'phones start on low');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 1500)); });
  await page.goto(`/?land=village&seed=1&lang=en&quality=${quality}`);
  await page.waitForFunction(() => window.game?.sim.tick > 1, null, { timeout: 60_000 });
  const seen = await page.evaluate(async () => {
    const g = window.game, frame = () => new Promise((d) => requestAnimationFrame(d)), out = [];
    g.hud.paused = true; g.rig.lookAt(225, 330, { dist: 14, instant: true });
    for (const align of [1000, 0, -1000]) {
      for (const god of g.sim.gods) god.alignment = align;
      g.world.align.update(g.sim, 0, true);
      for (let i = 0; i < 3; i++) await frame();
      const all = {}; g.world.scene.traverse((o) => { if (o.isInstancedMesh && o.material.defines?.NATURE_MEADOW) all[o.material.defines.NATURE_NEAR ? 'lawn' : 'tufts'] = Math.max(o.count, all[o.material.defines.NATURE_NEAR ? 'lawn' : 'tufts'] ?? 0); });
      out.push([all.tufts > 50, (all.lawn ?? 0) > 500]);
    }
    return out;
  });
  expect(seen).toEqual(Array(3).fill([true, quality === 'medium']));
  expect(errors).toEqual([]);
});
