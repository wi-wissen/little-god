// Portraits of the speakers out of the finished people: browser.sh node scripts/people/portraits.mjs [ids|all] [tones|all] [folder]
// An id that nobody has is taken for a model: so candidates are looked at.
// No picture model and no painting: models of public/folk, shader of the game, light and camera of portrait-scene.js. → public/portraits/people/<id>-<tone>.webp, 512 × 512
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { FIXED } from '../../src/render/near/speakers.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), AGES = [9, 11, 13, 15, 18, 21, 24, 27];
/** Speaker → model of public/folk and what differs from the common picture (see portrait-scene.js) */
const BARE = [[0.89, 0.765, 0.04], [0.925, 0.71, 0.045], [0.96, 0.64, 0.045], [0.883, 0.525, 0.045]], CREST = { seen: 0.55, up: 0.53 }, MORE = { kolm: CREST, herald: { less: ['stray'], seen: 0.425, up: 0.53 }, umi: { seen: 0.43 }, pok: { less: ['tools'] } };
export const SITTERS = {
  ...Object.fromEntries(AGES.map((n, i) => [`mira${i}`, { model: `mira-${n}`, less: ['case'], ...(n > 20 ? { mend: { hair: BARE } } : {}) }])),
  miraQueen: { model: 'mira-27', evil: true, crown: {}, seen: 0.52, up: 0.47, turn: 0.36, less: ['case', 'hoop'], mend: { hair: BARE, blush: 0.5 }, faces: { calm: { smile: 0.3, nod: 0.09 }, happy: { smile: 0.95, nod: 0.08 }, worried: { worry: 0.75, nod: 0.12 } } },
  oda: { model: 'oda', less: ['stray'], up: 0.47, mend: { skin: { at: [0, 1.15, 0.06], r: [0.045, 0.05, 0.057] } } },
  bero: { model: 'bero', seen: 0.42, mend: { linen: { of: ['blouse', 'neckband'], above: 1.46, colour: '#c9b190' } } },
  ...Object.fromEntries(Object.entries(FIXED).map(([id, model]) => [id, { model, ...MORE[id] }])),
};
/** Tone → face, a mood of acting.js or its shares */
export const FACES = { calm: 'calm', happy: { smile: 1.15, up: 0.2, lids: 0.05, tilt: 0.04 }, worried: { worry: 1.15, up: 0.2, smile: -0.12, nod: 0.03, tilt: -0.03 } };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [ids = 'all', tones = 'all', folder = join(ROOT, 'public/portraits/people')] = process.argv.slice(2), pick = (s, all) => (s === 'all' ? Object.keys(all) : s.split(','));
  const TYPES = { '.js': 'text/javascript', '.webp': 'image/webp', '.html': 'text/html', '.bin': 'application/octet-stream' };
  const PAGE = '<!DOCTYPE html><html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/jsm/":"/node_modules/three/examples/jsm/"}}</script><script type="module" src="/scripts/people/portrait-scene.js"></script></html>';
  const server = createServer((q, r) => { const f = join(ROOT, decodeURIComponent(q.url.split('?')[0])); let data = q.url === '/' ? PAGE : null; try { data ??= readFileSync(f); } catch { /* 404 */ } r.writeHead(data ? 200 : 404, { 'content-type': q.url === '/' ? 'text/html' : TYPES[extname(f)] ?? 'text/plain' }); r.end(data); }); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage(); page.on('pageerror', (e) => console.log('error', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); });
    await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.portrait, null, { timeout: 60000 }); mkdirSync(folder, { recursive: true });
    for (const id of pick(ids, SITTERS)) for (const tone of pick(tones, FACES)) {
      const { faces, ...sitter } = SITTERS[id] ?? { model: id }, data = await page.evaluate((o) => portrait(o), { ...sitter, face: faces?.[tone] ?? FACES[tone] }), bytes = Buffer.from(data.split(',')[1], 'base64');
      writeFileSync(join(folder, `${id}-${tone}.webp`), bytes); console.log(id, tone, bytes.length);
    }
  } finally { await browser.close(); server.close(); }
}
