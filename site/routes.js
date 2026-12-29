// The addresses of the website and the game. Links, language switch, hreflang, sitemap, build and tests all follow from this table.

import { BOOK_ROUTES } from './guide/chapters.js';

export const LANGS = ['en', 'de'];
/** Folder of each page, seen from the root; German pages have German words, so only the home page needs `de/`; every one becomes a folder with index.html. `needs`: only with this in the build, otherwise neither page nor link. */
export const ROUTES = {
  home: { en: '', de: 'de/' },
  play: { en: 'play/', de: 'spielen/' },
  creatures: { en: 'creatures/', de: 'kreaturen/' },
  world: { en: 'world/', de: 'welt/' },
  together: { en: 'together/', de: 'gemeinsam/', needs: 'rooms' },
  how: { en: 'controls/', de: 'steuerung/' },
  blog: { en: 'blog/', de: 'artikel/' },
  compare: { en: 'blog/black-and-white-2-alternative/', de: 'artikel/black-and-white-2-alternative/' },
  alternatives: { en: 'blog/games-like-black-and-white-2/', de: 'artikel/spiele-wie-black-and-white-2/' },
  fatadeum: { en: 'blog/fata-deum-comparison/', de: 'artikel/fata-deum-vergleich/' },
  raising: { en: 'blog/raising-a-creature-without-a-leash/', de: 'artikel/kreatur-erziehen-ohne-leine/' },
  psychology: { en: 'blog/black-and-white-2-creature-psychology/', de: 'artikel/black-and-white-2-kreatur-psychologie/' },
  windows: { en: 'blog/black-and-white-2-windows-11/', de: 'artikel/black-and-white-2-windows-11/' },
  linux: { en: 'blog/black-and-white-2-linux-steam-deck-mac/', de: 'artikel/black-and-white-2-linux-steam-deck-mac/' },
  buy: { en: 'blog/where-to-get-black-and-white-2/', de: 'artikel/black-and-white-2-kaufen/' },
  genre: { en: 'blog/what-is-a-god-game/', de: 'artikel/was-ist-ein-goetterspiel/' },
  ...BOOK_ROUTES,
  extras: { en: 'extras/', de: 'zugaben/' },
  press: { en: 'press/', de: 'presse/' },
  privacy: { en: 'privacy/', de: 'datenschutz/', needs: 'legal' },
  legal: { en: 'legal/', de: 'impressum/', needs: 'legal' },
};
/** Old addresses → page and language; the build leaves a page there that sends on */
export const MOVED = { 'how-to-play/': ['how', 'en'], 'anleitung/': ['how', 'de'], ...Object.fromEntries(Object.keys(ROUTES).filter((id) => id in BOOK_ROUTES || ROUTES[id].de.startsWith('artikel/') || id === 'extras').map((id) => [`de/${ROUTES[id].de.replace('artikel/', 'blog/').replace('zugaben/', 'extras/')}`, [id, 'de']])) };
export const other = (lang) => (lang === 'de' ? 'en' : 'de');
/** Pages of a build. @param {Record<string, any>} has rooms: address of the server of the rooms, legal: name and address */
export const pagesOf = (has = {}) => Object.keys(ROUTES).filter((id) => !ROUTES[id].needs || has[ROUTES[id].needs]);
/** Way back to the root from a folder like 'de/': '../' */
export const up = (folder) => '../'.repeat(folder.split('/').length - 1) || './';
/** Relative address, so that the site may lie in any folder of any host */
export const link = (from, to, lang, toLang = lang) => up(ROUTES[from][lang]) + ROUTES[to][toLang];
