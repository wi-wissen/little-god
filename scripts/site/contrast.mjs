// node scripts/site/contrast.mjs [de|en] [page …]: how well the words of the pages can be read where they are hardest to read. Every page is walked through in steps of half a window; at every
// stop the words are taken away and what lies behind each line is measured in squares of 4 pixels against the colour of the words. Asked for: 4.5, large type 3 (WCAG AA).
// Ends with 1 if a place falls short. Words that are just coming or going (less than 3/4 opaque) are left out: they are whole at another stop. VIEW=phone: only one size of window.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { ROUTES } from '../../site/routes.js';

const [lang = 'de', ...wanted] = process.argv.slice(2), port = Number(process.env.SITE_PORT) || 4196, root = fileURLToPath(new URL('../../', import.meta.url)), pages = wanted.length ? wanted : Object.keys(ROUTES).filter((id) => id !== 'play' && !ROUTES[id].needs);
const VIEWS = [['32 inches', { width: 2560, height: 1300 }], ['desktop', { width: 1440, height: 900 }], ['laptop', { width: 1280, height: 720 }], ['tablet', { width: 1000, height: 760 }], ['phone', { width: 390, height: 844 }], ['small phone', { width: 320, height: 640 }]].filter(([n]) => !process.env.VIEW || process.env.VIEW === n);

/** In the page: every line of words in sight with its colour */
const words = () => {
  const list = [], bar = document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0, walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.data.trim() || n.parentElement.closest('.sr, script, .skip')) continue; if (!n.parentElement.checkVisibility()) continue; // folded away
    let see = 1; for (let e = n.parentElement; e; e = e.parentElement) { const s = getComputedStyle(e); see *= s.visibility === 'hidden' ? 0 : Number(s.opacity); } if (see < 0.75) continue;
    const s = getComputedStyle(n.parentElement), size = parseFloat(s.fontSize), range = document.createRange(), home = n.parentElement.closest('.view, section, header, footer, article, main'); range.selectNodeContents(n); let box = null; for (let e = n.parentElement; e && e !== document.body; e = e.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(e).overflowY)) { box = e.getBoundingClientRect(); break; } // rolled out of sight in a list of its own
    for (const r of range.getClientRects()) {
      const x = Math.max(0, r.left), y = Math.max(0, r.top + r.height * 0.12), w = Math.min(innerWidth, r.right) - x, h = Math.min(innerHeight, r.bottom - r.height * 0.12) - y; if (w < 6 || h < 6 || (box && (r.top < box.top - 1 || r.bottom > box.bottom + 1))) continue;  if (!home.matches('.bar') && y < bar) continue; // slides away under the head
      const top = document.elementFromPoint(x + w / 2, y + h / 2); if (!top || !(home.contains(top) || top.contains(home))) continue; list.push({ text: n.data.trim().slice(0, 40), x, y, w, h, colour: s.color.match(/[\d.]+/g).slice(0, 3).map(Number), see, large: size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) });
    }
  }
  return list;
};
/** In an empty page: the worst square behind each line */
const measure = async ({ shot, list }) => {
  const im = new Image(); im.src = `data:image/png;base64,${shot}`; await im.decode(); const c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = (a) => 0.2126 * lin(a[0]) + 0.7152 * lin(a[1]) + 0.0722 * lin(a[2]);
  return list.map((l) => {
    const w = Math.ceil(l.w), h = Math.ceil(l.h), d = g.getImageData(Math.floor(l.x), Math.floor(l.y), w, h).data; let least = 99, at = null;
    for (let y = 0; y + 4 <= h; y += 4) for (let x = 0; x + 4 <= w; x += 4) {
      const m = [0, 0, 0]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) m[k] += d[((y + j) * w + x + i) * 4 + k] / 16;
      const a = lum(m), b = lum(l.colour.map((v, k) => v * l.see + m[k] * (1 - l.see))), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < least) { least = r; at = [Math.round(l.x + x), Math.round(l.y + y), m.map(Math.round).join()]; }
    }
    return { ...l, least, at };
  });
};

const server = await createServer({ root, logLevel: 'error', cacheDir: join(tmpdir(), 'site-contrast-vite'), server: { port, strictPort: true, watch: null, hmr: false } }); await server.listen();
const browser = await chromium.launch(); let short = 0;
try {
  for (const [name, viewport] of VIEWS) {
    const phone = viewport.width < 700, page = await browser.newPage({ viewport, isMobile: phone, hasTouch: phone }), scale = await browser.newPage(), found = new Map(); page.setDefaultTimeout(120_000);
    for (const id of pages) {
      await page.goto(`http://localhost:${port}/${ROUTES[id][lang]}`); await page.waitForTimeout(1500); await page.evaluate(() => { const s = document.createElement('style'); s.id = 'bare'; s.media = 'not all'; s.textContent = '*, ::before, ::after { -webkit-text-fill-color: transparent !important; }'; document.head.append(s); });
      const high = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < high; y += viewport.height / 2) {
        await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y); await page.waitForTimeout(1300);
        const list = await page.evaluate(words); await page.evaluate(() => { document.getElementById('bare').media = 'all'; }); await page.waitForTimeout(60); const shot = (await page.screenshot()).toString('base64'); await page.evaluate(() => { document.getElementById('bare').media = 'not all'; });
        for (const l of await scale.evaluate(measure, { shot, list })) { const k = `${id} ${l.text}`; if (!(found.get(k)?.least <= l.least)) found.set(k, { ...l, stop: `${id}@${Math.round(y)}` }); }
      }
    }
    const all = [...found.values()].sort((a, b) => a.least / (a.large ? 3 : 4.5) - b.least / (b.large ? 3 : 4.5)), bad = all.filter((l) => l.least < (l.large ? 3 : 4.5)); short += bad.length;
    console.log(`${name} ${lang}: ${all.length} pieces of text, ${bad.length} short`); for (const l of all.slice(0, Math.max(6, bad.length))) console.log(`  ${l.least.toFixed(2)} of ${l.large ? 3 : 4.5}  ${l.stop}  "${l.text}"  at ${l.at}`);
    await page.close(); await scale.close();
  }
} finally { await browser.close(); await server.close(); }
process.exitCode = short ? 1 : 0;
