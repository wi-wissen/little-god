// Frame of a post: head, date, text, way back.
import { esc, pic } from '../html.js';
import { ROUTES } from '../routes.js';
import { POSTS } from './posts.js';
import { drawn } from '../pages/parts.js';

/** Keeps the name of a game and its number on one line */
export const whole = (s) => s.replace(/(\S) (\d+)(?=\D|$)/g, '$1\u00a0$2');
export const day = (date, lang) => `<time datetime="${date}">${new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date))}</time>`;
export const table = (head, rows) => `<div class="compare" role="region" tabindex="0" aria-label="${esc(head.filter(Boolean).join(' / '))}"><table><thead><tr>${head.map((h) => (h ? `<th scope="col">${esc(h)}</th>` : '<td></td>')).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${esc(first)}</th>${rest.map((x, i) => `<td data-of="${esc(head[i + 1])}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/** A picture out of the game with a line below it */
export const shot = (c, name, words) => `<figure>${pic(c.root, name, { alt: words.replaceAll('{name}', c.name), sizes: '(max-width: 860px) 100vw, 960px' })}<figcaption>${words}</figcaption></figure>`;
/** The two advisors, side by side as they hover in the game */
export const duo = (c, words) => `<figure class="duo"><div>${['flaum', 'russ'].map((who) => pic(c.root, `${who}-figure`, { sizes: '(max-width: 860px) 40vw, 300px' })).join('')}</div><figcaption>${words}</figcaption></figure>`;
export const pull = (words) => `<p class="pull" aria-hidden="true">${words}</p>`;
export const box = (parts) => `<div class="verdict">${parts.map(([h, p]) => `<div><h3>${h}</h3><p>${p}</p></div>`).join('')}</div>`;
/** @param {string} [top] wide painting below the title */
export const article = (c, html, top = '') => { const { date, real } = POSTS.find((p) => p.id === c.id); return `<article class="post"><header><p class="when">${esc(c.t('kicker'))} · ${day(date, c.lang)}</p><h1>${esc(whole(c.t('h')))}</h1><p class="intro">${c.t('p')}</p></header>${top && `<div class="top">${top}${real ? `<p class="tag">${c.t('real')}</p>` : drawn(c)}</div>`}<div class="words">${html}<p class="back"><a href="${c.to('blog')}">${c.t('blog.back')}</a></p></div></article>`; };
/** For search engines: this page is a post */
export const postHead = (c, { date }) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: c.t('h'), description: c.t('description'), datePublished: date, ...(c.has.site ? { image: `${c.has.site.replace(/\/*$/, '/')}site/card-${c.id}.jpg` } : {}), inLanguage: c.lang, publisher: { '@type': 'Organization', name: c.name }, ...(c.has.site ? { mainEntityOfPage: `${c.has.site.replace(/\/*$/, '/')}${ROUTES[c.id][c.lang]}` } : {}) }).replaceAll('<', '\\u003c')}</script>`;
