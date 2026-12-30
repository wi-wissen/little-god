// The interface in the handbook (site/guide/), once per language: `heft-ui-start-de` … Used by screens.mjs. One page per land and size; the pictures of a page are taken one after the other.
// `box`: only this part of the page (data-test or a CSS selector), with some of the land around it.

import { BRAND } from '../../src/brand.js';
import { ROUTES } from '../../site/routes.js';

const SLOW = { timeout: 300_000 }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tap = async (page, name) => { const e = page.locator(name.startsWith('.') ? name : `[data-test="${name}"]`).first(); await e.waitFor(SLOW); await e.dispatchEvent('click'); };
/** Stand still, look there. day 0 … 1, align −1000 … 1000 */
const scene = (page, { x = 256, z = 262, dist = 70, pitch = 0.6, yaw = 0.3, day = 0.3, align = 700, live = 0 } = {}) => page.evaluate((o) => {
  const g = window.game, { sim } = g; g.hud.dialog = null; g.hud.told = null; g.tools.stop(); g.hud.selected = 0; for (const god of sim.gods) if (!god.id) god.alignment = o.align;
  for (let i = 0; i < o.live; i++) { sim.step(); g.world.stepped(); } sim.tick += (((Math.round(o.day * 4800) - sim.tick) % 4800) + 4800) % 4800;
  g.world.setSim(sim); g.world.align.update(sim, 0, true); Object.assign(g.rig, { pitch: o.pitch, yaw: o.yaw }); g.rig.lookAt(o.x, o.z, { dist: o.dist, instant: true });
}, { x, z, dist, pitch, yaw, day, align, live });
const pick = (page, kind, type = '', god = 0) => page.evaluate(({ kind, type, god }) => { const g = window.game, e = [...g.sim.all(kind)].find((q) => (!type || q.type === type || q.arm === type) && (god < 0 || (q.god ?? g.sim.get(q.town)?.god ?? 0) === god)); g.hud.selected = e.id; }, { kind, type, god });
const run = (page, f, a) => page.evaluate(f, a);
/** The land stands still from now on */
const freeze = async (page) => { await wait(3000); await run(page, () => { window.game.step = () => {}; }); };

/** land, size, phone; shots: name → what happens before it, and which part is shown */
const PAGES = [
  { query: 'land=village', size: [1200, 750], shots: {
    start: { go: async (p) => { await scene(p, { x: 252, z: 306, dist: 78, live: 30, align: 60 }); } },
  } },
  { query: 'land=village', size: [390, 760], phone: true, shots: { phone: { go: (p) => scene(p, { x: 252, z: 306, dist: 80, live: 30, align: 60 }) } } },
  // the whole card, which is higher than a usual window
  { query: 'land=city', size: [1200, 1300], shots: {
    creature: { go: async (p) => { await scene(p); await pick(p, 'creature'); }, box: '.card' },
  } },
  { query: 'land=city', size: [1200, 900], shots: {
    build: { go: async (p) => { await scene(p); await tap(p, 'build-open'); } },
    town: { go: async (p) => { await scene(p); await pick(p, 'building', 'centre'); }, box: '.card' },
    tribute: { go: async (p) => { await scene(p); await run(p, () => { window.game.sim.gods[0].tribute = 60000; }); await p.waitForFunction(() => window.game.hud.god.canUnlock); await p.keyboard.press('v'); }, box: 'shop' },
    miracles: { go: async (p) => { await scene(p); await run(p, () => { window.game.sim.gods[0].mana = 20000; }); await tap(p, 'miracles-open'); } },
  } },
  { query: 'land=arena', size: [1200, 860], shots: {
    army: { go: async (p) => { await run(p, () => { const { sim } = window.game; for (const c of [...sim.all('creature')]) if (c.god) sim.remove(c); /* no duel in the way */ }); await scene(p, { x: 222, z: 340, dist: 34, pitch: 0.42 }); await pick(p, 'platoon', 'sword'); await freeze(p); } },
    muster: { go: async (p) => { await scene(p, { x: 226, z: 306, dist: 45 }); await pick(p, 'building', 'armoury'); }, box: '.card' },
    foe: { go: async (p) => { await run(p, () => { const { sim } = window.game; for (const c of [...sim.all('creature')]) sim.remove(c); for (const m of [...sim.all('person')]) if (m.platoon) sim.remove(m); for (const q of [...sim.all('platoon')]) sim.remove(q); for (const t of sim.all('town')) if (t.god === 1) t.name = 'east'; }); await scene(p, { x: 256, z: 340, dist: 70 }); await pick(p, 'building', 'centre', 1); await freeze(p); }, box: '.card' },
  } },
  { query: 'land=skirmish', size: [1200, 750], shots: { rivals: { go: async (p) => { await scene(p, { live: 60, dist: 200 }); await p.keyboard.press('j'); }, box: 'quest-list' } } },
  { query: '', size: [1200, 820], menu: true, shots: {
    free: { go: async (p) => { await tap(p, 'free-play'); await p.locator('[data-test="free-people"]').selectOption('kambara'); await p.locator('[data-test="free-seed"]').fill('7'); await wait(1500); } },
    keys: { go: async (p) => { await p.keyboard.press('Escape'); await tap(p, 'settings'); await wait(800); } },
  } },
];
export const NAMES = PAGES.flatMap((p) => Object.keys(p.shots));

export async function heft(browser, base, lang, out, wanted) {
  for (const { query, size: [width, height], phone, menu, shots } of PAGES) {
    const todo = Object.entries(shots).filter(([k]) => wanted.includes(`heft-ui-${k}-${lang}`)); if (!todo.length) continue;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1.5, reducedMotion: 'reduce', ...(phone ? { hasTouch: true, isMobile: true } : {}) }); page.setDefaultTimeout(300_000); page.on('pageerror', (e) => console.log('ERROR', e.message));
    await page.addInitScript((k) => { try { localStorage.setItem(k, '0'); } catch { /* no storage */ } }, `${BRAND.storage}.quiet`); // it would fade while nobody touches it
    await page.goto(`${base}/${ROUTES.play[lang]}?lang=${lang}&quality=${menu ? 'low' : 'high'}${query && `&${query}`}`, SLOW); if (!menu) await page.waitForFunction(() => /** @type {any} */ (window).game?.sim.tick > 1, null, SLOW);
    for (const [k, { go, box }] of todo) {
      try {
        await go(page); await wait(menu ? 500 : 12_000);
        if (!menu) await page.evaluate(() => { /** @type {any} */ (window).game.hud.dialog = null; });
        const file = out(`heft-ui-${k}-${lang}`); let clip;
        if (box) { const b = await page.locator(box.startsWith('.') ? box : `[data-test="${box}"]`).first().boundingBox(), m = 14, x = Math.max(0, b.x - m), y = Math.max(0, b.y - m); clip = { x, y, width: Math.min(width, b.x + b.width + m) - x, height: Math.min(height, b.y + b.height + m) - y }; }
        await page.screenshot({ path: file, ...(clip ? { clip } : {}), timeout: 300_000 }); console.log(`heft-ui-${k}-${lang}`);
      } catch (e) { console.log(`FAILED heft-ui-${k}-${lang}: ${e.message.slice(0, 300)}`); process.exitCode = 1; }
    }
    await page.close();
  }
}
