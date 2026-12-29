// Lands 5 and 6 of „Heimkehr“ in the browser: labels at things of the story, the light for the boats, the ferry that no hand takes yet.
import { expect, test } from '@playwright/test';

const start = async (page, land) => {
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`/?land=${land}&story=1&quality=low&lang=de`); await page.waitForFunction(() => window.game?.sim.tick > 3);
  const skip = page.locator('[data-test="scene-skip"]').first(); await skip.waitFor(); await skip.click();
  await page.evaluate(() => { const g = window.game; for (let i = 0; i < 40; i++) g.sim.step(); });
  return errors;
};
/** Camera and hand go to a place */
const go = (page, name, dist = 26) => page.evaluate(({ name, dist }) => { const g = window.game, p = g.sim.def.places[name]; g.rig.lookAt(p.x / 1000, p.z / 1000, { dist, instant: true }); g.sim.command({ type: 'hand', god: 0, x: p.x, z: p.z }); for (let i = 0; i < 5; i++) g.sim.step(); }, { name, dist });
const carry = (page, relic, name) => page.evaluate(({ relic, name }) => {
  const g = window.game, S = g.sim, e = [...S.all('relic')].find((r) => r.relic === relic), p = S.def.places[name], run = (n) => { for (let i = 0; i < n; i++) g.step(); };
  S.command({ type: 'grab', god: 0, target: e.id }); run(8); S.command({ type: 'release', god: 0, x: p.x, y: 0, z: p.z, vx: 0, vy: 0, vz: 0 }); run(30);
}, { relic, name });

test('the tower counts its stones, and the last one brings the boats in', async ({ page }) => {
  const errors = await start(page, 'blossom'), note = page.locator('[data-test="note-tower"]');
  await go(page, 'Ptower'); await expect(note).toHaveText('Laterne · 4 von 6 Steinen'); await expect(note).toBeVisible();
  await carry(page, 'stone5', 'Ptower'); await go(page, 'Ptower'); await expect(note).toHaveText('Laterne · 5 von 6 Steinen');
  await carry(page, 'stone6', 'Ptower'); await expect(page.locator('#app')).toContainText('Bleibt hinter mir, ich bring euch rein!', { timeout: 60_000 }); await expect(note).toHaveCount(0);
  expect(await page.evaluate(() => window.game.sim.gods[0].flags['trifle.blossom.k2'])).toBe(1); expect(errors).toEqual([]);
});

test('the easel says what it is, its new place why', async ({ page }) => {
  const errors = await start(page, 'blossom'); await go(page, 'Peasel'); await expect(page.locator('[data-test="note-easel"]')).toHaveText('Staffelei');
  await go(page, 'Pview'); await expect(page.locator('[data-test="note-viewpoint"]')).toHaveText('Von hier sieht man das rote Dach.'); await expect(page.locator('[data-test="note-easel"]')).toHaveCount(0);
  await carry(page, 'easel', 'Pview'); await expect(page.locator('#app')).toContainText('Sogar mein Fenster ist drauf!', { timeout: 60_000 }); expect(errors).toEqual([]);
});

test('the ferry lies in the north and waits for its hour', async ({ page }) => {
  const errors = await start(page, 'lake'); await go(page, 'Pferry2', 34); await expect(page.locator('[data-test="note-north"]')).toHaveText('Nordsteg · Nuri und die Kinder');
  expect(await page.evaluate(() => { const S = window.game.sim, e = [...S.all('relic')].find((r) => r.relic === 'boat'); return S.check({ type: 'grab', god: 0, target: e.id }); })).toBe('err.hand.target'); expect(errors).toEqual([]);
});

test('the list of names says what the falcon would do with it, and the falcon takes it', async ({ page }) => {
  const errors = await start(page, 'lake');
  await page.evaluate(() => { const g = window.game, S = g.sim, on = 18 * 600 - S.tick; for (const q of S.all('person')) if (q.named) q.born += on; S.tick += on; for (let i = 0; i < 80; i++) g.step(); });
  await go(page, 'Pnames'); await expect(page.locator('[data-test="note-names"]')).toHaveText('Marschbefehl · Zwölf Namen'); await expect(page.locator('[data-test="note-falcon"]')).toHaveText('Botenfalke von Mondsteg');
  await page.evaluate(() => { const g = window.game, e = [...g.sim.all('relic')].find((r) => r.relic === 'names'); g.sim.command({ type: 'grab', god: 0, target: e.id }); for (let i = 0; i < 8; i++) g.step(); });
  await expect(page.locator('[data-test="note-betray"]')).toHaveText('Dem Falken geben: Alle zwölf werden verhaftet. Du bekommst den Lohn.');
  await page.evaluate(() => { const g = window.game, p = g.sim.def.places.Pfalcon; g.sim.command({ type: 'release', god: 0, x: p.x, y: 0, z: p.z, vx: 0, vy: 0, vz: 0 }); for (let i = 0; i < 80; i++) g.step(); });
  expect(await page.evaluate(() => window.game.sim.sys.goals.rows.flown.s)).toBe(2); await expect(page.locator('[data-test="note-betray"]')).toHaveCount(0); expect(errors).toEqual([]);
});

test('whoever comes for a scene is a fine person close by', async ({ page }) => {
  const errors = await start(page, 'blossom'); await page.evaluate(() => { const g = window.game; for (let i = 0; i < 60; i++) g.step(); });
  const who = await page.evaluate(async () => { const g = window.game, near = g.world.views.find((v) => v.stats?.near).stats.near, e = [...g.sim.all('person')].find((p) => p.extra); g.rig.flight = null; g.rig.lookAt(e.x / 1000, e.z / 1000, { dist: 9, instant: true }); await new Promise((r) => setTimeout(r, 4000)); return near.stats.known.get(e.id)?.who?.person; });
  expect(who).toBeTruthy(); expect(errors).toEqual([]);
});
