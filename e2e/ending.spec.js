// The end of the campaign, staged in the world (src/render/ending): the pictures come, the words can be told on, left out and end in Lindra or in the menu.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (/KHR_parallel_shader_compile extension not supported/.test(m.text())) return; /* only a note about this machine */ if (m.type() === 'error' || /shader|not staged/i.test(m.text())) errors.push(m.text()); }); return errors; };
const stage = (page) => page.evaluate(() => { const f = window.game.finale.stage; return f && { shown: f.shown, state: f.state, failed: window.game.finale.failed }; });

/** Lindra with the story decided; the last deed is done in the next step, exactly as the simulation says it. */
async function open(page, way) {
  await page.goto('/?land=lindra&story=1&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 120_000 });
  await id(page, 'scene-skip').click();
  await page.evaluate((w) => {
    const { sim } = window.game, lines = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `end.${w}${n}`);
    sim.step = function () { delete this.step; this.step(); this.sys.goals.result = 'won'; this.sys.goals.ending = w; this.emit('ending', { god: 0, ending: w }); for (const line of lines) this.emit('say', { line, who: 'mira', scene: 'end' }); };
  }, way);
  await expect(id(page, `ending-${way}`)).toHaveClass(/open/, { timeout: 150_000 });
}

for (const way of ['g', 'b', 'n']) {
  test(`ending ${way}: staged in the world, told line by line, then on in Lindra`, async ({ page }) => {
    test.setTimeout(360_000);
    const errors = watch(page);
    await open(page, way);
    await expect.poll(() => stage(page), { timeout: 90_000 }).toMatchObject({ state: 'on', shown: expect.stringMatching(new RegExp(`^end\\.${way}\\d$`)), failed: false });
    await expect(page.locator('.ending svg:not(.icon):not(.portrait):not(.portrait *)')).toHaveCount(0);
    // Nothing of the interface below can be found by readers or keys, only the ending itself
    const pause = page.getByRole('button', { name: 'Pause', exact: true });
    await expect(pause).toHaveCount(0); await expect(page.getByRole('button', { name: 'Bauen' })).toHaveCount(0);
    expect(await page.evaluate(() => [...document.querySelectorAll('.ui > *')].filter((e) => !e.inert && !e.matches('.ending')).map((e) => e.className))).toEqual([]);
    const words = id(page, `ending-${way}`).locator('.dialogue-text p'), first = await words.innerText();
    await page.waitForTimeout(500);
    await id(page, 'ending-next').click();
    await expect(words).not.toHaveText(first);
    // The voices turn the pages, too: the picture follows, whichever line is told by now
    await expect.poll(async () => (await stage(page))?.shown, { timeout: 60_000 }).toMatch(new RegExp(`^(end\\.${way}[2-9]|after\\.${way})$`));
    // Everything else left out: the closing picture and the two ways on
    await id(page, 'ending-skip').click();
    await expect(id(page, 'ending-stay')).toBeVisible(); await expect(id(page, 'ending-quit')).toBeVisible();
    await expect.poll(async () => (await stage(page))?.shown, { timeout: 60_000 }).toBe(`after.${way}`);
    for (const b of ['ending-stay', 'ending-quit']) expect((await id(page, b).boundingBox()).height).toBeGreaterThanOrEqual(44);
    await id(page, 'ending-stay').click();
    await expect(id(page, `ending-${way}`)).toHaveCount(0);
    await expect(pause).toHaveCount(1);
    const world = await page.evaluate(() => { const g = window.game; return { staged: g.world.staged, stage: g.finale.stage, fov: g.world.camera.fov, view: !!g.world.camera.view?.enabled, left: g.world.scene.children.filter((o) => o.name === 'ending').length, paused: g.hud.paused }; });
    expect(world).toMatchObject({ staged: null, stage: null, view: false, left: 0, paused: false });
    const tick = await page.evaluate(() => window.game.sim.tick);
    await page.waitForFunction((t) => window.game.sim.tick > t + 3, tick, { timeout: 60_000 });
    expect(errors).toEqual([]);
  });
}

test('the keyboard tells on and leaves out; from there to the main menu', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'a phone has no keys');
  test.setTimeout(360_000);
  const errors = watch(page);
  await open(page, 'n'); await page.waitForTimeout(600);
  const words = page.locator('.ending .dialogue-text p'), first = await words.innerText();
  await page.keyboard.press('Space'); await expect(words).not.toHaveText(first);
  await page.keyboard.press('Escape'); await expect(id(page, 'ending-quit')).toBeVisible();
  await id(page, 'ending-quit').click();
  await expect(id(page, 'ending-n')).toHaveCount(0);
  await expect(page.locator('.title').first()).toBeVisible({ timeout: 60_000 });
  expect(errors).toEqual([]);
});

for (const way of ['g', 'b', 'n']) test(`with reduced motion the picture stands still: ${way}`, async ({ browser }, info) => {
  test.setTimeout(360_000);
  const context = await browser.newContext({ ...info.project.use, reducedMotion: 'reduce' }), page = await context.newPage(), errors = watch(page);
  await open(page, way);
  await expect.poll(async () => (await stage(page))?.state, { timeout: 90_000 }).toBe('on');
  // The voices turn the pages by themselves: whatever picture is there, it never moves. Each is looked at several times
  const seen = await page.evaluate(async () => {
    const all = {}, { world, finale } = window.game;
    for (let i = 0; i < 24; i++) { const { position: p, quaternion: q } = world.camera; (all[finale.stage.shown] ??= []).push([...p.toArray(), ...q.toArray()].map((v) => v.toFixed(5)).join(' ')); await new Promise((done) => setTimeout(done, 400)); }
    return Object.entries(all).map(([line, at]) => [line, at.length, new Set(at).size]);
  });
  expect(seen[0][0]).toMatch(new RegExp(`^end\\.${way}`)); expect(seen.some(([, n]) => n > 3)).toBe(true); for (const [line, , places] of seen) expect(places, line).toBe(1);
  expect(errors).toEqual([]); await context.close();
});

test('prepared as soon as the land is won; who leaves it out while it is still being prepared need not wait', async ({ page }) => {
  test.setTimeout(360_000);
  const errors = watch(page), begin = (story) => page.evaluate((s) => {
    const { sim } = window.game;
    sim.step = function () { delete this.step; this.step(); Object.assign(this.sys.goals, s); if (s.ending) { this.emit('ending', { god: 0, ending: s.ending }); for (const n of [1, 2]) this.emit('say', { line: `end.${s.ending}${n}`, who: 'mira', scene: 'end' }); } };
  }, story);
  await page.goto('/?land=lindra&story=1&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 120_000 });
  await id(page, 'scene-skip').click();
  await begin({ result: 'won' });
  await page.waitForFunction(() => window.game.finale.stage, null, { timeout: 60_000 });
  // The game goes on and shows nothing of it
  expect(await page.evaluate(() => { const g = window.game; return [g.hud.staged, g.world.staged, g.finale.stage.state, g.finale.stage.root.visible]; })).toEqual([false, null, 'load', false]);
  const way = await page.evaluate(() => window.game.finale.soon); expect(way).toMatch(/^[gbn]$/);
  await begin({ ending: way });
  const skip = id(page, 'ending-skip'); await expect(skip).toBeVisible({ timeout: 60_000 }); await skip.click();
  await expect(id(page, 'ending-stay')).toBeVisible();
  // The closing picture still comes, and it can be left as well
  await expect.poll(async () => (await stage(page))?.shown, { timeout: 90_000 }).toBe(`after.${way}`);
  await id(page, 'ending-stay').click(); await expect(id(page, `ending-${way}`)).toHaveCount(0);
  expect(await page.evaluate(() => [window.game.world.staged, window.game.finale.stage])).toEqual([null, null]);
  expect(errors).toEqual([]);
});

test('the real victory of land 8: no end screen before the table stands beside Tezca, then the ending and its choice', async ({ page, isMobile }) => {
  test.setTimeout(480_000);
  const errors = watch(page);
  await page.goto('/?land=lindra&story=1&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 120_000 });
  await id(page, 'scene-skip').click();
  // The three towns are taken over; that the land is won and what follows is the work of the simulation
  await page.evaluate(() => { const { sim } = window.game; sim.gods[1].quiet = 1e6; for (const t of sim.all('town')) if (['gate', 'ash', 'forge'].includes(t.name)) t.god = 0; });
  await page.waitForFunction(() => window.game.sim.sys.goals.result === 'won', null, { timeout: 90_000 });
  const words = page.locator('[data-test="dialogue"]').first();
  await expect.poll(async () => { if (await id(page, 'land-won').count()) return 'end screen'; return page.evaluate(() => { const d = window.game.hud.dialog; /* in one go: lines go on by themselves, a later press would meet the next one */ if (d && !d.scene.startsWith('end')) document.querySelector('[data-test="dialogue-next"]')?.click(); return d?.text; }); }, { timeout: 180_000 }).toBe('end.0k');
  await expect(words).toBeVisible(); await id(page, 'scene-skip').click();
  await page.waitForFunction(() => [...window.game.sim.all('relic')].some((r) => r.relic === 'table'), null, { timeout: 60_000 });
  await expect(id(page, 'land-won')).toHaveCount(0);
  expect(await page.evaluate(() => { const { over, paused, held, result } = window.game.hud; return { over, paused, held, result }; })).toEqual({ over: '', paused: false, held: false, result: 'won' });
  // Mouse or finger takes the table from the threshold to the lit spot
  const table = await page.evaluate(() => {
    const { sim, rig, canvas } = window.game, t = [...sim.all('relic')].find((r) => r.relic === 'table');
    rig.flight = null; rig.lookAt(369, 147, { dist: 34, instant: true }); Object.assign(rig, { pitch: 1, yaw: 0 }); rig.update(0);
    const { left, top, width, height } = canvas.getBoundingClientRect(), pixel = (x, z, up) => { const q = rig.camera.position.clone().set(x / 1000, sim.terrain.heightAt(x, z) / 1000 + up, z / 1000).project(rig.camera); return { x: left + ((q.x + 1) / 2) * width, y: top + ((1 - q.y) / 2) * height }; }, spot = sim.def.places.Ptable8;
    return { id: t.id, from: pixel(t.x, t.z, 0.86), to: pixel(spot.x, spot.z, 0), spot: { x: spot.x, z: spot.z } };
  });
  const cdp = isMobile ? await page.context().newCDPSession(page) : null, touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), move = (p) => (cdp ? touch('touchMove', p) : page.mouse.move(p.x, p.y));
  if (cdp) await touch('touchStart', table.from); else { await page.mouse.move(table.from.x, table.from.y); await page.mouse.down(); }
  await page.waitForFunction((n) => window.game.sim.gods[0].hand.holds === n, table.id, { timeout: 30_000 });
  // As somebody does it who looks where it hangs: a little at a time until it is above the light
  const p = { ...table.from }, goal = { ...table.to }, metres = () => page.evaluate((o) => { const { hand } = window.game.sim.gods[0]; return [(hand.x - o.x) / 1000, (hand.z - o.z) / 1000]; }, table.spot);
  for (let i = 1; i <= 8; i++) await move({ x: p.x + ((goal.x - p.x) * i) / 8, y: p.y + ((goal.y - p.y) * i) / 8 });
  await expect(async () => { const [x, z] = await metres(); if (Math.hypot(x, z) < 1.5) return; goal.x -= 6 * x; goal.y -= 6 * z; await move(goal); await page.waitForTimeout(700); throw new Error(`${x} ${z}`); }).toPass({ timeout: 60_000, intervals: [100] });
  expect(await page.evaluate(() => window.game.sim.sys.goals.ending)).toBeFalsy();
  await page.waitForTimeout(500); if (cdp) await touch('touchEnd'); else await page.mouse.up();
  await page.waitForFunction(() => window.game.hud.ending, null, { timeout: 60_000 });
  await expect(page.locator('.ending')).toHaveClass(/open/, { timeout: 150_000 }); await expect.poll(async () => (await stage(page))?.shown, { timeout: 60_000 }).toMatch(/^end\.[gbn]1$/);
  await id(page, 'ending-skip').click(); await id(page, 'ending-stay').click();
  await expect(page.locator('.ending')).toHaveCount(0); await expect(id(page, 'land-won')).toHaveCount(0);
  const tick = await page.evaluate(() => window.game.sim.tick); await page.waitForFunction((t) => window.game.sim.tick > t + 3, tick, { timeout: 60_000 });
  expect(errors).toEqual([]);
});
