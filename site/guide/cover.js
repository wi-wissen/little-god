// Cover of the handbook: what it is, and the way into every chapter.
import { pic, PICTURES } from '../html.js';
import { BOOKS } from './chapters.js';
import { chapter, h2 } from './parts.js';
import words from './words.js';

/** A picture for every chapter, and which part of it is seen */
const FACES = { start: 'heft-start', hand: 'heft-hand', people: 'heft-people', goods: 'heft-goods', buildings: 'heft-town-good', impress: 'heft-group', sides: 'heft-dark', creature: 'heft-creature', army: 'heft-battle', miracles: 'heft-overgrowth', tribute: 'heft-worship', gods: 'heft-gods', free: 'heft-free', index: 'heft-comfort' };
/** All chapters with their pictures; what is not there yet stands without a link */
const shelf = (c) => `<ol class="shelf wide">${BOOKS.guide.chapters.filter((ch) => ch.n && (!ch.needs || c.has[ch.needs])).map((ch) => { const name = FACES[ch.id.slice(6)], on = c.pages.includes(ch.id), inside = `${PICTURES[name] ? pic(c.root, name, { sizes: '(max-width: 620px) 50vw, 300px' }) : ''}<i>${ch.n}</i><b>${words[c.lang].chapters[ch.id]}</b><span>${c.t(`in.${ch.id.slice(6)}`)}</span>`; return `<li>${on ? `<a href="${c.to(ch.id)}">${inside}</a>` : `<div>${inside}</div>`}</li>`; }).join('')}</ol>`;

export default {
  text: {
    de: {
      title: 'Das Handbuch zu {name}', description: 'Das Sonderheft zu {name}: alle Regeln, Gebäude, Wunder und Kreaturen zum Nachschlagen, mit Bildern aus dem Spiel und ohne ein Wort über die Geschichte.',
      h: 'Das Handbuch', intro: 'Alles zum Nachschlagen: Was kostet ein Tempel, warum schmollt die Stadt, und wie bringt man einem Pinguin bei, das Feld zu gießen? Von der Geschichte verraten wir nichts.',
      alt: 'Gedränge auf dem Markt zwischen Töpfen und Pflanzen, dahinter Schenke und Tempel', caption: 'Markttag in einer Stadt, die ihren Gott mag.', all: 'Alle Kapitel',
      'in.start': 'Was du zuerst tust und in welcher Reihenfolge.', 'in.hand': 'Greifen, werfen, schöpfen. Dazu alle Tasten.', 'in.people': 'Laune, Arbeit, Kinder und warum die Stadt nicht wächst.', 'in.goods': 'Wie viele Bauern du brauchst und was nie nachwächst.', 'in.buildings': 'Bild, Kosten, Wirkung und ein klares Urteil zu jedem.', 'in.impress': 'Städte gewinnen, ohne einen Soldaten zu schicken.', 'in.sides': 'Jede Tat mit ihren Punkten, und was sie ändert.', 'in.creature': 'Fünf Tiere, ihre Erziehung und der Zweikampf.', 'in.army': 'Schwert, Bogen, Katapult und die Kunst, sie nicht zu brauchen.', 'in.miracles': 'Sechs kleine, vier große, und woher das Mana kommt.', 'in.tribute': 'Alle Preise und eine Kaufreihenfolge, die trägt.', 'in.gods': 'Drei Haltungen, drei Schwächen.', 'in.free': 'Einstellungen, ein Plan für die erste Viertelstunde, eigene Welten.', 'in.index': 'Ein Satz zu jedem Wort.',
    },
    en: {
      title: 'The {name} handbook', description: 'The special issue on {name}: all rules, buildings, miracles and creatures to look up, with pictures from the game and not a word about the story.',
      h: 'The handbook', intro: 'Everything you may want to look up: what a temple costs, why the town is sulking, and how to teach a penguin to water the field. We will not give away any of the story.',
      alt: 'A crowd at the market between pots and plants, tavern and temple behind', caption: 'Market day in a town that likes its god.', all: 'All chapters',
      'in.start': 'What to do first, and in which order.', 'in.hand': 'Gripping, throwing, scooping, and every key.', 'in.people': 'Mood, work, children, and why the town will not grow.', 'in.goods': 'How many farmers you need, and what never grows back.', 'in.buildings': 'Picture, price, effect and a clear verdict on each.', 'in.impress': 'Winning towns without sending a soldier.', 'in.sides': 'Every deed with its points, and what it changes.', 'in.creature': 'Five animals, their upbringing, and the duel.', 'in.army': 'Sword, bow, catapult, and the art of not needing them.', 'in.miracles': 'Six small, four great, and where the mana comes from.', 'in.tribute': 'Every price, and an order of buying that works.', 'in.gods': 'Three minds, three weaknesses.', 'in.free': 'Settings, a plan for the first quarter of an hour, worlds of your own.', 'in.index': 'One sentence for every word.',
    },
  },
  body: (c) => chapter(c, `${h2(c.t('all'))}${shelf(c)}`, { top: 'heft-street', alt: c.t('alt'), caption: c.t('caption') }),
};
