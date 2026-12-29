// What the town costs, on ?land=city: triangles, draw calls, time, memory, and the longest block of the main thread while buildings appear.
//   node scripts/town-cost.mjs <folder for pictures, - for none> [tiers: low,medium,high] [parts: cost,scan,align,appear]
//   cost: three views · scan: the most triangles seen from many places close to the ground · align: pictures from good to evil · appear: sites one after the other
// No build needed: starts a vite server of its own. Times are those of the machine it runs on; without a GPU the picture is drawn in software.
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const [out = '-', tiers = 'low,medium,high', parts = 'cost,scan,align,appear'] = process.argv.slice(2), does = (p) => parts.split(',').includes(p);
if (out !== '-') mkdirSync(out, { recursive: true });
const VIEWS = { above: { x: 254, z: 300, dist: 150, pitch: 1.15, yaw: 0.3 }, middle: { x: 254, z: 300, dist: 75, pitch: 0.5, yaw: 0.6 }, near: { x: 254, z: 296, dist: 26, pitch: 0.32, yaw: 0.6 } };
/** All kinds of things that a player builds one after the other */
const LIST = ['villa', 'field', 'storehouse', 'temple', 'highrise', 'wall', 'tavern', 'fertility', 'university', 'gate', 'manor', 'siren'];
const port = 4300 + (process.pid % 500), server = await createServer({ configFile: './vite.config.js', cacheDir: join(tmpdir(), `town-cost-${process.pid}`), logLevel: 'error', server: { port, hmr: false, watch: null, fs: { strict: false } } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** In the page before anything else: count what goes to the graphics card and what blocks. */
function spy() {
  const P = WebGL2RenderingContext.prototype, bytes = new Map(), bound = {}, unit = { now: 0 }, size = { [0x8058]: 4, [0x8C43]: 4, [0x8814]: 16, [0x881A]: 8, [0x8229]: 1, [0x822E]: 4, [0x81A6]: 4, [0x8CAC]: 4, [0x88F0]: 4, [0x81A5]: 2 };
  const key = (t) => `${unit.now}|${t >= 0x8515 && t <= 0x851A ? 0x8513 : t}`, wrap = (name, f) => { const old = P[name]; P[name] = function (...a) { f(a); return old.apply(this, a); }; };
  const lay = (t, n) => { const x = bound[key(t)]; if (x) bytes.set(x, n); };
  wrap('activeTexture', ([u]) => { unit.now = u; }); wrap('bindTexture', ([t, x]) => { bound[key(t)] = x; }); wrap('deleteTexture', ([x]) => bytes.delete(x));
  wrap('texStorage2D', ([t, l, f, w, h]) => lay(t, w * h * (size[f] ?? 4) * (l > 1 ? 4 / 3 : 1) * (t === 0x8513 ? 6 : 1))); wrap('texStorage3D', ([t, l, f, w, h, d]) => lay(t, w * h * d * (size[f] ?? 4) * (l > 1 ? 4 / 3 : 1)));
  wrap('texImage2D', ([t, l, f, w, h]) => { if (!l && typeof h === 'number') lay(t, w * h * (size[f] ?? 4)); });
  const data = new Map(), at = {}; wrap('bindBuffer', ([t, x]) => { at[t] = x; }); wrap('bufferData', ([t, d]) => { if (at[t]) data.set(at[t], typeof d === 'number' ? d : d?.byteLength ?? 0); }); wrap('deleteBuffer', ([x]) => data.delete(x));
  const sum = (m) => [...m.values()].reduce((a, b) => a + b, 0) / 1e6;
  window.spy = { textures: () => sum(bytes), largest: () => Object.entries([...bytes.values()].reduce((o, b) => { const k = (b / 1e6).toFixed(1); o[k] = (o[k] ?? 0) + 1; return o; }, {})).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([k, n]) => `${n} × ${k} MB`), buffers: () => sum(data), long: [], pictures: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.spy.long.push(e.duration); }).observe({ entryTypes: ['longtask'] });
}
const open = async (url, viewport) => {
  const page = await (await browser.newContext({ viewport })).newPage(), seen = [];
  page.on('pageerror', (e) => console.log(`${url}: ${e}`)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(`${url}: ${m.text().slice(0, 600)}`); });
  page.on('request', (r) => { if (/textures\//.test(r.url())) seen.push(r.url().split('textures/')[1]); });
  await page.addInitScript(spy); await page.goto(base + url, { timeout: 300_000 });
  await page.waitForFunction(() => window.game?.sim.tick > 1, null, { timeout: 400_000 });
  return { page, seen };
};
/** Take over from the main loop, so that nothing else draws. */
const hold = (page) => page.evaluate(() => { const g = window.game; cancelAnimationFrame(g.raf); g.loop = () => {}; g.hud.paused = true; g.hud.dialog = null; });
const look = (page, view, align) => page.evaluate(async ({ view, align }) => {
  const g = window.game;
  if (align !== undefined) { for (const god of g.sim.gods) god.alignment = align; g.world.setSim(g.sim); }
  g.sim.tick = 1440; Object.assign(g.rig, view); g.rig.lookAt(view.x, view.z, { dist: view.dist, instant: true }); g.rig.update(0);
  g.world.quiet = true;
  // Models are made one by one beside the picture: until nothing is waiting
  const S = g.world.views.find((v) => v.stats?.recs && v.stats.pools && v.stats.plaques).stats, end = performance.now() + 150_000;
  for (let i = 0; i < 8 || (performance.now() < end && (S.waiting || [...S.recs.values()].some((r) => r.missing && r.away))); i++) { g.world.frame(0.6, 1); await new Promise((r) => setTimeout(r, 5)); }
}, { view, align });

const rows = [];
for (const tier of tiers.split(',')) {
  if (['cost', 'scan', 'align'].some(does)) {
    const { page, seen } = await open(`/?land=city&quality=${tier}&lang=de`, { width: 1280, height: 720 });
    await page.waitForLoadState('networkidle'); await hold(page);
    await page.addStyleTag({ content: 'body #app :not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
    const shot = async (name) => { if (out !== '-') await page.screenshot({ path: join(out, `${name}.png`), timeout: 120_000 }); };
    if (does('cost')) for (const [name, view] of Object.entries(VIEWS)) {
      await look(page, view, 1000);
      const r = await page.evaluate(() => {
        const g = window.game, { renderer: R } = g.world, gl = R.getContext(), px = new Uint8Array(4), ms = [], cpu = [];
        g.world.frame(0.016, 1);
        for (let i = 0; i < 7; i++) { const t = performance.now(); g.world.frame(0.016, 1); cpu.push(performance.now() - t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); }
        const mid = (l) => +l.sort((a, b) => a - b)[l.length >> 1].toFixed(1), by = {}; scene = g.world.scene;
        scene.traverseVisible((o) => { let n = 0; if (o.isBatchedMesh) for (let i = 0; i < o._multiDrawCount; i++) n += o._multiDrawCounts[i] / 3; else if (o.isMesh) n = ((o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1); let p = o; while (p.parent && p.parent !== scene) p = p.parent; const k = p.name || o.type; if (n) by[k] = Math.round((by[k] ?? 0) + n / 1000); });
        // Both numbers include the pass for the shadows
        return { triangles: R.info.render.triangles, calls: R.info.render.calls, script: mid(cpu), frame: mid(ms), textures: Math.round(window.spy.textures()), buffers: Math.round(window.spy.buffers()), by, largest: window.spy.largest() };
      });
      rows.push({ tier, view: name, ...r }); console.log(JSON.stringify(rows.at(-1))); await shot(`${tier}-${name}`);
    }
    if (does('scan')) {
      const list = [];
      for (const x of [215, 241, 267, 293]) for (const z of [262, 296, 330, 364]) {
        await look(page, { x, z, dist: 30, pitch: 0.35, yaw: ((x + z) % 7) * 0.9 }, list.length ? undefined : 1000);
        list.push(await page.evaluate(({ x, z }) => { const { render: r } = window.game.world.renderer.info; return [r.triangles, r.calls, x, z]; }, { x, z }));
      }
      list.sort((a, b) => b[0] - a[0]); console.log(`${tier} scan: most triangles ${JSON.stringify(list.slice(0, 5))}, middle ${list[8][0]}, most calls ${Math.max(...list.map((q) => q[1]))}`);
    }
    if (does('align')) for (const a of [1, 0.65, 0.35, 0]) for (const v of ['middle', 'near']) { await look(page, VIEWS[v], Math.round(a * 2000 - 1000)); await shot(`${tier}-align-${a}-${v}`); }
    console.log(`${tier}: ${seen.length} pictures asked for ${JSON.stringify(Object.groupBy ? Object.fromEntries(Object.entries(Object.groupBy(seen, (s) => s.split('/')[0])).map(([k, l]) => [k, l.length])) : seen)}`);
    await page.context().close();
  }
  if (does('appear')) { // sites appear one after the other in a land that knows none of these models yet
    const { page } = await open(`/?land=empty&quality=${tier}&lang=de`, { width: 480, height: 270 });
    await page.waitForLoadState('networkidle');
    const r = await page.evaluate(async (LIST) => {
      const g = window.game, { addBuilding, addTown } = await import('/src/sim/town.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      g.hud.paused = true; const all = {};
      // The second time nothing is drawn: what is left are the blocks that are not the software renderer's
      for (const [people, x, drawn] of [['lindra', 256000, true], ['fjell', 256000, false]]) {
      for (const e of [...g.sim.all('building'), ...g.sim.all('town')]) g.sim.remove(e);
      const town = addTown(g.sim, { god: 0, people, x, z: 256000 }); g.world.setSim(g.sim); g.rig.lookAt(256, 256, { dist: 70, instant: true });
      await wait(6000); const frame = g.world.frame.bind(g.world), one = [], out = {}; let longest = 0, n = 0;
      g.world.frame = (dt, a) => { const t = performance.now(), R = g.world.renderer, draw = R.render; let inside = 0; R.render = (...q) => { const s = performance.now(); if (drawn) draw.apply(R, q); inside = performance.now() - s; }; frame(dt, a); R.render = draw; const all = performance.now() - t; one.push([all - inside, inside]); };
      for (const type of LIST) {
        one.length = 0; window.spy.long.length = 0; const a = (n / LIST.length) * Math.PI * 2; n++;
        addBuilding(g.sim, town, type, Math.round(256000 + Math.sin(a) * 34000), Math.round(256000 + Math.cos(a) * 34000), 0, type === 'highrise' ? { storeys: 3 } : {}); g.sim.tick++;
        await wait(7000);
        out[type] = [Math.max(...one.map((q) => q[0])), Math.max(...one.map((q) => q[1])), Math.max(0, ...window.spy.long)].map(Math.round); longest = Math.max(longest, out[type][0]);
      }
      g.world.frame = frame; all[drawn ? 'drawn' : 'not drawn'] = { longest, 'type: [script, draw, longest task]': out };
      }
      return all;
    }, LIST);
    console.log(tier, 'appear', JSON.stringify(r)); await page.context().close();
  }
}
await browser.close(); await server.close();
if (rows.length) { const { by: _, largest: __, ...head } = rows[0], keys = Object.keys(head); console.log(`| ${keys.join(' | ')} |\n|${keys.map(() => '---').join('|')}|\n${rows.map((r) => `| ${keys.map((k) => r[k]).join(' | ')} |`).join('\n')}`); }
process.exit(0);
