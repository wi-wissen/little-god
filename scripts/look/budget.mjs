// What does a picture cost, per graphics level? Draw calls and triangles of one frame (all passes, shadows included) and the memory of textures
// and render targets, counted at WebGL itself. Numbers of the scene, not of this machine; so they hold for a phone as well.
// FINISH=0 in front: without the finish of the picture (render/finish.js), or with single parts of it.
//   node scripts/look/budget.mjs [folder of a build = dist] [levels, by commas] [phone]        phone: 412 × 839 at the pixel ratio of a phone

import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [outDir = 'dist', levels = 'low,medium,high', phone] = process.argv.slice(2);
/** x, z (m), distance, pitch, yaw */
const more = process.env.FINISH ? `&finish=${process.env.FINISH}` : '';
const PLACES = { shore: [240, 400, 40, 0.42, 3.14], town: [250, 300, 70, 0.6, 0.4], wide: [250, 300, 190, 0.8, 0.4] };
const server = await preview({ build: { outDir }, preview: { port: Number(process.env.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), url = server.resolvedUrls.local[0];

/** Runs in the page before everything else */
function count() {
  const P = WebGL2RenderingContext.prototype, C = (window.cost = { calls: 0, triangles: 0, sizes: new Map() });
  const add = (mode, n, times = 1) => { if (mode === 4) C.triangles += (n / 3) * times; else if (mode === 5 || mode === 6) C.triangles += Math.max(0, n - 2) * times; }, drawn = (...a) => { C.calls++; add(...a); };
  const wrap = (o, name, f) => { const old = o[name]; if (old) o[name] = function (...a) { f.call(this, a); return old.apply(this, a); }; };
  wrap(P, 'drawElements', ([m, n]) => drawn(m, n)); wrap(P, 'drawArrays', ([m, , n]) => drawn(m, n)); wrap(P, 'drawRangeElements', ([m, , , n]) => drawn(m, n));
  wrap(P, 'drawElementsInstanced', ([m, n, , , t]) => drawn(m, n, t)); wrap(P, 'drawArraysInstanced', ([m, , n, t]) => drawn(m, n, t));
  const ext = P.getExtension, seen = new WeakSet();
  P.getExtension = function (name) {
    const e = ext.call(this, name);
    if (e && name === 'WEBGL_multi_draw' && !seen.has(e)) {
      seen.add(e);
      const all = (m, ns, at, k, ts, ta) => { C.calls++; for (let i = 0; i < k; i++) add(m, ns[at + i], ts ? ts[ta + i] : 1); };
      wrap(e, 'multiDrawElementsWEBGL', ([m, ns, at, , , , k]) => all(m, ns, at, k)); wrap(e, 'multiDrawArraysWEBGL', ([m, , , ns, at, k]) => all(m, ns, at, k));
      wrap(e, 'multiDrawElementsInstancedWEBGL', ([m, ns, at, , , , ts, ta, k]) => all(m, ns, at, k, ts, ta));
    }
    return e;
  };
  // Bytes of a texel in the formats Three.js asks for; everything else counts four
  const BYTES = { 0x8229: 1, 0x822b: 2, 0x8231: 1, 0x822d: 2, 0x822e: 4, 0x8230: 8, 0x881a: 8, 0x8814: 16, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x1903: 1, 0x1909: 1 };
  const bound = (gl, target) => gl.getParameter({ 0x0de1: 0x8069, 0x806f: 0x806a, 0x8c1a: 0x8c1d }[target] ?? 0x8514);
  const put = (key, part, bytes) => { if (!key) return; const m = C.sizes.get(key) ?? new Map(); m.set(part, bytes); C.sizes.set(key, m); };
  const pyramid = (n, w, h, d, b) => { let s = 0; for (let i = 0; i < n; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * d * b; return s; };
  wrap(P, 'texStorage2D', function ([t, n, f, w, h]) { put(bound(this, t), 'all', pyramid(n, w, h, t === 0x8513 ? 6 : 1, BYTES[f] ?? 4)); });
  wrap(P, 'texStorage3D', function ([t, n, f, w, h, d]) { put(bound(this, t), 'all', pyramid(n, w, h, d, BYTES[f] ?? 4)); });
  wrap(P, 'texImage2D', function (a) { const [t, level, f] = a, src = a.length > 6 ? { width: a[3], height: a[4] } : a[5]; put(bound(this, t >= 0x8515 && t <= 0x851a ? 0x8513 : t), `${t}.${level}`, (src?.width ?? 0) * (src?.height ?? 0) * (BYTES[f] ?? 4)); });
  wrap(P, 'renderbufferStorage', function ([, f, w, h]) { put(this.getParameter(0x8ca7), 'all', w * h * (BYTES[f] ?? 4)); });
  wrap(P, 'renderbufferStorageMultisample', function ([, k, f, w, h]) { put(this.getParameter(0x8ca7), 'all', w * h * (BYTES[f] ?? 4) * Math.max(1, k)); });
  wrap(P, 'deleteTexture', ([t]) => C.sizes.delete(t)); wrap(P, 'deleteRenderbuffer', ([t]) => C.sizes.delete(t));
}

const browser = await chromium.launch(), page = await browser.newPage(phone ? { viewport: { width: 412, height: 839 }, deviceScaleFactor: 2.625 } : { viewport: { width: 640, height: 400 } });
page.on('pageerror', (e) => console.error(String(e)));
await page.addInitScript(count);
/** Pictures arrive late: wait until nothing has been added for 5 s */
const settled = () => page.evaluate(async () => { const size = () => [...window.cost.sizes.values()].reduce((a, m) => a + [...m.values()].reduce((b, n) => b + n, 0), 0); let last = -1, since = performance.now(); const end = since + 90_000; while (performance.now() < end) { const n = size(); if (n !== last) { last = n; since = performance.now(); } else if (performance.now() - since > 5000) return; await new Promise((d) => setTimeout(d, 250)); } });
console.log('level   place   calls  triangles   textures and targets MB');
for (const level of levels.split(',')) {
  await page.goto(`${url}play/?land=village&seed=1&lang=de&quality=${level}${more}`);
  if (!(await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 20_000 }).catch(() => null))) { await page.goto(`${url}?land=village&seed=1&lang=de&quality=${level}${more}`); await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 60_000 }); }
  await settled();
  for (const [place, at] of Object.entries(PLACES)) {
    const r = await page.evaluate(async ([x, z, dist, pitch, yaw]) => {
      const g = window.game, frame = () => new Promise((d) => requestAnimationFrame(d)); g.hud.paused = true;
      Object.assign(g.rig, { pitch, yaw }); g.rig.lookAt(x, z, { dist, instant: true });
      for (let i = 0; i < 6; i++) await frame();
      const C = window.cost, { calls, triangles } = C; await frame(); await frame();
      return { calls: (C.calls - calls) / 2, triangles: (C.triangles - triangles) / 2, mb: [...C.sizes.values()].reduce((a, m) => a + [...m.values()].reduce((b, n) => b + n, 0), 0) / 1048576 };
    }, at);
    console.log(level.padEnd(7), place.padEnd(6), String(Math.round(r.calls)).padStart(6), String(Math.round(r.triangles)).padStart(10), r.mb.toFixed(0).padStart(8));
  }
}
await browser.close(); await server.close(); process.exit(0);
