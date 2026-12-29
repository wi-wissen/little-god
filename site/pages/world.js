// The voyage: eight lands, each a page that fills the window with what happens there (site/deck/). Then who lives there.
import text from '../text/world.js';
import { pic } from '../html.js';
import { gods, page, play, screen } from './parts.js';
import { LANDS, landName } from './chart.js';

const FOLK = ['lindra', 'fjell', 'seidin', 'ash'];

export default {
  text,
  body(c) {
    const { t, root } = c;
    return `<div class="deck">
${page(c, 'sail', 'shore', { h: t('h'), p: t('p'), first: true })}
${LANDS.map((l, i) => page(c, l, `p-${l}`, { alt: t('land.alt', { land: landName(l, c.lang) }), h: `<small>${i + 1}</small> ${landName(l, c.lang)}`, p: t(`land.${l}.p`) })).join('\n')}
${gods(c, { h: t('gods.h'), alt: t('gods.alt'), p: (g) => t(`${g}.p`) })}
<section class="page folk" id="folk"><div class="say"><h2>${t('folk.h')}</h2><ul>${FOLK.map((f) => `<li>${pic(root, `folk-${f}`, { alt: t('folk.alt', { who: t(f) }), sizes: '(max-width: 860px) 50vw, 26vw' })}<h3>${t(f)}</h3><p>${t(`${f}.p`)}</p></li>`).join('')}</ul></div></section>
<section class="page build" id="build"><div class="say"><div><h2>${t('build.h')}</h2><p>${t('build.p')}</p><div class="acts">${play(c)}<a class="second" href="${c.to('play')}?editor=1">${t('build.go')}</a></div></div>${screen(c, 'editor', t('build.alt'))}</div></section>
</div>`;
  },
};
