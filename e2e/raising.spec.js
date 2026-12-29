// Raising the creature with one hand: holding it with mouse and finger, offering something else, calling it, its blanket.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const press = (page, isMobile, name) => (isMobile ? id(page, name).tap() : id(page, name).click());
/** Mouse or a real finger */
async function hand(page, isMobile) {
  const cdp = isMobile ? await page.context().newCDPSession(page) : null;
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], i) => ({ x, y, id: i })) });
  return isMobile ? { down: (x, y) => touch('touchStart', [x, y]), move: (x, y) => touch('touchMove', [x, y]), up: () => touch('touchEnd').catch(() => {}) }
    : { down: (x, y) => page.mouse.move(x, y).then(() => page.mouse.down()), move: (x, y) => page.mouse.move(x, y), up: () => page.mouse.up() };
}
const beast = (page) => page.evaluate(() => { const { sim, hud } = window.game, c = sim.get(hud.creature.id); return { act: c.act, thought: c.thought, grip: !!c.grip, halted: c.halted?.deed ?? '', lean: { ...c.lean }, x: c.x, z: c.z, leash: !!c.leash }; });
const sent = (page) => page.evaluate(() => window.sent.map((c) => c.type + (c.on === undefined ? '' : c.on)));
async function start(page) {
  await page.goto('/?land=village&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5 && window.game.hud.creature, null, { timeout: 90_000 });
  await page.evaluate(() => { const g = window.game, { command } = g; window.sent = []; g.command = (type, data) => { window.sent.push({ type, ...data }); return command.call(g, type, data); }; g.hud.selected = 0; });
}
/** The world runs or stands; the picture is left out where only the input counts, it takes seconds here */
const runs = (page, on) => page.evaluate((v) => { window.game.speed = v; }, on ? 1 : 0);
const drawn = (page, on) => page.evaluate((v) => { const { world } = window.game; if (v) delete world.frame; else world.frame = (dt, alpha) => world.lay(dt, alpha); }, on);
/** The middle of the creature on the screen, seen from so far */
const where = (page, dist) => page.evaluate((d) => {
  const { rig, sim, hud, handControl: h, input } = window.game, c = sim.get(hud.creature.id), met = [];
  rig.lookAt(c.x / 1000, c.z / 1000, { dist: d, instant: true }); rig.update(0); rig.camera.updateMatrixWorld();
  const p = rig.camera.position.clone().set(c.x / 1000, sim.terrain.heightAt(c.x, c.z) / 1000 + 1.5, c.z / 1000).project(rig.camera), x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight;
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const at = [x + i * 9, y + j * 9]; h.point(...input.ndc(...at)); if (h.entity?.entity?.id === c.id) met.push(at); }
  return met.length ? [0, 1].map((k) => met.reduce((sum, m) => sum + m[k], 0) / met.length) : [x, y];
}, dist);

test('kept still under the hand it is held, let go it takes something else instead', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await start(page);
  const { down, up } = await hand(page, isMobile);
  // it is up to something
  await page.evaluate(() => { const { sim, hud, god } = window.game, p = [...sim.all('person')].find((q) => !sim.check({ type: 'creatureUse', god, target: q.id, deed: 'greet' })); sim.command({ type: 'creatureUse', god, target: p.id, deed: 'greet' }); hud.selected = hud.creature.id; });
  await expect.poll(async () => (await beast(page)).act, { timeout: 60_000 }).toBe('greet');
  await runs(page, false); await drawn(page, false);
  await expect(async () => { await up(); await runs(page, true); await page.waitForTimeout(200); await runs(page, false); const [x, y] = await where(page, 30); await down(x, y); expect(await page.evaluate(() => window.game.handControl.act)).toBe('tool'); }).toPass({ timeout: 60_000 });
  await expect.poll(() => sent(page), { timeout: 30_000 }).toContain('creatureHold1');
  await runs(page, true);
  await expect.poll(async () => (await beast(page)).grip).toBe(true);
  await runs(page, false); await drawn(page, true);
  await expect(id(page, 'creature-thought')).toContainText('halte ja still');
  await expect(id(page, 'lesson-how')).toContainText('Atemzüge');
  await page.screenshot({ path: info.outputPath('held.png') });
  await drawn(page, false);
  await up();
  await expect.poll(() => sent(page)).toContain('creatureHold0');
  expect((await sent(page)).filter((t) => t === 'stroke')).toEqual([]);
  await runs(page, true);
  await expect.poll(async () => (await beast(page)).grip).toBe(false);
  await runs(page, false);
  const { halted } = await beast(page);
  expect(halted).not.toBe('');
  await expect(id(page, 'lesson-how')).toContainText('Essen oder Spielzeug');
  // food from the hand
  await page.evaluate(() => { const { sim, hud, god } = window.game, c = sim.get(hud.creature.id), p = sim.add({ kind: 'pile', res: 'food', amount: 400, x: c.x + 3000, z: c.z, rot: 0 }); sim.command({ type: 'hand', god, x: p.x, z: p.z }); sim.command({ type: 'grab', god, target: p.id }); window.meal = p.id; });
  await page.evaluate(() => { const { sim, god } = window.game, p = sim.get(window.meal), hand = sim.gods[god].hand; sim.step(); sim.command({ type: 'release', god, x: p.x, y: p.y ?? sim.terrain.heightAt(p.x, p.z) + 1000, z: p.z, vx: 0, vy: 0, vz: 0 }); sim.step(); window.left = hand.holds; });
  await runs(page, true);
  await expect.poll(async () => (await beast(page)).lean[halted] ?? 0, { timeout: 30_000 }).toBeLessThanOrEqual(-25);
  expect((await beast(page)).lean['eat.food']).toBeGreaterThan(0);
});

test('it comes when it is called, and its blanket is where it is at home', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await start(page);
  await press(page, isMobile, 'creature-open');
  await expect(id(page, 'call')).toBeVisible();
  const box = await id(page, 'call').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(isMobile ? 44 : 30);
  await page.screenshot({ path: info.outputPath('card.png') });
  const goal = await page.evaluate(() => { const { rig, sim, hud } = window.game, c = sim.get(hud.creature.id); rig.flight = null; rig.lookAt(c.x / 1000 + 18, c.z / 1000 + 6, { dist: 50, instant: true }); return [rig.x * 1000, rig.z * 1000]; });
  await press(page, isMobile, 'call');
  await expect.poll(() => sent(page)).toContain('creatureCall');
  await expect.poll(async () => { const { x, z } = await beast(page); return Math.hypot(x - goal[0], z - goal[1]); }, { timeout: 120_000 }).toBeLessThan(5000);
  await press(page, isMobile, 'blanket');
  await expect(id(page, 'toolbar')).toContainText('Lieblingsdecke');
  const [x, y] = [isMobile ? 200 : 420, isMobile ? 330 : 380];
  await expect(async () => { if (isMobile) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); expect(await sent(page)).toContain('creatureLeash'); }).toPass({ timeout: 60_000 });
  await expect.poll(async () => (await beast(page)).leash).toBe(true);
  await expect(id(page, 'blanket')).toContainText('einrollen');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: info.outputPath('blanket.png') });
});

test('the card tells trust and skills, an agreement is made with one tap, and a house is mended together', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await start(page);
  // it has broken something
  const house = await page.evaluate(() => { const { sim, hud } = window.game, c = sim.get(hud.creature.id), h = [...sim.all('building')].filter((b) => !b.site && b.town && b.type !== 'field' && b.type !== 'centre').sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; h.hp = Math.round(h.hp * 0.8); h.scar = 1; c.trust = 400; c.skills.build = 400; hud.selected = h.id; return h.id; });
  await expect(id(page, 'scar')).toContainText('deine Kreatur');
  await page.screenshot({ path: info.outputPath('scar.png') });
  await press(page, isMobile, 'card-close');
  await press(page, isMobile, 'creature-open');
  await expect(id(page, 'creature-trust')).toContainText('scheu');
  await press(page, isMobile, 'mind');
  await expect(id(page, 'skills')).toContainText('Bauen');
  await press(page, isMobile, 'deal-add');
  await press(page, isMobile, 'deal-eat.person');
  await expect(id(page, 'deals')).toContainText('Menschen isst man nicht.');
  await page.screenshot({ path: info.outputPath('deals.png') });
  await press(page, isMobile, 'undeal-eat.person');
  await expect(page.locator('[data-test="deals"]')).toHaveCount(0);
  // tapping the house with the creature chosen is the order
  await page.evaluate((h) => {
    const g = window.game, { rig, sim, input, handControl } = g, b = sim.get(h);
    // the builders of the town may have begun already: it is as broken as before
    b.repair = undefined; b.scar = 1; b.hp = Math.round(b.hp * 0.8);
    rig.lookAt(b.x / 1000, b.z / 1000, { dist: 40, instant: true }); rig.update(0); rig.camera.updateMatrixWorld();
    handControl.point(...input.ndc(innerWidth / 2, innerHeight / 2));
    g.hud.selected = g.hud.creature.id; g.select(h);
  }, house);
  await expect.poll(() => sent(page)).toContain('creatureUse');
  await page.evaluate((h) => { const g = window.game, { step } = g.sim; g.sim.step = function (...a) { const e = this.get(h); if (e) Object.assign(this.gods[0].hand, { x: e.x, z: e.z }); return step.apply(this, a); }; g.speed = 3; }, house);
  await expect.poll(() => page.evaluate((h) => { const b = window.game.sim.get(h); return b.scar ?? 0; }, house), { timeout: 200_000 }).toBe(0);
  expect(await page.evaluate(() => { const { sim, hud } = window.game; return sim.get(hud.creature.id).trust; })).toBeGreaterThan(400);
});

test('the card shows what has gone wrong and why, who sits with it, and whom it has become', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await start(page);
  await page.evaluate(() => { const { sim, hud } = window.game, c = sim.get(hud.creature.id); Object.assign(c.vices, { greed: 560, envy: 100 }); c.vexed.greed = sim.tick; Object.assign(c, { align: 320, trust: 900 }); });
  await press(page, isMobile, 'creature-open');
  await expect(id(page, 'vices')).toContainText('Gier');
  await expect(id(page, 'vices')).toContainText('eine Gewohnheit');
  await expect(id(page, 'vices')).not.toContainText('Missgunst');
  await expect(id(page, 'nature')).toContainText('Beschützerin');
  await press(page, isMobile, 'helper-flaum');
  await expect.poll(() => page.evaluate(() => { const { sim, hud } = window.game; return sim.get(hud.creature.id).helper; })).toBe('flaum');
  await expect(id(page, 'helper-flaum')).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: info.outputPath('helpers.png') });
  // beside itself it hears no order, and says so
  await page.evaluate(() => { const g = window.game, c = g.sim.get(g.hud.creature.id); c.act = ''; c.despair = 1000; c.wild = -1; });
  await expect.poll(() => page.evaluate(() => window.game.sim.get(window.game.hud.creature.id).frantic?.kind ?? '')).toBe('wild');
  expect(await page.evaluate(() => { const { sim, hud, god } = window.game, c = sim.get(hud.creature.id); return sim.check({ type: 'creatureCall', god, x: c.x, z: c.z }); })).toBe('err.creature.frantic');
});
