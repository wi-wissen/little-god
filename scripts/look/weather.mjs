// One sheet with every weather, good above and evil below: node scripts/look/weather.mjs <file.png> [land] [x,z,dist,pitch,yaw] [day 0 … 1] [quality] [kinds, by commas]
// Needs a build. Two pages at a time, about 15 s per weather without a graphics card.

import { readFileSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const [file, land = 'village', at = '250,300,70,0.36,0.4', day = '0.35', quality = 'medium'] = process.argv.slice(2), [x, z, dist, pitch, yaw] = at.split(',').map(Number);
const only = process.argv[7]?.split(','), KINDS = [['clear', 0], ['cloudy', 900], ['rain', 800], ['storm', 1000], ['fog', 850], ['snow', 800]].filter(([k]) => !only || only.includes(k)), W = 640, H = 400;
const server = await preview({ preview: { port: Number(process.env.E2E_PORT) || 4193, strictPort: false }, logLevel: 'silent' }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch(), out = {}, errors = [];
await Promise.all([800, -1000].map(async (align) => {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)); });
  await page.goto(`${url}?land=${land}&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForFunction(() => window.game?.world, null, { timeout: 90_000 });
  await page.addStyleTag({ content: '#app > * > *:not(canvas), #app > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
  for (const [kind, strength] of KINDS) {
    await page.evaluate(({ align, kind, strength, day, v }) => {
      const g = window.game;
      for (const god of g.sim.gods) god.alignment = align;
      g.hud.paused = true;
      g.sim.tick += (((Math.round(day * 4800) - g.sim.tick) % 4800) + 4800) % 4800;
      Object.assign(g.sim.sys.weather, { kind, strength, top: strength, since: 0, until: 1e9, wind: { dir: 700, speed: kind === 'storm' ? 16000 : 4000 } });
      g.world.setSim(g.sim); g.world.align.update(g.sim, 0, true);
      Object.assign(g.rig, v); g.rig.lookAt(v.x, v.z, { dist: v.dist, instant: true });
    }, { align, kind, strength, day: Number(day), v: { x, z, dist, pitch, yaw } });
    await page.waitForTimeout(1200);
    out[`${kind}${align > 0 ? 0 : 1}`] = (await page.screenshot({ type: 'jpeg', quality: 88, timeout: 120_000 })).toString('base64');
  }
  await page.close();
}));
const sheet = await browser.newPage({ viewport: { width: W * 3, height: H * 2 * Math.ceil(KINDS.length / 3) } });
await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,${W}px);font:16px sans-serif">${[KINDS.slice(0, 3), KINDS.slice(3)].flatMap((row) => [0, 1].flatMap((e) => row.map(([k]) => `<div style="position:relative;height:${H}px"><img src="data:image/jpeg;base64,${out[k + e]}"><b style="position:absolute;left:8px;top:8px;background:#000a;color:#fff;padding:2px 8px">${k}, ${e ? 'evil' : 'good'}</b></div>`))).join('')}`);
await sheet.screenshot({ path: file });
await browser.close(); await server.close?.(); 
console.log(errors.length ? [...new Set(errors)].join('\n') : 'no errors', readFileSync(file).length);
process.exit(0);
