import { test, expect } from '@playwright/test';

/** Screen position of an entity, and a camera that looks at it from close by. */
const aim = (page, kind) => page.evaluate((kind) => {
  const g = window.game, town = g.sim.def.places.town;
  const e = [...g.sim.all(kind)].sort((a, b) => Math.hypot(a.x - town.x, a.z - town.z) - Math.hypot(b.x - town.x, b.z - town.z))[0];
  g.rig.lookAt(e.x / 1000, e.z / 1000, { dist: 45, instant: true });
  return e.id;
}, kind);
const onScreen = (page, id) => page.evaluate((id) => {
  const g = window.game, p = g.world.pos(id, 1), v = g.world.camera.position.clone().set(p.x, p.y + 0.8, p.z).project(g.world.camera), r = g.canvas.getBoundingClientRect();
  return { x: ((v.x + 1) / 2) * r.width, y: ((1 - v.y) / 2) * r.height };
}, id);
const start = async (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?land=beach&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 3);
  return errors;
};

/** A real flick: 120 ms of movement, released in full swing. Playwright's own moves wait for slow frames, which would be a standstill. */
const flick = (page, a, b, kind = 'mouse') => page.evaluate(({ a, b, kind }) => {
  const el = window.game.canvas, t0 = performance.now();
  const send = (type, k, buttons) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: kind, isPrimary: true, button: type === 'pointerup' ? 0 : -1, buttons, clientX: a.x + (b.x - a.x) * k, clientY: a.y + (b.y - a.y) * k }));
  for (let i = 1; i <= 10; i++) { while (performance.now() < t0 + i * 12); send('pointermove', i / 10, 1); }
  send('pointerup', 1, 0);
}, { a, b, kind });
/** One finger: down or on its way. A mouse uses the real one of the browser. */
const finger = (page, type, { x, y }) => page.evaluate(({ type, x, y }) => {
  window.game.canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true, button: type === 'pointerdown' ? 0 : -1, buttons: 1, clientX: x, clientY: y }));
}, { type, x, y });

for (const kind of ['tree', 'rock']) {
  test(`${kind}: grabbed, follows the pointer in the same frame, is thrown`, async ({ page, isMobile }) => {
    const errors = await start(page), id = await aim(page, kind);
    await page.waitForTimeout(500);
    const at = await onScreen(page, id);
    if (isMobile) await finger(page, 'pointerdown', at); // holding still picks a thing up
    else { await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.move(at.x + 30, at.y - 10, { steps: 3 }); }
    await page.waitForFunction((id) => window.game.sim.gods[0].hand.holds === id, id);
    if (isMobile) await finger(page, 'pointermove', { x: at.x + 30, y: at.y - 10 });
    const off = await page.evaluate((id) => { const g = window.game, p = g.world.pos(id, 1), h = g.world.hand; return Math.hypot(p.x - h.x, p.z - h.z); }, id);
    expect(off).toBe(0);
    await page.evaluate(() => { window.thrown = 0; const s = window.game.sim, emit = s.emit; s.emit = function (t, d) { if (t === 'thrown') window.thrown++; return emit.call(this, t, d); }; });
    await flick(page, at, { x: at.x + (isMobile ? 170 : 420), y: at.y - 60 }, isMobile ? 'touch' : 'mouse');
    if (!isMobile) await page.mouse.up();
    await page.waitForFunction((id) => { const g = window.game, e = g.sim.get(id); return !g.sim.gods[0].hand.holds && (!e || !e.fly); }, id);
    expect(await page.evaluate(() => window.thrown)).toBe(1);
    expect(errors).toEqual([]);
  });
}

test('dragging the ground moves the view', async ({ page }) => {
  const errors = await start(page);
  const before = await page.evaluate(() => { const g = window.game, t = g.sim.def.places.town; g.rig.lookAt(t.x / 1000, t.z / 1000, { dist: 60, instant: true }); return g.rig.x; });
  const { width, height } = page.viewportSize();
  await page.waitForTimeout(400);
  await page.mouse.move(width * 0.6, height * 0.6);
  await page.mouse.down();
  await page.mouse.move(width * 0.3, height * 0.6, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => window.game.rig.x)).toBeGreaterThan(before + 3);
  expect(errors).toEqual([]);
});
