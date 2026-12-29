// What the chapters 1 to 4 and 6 to 13 share: the pieces of parts.js bound to a page, links into the other chapters, and the way from words to a page.
// Words: site/guide/text/<chapter>.js, `de` and `en`, each { page: { title, description, h, intro }, words: (f, p) => ({ top: { alt, caption }, glance: [number, what][], s: [heading, lead, html][] }) }.
// `f`: the numbers of the game (from src/sim/data/, never typed into a text), `p`: the pieces.

import { BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { DAY, M } from '../../src/sim/fixed.js';
import * as P from './parts.js';

const WIDE = { cls: 'wide', sizes: '(max-width: 960px) 100vw, 1000px' };
export function kit(c) {
  const g = (k) => P.game(c, k), n = (x, d) => P.num(c, x, d), de = c.lang === 'de';
  const at = (id, text, to = '') => (c.pages.includes(id) ? `<a href="${c.to(id)}${to && `#${to}`}">${text}</a>` : text);
  return {
    name: c.name, lang: c.lang, has: c.has ?? {}, game: g, n,
    /** permille as percent · mm as metres · ticks as minutes, days, or in words */
    pct: (x) => n(x / 10, 1), m: (x) => n(x / M, 1), min: (t) => n(t / 600, 1), days: (t) => n(t / DAY, 1), said: (t) => P.spoken(c, t),
    /** Link to a chapter ('people', a heading of it if wanted) or to a building; plain words as long as the chapter is missing */
    ch: (id, text, to) => at(`guide-${id}`, text, to), b: (type, text = g(`building.${type}`)) => at('guide-buildings', text, P.slug(g(`building.${type}`))),
    wood: (type) => n(B[type].wood), ore: (type) => n(B[type].ore), price: (type) => n(B[type].tribute),
    key: (k) => `<kbd>${k}</kbd>`, h3: P.h3, steps: P.steps, pull: P.pull, aside: P.aside, beside: P.beside, facts: P.facts,
    ...Object.fromEntries(['tip', 'mistake', 'sides', 'spoiler', 'table', 'strip', 'cut', 'map'].map((k) => [k, (...a) => P[k](c, ...a)])),
    scene: (name, alt, caption, o) => P.photo(c, name, alt, caption, { ...WIDE, ...o }), photo: (...a) => P.photo(c, ...a), pair: (...a) => P.pair(c, ...a),
    /** A picture of the interface, there once per language */
    screen: (name, alt, caption, o) => P.photo(c, `heft-ui-${name}-${de ? 'de' : 'en'}`, alt, caption, { sizes: '(max-width: 900px) 100vw, 560px', cls: 'screen', ...o }), plan: (name, ...a) => P.map(c, `heft-ui-${name}-${de ? 'de' : 'en'}`, ...a),
    /** Small cards beside each other: { pic (a pair) or one, alt, h, verdict, facts, text, trait: [label, words] }[] */
    cards: (list) => `<div class="things wide">${list.map((x) => `<section class="thing card">${x.one ? P.photoOf(c, x.one, x.alt) : P.cut(c, x.pic, x.alt, { twice: x.twice })}<div>${P.h3(x.h)}${x.facts ? P.facts(x.facts) : ''}${x.verdict ? `<p class="verdict-line">${x.verdict}</p>` : ''}<p>${x.text}</p>${x.trait ? `<p class="small-print">${x.trait[0]}: ${x.trait[1]}</p>` : ''}</div></section>`).join('')}</div>`,
    /** The same, large: both pictures side by side over the whole width, the words below */
    big: (x) => `<section class="thing big wide">${P.pair(c, x.pic, x.alt)}<div class="both-of"><div>${P.h3(x.h)}${P.facts(x.facts)}</div><div><p class="verdict-line">${x.verdict}</p><p>${x.text}</p>${x.trait ? `<p class="small-print">${x.trait[0]}: ${x.trait[1]}</p>` : ''}</div></div></section>`,
    /** A list with a bold beginning */
    list: (items) => `<ul>${items.map((i) => (Array.isArray(i) ? `<li><strong>${i[0]}</strong> ${i[1]}</li>` : `<li>${i}</li>`)).join('')}</ul>`,
  };
}
/** @param {{ de: any, en: any }} text @param {(k: any, c: any) => any} numbers @param {string} top picture above the title */
export const chapterOf = (text, numbers, top) => ({
  text: { de: text.de.page, en: text.en.page },
  /** The same words with other pieces, for paper (site/extras/issue.js) */
  words(c, pieces) { const p = kit(c); return text[c.lang].words(numbers(p, c), { ...p, ...pieces(p) }); },
  body(c) {
    const p = kit(c), w = text[c.lang].words(numbers(p, c), p);
    return P.chapter(c, P.glance(c, w.glance) + w.s.map(([h, lead, html]) => P.h2(h, lead) + html).join('\n'), { top, alt: w.top.alt, caption: w.top.caption });
  },
});
