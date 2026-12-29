// Platoons in the running game, near and middle:
//   scripts/people/browser.sh node scripts/people/platoon.mjs <out folder> people,arm,align,what,distance[,day,yaw,pitch,rank] …
// arm: sword, bow, or child, elder, adult, priest: then six citizens stand there. align −1000 … 1000; what: stand, march, fight, shoot; day 0 … 1 (0.3 morning, 0.85 night). SIZE=1200x700, QUALITY=medium, MEN=15
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const [out, ...jobs] = process.argv.slice(2), [w, h] = (process.env.SIZE ?? '1200x700').split('x').map(Number), men = Number(process.env.MEN ?? 15);
if (!jobs.length) { console.error('usage: platoon.mjs <out> people,arm,align,what,distance …'); process.exit(1); }
mkdirSync(out, { recursive: true });
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), cacheDir: `${out}/.vite`, logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.goto(`http://localhost:${server.httpServer.address().port}/?land=arena&lang=de&quality=${process.env.QUALITY ?? 'medium'}`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.game?.sim.tick > 2, null, { timeout: 90_000 });
await page.addStyleTag({ content: '#app > * > :not(canvas):not(:has(canvas)){visibility:hidden!important}' });
for (const job of jobs) {
  const [people, arm, align, what, dist, day = 0.3, yaw = 0.6, pitch = 0.4, rank = 1] = job.split(',');
  const info = await page.evaluate(async (o) => {
    const g = window.game, S = g.sim, army = { ...(await import('/src/sim/systems/army.js')), ...(await import('/src/sim/systems/army/muster.js')) }, M = 1000;
    g.hud.paused = true; g.tour?.stop?.();
    for (const q of [...S.all('platoon')]) army.dissolve(S, q);
    for (const p of [...S.all('person')]) if (Math.hypot(p.x - 262 * M, p.z - 362 * M) < 40 * M) S.remove(p); // room for the two platoons
    for (const c of [...S.all('creature')]) S.remove(c);
    const [own, foe] = [...S.all('town')], other = o.people === 'fjell' ? 'lindra' : 'fjell';
    own.people = S.gods[0].people = o.people; foe.people = S.gods[1].people = other; for (const god of S.gods) god.alignment = o.align;
    const at = { x: 262 * M, z: 352 * M }, arms = ['sword', 'bow'].includes(o.arm), { addPerson } = await import('/src/sim/town.js'), { YEAR } = await import('/src/sim/data/people.js'), years = { child: 9, elder: 82 }[o.arm] ?? 35;
    const q = arms ? army.addPlatoon(S, own, o.arm, o.men, at.x, at.z, { level: o.rank }) : null, folk = q ? [] : Array.from({ length: 6 }, (_, i) => addPerson(S, own, at.x + (i % 3) * 1400, at.z + (i > 2 ? 1500 : 0), { sex: i % 2, days: (years * YEAR) / 4800, rot: 0, ...(o.arm === 'priest' ? { disciple: 1, job: 'worshipper' } : {}) }));
    if (o.what === 'fight' || o.what === 'shoot') { const f = army.addPlatoon(S, foe, 'sword', o.men, at.x, at.z + (o.what === 'fight' ? 7 : 24) * M, { rot: 2048 }); S.command({ type: 'order', god: 0, target: q.id, at: f.id }); }
    if (o.what === 'march') S.command({ type: 'order', god: 0, target: q.id, x: at.x, z: at.z + 30 * M });
    for (let i = 0; i < ({ march: 45, fight: 55, shoot: 60 }[o.what] ?? (q ? 5 : 1)); i++) g.step();
    if (o.arm === 'priest') for (const p of folk) Object.assign(p, { disciple: 1, job: 'worshipper' }); // after the step: without an altar near they lose it at once
    const day0 = Math.round(o.day * 4800); S.tick += (((day0 - S.tick) % 4800) + 4800) % 4800;
    g.world.setSim(S); g.world.align.update(S, 0, true);
    const list = q ? army.menOf(S, q) : folk, D = [Math.sin(o.yaw), Math.cos(o.yaw)], mid = list.map((p) => [p.x / M, p.z / M]).sort((a, b) => b[0] * D[0] + b[1] * D[1] - a[0] * D[0] - a[1] * D[1])[1]; // one of the first row
    Object.assign(g.rig, { yaw: o.yaw, pitch: o.pitch }); g.rig.lookAt(mid[0], mid[1], { dist: o.dist, instant: true });
    g.hud.paused = false; g.speed = o.what === 'stand' ? 0 : 0.02; window.men = new Set(list.map((p) => p.id));
    return { men: list.length, errors: S.events.filter((e) => /err/.test(e.type ?? '')).length };
  }, { people, arm, align: +align, what, dist: +dist, day: +day, yaw: +yaw, pitch: +pitch, rank: +rank, men });
  // the figures come step by step with the frames, and those are slow here: until nothing changes any more
  const state = () => page.evaluate(() => { const n = window.game.world.views.map((v) => v.stats?.near?.stats).find(Boolean); return `${n.near} ${n.middle} ${n.places.list.map((p) => p.thing.levels.map((l) => (l?.ready ? 1 : 0)).join('')).join()}`; });
  for (let i = 0, same = 0, was = ''; i < 40 && same < 3; i++) { await page.waitForTimeout(3000); const now = await state(); same = now === was && !now.startsWith('0 0') ? same + 1 : 0; was = now; }
  await page.screenshot({ path: `${out}/${people}-${arm}-${align}-${what}-${dist}-${day}.png`, timeout: 60_000 });
  console.log(job, JSON.stringify({ ...info, ...(await page.evaluate(() => {
    const n = window.game.world.views.map((v) => v.stats?.near?.stats).find(Boolean); if (!n) return { keys: Object.keys(window.game.world) };
    const s = n, mine = [...s.known.values()].filter((k) => window.men.has(k.id)); return { near: s.near, middle: s.middle, posed: s.posed, poseMs: +s.poseMs.toFixed(1), nobody: mine.filter((k) => !k.who).length, seen: mine.length, places: s.places.list.length, calls: window.game.world.renderer?.info.render.calls, triangles: window.game.world.renderer?.info.render.triangles };
  })) }));
}
await browser.close(); await server.close();
