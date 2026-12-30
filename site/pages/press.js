// Press kit: numbers one can quote, words one can copy, pictures one can use. The facts stand in site/extras/press.js, the address only when the legal notice has one.

import { esc, mail, pic } from '../html.js';
import { PRESS } from '../extras/press.js';
import { load } from './extras.js';

const PICS = ['p-hero', 'p-worldtree', 'p-blossom', 'p-five', 'p-overgrowth', 'p-city'];
export default {
  text: {
    en: { title: '{name} – Press kit', description: 'Facts, descriptions, logos and pictures of {name} for magazines, blogs, videos and streams.', h: 'Write about us. We can take it.', p: 'Everything for those who write, film or talk about {name}.', kit: 'Press kit, ZIP', 'kit.p': 'Logos as SVG and PNG, pictures from the game and these facts as a text file.', facts: 'Facts', short: 'In two sentences', long: 'In three paragraphs', use: 'What you may use', mail: 'Questions', 'mail.p': 'Write to {mail}.', pics: 'Pictures from the game', alt: 'Picture from the game', n1: 'lands', n2: 'creatures', n3: 'gods who weren’t expecting you', n4: 'euros' },
    de: { title: '{name} – Pressekit', description: 'Eckdaten, Beschreibungen, Logos und Bilder zu {name} für Magazine, Blogs, Videos und Streams.', h: 'Schreibt über uns. Wir halten das aus.', p: 'Alles für Leute, die über {name} schreiben, filmen oder reden.', kit: 'Pressekit, ZIP', 'kit.p': 'Logos als SVG und PNG, Bilder aus dem Spiel und diese Eckdaten als Textdatei.', facts: 'Eckdaten', short: 'In zwei Sätzen', long: 'In drei Absätzen', use: 'Was ihr verwenden dürft', mail: 'Fragen', 'mail.p': 'Schreibt an {mail}.', pics: 'Bilder aus dem Spiel', alt: 'Bild aus dem Spiel', n1: 'Länder', n2: 'Kreaturen', n3: 'Götter, die nicht mit dir gerechnet haben', n4: 'Euro' },
  },
  body(c) {
    const { t, has: { legal } } = c, p = PRESS[c.lang];
    return `<header class="title"><h1>${t('h')}</h1><p>${t('p')}</p></header>
<ul class="numbers">${[8, 5, 3, 0].map((n, i) => `<li><b>${n}</b> ${t(`n${i + 1}`)}</li>`).join('')}</ul>
<section class="quote"><h2>${t('short')}</h2><p>${esc(p.short)}</p></section>
<section class="kit"><h2>${t('pics')}</h2><div class="pics">${PICS.map((n, i) => pic(c.root, n, { sizes: i % 3 ? '(max-width: 620px) 100vw, 34vw' : '(max-width: 620px) 100vw, 62vw', alt: t('alt') })).join('')}</div><p>${load(c, 'press-kit.zip', t('kit'))} <span>${t('kit.p')}</span></p></section>
<section class="tell"><div><h2>${t('facts')}</h2><dl>${p.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div><div><h2>${t('long')}</h2>${p.long.map((x) => `<p>${esc(x)}</p>`).join('')}</div></section>
<section class="tell"><div><h2>${t('use')}</h2><ul>${p.use.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>${legal ? `<div><h2>${t('mail')}</h2><p>${t('mail.p', { mail: mail(legal.email) })}</p></div>` : ''}</section>`;
  },
};
