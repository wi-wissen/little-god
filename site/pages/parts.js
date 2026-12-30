// Pieces that several pages use. Every page has its own composition; only what is really the same stands here.

import { PICTURES, esc, pic } from '../html.js';

/** A picture out of the game over the whole window; upright windows get their own one (name-tall) */
export const scene = (c, name, o = {}) => pic(c.root, name, { tall: PICTURES[`${name}-tall`] && `${name}-tall`, sizes: '100vw', ...o });
export const face = (c, who, mood) => `<img src="${c.root}site/${who}-${mood}-256.webp" width="256" height="256" alt="" loading="lazy" decoding="async">`;
/** What one of the two advisors has to say about it, with her face */
export const aside = (c, who, mood, words) => `<div class="aside">${face(c, who, mood)}<p><b>${c.t(who)}</b> ${words}</p></div>`;
export const play = (c, key = 'play') => `<a class="play" href="${c.to('play')}">${c.t(key)}</a>`;
/** Says honestly when something is painted and not the game */
export const drawn = (c) => `<p class="tag">${c.t('drawn')}</p>`;
/** The interface of the game as it is, in the language of the page; `name-tall` for upright screens */
export const screen = (c, name, alt) => pic(c.root, `${name}-${c.lang}`, { tall: `${name}-tall-${c.lang}`, alt, cls: 'screen', sizes: '(max-width: 860px) 90vw, 60vw' });
/** How wide a picture is drawn that fills the window */
export const FULL = '(max-aspect-ratio: 4/5) 178vh, max(100vw, 178vh)';
/** One page of a deck (site/deck/): a picture over the whole window and its words. more: what stands below them */
export const page = (c, id, name, { alt = '', h, p, more = '', first = false }) => `<section class="page ${id}" id="${id}"><div class="shot">${name === 'shore' ? shore(c, alt, first) : pic(c.root, name, { alt, eager: first, sizes: FULL, tall: PICTURES[`${name}-tall`] && `${name}-tall` })}</div><div class="say"><${first ? 'h1' : 'h2'}>${h}</${first ? 'h1' : 'h2'}><p>${p}</p>${more}</div></section>`;
/** The three campaign rivals and a first look at Nara */
export const gods = (c, { h, p, alt }) => `<section class="page gods" id="gods"><div class="shot">${pic(c.root, 'p-gods', { alt, sizes: FULL })}</div><div class="say"><h2>${h}</h2><ul>${['hromm', 'ioshi', 'tezca', 'nara'].map((g) => `<li>${g === 'nara' ? `<span class="preview">${c.t('gods.preview')}</span>` : ''}${pic(c.root, `god-${g}-good`, { alt: g === 'nara' ? c.t('gods.nara.alt') : '', sizes: '(max-width: 860px) 26vw, 21vw' })}<div><h3>${c.t(g)}</h3><p>${p(g)}</p></div></li>`).join('')}</ul></div></section>`;
/** The lion at the sea, the picture of the start menu */
export const shore = (c, alt, first = false) => { const { root } = c; return `<picture><source media="(max-aspect-ratio: 4/5)" type="image/avif" srcset="${[540, 820, 1080, 1440].map((w) => `${root}brand/key/shore-tall-${w}.avif ${w}w`).join(', ')}" sizes="100vw"><source type="image/avif" srcset="${[1280, 1920, 2560, 3840].map((w) => `${root}brand/key/shore-wide-${w}.avif ${w}w`).join(', ')}" sizes="max(100vw, 178vh)"><img src="${root}brand/key/shore-wide-1920.webp" width="1920" height="1080" alt="${esc(alt)}" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`; };
