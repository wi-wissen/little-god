// npm run site:pictures [name … | name*]: draws the pictures of the website from the game (list: site/pictures.js) and writes public/site/*.avif, *.webp.
// Raw drawings stay in shots/site/ (not committed). 'print-*': the large ones for paper (PRINTS), --draft: a quarter as wide, to look at the frame. --raw: only those, --again: write the files anew from them. Needs Playwright and Python with Pillow, as the other picture scripts do.

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile, execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { LANGS, ROUTES } from '../../site/routes.js';
import { FIGURES, MAPS, PRINTS, SCENES, SCREENS, SHEETS, STAGED, SPLASH } from '../../site/pictures.js';
import { SHOTS } from './screens.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = process.env.SITE_RAW || join(ROOT, 'shots/site'), args = process.argv.slice(2), raw = args.includes('--raw'), again = args.includes('--again'), wanted = args.filter((a) => !a.startsWith('--'));
const take = (l) => l.filter((x) => !wanted.length || wanted.some((n) => x.name === n || (n.endsWith('*') && x.name.startsWith(n.slice(0, -1)))));
mkdirSync(RAW, { recursive: true }); mkdirSync(join(ROOT, 'site/extras/paper'), { recursive: true });
const save = (file, url) => { writeFileSync(join(RAW, `${file}.png`), Buffer.from(url.split(',')[1], 'base64')); console.log(file); };
const figures = take(FIGURES), screens = take(SCREENS), maps = take(MAPS), draft = args.includes('--draft'), prints = wanted.length ? take(PRINTS()).map((s) => (draft ? { ...s, size: s.size.map((x) => x / 4) } : s)) : [], scenes = Object.values(Object.groupBy([...take([...SCENES, ...STAGED, ...SPLASH]), ...prints], (s) => `${s.land}${s.query ?? ''}`));
if (!again && (figures.length || scenes.length || screens.length)) {
  const port = Number(process.env.SITE_PORT) || 4195, server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(tmpdir(), `site-pictures-vite-${port}`), server: { port, strictPort: true, watch: null, hmr: false, fs: { strict: false } } });
  await server.listen();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (address, ready) => { const page = await browser.newPage({ viewport: { width: 640, height: 400 } }); page.setDefaultTimeout(600_000); page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 400)); }); // a cold cache of the dev server drops the first module ("Outdated Optimize Dep") and nothing reloads the page by itself
    for (let i = 0; i < 3; i++) {
      const lost = page.waitForEvent('console', { predicate: (m) => /Failed to fetch dynamically imported/.test(m.text()), timeout: 300_000 }).then(() => false, () => false);
      await page.goto(`http://localhost:${port}${address}`, { timeout: 600_000 }); if (await Promise.race([page.waitForFunction(ready, null, { timeout: 300_000 }).then(() => true, () => false), lost])) return page;
    }
    throw new Error(`${address} does not start`); };
  try {
    if (figures.length) {
      const page = await open('/site/studio/studio.html', () => self.ready);
      for (const f of figures) { const r = await page.evaluate((s) => self.shoot(s), f); r.frames.forEach((u, i) => save(f.frames ? `${f.name}-${i}` : f.name, u)); }
      await page.close();
    }
    for (const group of scenes) {
      const fresh = () => open(`/${ROUTES.play.en}?lang=en&land=${group[0].land}&quality=high${group[0].query ?? ''}`, () => window.game?.sim.tick > 1); let page = await fresh(), used = false;
      for (const s of group) for (const side of s.sides) {
        // what a scene has set on fire, blown about or called stays in the land: the next picture begins anew
        if (used) { await page.close(); page = await fresh(); } used = !!(s.effect || s.act) && !s.stage;
        (await page.evaluate(async (o) => { const m = await import('/site/studio/scenes.js'); return m.shoot(o); }, { ...s, ...side }).catch((e) => { throw new Error(`${s.name}: ${e.message}`); })).forEach((u, i) => save(`${s.name}${side.side ? `-${side.side}` : ''}${s.cut ? `-on${i}` : ''}`, u));
      }
      await page.close();
    }
    for (const key of new Set(screens.map((s) => `${s.shot} ${s.lang}`))) { const [shot, lang] = key.split(' '); await SHOTS[shot](browser, `http://localhost:${port}`, lang, (n) => join(RAW, `${n}.png`), screens.map((x) => x.name)); }
  } finally { await browser.close(); await server.close(); }
}
/** Maps of the lands: out of a build, two at a time; the places on them go into site/walkthrough/maps.json */
if (!again && maps.length) {
  const build = join(RAW, 'build'), file = join(ROOT, 'site/walkthrough/maps.json'), places = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, queue = [...maps]; execFileSync('npx', ['vite', 'build', '--logLevel', 'error', '--outDir', build, '--emptyOutDir'], { cwd: ROOT, stdio: 'inherit' });
  const one = async (m, port) => {
    await new Promise((done, fail) => { execFile(process.execPath, [join(ROOT, 'scripts/look/map.mjs'), RAW, m.land, 'good,evil', 'high', m.size.join('x')], { cwd: ROOT, env: { ...process.env, OUT_DIR: build, E2E_PORT: String(port) }, timeout: 400_000 }, (e, out) => (e || /ERROR/.test(out) ? fail(e ?? new Error(out)) : done(out))); });
    const both = m.sides.map(({ side }) => { copyFileSync(join(RAW, `${m.land}-map-${side}.png`), join(RAW, `${m.name}-${side}.png`)); return JSON.parse(readFileSync(join(RAW, `${m.land}-map-${side}.json`), 'utf8')); }), [{ size, places: all, ground }] = both;
    if (both.some((b) => JSON.stringify(b.ground) !== JSON.stringify(ground))) throw new Error(`${m.land}: good and evil do not lie on each other`);
    const half = (g) => g.filter((_, i) => i % 2 === 0).map((row) => row.filter((_, i) => i % 2 === 0)); /* courses of ships may lie outside of the picture */ const inside = Object.fromEntries(Object.entries(all).filter(([, p]) => p.left > 0 && p.left < 1 && p.top > 0 && p.top < 1)); places[m.land] = { size, places: inside, ground: { step: ground.step * 2, left: half(ground.left), top: half(ground.top) } }; console.log(m.name);
  };
  await Promise.all([4611, 4621].map(async (port) => { while (queue.length) await one(queue.shift(), port); }));
  mkdirSync(join(ROOT, 'site/walkthrough'), { recursive: true }); writeFileSync(file, `{\n${Object.keys(places).map((l) => `${JSON.stringify(l)}: ${JSON.stringify(places[l])}`).join(',\n')}\n}\n`);
}
/** Pictures for link previews: the first sight of the landing page without anything to press */
async function cards() {
  const port = Number(process.env.SITE_PORT) || 4195, server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(tmpdir(), `site-pictures-vite-${port}`), server: { port, strictPort: true, watch: null, hmr: false } }); await server.listen(); const browser = await chromium.launch();
  try {
    for (const lang of LANGS) {
      const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' }); page.setDefaultTimeout(120_000); await page.goto(`http://localhost:${port}/${ROUTES.home[lang]}?card`, { referer: `http://localhost:${port}/` });
      await page.evaluate(() => { document.documentElement.classList.add('card'); return Promise.all([document.fonts.ready, ...[...document.querySelectorAll('#hero img')].map((i) => i.decode())]); }); await page.waitForTimeout(300);
      await page.screenshot({ path: join(ROOT, `public/site/card-${lang}.jpg`), type: 'jpeg', quality: 84 }); await page.close(); console.log(`card-${lang}`);
    }
  } finally { await browser.close(); await server.close(); }
}
/** The same for pages with a painted head picture (site/heads.json) */
async function headCards() {
  const browser = await chromium.launch(); try { const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } }); await page.setContent(`<style>*{margin:0}svg{display:block;width:1000px;height:auto}</style>${readFileSync(join(ROOT, 'public/brand/logo.svg'), 'utf8')}`); await page.locator('svg').first().screenshot({ path: join(RAW, 'logo.png'), omitBackground: true }); } finally { await browser.close(); }
  execFileSync('python3', [join(ROOT, 'scripts/site/cards.py'), join(RAW, 'logo.png')], { stdio: 'inherit' });
}
if (prints.length && !draft && !raw) for (const p of prints) execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=93, subsampling=0, optimize=True)', join(RAW, `${p.name}.png`), join(ROOT, `site/extras/paper/${p.file}.jpg`)], { stdio: 'inherit' });
if (!raw && !draft && !(prints.length && wanted.every((n) => n.startsWith('print-')))) {
  const list = join(RAW, 'list.json'); writeFileSync(list, JSON.stringify({ figures, scenes: [...scenes.flat().filter((s) => !s.file), ...maps, ...screens], sheets: take(SHEETS) }));
  execFileSync('python3', [join(ROOT, 'scripts/site/encode.py'), RAW, ROOT, list], { stdio: 'inherit' });
  if (!wanted.length || wanted.some((n) => /^(card|hero|head-lion)/.test(n))) await cards();
  if (!wanted.length || wanted.some((n) => /^(card|top-|heft-town|heft-street)/.test(n))) await headCards();
}
