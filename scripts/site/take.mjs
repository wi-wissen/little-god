// The take of the creature as pictures, out of the living page itself: node scripts/site/take.mjs [reel] [proof <folder> [lang]]
// reel: public/site/take/*.webp (for devices without WebGL). proof: a film of the real page while it is scrolled, desktop and phone, and a sheet of ten stages.
// Every picture is drawn one after the other, so it is smooth however slow the machine is. Needs Playwright, Python with Pillow, ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { COUNT } from '../../site/home/reel.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = process.env.SITE_RAW || join(ROOT, 'shots/site'), args = process.argv.slice(2), two = (i, n = 2) => String(i).padStart(n, '0'), ONE = Number(process.env.FRAMES) || 0;
const server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(tmpdir(), 'site-take-vite'), server: { port: Number(process.env.SITE_PORT) || 4193, strictPort: false, watch: null, hmr: false, fs: { strict: false } } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** The page with the creature standing still until it is asked for the next picture */
async function open(size, lang, scale = 1) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale, colorScheme: 'light' }); page.setDefaultTimeout(600_000); page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto(`${server.resolvedUrls.local[0]}${lang === 'de' ? 'de/' : ''}`); await page.evaluate(() => { const s = document.getElementById('soul'); scrollTo({ top: s.offsetTop + 10, behavior: 'instant' }); });
  await page.waitForFunction(() => window.creature && [...document.querySelectorAll('.soul-ground img')].every((i) => i.complete && i.naturalWidth)); await page.evaluate(async () => { await document.fonts.ready; window.creature.show(false); }); return page;
}
try {
  if (args.includes('reel') || !args.length) for (const [form, size] of [['', [960, 540]], ['tall-', [540, 960]]]) {
    const page = await open(size, 'en', 1.5), dir = join(RAW, `take-${form}raw`), n = COUNT * 2 - 1; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    await page.addStyleTag({ content: '.bar, .dots, .say, .whisper, .skip, .soul::after { display: none !important; }' });
    for (let i = 0; i < n; i++) { await page.evaluate(([k, first]) => { creature.to(k); for (let j = 0; j < (first ? 30 : 1); j++) creature.step(1 / 14, true); }, [i / (n - 1), !i]); await page.screenshot({ path: join(dir, `${two(i, 4)}.jpg`), type: 'jpeg', quality: 95 }); }
    await page.close(); console.log('take', form || 'wide', n);
    execFileSync('python3', ['-c', `
import sys
from pathlib import Path
from PIL import Image
src, out, form, count = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], int(sys.argv[4])
(out / 'take').mkdir(exist_ok=True)
size = (540, 960) if form else (960, 540)
for i in range(count): Image.open(src / f'{i*2:04d}.jpg').resize(size, Image.LANCZOS).save(out / f'take/{form}{i:02d}.webp', quality=58, method=6)
`, dir, join(ROOT, 'public/site'), form, String(COUNT)], { stdio: 'inherit' });
  }
  const at = args.indexOf('proof');
  if (at >= 0) for (const [form, size, scale] of [['desktop', [1280, 800], 1], ['phone', [390, 844], 1]]) {
    const out = args[at + 1], page = await open(size, args[at + 2] ?? 'de', scale), dir = join(RAW, `proof-${form}`), n = ONE || 260; mkdirSync(out, { recursive: true }); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    await page.addStyleTag({ content: '*, *::before, *::after { transition-duration: 0s !important; transition-delay: 0s !important; }' });
    for (let i = 0; i < n; i++) {
      await page.evaluate(async (k) => { const s = document.getElementById('soul'); scrollTo({ top: s.offsetTop + (s.offsetHeight - innerHeight) * k, behavior: 'instant' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); creature.show(false); creature.step(1 / 18, true); }, i / (n - 1));
      await page.screenshot({ path: join(dir, `${two(i, 4)}.jpg`), type: 'jpeg', quality: 92 });
    }
    await page.close(); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '18', '-i', join(dir, '%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, `morph-${form}.mp4`)]);
    execFileSync('python3', ['-c', `
import sys
from PIL import Image
src, out, n, cols, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
ims = [Image.open(f'{src}/{round(i / 9 * (n - 1)):04d}.jpg') for i in range(10)]; h = round(ims[0].height * w / ims[0].width); rows = -(-10 // cols); sheet = Image.new('RGB', (cols * w, rows * h))
for i, im in enumerate(ims): sheet.paste(im.resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
sheet.save(out, quality=90)
`, dir, join(out, `morph-${form}.jpg`), String(n), form === 'phone' ? '5' : '4', form === 'phone' ? '390' : '640'], { stdio: 'inherit' }); console.log('proof', form);
  }
} finally { await browser.close(); await server.close(); }
