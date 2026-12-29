// Enlarged pictures of hands and of what they hold, as the near view plays it (near/acts.js):
//   scripts/people/browser.sh node scripts/people/hands.mjs <out.png> who:act:seconds:hand[:goodness[:load]] …
// who@1: the middle level. act: a name of acts.js (walk, idle, hammer, offer …), + behind it raises the lantern, ~shawl, ~hand, ~heat or ~storm: in rain with cloth or bare hands, sun, storm (weather.js; walk and idle); hand: L, R or B, the middle between both. load: basket, log, sack.
// A row for each: from the front, from outside, from inside and above, the whole person obliquely from above. SIZE=360 pixels of a cell, SPAN=0.3 metres seen
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), [out, ...jobs] = process.argv.slice(2), size = Number(process.env.SIZE ?? 360), span = Number(process.env.SPAN ?? 0.3);
if (!jobs.length) { console.error('usage: hands.mjs <out.png> who:act:seconds:hand[:goodness[:load]] …'); process.exit(1); }
const TYPES = { '.js': 'text/javascript', '.webp': 'image/webp', '.html': 'text/html', '.bin': 'application/octet-stream' };
const PAGE = `<!DOCTYPE html><html data-root="/public/"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/jsm/":"/node_modules/three/examples/jsm/"}}</script><body style="margin:0"><canvas></canvas></body></html>`;
const server = createServer((q, r) => { const path = decodeURIComponent(q.url.split('?')[0]); let data = path === '/hands' ? PAGE : null; if (!data) try { data = readFileSync(join(ROOT, path)); } catch { /* 404 */ } r.writeHead(data ? 200 : 404, { 'content-type': path === '/hands' ? 'text/html' : TYPES[extname(path)] ?? 'text/plain' }); r.end(data); });
await new Promise((ok) => { server.listen(0, ok); });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: size * 4, height: size * jobs.length } });
page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 500)); });
await page.goto(`http://localhost:${server.address().port}/hands`);
await page.evaluate(async ({ all, size: px, span: wide }) => {
  const T = await import('three'), F = '/src/render/models/folk/scene/', N = '/src/render/near/';
  const [{ loadHuman }, { textures }, { play }, { clasp, createLoad, needed, placeTool, sizeOfLoad }, { brave }] = await Promise.all([import(`${F}human.js`), import(`${F}stuff.js`), import(`${N}acts.js`), import(`${N}loads.js`), import(`${N}weather.js`)]);
  textures.base = '/public/textures/folk/';
  const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true, preserveDrawingBuffer: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(16, 1, 0.05, 60), sun = new T.DirectionalLight('#fff1e4', 2.3);
  renderer.setSize(px * 4, px * all.length); renderer.shadowMap.enabled = true; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.autoClear = false; scene.background = new T.Color('#c3b3ab'); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.006; Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 20 }); scene.add(sun, sun.target, new T.HemisphereLight('#efe6e2', '#8a7a72', 1.7)); sun.target.position.set(0, 0.9, 0);
  const people = {}, V = (x, y, z) => new T.Vector3(x, y, z);
  for (const [row, job] of all.entries()) {
    const [who, how, sec, hand, good = 1, load] = job.split(':'), [act, sky] = how.replace('+', '').split('~'), p = people[who] ??= await loadHuman(...who.split('@')), t = +sec, group = new T.Group(); for (const k in people) people[k].object.removeFromParent(); p.object.position.set(0, 0, 0); scene.add(p.object, group); p.setAlignment(+good);
    const child = p.height < 1.45, state = { t, since: t, way: t, seed: 0.3, good: +good > 0.5, child, hand: false, mood: 60, lantern: how.endsWith('+') ? 1 : 0, gait: null };
    for (let i = 0; i < 12; i++) { const o = play(act, p, { ...state, since: Math.max(0, t - 1.1 + i * 0.1), t: t - 1.1 + i * 0.1 }); if (load) clasp(o, p, load); if (sky) brave(o, p, { rain: +(sky === 'shawl' || sky === 'hand'), storm: +(sky === 'storm'), heat: +(sky === 'heat'), wind: [0, -1], cover: sky, good: +good > 0.5, t: t - 1.1 + i * 0.1, seed: 0.3, walking: act === 'walk' }); if (sky === 'shawl') o.things = [...(o.things ?? []), { kind: 'shawl', colour: '#66714f', wet: 0, wind: [0, 0], time: t }]; o.look = V(0, 1.4, 3); p.pose(t - 1.1 + i * 0.1, o); state.o = o; }
    const o = state.o; if (o.grip && load) { const g = createLoad(load); g.position.copy(o.grip); g.scale.setScalar(sizeOfLoad(p)); group.add(g); }
    for (const it of needed(o.things, !!p.arms)) { const g = createLoad(it.kind); group.add(g); placeTool(g, it, o, p); }
    for (let i = 0; i < 100 && ![...textures.all.values()].every((x) => x.image?.width); i++) await new Promise((r) => { setTimeout(r, 50); });
    const q = hand === 'L' ? 1 : -1, at = (s) => p.bones[`f1a${s}`].getWorldPosition(V(0, 0, 0)), c = hand === 'B' ? at('L').lerp(at('R'), 0.5) : at(hand);
    const views = [[V(0.2 * q, 0.12, 1), c, wide], [V(q, 0.15, 0.35), c, wide], [V(-0.55 * q, 0.75, 0.6), c, wide], [V(0.45, 0.45, 1), V(0, p.height * 0.52, 0.1), p.height * 1.15]];
    for (const [i, [dir, to, w]] of views.entries()) { cam.position.copy(to).addScaledVector(dir.normalize(), w / 2 / Math.tan((8 * Math.PI) / 180)); cam.near = i < 3 ? 0.5 : 0.05; cam.updateProjectionMatrix(); cam.lookAt(to); sun.position.copy(dir).multiplyScalar(6).add(V(1.5, 4, 1)).add(sun.target.position); renderer.setScissorTest(true); const y = (all.length - 1 - row) * px; renderer.setViewport(i * px, y, px, px); renderer.setScissor(i * px, y, px, px); renderer.clear(); renderer.render(scene, cam); }
    group.removeFromParent();
  }
}, { all: jobs, size, span });
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, await page.screenshot({ timeout: 60_000 })); console.log(out);
await browser.close(); server.close();
