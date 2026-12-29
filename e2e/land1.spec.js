// Land 1 from the first moment to the farewell, played with the real mouse alone: pulling, turning, the wheel, carrying, the menu. The test reads where things are,
// it never moves them and sends no command.
import { expect, test } from '@playwright/test';
import { carry, drawn, holds, id, picture, pull, seen, show, turn, wheel } from './play.page.js';

/** What is open, and which rows are done */
const story = (page) => page.evaluate(() => { const g = window.game, { rows } = g.sim.sys.goals; return { tick: g.sim.tick, over: g.hud.over, open: g.hud.quests.filter((q) => !q.done).map((q) => q.id), done: Object.keys(rows).filter((k) => rows[k].s === 2) }; });
const isDone = (page, row, timeout = 60_000) => expect.poll(async () => (await story(page)).done.includes(row), { timeout, message: row }).toBe(true);
const isOpen = (page, row, timeout = 90_000) => expect.poll(async () => (await story(page)).open.includes(row), { timeout, message: row }).toBe(true);
/** Labels of what is asked for that can be seen now, at the edge of the picture too */
const labels = (page) => page.evaluate(() => [...document.querySelectorAll('.notes li.aim')].filter((e) => e.style.visibility === 'visible').map((e) => e.dataset.test));

/** Things as a person sees them: in metres, with the height at which one takes hold of them */
const relic = (page, name) => () => page.evaluate((n) => { const e = window.game.sim.list('relic').find((r) => r.relic === n); return e && { id: e.id, x: e.x / 1000, z: e.z / 1000, up: 0.8 }; }, name);
/** One after the other until the hand gets hold of one: a house or somebody else may stand before it */
const some = (page, find) => { let n = 0; return Object.assign(() => page.evaluate(find, n), { miss: () => { n++; } }); };
/** Trees one can take, the closest to the town first */
const tree = (page) => some(page, (n) => {
  const { sim } = window.game, t = sim.def.places.town, l = sim.near(t.x, t.z, 60000, 'tree').filter((e) => e.heldBy === undefined && !e.named && e.size > 700).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z)), e = l[n % l.length];
  return e && { id: e.id, x: e.x / 1000, z: e.z / 1000, up: 3 };
});
/** Grown-ups without a task who stand in the open, those who stand still first */
const idler = (page) => some(page, (n) => {
  const { sim, god } = window.game, town = sim.list('town').find((t) => t.god === god), year = 1200, l = sim.list('person').filter((p) => p.town === town.id && !p.named && !p.disciple && !p.door && p.heldBy === undefined && p.act !== 'sleep' && sim.tick - p.born > 18 * year && sim.tick - p.born < 45 * year);
  const e = l.sort((a, b) => (a.path ? 1 : 0) - (b.path ? 1 : 0) || Math.hypot(a.x - town.x, a.z - town.z) - Math.hypot(b.x - town.x, b.z - town.z))[n % l.length];
  return e && { id: e.id, x: e.x / 1000, z: e.z / 1000, up: 0.9 };
});
/** The bright circle of the open request: what is let go in it counts */
const circle = (page, quest, name) => () => page.evaluate(([q, n]) => { const { world } = window.game, m = world.views.find((v) => v.stats?.pools?.[0]?.name === 'pool').stats.lit().find((p) => p.name === `${q}.${n}`); return m && { x: m.x / 1000, z: m.z / 1000 }; }, [quest, name]);
const place = (x, z) => async () => ({ x, z });
/** One press on the number changes it */
async function speed(page, n) { for (let i = 0; i < 4 && (await id(page, 'speed').textContent()).trim() !== `${n}×`; i++) await id(page, 'speed').click(); }

async function begin(page) {
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto('/?land=beach&story=1&seed=1&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 12 && window.game.hud.dialog, null, { timeout: 90_000 });
  await picture(page, false);
}

test.describe('land 1 with the mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'the mouse; fingers: firststeps.spec.js');

  test('nobody shown how, everybody shown where: from the first pull to the farewell', async ({ page }, info) => {
    test.setTimeout(1_500_000);
    const errors = [], shot = async (name) => { await picture(page, true); await drawn(page, 2); await page.screenshot({ path: info.outputPath(`${name}.png`) }); await picture(page, false); }; page.on('pageerror', (e) => errors.push(String(e)));
    await begin(page);
    await isOpen(page, 't01'); expect(await holds(page)).toBe(0);
    await shot('start');

    // ---------- how to get about ----------
    await expect(async () => { await pull(page, 60, 170); expect((await story(page)).done).toContain('t01'); }).toPass();
    await isOpen(page, 't02'); await expect(async () => { await turn(page, 160); expect((await story(page)).done).toContain('t02'); }).toPass();
    await isOpen(page, 't03'); await expect(async () => { await wheel(page, -3); expect((await story(page)).done).toContain('t03'); }).toPass();

    // ---------- the table ----------
    await isOpen(page, 't1');
    await expect.poll(() => labels(page)).toEqual(expect.arrayContaining([expect.stringContaining('t1.table'), expect.stringContaining('t1.square')]));
    // wherever one looks, the way there is told
    await expect(async () => { await pull(page, 220, -40); await drawn(page, 2); expect(await page.locator('.notes li.away').count()).toBe(2); }).toPass({ timeout: 60_000 }); expect(await labels(page)).toHaveLength(2); await shot('away');
    await turn(page, -160); await wheel(page, 4);
    await shot('table');
    await carry(page, relic(page, 'table'), circle(page, 't1', 'square')); await isDone(page, 't1');

    // ---------- wood ----------
    await isOpen(page, 't2'); await shot('wood');
    for (let i = 0; i < 4 && !(await story(page)).done.includes('t2'); i++) { await carry(page, tree(page), circle(page, 't2', 'centre')); await page.waitForTimeout(800); }
    await isDone(page, 't2');

    // ---------- a villa, then more hands and wood for it ----------
    await isOpen(page, 't3'); await villa(page); await shot('site');
    for (let i = 0; i < 3; i++) await carry(page, idler(page), beside(page));
    await speed(page, 4); await isDone(page, 't3', 240_000); await speed(page, 1);

    // ---------- the creature ----------
    await isOpen(page, 't4');
    await expect(async () => { await stroke(page); expect((await story(page)).done).toContain('t4'); }).toPass({ timeout: 180_000 });

    // ---------- two at work, one at the altar ----------
    await isOpen(page, 't5'); await wheel(page, 3); for (const name of ['field', 'woods']) await appoint(page, 't5', name); await isDone(page, 't5');
    await isOpen(page, 't6'); await shot('altar');
    await appoint(page, 't6', 'altar'); await isDone(page, 't6');

    // ---------- 31 people: beds for them, then time ----------
    await isOpen(page, 'goal', 120_000);
    await shot('goal');
    for (let i = 0; i < 2; i++) await carry(page, tree(page), centre);
    await villa(page); for (let i = 0; i < 3; i++) await carry(page, idler(page), beside(page));
    await speed(page, 4);
    await expect.poll(async () => (await story(page)).done.includes('goal'), { timeout: 900_000, intervals: [3000] }).toBe(true);
    // the farewell is read to its end
    await expect(async () => { if (await id(page, 'scene').count()) await id(page, 'dialogue-next').click(); expect((await story(page)).over).toBe('won'); await expect(page.locator('.end')).toBeVisible({ timeout: 1000 }); }).toPass({ timeout: 180_000 });
    await shot('end');
    expect(errors).toEqual([]);
  });
});

const centre = place(252, 298);
/** Somebody into the bright circle; it goes out as soon as it has worked. Who turns out to be too old for work is left there and the next one is taken, as a person would do */
async function appoint(page, quest, name) {
  const who = idler(page);
  await expect(async () => { if (await circle(page, quest, name)()) { await carry(page, who, circle(page, quest, name)); who.miss(); await page.waitForTimeout(1200); } expect(await circle(page, quest, name)()).toBeFalsy(); }).toPass({ timeout: 180_000 });
}
/** Right beside the wall of the site */
const beside = (page) => () => page.evaluate(() => { const b = window.game.sim.list('building').find((e) => e.site); if (!b) return { x: 252, z: 312 }; const a = (b.rot * Math.PI) / 2048, d = b.d / 2000 + 1.2; return { x: b.x / 1000 + Math.sin(a) * d, z: b.z / 1000 + Math.cos(a) * d }; });
/** Out of the menu, onto one of the places that shine */
async function villa(page) {
  const sites = () => page.evaluate(() => window.game.sim.list('building').filter((b) => b.type === 'villa').length), before = await sites();
  await show(page, async () => [{ x: 252, z: 314 }]); await wheel(page, 2);
  await expect(async () => {
    if (!(await page.locator('.build-sheet').count())) await id(page, 'build-open').click();
    if (!(await id(page, 'build-villa').count())) await id(page, 'group-home').click();
    const tile = await id(page, 'build-villa').boundingBox(); await page.mouse.move(tile.x + tile.width / 2, tile.y + 20); await page.mouse.down(); await page.mouse.move(tile.x + tile.width / 2, tile.y - 60, { steps: 4 });
    // where the outline turns green
    const { width: w, height: h } = page.viewportSize(); let good = false; await page.mouse.move(w * 0.5, h * 0.3); await page.waitForTimeout(600);
    const spots = await page.evaluate(() => (window.game.handControl.tool?.spots ?? []).map((s) => ({ x: s.x / 1000, z: s.z / 1000 })));
    const tries = [...(await Promise.all(spots.map((s) => seen(page, s)))).filter((s) => s.on && s.free), ...[0.3, 0.45, 0.6].flatMap((v) => [0.5, 0.35, 0.65, 0.22, 0.78].map((u) => ({ x: w * u, y: h * v })))];
    for (const s of tries) { await page.mouse.move(s.x, s.y, { steps: 2 }); await drawn(page, 2); if (await page.evaluate(([x, y]) => { const g = window.game, t = g.handControl.tool; return t?.placed && !t.code && document.elementFromPoint(x, y) === g.canvas; }, [s.x, s.y])) { good = true; break; } }
    await page.mouse.up(); expect(good).toBe(true); await expect.poll(sites, { timeout: 8000 }).toBe(before + 1);
  }).toPass({ timeout: 120_000 });
  if (await page.locator('.build-sheet').count()) await id(page, 'build-open').click();
}
/** Slowly over the back of the creature, pressed */
async function stroke(page) {
  const beast = async () => [await page.evaluate(() => { const c = window.game.sim.list('creature').find((e) => e.god === 0); return { x: c.x / 1000, z: c.z / 1000, up: 1.2 }; })];
  await show(page, beast); if (await page.evaluate(() => window.game.rig.dist > 45)) { await wheel(page, -3); await show(page, beast); }
  const [at] = [await seen(page, (await beast())[0])]; await page.mouse.move(at.x, at.y); await page.mouse.down();
  for (let i = 1; i <= 14; i++) { await page.mouse.move(at.x + (i % 2 ? 14 : -14), at.y); await drawn(page, 1); }
  await page.mouse.up(); await page.waitForTimeout(300);
}
