// The home page: seven scenes, most of them pinned while the visitor scrolls through them (site/home/home.js). Without script they stand one below the other.
import { LINES, STAGES } from '../home/take.js';
import text from '../text/home.js';
import { esc, pic } from '../html.js';
import { ICONS } from '../../src/ui/art/icons.js';
import { LANDS, landName } from './chart.js';

const DO = ['lift', 'rain', 'city', 'sun', 'meteor', 'wonder'];
/** How far each deed pulls the soul to its end (− bad), what the creature does about it while small and when large, who has something to say, with which face, and the sign on the button */
export const DEEDS = { heal: [0.5, 'happy', 'pose', 'russ', 'worried', 'm_heal'], throw: [-0.5, 'throw', 'throw', 'flaum', 'worried', 'd_throw'], wood: [0.45, 'dance', 'curious', 'russ', 'against', 'plantMarket'], sheep: [-0.45, 'eat', 'eat', 'flaum', 'against', 'altar'], guests: [0.5, 'wave', 'wave', 'russ', 'worried', 'need_home'], war: [-0.55, 'roar', 'roar', 'flaum', 'calm', 'flag'] };
/** What the two say, one after the other, and the faces both of them make while it is said [who, text, Fluff, Soot] */
const TALK = [['flaum', 'f1', 'calm', 'against'], ['russ', 'r1', 'worried', 'happy'], ['flaum', 'f2', 'happy', 'calm'], ['russ', 'r2', 'against', 'happy']], FACES = ['calm', 'happy', 'worried', 'against'];
/** The lit windows of the picture of the night, in share of the picture [x, y, radius], in the order in which they go out; the last one stays */
export const LIGHTS = {
  wide: [[2.7, 68, 6], [29.3, 73.1, 9], [14, 69, 4.5], [58.4, 84.9, 3], [19, 65.8, 2.5], [23.9, 90.8, 4], [12.5, 82.1, 3], [96.8, 64.4, 3], [17.5, 73.5, 2.5], [41.5, 78.9, 2], [90.7, 86.8, 4]],
  tall: [[2.4, 72.8, 5], [74.3, 98, 16], [36, 70.8, 4], [19.7, 76, 4], [91.9, 71.8, 10], [23.8, 86.7, 6], [12.2, 75.7, 4], [85.6, 87, 8]],
};

export default {
  text, entry: '/site/home/home.js',
  head: (c) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: c.name, description: c.t('description'), inLanguage: ['en', 'de'], genre: ['God game', 'Strategy', 'Simulation'], gamePlatform: ['Web browser', 'Desktop', 'Mobile'], playMode: c.pages.includes('together') ? ['SinglePlayer', 'MultiPlayer'] : ['SinglePlayer'], ...(c.has.site ? { url: c.has.site } : {}) }).replaceAll('<', '\\u003c')}</script>`,
  body(c) {
    const { t, root } = c, scene = (name, o = {}) => pic(root, name, { tall: `${name}-tall`, sizes: '100vw', ...o }), face = (who, m) => `<img src="${root}site/${who}-${m}-256.webp" width="256" height="256" alt="" loading="lazy" decoding="async" data-face="${who}-${m}">`;
    const play = (key = 'play') => `<a class="play" href="${c.to('play')}">${t(key)}</a>`, lights = (form) => LIGHTS[form].map(([x, y, r], i, all) => `<i class="${form}" style="--x:${x};--y:${y};--r:${r};--n:${(i / all.length).toFixed(3)}"${i === all.length - 1 ? ' data-last' : ''}></i>`).join('');
    return `<script>addEventListener('scroll', () => document.documentElement.classList.add('went'), { once: true, passive: true });</script>
<section class="hero slide" id="hero"><div class="stay"><div class="pin">
<div class="shot">${scene('hero', { alt: t('hero.alt'), eager: true })}<video class="film" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-wide="${root}site/hero.mp4" data-tall="${root}site/hero-tall.mp4"></video></div>
<div class="say"><h1>${t('hero.h')} <span>${t('hero.sub')}</span></h1><p>${t('hero.lead')}</p>${play()}</div>
</div></div></section>

<section class="soul slide" id="soul" style="--deeds:${DO.length}"><div class="stay"><div class="pin">
<div class="soul-stage" role="img" aria-label="${esc(t('soul.alt'))}"><div class="soul-ground">${[['1', 1], ['half', 0.5], ['0', 0]].map(([n, a]) => pic(root, `soul-${n}`, { tall: `soul-${n}-tall`, sizes: '(max-aspect-ratio: 4/5) 240vw, 160vw' }).replace('<picture', `<picture data-soul="${a}"`)).join('')}</div>${scene('take-0', { cls: 'soul-still' })}<div class="soul-live"></div></div>
<div class="words">${LINES.map(([k, from, to], i) => `<${i ? 'p' : 'h2'} class="word" data-from="${from}" data-to="${to}">${t(`take.${k}`)}${k === 'you' ? `<small>${t('soul.kinds')} <a href="${c.to('creatures')}">${t('soul.more')}</a></small>` : ''}</${i ? 'p' : 'h2'}>`).join('')}</div>
<div class="deeds" role="group" aria-label="${esc(t('soul.deeds'))}" hidden>${Object.keys(DEEDS).map((k) => `<button type="button" data-deed="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[DEEDS[k][5]]}"/></svg>${t(`deed.${k}`)}</button>`).join('')}</div>
<div class="whisper" aria-live="polite" hidden><img src="${root}site/flaum-calm-256.webp" width="256" height="256" alt="" loading="lazy"><p><b></b> <span></span></p></div>
<script type="application/json" id="says">${JSON.stringify({ who: { flaum: t('flaum'), russ: t('russ') }, deeds: Object.fromEntries(Object.entries(DEEDS).map(([k, d]) => [k, [...d.slice(0, 5), t(`say.${k}`)]])), pet: [0, '', '', 'flaum', 'happy', t('say.pet')] }).replaceAll('<', '\\u003c')}</script>
</div></div>
<noscript><video class="take-film" src="${root}site/take.mp4" width="960" height="540" autoplay muted loop playsinline controls></video></noscript>
<ol class="ages">${STAGES.map((_, i) => `<li>${pic(root, `age-${i}`, { sizes: '(max-width: 860px) 50vw, 33vw' })}<p>${t(`stage.${i}`)}</p></li>`).join('')}</ol></section>

<section class="do slide" id="do" style="--steps:${DO.length}"><div class="stay"><div class="pin">
<ol class="views">${DO.map((k, i) => `<li class="view ${k}" id="do-${k}">${scene(`do-${k}`, { alt: t(`do.${k}.alt`) })}<div class="tell">${i ? '' : `<h2>${t('do.h')}</h2>`}<h3>${t(`do.${k}.h`)}</h3><p>${t(`do.${k}.p`)}</p></div></li>`).join('')}</ol>
</div></div></section>

<section class="voices slide" id="voices"><div class="stay"><div class="pin">
<div class="duo" data-now="flaum" data-f="calm" data-r="calm">${['flaum', 'russ'].map((who) => `<div class="${who}" role="img" aria-label="${esc(t(`voices.${who}.alt`))}">${FACES.map((m) => `<picture class="${m}"><source srcset="${root}site/voice/${who}-${m}.avif" type="image/avif"><img src="${root}site/voice/${who}-${m}.webp" width="880" height="880" alt="" loading="lazy" decoding="async"></picture>`).join('')}</div>`).join('')}</div>
<div class="talk"><h2>${t('voices.h')}</h2><p>${t('voices.p')}</p>
<dl>${TALK.map(([who, k, f, r]) => `<div class="${who}" data-f="${f}" data-r="${r}"><dt>${t(who)}</dt><dd>${t(`voices.${k}`)}</dd></div>`).join('')}</dl></div>
</div></div></section>

<section class="gods" id="gods">
<div class="head"><h2>${t('gods.h')}</h2><p>${t('gods.p')}</p></div>
<ul class="three" data-tag="${esc(t('drawn'))}">${['hromm', 'ioshi', 'tezca'].map((g) => `<li>${pic(root, `god-${g}-good`, { sizes: '(max-width: 860px) 100vw, 34vw' })}<div><h3>${t(g)}</h3><p>${t(`gods.${g}`)}</p></div></li>`).join('')}</ul>
<div class="sea"><ol>${LANDS.map((id) => `<li>${pic(root, `land-${id}`, { alt: t('map.alt', { land: landName(id, c.lang) }), sizes: '(max-width: 860px) 46vw, 24vw' })}<b>${landName(id, c.lang)}</b></li>`).join('')}</ol>
<p>${t('gods.win')} <a href="${c.to('world')}">${t('gods.more')}</a></p></div>
</section>

<section class="fade" id="fade" style="${['wide', 'tall'].map((f) => `--${f}-x:${LIGHTS[f].at(-1)[0]};--${f}-y:${LIGHTS[f].at(-1)[1]}`).join(';')}"><div class="pin">
<div class="night">${scene('night', { alt: t('fade.alt') })}<div class="lights wide" aria-hidden="true" style="background-image:url('${root}site/night-lit-1920.webp')">${lights('wide')}</div><div class="lights tall" aria-hidden="true" style="background-image:url('${root}site/night-lit-tall-1080.webp')">${lights('tall')}</div></div>
<div class="dawn">${scene('dawn', { alt: t('end.alt') })}</div>
${[['1', 0, 0.2], ['2', 0.19, 0.4], ['3', 0.39, 0.62], ['4', 0.61, 0.84]].map(([n, from, till]) => `<p class="line" data-from="${from}" data-to="${till}">${t(`fade.${n}`)}</p>`).join('')}
<div class="end"><h2>${t('end.h')}</h2><p>${t('end.p')}</p>${play('end.play')}</div>
</div></section>`.replace(/\n+/g, '\n');
  },
};
