// Playing together as people do it: start menu, link, lobby, game, reload, end, once more. Against the real server (repo game-rooms, folder ROOMS_DIR);
// what the game does without a server is tested in any case.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { test, expect } from '@playwright/test';

import { change, place } from '../src/sim/editor/edit.js';
import { exampleWorld } from '../src/sim/editor/example.js';
import { packWorld } from '../src/sim/editor/share.js';

const ROOMS = process.env.ROOMS_DIR || '/home/user/game-rooms';
const freePort = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = /** @type {any} */ (s.address()); s.close(() => ok(port)); }); });
const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const at = (rooms, more = '') => `/?quality=low&lang=en${rooms ? `&rooms=${encodeURIComponent(rooms)}` : ''}${more}`;
/** What a page asks the net for: files of the lobby and sockets */
const watch = (page) => { const seen = { parts: [], sockets: [], hungUp: 0, errors: [] }; page.on('request', (r) => { if (/\/(net|EnterCode)-[^/]+\.(js|css)/.test(r.url())) seen.parts.push(r.url()); }); page.on('websocket', (w) => { seen.sockets.push(w.url()); w.on('close', () => { seen.hungUp++; }); }); page.on('pageerror', (e) => seen.errors.push(String(e))); return seen; };

/** Greetings stay for a few seconds: watch before they are given, a look afterwards may come too late */
const greeted = (page, words) => page.waitForFunction((t) => [...document.querySelectorAll('[data-test="greeting"]')].some((e) => e.textContent.includes(t)), words, { timeout: 120_000, polling: 100 });

// Pages a test has opened itself outlive it: their games would go on and take the machine away from the next test
test.afterEach(async ({ browser, context }) => { for (const c of browser.contexts()) if (c !== context) await c.close(); });

test.describe('without a server', () => {
  test('nothing of it is seen, loaded or asked for', async ({ page }) => {
    const seen = watch(page);
    for (const url of [at(''), at('wss://elsewhere.example/ws')]) {
      await page.goto(url);
      await expect(id(page, 'play')).toBeVisible();
      await page.waitForLoadState('networkidle');
      for (const name of ['together', 'enter-code-open', 'rejoin', 'title-note']) await expect(id(page, name)).toHaveCount(0);
    }
    expect(seen).toEqual({ parts: [], sockets: [], hungUp: 0, errors: [] });
  });
  test('a link into a room gets one friendly sentence', async ({ page }) => {
    const seen = watch(page);
    await page.goto(at('', '&room=7k3f9qf2bxm4'));
    await expect(id(page, 'title-note')).toContainText('made for one player');
    await expect(id(page, 'play')).toBeVisible();
    expect(seen).toEqual({ parts: [], sockets: [], hungUp: 0, errors: [] });
  });
});

test('a server that does not answer is told only to whoever wants to play together', async ({ page }) => {
  const seen = watch(page), rooms = `ws://127.0.0.1:${await freePort()}/ws`;
  await page.goto(at(rooms));
  await expect(id(page, 'together')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(seen.sockets).toEqual([]); expect(seen.parts).toEqual([]);
  await id(page, 'together').click();
  await expect(page.getByText('The server does not answer just now')).toBeVisible();
  expect(seen.sockets.length).toBeGreaterThan(0); expect(seen.parts.length).toBeGreaterThan(0);
  await id(page, 'lobby-leave').click();
  await expect(id(page, 'play')).toBeVisible();
  await expect(id(page, 'together')).toBeVisible();
});

test.describe('with the real server', () => {
  test.skip(!existsSync(`${ROOMS}/src/index.js`), `The server is missing: ROOMS_DIR names the folder of game-rooms (looked in ${ROOMS})`);
  // As in production: with the riddle (proof of work) at its normal cost
  let server, rooms;
  test.beforeAll(async () => {
    const port = await freePort();
    server = spawn(process.execPath, ['src/index.js'], { cwd: ROOMS, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
    rooms = `ws://127.0.0.1:${port}/ws`;
    await expect.poll(() => fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)).toBe(true);
  });
  test.afterAll(() => { server?.kill(); });

  test('five peoples fit on the screen and a change of mind keeps the Kambari', async ({ page }) => {
    await page.goto(at(rooms));
    await id(page, 'together').click();
    await expect(id(page, 'ready')).toBeVisible({ timeout: 60_000 });
    const mine = id(page, 'people-kambara');
    await expect(page.locator('.pick.peoples button')).toHaveCount(5);
    await mine.click();
    await expect(mine).toHaveAttribute('aria-pressed', 'true');
    expect(await mine.evaluate((e) => e.getBoundingClientRect().right <= innerWidth && e.scrollWidth <= e.clientWidth)).toBe(true);
    await id(page, 'computer-add').click();
    const bot = id(page, 'computer-people-0');
    await bot.selectOption('kambara');
    await expect(bot).toHaveValue('kambara');
    await id(page, 'computer-mind-0').selectOption('cunning');
    await expect(id(page, 'computer-mind-0')).toHaveValue('cunning');
    await expect(bot).toHaveValue('kambara');
    await expect(id(page, 'seat-1')).toContainText('Kambari');
    await id(page, 'lobby-leave').click();
  });

  test('a room that does not exist', async ({ page }) => {
    await page.goto(at(rooms, '&room=000000000000'));
    await expect(id(page, 'net-error-room')).toBeVisible();
  });

  test('an invitation speaks the language of the guest, from both pages, over the old address and as a pasted link', async ({ browser }, info) => {
    test.setTimeout(240_000);
    const { baseURL } = info.project.use, seen = [], open = async (locale) => { const p = await (await browser.newContext({ baseURL, locale })).newPage(); seen.push(watch(p)); return p; };
    const place = (p) => { const u = new URL(p.url()); return [u.pathname, u.searchParams.get('room')]; }, words = { en: ['/play/', 'Play together'], de: ['/spielen/', 'Zusammen spielen'] }, rest = `?quality=low&rooms=${encodeURIComponent(rooms)}`;
    for (const [mine, theirs, locale, foreign] of [['de', 'en', 'de-DE', 'en-GB'], ['en', 'de', 'en-GB', 'de-DE']]) {
      const host = await open(locale), guest = await open(foreign);
      await host.goto(words[mine][0] + rest);
      await id(host, 'together').click();
      await expect(id(host, 'ready')).toBeVisible({ timeout: 60_000 });
      const [path, room] = place(host), link = await id(host, 'room-link').inputValue();
      expect(path).toBe(words[mine][0]); expect(room).toMatch(/^[0-9a-z]{12}$/);
      const lobby = async () => { await expect(id(guest, 'ready')).toBeVisible({ timeout: 60_000 }); await expect(guest.getByRole('heading', { name: words[theirs][1] })).toBeVisible(); expect(place(guest)).toEqual([words[theirs][0], room]); };
      await guest.goto(link); await lobby();
      // The game once lay at the root
      await id(guest, 'lobby-leave').click(); await expect(id(guest, 'together')).toBeVisible();
      await guest.goto(`/${rest}&room=${room}`); await lobby();
      // Pasted as a whole: the address of either page
      for (const page of ['play/', 'spielen/', '']) {
        await id(guest, 'lobby-leave').click();
        await id(guest, 'enter-code-open').click(); await id(guest, 'code-field').fill(` https://little-god.example/${page}?lang=de&room=${room}#x `); await id(guest, 'code-enter').click();
        await lobby();
      }
      await host.context().close(); await guest.context().close();
    }
    expect(seen.flatMap((s) => s.errors)).toEqual([]);
  });

  test('the riddle before a room is opened: seen while it is solved, told when it fails, solved on a second try', async ({ page }) => {
    const seen = watch(page), asked = [];
    let answer = (route) => route.fulfill({ status: 503, body: '{}' });
    await page.route('**/v1/challenge', async (route) => { asked.push(route.request().method()); await answer(route); });
    await page.goto(at(rooms));
    await id(page, 'together').click();
    await expect(id(page, 'net-error-pow')).toContainText('small riddle of the server could not be solved');
    // The page believes that nothing is asked for, the server does not
    answer = (route) => route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    await id(page, 'net-retry').click();
    await expect.poll(() => asked.length).toBe(2);
    await expect(id(page, 'net-error-pow')).toBeVisible();
    let go = () => {};
    answer = async (route) => { await new Promise((ok) => { go = () => ok(null); }); await route.continue(); };
    await id(page, 'net-retry').click();
    await expect(id(page, 'lobby-wait')).toContainText('Your room is being opened');
    await expect(id(page, 'lobby-working')).toContainText('small riddle');
    await expect.poll(() => asked.length).toBe(3);
    go();
    await expect(id(page, 'ready')).toBeVisible({ timeout: 60_000 });
    await expect(id(page, 'lobby-working')).toHaveCount(0);
    expect(seen.errors).toEqual([]);
  });

  test('a phone so slow that the server hangs up before the riddle is solved gets its room all the same', async ({ page }) => {
    test.setTimeout(150_000);
    const seen = watch(page);
    let go = () => {};
    await page.route('**/v1/challenge', async (route) => { await new Promise((ok) => { go = () => ok(null); }); await route.continue(); });
    await page.goto(at(rooms));
    await id(page, 'together').click();
    await expect(id(page, 'lobby-working')).toBeVisible();
    await expect.poll(() => seen.hungUp, { timeout: 60_000 }).toBeGreaterThan(0);
    await expect(id(page, 'lobby-working')).toBeVisible(); await expect(id(page, 'lobby-line')).toHaveCount(0);
    go();
    await expect(id(page, 'ready')).toBeVisible({ timeout: 90_000 });
    expect(seen.sockets.length).toBeGreaterThan(1); expect(seen.errors).toEqual([]);
  });

  test('with the keyboard alone from the start menu into a game, through its menu, to the end and back', async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'a phone has no keyboard');
    test.setTimeout(600_000);
    const slow = { timeout: 120_000 }, { baseURL } = info.project.use, page = await (await browser.newContext({ baseURL, viewport: { width: 640, height: 360 } })).newPage(), seen = watch(page), { keyboard } = page;
    const focus = () => page.evaluate(() => { const e = /** @type {HTMLElement} */ (document.activeElement); return e.dataset?.test ?? e.tagName; });
    /** Tab until it has the focus, which has to be seen; then the key */
    const go = async (name, key = 'Enter') => {
      await expect(id(page, name)).toBeVisible(slow);
      for (let i = 0; i < 90 && (await focus()) !== name; i++) await keyboard.press('Tab');
      expect(await focus()).toBe(name);
      expect(await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [e.matches(':focus-visible'), e.contains(top)]; })).toEqual([true, true]);
      if (key) await keyboard.press(key);
    };
    const named = async (role, name) => { await expect(page.getByRole(role, { name }).first()).toBeVisible(slow); };
    await page.goto(at(rooms));
    await go('together');
    await named('region', 'Play together');
    await expect(id(page, 'ready')).toBeVisible(slow);
    expect(await focus()).toBe('H2');
    await named('region', 'Your god'); await named('group', 'Colour'); await named('button', 'Blue'); await named('button', 'Red deer');
    // Leaving gives the focus back to the entry one came from
    await go('lobby-leave');
    await expect.poll(focus).toBe('together');
    await go('together'); await expect(id(page, 'ready')).toBeVisible(slow);
    await go('species-deer'); await expect(id(page, 'species-deer')).toHaveAttribute('aria-pressed', 'true');
    await go('computer-add'); await expect(id(page, 'seat-1')).toBeVisible();
    await go('ready', 'Space');
    await page.waitForFunction(() => /** @type {any} */ (window).game?.sim.tick > 5, null, slow);
    await named('region', 'Gods'); await named('button', /^Gods: Lindra in gold, You/); await named('button', 'Greet'); await expect(page.getByRole('log', { name: 'News of the shared game' })).toHaveCount(1);

    // Strip and greetings
    await go('gods'); await expect(id(page, 'gods-panel')).toBeVisible(slow); await keyboard.press('Escape');
    await expect(id(page, 'gods-panel')).toHaveCount(0); expect(await focus()).toBe('gods');
    const hello = greeted(page, 'Hello');
    await go('greet-open'); await go('greet-wave'); await hello; expect(await focus()).toBe('greet-open');

    // The menu, a pause for everybody, and on
    await go('pause'); await named('dialog', 'Menu');
    await go('net-pause'); await expect(id(page, 'hold-pause')).toBeVisible(slow); await expect.poll(focus).toBe('pause');
    // On this low screen the greetings leave the note alone
    await go('greet-open');
    const box = async (name) => page.locator(`[data-test="${name}"]`).evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
    const [note] = await box('hold-pause');
    for (const key of ['wave', 'thanks', 'help', 'attack', 'peace', 'bow']) { const [s] = await box(`greet-${key}`); expect([key, s.t >= note.b || s.l >= note.r, s.l >= 0 && s.b <= 360]).toEqual([key, true, true]); }
    await keyboard.press('Escape');
    await go('pause-end'); await expect(id(page, 'hold-pause')).toHaveCount(0, slow);

    // The end: focus in the window, back to the start
    await page.evaluate(() => { for (const t of /** @type {any} */ (window).game.sim.all('town')) t.god = 0; });
    await expect(id(page, 'net-won')).toBeVisible(slow); await named('dialog', 'Won!');
    expect(await page.evaluate(() => document.querySelector('[data-test="net-won"]')?.contains(document.activeElement))).toBe(true);
    await go('end-quit');
    await expect(id(page, 'together')).toBeVisible(slow);
    expect(seen.errors).toEqual([]);
  });

  test('link, lobby, game, reload, end, once more', async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'two pages are as much as this machine can do; one of them is a phone');
    test.setTimeout(900_000);
    const slow = { timeout: 120_000 }, { baseURL } = info.project.use;
    const a = await (await browser.newContext({ baseURL, viewport: { width: 640, height: 400 } })).newPage(), b = await (await browser.newContext({ baseURL, viewport: { width: 390, height: 640 }, hasTouch: true })).newPage(), seen = [watch(a), watch(b)];
    // Clicks go to the element itself: with a picture every second "stable" takes forever
    const tap = async (p, name) => { await expect(id(p, name)).toBeVisible(slow); await id(p, name).dispatchEvent('click'); };
    const world = (p) => p.evaluate(() => { const { sim, net, god } = /** @type {any} */ (window).game; return { tick: sim.tick, hash: sim.hash(), god, hold: net.state.hold?.why ?? '', speed: net.state.speed, pauses: net.state.pauses }; });
    // In the game and the start screen gone: until then no key counts
    const playing = (p, after = 5) => p.waitForFunction((n) => /** @type {any} */ (window).game?.sim.tick > n && !document.querySelector('.title'), after, slow);

    // Three taps: play together, ready, ready. The link leads the other straight into the lobby.
    await a.goto(at(rooms));
    await tap(a, 'together');
    await expect(id(a, 'ready')).toBeVisible(slow);
    const link = a.url(), room = new URL(link).searchParams.get('room');
    expect(room).toMatch(/^[0-9a-z]{12}$/); expect(new URL(link).searchParams.get('rooms')).toBe(rooms);
    await b.goto(link);
    await expect(id(b, 'land-text')).toBeVisible();
    await expect(id(a, 'seat-1')).toBeVisible();
    await tap(a, 'ready');
    await expect(id(b, 'seat-0')).toHaveClass(/ready/);
    await tap(b, 'ready');
    await playing(a); await playing(b);
    expect([(await world(a)).god, (await world(b)).god]).toEqual([0, 1]);

    // Greeting, wish for speed, pause by key
    const hello = greeted(a, 'Fjell in blue');
    await tap(b, 'greet-open'); await tap(b, 'greet-wave'); await hello;
    await a.keyboard.press('2');
    // Measured in the page of the one who agrees: from the tap until the game is faster, no look from outside in it
    await expect(id(b, 'wish-too')).toBeVisible(slow);
    const agreed = await b.evaluate(() => new Promise((ok) => {
      const { net } = /** @type {any} */ (window).game, at = performance.now(); let last = at, busy = 0;
      const clock = setInterval(() => { const now = performance.now(); busy = Math.max(busy, now - last); last = now; if (net.state.speed === 2) { clearInterval(clock); ok([now - at, busy].map(Math.round)); } }, 5);
      /** @type {HTMLElement} */ (document.querySelector('[data-test="wish-too"]')).click();
    }));
    console.log('ms from agreeing until the game is faster, longest time the page was busy in it:', ...agreed);
    await expect.poll(async () => (await world(a)).speed, slow).toBe(2);
    await a.keyboard.press('Space');
    await expect(id(b, 'hold-pause')).toContainText('Lindra in gold', slow);

    // The pause holds while one loads anew and is back in the same world
    await b.reload();
    await playing(b);
    await expect.poll(async () => { const [x, y] = [await world(a), await world(b)]; return x.tick === y.tick && x.hash === y.hash && y.god === 1 && y.hold === 'pause'; }, slow).toBe(true);

    // The server tells whoever loads anew the speed of the game and what is left of the pauses: b has all of them, a has used one
    await expect.poll(async () => { const { speed, pauses } = await world(b); return [speed, pauses]; }, slow).toEqual([2, 3]);
    await tap(a, 'pause-end');
    await expect.poll(async () => (await world(b)).hold, slow).toBe('');
    await a.reload();
    await playing(a);
    await expect.poll(async () => { const { speed, pauses } = await world(a); return [speed, pauses]; }, slow).toEqual([2, 2]);
    // Whoever leaves takes the own pause along, so it is a who pauses
    await a.keyboard.press('Space');
    await expect(id(b, 'hold-pause')).toContainText('Lindra in gold', slow);

    // Leaving asks twice and leaves a way back
    await tap(b, 'pause'); await tap(b, 'quit'); await tap(b, 'quit-sure');
    await expect(id(b, 'rejoin')).toBeVisible(slow);
    expect(new URL(b.url()).searchParams.has('room')).toBe(false);
    await tap(b, 'rejoin');
    await playing(b);
    await expect.poll(async () => { const [x, y] = [await world(a), await world(b)]; return x.tick === y.tick && x.hash === y.hash && y.god === 1 && y.hold === 'pause'; }, slow).toBe(true);

    // In the pause both worlds are changed in the same way: all towns to the first god. The rules then decide by themselves.
    for (const p of [a, b]) await p.evaluate(() => { for (const t of /** @type {any} */ (window).game.sim.all('town')) t.god = 0; });
    await tap(a, 'pause-end');
    await expect(id(a, 'net-won')).toBeVisible(slow); await expect(id(b, 'net-lost')).toBeVisible(slow);
    await expect(id(b, 'results')).toContainText('Fjell in blue');

    // Once more: a new room, and the other is asked
    await tap(b, 'net-again');
    await expect(id(b, 'ready')).toBeVisible(slow);
    await expect(id(a, 'end-invited')).toBeVisible(slow); await tap(a, 'net-again');
    await expect(id(a, 'ready')).toBeVisible(slow);
    await expect(id(b, 'seat-1')).toBeVisible();
    const next = [a, b].map((p) => new URL(p.url()).searchParams.get('room'));
    expect(next[0]).toBe(next[1]); expect(next[0]).not.toBe(room);
    expect(seen.map((s) => s.errors)).toEqual([[], []]);
  });

  test('a world of the host: refused, chosen, sent to the guest, played, still there after a reload', async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'two pages are as much as this machine can do; one of them is a phone');
    test.setTimeout(900_000);
    const slow = { timeout: 120_000 }, { baseURL } = info.project.use;
    const a = await (await browser.newContext({ baseURL, viewport: { width: 640, height: 400 } })).newPage(), b = await (await browser.newContext({ baseURL, viewport: { width: 390, height: 640 }, hasTouch: true })).newPage(), seen = [watch(a), watch(b)];
    const tap = async (p, name) => { await expect(id(p, name)).toBeVisible(slow); await id(p, name).dispatchEvent('click'); };
    const world = (p) => p.evaluate(() => { const { sim, net, god } = /** @type {any} */ (window).game; return { tick: sim.tick, hash: sim.hash(), land: sim.land, aims: /** @type {any} */ (window).game.hud.quests.map((q) => q.id), god, hold: net.state.hold?.why ?? '', quests: sim.options.story }; });
    // In the game and the start screen gone: until then no key counts
    const playing = (p, after = 5) => p.waitForFunction((n) => /** @type {any} */ (window).game?.sim.tick > n && !document.querySelector('.title'), after, slow);
    const base = exampleWorld({ name: 'Two <i>banks</i>', about: 'A river, & a drum' }), next = place(base.world, { kind: 'town', god: 1, x: 330_000, z: 330_000, people: 'fjell' }).world;
    const file = (w) => ({ name: 'x.littlegod', mimeType: 'application/zip', buffer: Buffer.from(packWorld({ world: w, grids: base.grids })) });

    await a.goto(at(rooms)); await tap(a, 'together'); await expect(id(a, 'ready')).toBeVisible(slow);
    await b.goto(a.url()); await expect(id(b, 'land-text')).toBeVisible(slow);
    await tap(a, 'land-own'); await expect(id(a, 'world-none')).toBeVisible();
    for (const [f, words] of [[{ ...file(next), buffer: Buffer.from('PK nothing') }, 'damaged'], [file(base.world), 'only room for one'], [file({ ...next, story: 'quest(' }), 'story of this world has a mistake']]) {
      await id(a, 'world-file').setInputFiles(f);
      await expect(id(a, 'world-error')).toContainText(words, slow);
    }
    await id(a, 'world-file').setInputFiles(file(change(next, base.world.next, { seat: 1 })));
    for (const p of [a, b]) { await expect(id(p, 'world-name')).toHaveText('Two <i>banks</i>', slow); await expect(id(p, 'world-card')).toContainText('tells a story'); }
    await expect(id(a, 'world-error')).toHaveCount(0);
    await expect(id(b, 'seat-given')).toContainText('Fjell'); await expect(id(b, 'world-file')).toHaveCount(0);

    // Another one instead: the example of the editor for several people
    await tap(a, 'world-example-star');
    for (const p of [a, b]) await expect(id(p, 'world-name')).toHaveText('A Star for All', slow);
    await expect(id(b, 'seat-given')).toContainText('Seidin'); await expect(id(a, 'seat-3')).toContainText('Computer');

    // A reload in the lobby has the world again, also that of the host
    await a.reload(); await expect(id(a, 'world-name')).toBeVisible(slow); await expect(id(a, 'ready')).toBeEnabled();
    await tap(a, 'ready'); await tap(b, 'ready');
    await playing(a); await playing(b);
    const same = (...more) => expect.poll(async () => { const [x, y] = [await world(a), await world(b)]; return x.tick === y.tick && x.hash === y.hash && x.hold === 'pause' && y.hold === 'pause' && x.god === 0 && y.god === 1 && more.every(Boolean); }, slow).toBe(true);
    // The opening scene of the story: its keys are its own until it is skipped
    await tap(a, 'scene-skip'); await expect(id(a, 'scene')).toHaveCount(0);
    await a.keyboard.press('Space'); await same();
    const now = await world(b);
    expect(now.land).toMatch(/^own_/); expect(now.quests).toBe(1);

    // A page that comes back, once with the world it has kept, once without: then the other hands it over again
    await b.reload(); await playing(b); await same();
    await b.evaluate(() => { for (const k of Object.keys(sessionStorage)) if (k.endsWith('.room.world')) sessionStorage.removeItem(k); });
    await b.reload(); await playing(b); await same();
    await tap(a, 'pause-end');
    // Both have the quest of their own
    for (const p of [a, b]) await expect.poll(async () => (await world(p)).aims, slow).toContain('q1');
    expect(seen.map((s) => s.errors)).toEqual([[], []]);
  });
});
