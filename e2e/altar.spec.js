// Sacrifice at a slant: the sheep hangs over the bowl on the screen, the bowl glows, and what is let go there gives mana.
import { expect, test } from '@playwright/test';

test('a sheep over the bowl, seen from the side, is sacrificed', async ({ page, isMobile }) => {
  test.setTimeout(240_000); // loading alone may take 90 s in software WebGL
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  if (!isMobile) await page.setViewportSize({ width: 960, height: 600 }); // software WebGL: fewer pixels, quicker frames
  await page.goto('/?land=beach&story=1&seed=1&lang=en&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 12, null, { timeout: 90_000 });
  await page.keyboard.press('Escape'); // the scene
  await expect(page.locator('.scene')).toHaveCount(0);
  const way = await page.evaluate(() => {
    const { sim, rig, canvas } = window.game, altar = [...sim.all('building')].find((b) => b.type === 'altar'), sheep = [...sim.all('animal')][0];
    for (const p of [...sim.all('person')]) if (Math.hypot(p.x - altar.x, p.z - altar.z) < 20_000) sim.move(p, altar.x - 40_000, altar.z + 9_000);
    sim.move(sheep, altar.x + 4_000, altar.z + 10_000); // away from the edge of a small screen, there the picture would move
    window.game.hud.dialog = null;
    Object.assign(sheep, { act: 'sleep', anim: 'sleep', until: sim.tick + 1e6, path: null });
    rig.flight = null;
    rig.lookAt(altar.x / 1000, altar.z / 1000, { dist: 60, instant: true });
    Object.assign(rig, { pitch: 0.9, yaw: 0 }); rig.update(0);
    const { left, top, width, height } = canvas.getBoundingClientRect(), y = sim.terrain.heightAt(altar.x, altar.z) / 1000, x = altar.x / 1000, z = altar.z / 1000;
    const pixel = (...p) => { const q = rig.camera.position.clone().set(...p).project(rig.camera); return { x: left + ((q.x + 1) / 2) * width, y: top + ((1 - q.y) / 2) * height }; };
    // on the steps in front, so that what hangs 2.2 m above that place (with a finger 3.7 m) is seen over the bowl
    const bowl = pixel(x, y + 2.6, z), hang = matchMedia('(pointer: coarse)').matches ? 3.7 : 2.2;
    let h = 0;
    while (h < 7 && pixel(x, y + h + hang + 0.65, z + 6).y > bowl.y) h += 0.1;
    return { from: pixel(sheep.x / 1000, sim.terrain.heightAt(sheep.x, sheep.z) / 1000 + 0.6, sheep.z / 1000), to: pixel(x, y + h, z + 6), id: sheep.id, altar: altar.id };
  });
  const cdp = isMobile ? await page.context().newCDPSession(page) : null;
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), move = (p) => (cdp ? touch('touchMove', p) : page.mouse.move(p.x, p.y));
  if (cdp) await touch('touchStart', way.from); else { await page.mouse.move(way.from.x, way.from.y); await page.mouse.down(); }
  await page.waitForFunction((id) => window.game.sim.gods[0].hand.holds === id, way.id);
  expect(await page.evaluate(() => window.game.world.hand.altar)).toBe(0);
  for (let i = 1; i <= 8; i++) await move({ x: way.from.x + ((way.to.x - way.from.x) * i) / 8, y: way.from.y + ((way.to.y - way.from.y) * i) / 8 });
  await page.waitForFunction((id) => window.game.world.hand.altar === id, way.altar);
  const mana = await page.evaluate(() => window.game.sim.gods[0].mana);
  if (cdp) await touch('touchEnd'); else await page.mouse.up();
  await page.waitForFunction((m) => window.game.sim.gods[0].mana >= m + 500, mana);
  expect(await page.evaluate((id) => !!window.game.sim.get(id), way.id)).toBe(false);
  await page.waitForFunction(() => window.game.world.hand.altar === 0);
  expect(errors).toEqual([]);
});
