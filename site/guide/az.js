// Chapter 14 of the handbook: every word from A to Z with the way to where it is explained. Buildings, miracles, animals and weapons come from the rules, the other words stand in text/az.js.
import { ARMS } from '../../src/sim/data/army.js';
import { BUILDINGS as B } from '../../src/sim/data/buildings.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { verdicts } from './buildings.js';
import { CHAPTERS } from './chapters.js';
import { kit } from './kit.js';
import * as P from './parts.js';
import * as army from './text/army.js';
import * as creature from './text/creature.js';
import * as free from './text/free.js';
import * as gods from './text/gods.js';
import * as goods from './text/goods.js';
import * as hand from './text/hand.js';
import * as impress from './text/impress.js';
import * as miracles from './text/miracles.js';
import * as people from './text/people.js';
import * as sides from './text/sides.js';
import * as start from './text/start.js';
import * as tribute from './text/tribute.js';
import { WORDS, de, en } from './text/az.js';

const TEXTS = { start, hand, people, goods, impress, sides, creature, army, miracles, tribute, gods, free };
/** Stands in for all numbers and pieces when only the headings are wanted */
const any = new Proxy(() => '', { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? function* () {} : any), apply: () => any });
/** Address of the n-th section of a chapter (from 0) */
export const place = (id, n, lang) => { const s = TEXTS[id][lang].words(any, any).s; if (!s[n]) throw new Error(`section ${n} of ${id}`); return P.slug(s[n][0]); };

/** All entries of a page: { word, text, to: [chapter, address] } in the order of the language */
export function list(c) {
  const p = kit(c), say = verdicts(c), up = (s) => s[0].toUpperCase() + s.slice(1), own = (c.lang === 'de' ? de : en).own;
  return [
    ...Object.keys(B).map((k) => ({ word: p.game(`building.${k}`), text: `${own.building[k]} ${say[k]}`, to: ['buildings', P.slug(p.game(`building.${k}`))] })),
    ...Object.keys(MIRACLES).map((k) => ({ word: up(p.game(`miracle.${k}`)), text: own.miracle[k], to: ['miracles', P.slug(p.game(`miracle.${k}`))] })),
    ...CREATURE.species.map((k) => ({ word: p.game(`species.${k}`), text: own.species[k], to: ['creature', P.slug(p.game(`species.${k}`))] })),
    ...Object.keys(ARMS).map((k) => ({ word: p.game(`arm.${k}`), text: own.arm[k], to: ['army', place('army', 0, c.lang)] })),
    ...WORDS.map(([id, n, words]) => ({ word: words[c.lang][0], text: words[c.lang][1], to: [id, place(id, n, c.lang)] })),
  ].sort((a, b) => a.word.localeCompare(b.word, c.lang));
}
const letter = (w) => w[0].normalize('NFD')[0].toUpperCase();
export default {
  text: { de: de.page, en: en.page },
  body(c) {
    const p = kit(c), all = list(c), w = c.lang === 'de' ? de : en, by = Object.groupBy(all, (e) => letter(e.word)), used = new Set(), names = new Set(Object.keys(by).map((l) => l.toLowerCase()));
    const id = (s) => { let k = P.slug(s); while (used.has(k) || names.has(k)) k += '-2'; used.add(k); return k; };
    const html = `<p>${w.lead(all.length)}</p><nav class="letters wide" aria-label="${w.letters}">${Object.keys(by).sort().map((l) => `<a href="#${l.toLowerCase()}">${l}</a>`).join('')}</nav>
${Object.entries(by).sort(([a], [b]) => a.localeCompare(b)).map(([l, es]) => `<section class="az wide"><h2 id="${l.toLowerCase()}">${l}</h2><div>${es.map((e) => `<div>${P.h3(e.word, id(e.word))}<p>${e.text} ${p.ch(e.to[0], w.see(CHAPTERS[`guide-${e.to[0]}`].n), e.to[1]).replace('<a ', `<a aria-label="${w.see(CHAPTERS[`guide-${e.to[0]}`].n)}: ${e.word}" `)}</p></div>`).join('')}</div></section>`).join('\n')}`;
    return P.chapter(c, html, { top: 'heft-comfort', alt: w.top.alt, caption: w.top.caption });
  },
};
