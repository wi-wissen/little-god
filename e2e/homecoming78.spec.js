// Lands 7 and 8 after homecoming 2.0: the winters before Lindra, what the hand is told while it still holds the thing, and what comes of it.
import { expect, test } from '@playwright/test';

const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(String(e))); return errors; };
const start = async (page, land, ready = () => window.game?.sim.tick > 3) => { await page.goto(`/?land=${land}&story=1&seed=1&lang=de&quality=low`); await page.waitForFunction(ready, null, { timeout: 150_000 }); };
const grab = (page, key) => page.evaluate((k) => { const { sim } = window.game, e = [...sim.all('relic')].find((r) => r.relic === k); sim.command({ type: 'hand', god: 0, x: e.x, z: e.z }); sim.command({ type: 'grab', god: 0, target: e.id }); }, key);
const put = (page, to) => page.evaluate((n) => { const { sim } = window.game, p = sim.def.places[n] ?? [...sim.all('relic')].find((r) => r.relic === n); sim.command({ type: 'release', god: 0, x: p.x, y: Math.max(600, sim.terrain.heightAt(p.x, p.z)), z: p.z, vx: 0, vy: 0, vz: 0 }); }, to);
const way = (page, id) => page.evaluate((q) => window.game.sim.sys.goals.rows[q]?.way ?? '', id), notes = (page) => page.locator('[data-test^="note-"]');

test('before Lindra three winters pass while the world stands still, and any key goes ashore', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page);
  await start(page, 'lindra', () => !!window.game?.world.winter); expect(await page.evaluate(() => window.game.sim.tick)).toBe(0); await expect(page.locator('[data-test="land-title"]')).toBeVisible();
  await page.keyboard.press('Shift'); await page.waitForFunction(() => window.game.sim.tick > 3 && !window.game.world.winter, null, { timeout: 60_000 });
  expect(errors).toEqual([]);
});
test('land 7: with the chest in the hand one reads whose seats these are; on the bench it sends two people ashore', async ({ page }) => {
  test.setTimeout(300_000); const errors = watch(page);
  await start(page, 'black'); await page.evaluate(() => { const { sim, rig } = window.game; sim.gods[1].quiet = 1e6; /* stage by stage as in the game: at most two young quests are open at a time */ for (const [tick, steps] of [[4800, 30], [8400, 30], [9000, 320], [10200, 60]]) { sim.tick = tick; for (let i = 0; i < steps; i++) sim.step(); } if (sim.sys.goals.rows.q5.s !== 1) throw new Error('q5 is not open'); rig.lookAt(55, 202, { dist: 26, instant: true }); });
  await grab(page, 'chest'); await expect(notes(page).filter({ hasText: 'Hier sitzen noch zwei' })).toBeVisible({ timeout: 60_000 }); expect(await way(page, 'q5')).toBe('');
  await put(page, 'evac'); await expect.poll(() => way(page, 'q5'), { timeout: 60_000 }).toBe('q5.b'); await expect(notes(page)).toHaveCount(0); expect(errors).toEqual([]);
});
test('land 8: with the casket in the hand one reads who would stand at the back; beside the scribe it brings in money', async ({ page }) => {
  test.setTimeout(300_000); const errors = watch(page);
  await start(page, 'lindra'); await page.evaluate(() => { const { sim, rig } = window.game, t = [...sim.all('town')].find((o) => o.name === 'gate'); sim.gods[1].quiet = 1e6; for (const p of [...sim.all('person')]) if (p.town === t.id && !p.named) sim.remove(p); for (let i = 0; i < 160; i++) sim.step(); rig.lookAt(262, 451, { dist: 30, instant: true }); });
  await grab(page, 'casket'); await expect(notes(page).filter({ hasText: 'wer zahlt' })).toBeVisible({ timeout: 60_000 }); await put(page, 'Pcasket'); await page.waitForTimeout(1500); expect(await way(page, 'q5')).toBe('');
  await grab(page, 'casket'); await page.waitForTimeout(600); await put(page, 'Pdesk'); await expect.poll(() => way(page, 'q5'), { timeout: 60_000 }).toBe('q5.b'); expect(await page.evaluate(() => window.game.sim.gods[0].flags.kasse)).toBe(1); expect(errors).toEqual([]);
});
