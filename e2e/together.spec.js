// Two pages play one game over the real server (repo game-rooms, folder ROOMS_DIR). Without the folder there is nothing to test against.
// The page comes from Vite itself, so that the test sits on the same modules as the game.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { test, expect } from '@playwright/test';
import { createServer as createVite } from 'vite';

const ROOMS = process.env.ROOMS_DIR || '/home/user/game-rooms';
test.skip(!existsSync(`${ROOMS}/src/index.js`), `The server is missing: ROOMS_DIR names the folder of game-rooms (looked in ${ROOMS})`);
test.describe.configure({ mode: 'serial' });

const freePort = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = /** @type {any} */ (s.address()); s.close(() => ok(port)); }); });
let server, vite, base, rooms;
test.beforeAll(async ({}, info) => {
  if (info.project.name !== 'desktop') return;
  const port = await freePort();
  server = spawn(process.execPath, ['src/index.js'], { cwd: ROOMS, env: { ...process.env, PROOF: 'off', PORT: String(port) }, stdio: 'ignore' });
  rooms = `ws://127.0.0.1:${port}/ws`;
  // A cache of its own: the shared one is built anew whenever another checkout has other packages, and then pages get modules that no longer exist
  vite = await createVite({ cacheDir: 'test-results/vite-together', optimizeDeps: { entries: ['e2e/together.html'] }, server: { port: await freePort(), host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
  await vite.listen();
  base = vite.resolvedUrls.local[0];
});
test.afterAll(async () => { server?.kill(); await vite?.close(); });

const errorsOf = (page) => { const l = []; page.on('pageerror', (e) => l.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && /shader|THREE|\[net\]|fault/i.test(m.text())) l.push(m.text().slice(0, 300)); }); return l; };
async function sit(page) {
  await page.goto(`${base}e2e/together.html?rooms=${encodeURIComponent(rooms)}`);
  await page.waitForFunction(() => window.here);
}
const state = (page) => page.evaluate(() => ({ ...window.net.state, tick: window.net.sim?.tick ?? -1, god: window.net.state.god }));
const phase = (page, p) => page.waitForFunction((x) => window.net.state.phase === x, p, { timeout: 60_000 });
const playing = (page) => page.waitForFunction(() => window.game?.sim.tick > 5 && window.net.state.phase === 'game', null, { timeout: 90_000 });
/** On a machine with other work */
const late = { timeout: 60_000 };
const median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

test('two pages, one world', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'two pages are as much as this machine can do; once is enough');
  test.setTimeout(720_000);
  const context = () => browser.newContext({ viewport: { width: 640, height: 400 } });
  const a = await (await context()).newPage(), b = await (await context()).newPage(), errors = [errorsOf(a), errorsOf(b)];
  // Greet the server before loading a second page. On a slow machine that load can exceed the server's hello deadline.
  await sit(a);
  await a.evaluate(() => window.net.open());
  await phase(a, 'lobby');
  const { room } = await state(a);
  await sit(b);
  await b.evaluate((r) => window.net.join(r), room);
  await phase(b, 'lobby');
  await a.evaluate(() => window.net.setup({ size: 0, villages: 1 }));
  await a.waitForFunction(() => window.net.state.seats.filter((s) => s.kind === 'human').length === 2);
  for (const p of [a, b]) await p.evaluate(() => { window.net.mine({ colour: window.net.state.seat, people: window.net.state.seat ? 'fjell' : 'kambara' }); window.net.prepared(true); });
  await playing(a); await playing(b);
  const gods = [(await state(a)).god, (await state(b)).god];
  expect(new Set(gods).size).toBe(2);
  for (const p of [a, b]) expect(await p.evaluate(() => window.game.sim.gods.map((g) => g.people))).toEqual(['kambara', 'fjell']);

  // Everybody begins at the own town
  for (const p of [a, b]) expect(await p.evaluate(async () => { const { townOf } = await import('/src/sim/town.js'), { game } = window, t = townOf(game.sim, game.god); return Math.hypot(game.rig.x - t.x / 1000, game.rig.z - t.z / 1000); })).toBeLessThan(5);

  // The hand of the other is seen, its greeting too
  const box = async (p, x, y) => { await p.mouse.move(x, y); await p.waitForTimeout(150); };
  for (let i = 0; i < 8; i++) await box(a, 200 + i * 20, 200);
  await expect.poll(() => b.evaluate((g) => window.net.hands.has(g), gods[0]), late).toBe(true);
  await a.evaluate(() => window.game.greet('wave'));
  await expect.poll(() => b.evaluate(() => window.seen.greets.length), late).toBe(1);

  // The hand answers before the world has heard of it
  const at = /** @type {[number, number]} */ (await a.evaluate(() => window.does.finger()));
  await a.mouse.move(...at); await a.waitForTimeout(400); await a.mouse.down(); await a.waitForTimeout(100);
  for (let i = 1; i < 8; i++) { await a.mouse.move(at[0] + i * 8, at[1] - i * 3); await a.waitForTimeout(60); }
  await a.waitForFunction(() => window.felt.hand && window.felt.world, null, { timeout: 30_000 });
  const felt = await a.evaluate(() => window.felt);
  console.log('ms from the grab until the hand has it, until the world has it:', Math.round(felt.hand - felt.ask), Math.round(felt.world - felt.ask));
  expect(felt.hand).toBeLessThanOrEqual(felt.world);
  await a.waitForTimeout(600); await a.mouse.up();
  await expect.poll(() => a.evaluate(() => window.game.sim.gods[window.game.god].hand.holds), { timeout: 30_000 }).toBe(0);

  // Both build, throw and pray
  const t0 = Date.now(), bytes = async (p) => p.evaluate(() => [window.seen.up, window.seen.down]), before = [await bytes(a), await bytes(b)];
  const [ha, hb] = await Promise.all([a, b].map((p) => p.evaluate(() => window.does.build())));
  expect(ha && hb).toBeTruthy();
  const [ta, tb] = await Promise.all([a.evaluate(() => window.does.throw('rock')), b.evaluate(() => window.does.throw('tree'))]);
  expect(ta && tb).toBeTruthy();
  await Promise.all([a, b].map((p) => p.evaluate(() => window.does.pray())));
  for (const p of [a, b]) for (const h of [ha, hb]) await expect.poll(() => p.evaluate(({ x, z }) => [...window.game.sim.all('building')].some((e) => Math.hypot(e.x - x, e.z - z) < 3000), h), late).toBe(true);
  // pointers go on moving, so that the hands cost what they cost
  for (let i = 0; Date.now() - t0 < 62_000; i++) await Promise.all([box(a, 200 + (i % 20) * 10, 180), box(b, 420 - (i % 20) * 10, 220)]);
  const seconds = (Date.now() - t0) / 1000, after = [await bytes(a), await bytes(b)];
  console.log('bytes per second (up, down):', after.map((x, i) => x.map((v, k) => Math.round((v - before[i][k]) / seconds)).join(' ')).join(' | '), 'delay, ping:', (await Promise.all([a, b].map(state))).map((s) => `${s.delay} ${s.ping}`).join(' | '));
  const same = async () => {
    const [x, y] = await Promise.all([a, b].map((p) => p.evaluate(() => window.seen.hashes))), both = Object.keys(x).filter((t) => t in y);
    for (const t of both) expect(x[t], `tick ${t}`).toBe(y[t]);
    return both.length;
  };
  await expect.poll(same, { timeout: 120_000 }).toBeGreaterThan(5);
  const work = await a.evaluate(() => window.seen.frames.slice(-60));
  console.log('frame in ms (median):', median(work).toFixed(1));

  // Pausing is a wish: the menu of one page alone stops nothing
  await a.evaluate(() => { window.game.hud.paused = true; });
  const t = (await state(a)).tick;
  await expect.poll(async () => (await state(a)).tick, { timeout: 30_000 }).toBeGreaterThan(t + 5);
  await b.evaluate(() => window.game.pause(true));
  await a.waitForFunction(() => window.game.hud.net?.hold?.why === 'pause', null, { timeout: 30_000 });
  // Turns that were on their way are still played; then the world stands
  const turns = () => Promise.all([a, b].map((p) => p.evaluate(() => [window.net.sim.tick, window.net.behind, window.net.state.hold?.why])));
  await expect.poll(async () => { const [x, y] = await turns(); return x[0] === y[0] && !x[1] && !y[1] && x[2] === 'pause' && y[2] === 'pause'; }, { timeout: 60_000 }).toBe(true);
  const still = (await state(a)).tick;
  await a.waitForTimeout(1500);
  expect((await state(a)).tick).toBe(still);
  await b.evaluate(() => window.game.pause(false));
  await expect.poll(async () => (await state(a)).tick, { timeout: 30_000 }).toBeGreaterThan(still + 5);

  // One page loads anew and is back in the same world
  // Reload the actual test page only once within the room's reconnect window.
  await b.reload();
  await b.waitForFunction(() => window.here);
  await b.evaluate((r) => window.net.join(r), room);
  await playing(b);
  expect((await state(b)).god).toBe(gods[1]);
  const back = (await state(b)).tick;
  // The world waits for whoever comes back: without a graphics card the first pictures alone take 20 s, on a busy machine far more
  for (const p of [b, a]) await expect.poll(async () => (await state(p)).tick, { timeout: 180_000 }).toBeGreaterThan(back + 110);
  await expect.poll(same, { timeout: 60_000 }).toBeGreaterThan(1);
  expect(await b.evaluate(() => window.net.notes)).toEqual([]);

  // Ten new worlds: nothing stays behind
  const memory = () => a.evaluate(() => { const { geometries, textures } = window.game.world.renderer.info.memory; return { geometries, textures }; });
  const renew = (n) => a.evaluate(async (k) => {
    const { loadGame, saveGame } = await import('/src/sim/serialize.js'), { game, net } = window, frame = () => new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); });
    const rig = [game.rig.x, game.rig.z, game.rig.dist].map(Math.round), times = [];
    for (let i = 0; i < k; i++) { const at = performance.now(); game.load(net.sim = loadGame(JSON.parse(JSON.stringify(saveGame(net.sim))))); times.push(Math.round(performance.now() - at)); await frame(); await frame(); }
    return { rig, now: [game.rig.x, game.rig.z, game.rig.dist].map(Math.round), times };
  }, n);
  await renew(2);
  const m0 = await memory(), r = await renew(10), m1 = await memory();
  console.log('memory before and after ten worlds:', JSON.stringify([m0, m1]), 'ms:', r.times.join(' '));
  expect(r.now).toEqual(r.rig);
  expect(m1.geometries - m0.geometries).toBeLessThan(10); expect(m1.textures - m0.textures).toBeLessThan(5);
  expect(errors).toEqual([[], []]);
});
