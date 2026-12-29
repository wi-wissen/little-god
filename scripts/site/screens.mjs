// Pictures of the interface itself, in both languages: the lobby of a real room (server from the repository game-rooms, folder ROOMS_DIR) and the
// world editor. Used by pictures.mjs. Names: `lobby-de`, upright for phones `lobby-tall-de`, the same with `editor`.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { ROUTES } from '../../site/routes.js';
import { heft } from './heft-ui.mjs';
import TOGETHER from '../../site/text/together.js';

const CODE = TOGETHER.en.code, ROOMS = process.env.ROOMS_DIR || '/home/user/game-rooms', SLOW = { timeout: 300_000 }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const tap = async (page, name) => { await id(page, name).waitFor(SLOW); await id(page, name).dispatchEvent('click'); };
const view = (browser, width, height, more = {}) => browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.5, reducedMotion: 'reduce', ...more });

/** Two people under the sign of the sun, a computer god under the moon, one seat free. The guest sits at a phone. */
async function lobby(browser, base, lang, out) {
  if (!existsSync(join(ROOMS, 'src/index.js'))) { console.log(`lobby: no server in ${ROOMS}, ROOMS_DIR names its folder`); return; }
  const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = /** @type {any} */ (s.address()).port; s.close(() => ok(p)); }); });
  const server = spawn(process.execPath, ['src/index.js'], { cwd: ROOMS, env: { ...process.env, PROOF: 'off', PORT: String(port) }, stdio: 'ignore' });
  try {
    for (let i = 0; i < 100 && !(await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)); i++) await wait(200);
    const a = await view(browser, 1100, 760), b = await view(browser, 390, 760, { deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await a.goto(`${base}/${ROUTES.play[lang]}?lang=${lang}&quality=low&rooms=${encodeURIComponent(`ws://127.0.0.1:${port}/ws`)}`);
    await tap(a, 'together'); await id(a, 'ready').waitFor(SLOW); await b.goto(a.url()); await id(b, 'land-text').waitFor(SLOW);
    await tap(a, 'team-1'); await tap(b, 'team-1'); await tap(b, 'species-panda'); await tap(a, 'computer-add'); await a.locator('[data-test="computer-team-0"]').selectOption('2'); await wait(1500); await tap(b, 'ready');
    await id(a, 'seat-2').waitFor(SLOW); await wait(2500);
    // the page shows a code in large letters above this picture: the room here carries the same one
    for (const p of [a, b]) await p.evaluate((code) => { document.querySelectorAll('[data-test="room-code"] span').forEach((e, i) => { e.textContent = code[i]; }); }, CODE.split(' '));
    // the table alone, without the wall behind it
    const card = await a.evaluate(() => { let e = document.querySelector('[data-test=ready]'); while (e.getBoundingClientRect().height < innerHeight * 0.7) e = e.parentElement; const r = e.getBoundingClientRect(); return { x: r.x - 27, y: r.y - 20, width: r.width + 54, height: Math.min(r.height, innerHeight - r.y) + 20 }; });
    await a.screenshot({ path: out(`lobby-${lang}`), clip: card }); await b.screenshot({ path: out(`lobby-tall-${lang}`) }); console.log(`lobby-${lang}`);
    await a.close(); await b.close();
  } finally { server.kill(); }
}

/** One of our lands opened for rebuilding, with a hill being raised beside the town */
async function editor(browser, base, lang, out) {
  for (const [name, w, h] of [['editor', 1200, 750], ['editor-tall', 720, 860]]) {
    const page = await view(browser, w, h, { deviceScaleFactor: 1.25 });
    await page.goto(`${base}/${ROUTES.play[lang]}?editor=1&lang=${lang}&quality=high`);
    await tap(page, 'ed-new-cove'); await page.waitForFunction(() => /** @type {any} */ (window).editor?.world.renderer.info.render.frame > 2, null, SLOW);
    const hill = await page.evaluate(() => { const e = /** @type {any} */ (window).editor, t = e.history.world.things.find((o) => o.kind === 'town' && o.name === 'home') ?? e.history.world.things.find((o) => o.kind === 'town'), x = t.x / 1000, z = t.z / 1000; e.rig.lookAt(x, z, { dist: 150, instant: true }); return { x: x * 1000, z: z * 1000 }; });
    await wait(6000); await tap(page, 'ed-tool-raise');
    const p = await page.evaluate(({ x, z }) => { const { world, sim, canvas } = /** @type {any} */ (window).editor, X = x + (256_000 - x) * 0.35, Z = z + (256_000 - z) * 0.35, v = world.camera.position.clone().set(X / 1000, sim.terrain.heightAt(X, Z) / 1000, Z / 1000).project(world.camera); return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight }; }, hill);
    await page.mouse.move(p.x, p.y); await page.mouse.down();
    const up = () => page.evaluate(() => { const { heights } = /** @type {any} */ (window).editor.history.grids; return Math.max(...heights); }), low = await up();
    for (let i = 0; i < 120 && (await up()) < low + 16_000; i++) { await wait(500); if (i % 6 === 5) await page.mouse.move(p.x + (i % 4) * 9 - 14, p.y); }
    await page.mouse.up(); await wait(9000);
    await page.screenshot({ path: out(`${name}-${lang}`), timeout: 300_000 }); console.log(`${name}-${lang}`); await page.close();
  }
}
export const SHOTS = { lobby, editor, heft };
