// node scripts/site/extras.mjs [cover|press|thumbs|issue]: draws what the page "Extras" offers and writes it to public/extras. The wallpapers come first: node scripts/site/home.mjs evening-wide … (site/shots.js). Needs Playwright, Python with Pillow, pdftoppm.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { PRINTS } from '../../site/pictures.js';
import { LANGS } from '../../site/routes.js';
import { cover, SIZE } from '../../site/extras/cover.js';
import { label, leaflet } from '../../site/extras/leaflet.js';
import { BLEED, issue, PAGE } from '../../site/extras/issue.js';
import { lost, settle } from '../../site/extras/issue-pages.js';
import { press } from '../../site/extras/press.js';
import { zipSync } from 'fflate';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), OUT = join(ROOT, 'public/extras'), RAW = join(ROOT, 'shots/extras'), url = (p) => pathToFileURL(join(ROOT, p)).href;
for (const d of [OUT, RAW]) mkdirSync(d, { recursive: true });
/** The wallpapers are the pictures of the case as well */
const wall = (name, form = 'wide') => url(`public/extras/${name}-${form}.jpg`);
const font = (family, file) => `@font-face{font-family:'${family}';font-weight:300 900;src:url(${url(`public/fonts/${file}-latin-wght-normal.woff2`)})}`, AUTHOR = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).author;
const COMMON = { logo: url('public/brand/logo.svg'), fonts: font('Besley', 'besley') + font('Figtree', 'figtree') };
const browser = await chromium.launch();
/** Writes public/extras/<name>-<language>.pdf in both languages */
async function print(name, html) {
  for (const lang of LANGS) {
    const file = join(RAW, `${name}-${lang}.html`), p = await browser.newPage(); writeFileSync(file, html(lang)); await p.goto(pathToFileURL(file).href); await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: join(OUT, `${name}-${lang}.pdf`), preferCSSPageSize: true, printBackground: true }); await p.close(); console.log(`${name}-${lang}`);
  }
}

/** One picture of w × h pixels from HTML. @returns address of the file */
async function draw(name, w, h, html, dir = RAW, quality = 92) {
  const p = await browser.newPage({ viewport: { width: w, height: h } }), file = join(dir, `${name}.jpg`), page = join(RAW, `${name}.html`);
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>*{margin:0}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background:#1d1f24}body>*{position:absolute}</style>${html}`);
  await p.goto(pathToFileURL(page).href); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await p.screenshot({ path: file, type: 'jpeg', quality }); await p.close(); return pathToFileURL(file).href;
}
const layer = (src, x, y, w, more = '') => `<img src="${src}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;${more}">`;

async function makeCover() {
  const [W, H] = SIZE.cut, B = SIZE.bleed, w = 1440, h = Math.round((H + 2 * B) * (w / ((W - SIZE.spine) / 2 + B)));
  const front = await draw('front', w, h, layer(wall('evening', 'tall'), 0, -(3120 - h) * 0.42, w)), iw = Math.round((2160 * (W + 2 * B)) / (H + 2 * B)), inside = await draw('inside', iw, 2160, layer(wall('five'), -Math.round((3840 - iw) / 2), 0, 3840)), back = await draw('back', 1440, 900, layer(wall('sea'), -480, 0, 1920));
  const shot = (n) => draw(`shot-${n}`, 720, 540, layer(url(`public/site/${n}-1920.webp`), -120, 0, 960));
  const f = { ...COMMON, front, inside, back, lion: url('public/brand/lion.svg'), shots: await Promise.all(['do-lift', 'do-rain', 'do-wonder'].map(shot)), row: await draw('row', 1600, 520, layer(url('public/site/cubs-1920.webp'), -80, -440, 1760)), author: AUTHOR };
  await print('cover', (l) => cover(l, f));
  // the discs, both with room for the name above the hole
  const disc = await draw('disc', 1430, 1430, layer(wall('sea'), -556, 0, 2542)), disc2 = await draw('disc2', 1430, 1430, layer(wall('wonder'), -760, 0, 2542)), g = { ...COMMON, front, disc, disc2 };
  await print('label', (l) => label(l, g)); await print('leaflet', (l) => leaflet(l, g));
}
/** Everything a magazine needs in one file: logos, pictures, facts */
async function makePress() {
  const files = {}, jpg = async (name, w, h, html) => { await draw(`press-${name}`, w, h, html, RAW, 90); files[`pictures/${name}.jpg`] = readFileSync(join(RAW, `press-${name}.jpg`)); };
  for (const n of ['do-lift', 'do-rain', 'do-city', 'do-overgrowth', 'sail-blossom', 'sail-black', 'pose-deer', 'night']) await jpg(n, 1920, 1080, `<img src="${url(`public/site/${n}-1920.webp`)}" style="width:1920px;height:1080px;object-fit:cover">`);
  for (const n of ['evening', 'five', 'sea', 'wonder']) files[`pictures/${n}.jpg`] = readFileSync(join(OUT, `${n}-wide.jpg`));
  for (const n of ['logo', 'logo-light', 'logo-mono', 'lion']) {
    const p = await browser.newPage({ viewport: { width: 2000, height: 2000 } }); const svg = readFileSync(join(ROOT, `public/brand/${n}.svg`), 'utf8'); await p.setContent(`<style>*{margin:0}svg{width:2000px;height:auto;display:block}</style>${svg}`);
    files[`logos/${n}.png`] = await p.locator('svg').first().screenshot({ omitBackground: true }); files[`logos/${n}.svg`] = Buffer.from(svg); await p.close();
  }
  for (const lang of LANGS) files[`${lang === 'de' ? 'eckdaten' : 'facts'}-${lang}.txt`] = Buffer.from(press(lang));
  writeFileSync(join(OUT, 'press-kit.zip'), zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, new Uint8Array(v)])), { level: 6, mtime: new Date('2026-12-26T12:00:00Z') })); console.log('press-kit');
}
/** Small pictures of all that for the page; the three printed sides of the case are cut out of the cover */
async function makeThumbs() {
  for (const lang of LANGS) execFileSync('pdftoppm', ['-r', '150', '-png', '-singlefile', '-f', '1', join(OUT, `cover-${lang}.pdf`), join(RAW, `case-${lang}`)]);
  execFileSync('python3', ['-c', `import sys,json
from PIL import Image
out,raw,cut,page,spine=sys.argv[1],sys.argv[2],*json.loads(sys.argv[3]); sizes={}
def save(n,im,w):
    im=im.convert('RGB').resize((w,round(im.height*w/im.width)),Image.LANCZOS); im.save(f'{out}/thumb-{n}.webp',quality=82); sizes[n]=im.size
for lang in ('de','en'):
    im=Image.open(f'{raw}/case-{lang}.png'); k=im.width/page[0]; x=(page[0]-cut[0])/2; y=(page[1]-cut[1])/2; side=(cut[0]-spine)/2
    for n,a,b,w in (('back',0,side,760),('spine',side,side+spine,83),('front',side+spine,cut[0],760)): save(f'{n}-{lang}',im.crop((round((x+a)*k),round(y*k),round((x+b)*k),round((y+cut[1])*k))),w)
for n in ('evening','five','sea','wonder'): save(f'{n}-wide',Image.open(f'{out}/{n}-wide.jpg'),1300)
json.dump(sizes,open(f'{out}/thumbs.json','w'))`, OUT, RAW, JSON.stringify([SIZE.cut, SIZE.page, SIZE.spine])]);
}
/** The special issue on paper (site/extras/issue.js). Only when asked for by name: it is made anew for an edition, not for every change */
async function makeIssue() { for (const lang of LANGS.filter((l) => !args.some((a) => a === '--de' || a === '--en') || args.includes(`--${l}`))) { await paper(lang, 'read', 0, 150); if (!args.includes('--read')) await paper(lang, 'print', BLEED, 300); } }
/** @param {'de'|'en'} lang @param {string} use read: A4, title alone and then two pages beside each other; print: with 3 mm beyond the edge @param {number} bleed @param {number} dpi */
async function paper(lang, use, bleed, dpi) {
  const dir = join(RAW, `issue-${lang}-${use}`), out = join(RAW, `issue-${lang}-${use}.pdf`), file = join(dir, `issue-${lang}.html`), py = (code, ...a) => execFileSync('python3', ['-c', code, ...a], { encoding: 'utf8', maxBuffer: 1e8 }); mkdirSync(dir, { recursive: true });
  const known = JSON.parse(readFileSync(join(ROOT, 'public/site/pictures.json'), 'utf8')), better = (n) => join(ROOT, `site/extras/paper/views/${n.slice(5)}.avif`), source = (n) => (n.startsWith('site/') ? (existsSync(better(n)) ? better(n) : null) ?? join(ROOT, 'public', `${n}-${known[n.slice(5)].widths.at(-1)}.avif`) : n.startsWith('paper/') ? join(ROOT, 'site/extras', n) : join(ROOT, 'public', n));
  const prints = PRINTS().map((s) => s.file).filter((n) => existsSync(join(ROOT, `site/extras/paper/${n}.jpg`))); if (prints.length < PRINTS().length) console.log(`large pictures: ${prints.length} of ${PRINTS().length}, the website's stand in; npm run site:pictures 'print-*' draws them`);
  writeFileSync(file, issue(lang, { ...COMMON, prints }, bleed));
  const p = await browser.newPage(); p.setDefaultTimeout(600_000); await p.emulateMedia({ media: 'print' }); await p.goto(pathToFileURL(file).href); await p.evaluate(() => document.fonts.ready); const book = await p.evaluate(settle); writeFileSync(join(dir, 'pages.json'), JSON.stringify(book)); console.log(`${book.pages} pages, empty: ${book.spare.join(', ') || 'none'}`, book.chapters);
  // every picture in the size it has on the page, as JPEG, which the PDF takes over as it is
  const wanted = await p.evaluate(() => [...document.querySelectorAll('img[data-pic]')].map((i) => { const w = i.offsetWidth, h = i.offsetHeight, d = i.dataset; return { pic: d.pic, w: w / 96 * 25.4, h: h / 96 * 25.4, x: Number(d.x ?? 0.5), y: Number(d.y ?? 0.5), zoom: Number(d.zoom ?? 1) }; }));
  const names = wanted.map((q) => `${[q.pic.replaceAll('/', '-').replace('.jpg', ''), q.w.toFixed(1), q.h.toFixed(1), q.x, q.y, q.zoom].join('_')}.jpg`), list = join(dir, 'pictures.json');
  writeFileSync(list, JSON.stringify(Object.fromEntries(wanted.map((q, i) => [names[i], [source(q.pic), q.w / 25.4 * dpi, q.h / 25.4 * dpi, q.x, q.y, q.zoom]]))));
  console.log(py(`import sys,json,os
from PIL import Image
for name,(src,w,h,x,y,zoom) in json.load(open(sys.argv[2])).items():
    if os.path.exists(sys.argv[1]+'/'+name) and os.path.getmtime(sys.argv[1]+'/'+name)>os.path.getmtime(src): continue
    im=Image.open(src).convert('RGB'); k=min(im.width/w,im.height/h)/zoom; a,b=min(w*k,im.width),min(h*k,im.height); l,t=(im.width-a)*x,(im.height-b)*y
    if ${dpi}*k<150: print(f'{name}: only {round(${dpi}*k)} dpi')
    im.resize((round(w*min(1,k)),round(h*min(1,k))),Image.LANCZOS,(l,t,l+a,t+b)).save(sys.argv[1]+'/'+name,quality=84,subsampling=0)`, dir, list).trim());
  await p.evaluate(async (all) => { const imgs = [...document.querySelectorAll('img[data-pic]')]; imgs.forEach((i, n) => { i.src = all[n]; }); await Promise.all(imgs.map((i) => i.decode())); }, names);
  const off = await p.evaluate(lost);
  if (off.length) throw new Error(`does not fit the page:\n${off.join('\n')}`);
  await p.pdf({ path: out, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
  await p.close();
  py(`import sys
from pypdf import PdfWriter
from pypdf.generic import RectangleObject
out,b,w,h=sys.argv[1],*[float(x)*72/25.4 for x in sys.argv[2:]]; pdf=PdfWriter(clone_from=out)
if b:
    for p in pdf.pages: p.trimbox=RectangleObject([b,b,b+w,b+h]); p.bleedbox=p.mediabox
else: pdf.page_layout='/TwoPageRight'
pdf.write(out)`, out, String(bleed), ...PAGE.map(String)); console.log(out);
}
const JOBS = { cover: makeCover, press: makePress, thumbs: makeThumbs, issue: makeIssue }, args = process.argv.slice(2), wanted = args.filter((a) => !a.startsWith('--'));
try { for (const [n, job] of Object.entries(JOBS)) if (wanted.length ? wanted.includes(n) : n !== 'issue') await job(); } finally { await browser.close(); }
