// Small hidden things: found with the mouse or a finger, a single sentence afterwards.
import { expect, test } from '@playwright/test';

const start = async (page, land) => {
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`/?land=${land}&story=1&quality=low&lang=de`); await page.waitForFunction(() => window.game?.sim.tick > 3);
  const skip = page.locator('[data-test="scene-skip"]').first(); await skip.waitFor(); await skip.click();
  await page.evaluate(() => { const g = window.game; g.rig.pitch = 0.6; g.rig.yaw = 0; for (let i = 0; i < 40; i++) g.sim.step(); });
  return errors;
};
const look = (page, what) => page.evaluate((what) => {
  const g = window.game, S = g.sim, [x, z] = what.split(' ').map(Number), e = x ? [...S.near(x * 1000, z * 1000, 4000, 'rock')][0] : [...S.all('relic'), ...S.all('animal'), ...S.all('person'), ...S.all('tree')].find((o) => o.relic === what || o.named === what || S.sys.goals.tags[o.id] === what); for (const p of S.all('person')) if (p.extra) Object.assign(p, { path: null, until: 1e9 }); /* pictures come slowly here: nobody walks off between aiming and pressing */ g.rig.lookAt(e.x / 1000, e.z / 1000, { dist: 26, instant: true }); return e.id;
}, what);
/** How high above its lowest point a thing is touched, metres; the bottom stone at its front edge, others lie on it */
const TOUCH = { stone1: 0.2, stone5: 0.2, hen5: 0.35, cat: 0.3, fish: 0.15, kettle: 0.35, lantern: 0.4, lantern2: 0.4, swing: 0.05, skiff: 0.4, easel: 1.3 };
const screen = (page, { id = 0, x = 0, z = 0 }) => page.evaluate(({ id, x, z, TOUCH }) => {
  const g = window.game, p = id ? g.world.pos(id, 1) : { x, y: g.sim.terrain.heightAt(x * 1000, z * 1000) / 1000, z }, v = g.world.camera.position.clone().set(p.x, p.y + (id ? TOUCH[g.sim.get(id).relic] ?? 0.7 : 0), p.z + (id && g.sim.get(id).relic === 'stone1' ? 1.3 : 0)).project(g.world.camera), r = g.canvas.getBoundingClientRect();
  return { x: ((v.x + 1) / 2) * r.width, y: ((1 - v.y) / 2) * r.height };
}, { id, x, z, TOUCH });
const finger = (page, type, { x, y }) => page.evaluate(({ type, x, y }) => { window.game.canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y })); }, { type, x, y });
const lift = async (page, id, touch) => {
  const at = await screen(page, { id });
  if (touch) await finger(page, 'pointerdown', at); else { await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.move(at.x + 14, at.y - 8, { steps: 3 }); }
  await page.waitForFunction((id) => window.game.sim.gods[0].hand.holds === id, id);
};
const flag = (page, key) => page.evaluate((key) => window.game.sim.gods[0].flags?.[key] ?? 0, key);

test('the bush is lifted and everybody runs off', async ({ page, isMobile }) => {
  const errors = await start(page, 'beach'), id = await look(page, 'bush'); await page.waitForTimeout(600);
  // lines go on by themselves: note what the card has shown, pictures come slowly here
  await page.evaluate(() => { window.told = []; new MutationObserver(() => { const t = document.querySelector('.dialogue')?.textContent; if (t && t !== window.told.at(-1)) window.told.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
  await lift(page, id, isMobile);
  await expect.poll(() => flag(page, 'trifle.beach.k1')).toBe(1); await expect.poll(() => page.evaluate(() => window.told.join(' | ')), { timeout: 60_000 }).toContain('Hab ich dich! Und dich hab ich kichern gehört!'); expect(errors).toEqual([]);
});

test('the sheep comes down from the roof', async ({ page, isMobile }) => {
  test.setTimeout(180_000); // pictures come slowly in software
  const errors = await start(page, 'highfjell'), id = await look(page, 'ewe'); await page.waitForTimeout(600); await lift(page, id, isMobile);
  const to = await screen(page, { x: isMobile ? 256 : 263, z: isMobile ? 353 : 351 });
  if (isMobile) { await finger(page, 'pointermove', to); await page.waitForTimeout(700); await finger(page, 'pointermove', to); await page.waitForTimeout(500); await finger(page, 'pointerup', to); } else { await page.mouse.move(to.x, to.y, { steps: 6 }); await page.waitForTimeout(900); await page.mouse.up(); }
  await expect.poll(() => flag(page, 'trifle.highfjell.k1'), { timeout: 60_000 }).toBe(1); expect(errors).toEqual([]);
});

// What has to be taken for the others; what happens then: tests/sim/trifles.test.js
for (const [land, things] of /** @type {[string, string[]][]} */ ([['beach', ['bush2', 'seeker']], ['cove', ['shirt', 'shirttree', '197 383']], ['fjell', ['dozer', 'snowball']], ['highfjell', ['quarreltree']], ['blossom', ['model', 'easel', 'stone5', 'stone1']], ['lake', ['hen5', 'lantern', 'lantern2']], ['black', ['cat', 'fish', 'kettle']], ['lindra', ['swing', 'skiff']]])) test(`${land}: ${things.join(', ')} can be taken`, async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  const errors = await start(page, land);
  for (const what of things) {
    const id = await look(page, what); await page.waitForTimeout(600); await lift(page, id, isMobile);
    if (isMobile) await finger(page, 'pointerup', { x: 5, y: 5 }); else await page.mouse.up();
    await page.evaluate(() => { const g = window.game, h = g.sim.gods[0].hand; if (h.holds) g.sim.command({ type: 'shake', god: 0 }); });
    await page.waitForFunction(() => !window.game.sim.gods[0].hand.holds);
  }
  expect(errors).toEqual([]);
});

test('the bottle for Gran lies by the boats once everybody is called home, and is safe beside the luggage', async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  const errors = await start(page, 'beach');
  await page.evaluate(() => { const { sim } = window.game, { rows } = sim.sys.goals; for (const k of ['lifted', 't1', 't2', 't3', 't4', 't5', 't6']) Object.assign(rows[k], { s: 2, at: sim.tick }); });
  await page.waitForFunction(() => { const r = [...window.game.sim.all('relic')].map((e) => e.relic); return r.includes('bottle') && r.includes('luggage'); }, null, { timeout: 120_000 });
  const id = await look(page, 'bottle'); await page.waitForTimeout(600); await lift(page, id, isMobile);
  const held = await page.evaluate(() => window.game.sim.tick); await page.waitForFunction((t) => window.game.sim.tick > t + 5, held); // quests look at the hand every five ticks: nobody carries a bottle over faster than that
  await page.evaluate(() => { const g = window.game, l = [...g.sim.all('relic')].find((e) => e.relic === 'luggage'), at = { x: l.x + 2000, z: l.z }; g.sim.command({ type: 'hand', god: 0, ...at }); g.sim.command({ type: 'release', god: 0, ...at, y: 0, vx: 0, vy: 0, vz: 0 }); });
  await expect.poll(() => flag(page, 'letterSafe')).toBe(1); expect(errors).toEqual([]);
  if (isMobile) await finger(page, 'pointerup', { x: 5, y: 5 }); else await page.mouse.up();
});

test('the page in the quest book: nothing before the first find, then pictures with a line and empty frames, at last the crown', async ({ page }) => {
  test.setTimeout(180_000); // pictures come slowly in software
  const errors = await start(page, 'beach'), open = page.locator('[data-test="quests"]'), book = page.locator('[data-test="trifles"]');
  const found = (n) => page.evaluate(async (n) => { const { TRIFLES } = await import(/* @vite-ignore */ '/src/sim/data/trifles.js').catch(() => ({ TRIFLES: null })), g = window.game.sim.gods[0], keys = TRIFLES ? TRIFLES.list : window.game.hud.trifles.map((t) => [t.land, t.id]); g.flags = { ...g.flags }; keys.slice(0, n).forEach(([l, i], k) => { g.flags[`trifle.${l}.${i}`] = 1 + (k % 2); }); if (!keys.length) g.flags['trifle.beach.k1'] = 1; }, n);
  await open.click(); await expect(page.locator('[data-test="quest-list"]')).toBeVisible(); await expect(book).toHaveCount(0);
  await found(1); await expect(book).toContainText('1 von 16'); await expect(book.locator('img')).toHaveCount(1); await expect(book.locator('i')).toHaveCount(15); await expect(book).toContainText('Hab ich dich! Und dich hab ich kichern gehört!');
  await expect.poll(() => book.locator('img').evaluate((e) => e.naturalWidth)).toBe(240); await expect(page.locator('[data-test="crown"]')).toHaveCount(0);
  await found(16); await expect(book).toContainText('16 von 16'); await expect(book.locator('img')).toHaveCount(16); await expect(page.locator('[data-test="crown"]')).toBeVisible();
  // Nothing sticks out of the list
  expect(await page.locator('[data-test="quest-list"]').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1); expect(errors).toEqual([]);
});
