// Pieces that several pages use. Every page has its own composition; only what is really the same stands here.

import { PICTURES, pic } from '../html.js';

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
