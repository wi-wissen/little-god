// A long game of four on the real server (repo game-rooms, folder ROOMS_DIR): two pages against two players without a screen
// (scripts/net/guests.mjs), two and two allied. One guest leaves and comes back, one page loads anew, and all worlds stay the same.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { createInterface } from 'node:readline';
import { test, expect } from '@playwright/test';

const ROOMS = process.env.ROOMS_DIR || '/home/user/game-rooms';
/** Ten minutes of the game, and when something happens on the way (turns of 100 ms) */
const END = 6200, LEAVES = 1200, RELOAD = 3400;
const freePort = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = /** @type {any} */ (s.address()); s.close(() => ok(port)); }); });
const id = (page, name) => page.locator(`[data-test="${name}"]`).first();

test('four gods, two and two, for ten minutes', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'two pages are as much as this machine can do; once is enough');
  test.skip(!existsSync(`${ROOMS}/src/index.js`), `The server is missing: ROOMS_DIR names the folder of game-rooms (looked in ${ROOMS})`);
  test.setTimeout(2_400_000);
  const port = await freePort(), rooms = `ws://127.0.0.1:${port}/ws`, children = [], long = { timeout: 1_500_000 }, slow = { timeout: 180_000 }, { baseURL } = info.project.use;
  children.push(spawn(process.execPath, ['src/index.js'], { cwd: ROOMS, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' }));
  try {
    await expect.poll(() => fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)).toBe(true);
    const page = async () => { const p = await (await browser.newContext({ baseURL, viewport: { width: 480, height: 320 } })).newPage(); p.on('pageerror', (e) => errors.push(String(e))); return p; };
    const errors = [], a = await page(), b = await page();
    const tap = async (p, name) => { await expect(id(p, name)).toBeVisible(slow); await id(p, name).dispatchEvent('click'); };
    const net = (p) => p.evaluate(() => { const { sim, net: n, god } = /** @type {any} */ (window).game; return { tick: sim.tick, god, team: sim.gods.map((g) => g.team), notes: n.notes, here: n.state.seats.map((s) => s.here), speed: n.state.speed, phase: n.state.phase }; });
    const at = (p, n) => p.waitForFunction((t) => /** @type {any} */ (window).game?.sim.tick >= t, n, { ...long, polling: 500 });
    /** The page notes the hash of every 50th turn */
    const listen = (p) => p.evaluate(() => { const w = /** @type {any} */ (window), { net: n } = w.game, ended = n.ended.bind(n); w.hashes = []; n.ended = (sim) => { ended(sim); if (n.sim.tick % 50 === 0) w.hashes.push([n.sim.tick, n.sim.hash()]); }; });
    const all = new Map(), bad = [], count = [0, 0, 0, 0];
    const note = (who, tick, h) => { count[who]++; if (!all.has(tick)) all.set(tick, h); else if (all.get(tick) !== h) bad.push([who, tick]); };
    const collect = async (p, who) => { for (const [t, h] of await p.evaluate(() => /** @type {any} */ (window).hashes.splice(0))) note(who, t, h); };

    await a.goto(`/?quality=low&lang=en&rooms=${encodeURIComponent(rooms)}`);
    await tap(a, 'together'); await tap(a, 'size-0'); await tap(a, 'team-1');
    await expect(id(a, 'seat-0')).toBeVisible(slow);
    await b.goto(a.url());
    await tap(b, 'team-1');
    await expect(id(a, 'seat-1')).toBeVisible(slow);
    const heard = [], guests = spawn(process.execPath, ['scripts/net/guests.mjs', rooms, new URL(a.url()).searchParams.get('room'), '--team', '2', '--leaves', String(LEAVES), '--away', '45'], { stdio: ['ignore', 'pipe', 'inherit'] });
    children.push(guests);
    createInterface({ input: guests.stdout }).on('line', (l) => { const m = JSON.parse(l); if (m.hash) note(2 + m.guest, m.hash, m.h); else heard.push(m); });
    await expect(id(a, 'seat-3')).toHaveClass(/ready/, slow);
    await tap(a, 'ready'); await tap(b, 'ready');
    await at(a, 6); await at(b, 6);
    await listen(a); await listen(b);
    const teams = (await net(a)).team;
    expect([teams[0] === teams[1], teams[2] === teams[3], teams[0] !== teams[2]]).toEqual([true, true, true]);
    await expect(id(a, 'gods')).toHaveAttribute('aria-label', /, You,.*, Ally,.*, Rival,.*, Rival,/, slow);

    // The two guests take their seats in the order they arrive, so the one who leaves sits in either of the last two.
    // Watched from the beginning: until all agree on the speed the guest may have left, and on a slow machine be back before anybody looks
    const gone = a.waitForFunction(() => { const { seats } = /** @type {any} */ (window).game.net.state; return ['true,true,true,false', 'true,true,false,true'].includes(seats.map((s) => s.here).join()); }, null, { ...long, polling: 200 });
    // Faster by agreement of all four
    await a.keyboard.press('3'); await tap(b, 'wish-too');
    await expect.poll(async () => (await net(b)).speed, slow).toBe(4);
    await at(a, LEAVES + 60); await gone;
    await expect.poll(async () => (await net(b)).here, long).toEqual([true, true, true, true]);
    await at(b, RELOAD);
    await collect(b, 1);
    await b.reload();
    await at(b, RELOAD); await listen(b);
    await at(a, END); await at(b, END);
    await collect(a, 0); await collect(b, 1);
    const [x, y] = [await net(a), await net(b)];
    console.log('hashes compared', count, 'turns', x.tick, y.tick, 'speed', x.speed, y.speed, JSON.stringify(heard));
    expect(bad).toEqual([]);
    for (const n of count) expect(n).toBeGreaterThan(60);
    expect([x.notes, y.notes, x.phase, y.phase, y.god]).toEqual([[], [], 'game', 'game', 1]);
    expect(heard.filter((m) => m.guest === 1).map((m) => m.phase ?? (m.left ? 'left' : 'returns'))).toEqual(expect.arrayContaining(['lobby', 'game', 'left', 'returns']));
    expect(heard.filter((m) => m.error)).toEqual([]);
    expect(errors).toEqual([]);
  } finally { for (const c of children) c.kill(); }
});
