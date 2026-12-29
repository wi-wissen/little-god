// Take stills from the existing test town. No campaign or saved world is changed.
// node scripts/look/kambara.mjs [output directory] [names, separated by commas] [neutral,good,evil]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const [out = 'shots/kambara', filter, sides] = process.argv.slice(2);
const views = {
  town: [252, 304, 3.2, 52, 0.60, 0.37], market: [252, 304, 2.8, 19, 0.34, -0.5],
  skyline: [250, 280, 5, 123, 0.73, 0.46], temple: [252, 218.5, 7.5, 42, 0.34, 0.4],
  university: [226, 261.5, 4, 27, 0.52, -0.5], homes: [238, 281.5, 2.8, 20, 0.46, 2.65],
  army: [231, 303, 1.45, 13, 0.23, -0.34], guard: [231, 304, 1.15, 5.2, 0.19, 0.4],
};
const shots = filter ? filter.split(',') : Object.keys(views);
for (const name of shots) if (!Object.hasOwn(views, name)) throw new Error(`No camera named ${name}`);
const server = await createServer({ optimizeDeps: { noDiscovery: true, include: ['three'] }, server: { host: '127.0.0.1', port: 5198, watch: null, hmr: false }, logLevel: 'error' });
await server.listen();
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(300_000);
  page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  page.on('console', (m) => { if (m.type() === 'error') console.error(m.text().slice(0, 500)); });
  page.on('response', (r) => { if (r.status() >= 400) console.error(r.status(), r.url()); });
  await page.route('**/still.html*', (route) => route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
  await page.goto(`${server.resolvedUrls.local[0]}still.html?quality=${process.env.QUALITY || 'medium'}`);
  await page.evaluate(async (style) => {
    const { World } = await import('/src/render/World.js'), { pickQuality } = await import('/src/render/quality.js');
    const { prepareLand } = await import('/src/render/ahead.js');
    const { Sim } = await import('/src/sim/sim.js'), { addPlatoon } = await import('/src/sim/systems/army.js');
    await (await import('/src/sim/scripting/machine.js')).loadMachine();
    const sim = new Sim({ land: 'city', seed: 1, options: { people: 'kambara' } });
    sim.def.look = { style };
    sim.gods[0].people = 'kambara';
    sim.run(240);
    const town = [...sim.all('town')].find((t) => t.god === 0);
    for (const [arm, x, n] of [['sword', 231, 9], ['bow', 225, 7], ['catapult', 238, 4]]) addPlatoon(sim, town, arm, n, x * 1000, 303000, { level: 3 });
    sim.tick = 1560;
    Object.assign(sim.sys.weather, { kind: 'clear', strength: 0, top: 0, since: 0, until: 1e9 });
    const quality = pickQuality(), canvas = document.querySelector('canvas');
    await prepareLand(sim, quality, { patience: 60000 });
    const world = new World(canvas, sim, quality);
    world.quiet = true; world.hand.visible = false;
    world.resize(innerWidth, innerHeight);
    window.game = { canvas, world, sim };
  }, process.env.STYLE || 'savanna');
  console.log('City ready');
  for (const name of shots) {
    for (const [side, alignment] of Object.entries({ neutral: 0, good: 1000, evil: -1000 })) {
      if (sides && !sides.split(',').includes(side)) continue;
      const { data, calls, triangles } = await page.evaluate(async ({ alignment, view }) => {
        const g = window.game, { sim, world: w } = g;
        sim.gods[0].alignment = alignment;
        w.setSim(sim); // start at this alignment, without the several-second transition
        const [x, z, h, dist, pitch, yaw] = view, y = sim.terrain.heightAt(x * 1000, z * 1000) / 1000 + h;
        w.camera.near = 0.1; w.camera.updateProjectionMatrix();
        const c = w.camera, r = dist * Math.cos(pitch);
        c.position.set(x + Math.sin(yaw) * r, y + dist * Math.sin(pitch), z + Math.cos(yaw) * r);
        c.lookAt(x, y, z); c.updateMatrixWorld();
        // Wait for worker meshes, skin textures and transitions between detail levels.
        const near = w.views.find((v) => v.stats?.near)?.stats.near, steps = near?.stats.steps;
        const buildings = w.views.find((v) => v.stats?.waiting !== undefined && v.stats.recs)?.stats;
        for (let i = 0; i < 120; i++) {
          w.lay(0.12, 1);
          if (steps?.jobs.length) steps.run(1500);
          if (i >= 36 && !buildings?.waiting && !steps?.jobs.length) break;
          await new Promise((ok) => setTimeout(ok, 160));
        }
        w.renderer.info.autoReset = false;
        w.renderer.info.reset();
        w.frame(0.04, 1);
        const { calls, triangles } = w.renderer.info.render;
        return { data: g.canvas.toDataURL('image/png'), calls, triangles };
      }, { alignment, view: views[name] });
      writeFileSync(join(out, `${name}-${side}.png`), Buffer.from(data.split(',')[1], 'base64'));
      console.log(name, side, calls, triangles);
    }
  }
} finally { await browser.close(); await server.close(); }
