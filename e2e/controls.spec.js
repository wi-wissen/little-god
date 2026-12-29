// With real keys, mouse and fingers: quick ways, numbered platoons, and the hand instead of the menu.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const rig = (page) => page.evaluate(() => { const { x, z, dist, flight } = window.game.rig; return { x, z, dist, flies: !!flight }; });
/** The flight has ended there (metres) */
const arrived = (page, at, most = 400) => page.waitForFunction(([p, d]) => { const r = window.game.rig; return !r.flight && Math.hypot(r.x - p.x, r.z - p.z) < 3 && r.dist < d; }, [at, most]);
/** Two presses in a row: frames of the software picture take so long that separate ones could lie too far apart */
const twice = (page, code, more) => page.evaluate(([c, m]) => { for (let i = 0; i < 2; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true, cancelable: true, ...m })); }, [code, more]);
const away = (page) => page.evaluate(() => window.game.rig.lookAt(300, 300, { dist: 70, instant: true }));

/** Press, rest, move, let go: with the mouse, or with a finger through the real touch events. */
async function pull(page, touch, from, to, rest = 0, before = null) {
  const steps = Array.from({ length: 10 }, (_, i) => ({ x: from.x + ((to.x - from.x) * (i + 1)) / 10, y: from.y + ((to.y - from.y) * (i + 1)) / 10 }));
  if (touch) {
    const cdp = await page.context().newCDPSession(page), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [from]); if (rest) await before();
    for (const p of steps) await send('touchMove', [p]);
    await page.waitForTimeout(300);
    return () => send('touchEnd', []);
  }
  await page.mouse.move(from.x, from.y); await page.mouse.down(); if (rest) await before();
  for (const p of steps) await page.mouse.move(p.x, p.y);
  await page.waitForTimeout(300);
  return () => page.mouse.up();
}

async function open(page, isMobile, land) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|Vue/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  if (!isMobile) await page.setViewportSize({ width: 900, height: 560 }); // software WebGL: fewer pixels, quicker frames
  await page.goto(`/?land=${land}&lang=de&quality=low`);
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  return errors;
}

test('quick ways: centre, creature, remembered places, platoons, and laying down', async ({ page, isMobile }, info) => {
  test.setTimeout(420_000);
  const errors = await open(page, isMobile, 'arena'), at = await page.evaluate(() => {
    const { game } = window, { sim } = game, own = (kind) => { const o = [...sim.all(kind)].find((e) => e.god === 0); return { id: o.id, x: o.x / 1000, z: o.z / 1000 }; };
    game.speed = 0; // everybody stays where they are, the picture lives on
    return { town: own('town'), creature: own('creature'), q: own('platoon') };
  });
  const way = async (key, name, times = 1) => { if (isMobile) { const b = id(page, name); if (times === 2) await b.dblclick(); else await b.click(); } else if (times === 1) await page.keyboard.press(key); else await twice(page, `Key${key.toUpperCase()}`, { key }); };
  // 1 and 2
  await away(page);
  if (isMobile) await id(page, 'ways').tap();
  await way('z', 'way-centre'); await arrived(page, at.town);
  await page.waitForTimeout(600);
  await way('z', 'way-centre', 2); await arrived(page, at.town, 30);
  await away(page);
  await way('k', 'way-creature', 2); await arrived(page, at.creature, 40);
  // 3
  await page.evaluate(() => window.game.rig.lookAt(230, 240, { dist: 50, instant: true }));
  await way('Alt+Digit4', 'mark-4');
  await expect.poll(() => page.evaluate(() => window.game.hud.marks.length)).toBe(1);
  if (isMobile) {
    for (const b of await page.locator('.places-panel button, [data-test="ways"]').all()) { const r = await b.boundingBox(); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44); }
    await page.screenshot({ path: info.outputPath('ways.png') });
  }
  await away(page);
  await way('Shift+Digit4', 'mark-4'); await arrived(page, { x: 230, z: 240 });
  expect((await page.evaluate(() => window.game.extra().quick.marks))[0]).toMatchObject({ n: 4, x: 230000, z: 240000 });
  expect(await page.evaluate(() => window.game.speed)).toBe(0);
  if (isMobile) { await id(page, 'ways').tap(); await expect(id(page, 'ways-panel')).toHaveCount(0); }
  // 4
  const { q } = at;
  await expect.poll(() => page.evaluate(() => window.game.hud.troops.map((t) => t.no))).toEqual([1, 2, 3]);
  await away(page);
  if (isMobile) await id(page, `troop-${q.id}`).dblclick(); else { await page.keyboard.press('Control+Digit1'); await twice(page, 'Digit1', { key: '1', ctrlKey: true }); }
  await arrived(page, q);
  expect(await page.evaluate(() => window.game.hud.selected)).toBe(q.id);
  await expect(page.locator('.troop-no')).toHaveText(['1', '2', '3']);
  await page.evaluate(() => { window.game.hud.selected = 0; });
  await page.waitForTimeout(500);
  await page.screenshot({ path: info.outputPath('flag.png') });
  // 5
  await page.evaluate(() => { const { sim } = window.game, h = sim.gods[0].hand; Object.assign(h, { res: 'wood', amount: 400 }); window.game.speed = 1; });
  await expect(id(page, 'hand-load')).toBeVisible();
  if (isMobile) await id(page, 'hand-down').tap(); else await page.keyboard.press('Backspace');
  await page.waitForFunction(() => window.game.sim.gods[0].hand.amount === 0);
  expect(await page.evaluate(() => window.game.guard.fatal)).toBeFalsy();
  expect(errors).toEqual([]);
});

test('the hand: the sky turns the day, a house is pulled out once more, a wall goes on', async ({ page, isMobile }, info) => {
  test.setTimeout(420_000);
  const errors = await open(page, isMobile, 'village'), { width, height } = page.viewportSize();
  // 6: close to the ground the sky is in the picture
  await page.evaluate(() => { const { rig } = window.game; rig.pitch = 0.3; rig.lookAt(rig.x, rig.z, { dist: 14, instant: true }); });
  await page.waitForTimeout(500);
  // a place where nothing stands before the sky, and nothing of the interface lies on the way
  const sky = await page.evaluate(([w, h]) => {
    const { canvas, rig, handControl: hand } = window.game, free = (x, y) => document.elementFromPoint(x, y) === canvas;
    for (let turn = 0; turn < 12; turn++, rig.yaw += Math.PI / 6) for (let y = Math.round(h * 0.4); y > h * 0.1; y -= 8) for (let x = w * 0.3; x < w * 0.72; x += w * 0.06) {
      if (!free(x, y) || !free(x + w * 0.2, y)) continue;
      const over = [y, y + 12].map((v) => { hand.point((x / w) * 2 - 1, 1 - (v / h) * 2); return !hand.ground && !hand.entity && !hand.float; });
      if (over[0] && over[1]) return { x, y };
    }
    return null;
  }, [width, height]);
  expect(sky).toBeTruthy();
  const { x, y } = sky, wide = width * 0.2;
  const day = () => page.evaluate(() => { const { sim } = window.game; return (sim.tick + (sim.sys.clock?.shift ?? 0)) % 4800 / 4800; });
  const shift = () => page.evaluate(() => window.game.sim.sys.clock?.shift ?? 0);
  expect(await shift()).toBe(0);
  let end = await pull(page, isMobile, { x, y }, { x: x + wide, y });
  await page.waitForFunction(() => window.game.sim.sys.clock?.shift > 0);
  await page.screenshot({ path: info.outputPath('sky.png') });
  await end();
  const first = await shift();
  expect(await day()).toBeGreaterThan(0);
  end = await pull(page, isMobile, { x, y }, { x: x - wide / 2, y }); await end(); // the other way it goes on as well
  await page.waitForFunction((s) => window.game.sim.sys.clock.shift > s, first);
  // 7: a house seen from above, held and pulled aside
  const spot = await page.evaluate(() => {
    const { game } = window, { sim, rig } = game, b = [...sim.all('building')].find((o) => o.type === 'villa' && !o.site && sim.get(o.town)?.god === 0);
    if (!b) return null;
    rig.pitch = 1.1; rig.lookAt(b.x / 1000, b.z / 1000, { dist: 60, instant: true });
    return b.id;
  });
  expect(spot).toBeTruthy();
  await page.waitForTimeout(600);
  const from = { x: width / 2, y: height / 2 };
  end = await pull(page, isMobile, from, { x: width / 2 + Math.min(130, width * 0.4), y: height / 2 + 70 }, 1, () => page.waitForFunction(() => window.game.hud.hint?.key === 'ui.copy' || window.game.input.main?.copy));
  expect(await page.evaluate(() => window.game.tools.tool?.type)).toBe('villa');
  await page.screenshot({ path: info.outputPath('copy.png') });
  await end();
  await page.evaluate(() => window.game.tools.stop());
  // 9: two pieces of road without choosing the tool again
  await page.evaluate(() => window.game.tools.start('road'));
  for (const k of [0, 1]) { end = await pull(page, isMobile, { x: width * 0.35, y: height * (0.4 + k * 0.1) }, { x: width * 0.6, y: height * (0.4 + k * 0.1) }); await end(); }
  await expect(id(page, 'toolbar')).toBeVisible();
  await id(page, 'tool-cancel').click();
  await expect(id(page, 'toolbar')).toHaveCount(0);
  expect((await rig(page)).flies).toBe(false);
  expect(await page.evaluate(() => window.game.guard.fatal)).toBeFalsy();
  expect(errors).toEqual([]);
});

test('an open card is never covered by the buttons at the edge', async ({ page, isMobile }, info) => {
  test.setTimeout(420_000);
  const errors = await open(page, isMobile, 'arena');
  await page.evaluate(() => { const { game } = window, { sim } = game, g = sim.gods[0]; game.speed = 0; for (const i of ['hand.several', 'hand.ghost']) if (!g.unlocked.includes(i)) g.unlocked.push(i); });
  for (const size of isMobile ? [null, { width: 800, height: 360 }] : [{ width: 1280, height: 720 }, { width: 800, height: 560 }]) {
    if (size) await page.setViewportSize(size);
    for (const kind of ['creature', 'centre', 'person']) {
      await page.evaluate((k) => { const { game } = window, { sim } = game; game.hud.selected = [...sim.all(k === 'centre' ? 'building' : k)].find((e) => (k === 'centre' ? e.type === k && sim.get(e.town).god === 0 : k === 'person' ? !e.platoon : e.god === 0)).id; }, kind);
      await page.waitForFunction((k) => window.game.hud.picked?.kind === (k === 'centre' ? 'town' : k) && !!document.querySelector('[data-test="card"]'), kind);
      if (kind === 'creature') await page.screenshot({ path: info.outputPath(`card-${size?.width ?? 'phone'}.png`) });
      // whatever lies on the card at any of these points belongs to the card
      expect(await page.evaluate(() => {
        const card = document.querySelector('[data-test="card"]'), r = card.getBoundingClientRect(), over = new Set();
        for (let i = 0; i <= 12; i++) for (let k = 0; k <= 24; k++) { const e = document.elementFromPoint(r.left + 8 + ((r.width - 16) * i) / 12, r.top + 8 + ((r.height - 16) * k) / 24); if (!card.contains(e)) over.add(e?.closest('[data-test]')?.dataset.test ?? e?.className ?? 'nothing'); }
        return [...over];
      }), `${kind} ${size?.width ?? ''}`).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});
