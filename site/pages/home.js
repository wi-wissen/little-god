// The home page: ten pages that fill the window, each one picture of the game and one thing it can do (site/deck/). One of them has the creature itself, changing between good and evil.
import text from '../text/home.js';
import creatures from '../text/creatures.js';
import { esc, pic, PICTURES } from '../html.js';
import { gods, FULL, shore } from './parts.js';

/** Four corners of the world side by side, without a name: nobody wants to know beforehand what comes when */
const SLICES = ['fjell', 'blossom', 'city', 'lake'];
const KINDS = ['lion', 'deer', 'panda', 'penguin', 'ape'];

export default {
  text, entry: '/site/home/home.js',
  body(c) {
    const { t, root, lang } = c, scene = (name, o = {}) => pic(root, name, { tall: PICTURES[`${name}-tall`] && `${name}-tall`, sizes: FULL, ...o });
    const shot = (name, o, on = '') => `<div class="shot${on}">${scene(name, o)}</div>`, play = `<a class="play" href="${c.to('play')}">${t('play.now')}</a>`;
    const page = (id, name) => `<section class="page ${id}" id="${id}">${shot(name, { alt: t(`${id}.alt`) })}<div class="say"><h2>${t(`${id}.h`)}</h2><p>${t(`${id}.p`)}</p></div></section>`;
    const pick = (id, list, more = '') => `<section class="page pick ${id}" id="${id}">${list.map((q, i) => shot(q.shot, { alt: q.alt }, i ? '' : ' on')).join('')}<div class="say"><div class="told">${list.map((q, i) => `<div${i ? '' : ' class="on"'}><h2>${q.h}</h2><p>${q.p}</p></div>`).join('')}</div><div class="names">${list.map((q, i) => `<button type="button" aria-pressed="${!i}">${q.name}</button>`).join('')}</div>${more}</div></section>`;
    const beasts = creatures[c.lang];
    return `<div class="deck">
<section class="page hero" id="hero">${shot('p-hero', { alt: t('hero.alt'), eager: true })}<div class="say"><h1>${t('hero.h')}</h1><p>${t('hero.lead')}</p><div class="acts">${play}<a class="second" href="${root}site/trailer-${lang}.mp4" data-trailer>${t('hero.trailer')}</a></div></div></section>
<section class="page advice" id="advice"><div class="shot">${[1, 0].map((n) => pic(root, `soul-${n}`, { tall: `soul-${n}-tall`, sizes: FULL })).join('')}</div>${['flaum', 'russ'].map((n) => pic(root, `${n}-half`, { cls: n, alt: t(`${n}.alt`), sizes: '(max-aspect-ratio: 4/5) 62vw, min(42vw, 80vh)' })).join('')}<div class="say"><h2>${t('advice.h')}</h2><p>${t('advice.p')}</p></div></section>
${page('overgrowth', 'p-overgrowth')}
${page('worldtree', 'p-worldtree')}
${page('city', 'p-city')}
${pick('five', [{ shot: 'p-five', alt: beasts['grow.alt'], h: t('five.h'), p: t('five.p'), name: t('five.all') }, ...KINDS.map((k) => ({ shot: `p-${k}`, alt: beasts[`${k}.alt`], h: beasts[k], p: beasts[`${k}.p`], name: beasts[k].replace(/^\S+ /, '') }))])}
<section class="page soul" id="soul"><div class="pin"><div class="soul-stage" role="img" aria-label="${esc(t('soul.alt'))}"><div class="soul-ground">${[['1', 1], ['half', 0.5], ['0', 0]] /* the wicked ones lie on top and fade in */.map(([n, a]) => pic(root, `soul-${n}`, { tall: `soul-${n}-tall`, sizes: '(max-aspect-ratio: 4/5) 240vw, 160vw' }).replace('<picture', `<picture data-soul="${a}"`)).join('')}</div>${scene('p-lion', { cls: 'soul-still' })}<div class="soul-live"></div></div>
<div class="say"><h2>${t('soul.h')}</h2><p>${t('soul.p')}</p><label class="nature" hidden><span>${t('soul.evil')}</span><input type="range" min="0" max="100" value="100" aria-label="${esc(t('soul.move'))}"><span>${t('soul.good')}</span></label></div></div></section>
<section class="page wide" id="wide"><div class="slices">${SLICES.map((n) => shot(`p-${n}`)).join('')}</div><div class="say"><h2>${t('wide.h')}</h2><p>${t('wide.p')}</p><div class="acts"><a class="second" href="${c.to('world')}">${t('wide.go')}</a></div></div></section>
${gods(c, { h: t('gods.h'), alt: t('gods.alt'), p: (g) => t(`gods.${g}`) })}
<section class="page end" id="end"><div class="shot">${shore(c, t('end.alt'))}</div><div class="say"><h2>${t('end.h')}</h2><p>${t('end.p')}</p><div class="acts">${play}<a class="second" href="${c.to('how')}">${t('end.how')}</a></div></div></section>
</div>
<script type="application/json" id="says">${JSON.stringify({ close: t('trailer.close') }).replaceAll('<', '\\u003c')}</script>`;
  },
};
