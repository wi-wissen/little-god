// The pieces of the special issue, for the handbook (site/guide/) and the walkthrough (site/walkthrough/). All return markup as a string, `c` is the context of the page
// (shell.js). A piece never knows which chapter it stands in. How each one looks and when to use it: site/README.md, "The special issue".

import { esc, pic, PICTURES } from '../html.js';
import { DICTS } from '../texts.js';
import { BOOKS, CHAPTERS, searchFile } from './chapters.js';
import words from './words.js';

/** Words of the frame itself */
const w = (c, k, v = {}) => { const s = words[c.lang][k]; if (s === undefined) throw new Error(`words of the issue: ${k} (${c.lang})`); return s.replace(/\{(\w+)\}/g, (_, n) => (n === 'name' ? c.name : v[n])); };
/** A text of the game itself, so that both use the same words. Without the soft hyphens, which only narrow keys of the game need */
export const game = (c, key) => { const s = DICTS[c.lang][key]; if (s === undefined) throw new Error(`text of the game ${key} (${c.lang})`); return s.replaceAll('\u00ad', ''); };
/** The same with the places where a long word may break, for headings */
export const soft = (c, key) => { game(c, key); return DICTS[c.lang][key].replaceAll('\u00ad', '&shy;'); };
/** 20.000 or 20,000; as each language writes it */
export const num = (c, n, digits = 0) => new Intl.NumberFormat(c.lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: digits }).format(n);
/** Ticks of the simulation as minutes and seconds: 1:20 */
export const time = (ticks) => `${Math.floor(ticks / 600)}:${String(Math.round((ticks % 600) / 10)).padStart(2, '0')}`;
/** Address of a heading: "Statue der Fruchtbarkeit" → statue-der-fruchtbarkeit */
export const slug = (s) => s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue').replaceAll('ß', 'ss').replaceAll(/<[^>]*>|&\w+;/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The same inside a sentence: 1 Minute 20, 2 Minuten */
export const spoken = (c, ticks) => { const s = Math.round(ticks / 10), m = Math.floor(s / 60), r = s % 60, de = c.lang === 'de'; return [m ? `${m} ${de ? (m === 1 ? 'Minute' : 'Minuten') : m === 1 ? 'minute' : 'minutes'}` : '', r ? (m ? String(r) : `${r} ${de ? 'Sekunden' : 'seconds'}`) : ''].filter(Boolean).join(' '); };

// ---------- headings. They get an address, so the list beside the text and the search find them
export const h2 = (title, lead = '') => `<h2 id="${slug(title)}">${title}</h2>${lead && `<p class="lead">${lead}</p>`}`;
export const h3 = (title, id = slug(title)) => `<h3 id="${id}">${title}</h3>`;

// ---------- pictures
const kind = (c, real) => `<span class="src">${c.t(real ? 'real' : 'drawn')}</span>`;
/** One picture with a caption that says something. cls: `wide` over all columns; `sizes`: how wide it is shown */
export const photo = (c, name, alt, caption, { cls = '', real = true, sizes = '(max-width: 900px) 100vw, 700px' } = {}) => `<figure class="shot ${cls}">${pic(c.root, name, { alt, sizes })}<figcaption>${caption} ${kind(c, real)}</figcaption></figure>`;
/** The same thing under a good and an evil god, side by side: `name`-good and `name`-evil */
export const pair = (c, name, alt, caption = '', { cls = '', sizes = '(max-width: 900px) 50vw, 470px' } = {}) => `<figure class="duo ${cls}"><div>${['good', 'evil'].map((side) => `<div class="${side}">${pic(c.root, `${name}-${side}`, { alt: `${alt}, ${w(c, side)}`, sizes })}<span class="side-of" aria-hidden="true">${w(c, side)}</span></div>`).join('')}</div>${caption && `<figcaption>${caption} ${kind(c, true)}</figcaption>`}</figure>`;
/** The same thing cut down the middle, left good and right evil. For things seen from the same place. twice: each half shows the middle of its picture, so slender things stand there twice and whole */
export const cut = (c, name, alt, { sizes = '(max-width: 620px) 100vw, 340px', twice = false } = {}) => `<div class="cut${twice ? ' twice' : ''}">${['good', 'evil'].map((side) => pic(c.root, `${name}-${side}`, { cls: side, alt: side === 'good' ? `${alt}, ${w(c, 'cut')}` : '', sizes })).join('')}</div>`;
/** One picture where a cut one would stand */
export const photoOf = (c, name, alt, sizes = '(max-width: 620px) 100vw, 340px') => `<div class="cut one">${pic(c.root, name, { alt, sizes })}</div>`;
/** A row of pictures to compare: [picture, title, words][] */
export const strip = (c, list, caption = '') => `<figure class="strip wide" style="--n:${list.length}"><div>${list.map(([name, title, text = '']) => `<div>${pic(c.root, name, { alt: title, sizes: '(max-width: 620px) 50vw, 300px' })}<b>${title}</b>${text && `<span>${text}</span>`}</div>`).join('')}</div>${caption && `<figcaption>${caption} ${kind(c, true)}</figcaption>`}</figure>`;
/**
 * A map from above with numbers on it, and what each number means below. No writing in the picture itself.
 * @param {any} c @param {string} name picture @param {string} alt @param {{ x: number, y: number, h: string, p: string, side?: 'good'|'evil' }[]} marks x, y in percent of the picture; to: { x, y } the place itself when the number lies beside it, a line leads there
 */
export const map = (c, name, alt, marks, caption = '') => `<figure class="map wide"><div class="roll" role="region" tabindex="0" aria-label="${esc(alt)}"><div class="plan">${pic(c.root, name, { alt, sizes: '(max-width: 900px) 100vw, 1000px' })}${marks.some((m) => m.to) ? `<svg class="leads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${marks.filter((m) => m.to).map((m) => `<path d="M${m.x} ${m.y}L${m.to.x} ${m.to.y}"/>`).join('')}</svg>` : ''}${marks.map((m, i) => `<span class="spot ${m.side ?? ''}" style="left:${m.x}%;top:${m.y}%" aria-hidden="true">${i + 1}</span>`).join('')}</div></div><ol class="legend">${marks.map((m) => `<li class="${m.side ?? ''}"><b>${m.h}</b> ${m.p}</li>`).join('')}</ol>${caption && `<figcaption>${caption} ${kind(c, true)}</figcaption>`}</figure>`;

// ---------- boxes
/** What matters, first thing under the title: [figure or word, what it is][] */
export const glance = (c, list, title = w(c, 'glance')) => `<section class="glance wide" aria-label="${esc(title)}"><p class="box-h">${title}</p><dl>${list.map(([n, what]) => `<div><dt>${what}</dt><dd${String(n).length > 7 && !/\d [A-Za-z][^\d]+$/.test(n) ? ' class="long"' : ''}>${String(n).replace(/(?<=\d) (?=[A-Za-z])([^\d]+)$/, ' <small>$1</small>')}</dd></div>`).join('')}</dl></section>`;
/** Steps to follow: [what to do, why][] or plain strings. In a step: <span class="why"> the reason, <span class="on"> a number of the map */
export const steps = (list) => `<ol class="todo">${list.map((s) => (Array.isArray(s) ? `<li><b>${s[0]}</b> ${s[1]}</li>` : `<li>${s}</li>`)).join('')}</ol>`;
const box = (cls, label, html) => `<aside class="note ${cls}"><p class="box-h">${label}</p>${html.startsWith('<') ? html : `<p>${html}</p>`}</aside>`;
export const tip = (c, html) => box('tip', w(c, 'tip'), html);
export const mistake = (c, html) => box('mistake', w(c, 'mistake'), html);
/** A story to one side: longer than a tip, with a title of its own */
export const aside = (title, html) => box('extra', title, html);
/** Text on the left, a box beside it; on small screens one after the other */
export const beside = (html, note) => `<div class="beside wide"><div>${html}</div>${note}</div>`;
/** Two ways to do it. good, evil: { h, p, pic?, alt? } */
export const sides = (c, good, evil) => `<div class="paths wide">${[['good', good], ['evil', evil]].map(([side, s]) => `<section class="${side}">${s.pic ? pic(c.root, s.pic, { alt: s.alt ?? '', sizes: '(max-width: 900px) 100vw, 500px' }) : ''}<div><p class="box-h">${w(c, side)}</p><h3>${s.h}</h3>${s.p.startsWith('<') ? s.p : `<p>${s.p}</p>`}</div></section>`).join('')}</div>`;
/** Closed until somebody wants to know. Open when printed (book.js) */
export const spoiler = (c, title, html) => `<details class="spoiler"><summary><span class="box-h">${w(c, 'spoiler')}</span>${title}</summary><div>${html.startsWith('<') ? html : `<p>${html}</p>`}</div></details>`;
export const pull = (text) => `<p class="pull" aria-hidden="true">${text}</p>`;
/**
 * @param {any} c @param {string} name for screen readers @param {(string | { h: string, num?: boolean })[]} head @param {(string | { v: number, s: string })[][]} rows first cell names the row; { v, s }: value to sort by, how it is shown
 * @param {{ sort?: boolean, find?: string, long?: boolean }} [o] sort: columns can be sorted; find: a field above it filters the rows, this is its label; long: many rows, on a phone they roll sideways instead of becoming cards
 */
export function table(c, name, head, rows, { sort = false, find = '', long = false } = {}) {
  const cols = head.map((h) => (typeof h === 'string' ? { h, num: false } : h)), cell = (x) => (x && typeof x === 'object' ? x : { s: x ?? '' });
  const only = !cols.some((k) => k.num); // nothing but words: on a phone they stand below each other
  return `<div class="data wide${long ? ' long' : ''}${only ? ' words' : ''}${only && cols.length === 2 ? ' pairs' : ''}"${sort ? ' data-sort' : ''}>${find && `<label class="find"><span>${find}</span><input type="search" autocomplete="off"></label>`}<div class="roll" role="region" tabindex="0" aria-label="${esc(name)}"><table><caption class="sr">${name}</caption><thead><tr>${cols.map(({ h, num: n }) => `<th scope="col"${n ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${cell(first).s}</th>${rest.map((x, i) => { const { v, s } = cell(x), k = cols[i + 1]; return `<td data-of="${esc(k.h.replace(/<[^>]*>/g, ''))}"${v === undefined ? '' : ` data-v="${v}"`}${k.num ? ' class="n"' : ''}>${s}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}
/** Small facts under a name: [label, value][]; empty values are left out */
export const facts = (list) => `<dl class="facts">${list.filter(([, v]) => v !== '' && v !== undefined).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

// ---------- the page around it
const title = (c, id) => words[c.lang].chapters[id] ?? c.t('h');
const shown = (c, ch) => ch.ready && c.pages.includes(ch.id);
const row = (c, ch) => `${ch.n ? `<i>${ch.n}</i>` : ''}<span>${title(c, ch.id)}</span>`;
/** Every chapter of a book; what is not there yet stands without a link */
export const contents = (c, book) => `<ol class="chapters">${BOOKS[book].chapters.filter((ch) => (ch.n || c.id !== book) && (!ch.needs || c.has[ch.needs])).map((ch) => `<li>${shown(c, ch) ? `<a href="${c.to(ch.id)}"${ch.id === c.id ? ' aria-current="page"' : ''}>${row(c, ch)}</a>` : `<span class="soon">${row(c, ch)}</span>`}</li>`).join('')}</ol>`;

/**
 * A whole chapter: picture, number, title, opening words, list of the chapters beside the text, back and forth.
 * Texts of the page: title, description, h, intro. top: one strong picture (`x`, or `x-good` of a pair) and what it shows; jump: [address, words] of what most people come for, a link right below the title
 */
export function chapter(c, html, { top, alt, caption = '', jump = null }) {
  const me = CHAPTERS[c.id], all = BOOKS[me.book].chapters.filter((ch) => shown(c, ch)), i = all.indexOf(me), heads = [...html.matchAll(/<h2 id="([^"]+)">([^]*?)<\/h2>/g)];
  const turn = (ch, way) => (ch ? `<a class="${way}" href="${c.to(ch.id)}"><span>${w(c, way)}</span><b>${title(c, ch.id)}</b></a>` : '<span></span>');
  return `<article class="book${me.n ? '' : ' front'}" data-book="${me.book}" data-search="${c.root}${searchFile(me.book, c.lang)}" data-words="${esc(JSON.stringify(Object.fromEntries(['none'].map((k) => [k, w(c, k)]))))}">
<header class="cover">
<figure class="opening">${pic(c.root, PICTURES[top] ? top : `${top}-good`, { alt, sizes: '100vw', eager: true })}</figure>
<div class="heading"><p class="folio${me.n > 9 ? ' ten' : ''}" aria-hidden="true">${me.n || ''}</p><div>${me.n ? `<p class="running"><a href="${c.to(me.book)}">${w(c, `book.${me.book}`)}</a></p>` : ''}<h1>${c.t('h')}</h1><p class="intro">${c.t('intro')}</p>${caption && `<p class="cap">${caption} ${kind(c, true)}</p>`}${jump ? `<p class="jump"><a href="#${jump[0]}">${jump[1]}</a></p>` : ''}</div></div>
</header>
<div class="spread">
<nav class="rail" aria-label="${esc(w(c, 'contents'))}"><details open><summary>${w(c, 'contents')}</summary><div class="rail-in"><form class="seek" role="search" hidden><label><span class="sr">${w(c, `seek.${me.book}`)}</span><input type="search" placeholder="${esc(w(c, 'seek'))}" autocomplete="off"></label><div class="found" role="status"></div></form>
${me.n ? `${heads.length ? `<p class="box-h">${w(c, 'here')}</p><ol class="here${heads.every(([, , h]) => h.length === 1) ? ' tiny' : ''}">${heads.map(([, id, h]) => `<li><a href="#${id}">${h}</a></li>`).join('')}</ol>` : ''}<p class="box-h">${w(c, 'all')}</p>${contents(c, me.book)}` : ''}</div></details></nav>
<div class="flow">
${html}
</div>
</div>
<nav class="turn" aria-label="${esc(w(c, 'turn'))}">${turn(all[i - 1], 'back')}${turn(all[i + 1], 'next')}</nav>
</article>`;
}

/** What the search reads: every heading with an address, and the words below it. From the finished page, so nothing has to be written twice */
export function entries(html, page, name) {
  const flow = html.slice(html.indexOf('<div class="flow">'), html.indexOf('<nav class="turn"')), plain = (s) => s.replace(/<(figcaption|dt|span class="src")[^]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ').replaceAll('&shy;', '').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
  const parts = flow.split(/(?=<h[23] id=")/); if (!parts[0].startsWith('<h')) parts[0] = `<h2 id="">${name}</h2>${parts[0]}`;
  return parts.map((p) => { const [all, id, h] = /^<h[23] id="([^"]*)">([^]*?)<\/h[23]>/.exec(p); return { u: page + (id && `#${id}`), c: name, h: plain(h), t: plain(p.slice(all.length)).slice(0, 600) }; }).filter((e) => e.h && (e.t || e.u.includes('#')));
}
export { PICTURES };
