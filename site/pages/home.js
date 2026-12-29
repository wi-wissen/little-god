// The home page: ten pages that fill the window, each one picture of the game and one thing it can do (site/deck/). In the middle the creature itself, to try out.
import text from '../text/home.js';
import creatures from '../text/creatures.js';
import world from '../text/world.js';
import { esc, pic, PICTURES } from '../html.js';
import { ICONS } from '../../src/ui/art/icons.js';
import { LANDS, landName } from './chart.js';
import { gods, FULL, shore } from './parts.js';

/** How far each deed pulls the soul to its end (− bad), what the creature does about it while small and when large, who has something to say, with which face, and the sign on the button */
export const DEEDS = { heal: [0.5, 'happy', 'pose', 'russ', 'worried', 'm_heal'], wood: [0.45, 'dance', 'curious', 'russ', 'against', 'plantMarket'], guests: [0.5, 'wave', 'wave', 'russ', 'worried', 'need_home'], throw: [-0.5, 'throw', 'throw', 'flaum', 'worried', 'd_throw'], sheep: [-0.45, 'eat', 'eat', 'flaum', 'against', 'altar'], war: [-0.55, 'roar', 'roar', 'flaum', 'calm', 'flag'] };
const KINDS = ['lion', 'wolf', 'cow', 'tiger', 'ape'];

export default {
  text, entry: '/site/home/home.js',
  body(c) {
    const { t, root, lang } = c, scene = (name, o = {}) => pic(root, name, { tall: PICTURES[`${name}-tall`] && `${name}-tall`, sizes: FULL, ...o });
    const shot = (name, o, on = '') => `<div class="shot${on}">${scene(name, o)}</div>`, play = `<a class="play" href="${c.to('play')}">${t('play.now')}</a>`;
    const page = (id, name) => `<section class="page ${id}" id="${id}">${shot(name, { alt: t(`${id}.alt`) })}<div class="say"><h2>${t(`${id}.h`)}</h2><p>${t(`${id}.p`)}</p></div></section>`;
    const pick = (id, list, more = '') => `<section class="page pick ${id}" id="${id}">${list.map((q, i) => shot(q.shot, { alt: q.alt }, i ? '' : ' on')).join('')}<div class="say"><div class="told">${list.map((q, i) => `<div${i ? '' : ' class="on"'}><h2>${q.h}</h2><p>${q.p}</p></div>`).join('')}</div><div class="names">${list.map((q, i) => `<button type="button" aria-pressed="${!i}">${q.name}</button>`).join('')}</div>${more}</div></section>`;
    const beasts = creatures[c.lang], lands = world[c.lang];
    return `<div class="deck">
<section class="page hero" id="hero">${shot('p-hero', { alt: t('hero.alt'), eager: true })}<div class="say"><h1>${t('hero.h')}</h1><p>${t('hero.lead')}</p><div class="acts">${play}<a class="second" href="${root}site/trailer-${lang}.mp4" data-trailer>${t('hero.trailer')}</a></div></div></section>
${page('lift', 'p-lift')}
${page('meteor', 'p-meteor')}
${page('volcano', 'p-volcano')}
${page('city', 'p-city')}
<section class="page soul" id="soul"><div class="soul-stage" role="img" aria-label="${esc(t('soul.alt'))}"><div class="soul-ground">${[['0', 0], ['half', 0.5], ['1', 1]].map(([n, a]) => pic(root, `soul-${n}`, { tall: `soul-${n}-tall`, sizes: '(max-aspect-ratio: 4/5) 240vw, 160vw' }).replace('<picture', `<picture data-soul="${a}"`)).join('')}</div>${scene('p-lion', { cls: 'soul-still' })}<div class="soul-live"></div></div>
<div class="say"><h2>${t('soul.h')}</h2><p>${t('soul.p')}</p><div class="deeds" role="group" aria-label="${esc(t('soul.deeds'))}" hidden>${Object.entries(DEEDS).map(([k, d]) => `<button type="button" data-deed="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[d[5]]}"/></svg><span>${t(`deed.${k}`)}</span></button>`).join('')}</div></div>
<div class="whisper" aria-live="polite" hidden><img src="${root}site/flaum-calm-256.webp" width="256" height="256" alt="" loading="lazy"><p><b></b> <span></span></p></div></section>
${pick('five', [{ shot: 'p-five', alt: beasts['grow.alt'], h: t('five.h'), p: t('five.p'), name: t('five.all') }, ...KINDS.map((k) => ({ shot: `p-${k}`, alt: beasts[`${k}.alt`], h: beasts[k], p: beasts[`${k}.p`], name: beasts[k].replace(/^\S+ /, '') }))])}
${pick('lands', LANDS.map((l) => ({ shot: `p-${l}`, alt: lands['land.alt'].replace('{land}', landName(l, c.lang)), h: landName(l, c.lang), p: lands[`land.${l}.p`], name: landName(l, c.lang) })))}
${gods(c, { h: t('gods.h'), alt: t('gods.alt'), p: (g) => t(`gods.${g}`) })}
<section class="page end" id="end"><div class="shot">${shore(c, t('end.alt'))}</div><div class="say"><h2>${t('end.h')}</h2><p>${t('end.p')}</p><div class="acts">${play}<a class="second" href="${c.to('how')}">${t('end.how')}</a></div></div></section>
</div>
<script type="application/json" id="says">${JSON.stringify({ close: t('trailer.close'), deeds: Object.fromEntries(Object.entries(DEEDS).map(([k, d]) => [k, [...d.slice(0, 5), t(`say.${k}`)]])), pet: [0.1, 'happy', 'pose', 'russ', 'happy', t('say.pet')], who: { flaum: t('flaum'), russ: t('russ') } }).replaceAll('<', '\\u003c')}</script>`;
  },
};
