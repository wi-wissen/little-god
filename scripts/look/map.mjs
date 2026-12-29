// The whole land as a map, seen at a slant from above, without hand, signs and interface: node scripts/look/map.mjs <out folder> <land> [sides = good,evil] [quality = high] [size = 1600x1000]
// Writes <land>-map-<side>.png and beside it .json, which tells where a place of the world lies in the picture, so that numbers can be laid over it:
//   { land, side, size, places: { name: { x, z, left, top, seen } }, ground: { step, left: [[…]], top: [[…]] } }
// left and top are shares of the picture (0 … 1), x and z metres. places: towns, buildings of note and whatever POINTS=name/x/z,… asks for. For every other place whereOf() of site/walkthrough/where.js: it
// reads the ground, a net of corners every `step` metres over the land (null: behind a hill or outside), so nobody needs the heights of the land for it.
// YAW, PITCH: direction in radians (0, 0.8). TIME: share of the day (0.3). RUN: minutes of the game before. OUT_DIR: folder of a build (dist). About a minute for both sides without a graphics card.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Runs in the page: the land without anybody's hand on it, seen from far away. */
async function draw({ land, side, yaw, pitch, time, run }) {
  const g = window.game, V = g.world, wait = (ms) => new Promise((d) => setTimeout(d, ms));
  if (!window.ready) {
    window.ready = true; cancelAnimationFrame(g.raf); g.loop = () => {}; g.hud.paused = true; g.hud.dialog = null;
    const S = new g.sim.constructor({ land, seed: 1, options: { story: 1 } }); for (let i = 0; i < 40 + run * 600; i++) S.step();
    S.tick += (((Math.round(time * 4800) - S.tick) % 4800) + 4800) % 4800; g.sim = S;
  }
  const S = g.sim, T = S.terrain, height = (x, z) => T.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
  for (const god of S.gods) god.alignment = side === 'good' ? 800 : -1000;
  Object.assign(S.sys.weather, { kind: 'clear', strength: 0, top: 0, since: 0, until: 1e9, wind: { dir: 700, speed: 2500 } }); V.setSim(S); V.align.update(S, 0, true); V.hand.visible = false;
  // Signs that stand over the land belong to the play, not to the map
  const bare = () => {
    V.scene.traverse((o) => { // also thoughts and the ring of a leash
      if (/^(wish|medals|quests|realms|advisors|signs)/.test(o.name) || (o.isSprite && !o.material.depthTest) || (o.renderOrder === 3 && o.material?.isMeshBasicMaterial && o.material.polygonOffset)) o.visible = false;
      const u = o.material?.uniforms; if (u?.uFogFar) { u.uFogNear.value = 1e5; u.uFogFar.value = 2e5; } // the sea has a haze of its own
    });
  };
  // ---- the frame: all of the land that rises out of the sea
  const STEP = 8, SIZE = 512, P = []; for (let z = 0; z <= SIZE; z += STEP) for (let x = 0; x <= SIZE; x += STEP) { const y = height(Math.min(x, SIZE - 0.01), Math.min(z, SIZE - 0.01)); if (y > 0.4) P.push([x, y, z]); }
  const c = V.camera, dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], far = 640; c.fov = 30; c.near = 40; c.far = 5000; // farther away the sea is lost in haze
  let mid = [SIZE / 2, 0, SIZE / 2]; const place = () => { c.position.set(mid[0] + dir[0] * far, mid[1] + dir[1] * far, mid[2] + dir[2] * far); c.lookAt(...mid); c.updateProjectionMatrix(); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); };
  const see = ([x, y, z]) => { const v = c.position.clone().set(x, y, z).project(c); return [v.x, v.y]; };
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
  for (let k = 0; k < 12; k++) {
    place(); const q = P.map(see), xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], half = Math.tan((c.fov * Math.PI) / 360) * far, dx = ((box[0] + box[1]) / 2) * half * c.aspect, dy = ((box[2] + box[3]) / 2) * half;
    mid = mid.map((m, i) => m + right[i] * dx + up[i] * dy); c.fov = Math.min(60, Math.max(4, (Math.atan(Math.tan((c.fov * Math.PI) / 360) * (Math.max(box[1] - box[0], box[3] - box[2]) / 2) * 1.11) * 360) / Math.PI));
  }
  place(); g.rig.update = () => {}; Object.assign(g.rig, { x: mid[0], z: mid[2], dist: 400 });
  // Everything grows into its side and arrives; no haze over a map
  const clear = () => { const f = V.scene.fog; if (f) { f.near = 1e5; f.far = 2e5; } }, { onBeforeRender } = V.scene; V.scene.onBeforeRender = function (...a) { onBeforeRender?.apply(this, a); clear(); bare(); };
  for (let i = 0; i < 90; i++) { V.lay(0.4, 1); if (i % 5 === 0) await wait(60); }
  for (let i = 0; i < 3; i++) { await new Promise((d) => requestAnimationFrame(d)); place(); V.hand.visible = false; clear(); bare(); V.frame(0.4, 1); }
  // ---- where things are
  const share = (x, y, z) => { const [a, b] = see([x, y, z]); return [(a + 1) / 2, (1 - b) / 2]; }, eye = c.position;
  const hidden = (x, y, z) => { const n = 60, w = 90; for (let i = 1; i <= n; i++) { const t = (i * w) / n, X = x + dir[0] * t, Z = z + dir[2] * t; if (X < 0 || Z < 0 || X >= SIZE || Z >= SIZE) return false; if (height(X, Z) > y + dir[1] * t + 1.5) return true; } return false; }; void eye;
  const left = [], top = []; for (let z = 0; z <= SIZE; z += STEP) { const a = [], b = []; for (let x = 0; x <= SIZE; x += STEP) { const X = Math.min(x, SIZE - 0.01), Z = Math.min(z, SIZE - 0.01), y = Math.max(0, height(X, Z)), [u, v] = share(X, y, Z), out = hidden(X, y, Z); a.push(out ? null : +u.toFixed(4)); b.push(out ? null : +v.toFixed(4)); } left.push(a); top.push(b); }
  const at = (x, z) => { const y = Math.max(0, height(x, z)), [l, t] = share(x, y, z); return { x: +x.toFixed(1), z: +z.toFixed(1), left: +l.toFixed(4), top: +t.toFixed(4), seen: !hidden(x, y, z) }; };
  const places = {}; const add = (name, x, z) => { let n = name, i = 2; while (places[n]) n = `${name}-${i++}`; places[n] = at(x, z); };
  for (const t of S.all('town')) add(`town-${t.name ?? t.id}`, t.x / 1000, t.z / 1000); for (const b of S.all('building')) add(b.type, b.x / 1000, b.z / 1000);
  for (const [n, p] of Object.entries(S.def?.places ?? S.land?.places ?? {})) if (Number.isFinite(p?.x)) add(`place-${n}`, p.x / 1000, p.z / 1000);
  return { places, ground: { step: STEP, left, top }, asked: window.asked.map(([n, x, z]) => [n, at(+x, +z)]), camera: { fov: +c.fov.toFixed(2), yaw, pitch } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { preview } = await import('vite'), { chromium } = await import('@playwright/test');
  const [out, land, sides = 'good,evil', quality = 'high', size = '1600x1000'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), E = process.env; mkdirSync(out, { recursive: true });
  const server = await preview({ build: { outDir: E.OUT_DIR || 'dist' }, preview: { port: Number(E.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto(`${server.resolvedUrls?.local[0]}play/?land=${land}&seed=1&lang=de&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => window.game?.sim.tick > 1, null, { timeout: 90_000 });
  await page.addStyleTag({ content: '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
  await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {});
  await page.evaluate((p) => { window.asked = p; }, (E.POINTS ?? '').split(',').filter(Boolean).map((p) => p.split('/')));
  for (const side of sides.split(',')) {
    const { asked, ...map } = await page.evaluate(draw, { land, side, yaw: +(E.YAW ?? 0), pitch: +(E.PITCH ?? 0.8), time: +(E.TIME ?? 0.3), run: +(E.RUN ?? 0) }), file = join(out, `${land}-map-${side}`);
    await page.screenshot({ path: `${file}.png`, timeout: 90_000 }); for (const [n, p] of asked) map.places[n] = p;
    writeFileSync(`${file}.json`, `${JSON.stringify({ land, side, size: [width, height], ...map })}\n`); console.log(`${file}.png`, Object.keys(map.places).length, 'places');
  }
  await browser.close(); await server.close(); process.exit(0);
}
