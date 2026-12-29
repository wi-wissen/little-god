// What the world tells with colours, as seen with a weakness for red or green: node scripts/look/colour.mjs <file.png> [folder of the build]
// Columns: all colours, red missing, green missing (Machado 2009). Rows: house allowed, house forbidden, poor field, rich field, own and foreign border.
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [file, outDir = 'dist'] = process.argv.slice(2), W = 560, H = 330, SEEN = { protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881] };
const server = await preview({ build: { outDir }, preview: { port: 4196, strictPort: false }, logLevel: 'silent' }), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H } }), out = [];
page.on('pageerror', (e) => console.log(e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 300)); });
await page.goto(`${server.resolvedUrls.local[0]}?land=skirmish&quality=medium`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
await page.waitForFunction(() => window.game?.world, null, { timeout: 90_000 });
await page.addStyleTag({ content: '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
for (const what of ['house', 'forbidden', 'poor', 'rich', 'own', 'foe']) {
  console.log(what, await page.evaluate(async (what) => {
    const g = window.game, { sim, tools } = g, town = sim.list('town').find((t) => t.god === (what === 'foe' ? 1 : 0)); g.hud.paused = true; sim.gods[0].unlocked.push('hut'); tools.stop?.();
    const look = (x, z, dist, pitch = 0.85) => { Object.assign(g.rig, { pitch, yaw: 0.4, dist }); g.rig.lookAt(x, z, { dist, instant: true }); };
    if (what === 'own' || what === 'foe') {
      const o = g.world.views.map((v) => v.stats?.ribbon).find(Boolean), b = o.mesh.geometry.attributes.aBand, p = o.mesh.geometry.attributes.position, god = what === 'foe' ? 1 : 0; let best = 0, low = 1e9; const own = what === 'own' ? 130 : 0;
      for (let i = 0; i < b.count; i++) if (b.getZ(i) === god && p.getY(i) > 1.5) { const d = Math.abs(Math.hypot(p.getX(i) - 256, p.getZ(i) - 256) - own); if (d < low) { low = d; best = i; } }
      look(p.getX(best), p.getZ(best), 34); tools.borders(true); return low;
    }
    const homes = sim.list('building').filter((b) => b.town === town.id && b.type !== 'field' && b.type !== 'centre'); tools.place(what === 'house' || what === 'forbidden' ? 'hut' : 'field'); const t = tools.tool; let found = null;
    for (let r = 20000; r < 60000 && !found; r += 4000) for (let a = 0; a < 6.28 && !found; a += 0.4) {
      Object.assign(t.at, { x: Math.round(town.x + Math.sin(a) * r), z: Math.round(town.z + Math.cos(a) * r) }); if (what === 'forbidden') Object.assign(t.at, { x: homes[3].x + 6000, z: homes[3].z }); t.placed = true; t.settle();
      if (what === 'forbidden' ? t.code : !t.code) found = { ...t.at };
    }
    if (what === 'poor' || what === 'rich') { const low = what === 'poor' ? 550 : 1450; Object.defineProperty(t, 'yield', { get: () => low, set() {} }); }
    look(t.at.x / 1000, t.at.z / 1000, 38); t.move = t.hover = () => {}; t.settle(); return `${t.code}|${t.yield}`;
  }, what));
  await page.waitForTimeout(2500);
  out.push((await page.screenshot({ type: 'jpeg', quality: 90, timeout: 120_000 })).toString('base64'));
}
await page.setViewportSize({ width: W * 3, height: H * out.length });
await page.setContent(`<svg width=0 height=0 style="position:absolute">${Object.entries(SEEN).map(([k, m]) => `<filter id=${k} color-interpolation-filters="linearRGB"><feColorMatrix values="${[0, 3, 6].map((i) => `${m.slice(i, i + 3).join(' ')} 0 0`).join(' ')} 0 0 0 1 0"/></filter>`).join('')}</svg><body style="margin:0;display:grid;grid-template-columns:repeat(3,${W}px)">${out.flatMap((b) => ['', 'filter:url(#protan)', 'filter:url(#deutan)'].map((f) => `<img style="display:block;${f}" src="data:image/jpeg;base64,${b}">`)).join('')}`);
await page.screenshot({ path: file, timeout: 120_000 });
await browser.close(); await server.close?.(); process.exit(0);
