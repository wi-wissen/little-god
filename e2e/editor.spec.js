// World editor (?editor=1): raise land, put down a village, try the world, come back with nothing lost, take it back.
import { expect, test } from '@playwright/test';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
/** Screen point of a place (mm) in the editor */
const screen = (page, at) => page.evaluate(({ x, z }) => {
  const { world, sim, canvas } = window.editor, v = world.camera.position.clone().set(x / 1000, sim.terrain.heightAt(x, z) / 1000, z / 1000).project(world.camera);
  return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight };
}, at);
const state = (page, at) => page.evaluate(({ x, z }) => {
  const { history: h, sim } = window.editor;
  return { height: sim.terrain.heightAt(x, z), towns: h.world.things.filter((t) => t.kind === 'town').map((t) => t.name), steps: h.back.length };
}, at);

test('a phone gets a friendly note, the game itself knows nothing of the editor', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'only phones are too small');
  await page.goto('/?editor=1&lang=de');
  await expect(id(page, 'ed-small')).toContainText('Tablet');
  await expect(id(page, 'ed-start')).toHaveCount(0);
  // Its only way on is the game, not the website in front of it
  await page.locator('[data-test="ed-small"] a').click();
  await expect(page).toHaveURL(/\/(play|spielen)\/\?lang=de$/);
});

test('from the game to the editor and back, in both languages, never to the website', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones only get the note');
  for (const [path, lang] of [['play', 'en'], ['spielen', 'de']]) {
    await page.goto(`/${path}/?lang=${lang}`);
    await id(page, 'build-worlds').click();
    await expect(id(page, 'ed-start')).toBeVisible();
    await id(page, 'ed-to-game').click();
    await expect(page).toHaveURL(new RegExp(`/${path}/\\?lang=${lang}$`));
    await expect(id(page, 'build-worlds')).toBeVisible();
  }
});

test('raise land, place a village, try, back, undo', async ({ page, isMobile }) => {
  test.skip(isMobile, 'building needs a tablet or more');
  test.setTimeout(400_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|Vue|\[game\]/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.setViewportSize({ width: 900, height: 600 }); // software WebGL: fewer pixels, quicker frames
  await page.goto('/?editor=1&lang=de&quality=low');
  await id(page, 'ed-new-island').click();
  await page.waitForFunction(() => window.editor?.world.renderer.info.render.frame > 2, null, { timeout: 90_000 });
  await expect(id(page, 'ed-undo')).toBeDisabled();

  // Free ground beside the town, in the middle of the picture
  const hill = { x: 256_000, z: 350_000 }, spot = { x: 190_000, z: 330_000 };
  await page.evaluate(({ x, z }) => window.editor.rig.lookAt(x / 1000, z / 1000, { dist: 90, instant: true }), hill);
  await page.waitForTimeout(500);
  const before = await state(page, hill);
  await id(page, 'ed-tool-raise').click();
  const p = await screen(page, hill);
  await page.mouse.move(p.x, p.y); await page.mouse.down();
  await page.waitForFunction(({ at, h }) => window.editor.sim.terrain.heightAt(at.x, at.z) > h + 1000, { at: hill, h: before.height });
  await page.mouse.up();
  await expect(id(page, 'ed-undo')).toBeEnabled();
  const raised = await state(page, hill);
  expect(raised.steps).toBe(1);

  await id(page, 'ed-part-things').click(); await id(page, 'ed-tool-village').click(); await id(page, 'ed-size-small').click();
  await page.evaluate(({ x, z }) => window.editor.rig.lookAt(x / 1000, z / 1000, { dist: 90, instant: true }), spot);
  await page.waitForTimeout(500);
  const q = await screen(page, spot);
  await page.mouse.click(q.x, q.y);
  await expect(id(page, 'ed-thing')).toBeVisible();
  await id(page, 'ed-name').fill('Tiefes Tal'); await id(page, 'ed-name').press('Enter');
  await expect.poll(async () => (await state(page, hill)).towns).toEqual(['home', 'Tiefes_Tal']);
  // … and it is drawn: every building of the world has its place in the picture
  const drawn = () => page.evaluate(() => { const { world, sim } = window.editor; return [world.views.find((v) => v.stats?.recs?.size && [...v.stats.recs.values()][0].b)?.stats.recs.size, sim.count('building')]; });
  await expect.poll(async () => { const [a, b] = await drawn(); return a === b; }).toBe(true);
  const built = await state(page, hill), print = () => page.evaluate(() => { let h = 0; for (const v of window.editor.history.grids.heights) h = (h * 31 + v) | 0; return [h, JSON.stringify(window.editor.history.world.things)]; }), whole = await print();

  await id(page, 'ed-try').click();
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  expect(await page.evaluate(({ x, z }) => { const { sim } = window.game; return { height: sim.terrain.heightAt(x, z), towns: [...sim.all('town')].map((t) => [t.name, t.god]) }; }, hill)).toEqual({ height: built.height, towns: [['home', 0], ['Tiefes_Tal', -1]] });
  await page.evaluate(() => { const { game } = window, [, t] = game.sim.all('town'); game.select([...game.sim.all('building')].find((b) => b.town === t.id && b.type === 'centre').id); });
  await expect(page.locator('.ui')).toContainText('Tiefes Tal'); // the game knows the name
  expect(new URL(page.url()).searchParams.get('land')).toBeNull();
  await id(page, 'ed-back').click();

  await page.waitForFunction(() => window.editor?.world.renderer.info.render.frame > 2, null, { timeout: 90_000 });
  expect(await print()).toEqual(whole);
  expect(await state(page, hill)).toEqual(built);
  // the name, the village, the hill; and the hill once more
  for (let i = 0; i < built.steps; i++) await id(page, 'ed-undo').click();
  await expect(id(page, 'ed-undo')).toBeDisabled();
  expect(await state(page, hill)).toEqual(before);
  await id(page, 'ed-redo').click();
  expect((await state(page, hill)).height).toBe(raised.height);

  // Closed and opened again: the world waits in the browser
  await expect(page.locator('.ed-top')).toHaveAttribute('data-saved', 'true', { timeout: 30_000 });
  await page.reload();
  await id(page, 'ed-world').click();
  await page.waitForFunction(() => window.editor?.world.renderer.info.render.frame > 1, null, { timeout: 90_000 });
  expect((await state(page, hill)).height).toBe(raised.height);
  expect(errors).toEqual([]);
});

const ready = (page) => page.waitForFunction(() => window.editor?.world.renderer.info.render.frame > 1, null, { timeout: 90_000 });
const watch = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|Vue|\[game\]/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  return errors;
};
const storyOf = (page) => page.evaluate(() => window.editor.history.world.story);

test('a story: blocks, code with a mistake, a town shown in the world, trying it, a file for a friend', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'building needs a tablet or more');
  test.setTimeout(600_000);
  const errors = watch(page);
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto('/?editor=1&lang=de&quality=low');
  await id(page, 'ed-new-example').click();
  await ready(page);
  await id(page, 'ed-part-story').click();
  const whole = await storyOf(page);
  await expect(page.locator('[data-test="st-block-quest"]')).toHaveCount(2);

  // A new event out of blocks: its condition from the list, its town with a tap in the world
  await id(page, 'st-add').click(); await id(page, 'st-add-event').click();
  const block = page.locator('.st-block.open');
  await block.locator('[data-test="st-when"]').selectOption('people');
  await block.locator('[data-test="st-text-de"]').first().fill('Es wird eng hier.'); await block.locator('[data-test="st-text-de"]').first().press('Tab');
  await expect.poll(() => storyOf(page)).toContain('people("town") >= 30');
  await page.evaluate(() => { const t = window.editor.history.world.things.find((o) => o.name === 'alder'); window.editor.rig.lookAt(t.x / 1000, t.z / 1000, { dist: 80, instant: true }); });
  await block.locator('[data-test="st-pick"]').first().click();
  await expect(id(page, 'ed-picking')).toBeVisible();
  await page.waitForTimeout(500);
  const centre = await page.evaluate(() => { const { sim } = window.editor, t = [...sim.all('town')].find((o) => o.name === 'alder'), b = [...sim.all('building')].find((o) => o.town === t.id && o.type === 'centre'); return { x: b.x, z: b.z }; }), p = await screen(page, centre);
  await page.mouse.click(p.x, p.y);
  await expect(id(page, 'ed-picking')).toHaveCount(0);
  await expect.poll(() => storyOf(page)).toContain('people("alder") >= 30');
  // Nothing else has changed
  const added = await storyOf(page), at = added.indexOf('event("event1"');
  expect(at).toBeGreaterThan(0);
  expect(whole.startsWith(added.slice(0, at).trimEnd())).toBe(true);

  // The same script as code; a mistake shows its line
  await id(page, 'st-code').click();
  await expect(id(page, 'code-input')).toHaveValue(added);
  await id(page, 'code-input').fill(`${added}\nnichts(1)\n`);
  await expect(id(page, 'ed-share-open')).toBeVisible();
  await expect(page.locator('.ed-top')).toHaveAttribute('data-saved', 'false');
  await expect(id(page, 'st-error')).toContainText('nichts');
  await expect(id(page, 'code-error-line')).toHaveCount(1);
  await id(page, 'code-input').fill(added);
  await expect(id(page, 'st-error')).toHaveCount(0);
  // Help puts a command into the script
  await id(page, 'st-help').click(); await id(page, 'help-search').fill('hinweis'); await id(page, 'help-hint').getByRole('button').click();
  await expect.poll(() => storyOf(page)).toMatch(/\nhint\("/);
  await id(page, 'code-input').fill(added);
  await expect(page.locator('.ed-top')).toHaveAttribute('data-saved', 'true', { timeout: 30_000 });

  // The game plays it, and the saved story of the player stays out of it
  await id(page, 'ed-try').click();
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  expect(await page.evaluate(() => { const { sim } = window.game; return [!!sim.options.story, sim.def.table.map((r) => r.id)]; })).toEqual([true, expect.arrayContaining(['q1', 'q2', 'goal', 'event1'])]);
  await id(page, 'ed-back').click();
  await ready(page);
  expect(await storyOf(page)).toBe(added);

  // Saved as a file, opened again: the same world
  await id(page, 'ed-share-open').click();
  await expect(page.locator('.ed-card img')).toBeVisible({ timeout: 60_000 });
  await id(page, 'share-author').fill('Nachbarin');
  const [down] = await Promise.all([page.waitForEvent('download'), id(page, 'share-save').click()]), file = info.outputPath(down.suggestedFilename());
  expect(down.suggestedFilename()).toBe('Zwei-Ufer.littlegod');
  await down.saveAs(file);
  await expect(id(page, 'share-made')).toBeVisible();
  await page.locator('.ed-share header button').click();
  await id(page, 'ed-worlds').click();
  await id(page, 'ed-file').setInputFiles({ name: 'x.littlegod', mimeType: 'application/zip', buffer: Buffer.from('PK nothing') });
  await expect(id(page, 'ed-refused')).toBeVisible();
  await id(page, 'ed-file').setInputFiles(file);
  await expect(id(page, 'ed-guest')).toContainText('Nachbarin');
  await expect(id(page, 'ed-refused')).toHaveCount(0);
  await id(page, 'ed-accept').click();
  await ready(page);
  expect(await storyOf(page)).toBe(added);
  expect(errors).toEqual([]);
});

test('the other two examples open without a complaint and run with their stories', async ({ page, isMobile }) => {
  test.skip(isMobile, 'building needs a tablet or more');
  test.setTimeout(400_000);
  const errors = watch(page);
  await page.setViewportSize({ width: 900, height: 600 });
  for (const [name, title, code] of [['nap', 'Olberts Nickerchen', '@every("100s")'], ['star', 'Ein Stern für alle', 'each=True']]) {
    await page.goto('/?editor=1&lang=de&quality=low');
    await expect(id(page, `ed-new-${name}`)).toContainText(title);
    await id(page, `ed-new-${name}`).click();
    await ready(page);
    expect(await storyOf(page)).toContain(code);
    await id(page, 'ed-try').click();
    await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
    expect(await page.evaluate(() => { const { sim } = window.game; return [!!sim.options.story, sim.sys.script.errors]; })).toEqual([true, []]);
  }
  expect(errors).toEqual([]);
});

test('a story that stumbles while it is tried says where, and leads back to that line', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'building needs a tablet or more');
  test.setTimeout(300_000);
  const errors = watch(page);
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/?editor=1&lang=de&quality=low');
  await id(page, 'ed-new-example').click();
  await ready(page);
  await id(page, 'ed-part-story').click(); await id(page, 'st-code').click();
  const whole = `${(await storyOf(page)).trimEnd()}\n\n@every("1s")\ndef broken():\n    bag = [1]\n    print(bag[3])\n`, line = whole.split('\n').length - 1;
  await id(page, 'code-input').fill(whole);
  await expect.poll(() => storyOf(page)).toBe(whole);
  await id(page, 'ed-try').click();
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 90_000 });
  await expect(id(page, 'stumble')).toContainText(`${line}`, { timeout: 60_000 });
  // The mistake comes back every second and is told once; the game goes on
  const tick = await page.evaluate(() => window.game.sim.tick);
  await page.waitForFunction((t) => window.game.sim.tick > t + 25, tick, { timeout: 60_000 });
  expect(await page.evaluate(() => window.game.hud.messages.filter((m) => m.key === 'msg.scriptError').every((m) => m.count === 1))).toBe(true);
  await page.screenshot({ path: info.outputPath('stumble.png') });
  await id(page, 'stumble-go').click();
  await ready(page);
  await expect(id(page, 'st-error')).toContainText(`${line}`);
  await expect(id(page, 'code-error-line')).toHaveCount(1);
  expect(await id(page, 'code-input').evaluate((e) => e.value.slice(e.selectionStart, e.selectionEnd))).toContain('bag[3]');
  await page.screenshot({ path: info.outputPath('line.png') });
  await id(page, 'code-input').fill(whole.replace('bag[3]', 'bag[0]'));
  await expect(id(page, 'st-error')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe('tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 700 } });
  test('fingers: pinch, drag the land, hold a thing and carry it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'building needs a tablet or more');
    test.setTimeout(400_000);
    const errors = watch(page), touch = await page.context().newCDPSession(page);
    const send = (type, points) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], i) => ({ x, y, id: i })) });
    /** Fingers from … to …, in steps */
    const move = async (from, to, steps = 6) => { for (let i = 1; i <= steps; i++) { await send('touchMove', from.map(([x, y], k) => [x + ((to[k][0] - x) * i) / steps, y + ((to[k][1] - y) * i) / steps])); await page.waitForTimeout(60); } };
    const view = () => page.evaluate(() => { const { rig } = window.editor; return { dist: rig.dist }; });
    await page.goto('/?editor=1&lang=de&quality=low');
    await id(page, 'ed-new-example').tap();
    await ready(page);
    const drum = () => page.evaluate(() => { const t = window.editor.history.world.things.find((o) => o.kind === 'relic'); return { x: t.x, z: t.z }; }), start = await drum();
    await page.evaluate(({ x, z }) => window.editor.rig.lookAt(x / 1000, z / 1000, { dist: 60, instant: true }), start);
    await page.waitForTimeout(600);

    // Hold, then carry: the thing goes along, the land stays
    const p = await screen(page, start), to = { x: p.x + 90, y: p.y + 70 }, height = await page.evaluate(() => window.editor.rig.dist);
    await send('touchStart', [[p.x, p.y]]);
    await page.waitForFunction(() => window.editor.handControl.carry, null, { timeout: 20_000 });
    await move([[p.x, p.y]], [[to.x, to.y]]);
    await send('touchEnd', []);
    await expect.poll(drum).not.toEqual(start);
    const now = await drum(), q = await screen(page, now);
    expect(Math.hypot(q.x - to.x, q.y - to.y)).toBeLessThan(60);
    expect(await page.evaluate(() => window.editor.history.back.length)).toBe(1);

    // Two fingers apart: closer
    await send('touchStart', [[560, 350], [620, 350]]);
    await move([[560, 350], [620, 350]], [[460, 350], [720, 350]]);
    await send('touchEnd', []);
    await expect.poll(async () => (await view()).dist).toBeLessThan(height * 0.8);

    // One finger on free ground pulls the land
    const place = () => page.evaluate(() => { const v = window.editor.world.camera.position; return [v.x, v.z]; }), was = await place();
    await page.evaluate(() => window.editor.rig.lookAt(256, 400, { dist: 90, instant: true }));
    await page.waitForTimeout(600);
    const there = await place();
    expect(there).not.toEqual(was);
    await send('touchStart', [[700, 420]]);
    await move([[700, 420]], [[560, 330]]);
    await send('touchEnd', []);
    await expect.poll(async () => { const [x, z] = await place(); return Math.hypot(x - there[0], z - there[1]); }).toBeGreaterThan(5);
    expect(await page.evaluate(() => window.editor.history.back.length)).toBe(1);

    // Buttons are large enough for a finger, everything in the story can be tapped
    await id(page, 'ed-part-story').tap(); await id(page, 'st-block-quest').locator('.st-head').tap();
    const small = await page.evaluate(() => [...document.querySelectorAll('.ed-ui button, .ed-ui select, .ed-ui input, .ed-ui textarea')].filter((e) => e.offsetParent).map((e) => ({ r: e.getBoundingClientRect(), t: e.outerHTML.slice(0, 90) })).filter((e) => e.r.height < 43.5 || e.r.width < 43.5).map((e) => `${Math.round(e.r.width)}×${Math.round(e.r.height)} ${e.t}`));
    expect(small).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test('an island out of the empty sea carries a town, and the check says what is missing', async ({ page, isMobile }) => {
  test.skip(isMobile, 'building needs a tablet or more');
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto('/?editor=1&lang=de&quality=low');
  await id(page, 'ed-new-sea').click();
  await page.waitForFunction(() => window.editor?.world.renderer.info.render.frame > 2, null, { timeout: 90_000 });
  const at = { x: 256_000, z: 256_000 };
  await page.evaluate(({ x, z }) => window.editor.rig.lookAt(x / 1000 - 20, z / 1000, { dist: 170, instant: true }), at);
  await page.waitForTimeout(500);
  await id(page, 'ed-tool-land').click();
  /** Where the hand touches the water above a place */
  const above = (a) => page.evaluate(({ x, z }) => { const { world, canvas } = window.editor, v = world.camera.position.clone().set(x / 1000, 0, z / 1000).project(world.camera); return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight }; }, a);
  // Strokes side by side, each until its middle is meadow
  for (const [dx, dz] of [[0, 0], [-30, 0], [30, 0], [-30, 34], [0, 34], [30, 34], [0, -26]]) {
    const spot = { x: at.x + dx * 1000, z: at.z + dz * 1000 }, p = await above(spot);
    await page.mouse.move(p.x, p.y); await page.mouse.down();
    await page.waitForFunction((a) => window.editor.sim.terrain.heightAt(a.x, a.z) > 2000, spot, { timeout: 60_000 });
    await page.waitForTimeout(1200);
    await page.mouse.up();
  }
  await id(page, 'ed-part-things').click();
  await id(page, 'ed-tool-home').click();
  const p = await screen(page, at);
  await page.mouse.click(p.x, p.y);
  await page.waitForFunction(() => window.editor.history.world.things.some((t) => t.kind === 'town'));
  expect(await page.evaluate(() => window.editor.check().map((q) => q.code))).toEqual([]);
  await id(page, 'ed-check').click();
  await expect(id(page, 'ed-aimless')).toContainText('Rivalen');
});
