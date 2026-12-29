// The case stands on the page and can be turned (three printed sides in CSS 3D, site/main.js). Below it wallpapers, all out of the running game.
// Made by scripts/site/extras.mjs. A row of downloads may only name files that exist: tests/site.test.js looks.

import { readFileSync } from 'node:fs';
import { esc } from '../html.js';
import text from '../text/extras.js';

const SIZES = JSON.parse(readFileSync(new URL('../../public/extras/thumbs.json', import.meta.url), 'utf8'));
export const thumb = (c, name, alt, eager = false) => `<img src="${c.root}extras/thumb-${name}.webp" width="${SIZES[name][0]}" height="${SIZES[name][1]}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
/** Papers and the press kit are too heavy for the repository: they hang on its release `extras`. Pictures come from the website itself */
const RELEASE = 'https://github.com/wi-wissen/little-god/releases/download/extras/', from = (c, file) => (/\.(pdf|zip)$/.test(file) ? RELEASE : `${c.root}extras/`) + file;
export const load = (c, file, words) => `<a class="load" href="${from(c, file)}" download="${c.name.toLowerCase().replaceAll(' ', '-')}-${file}">${esc(words)}</a>`;
export const WALLS = ['evening', 'five', 'sea', 'wonder'], PRINTS = ['cover', 'leaflet', 'label'];

export default {
  text,
  body(c) {
    const { t, lang } = c;
    return `<section class="shelf"><div class="say"><h1>${t('h')}</h1><p>${t('p')}</p>
<ul>${PRINTS.map((p) => `<li><h2>${t(`${p}.h`)}</h2><p>${t(`${p}.p`)}</p>${load(c, `${p}-${lang}.pdf`, t('pdf'))}</li>`).join('')}</ul></div>
<div class="stand"><div class="case">${thumb(c, `front-${lang}`, t('case.alt'), true)}${thumb(c, `spine-${lang}`, '')}${thumb(c, `back-${lang}`, '', true)}<i></i><i></i></div><input type="range" min="-200" max="160" value="-28" aria-label="${esc(t('turn'))}" hidden></div></section>
<section class="walls"><header><h2>${t('walls.h')}</h2><p>${t('walls.p')}</p></header>${WALLS.map((w) => `<figure class="${w}">${thumb(c, `${w}-wide`, t('wall.alt', { what: t(`${w}.what`) }))}<figcaption><h3>${t(w)}</h3>${load(c, `${w}-wide.jpg`, t('wide'))}${load(c, `${w}-tall.jpg`, t('tall'))}</figcaption></figure>`).join('')}</section>
<section class="use"><h2>${t('use.h')}</h2><div><p>${t('use.p')}</p><p>${t('press', { to: c.to('press') })}</p></div></section>`;
  },
};
