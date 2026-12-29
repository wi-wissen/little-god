// Stills and films of the website out of the running game: node scripts/site/home.mjs [name …] (lists: site/home/shots.js, site/shots.js for the other pages). --again: write the files anew from the raw pictures in shots/site/; --raw: only take the raw pictures, so two can work side by side; --draft: the same small and as a still, to find the picture.
// Films are drawn picture by picture, so they are smooth however slow the machine is. Needs Playwright, Python with Pillow, ffmpeg.

import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { SHOTS as HOME } from '../../site/home/shots.js';
import { PAPER, SHOTS as PAGES, WALLS } from '../../site/shots.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = process.env.SITE_RAW || join(ROOT, 'shots/site'), args = process.argv.slice(2), again = args.includes('--again'), draft = args.includes('--draft'), raw = draft || args.includes('--raw'), wanted = args.filter((a) => !a.startsWith('--'));
const list = [...HOME, ...PAGES, ...WALLS, ...PAPER].filter((s) => (!wanted.length && !s.paper) || wanted.includes(s.name)).map((s) => (draft ? { ...s, size: s.size.map((n) => Math.round(n / (s.size[0] / 960))), film: 0, still: undefined } : s)), save = (file, url) => writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); mkdirSync(RAW, { recursive: true });
if (!again) {
  const port = Number(process.env.SITE_PORT) || 4195, server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(tmpdir(), `site-home-vite-${port}`), server: { port, strictPort: false, watch: null, hmr: false, fs: { strict: false } } }); await server.listen();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const group of Object.values(Object.groupBy(list, (s) => `${s.land}${s.good}${s.ticks}`))) {
      const page = await browser.newPage({ viewport: { width: 640, height: 400 } }); page.setDefaultTimeout(1_200_000); page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 300)); });
      await page.goto(`${server.resolvedUrls.local[0]}play/?lang=en&land=${group[0].land}&quality=high`, { timeout: 1_200_000 }); await page.waitForFunction(() => window.game?.sim.tick > 1);
      for (const s of group) {
        const t = Date.now(); save(join(RAW, `${s.name}.png`), await page.evaluate(async (o) => (await import('/site/studio/film.js')).take(o), s)); const large = (name) => page.evaluate(async ([a, b]) => (await import('/site/studio/film.js')).large(a, b), [s.still, s.size]).then((url) => save(join(RAW, name), url)); if (s.still) await large(`${s.name}.png`);
        if (s.film) { const at = join(RAW, s.name); rmSync(at, { recursive: true, force: true }); mkdirSync(at); for (let i = 0; i < s.film; i++) save(join(at, `${String(i).padStart(4, '0')}.jpg`), await page.evaluate(async ([k, dt]) => (await import('/site/studio/film.js')).frame(k, dt), [i / (s.film - 1), 1 / s.fps])); }
        console.log(s.name, Math.round((Date.now() - t) / 1000), 's');
      }
      await page.close();
    }
  } finally { await browser.close(); await server.close(); }
}
if (raw) process.exit(0);
// The end of a film melts into its beginning: `melt` pictures lie over each other, so it runs on for ever
for (const s of list.filter((q) => q.film && existsSync(join(RAW, q.name)))) {
  if (!s.melt) { // a film that leads from one picture to the next: it runs once
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(s.fps), '-i', join(RAW, s.name, '%04d.jpg'), '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(s.crf ?? 27), '-movflags', '+faststart', '-an', join(ROOT, `public/site/${s.name}.mp4`)]); continue;
  }
  const n = readdirSync(join(RAW, s.name)).length, m = s.melt, input = ['-y', '-loglevel', 'error', '-framerate', String(s.fps), '-i', join(RAW, s.name, '%04d.jpg')];
  const graph = `[0:v]split[a][b];[a]trim=start_frame=${m}:end_frame=${n},setpts=PTS-STARTPTS[body];[b]trim=start_frame=0:end_frame=${m},setpts=PTS-STARTPTS+${(n - 2 * m) / s.fps}/TB[head];[head]format=yuva420p,fade=t=in:st=${(n - 2 * m) / s.fps}:d=${m / s.fps}:alpha=1[h];[body][h]overlay=eof_action=pass,format=yuv420p[v]`;
  execFileSync('ffmpeg', [...input, '-filter_complex', graph, '-map', '[v]', '-r', String(s.fps), '-c:v', 'libx264', '-preset', 'veryslow', '-crf', String(s.crf ?? 27), '-movflags', '+faststart', '-an', join(ROOT, `public/site/${s.name}.mp4`)]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(RAW, s.name, `${String(m).padStart(4, '0')}.jpg`), join(RAW, `${s.name}.png`)]); // the picture is the first one of the film
}
const file = join(RAW, 'list-home.json'); writeFileSync(file, JSON.stringify({ figures: [], sheets: [], scenes: list.filter((q) => !q.wall && !(q.film && !q.melt)).map((s) => ({ name: s.name, sides: [{}], widths: s.widths, quality: s.quality, ...(s.widths?.at(-1) > 2600 ? { thin: 1920 } : {}) })) }));
execFileSync('python3', [join(ROOT, 'scripts/site/encode.py'), RAW, ROOT, file], { stdio: 'inherit' });
// Wallpapers: one large picture each, for the page Extras; and the pictures for paper, only when asked for by name
for (const s of list.filter((q) => q.wall)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(RAW, `${s.name}.png`), '-q:v', '3', '-pix_fmt', 'yuvj444p', join(ROOT, s.paper ? 'site/extras/paper' : 'public/extras', `${s.name}.jpg`)]);
