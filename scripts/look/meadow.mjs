// The meadow from 8, 20, 60 and 120 m, good and evil: single pictures and what they cost.
//   node scripts/look/meadow.mjs <folder for the pictures> [folder of a build = dist] [land] [x,z,yaw] [quality] [distances, by commas] [alignments, by commas: 800,-1000] [seconds of wind]
//   DAY=0.76 evening (0 … 1, else 0.35) · SUN=1 looks against the sun · EYE=1.7 stands on the meadow at that height, as far from x, z as the distance says
// The camera looks at x, z (metres). One page: run it twice, for good and for evil, to be done in half the time.

import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [dir, outDir = 'dist', land = 'lindra', at = '250,400,0.4', quality = 'medium', far = '8,20,60,120', aligns = '800,-1000', wait = '0'] = process.argv.slice(2), [x, z, yaw] = at.split(',').map(Number);
/** Steeper from afar, as the camera of the game does */
const pitchOf = (d) => Math.min(0.85, 0.16 + d * 0.0075), W = Number(process.env.W) || 960, H = Number(process.env.H) || 600;
mkdirSync(dir, { recursive: true });
const server = await preview({ build: { outDir }, preview: { port: Number(process.env.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch(), errors = new Set(), page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => errors.add(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.add(m.text().slice(0, 1500)); });
await page.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype, C = (window.cost = { calls: 0, triangles: 0 }), wrap = (o, name, f) => { const old = o[name]; if (old) o[name] = function (...a) { f(a); return old.apply(this, a); }; };
  const add = (m, n, k = 1) => { C.calls++; if (m === 4) C.triangles += (n / 3) * k; };
  wrap(P, 'drawElements', ([m, n]) => add(m, n)); wrap(P, 'drawArrays', ([m, , n]) => add(m, n)); wrap(P, 'drawElementsInstanced', ([m, n, , , k]) => add(m, n, k)); wrap(P, 'drawArraysInstanced', ([m, , n, k]) => add(m, n, k));
});
await page.goto(`${url}?land=${land}&seed=1&story=1&lang=de&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
await page.waitForFunction(() => window.game?.sim.tick > 1, null, { timeout: 90_000 });
await page.addStyleTag({ content: '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
await page.waitForTimeout(6000); // the pictures of ground and leaves arrive
for (const align of aligns.split(',').map(Number)) for (const dist of far.split(',').map(Number)) {
  const r = await page.evaluate(async ({ align, dist, v }) => {
    const g = window.game, frame = () => new Promise((d) => requestAnimationFrame(d));
    for (const god of g.sim.gods) god.alignment = align;
    g.hud.paused = true;
    g.sim.tick += (((Math.round(v.day * 4800) - g.sim.tick) % 4800) + 4800) % 4800;
    Object.assign(g.sim.sys.weather, { kind: align < 0 ? 'cloudy' : 'clear', strength: align < 0 ? 600 : 0, top: 600, since: 0, until: 1e9, wind: { dir: 700, speed: 4000 } });
    g.world.setSim(g.sim); g.world.align.update(g.sim, 0, true);
    for (const v of g.world.views) if (v.afar) { v.afar.update(0, true); v.afar.update(0, true); }
    await frame(); const { sunDir } = g.world.mood; if (v.sun) v.yaw = Math.atan2(-sunDir.x, -sunDir.z);
    Object.assign(g.rig, { pitch: v.pitch, yaw: v.yaw }); g.rig.lookAt(v.x, v.z, { dist, instant: true });
    if (v.eye) { // nearer than the rig goes: the camera is put there in every frame
      const cam = g.world.camera, high = (x, z) => g.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000, x = v.x + Math.sin(v.yaw) * dist, z = v.z + Math.cos(v.yaw) * dist;
      const lay = g.world.lay; g.world.lay = function (...a) { cam.position.set(x, high(x, z) + v.eye, z); cam.lookAt(v.x, high(v.x, v.z) + 0.6, v.z); cam.updateMatrixWorld(); return lay.apply(this, a); };
    }
    for (let i = 0; i < 4; i++) await frame();
    const C = window.cost, { calls, triangles } = C; await frame(); await frame();
    return { calls: Math.round((C.calls - calls) / 2), triangles: Math.round((C.triangles - triangles) / 2) };
  }, { align, dist, v: { x, z, yaw, pitch: pitchOf(dist), day: Number(process.env.DAY) || 0.35, sun: !!process.env.SUN, eye: Number(process.env.EYE) || 0 } });
  await page.waitForTimeout(100 + Number(wait) * 1000);
  await page.screenshot({ path: `${dir}/${align > 0 ? 'good' : 'evil'}${dist}.png`, timeout: 120_000 });
  console.log(quality, align > 0 ? 'good' : 'evil', `${dist} m`, 'calls', r.calls, 'triangles', r.triangles);
}
await browser.close(); await server.close?.();
console.log(errors.size ? [...errors].join('\n') : 'no errors');
process.exit(0);
