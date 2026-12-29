// The first ten minutes with the hand alone: words come in time, the creature is stroked without being selected, nothing lies over what is asked for, the way on is always in sight.
import { expect, test } from '@playwright/test';
import { carry } from './play.page.js';

const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const press = (page, isMobile, name) => (isMobile ? id(page, name).tap() : id(page, name).click());
const small = (page, isMobile) => (isMobile ? null : page.setViewportSize({ width: 1000, height: 620 }));
/** The first land after its opening, with the first request on the card. How to get about is left out here (land1.spec.js does it) */
async function beach(page, isMobile) {
  await page.goto('/?land=beach&story=1&seed=1&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 12 && window.game.hud.dialog, null, { timeout: 90_000 });
  await expect(async () => {
    const text = await page.evaluate(() => window.game.hud.dialog?.text);
    if (text !== 'l1.t1') await press(page, isMobile, await id(page, 'scene-skip').count() ? 'scene-skip' : 'dialogue-next');
    expect(text).toBe('l1.t1');
  }).toPass({ timeout: 90_000 });
  await page.evaluate(() => { const { rig } = window.game; rig.flight = null; });
  await expect(page.locator('.scene')).toHaveCount(0);
}
/** The table is carried to the bright circle by hand, with the mouse or a finger that rests on it first */
async function table(page, isMobile) {
  const what = () => page.evaluate(() => { const e = window.game.sim.list('relic').find((r) => r.relic === 'table'); return { id: e.id, x: e.x / 1000, z: e.z / 1000, up: 0.8 }; });
  // a little farther south, so that nothing of the interface lies over either of them
  const look = () => page.evaluate(() => { const { rig } = window.game; rig.lookAt(252, 328, { dist: 90, instant: true }); rig.update(0); });
  await carry(page, what, async () => ({ x: 252, z: 314 }), { hand: await hand(page, isMobile), look });
}
/** Rectangles of the card, its button, a tip and a thought, and where the place of the request is seen */
const sight = (page) => page.evaluate(() => {
  const { rig, sim, hud } = window.game, box = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r?.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }, at = hud.dialog?.at ?? hud.quests.find((q) => q.id === 't1')?.at;
  const p = at && rig.camera.position.clone().set(at.x, sim.terrain.heightAt(at.x * 1000, at.z * 1000) / 1000 + 1, at.z).project(rig.camera);
  return { card: box('.dialogue'), button: box('.dialogue button'), tip: box('.tip'), thought: box('.thought'), at: p && { l: ((p.x + 1) / 2) * innerWidth, t: ((1 - p.y) / 2) * innerHeight, r: ((p.x + 1) / 2) * innerWidth, b: ((1 - p.y) / 2) * innerHeight } };
});
/** Mouse or a real finger */
async function hand(page, isMobile) {
  const cdp = isMobile ? await page.context().newCDPSession(page) : null;
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], i) => ({ x, y, id: i })) });
  return isMobile ? { touch, down: (x, y) => touch('touchStart', [x, y]), move: (x, y) => touch('touchMove', [x, y]), up: () => touch('touchEnd').catch(() => {}) }
    : { touch, down: (x, y) => page.mouse.move(x, y).then(() => page.mouse.down()), move: (x, y) => page.mouse.move(x, y), up: () => page.mouse.up() };
}
const meet = (a, b) => !!a && !!b && a.l <= b.r && b.l <= a.r && a.t <= b.b && b.t <= a.b;

test('hint and praise come at once, without a press', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await small(page, isMobile);
  await beach(page, isMobile);
  const text = () => page.evaluate(() => window.game.hud.dialog?.text);
  await page.evaluate(() => { window.game.speed = 4; });
  await expect.poll(text, { timeout: 120_000 }).toBe('l1.t1.tip');
  await page.evaluate(() => { window.game.speed = 1; });
  await table(page, isMobile);
  await expect.poll(text).toBe('l1.t1.ok');
  await page.screenshot({ path: info.outputPath('praise.png') });
  // what the family says about it follows by itself once the praise could be read, and may be left out
  await expect.poll(text, { timeout: 60_000 }).toBe('l1.return1');
  await press(page, isMobile, 'scene-skip');
  // Bero and Oda have a talk of their own on the bench, with a button of its own
  await expect.poll(text, { timeout: 60_000 }).toMatch(/^l1\.bench/);
  if (await id(page, 'scene-skip').count()) await press(page, isMobile, 'scene-skip');
  await expect.poll(text, { timeout: 60_000 }).toBe('l1.t2');
  // where the button was the wish may lie now: it explains itself only when the hand moves, and never over the button
  await page.waitForTimeout(1500);
  let s = await sight(page);
  expect(s.tip).toBe(null);
  if (!isMobile && await page.locator('[data-test="wish"]').count()) { await id(page, 'wish').hover(); await page.waitForTimeout(500); s = await sight(page); expect(meet(s.tip, s.button)).toBe(false); }
  await page.screenshot({ path: info.outputPath('next.png') });
});

test('messages never lie behind the speaker', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await small(page, isMobile);
  await beach(page, isMobile);
  await page.evaluate(() => {
    const { game } = window, { hud } = game; cancelAnimationFrame(game.raf); hud.dialog = { ...hud.dialog, asks: false };
    hud.groups = [{ id: 1, count: 9 }]; hud.troops = [1, 2, 3].map((no) => ({ id: no, no, arm: 'sword', men: 9, want: 9, level: 1, mood: 70, state: 'none', link: 0 }));
    hud.messages = [1, 2, 3, 4].map((n) => ({ id: 900 + n, key: 'msg.born', params: { n }, tone: 'good', count: n, until: Infinity }));
  });
  await expect(id(page, 'groups')).toBeVisible();
  const column = () => page.evaluate(() => { const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; return { card: box(document.querySelector('.dialogue')), rows: [...document.querySelectorAll('.feed li')].filter((e) => e.offsetHeight).map(box), text: document.querySelector('.feed li:last-child').offsetHeight }; });
  for (const height of isMobile ? [0] : [620, 560, 900]) {
    if (height) await page.setViewportSize({ width: 1000, height });
    await page.waitForTimeout(600);
    await page.screenshot({ path: info.outputPath(`messages-${height}.png`) });
    const { card, rows, text } = await column();
    for (const row of rows) expect(meet(card, row)).toBe(false);
    if (height !== 560) expect(text).toBeGreaterThan(0); // the newest is there
    if (height === 620) expect(rows).toHaveLength(3); if (height === 900) expect(rows).toHaveLength(4);
  }
});

test('the card leaves the place it speaks of in sight', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await small(page, isMobile);
  await beach(page, isMobile);
  await page.screenshot({ path: info.outputPath('opening.png') });
  const card = async () => (await sight(page)).card, first = await card(), H = page.viewportSize().height;
  // the table right under the card, then in the middle of the picture, then under the card where it is now
  for (const share of [null, 0.5, 'card']) {
    const now = share === 'card' ? await card() : first, y = share === 0.5 ? H / 2 : (now.t + now.b) / 2;
    await page.evaluate(([to]) => {
      const { rig, hud } = window.game, at = hud.quests.find((q) => q.id === 't1').at;
      // a view from which the table is seen at this height
      let z = at.z;
      for (let i = 0; i < 40; i++) { rig.lookAt(at.x, z, { dist: 60, instant: true }); rig.update(0); rig.camera.updateMatrixWorld(); const p = rig.camera.position.clone().set(at.x, rig.y, at.z).project(rig.camera), off = ((1 - p.y) / 2) * innerHeight - to; if (Math.abs(off) < 3) break; z += off * 0.05; }
    }, [y]);
    await expect(async () => { const s = await sight(page); expect(s.at.l > 0 && s.at.t > 0 && s.at.t < H).toBe(true); expect(meet(s.card, s.at)).toBe(false); }).toPass({ timeout: 20_000 });
    await page.screenshot({ path: info.outputPath(`table-${share ?? 'under'}.png`) });
  }
  // what goes through the creature's head is readable beside the card, or on phones waits for its turn
  await page.evaluate(() => { const { sim, god } = window.game, c = [...sim.all('creature')].find((x) => x.god === god); Object.defineProperty(c, 'thought', { get: () => 'play', set() {}, configurable: true, enumerable: true }); });
  if (isMobile) return;
  await expect(page.locator('.thought')).toHaveCount(1);
  await expect(page.locator('.thought')).toBeVisible();
  for (const width of [1000, 1280, 760, 660]) {
    await page.setViewportSize({ width, height: 620 });
    await expect(async () => { const s = await sight(page); expect(s.thought.l >= 0 && s.thought.r <= width && s.thought.b <= 620).toBe(true); expect(meet(s.thought, s.card)).toBe(false); }, String(width)).toPass({ timeout: 20_000 });
    await page.screenshot({ path: info.outputPath(`thought-${width}.png`) });
  }
});

test('the own creature is stroked right away, with mouse or finger, and the camera stays easy to lead', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await page.goto('/?land=village&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5 && window.game.hud.creature, null, { timeout: 90_000 });
  await page.evaluate(() => { const g = window.game, { command } = g; window.sent = []; window.began = g.sim.tick; g.command = (type, data) => { window.sent.push({ type, ...data }); return command.call(g, type, data); }; g.hud.selected = 0; });
  const { touch, down, move, up } = await hand(page, isMobile);
  const where = (dist) => page.evaluate((d) => {
    const { rig, sim, hud } = window.game, c = sim.get(hud.creature.id);
    if (d) { rig.lookAt(c.x / 1000, c.z / 1000, { dist: d, instant: true }); rig.update(0); rig.camera.updateMatrixWorld(); }
    const p = rig.camera.position.clone().set(c.x / 1000, sim.terrain.heightAt(c.x, c.z) / 1000 + 1.5, c.z / 1000).project(rig.camera), x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight;
    // it is drawn a little beside its place while it walks: the middle of all points where the hand meets it
    const { handControl: h, input } = window.game, met = [];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const at = [x + i * 9, y + j * 9]; h.point(...input.ndc(...at)); if (h.entity?.entity?.id === c.id) met.push(at); }
    return met.length ? [0, 1].map((k) => met.reduce((sum, m) => sum + m[k], 0) / met.length) : [x, y];
  }, dist);
  const eye = () => page.evaluate(() => { const { x, z, dist, yaw } = window.game.rig; return [x, z, dist, yaw]; }), strokes = () => page.evaluate(() => window.sent.filter((c) => c.type === 'stroke').map((c) => c.amount));
  // It walks about, and here a picture takes longer than its step: the world holds still while the hand is at work
  const still = (on) => page.evaluate((v) => { window.game.speed = v; }, on ? 0 : 1);
  // The browser brings moves once per picture, and here one takes seconds: as slow as that a hand rests. Only the drawing is left out, the input goes its real way
  const drawn = (on) => page.evaluate((v) => { const { world } = window.game; if (v) delete world.frame; else world.frame = (dt, alpha) => world.lay(dt, alpha); }, on);
  let before, x, y;
  await drawn(false);
  await expect(async () => { await up(); await still(false); await page.waitForTimeout(700); await still(true); [x, y] = await where(35); before = await eye(); await down(x, y); expect(await page.evaluate(() => window.game.handControl.act)).toBe('tool'); }).toPass({ timeout: 60_000 });
  // 28 px each time, far below a slap
  for (let i = 1; i <= 16; i++) { await move(x + (i % 2 ? 14 : -14), y); await page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 60)); })); }
  await drawn(true); await page.screenshot({ path: info.outputPath('stroke.png') }); await drawn(false);
  await up();
  expect((await strokes()).filter((n) => n > 0).length).toBeGreaterThan(0);
  expect(await eye()).toEqual(before);
  // and the creature has felt it
  await still(false);
  await expect.poll(() => page.evaluate(() => { const { sim, hud } = window.game, c = sim.get(hud.creature.id); return c.lessonAt > window.began && c.lesson > 0; })).toBe(true);
  expect(await page.evaluate(() => window.game.hud.selected)).toBe(0);
  // so close that it fills the picture the view can still be led: two fingers, or the right button
  await still(true);
  const [cx, cy] = await where(10), count = (await strokes()).length, was = await eye();
  if (isMobile) { await touch('touchStart', [cx, cy]); await touch('touchStart', [cx, cy], [cx + 80, cy]); for (let i = 1; i <= 8; i++) await touch('touchMove', [cx - i * 6, cy], [cx + 80 + i * 6, cy]); await touch('touchEnd'); } else { await page.mouse.move(cx, cy); await page.mouse.down({ button: 'right' }); await page.mouse.move(cx + 80, cy, { steps: 5 }); await page.mouse.up({ button: 'right' }); }
  expect(await eye()).not.toEqual(was);
  expect((await strokes()).length).toBe(count);
  // it walks on under the hand: the view goes along
  const beast = () => page.evaluate(() => { const { world, hud } = window.game, { x, z } = world.pos(hud.creature.id, 1); return [x, z]; });
  const [hx, hy] = await where(35), here = await eye(), from = await beast();
  await down(hx, hy); expect(await page.evaluate(() => window.game.handControl.act)).toBe('tool');
  await page.waitForTimeout(300);
  await page.evaluate(() => { const { sim, hud } = window.game, c = sim.get(hud.creature.id); sim.move(c, c.x + 6000, c.z); });
  await still(false); await page.waitForTimeout(600); await still(true);
  const to = await beast();
  expect(Math.hypot(to[0] - from[0], to[1] - from[1])).toBeGreaterThan(3);
  await expect.poll(async () => { const [x, z] = await eye(); return Math.hypot(x - here[0] - to[0] + from[0], z - here[1] - to[1] + from[1]); }).toBeLessThan(0.3);
  await move(hx + 10, hy); await up();
  await page.evaluate(() => { window.game.hud.selected = 0; });
  // a tap still chooses it
  await expect(async () => { await still(false); await page.waitForTimeout(700); await still(true); const [a, b] = await where(35); await down(a, b); await up(); expect(await page.evaluate(() => window.game.hud.selected === window.game.hud.creature.id)).toBe(true); }).toPass({ timeout: 60_000 });
});

test('a phone lying on its side: room for the words, the creature beside its window, the wish pulled sideways', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 740, height: 360 });
  await beach(page, isMobile);
  const words = () => page.locator('.dialogue p').evaluate((e) => e.getBoundingClientRect().width), { down, move, up } = await hand(page, isMobile);
  expect(await words()).toBeGreaterThan(280);
  await page.screenshot({ path: info.outputPath('words.png') });
  await press(page, isMobile, 'creature-open');
  await expect(page.locator('.card')).toBeVisible();
  expect(await words()).toBeGreaterThan(200);
  // the creature stands free beside its window and is stroked there
  const beast = () => page.evaluate(() => { const { rig, sim, hud } = window.game, c = sim.get(hud.creature.id), p = rig.camera.position.clone().set(c.x / 1000, sim.terrain.heightAt(c.x, c.z) / 1000 + 1.5, c.z / 1000).project(rig.camera), card = document.querySelector('.card').getBoundingClientRect(), x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight; return { x, y, flies: !!rig.flight, free: x > 20 && x < card.left - 10 && y > 60 && y < 350 && document.elementFromPoint(x, y)?.tagName === 'CANVAS' }; });
  // (the world stands still between two looks and from the arrival on: a picture takes seconds here, and a creature that explores would have walked out of sight)
  const still = (on) => page.evaluate((v) => { window.game.speed = v; }, on ? 0 : 1);
  await expect.poll(async () => { await still(true); const { x, flies } = await beast(), there = !flies && x > 20 && x < 415; if (!there) await still(false); return there; }, { timeout: 20_000 }).toBe(true);
  await page.screenshot({ path: info.outputPath('beside.png') });
  const at = await beast();
  expect([at.x > 20, at.x < 415, at.y > 50, at.y < 350]).toEqual([true, true, true, true]);
  // the talk over the lower edge is read first
  await press(page, isMobile, 'dialogue-next');
  // (whoever takes long hears the hint to the first request, right over the creature: it is read away like the first talk)
  await expect(async () => { await up(); await still(false); await page.waitForTimeout(500); await still(true); if (await page.locator('.dialogue').count()) await press(page, isMobile, 'dialogue-next'); await expect(page.locator('.dialogue')).toHaveCount(0, { timeout: 2000 }); const { x, y, free } = await beast(); expect(free).toBe(true); await down(x, y); expect(await page.evaluate(() => window.game.handControl.act)).toBe('tool'); }).toPass({ timeout: 30_000 });
  await up(); await still(false);
  await press(page, isMobile, 'card-close');
  await expect(page.locator('.card')).toHaveCount(0);
  // the book begins with what Mira has just asked for; the aim of the land stands in it once everybody has been called home
  await page.evaluate(() => { const { sim } = window.game, { goal, sail } = sim.sys.goals.rows; Object.assign(goal, { s: 1, at: sim.tick }); sail.s = 2; /* nobody talks about it here */ });
  await press(page, isMobile, 'quests');
  await expect(page.locator('.quest-list section').first()).toContainText(/Gerade gefragt.*Tisch/s);
  // it goes on below and says so, until the end is reached
  const list = id(page, 'quest-list');
  await expect(list).toHaveClass(/more/); await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('asked.png') });
  await list.evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await expect(list).not.toHaveClass(/more/);
  await press(page, isMobile, 'quests');
  // the building wish follows a finger that goes straight to the left, and whoever speaks waits meanwhile
  // (the hint to the first request comes after some time and would hide the wish on this low screen just now: the world stands still until the finger is down)
  await still(true);
  await expect(async () => { if (await page.locator('.dialogue').count()) await press(page, isMobile, 'dialogue-next'); await expect(page.locator('.dialogue')).toHaveCount(0, { timeout: 500 }); await expect(id(page, 'wish')).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 30_000 });
  const w = await id(page, 'wish').boundingBox(), x = w.x + w.width / 2, y = w.y + w.height / 2;
  // a long press, or the mouse over it, explains the wish; pulled, nothing lies in the way
  if (isMobile) await down(x, y); else { await move(x - 60, y - 60); await move(x, y); }
  await expect(page.locator('.tip')).toBeVisible();
  if (!isMobile) await down(x, y);
  // a hint that comes just now does not take it from under the finger
  const says = (on) => page.evaluate((v) => { window.game.hud.dialog = v ? { id: 998, who: 'mira', text: 'l1.t1.tip', scene: '', more: false, asks: false, at: null } : null; }, on);
  await says(true); await page.waitForTimeout(2500);
  await expect(id(page, 'wish')).toBeVisible(); await expect(page.locator('.dialogue')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('reach.png') });
  await says(false);
  for (let i = 1; i <= 10; i++) await move(x - i * 25, y - i);
  await expect.poll(() => page.evaluate(() => window.game.hud.tool)).toBe('build');
  await expect(page.locator('.tip')).toHaveCount(0);
  await still(false);
  await page.evaluate(() => { const { hud } = window.game; hud.dialog = { id: 999, who: 'mira', text: 'l1.t3', scene: '', more: false, asks: false, at: null }; });
  await page.waitForTimeout(400);
  expect(await page.locator('.dialogue').evaluateAll((l) => l.every((e) => getComputedStyle(e).display === 'none'))).toBe(true);
  await page.screenshot({ path: info.outputPath('pull.png') });
  await up();
});

test('whoever chooses a creature always sees how it goes on', async ({ page, isMobile }, info) => {
  test.setTimeout(180_000);
  await page.goto('/?lang=de');
  await press(page, isMobile, 'play');
  await expect(id(page, 'choose')).toBeVisible();
  const sizes = isMobile ? [[320, 480], [320, 568], [412, 839], [844, 480]] : [[640, 480], [1000, 620], [1280, 480], [1280, 720], [1920, 1080]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const end of [false, true]) {
      await page.locator('.title').evaluate((e, down) => { e.scrollTop = down ? e.scrollHeight : 0; }, end);
      const s = await id(page, 'begin').evaluate((e) => { const r = e.getBoundingClientRect(), hit = (x, y) => e.contains(document.elementFromPoint(x, y)); return { l: r.left, t: r.top, r: r.right, b: r.bottom, h: r.height, free: hit((r.left + r.right) / 2, (r.top + r.bottom) / 2) && hit(r.left + 14, r.top + 14) && hit(r.right - 14, r.bottom - 14) }; });
      expect([`${width} × ${height}`, s.l >= 0, s.t >= 0, s.r <= width, s.b <= height, s.h >= 44, s.free]).toEqual([`${width} × ${height}`, true, true, true, true, true, true]);
      // the names of the five are read without scrolling
      if (!end) expect([`${width} × ${height}`, await page.locator('.species .kind').evaluateAll((l) => { const top = document.querySelector('.choose .row').getBoundingClientRect().top; return l.map((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= top; }); })]).toEqual([`${width} × ${height}`, Array(5).fill(true)]);
      if (!end) await page.screenshot({ path: info.outputPath(`choose-${width}x${height}.png`) });
      else expect(await id(page, 'creature-name').evaluate((e) => { const r = e.getBoundingClientRect(), row = document.querySelector('.choose .row').getBoundingClientRect(); return r.bottom <= row.top + 1; })).toBe(true);
    }
  }
});

test('what an unlocked building costs is told before, its name breaks well, and an attack brings back the normal speed', async ({ page, isMobile }, info) => {
  test.setTimeout(230_000);
  if (isMobile) await page.setViewportSize({ width: 740, height: 360 }); else await small(page, isMobile);
  await page.goto('/?land=village&lang=de&quality=low');
  // the first building site fetches its 100 ore at tick 15: the store is set after that
  await page.waitForFunction(() => window.game?.sim.tick > 20 && window.game.hud.town, null, { timeout: 90_000 });
  await page.evaluate(() => { const g = window.game, b = g.sim.gods[0]; b.tribute = 60000; b.unlocked = b.unlocked.filter((k) => k !== 'temple'); for (const t of g.sim.all('town')) if (t.god === 0) t.stock.ore = 100; });
  await press(page, isMobile, 'build-open');
  // a name goes on in the next line only after a space or a hyphen (the letter after a soft one has boxes on both lines, its own is the last)
  const torn = () => page.locator('.tile-name').evaluateAll((l) => l.flatMap((e) => {
    const node = [...e.childNodes].find((n) => n.nodeType === 3), text = node?.data ?? '', r = document.createRange(); let y = null, bad = '';
    for (let i = 0; i < text.length; i++) { r.setStart(node, i); r.setEnd(node, i + 1); const b = [...r.getClientRects()].at(-1); if (!b?.width) continue; if (y !== null && b.top > y + 4 && !/[ \u00ad-]/.test(text[i - 1])) bad = `${text.slice(0, i)}/${text.slice(i)}`; y = b.top; }
    return bad ? [bad] : [];
  }));
  for (const tab of await page.locator('.tabs [role=tab]').all()) { await (isMobile ? tab.tap() : tab.click()); expect(await torn()).toEqual([]); if (await id(page, 'build-siegeworks').count()) { await id(page, 'build-siegeworks').scrollIntoViewIfNeeded(); await page.screenshot({ path: info.outputPath('names.png') }); } }
  for (const tab of await page.locator('.tabs [role=tab]').all()) { await (isMobile ? tab.tap() : tab.click()); if (await id(page, 'build-temple').count()) break; }
  await press(page, isMobile, 'build-temple');
  await expect(id(page, 'offer-facts')).toHaveText(/3\.000 Holz.*1\.500 Erz.*Davon fehlen noch 1\.400.*Eindruck 1\.300/s);
  const inside = (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
  expect([await id(page, 'offer-facts').evaluate(inside), await id(page, 'offer-buy').evaluate(inside)]).toEqual([true, true]);
  await page.screenshot({ path: info.outputPath('offer.png') });
  // nothing there at all, three red lines: the answers are still in sight, and the tap reaches them
  await page.evaluate(() => { const { sim } = window.game; sim.gods[0].tribute = 0; for (const t of sim.all('town')) if (t.god === 0) t.stock.ore = t.stock.wood = 0; });
  await expect(page.locator('.modal .lacking')).toHaveCount(3);
  expect([await id(page, 'offer-no').evaluate(inside), await id(page, 'offer-buy').evaluate(inside)]).toEqual([true, true]);
  await page.screenshot({ path: info.outputPath('offer-poor.png') });
  await press(page, isMobile, 'offer-no'); await expect(id(page, 'offer')).toHaveCount(0); await press(page, isMobile, 'build-open');
  // the messenger, as the simulation sends him
  for (let i = 0; i < 2; i++) await press(page, isMobile, 'speed');
  expect(await page.evaluate(() => window.game.speed)).toBe(4);
  await page.evaluate(() => { const { sim } = window.game, { step } = sim, t = [...sim.all('town')].find((x) => x.god === 0); sim.step = function () { const r = step.call(sim); delete sim.step; sim.emit('warning', { god: 0, town: t.id, by: 1, x: t.x, z: t.z, in: 600 }); return r; }; });
  await expect(id(page, 'feed')).toContainText('Das Tempo ist wieder 1-fach');
  await expect(id(page, 'speed')).toHaveText('1×');
  expect(await page.evaluate(() => window.game.speed)).toBe(1);
  await page.screenshot({ path: info.outputPath('attack.png') });
});

test('the book: times in minutes; the end of a land tells all that comes along', async ({ page, isMobile }, info) => {
  test.setTimeout(230_000);
  await small(page, isMobile);
  await page.goto('/?land=black&story=1&seed=1&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 12 && window.game.hud.quests.length, null, { timeout: 90_000 });
  await page.keyboard.press('Escape'); await expect(page.locator('.scene')).toHaveCount(0);
  await page.waitForFunction(() => window.game.sim.tick > 60, null, { timeout: 60_000 });
  const button = id(page, 'quests');
  await press(page, isMobile, 'quests');
  await expect(page.locator('.quest-list')).toHaveText(/\d:\d\d von 20 Min\./);
  await expect(page.locator('.thought')).toBeHidden();
  await page.screenshot({ path: info.outputPath('minutes.png') });
  await press(page, isMobile, 'quests'); await expect(button).toHaveAttribute('aria-expanded', 'false');
  if (!isMobile) expect(await page.locator('.quest-button b').evaluate((e) => e.getClientRects().length === 1 && e.offsetHeight < 26)).toBe(true);
  await page.screenshot({ path: info.outputPath('button.png') });
  await page.evaluate(() => { const { hud } = window.game; hud.paused = true; hud.dialog = null; hud.over = 'won'; });
  await expect(id(page, 'land-won')).toBeVisible();
  const free = await page.evaluate(() => { const box = (q) => document.querySelector(q).getBoundingClientRect(); return [box('.along').top >= 0, box('.along').bottom <= box('.ways-on').top + 1]; });
  if (!isMobile) expect(free).toEqual([true, true]);
  await page.screenshot({ path: info.outputPath('won.png') });
});

test.describe('only watching', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('a request stays in sight until it is done', async ({ page, isMobile }, info) => {
    test.setTimeout(240_000);
    await small(page, isMobile);
    await beach(page, isMobile);
    const seen = () => page.evaluate(() => { const e = document.querySelector('.dialogue'); return e ? Number(getComputedStyle(e).opacity) : 0; });
    await expect(page.locator('.ui')).toHaveClass(/quiet/, { timeout: 40_000 });
    await expect(page.locator('.ui')).not.toHaveClass(/telling/, { timeout: 40_000 });
    await page.waitForTimeout(2000);
    expect(await seen()).toBe(1);
    await page.screenshot({ path: info.outputPath('quiet.png') });
    // the next request would come by itself and stay, too: here it is about words that ask for nothing
    await page.evaluate(() => { const { rows } = window.game.sim.sys.goals; for (const k of ['t2', 't3', 't4', 't5', 't6']) rows[k].s = 3; });
    await table(page, isMobile);
    await expect.poll(() => page.evaluate(() => window.game.hud.dialog?.text)).toBe('l1.t1.ok');
    await expect.poll(seen, { timeout: 60_000 }).toBeLessThan(0.02);
    // the first tap after that does not only wake: what cannot be seen is not in the way, and the world answers at once
    await expect(page.locator('.ui')).toHaveClass(/gone/, { timeout: 40_000 });
    const over = await page.evaluate(() => ['build-open', 'creature-open', 'miracles-open', 'pause', 'quests'].map((n) => { const r = document.querySelector(`[data-test="${n}"]`).getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.tagName; }));
    expect(over).toEqual(Array(5).fill('CANVAS'));
    const spot = await page.evaluate(() => {
      const { rig, sim, hud, handControl: h, input } = window.game, b = [...sim.all('building')].find((e) => e.type === 'centre'); hud.selected = 0;
      rig.lookAt(b.x / 1000, b.z / 1000, { dist: 60, instant: true }); rig.update(0);
      const x = innerWidth / 2, y = innerHeight / 2; h.point(...input.ndc(x, y)); return { x, y, kind: h.entity?.entity?.kind };
    });
    expect(spot.kind).toBe('building');
    if (isMobile) await page.touchscreen.tap(spot.x, spot.y); else await page.mouse.click(spot.x, spot.y);
    await expect.poll(() => page.evaluate(() => window.game.hud.selected)).toBeGreaterThan(0);
    await expect(page.locator('.ui')).not.toHaveClass(/quiet/);
  });
});

test('its window opened while it strolls: it waits beside it and looks up, in a world that runs', async ({ page, isMobile }, info) => {
  test.setTimeout(300_000);
  if (isMobile) await page.setViewportSize({ width: 740, height: 360 }); else await small(page, isMobile);
  await beach(page, isMobile);
  // out for a walk of its own
  const walks = () => page.evaluate(() => { const { sim, hud } = window.game, c = sim.get(hud.creature.id); if (c.act === 'explore' && c.step === 1 && c.path) return true; if (c.act !== 'explore') Object.assign(c, { act: '', thought: '', until: 0, path: null, leg: null, lean: { explore: 100 }, needs: { ...c.needs, food: 900, rest: 900, fun: 0 } }); return false; });
  await expect.poll(walks, { timeout: 90_000, intervals: [100] }).toBe(true);
  // every tick is noted by the world itself: looking takes longer than a tick here
  await page.evaluate(() => {
    const { sim, hud, rig } = window.game, c = sim.get(hud.creature.id), step = sim.step; window.seen = [];
    sim.step = function () { const r = step.call(this); if (c.look?.on || window.seen.length) { const p = rig.camera.position.clone().set(c.x / 1000, sim.terrain.heightAt(c.x, c.z) / 1000 + 1.5, c.z / 1000), a = Math.atan2(rig.camera.position.x - p.x, rig.camera.position.z - p.z); rig.camera.updateMatrixWorld(); p.project(rig.camera); window.seen.push({ on: !!c.look, act: c.act, at: [c.x, c.z], rot: c.rot, a, flies: !!rig.flight, x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight }); } return r; };
  });
  // (without the picture, so that the flight takes no longer than for a player)
  await page.evaluate(() => { const { world } = window.game; world.frame = (dt, alpha) => world.lay(dt, alpha); });
  await press(page, isMobile, 'creature-open');
  await expect(page.locator('.card')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.seen.some((s) => !s.on)), { timeout: 120_000 }).toBe(true);
  const seen = (await page.evaluate(() => window.seen)).filter((s) => s.on), left = await page.locator('.card').evaluate((e) => e.getBoundingClientRect().left);
  expect(await page.evaluate(() => window.game.speed)).toBe(1);
  expect(seen.length).toBeGreaterThan(55);
  expect(new Set(seen.map((s) => `${s.act} ${s.at}`)).size).toBe(1);
  const last = seen.at(-1);
  await info.attach('last', { body: JSON.stringify(last) });
  expect([last.flies, last.x > 20, last.x < left - 10, last.y > 50, last.y < (page.viewportSize()?.height ?? 0) - 10]).toEqual([false, true, true, true, true]);
  // up at the camera, not where that was before it flew
  const off = last.a - (last.rot / 4096) * 2 * Math.PI;
  expect(Math.cos(off)).toBeGreaterThan(0.98);
});
