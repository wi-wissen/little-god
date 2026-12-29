// The finish of the picture, before and after, from the same places at the same moment: node scripts/look/finish.mjs <out folder> [land] [places, by commas] [times, by commas] [quality] [variants, by commas] [sides] [size]
// OUT_DIR: folder of another build, to compare two states.
// PEOPLE: the village in the style of another people (fjell, seidin, ash).
// SKY: weather (rain, storm, fog, snow, cloudy) instead of clear.
// WHO: number of the person for person, face and back; those with a fine form are listed after the first close picture.
// variants: values of ?finish=, "all" for the level's own; the parts of one are joined by +, for example 0,shade+tone,all. Needs a build; two pages at a time.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [out, land = 'village', places = 'far,near,house,person', times = 'noon,evening', quality = 'high', variants = '0,all', sides = 'good,evil', size = '800x500'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number), DAY = { morning: 0.03, noon: 0.38, evening: 0.745, night: 0.9 };
mkdirSync(out, { recursive: true });
const server = await preview({ build: { outDir: process.env.OUT_DIR || 'dist' }, preview: { port: Number(process.env.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch(), errors = new Set();
await Promise.all(variants.split(',').map(async (variant) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => errors.add(e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.add(m.text().slice(0, 600)); });
  await page.goto(`${url}play/?land=${land}&seed=1&lang=de&quality=${quality}${variant === 'all' ? '' : `&finish=${variant.replaceAll('+', ',')}`}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForFunction(() => window.game?.world, null, { timeout: 90_000 });
  await page.addStyleTag({ content: '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
  await page.evaluate((PEOPLE) => { const g = window.game; g.hud.paused = true; while (g.sim.tick < 300) g.sim.step(); if (PEOPLE) for (const o of [...g.sim.entities.values(), ...g.sim.gods]) if (o.people) o.people = PEOPLE; }, process.env.PEOPLE ?? '');
  // Pictures arrive late; then the loop stops and only what is asked for is drawn
  await page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
  await page.evaluate(() => { const g = window.game, t = performance.now(); cancelAnimationFrame(g.raf); g.loop = () => {}; g.time = () => performance.now() - t; });
  for (const time of times.split(',')) for (const side of sides.split(',')) for (const place of places.split(',')) {
    const seen = await page.evaluate(({ align, day, place, WHO, SKY }) => {
      const g = window.game, S = g.sim; g.hud.paused = true;
      for (const god of S.gods) god.alignment = align;
      S.tick += (((Math.round(day * 4800) - S.tick) % 4800) + 4800) % 4800;
      Object.assign(S.sys.weather, { kind: SKY || 'clear', strength: SKY ? 900 : 0, top: SKY ? 900 : 0, since: 0, until: 1e9, wind: { dir: 700, speed: 3000 } });
      g.world.setSim(S); g.world.align.update(S, 0, true);
      const all = [...(S.entities.values?.() ?? S.entities)], built = all.filter((e) => e.kind === 'building'), size = (id) => built.filter((b) => b.town === id).length, own = [...S.all('town')].filter((t) => t.god === 0).sort((a, b) => size(b.id) - size(a.id))[0]?.id, houses = own && size(own) ? built.filter((b) => b.town === own) : built, mid = houses.reduce((a, e) => [a[0] + e.x / houses.length / 1000, a[1] + e.z / houses.length / 1000], [0, 0]);
      const by = (list) => list.map((e) => ({ e, d: Math.hypot(e.x / 1000 - mid[0], e.z / 1000 - mid[1]) })).sort((a, b) => a.d - b.d).map((o) => o.e);
      const house = by(houses.filter((e) => /house|home|hut|villa/.test(e.type ?? '')))[0] ?? by(houses)[0] ?? { x: 256000, z: 256000 }, lonely = (e) => !houses.some((h) => Math.hypot(h.x - e.x, h.z - e.z) < 9000), folk = by(all.filter((e) => e.kind === 'person' && !e.inside && !e.hidden && lonely(e))), person = (WHO && all.find((e) => e.id === WHO)) || folk[0] || house || { x: 256000, z: 256000 };
      const [x, z, dist, pitch, yaw] = place.includes('/') ? place.split('/').map(Number) : { far: [...mid, 70, 0.6, 0.4], near: [...mid, 22, 0.45, 0.4], house: [house.x / 1000, house.z / 1000, 12, 0.35, 0.5], person: [person.x / 1000, person.z / 1000, 3, 0.3, ((person.rot ?? 0) / 4096) * Math.PI * 2] }[place === 'face' || place === 'back' ? 'person' : place];
      Object.assign(g.rig, { pitch, yaw }); g.rig.lookAt(x, z, { dist, instant: true });
      // Closer than the overview goes: the camera itself. person: 3 m in front; face, back: 1.3 m, with the light and against it
      g.close = null; g.who = person.id;
      if (['person', 'face', 'back'].includes(place)) {
        const h = S.terrain.heightAt(person.x, person.z) / 1000 + (place === 'person' ? 1.1 : 1.5), d = place === 'person' ? 3 : 1.3;
        g.close = () => { const s = g.world.mood.sunDir, a = place === 'person' ? yaw : Math.atan2(s.x, s.z) + (place === 'back' ? Math.PI + 0.35 : 0.5), c = g.world.camera; c.position.set(x + Math.sin(a) * d, h + 0.05 * d, z + Math.cos(a) * d); c.lookAt(x, h, z); c.updateMatrixWorld(); };
      }
      return { x, z, types: [...new Set(houses.map((h) => h.type))].join(' '), person: person?.id };
    }, { align: side === 'good' ? 800 : -1000, day: DAY[time], place, WHO: Number(process.env.WHO) || 0, SKY: process.env.SKY ?? '' });
    // The last picture and the photograph in one go: the screen keeps nothing
    const ms = await page.evaluate(async (n) => { const g = window.game; g.rig.update(0); let ms = 0; const near = g.world.views.find((v) => v.stats?.near)?.stats.near.stats; if (g.close) { g.close(); for (let i = 0; i < 40 && !near.known.get(g.who)?.thing?.levels[0]?.ready; i++) { g.world.lay(0.1, 1); g.close(); await new Promise((d) => setTimeout(d, 250)); } for (let i = 0; i < 6; i++) { g.world.lay(0.5, 1); g.close(); } } for (let i = 0; i < n; i++) { g.close?.(); await new Promise((d) => requestAnimationFrame(d)); const t = performance.now(); g.world.frame(0.5, 1); ms = performance.now() - t; } return Math.round(ms); }, 5);
    await page.screenshot({ path: join(out, `${place.replaceAll('/', '_')}-${time}-${side}-${variant}.png`), timeout: 120_000 });
    if (time === times.split(',')[0] && side === sides.split(',')[0]) console.log(variant, place, ms, 'ms', JSON.stringify(seen), await page.evaluate(() => { const g = window.game; return g.close ? [...g.world.views.find((v) => v.stats?.near).stats.near.stats.known.values()].filter((n) => n.thing?.levels[0]?.ready).map((n) => `${n.id} ${n.who.person}`).join(', ') : ''; }));
  }
  await page.close();
}));
await browser.close(); await server.close();
console.log(errors.size ? [...errors].join('\n') : 'no errors');
process.exit(0);
