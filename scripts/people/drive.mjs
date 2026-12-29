// A drive like that of a player, with the wheel and the hand on the ground: for how long are light people (near/far.js) seen close by, and why?
//   node scripts/people/drive.mjs [build = dist] [lands = cove,blossom,lindra] [levels = medium,high] [goodness = 900]
// SHOTS=<folder>: pictures of the first drive. W, H: size of the picture; small ones draw faster, in software the times are longer than on a real device.
// FIRST=1: only the first drive. WAIT: seconds before the first drive (2.5). AT=x,z: where to, else where most people are. For every leg: seconds (and pictures) of the longest spell in which somebody in the picture closer than NEAR
// was a light figure, how many had more than half a second, and who still is one at the end of the stop, with the reason.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const [outDir = 'dist', lands = 'cove,blossom,lindra', levels = 'medium,high', good = '900'] = process.argv.slice(2), E = process.env, NEAR = 15;
const server = await preview({ build: { outDir }, preview: { port: +(E.PORT ?? 4320), strictPort: false }, logLevel: 'silent' }), url = server.resolvedUrls?.local[0], W = +(E.W ?? 480), H = +(E.H ?? 300);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
if (E.SHOTS) mkdirSync(E.SHOTS, { recursive: true });
for (const land of lands.split(',')) for (const level of levels.split(',')) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: E.SHOTS ? 2 : 1 }); 
  // Nothing is really drawn but the pictures of SHOTS, for which the game stands still: the software would need a second for a picture, a graphics card a few milliseconds. Loading, shaders and pictures are real.
  await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, w = /** @type {any} */ (window), may = (old) => function (...a) { if (w.drawing) return old.apply(this, a); }; for (const n of ['drawElements', 'drawArrays', 'drawRangeElements', 'drawElementsInstanced', 'drawArraysInstanced']) P[n] = may(P[n]); const ext = P.getExtension; P.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw') for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) if (!e[k].mine) { e[k] = may(e[k]); e[k].mine = 1; } return e; }; });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto(`${url}play/?land=${land}&seed=1&quality=${level}`, { waitUntil: 'commit' }); await page.waitForFunction(() => /** @type {any} */ (window).game?.sim.tick > 3, null, { timeout: 60000 });
  const spot = await page.evaluate(([good, at, near, land]) => {
    const w = /** @type {any} */ (window), g = w.game, V = g.world; let S = g.sim; if (!S.count('person')) { S = new S.constructor({ land, seed: 1, options: { story: 1 } }); for (let i = 0; i < 40; i++) S.step(); g.sim = S; V.setSim(S); } for (const q of S.gods) q.alignment = good; g.hud.dialog = null; g.hud.held = false;
    for (let i = 0; i < 300; i++) S.step(); while (S.tick % 4800 !== 700) S.step();  V.align.update(S, 0, true); V.interp = new V.interp.constructor(S);
    const P = [...S.all('person')].filter((p) => !p.door); let best = at, most = -1; if (!best) for (const p of P) { const n = P.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5000).length; if (n > most) { most = n; best = [p.x / 1000, p.z / 1000]; } }
    const v = V.views.find((x) => x.stats?.near !== undefined), N = v.stats.near.stats, far = v.stats.far, put = far.put; let seen = new Map();
    w.v = v; const log = (w.log = { legs: {}, leg: '', frames: 0, start: 0 }), spells = new Map(); w.spells = spells;
    far.put = function (folk, c, x, y, z, yaw, m, al, o, d, left = 16) { if (left > 8) seen.set(o.id, d); return put.call(this, folk, c, x, y, z, yaw, m, al, o, d, left); };
    const why = (w.why = (id) => { const n = N.known.get(id), p = N.places.of(id); if (!n?.who) return 'nobody of this age'; if (!p) return `no place: ${n.who.person}`; if (p.person !== n.who.person) return 'waits for a place'; if (!p.thing.levels.some((l) => l?.ready)) return p.thing.failed ? 'failed' : 'loads'; return n.want === 2 ? 'not wanted' : n.act ? 'fades' : 'no movement for it'; });
    const end = v.end?.bind(v); void end; const tick = () => {
      const t = performance.now(), L = log.legs[log.leg]; if (L) {
        L.frames++; L.time = t - L.start;
        for (const [id, d] of seen) if (d < near) { let s = spells.get(id); if (!s) spells.set(id, s = { from: L.last ?? t, frames: 0 }); s.frames++; const o = L.who[id] ??= { ms: 0, frames: 0, near: 99, why: '' }, ms = t - s.from; if (ms > o.ms) { o.ms = ms; o.frames = s.frames; o.why = why(id); } o.near = Math.min(o.near, d); }
        for (const id of [...spells.keys()]) if (!(seen.get(id) < near)) spells.delete(id); L.last = t; L.now = [...seen].filter(([, d]) => d < near).map(([id, d]) => [id, d, why(id)]); L.fine = N.known && [...N.known.values()].filter((n) => n.frame >= 0 && n.change.to < 2 && n.thing).length;
      } seen = new Map(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    w.leg = (name) => { spells.clear(); log.leg = name; log.legs[name] = { frames: 0, start: performance.now(), who: {}, now: [] }; };
    g.rig.yaw = 0.4; g.rig.lookAt(best[0], best[1], { dist: 90, instant: true }); return best;
  }, [+good, E.AT?.split(',').map(Number) ?? null, NEAR, land]);
  await page.waitForTimeout(+(E.WAIT ?? 2.5) * 1000); await page.mouse.move(W / 2, H / 2);
  const leg = (name) => page.evaluate((n) => /** @type {any} */ (window).leg(n), name), dist = () => page.evaluate(() => /** @type {any} */ (window).game.rig.dist), shot = async (n) => {
    if (!E.SHOTS) return; await page.evaluate(() => { const w = /** @type {any} */ (window), g = w.game; w.was = g.loop; cancelAnimationFrame(g.raf); g.loop = () => {}; w.drawing = true; const s = document.createElement('style'); s.id = 'bare'; s.textContent = '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }'; document.head.append(s); g.world.frame(0.0001, g.acc / 100 || 0); });
    await page.screenshot({ path: `${E.SHOTS}/${land}-${level}-${n}.png`, timeout: 60000 });
    await page.evaluate(() => { const w = /** @type {any} */ (window), g = w.game; w.drawing = false; document.getElementById('bare')?.remove(); g.loop = w.was; g.last = performance.now(); g.raf = requestAnimationFrame(g.loop); });
  };
  // The wheel, about 2 s from 90 m to 9 m as a player does it
  const zoom = async (to, name) => { const t0 = Date.now(); let i = 0; while (true) { const d = await dist(); if (to < d ? d <= to * 1.15 : d >= to * 0.87) break; if (Date.now() - t0 > (E.SHOTS ? 100000 : 15000)) break; await page.mouse.wheel(0, to < d ? -120 : 120); await page.waitForTimeout(90); if (name && ++i % 4 === 0 && (await dist()) < 30) await shot(`${name}-${String(i).padStart(2, '0')}`); } };
  const stop = async (n, ms = 5000) => { for (let i = 0; i < 5; i++) { await page.waitForTimeout(ms / 5); if (n) await shot(`${n}-stop${i}`); } };
  const drag = async (dx, dy) => { await page.mouse.move(W / 2, H / 2); await page.mouse.down({ button: 'right' }); for (let i = 1; i <= 12; i++) { await page.mouse.move(W / 2 + (dx * i) / 12, H / 2 + (dy * i) / 12); await page.waitForTimeout(40); } await page.mouse.up({ button: 'right' }); await page.mouse.move(W / 2, H / 2); };
  await leg('first'); await zoom(9, 'first'); await stop('first');
  if (!E.FIRST) { await leg('turn'); await drag(W / 3, 0); await stop();
  await leg('out'); await zoom(70); await page.waitForTimeout(1500);
  await leg('again'); await zoom(9); await stop();
  await leg('jump'); await page.evaluate(([x, z]) => { const g = /** @type {any} */ (window).game; g.rig.lookAt(x + 60, z + 60, { dist: 60, instant: true }); }, spot); await page.waitForTimeout(2500);
  await leg('jump'); await page.evaluate(([x, z]) => { const g = /** @type {any} */ (window).game; g.rig.lookAt(x, z, { dist: 9 }); }, spot); await stop(); }
  const legs = await page.evaluate(() => /** @type {any} */ (window).log.legs);
  for (const [name, L] of Object.entries(legs)) {
    if (name === 'out') continue; const all = Object.values(L.who).sort((a, b) => b.ms - a.ms), left = {}; for (const [, , y] of L.now) left[y] = (left[y] ?? 0) + 1;
    console.log(land.padEnd(8), level.padEnd(7), name.padEnd(6), `${(L.frames / (L.time / 1000)).toFixed(0)} fps`.padStart(7), `longest ${((all[0]?.ms ?? 0) / 1000).toFixed(1)} s (${all[0]?.frames ?? 0} pictures, ${all[0]?.why ?? ''})`.padEnd(56), `over 0.5 s: ${all.filter((o) => o.ms > 500).length} of ${all.length}`.padEnd(22), 'at the end:', L.now.length ? JSON.stringify(left) : 'nobody', 'fine:', L.fine);
  }
  await page.close();
}
await browser.close(); await server.close(); process.exit(0);
