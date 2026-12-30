// The website without a browser: every page in both languages, made the same way as for the build.

import { facts, moved } from '../scripts/site/plugin.js';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { issue } from '../site/extras/issue.js';
import { PEOPLES } from '../src/sim/data/peoples.js';
import { WIDTHS } from '../src/key/scene.js';
import { BRAND } from '../src/brand.js';
import { LANDS, landName } from '../site/pages/chart.js';
import { LANGS, MOVED, ROUTES, link, other, pagesOf, up } from '../site/routes.js';
import { PICTURES, mail } from '../site/html.js';
import { LANG_KEY, PAGES, play, render, GROUND, render404 } from '../site/shell.js';
import common from '../site/text/common.js';
import { SHOTS as HOME } from '../site/home/shots.js';
import { COUNT } from '../site/home/reel.js';
import { SHOTS as REST } from '../site/shots.js';
import { recognise, SIGNS } from '../src/game/signs.js';
import { FIGURES, MAPS, SCENES, SCREENS, SHEETS, SPLASH, STAGED } from '../site/pictures.js';

const SHOTS = [...HOME, ...REST];
/** Not in the repository: npm run site:papers makes them, before every publication */
const MADE = /^extras\/((cover|label|leaflet)-(de|en)\.pdf|press-kit\.zip)$/;
const ROOT = fileURLToPath(new URL('..', import.meta.url)), LEGAL = { name: 'A <b>', address: ['Street 1', 'Town'], email: 'a@example.org' }, FULL = { site: 'https://example.org/god', rooms: 'wss://example.org', legal: LEGAL };
const all = (has) => pagesOf(has).filter((id) => id !== 'play').flatMap((id) => LANGS.map((lang) => [id, lang, render(id, lang, has)])), attr = (html, name) => [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map((m) => m[1]);
/** Folder that an address leads to, seen from a page */
const lands = (id, lang, href) => new URL(href, `https://x.test/base/${ROUTES[id][lang]}`).pathname.replace('/base/', '');

describe('website', () => {
  it('has German words for every German page: de/ is the home page alone, and the old addresses send on', () => {
    for (const [id, r] of Object.entries(ROUTES)) if (id !== 'home') { expect(r.de, id).not.toMatch(/^de\//); expect(r.de.split('/')[0], id).not.toBe(r.en.split('/')[0]); }
    expect(MOVED['de/handbuch/']).toEqual(['guide', 'de']); expect(MOVED['de/komplettloesung/der-strand/']).toEqual(['walk-beach', 'de']); expect(MOVED['de/extras/']).toEqual(['extras', 'de']); expect(MOVED['de/blog/']).toEqual(['blog', 'de']); expect(MOVED['de/blog/spiele-wie-black-and-white-2/']).toEqual(['alternatives', 'de']);
  });
  it('has every route and every text in both languages', () => {
    const folders = Object.values(ROUTES).flatMap((r) => LANGS.map((l) => r[l]));
    expect(new Set(folders).size).toBe(folders.length); for (const f of folders) expect(f).toMatch(/^([a-z0-9-]+\/)*$/);
    for (const texts of [common, ...Object.values(PAGES).map((p) => p.text)]) expect(Object.keys(texts.de).sort()).toEqual(Object.keys(texts.en).sort());
    expect(Object.keys(PAGES).sort()).toEqual(Object.keys(ROUTES).filter((id) => id !== 'play').sort());
    expect([up(''), up('de/'), up('de/x/')]).toEqual(['./', '../', '../../']); expect(link('creatures', 'home', 'de', 'en')).toBe('../');
  });
  it('shows each selectable people in the world and the handbook', () => {
    for (const lang of LANGS) {
      const world = render('world', lang, FULL), guide = render('guide-buildings', lang, FULL);
      for (const folk of PEOPLES) {
        expect(world).toContain(`/folk-${folk}-`);
        expect(guide).toContain(`/heft-villa-${folk === 'lindra' ? 'good' : folk}-`);
      }
    }
  });
  it('uses the game’s name for the village square on the website and in the printed guide', () => {
    const pages = all(FULL);
    for (const lang of LANGS) pages.push(['issue', lang, issue(lang, { logo: '', fonts: '' })]);
    for (const [id, lang, html] of pages) {
      const copy = html.replaceAll(/&shy;|\u00ad/g, '');
      expect(copy, id + ' ' + lang).not.toMatch(/(?:stadt|dorf)zentrum|(?:town|village) cent(?:re|er)/i);
      if (id === 'guide-buildings' || id === 'issue') expect(copy).toContain(lang === 'de' ? 'Dorfplatz' : 'Village square');
    }
  });
  it.each([['bare', {}], ['full', FULL]])('leads somewhere with every link (%s)', (_, has) => {
    const folders = new Set(pagesOf(has).flatMap((id) => LANGS.map((l) => ROUTES[id][l])));
    for (const [id, lang, html] of all(has)) for (const href of [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((m) => m[1])) {
      if (html.includes(`<a class="out" rel="noopener" href="${href}">`)) { expect(href).toMatch(/^https:/); continue; }
      if (html.includes(`href="${href}" download=`)) { const file = lands(id, lang, href); if (!MADE.test(file)) expect(existsSync(`${ROOT}/public/${file}`), href).toBe(true); continue; }
      if (html.includes(`href="${href}" data-trailer`)) { expect(existsSync(`${ROOT}/raw/trailer/${lands(id, lang, href).replace('site/', '')}`), href).toBe(true); continue; }
      if (href.startsWith('#')) expect(html, `${id} ${lang} ${href}`).toContain(`id="${href.slice(1)}"`); else expect(folders, `${id} ${lang} ${href}`).toContain(lands(id, lang, href));
    }
  });
  it('takes name and address from the environment only', () => {
    const env = { LEGAL_NAME: 'A', LEGAL_ADDRESS: 'Street 1 | Town', LEGAL_EMAIL: 'a@example.org' };
    expect(facts({}).legal).toBeNull(); expect(facts({ LEGAL_NAME: ' ' }).legal).toBeNull(); expect(facts(env).legal.address).toEqual(['Street 1', 'Town']);
    expect(() => facts({ LEGAL_NAME: 'A' })).toThrow('LEGAL_ADDRESS');
    expect(render('privacy', 'de', FULL)).toContain('Impressum');
  });
  it('shows the e-mail address to people, not to machines that collect them', () => {
    const html = render('legal', 'de', FULL), bare = html.replaceAll(/<[^>]*>/g, '').replaceAll('&#64;', '@').replaceAll('&#46;', '.'); expect(html).not.toMatch(/mailto|a@example|@example\.org/); expect(bare).not.toContain('a@example.org');
    const seen = mail('a.b@ex.org').replaceAll(/<i class="x"[^>]*>[^<]*<\/i>/g, '').replaceAll(/<[^>]*>/g, '').replaceAll('&#64;', '@').replaceAll('&#46;', '.'); expect(seen).toBe('a.b@ex.org');
    const code = /data-m="(\w+)"/.exec(html)[1]; expect(new TextDecoder().decode(Uint8Array.from(code.match(/../g).reverse(), (h) => parseInt(h, 16) ^ 23))).toBe('a@example.org');
  });
  it('says on every page that AI has helped', () => { for (const [id, lang, html] of all({})) expect(html, `${id} ${lang}`).toContain(common[lang]['foot.ai']); });
  it('offers playing together and the legal notice with the page on privacy only when there is something behind them', () => {
    const bare = all({}).map((p) => p[2]).join(''), full = all(FULL).map((p) => p[2]).join('');
    for (const l of LANGS) for (const id of ['together', 'privacy', 'legal']) { expect(bare).not.toContain(`${ROUTES[id][l]}"`); expect(full).toContain(`${ROUTES[id][l]}"`); }
    expect(render('privacy', 'de', { legal: LEGAL })).not.toContain('180'); expect(render('privacy', 'de', FULL)).toContain('180'); expect(render('legal', 'en', FULL)).toContain('A &lt;b>');
  });
  it('pairs the languages and keeps the page when switching', () => {
    for (const [id, lang, html] of all(FULL)) {
      for (const l of LANGS) expect(html).toContain(`<link rel="alternate" hreflang="${l}" href="https://example.org/god/${ROUTES[id][l]}">`);
      expect(html).toContain(`<link rel="canonical" href="https://example.org/god/${ROUTES[id][lang]}">`); expect(html).toContain(`<html lang="${lang}"`);
      const to = /<a class="lang" href="([^"]*)"/.exec(html)[1]; expect(lands(id, lang, to)).toBe(ROUTES[id][other(lang)]);
    }
  });
  it('asks no other host for anything', () => {
    for (const [id, lang, html] of all({})) expect([...html.replaceAll(/<a class="out"[^>]*>/g, '').matchAll(/(?:src|href|srcset|content)="[^"]*\/\/[^"]*"/g)].map((m) => m[0]), `${id} ${lang}`).toEqual([]);
    const css = readFileSync(`${ROOT}/site/site.css`, 'utf8').replaceAll('http://www.w3.org/2000/svg', '') + ['site/main.js', 'site/home/home.js', 'site/base.css', 'site/bar.js', 'site/home/home.css', 'site/home/soul.js', 'site/deck/deck.css', 'site/deck/deck.js'].map((f) => readFileSync(`${ROOT}/${f}`, 'utf8')).join(''); expect(css).not.toMatch(/https?:/);
  });
  it('has headings in order, one h1, alt texts, and pictures that exist', () => {
    for (const [id, lang, html] of all(FULL)) {
      const levels = [...html.matchAll(/<h([1-6])[ >]/g)].map((m) => +m[1]), where = `${id} ${lang}`; expect(levels.filter((l) => l === 1), where).toHaveLength(1); levels.reduce((a, b) => { expect(b - a, `${where} h${a} h${b}`).toBeLessThanOrEqual(1); return b; });
      for (const [img] of html.matchAll(/<img [^>]*>/g)) { expect(img, where).toMatch(/ alt="/); expect(img).toMatch(/ width="\d+" height="\d+"/); }
      for (const set of [...attr(html, 'srcset'), ...attr(html, 'imagesrcset')]) for (const part of set.split(', ')) expect(existsSync(`${ROOT}/public/${lands(id, lang, part.split(' ')[0])}`), part).toBe(true);
      expect(html).not.toMatch(/undefined|NaN|\[object|\{name\}/); expect(/<meta name="description" content="([^"]*)"/.exec(html)[1].length, where).toBeLessThan(200);
    }
  });
  it('makes all its pictures from the list', () => {
    const made = [...SHEETS.flatMap((s) => s.one ? [s.name] : Object.keys(s.pair).map((k) => `${s.name}-${k}`)), ...FIGURES.flatMap((f) => (f.frames ? f.frames.map((_, i) => `${f.name}-${i}`) : [f.name])), ...SCREENS.map((s) => s.name), ...SHOTS.filter((s) => !s.film || s.melt).map((s) => s.name), ...[...SCENES, ...STAGED, ...SPLASH, ...MAPS].flatMap((s) => s.sides.map((k) => [s.name, k.side].filter(Boolean).join('-')))];
    expect(Object.keys(PICTURES).sort()).toEqual(made.sort());
  });
  it('ships each listed image size and the WebP fallback for every web picture', () => {
    const paper = new Set([...STAGED, ...SCENES].filter((s) => s.paper).flatMap((s) => s.sides.map(({ side }) => s.name + (side ? '-' + side : ''))));
    const missing = [];
    for (const [name, { widths, thin }] of Object.entries(PICTURES)) {
      const check = (width, ext) => {
        const file = name + '-' + width + '.' + ext;
        if (!existsSync(ROOT + '/public/site/' + file)) missing.push(file);
      };
      for (const w of widths) check(w, 'avif');
      if (!paper.has(name)) for (const w of thin ? [thin] : widths) check(w, 'webp');
    }
    expect(missing).toEqual([]);
  });
  it('poses a moment for every staged picture, and none for nothing', () => {
    const posesOf = (file) => [...readFileSync(`${ROOT}/site/studio/${file}.js`, 'utf8').matchAll(/^ {2}'?([a-z-]+)'?\(k?\) \{/gm)].map((m) => m[1]), views = posesOf('views');
    for (const land of new Set(STAGED.map((s) => s.land))) {
      const all = STAGED.filter((s) => s.land === land).map((s) => s.stage), own = posesOf(land);
      expect(own.sort()).toEqual(all.filter((s) => !views.includes(s)).sort()); expect(new Set(all).size).toBe(all.length);
    }
    for (const v of views) expect(STAGED.some((s) => s.stage === v), v).toBe(true);
  });
  it('shows all four portraits and the same five creatures at every age and alignment', () => {
    for (const lang of LANGS) {
      const section = /<section [^>]*id="gods"[^>]*>([^]*?)<\/section>/.exec(render('home', lang, FULL))[1];
      expect([...section.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1])).toEqual(['Hromm', 'Ioshi', 'Tezca', 'Nara']);
      expect(section).toContain(lang === 'de' ? 'Ich sagte nicht, wann.' : 'I didn’t say when.');
      for (const id of ['hromm', 'ioshi', 'tezca', 'nara']) expect(section).toContain(`god-${id}-good-`);
    }
    for (const name of ['p-cubs', 'p-five', 'p-spoiled', 'cubs', 'giants', 'spoiled']) for (const suffix of ['', '-tall']) {
      const shot = SHOTS.find((s) => s.name === name + suffix);
      expect(shot.beasts.map((b) => b.kind), shot.name).toEqual(['lion', 'deer', 'panda', 'penguin', 'ape']);
    }
  });
  it('has a picture of the creature for every step between evil and good, for devices without WebGL', () => {
    for (const form of ['', 'tall-']) for (let i = 0; i < COUNT; i++) expect(existsSync(`${ROOT}/public/site/take/${form}${String(i).padStart(2, '0')}.webp`), `${form}${i}`).toBe(true);
    const html = render('home', 'de', FULL); expect([...html.matchAll(/data-soul="([^"]*)"/g)].map((m) => +m[1])).toEqual([1, 0.5, 0]); // the wicked sky fades in over the good one
  });
  it('is light: the first view of the home page on a phone stays far below 700 kB, and the creature comes later', () => {
    const html = render('home', 'de', FULL), size = (f) => statSync(`${ROOT}/public/${f}`).size, eager = [...html.matchAll(/<img (?![^>]*loading="lazy")[^>]*src="([^"]*)"/g)].map((m) => m[1]);
    expect(eager.map((s) => s.replace(/^.*(brand|site)\//, ''))).toEqual(['logo.svg', 'p-hero-1920.webp']); expect(html).not.toMatch(/<video(?![^>]*preload="none")/);
    const first = size('site/p-hero-3840.avif') + size('brand/logo.svg') + ['besley', 'figtree'].reduce((n, f) => n + size(`fonts/${f}-latin-wght-normal.woff2`), 0) + Buffer.byteLength(html); expect(first).toBeLessThan(700_000);
    const js = readFileSync(`${ROOT}/site/home/home.js`, 'utf8'); expect(js.match(/^import [^\n]*/gm)).toEqual(["import './home.css';", "import '../bar.js';", "import { along, lengthen, put } from '../deck/deck.js';"]); expect(js).toContain("import('./soul.js')");
  });
  it('fills a monitor of 32 inches: every picture of a deck has 3840 points', () => {
    for (const id of ['home', 'creatures', 'world']) { const deck = /<div class="deck">[^]*?\n<\/div>/.exec(render(id, 'de', FULL))[0], shots = [...deck.matchAll(/<div class="shot[^>]*><picture>[^]*?<\/picture>/g)].map((m) => m[0]); expect(shots.length, id).toBeGreaterThanOrEqual(id === 'world' ? 6 : 8); for (const s of shots) expect(s, id).toMatch(/3840w/); }
  });
  it('turns the pages with less motion as well: only what glides asks for it, never whether there are pages', () => {
    const css = readFileSync(`${ROOT}/site/deck/deck.css`, 'utf8'), js = readFileSync(`${ROOT}/site/deck/deck.js`, 'utf8'); expect(css).toMatch(/\.page \{[^}]*height: 100svh/); expect(css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)')).match(/^[^@]*@media[^{]*\{[^]*?\n\}/)[0]).not.toMatch(/height|position/); expect(js).toContain("if (calm.matches) { scrollTo({ top: y, behavior: 'instant' }); return; }");
  });
  it('gives nothing away: no name of a land on the home page or in the world, and the sights of the world tell no story', () => {
    for (const lang of LANGS) for (const id of ['home', 'world']) { const main = /<main[^]*<\/main>/.exec(render(id, lang, FULL))[0].replaceAll(/<[^>]*>/g, ' '); for (const land of LANDS.filter((l) => !['beach', 'lindra', 'fjell'].includes(l))) expect(main, `${id} ${lang}`).not.toContain(landName(land, lang)); }
  });
  it('leaves a page at every old address that sends on', () => { for (const [folder, [id, lang]] of Object.entries(MOVED)) { const to = /url=([^"]*)"/.exec(moved(folder))[1]; expect(new URL(to, `https://x.test/${folder}`).pathname).toBe(`/${ROUTES[id][lang]}`); expect(Object.values(ROUTES).flatMap((r) => [r.en, r.de])).not.toContain(folder); } });
  it('is light on the other pages too: the first view on a phone stays below 600 kB, films and miracles come later', () => {
    const size = (f) => statSync(`${ROOT}/public/${f}`).size, fonts = ['besley', 'figtree'].reduce((n, f) => n + size(`fonts/${f}-latin-wght-normal.woff2`), 0);
    for (const [id, lang, html] of all(FULL)) if (id !== 'home') {
      const eager = [...html.matchAll(/<picture[^>]*>(?:(?!<\/picture>)[^])*?fetchpriority="high"[^]*?<\/picture>/g)].map((m) => m[0]); expect(eager.length, id).toBeLessThanOrEqual(1);
      // three pixels per point on 390 points of an upright window
      const first = eager.map((p) => /type="image\/avif" srcset="([^"]*)"/.exec(p)[1].split(', ').map((s) => s.split(' ')).map(([f, w]) => [lands(id, lang, f), parseInt(w)])).map((l) => (l.find(([, w]) => w >= 1170) ?? l.at(-1))[0]).reduce((n, f) => n + size(f), 0);
      expect(first + fonts + size('brand/logo.svg') + Buffer.byteLength(html), `${id} ${lang}`).toBeLessThan(600_000);
    }
  });
  it('has nothing left of the line between good and evil, and one gold button in every first view at most', () => {
    const files = readdirSync(`${ROOT}/site`, { recursive: true }).filter((f) => /\.(js|css|md|html)$/.test(f)).map((f) => [f, readFileSync(`${ROOT}/site/${f}`, 'utf8')]); expect(files.length).toBeGreaterThan(40);
    for (const [f, s] of files) expect(s, f).not.toMatch(/--seam|class="two|pull\(.*seam|--mood/);
    for (const [id, lang, html] of all(FULL)) { const first = html.slice(html.indexOf('<main'), html.indexOf('</section>')); expect(first.match(/class="play"/g)?.length ?? 0, `${id} ${lang}`).toBeLessThanOrEqual(1); expect(html, id).toMatch(/<a class="play/); }
  });
  it('shows every sign of the miracles as the game understands it', () => {
    const html = render('how', 'de', {}); for (const [key, s] of Object.entries(SIGNS)) { expect(html).toContain(`data-sign="${key}"`); expect(recognise(s.points.map((p) => ({ x: p.x * s.aspect * 200, y: p.y * 200 })))?.key).toBe(key); }
  });
  it('knows the old addresses of the game, also that of the editor', () => {
    for (const q of ['?land=beach', '?a=1&lang=de', '?room=abc', '?editor=1']) { const went = []; vm.runInNewContext(/<script>([^]*?)<\/script>/.exec(render('home', 'en', {}))[1], { URL, location: { search: q, hash: '', replace: (to) => went.push(to) } , document: { referrer: '', documentElement: { classList: { add() {} }, style: { setProperty() {} } } }, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null }, navigator: { language: 'en' } }); expect(went[0], q).toMatch(/play\/\?/); }
  });
  it('sends to the language of the visitor once, and never in a circle', () => {
    const step = (lang, { chosen = null, browser = 'de-DE', from = '', id = 'home', search = '?a=1' } = {}) => {
      const html = id === 'play' ? play('%HEAD%', lang) : render(id, lang, {}), script = /<script>([^]*?)<\/script>/.exec(html)[1], went = [], root = { classList: { add() {} }, style: { setProperty() {} } };
      vm.runInNewContext(script, { URL, localStorage: { getItem: (k) => (k === LANG_KEY ? chosen : null) }, sessionStorage: { getItem: () => null }, navigator: { language: browser }, document: { referrer: from, documentElement: root }, location: { origin: 'https://x.test', search, hash: '', replace: (to) => went.push(to) } }); return went;
    };
    expect(step('en')).toEqual(['./de/?a=1']); expect(step('en', { browser: 'fr' })).toEqual([]); expect(step('en', { chosen: 'en' })).toEqual([]); expect(step('en', { chosen: 'de', browser: 'en' })).toEqual(['./de/?a=1']);
    expect(step('en', { from: 'https://x.test/de/' })).toEqual([]); expect(step('en', { from: 'https://other.test/' })).toEqual(['./de/?a=1']); for (const chosen of [null, 'en', 'de']) expect(step('de', { chosen, browser: 'en' })).toEqual([]);
    // the game: the address decides, an invitation goes to the language of the guest, ?lang= wins
    expect(step('en', { id: 'play' })).toEqual(['../spielen/?a=1']); expect(step('en', { id: 'play', search: '?lang=en' })).toEqual([]); expect(step('de', { id: 'play', browser: 'en' })).toEqual([]);
    expect(step('de', { id: 'play', browser: 'en', search: '?room=AB' })).toEqual(['../play/?room=AB']); expect(step('en', { id: 'play', search: '?room=AB' })).toEqual(['../spielen/?room=AB']); expect(step('en', { id: 'play', from: 'https://x.test/play/' })).toEqual([]);
    // the game once lay at the root
    expect(step('en', { search: '?land=beach', browser: 'en' })).toEqual(['./play/?land=beach']); expect(step('en', { search: '?room=AB' })).toEqual(['./spielen/?room=AB']); expect(step('en', { search: '?room=AB', browser: 'en' })).toEqual(['./play/?room=AB']); expect(step('en', { search: '?lang=en&room=AB' })).toEqual(['./play/?lang=en&room=AB']);
  });
  it('is readable in light and in dark, with one set of colours for both, and gold only on the main button', () => {
    const css = readFileSync(`${ROOT}/site/base.css`, 'utf8'), own = ['site.css', 'home/home.css', 'deck/deck.css'].map((f) => readFileSync(`${ROOT}/site/${f}`, 'utf8')).join(''), set = (from) => { const at = css.indexOf(from); expect(at, from).toBeGreaterThan(0); return Object.fromEntries([...css.slice(at, css.indexOf('}', at)).matchAll(/--([\w-]+): (#[0-9a-f]{6})\b/g)].map((m) => [m[1], m[2]])); };
    const light = set('--ground: #'), dark = set('@media (prefers-color-scheme: dark) { :root {'), fixed = set('--ink: #');
    const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    for (const [name, c] of Object.entries({ light, dark })) for (const [word, on] of [['text', 'ground'], ['text', 'mist'], ['text', 'plate'], ['muted', 'ground'], ['muted', 'mist']]) expect(ratio(c[word], c[on]), `${name}: ${word} on ${on}`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(fixed.ink, fixed.gold)).toBeGreaterThanOrEqual(4.5); expect(ratio(fixed.cream, fixed.night)).toBeGreaterThanOrEqual(4.5); expect(GROUND).toEqual({ light: light.ground, dark: dark.ground });
    expect([...css.matchAll(/([^{}]*)\{[^{}]*background(?:-color)?: var\(--gold\)/g)].map((m) => m[1].trim().split('\n').pop())).toEqual(['.play']); expect(own).not.toMatch(/background(?:-color)?: var\(--gold\)/);
    // no brown, no orange: every colour of a surface is neutral, cool or the gold (what the drawn sheep and seeds need is inside pictures)
    for (const hex of new Set((css + own).replace(/url\("data:[^"]*"\)/g, '').match(/#[0-9a-f]{6}\b/g))) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); if (hex !== fixed.gold) expect(r - b, hex).toBeLessThan(26); }
  });
  it('is flat: no shadow, no gloss and no frame on anything that is pressed', () => {
    const rules = ['base.css', 'site.css', 'home/home.css', 'guide/book.css'].flatMap((f) => [...readFileSync(`${ROOT}/site/${f}`, 'utf8').replaceAll(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [f, m[1].trim(), m[2]])); expect(rules.length).toBeGreaterThan(500);
    for (const [f, on, how] of rules) {
      expect(how, `${f}: ${on}`).not.toMatch(/text-shadow|drop-shadow/);
      if (!/^\.spot|\.legend/.test(on)) expect(how, `${f}: ${on}`).not.toMatch(/box-shadow/); // the ring of a number on a map
      if (/\.play|\.plate|\.load|button|kbd/.test(on) && !how.includes('border: 2px solid;') /* forced colours only */) expect(how, `${f}: ${on}`).not.toMatch(/border(-(top|bottom|left|right|width|color))?: (?!0)|gradient/);
    }
  });
  it('does not make the way longer because the window is larger', () => {
    const css = ['site.css', 'home/home.css', 'deck/deck.css'].map((f) => readFileSync(`${ROOT}/site/${f}`, 'utf8')).join(''); 
    for (const [, on, high] of css.matchAll(/([^{}]*)\{(?:[^{}]*[\s;])?height: ([^;}]*)/g)) if (!on.includes(':not(.moves)')) /* there everything stands one below the other */ for (const [, n] of high.matchAll(/(\d+)[sl]?vh/g)) expect(Number(n), high).toBeLessThanOrEqual(on.trim().endsWith('.page.long') ? 220 : 100); // the long page stands still meanwhile, and the wheel counts notches there, not points
    expect(render('home', 'de', FULL).match(/class="pin"/g)).toHaveLength(1); expect(readFileSync(`${ROOT}/site/deck/deck.js`, 'utf8')).toMatch(/NOTCHES = 4;/);
  });
  it('moves something while the game is loaded, and only in ways the browser goes on with while the page is busy', () => {
    const css = readFileSync(`${ROOT}/src/key/rise.css`, 'utf8'), html = play(readFileSync(`${ROOT}/site/play.html`, 'utf8'), 'de'); expect(html).toContain('class="isle"'); expect(html).toContain('@keyframes rise-up'); expect(html).not.toContain('%RISE');
    const steps = [...css.matchAll(/(?:from|to) \{([^}]*)\}/g)].map((m) => m[1]); expect(steps.length).toBeGreaterThan(4); for (const s of steps) expect(s).toMatch(/^ transform: [^;]*; $/);
  });
  it('has the picture of the start screen in enough points for a large monitor', () => {
    for (const [form, list] of Object.entries(WIDTHS)) for (const w of list) expect(existsSync(`${ROOT}/public/brand/key/shore-${form}-${w}.avif`), `${form} ${w}`).toBe(true); expect(Math.max(...WIDTHS.wide)).toBe(3840);
  });
  it('tells the browser both colours of the page and brings its own two fonts', () => {
    const html = render('home', 'de', FULL); for (const c of Object.values(GROUND)) expect(html).toContain(`<meta name="theme-color" content="${c}" media=`);
    const fonts = [...html.matchAll(/rel="preload" href="[./]*(fonts\/[\w-]+\.woff2)"/g)].map((m) => m[1]); expect(fonts).toHaveLength(2); for (const f of fonts) expect(existsSync(`${ROOT}/public/${f}`), f).toBe(true); expect(fonts.reduce((s, f) => s + statSync(`${ROOT}/public/${f}`).size, 0)).toBeLessThan(60_000);
  });
  it('knows a page for lost visitors in both languages', () => { const html = render404({ site: 'https://example.org/god' }); expect(html).toContain('href="/god/"'); expect(html).toContain(`href="/god/${ROUTES.home.de}"`); expect(html).toContain('lang="de"'); expect(html).toContain(BRAND.name); });

  it('has a picture for sharing on every page', () => {
    for (const id of Object.keys(PAGES)) for (const lang of LANGS) { const [, file] = render(id, lang, { ...FULL, site: 'https://example.org/' }).match(/og:image" content="https:\/\/example\.org\/([^"]+)"/); expect(existsSync(new URL(`../public/${file}`, import.meta.url)), `${id} ${file}`).toBe(true); }
  });
});
