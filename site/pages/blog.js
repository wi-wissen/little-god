// News from above: the newest post fills the window, the others are a list of headlines. Below stands what the pictures are.
import { esc, pic } from '../html.js';
import { POSTS } from '../blog/posts.js';
import { day, whole } from '../blog/article.js';

export default {
  text: {
    en: { title: '{name} – Blog', description: 'What is new in {name}, and stories around the game.', h: 'News from above', p: 'What is new in the game, and what else we wanted to tell you.', new: 'New in the game', talk: 'Told', pics: 'Pictures: illustrations, and scenes from the game' },
    de: { title: '{name} – Artikel', description: 'Was es Neues in {name} gibt, und Geschichten rund um das Spiel.', h: 'Neues von oben', p: 'Was es im Spiel Neues gibt und was wir dir sonst erzählen wollten.', new: 'Neu im Spiel', talk: 'Erzählt', pics: 'Bilder: Illustrationen und Szenen aus dem Spiel' },
  },
  body(c) {
    const { t, lang } = c, post = ({ id, date, kind, page, top }, i) => `<li>${pic(c.root, top, { sizes: i ? '(max-width: 860px) 100vw, 34vw' : '(max-width: 860px) 100vw, 88vw', eager: !i })}<div><p class="when">${t(kind)} · ${day(date, lang)}</p><h2><a href="${c.to(id)}">${esc(whole(page.text[lang].h.replaceAll('{name}', c.name)))}</a></h2><p>${esc(page.text[lang].teaser.replaceAll('{name}', c.name))}</p></div></li>`;
    return `<header class="title"><h1>${t('h')}</h1><p>${t('p')}</p></header><ul class="posts">${POSTS.map(post).join('')}</ul><p class="tag">${t('pics')}</p>`;
  },
};
