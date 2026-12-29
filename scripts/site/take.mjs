// The creature between evil (00) and good as pictures, out of the living page itself: node scripts/site/take.mjs writes public/site/take/*.webp, for devices without WebGL.
// Every picture is drawn one after the other, so it is right however slow the machine is. Needs Playwright and Python with Pillow.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { COUNT } from '../../site/home/reel.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = process.env.SITE_RAW || join(ROOT, 'shots/site'), two = (i) => String(i).padStart(2, '0');
const server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(tmpdir(), 'site-take-vite'), server: { port: Number(process.env.SITE_PORT) || 4193, strictPort: false, watch: null, hmr: false, fs: { strict: false } } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** The page with the creature standing still until it is asked for the next picture */
async function open(size, lang, scale = 1) {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale, colorScheme: 'light', reducedMotion: 'reduce' }); page.setDefaultTimeout(600_000); page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto(`${server.resolvedUrls.local[0]}${lang === 'de' ? 'de/' : ''}`); await page.evaluate(() => { const s = document.getElementById('soul'); scrollTo({ top: s.offsetTop + 10, behavior: 'instant' }); });
  await page.waitForFunction(() => window.creature && [...document.querySelectorAll('.soul-ground img')].every((i) => i.complete && i.naturalWidth)); await page.evaluate(async () => { await document.fonts.ready; window.requestAnimationFrame = () => 0; /* the page would go on by itself */ window.creature.show(false); }); return page;
}
try {
  await Promise.all([['', [960, 540]], ['tall-', [540, 960]]].map(async ([form, size]) => {
    const page = await open(size, 'en', 1.5), dir = join(RAW, `take-${form}raw`); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    await page.addStyleTag({ content: '.bar, .dots, .say, .skip, #soul::after { display: none !important; }' });
    for (let i = 0; i < COUNT; i++) { await page.evaluate(([v, n]) => { creature.set(v); for (let j = 0; j < n; j++) creature.step(0.25); }, [i / (COUNT - 1), i ? 2 : 10]); if (!i) await page.screenshot(); /* the first one still waits for the sky */ await page.screenshot({ path: join(dir, `${two(i)}.jpg`), type: 'jpeg', quality: 95 }); }
    await page.close(); console.log('take', form || 'wide', COUNT);
    execFileSync('python3', ['-c', `
import sys
from pathlib import Path
from PIL import Image
src, out, form, count = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], int(sys.argv[4])
(out / 'take').mkdir(exist_ok=True)
size = (720, 1280) if form else (1440, 810)
for i in range(count): Image.open(src / f'{i:02d}.jpg').resize(size, Image.LANCZOS).save(out / f'take/{form}{i:02d}.webp', quality=66, method=6)
`, dir, join(ROOT, 'public/site'), form, String(COUNT)], { stdio: 'inherit' });
  }));
} finally { await browser.close(); await server.close(); }
