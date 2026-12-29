// Four hands over one land, everything else is told by the signs of the game itself: the code of a room, the greetings, sun and moon.
import { GREET_ART } from '../../src/net/greetArt.js';
import text from '../text/together.js';
import { play, scene, screen } from './parts.js';

const RAYS = Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5} 200 200)" d="${i % 2 ? 'M186 66Q196 40 200 26Q204 40 214 66Z' : 'M180 68Q192 34 190 4Q214 34 220 68Z'}"/>`).join('');
const SUN = `<svg class="sun" viewBox="0 0 400 400" aria-hidden="true" fill="#eeb34a"><g class="rays">${RAYS}</g><circle cx="200" cy="200" r="126"/></svg>`;
const MOON = '<svg class="moon" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="126" fill="#d5dfe6"/><g fill="#8796a3"><circle cx="248" cy="150" r="24"/><circle cx="276" cy="222" r="15"/><circle cx="226" cy="262" r="30"/><circle cx="290" cy="180" r="8"/><circle cx="160" cy="170" r="11"/><circle cx="150" cy="236" r="17"/></g></svg>';

export default {
  text,
  body(c) {
    const { t } = c, tell = (n) => `<h3>${t(`${n}.h`)}</h3><p>${t(`${n}.p`)}</p>`;
    return `<section class="four"><div class="shot">${scene(c, 'hands', { alt: t('hands.alt'), eager: true })}</div><div class="say"><h1>${t('h')}</h1><p>${t('p')}</p></div></section>
<section class="room"><h2>${t('link.h')}</h2><p class="code"><span>${t('code').split(' ').join('</span> <span>')}</span></p><p class="note">${t('code.p')}</p><div class="cols"><p>${t('link.p')}</p><p>${t('name.p')}</p></div>${screen(c, 'lobby', t('link.alt'))}</section>
<section class="greet"><div class="say"><h2>${t('2.h')}</h2><p>${t('2.p')}</p></div><ul>${Object.entries(GREET_ART).map(([k, d]) => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${d}"/></svg><b>${t(`greet.${k}`)}</b></li>`).join('')}</ul></section>
<section class="teams"><div>${SUN}<h2>${t('sun.h')}</h2><p>${t('sun.p')}</p></div><div>${MOON}<h2>${t('moon.h')}</h2><p>${t('moon.p')}</p></div></section>
<section class="table"><h2>${t('play.h')}</h2><ul>${[1, 3, 4, 5, 6].map((n) => `<li>${tell(n)}</li>`).join('')}</ul></section>
<section class="last">${play(c)}</section>`;
  },
};
