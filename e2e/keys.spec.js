// With real keys, mouse and fingers: keys of one's own, the camera, menus, platoons and the strongest opponent by key.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
/** Pictures drawn in software are slow: a click straight on the element does not wait for a quiet frame */
const press = (page, name) => id(page, name).evaluate((e) => { e.focus(); e.click(); });
const store = (page, name) => page.evaluate((n) => Object.entries(localStorage).find(([k]) => k.endsWith(`.${n}`))?.[1] ?? null, name);
const arrived = (page, at, most = 400) => page.waitForFunction(([p, d]) => { const r = window.game.rig; return !r.flight && Math.hypot(r.x - p.x, r.z - p.z) < 3 && r.dist < d; }, [at, most]);
const away = (page) => page.evaluate(() => window.game.rig.lookAt(300, 300, { dist: 70, instant: true }));
const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && /Vue|TypeError|shader/i.test(m.text())) errors.push(m.text().slice(0, 300)); }); return errors; };
async function settings(page) { await press(page, 'pause'); await press(page, 'pause-settings'); await expect(id(page, 'keys')).toBeVisible(); await page.evaluate(() => { for (const n of ['keys', 'camera']) document.querySelector(`[data-test="${n}"]`).open = true; }); }
/** Every button is large enough for a finger, inside the picture, and holds its text; asked in one go, each question waits for a frame */
async function large(page, selector, least) {
  const all = await page.locator(selector).evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return { name: e.dataset.test, size: Math.min(r.width, r.height), inside: r.left >= 0 && r.right <= innerWidth, fits: e.scrollWidth <= e.clientWidth + 1 }; }));
  expect(all.length).toBeGreaterThanOrEqual(least);
  expect(all.filter((b) => b.size < 43.9 || !b.inside || !b.fits)).toEqual([]);
}
async function start(page, isMobile) {
  if (!isMobile) await page.setViewportSize({ width: 900, height: 620 });
  await page.goto('/?land=arena&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  await page.evaluate(() => { window.game.speed = 0; });
}
async function out(page) { await press(page, 'settings-close'); await page.evaluate(() => { window.game.hud.paused = false; }); await expect(page.locator('dialog[open]')).toHaveCount(0); }

test('menus, platoons and the strongest opponent by key', async ({ page, isMobile }, info) => {
  test.setTimeout(235_000);
  const errors = watch(page), shot = (name) => page.screenshot({ path: info.outputPath(`${name}.png`) });
  await start(page, isMobile);

  // 3: open and close
  for (const [key, seen] of [['b', '.build-sheet'], ['m', '.miracle-sheet'], ['l', '[data-test="card"]'], ['v', '[data-test="shop"]']]) {
    await page.keyboard.press(key); await expect(page.locator(seen), key).toHaveCount(1);
    await page.keyboard.press(key); await expect(page.locator(seen), key).toHaveCount(0);
  }
  const tasks = await id(page, 'quests').count();
  await page.keyboard.press('j');
  if (tasks) { await expect(page.locator('.quest-list')).toHaveCount(1); await page.keyboard.press('j'); await expect(page.locator('.quest-list')).toHaveCount(0); } else await expect(id(page, 'hint')).toBeVisible();

  // 4: platoons
  const own = await page.evaluate(() => window.game.hud.troops.map((q) => q.id));
  expect(own.length).toBeGreaterThan(1);
  const chosen = () => page.evaluate(() => window.game.hud.selected);
  await page.keyboard.press('i'); expect(await chosen()).toBe(own[0]);
  await page.keyboard.press('i'); expect(await chosen()).toBe(own[1]);
  await page.keyboard.press('u'); expect(await chosen()).toBe(own[0]);
  await expect(id(page, 'troop-go')).toContainText('Dorthin');
  await large(page, '.troop-panel button', 4);
  await shot('platoon');
  await page.evaluate(() => { window.game.hud.selected = 0; });

  // 5: the opponent; fingers find him behind the target
  const foe = await page.evaluate(() => { const { sim } = window.game, t = [...sim.all('town')].filter((o) => o.god > 0); return t.map((o) => ({ x: o.x / 1000, z: o.z / 1000 })); });
  expect(foe.length).toBeGreaterThan(0);
  await away(page);
  if (isMobile) { await press(page, 'ways'); await press(page, 'way-enemy'); } else await page.keyboard.press('x');
  await page.waitForFunction((l) => { const r = window.game.rig; return !r.flight && l.some((p) => Math.hypot(r.x - p.x, r.z - p.z) < 3); }, foe);
  await page.waitForTimeout(700);
  await page.evaluate(() => { for (let i = 0; i < 2; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', key: 'x', bubbles: true, cancelable: true })); });
  await page.waitForFunction(() => { const r = window.game.rig; return !r.flight && r.dist < 30; });
  expect(errors).toEqual([]);
});

test('keys are changed, swapped and put back, the camera obeys', async ({ page, isMobile }, info) => {
  test.setTimeout(235_000);
  const errors = watch(page), shot = (name) => page.screenshot({ path: info.outputPath(`${name}.png`) });
  await start(page, isMobile);

  // 1: B belongs to somebody, O to nobody
  await settings(page);
  await press(page, 'key-sign'); await page.keyboard.press('Enter');
  await expect(id(page, 'key-ask')).toContainText('unverrückbar');
  await page.keyboard.press('b');
  await expect(id(page, 'key-ask')).toContainText('„Bauen“');
  await id(page, 'key-ask').scrollIntoViewIfNeeded(); await shot('swap');
  await press(page, 'key-swap');
  await expect(id(page, 'key-sign')).toHaveText('B'); await expect(id(page, 'key-build')).toHaveText('G');
  await press(page, 'key-pause'); await page.keyboard.press('Escape');
  await expect(id(page, 'key-pause')).toHaveText('Leertaste'); await expect(id(page, 'keys')).toBeVisible(); // only the waiting ended
  await press(page, 'key-pause'); await page.keyboard.press('o'); await expect(id(page, 'key-pause')).toHaveText('O');
  await large(page, '.board .key-cap', 25);
  expect(await page.locator('.modal').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  // 2
  for (const [k, v] of [['move', 200], ['turn', 50]]) await id(page, `camera-${k}`).fill(String(v));
  await press(page, 'camera-backMove');
  await id(page, 'camera').scrollIntoViewIfNeeded(); await shot('camera');
  expect(JSON.parse(await store(page, 'keys')).own.build).toEqual(['KeyG']); expect(await store(page, 'camera.move')).toBe('200');
  await out(page);
  await page.keyboard.press('g'); await expect(page.locator('.build-sheet')).toHaveCount(1);
  await page.keyboard.press('g'); await expect(page.locator('.build-sheet')).toHaveCount(0);
  await page.keyboard.press('o'); await expect.poll(() => page.evaluate(() => window.game.hud.paused)).toBe(true);
  await page.evaluate(() => { window.game.hud.paused = false; });

  // the land pulled by hand or finger, with this camera and with the usual one
  const pull = async () => {
    await page.evaluate(() => { const { rig } = window.game; rig.calm = { matches: true }; rig.yaw = 0; rig.pitch = 1; rig.lookAt(256, 256, { dist: 80, instant: true }); });
    await page.waitForTimeout(300);
    const { width, height } = page.viewportSize(), y = height * 0.45, x = width * 0.4;
    // from a place on bare ground, so that nothing is lifted
    if (isMobile) { const cdp = await page.context().newCDPSession(page), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }); await send('touchStart', [{ x, y, id: 1 }, { x: x + 60, y, id: 2 }]); for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: x + i * 8, y, id: 1 }, { x: x + 60 + i * 8, y, id: 2 }]); await send('touchEnd', []); } else { await page.evaluate(([a, b]) => { const { canvas } = window.game, fire = (type, px, buttons) => canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', clientX: px, clientY: b, buttons })); window.game.handControl.press = () => 'land'; fire('pointerdown', a, 1); for (let i = 1; i <= 8; i++) fire('pointermove', a + i * 8, 1); fire('pointerup', a + 64, 0); delete window.game.handControl.press; }, [x, y]); }
    await page.waitForTimeout(400);
    return page.evaluate(() => window.game.rig.x - 256);
  };
  const mine = await pull();
  await settings(page);
  await press(page, 'keys-reset');
  await expect(id(page, 'key-build')).toHaveText('B'); await expect(id(page, 'key-pause')).toHaveText('Leertaste');
  expect(await store(page, 'keys')).toBe(null);
  await id(page, 'camera-move').fill('100'); await press(page, 'camera-backMove');
  await out(page);
  const usual = await pull();
  expect(usual).toBeLessThan(-1);
  expect(mine / usual).toBeGreaterThan(-2.4); expect(mine / usual).toBeLessThan(-1.6);
  expect(await page.evaluate(() => window.game.guard.fatal)).toBeFalsy();
  expect(errors).toEqual([]);
});

test('on a narrow phone every sign at the top is large enough for a finger, and inside the picture', async ({ page, isMobile }, info) => {
  test.skip(!isMobile, 'a matter of phones');
  test.setTimeout(200_000);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?land=arena&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  // the longest numbers a town writes, and somebody goes hungry
  await page.evaluate(() => { const { sim, hud } = window.game, t = [...sim.all('town')].find((o) => o.god === 0); window.game.speed = 0; Object.assign(t.stock, { food: 9876, wood: 9999, ore: 8888 }); sim.gods[0].tribute = 123456; hud.selected = hud.troops[0].id; });
  await expect(id(page, 'stat-wood')).toContainText(/9999/);
  for (const [w, h] of [[320, 568], [360, 740]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    const chips = await page.locator('.strip .chip').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(), n = e.querySelector('.num').getBoundingClientRect(); return { name: e.dataset.test, w: r.width, h: r.height, left: r.left, right: r.right, fits: n.left >= r.left - 1 && n.right <= r.right + 1, seen: e.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)) }; }));
    expect(chips.length).toBe(7);
    for (const c of chips) { expect(c.w, `${w} ${c.name}`).toBeGreaterThanOrEqual(43.9); expect(c.h, c.name).toBeGreaterThanOrEqual(43.9); expect(c.left).toBeGreaterThanOrEqual(0); expect(c.right).toBeLessThanOrEqual(w); expect(c.fits, `${w} ${c.name}`).toBe(true); expect(c.seen, `${w} ${c.name} is covered`).toBe(true); }
    const row = chips.slice(0, 5); row.forEach((c, i) => { if (i) expect(c.left, c.name).toBeGreaterThanOrEqual(row[i - 1].right - 1); });
    await large(page, '.troop-panel button', 4);
    await page.screenshot({ path: info.outputPath(`narrow-${w}.png`) });
  }
});
