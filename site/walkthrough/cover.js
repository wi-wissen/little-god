// Cover of the walkthrough: what it gives away, and the way into every land.
import { aside, chapter, contents, h2 } from '../guide/parts.js';

export default {
  text: {
    de: {
      title: 'Die Komplettlösung zu {name}', description: 'Alle acht Länder von {name} Schritt für Schritt: der gute und der böse Weg, jeder Nebenauftrag mit beiden Lösungen, dazu Karten, Belohnungen und Tipps.',
      h: 'Die Komplettlösung', intro: 'Acht Länder, zwei Wege durch jedes davon, und kein Nebenauftrag bleibt liegen. Jeder Schritt hier ist gespielt, so wie er dasteht.',
      alt: 'Eine Stadt am Meer', caption: 'Dieselbe Stadt, zwei Götter. Beide kommen ans Ziel.', all: 'Die Reise',
      warn: 'Vorsicht, hier wird verraten', 'warn.p': 'Wer die Geschichte noch vor sich hat, liest am besten nur das Land, in dem es gerade hakt. Die Namen der Länder verraten nichts, und was am Ende eines Landes geschieht, bleibt zugeklappt, bis du es öffnest.',
      use: 'So sind die Seiten gebaut', 'use.p': 'Oben steht, was du zum Sieg brauchst und wie lange es ungefähr dauert. Dann kommen beide Wege in Schritten, danach die Nebenaufträge. Zeiten sind Richtwerte bei einfachem Tempo, denn deine Leute haben jedes Mal etwas andere Pläne.',
    },
    en: {
      title: 'The {name} walkthrough', description: 'All eight lands of {name} step by step: the good way and the evil way, every side quest with both solutions, and maps, rewards and advice.',
      h: 'The walkthrough', intro: 'Eight lands, two ways through each of them, and no side quest left lying about. Every step in here has been played just as it stands.',
      alt: 'A town by the sea', caption: 'The same town under two gods. Both of them get there.', all: 'The journey',
      warn: 'This gives things away', 'warn.p': 'If the story is still ahead of you, read only the land you are stuck in. The names of the lands tell you nothing, and what happens at the end of each one stays folded up until you open it.',
      use: 'How the pages work', 'use.p': 'At the top you find what it takes to win and roughly how long. Then both ways in steps, and after them the side quests. Times are a guide at normal speed: your people have slightly different plans every time.',
    },
  },
  body: (c) => chapter(c, `${aside(c.t('warn'), c.t('warn.p'))}${h2(c.t('all'))}${contents(c, 'walkthrough')}${h2(c.t('use'), c.t('use.p'))}`, { top: 'heft-town', alt: c.t('alt'), caption: c.t('caption') }),
};
