// Frame of every page: head, header, footer. render() → the whole document as a string; the bundler then puts in styles and scripts.

import { readFileSync } from 'node:fs';
import { BRAND } from '../src/brand.js';
import { RISE } from '../src/key/rise.js';
import { ROUTES, LANGS, link, other, pagesOf, up } from './routes.js';
import { esc } from './html.js';
import common from './text/common.js';
import home from './pages/home.js';
import creatures from './pages/creatures.js';
import world from './pages/world.js';
import how from './pages/how.js';
import together from './pages/together.js';
import privacy from './pages/privacy.js';
import legal from './pages/legal.js';
import extras from './pages/extras.js';
import press from './pages/press.js';
import blog from './pages/blog.js';
import { POSTS } from './blog/posts.js';
import { postHead } from './blog/article.js';
import { BOOKS, CHAPTERS, searchFile } from './guide/chapters.js';
import { entries } from './guide/parts.js';
import { BOOK_PAGES } from './guide/pages.js';
import words from './guide/words.js';

/** Pages with a painted head picture have their own picture for sharing */
const HEADERS = JSON.parse(readFileSync(new URL('./heads.json', import.meta.url), 'utf8'));
/** The same for chapters of the special issue: the picture that opens them */
const BOOK_CARDS = JSON.parse(readFileSync(new URL('./guide/cards.json', import.meta.url), 'utf8'));
/** Ground of the pages, the same as --ground in base.css: for the frame of the browser and for the page of the lost */
export const GROUND = { light: '#fbf9f3', dark: '#14161b' };
/** Chapters of the special issue share one script and one look */
const BOOK = Object.fromEntries(Object.entries(BOOK_PAGES).map(([id, page]) => [id, { ...page, entry: '/site/guide/book.js', cls: 'p-book', ...(CHAPTERS[id].n ? { under: CHAPTERS[id].book } : {}) }]));
export const PAGES = { home, creatures, world, how, together, extras, press, blog, ...Object.fromEntries(POSTS.map((p) => [p.id, p.page])), ...BOOK, privacy, legal };
/** What a page may bring: text, body(c), and if it needs them head(c), entry (its own script instead of main.js), cls (more classes for <body>), under (the entry of the head it belongs to).
    The home page has its own script and looks, the others share one */
export const entry = (id) => PAGES[id].entry ?? '/site/main.js';
/** Head and foot, in this order. Whatever has no address in routes.js, or does not belong to this build, is left out by itself */
const NAV = ['creatures', 'world', 'how', 'guide', 'walkthrough', 'together'], FOOT = ['blog', 'extras', 'press', 'privacy', 'legal'];
/** What the search of a book reads, by file */
export const searches = (has = {}) => Object.fromEntries(Object.keys(BOOKS).flatMap((book) => LANGS.map((lang) => [searchFile(book, lang), JSON.stringify(pagesOf(has).filter((id) => CHAPTERS[id]?.book === book && CHAPTERS[id].n).flatMap((id) => entries(render(id, lang, has), ROUTES[id][lang], words[lang].chapters[id] ?? PAGES[id].text[lang].h)))])));

/** The key under which game and website remember the chosen language */
export const LANG_KEY = `${BRAND.storage}.lang`;
/**
 * Before anything is drawn: which language does the visitor want? The address decides, with two exceptions: the first page and the game go to the
 * German address for those who chose German or have a German browser, and an invitation to a room goes to the language of whoever opens it.
 * Whoever comes from another page of ours has chosen already, so this never runs in a circle. ?lang= always wins in the game.
 */
const step = (id, lang) => {
  const to = JSON.stringify(link(id, id, lang, other(lang))), want = lang === 'en' ? "w==='de'" : "w!=='de'&&/[?&]room=/.test(q)";
  if (id !== 'play' && (id !== 'home' || lang === 'de')) return '';
  return `try{var c=localStorage.getItem(${JSON.stringify(LANG_KEY)}),r=document.referrer,q=location.search,w=(c||navigator.language||'').slice(0,2);if(${id === 'play' ? '!/[?&]lang=/.test(q)&&' : ''}!(r&&new URL(r).origin===location.origin)&&${want})location.replace(${to}+q+location.hash)}catch(e){}`;
};
/** Addresses of the game from the time when it lay at the root of the site, with a land, a language, a room or the editor. The language is chosen here: the page of the game sees that we come from this one and stays as it is */
const old = (id, lang) => {
  if (id !== 'home') return '';
  const to = (l) => JSON.stringify(link(id, 'play', lang, l)), chosen = `(function(){try{return (localStorage.getItem(${JSON.stringify(LANG_KEY)})||navigator.language||'').slice(0,2)==='de'}catch(e){return ${lang === 'de'}}})()`;
  return `if(/[?&](land|lang|room|editor)=/.test(location.search))location.replace((/[?&]lang=/.test(location.search)||${chosen}===${lang === 'de'}?${to(lang)}:${to(other(lang))})+location.search+location.hash);else `;
};
const early = (id, lang) => `<script>${old(id, lang)}${step(id, lang)}${id === 'play' ? '' : "document.documentElement.classList.add('js')"}</script>`;
const pairs = (id, site) => (lang) => LANGS.map((l) => `<link vite-ignore rel="alternate" hreflang="${l}" href="${site ?? up(ROUTES[id][lang])}${ROUTES[id][l]}">`).join('\n');
const RISE_CSS = readFileSync(new URL('../src/key/rise.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\/\n?/g, '').trim();
/** Page of the game: site/play.html with its language, the way to the root of the site and the description for links to it */
export function play(html, lang, has = {}) {
  const site = has.site?.replace(/\/*$/, '/'), root = up(ROUTES.play[lang]), text = { ...common[lang], ...home.text[lang] }.description;
  return html.replaceAll('%LANG%', lang).replaceAll('%ROOT%', root).replace('%RISE%', RISE).replace('%RISE_CSS%', RISE_CSS).replace('%HEAD%', `${early('play', lang)}\n${pairs('play', site)(lang)}\n<meta name="description" content="${esc(text)}">\n<meta property="og:title" content="${esc(BRAND.name)}">\n<meta property="og:description" content="${esc(text)}">\n<meta property="og:image" content="${site ?? root}site/card-${lang}.jpg">`);
}

/** Head of every page: logo, ways, language, on small screens in a menu, and the button once the first view has gone (site/bar.js) */
function head({ id, lang, root, to, t, name }, links) {
  const l = other(lang), tongue = `<a class="lang" href="${to(id, l)}" hreflang="${l}" lang="${l}" data-lang="${l}">${common[l].language}</a>`;
  return `<header class="bar"><a class="mark" href="${to('home')}" aria-label="${esc(t('nav.home'))}"><img src="${root}brand/logo.svg" width="1192" height="770" alt="${esc(name)}"></a>
<nav class="ways" aria-label="${t('nav')}"><ul>${links}</ul></nav>${tongue}
<details class="more"><summary>${t('menu')}</summary><ul>${links}<li>${tongue}</li></ul></details>
<a class="play small" href="${to('play')}">${t('play')}</a></header>`;
}

/** @param {string} id @param {'en'|'de'} lang @param {{ site?: string, rooms?: any, legal?: any }} [has] site: address the pages will have, for search engines */
export function render(id, lang, has = {}) {
  const page = PAGES[id], post = POSTS.find((p) => p.id === id), text = { ...common[lang], ...page.text[lang] }, folder = ROUTES[id][lang], root = up(folder), pages = pagesOf(has);
  const to = (p, l = lang) => link(id, p, lang, l), t = (k, v = {}) => { if (!(k in text)) throw new Error(`text ${k} (${lang}) is missing on ${id}`); return text[k].replace(/\{(\w+)\}/g, (m, n) => (n === 'name' ? BRAND.name : v[n] ?? m)); };
  const ctx = { id, lang, root, to, t, has, pages, name: BRAND.name }, title = t('title'), site = has.site?.replace(/\/*$/, '/'), far = (l) => `${site ?? root}${ROUTES[id][l]}`, card = `${site ?? root}site/card-${id in HEADERS || id in BOOK_CARDS ? id : lang}.jpg`;
  const links = (list, tag, end = '') => list.filter((p) => pages.includes(p)).map((p) => `<${tag}><a href="${to(p)}"${p === id ? ' aria-current="page"' : p === page.under ? ' aria-current="true"' : ''}>${esc(common[lang][`nav.${p}${end}`] ?? common[lang][`nav.${p}`])}</a></${tag}>`).join('');
  return `<!doctype html>
<html lang="${lang}" data-page="${id}" data-root="${root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(t('description'))}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="${GROUND.light}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${GROUND.dark}" media="(prefers-color-scheme: dark)">
${early(id, lang)}
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${far(l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${far('en')}">
${site ? `<link rel="canonical" href="${far(lang)}">\n<meta property="og:url" content="${far(lang)}">` : ''}
<meta property="og:type" content="${post ? 'article' : 'website'}">${post ? `\n<meta property="article:published_time" content="${post.date}">` : ''}
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(t('description'))}">
<meta property="og:locale" content="${lang === 'de' ? 'de_DE' : 'en_GB'}">
<meta property="og:image" content="${card}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(id in BOOK_CARDS ? words[lang].card : t(id in HEADERS ? `card.${id}` : 'card.alt'))}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}brand/icon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="${root}brand/favicon.svg" sizes="any" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}brand/apple-touch-icon.png">
${['besley', 'figtree'].map((f) => `<link vite-ignore rel="preload" href="${root}fonts/${f}-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
${page.head?.(ctx) ?? ''}${post ? postHead(ctx, post) : ''}
<script type="module" src="${entry(id)}"></script>
</head>
<body class="p-${id}${page.cls ? ` ${page.cls}` : ''}">
<a class="skip" href="#main">${t('skip')}</a>
${head(ctx, links(NAV, 'li', '.top'))}
<main id="main">
${page.body(ctx)}
</main>
<footer class="foot">
<div><img src="${root}brand/lion.svg" width="64" height="64" alt="" loading="lazy"><p>${t('foot')} ${t('foot.ai')}</p></div>
<ul>${links(NAV, 'li')}${links(FOOT, 'li')}</ul>
</footer>
</body>
</html>
`;
}

/** Nobody lives here: the open sea out of the game, the same words in both languages. Nobody knows from which folder it is shown, so links start at the root of the site */
export function render404(has = {}) {
  const base = has.site ? new URL(has.site).pathname.replace(/\/*$/, '/') : '/', say = (l, h) => `<div lang="${l}"><${h}>${common[l]['404.h']}</${h}><p>${common[l]['404.p']} <a href="${base}${ROUTES.home[l]}">${common[l]['404.a']}</a></p></div>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(BRAND.name)}: 404</title>
<style>@font-face{font-family:Besley;src:url(${base}fonts/besley-latin-wght-normal.woff2) format('woff2');font-weight:400 900}@font-face{font-family:Figtree;src:url(${base}fonts/figtree-latin-wght-normal.woff2) format('woff2');font-weight:300 900}
*{box-sizing:border-box;margin:0}body{min-height:100vh;background:#9fc3df;color:#1d1f24;font:500 clamp(1.05rem,1.4vw,1.35rem)/1.5 Figtree,'Trebuchet MS',sans-serif;overflow-x:hidden}picture img{position:fixed;inset:0;width:100%;height:116%;object-fit:cover;z-index:-1}
main{padding:clamp(28px,5vw,80px);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:36px 6vw}h1,h2{font:780 clamp(2rem,4.8vw,6rem)/.98 Besley,Georgia,serif;letter-spacing:-.03em;margin:0 0 .4em}p{max-width:26em}a{color:inherit;font-weight:700;text-underline-offset:.2em;display:block;width:fit-content;padding:10px 0}img.mark{height:74px;width:auto;margin:clamp(18px,2vw,30px) clamp(28px,5vw,80px) 0;display:block}@media(max-aspect-ratio:4/5){picture img{height:150%}main{padding-top:18px;gap:18px}body{font-size:1rem}h1,h2{margin-bottom:.25em}}</style>
</head>
<body>
<picture><source media="(max-aspect-ratio: 4/5)" srcset="${base}site/lost-tall-1080.webp"><img src="${base}site/lost-1920.webp" alt=""></picture>
<img class="mark" src="${base}brand/logo.svg" width="1192" height="770" alt="${esc(BRAND.name)}">
<main>${say('en', 'h1')}${say('de', 'h2')}</main>
</body>
</html>
`;
}
