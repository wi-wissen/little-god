// A voyage: eight lands as they rise out of the sea, all with the same horizon, from one morning to the next (site/main.js lets them glide past). Then who lives there.
import text from '../text/world.js';
import { pic } from '../html.js';
import { play, scene, screen } from './parts.js';
import { LANDS, landName } from './chart.js';

const GODS = ['hromm', 'ioshi', 'tezca'], FOLK = ['lindra', 'fjell', 'seidin', 'ash'];

export default {
  text,
  body(c) {
    const { t, root } = c;
    return `<section class="sail" id="sail" style="--n:${LANDS.length}"><div class="pin">
<header><h1>${t('h')}</h1><p>${t('p')}</p></header>
<ol>${LANDS.map((l, i) => `<li id="${l}"${i ? '' : ' class="on"'}>${scene(c, `sail-${l}`, { alt: t('land.alt', { land: landName(l, c.lang) }), eager: !i })}<div><h2><span>${i + 1}</span> ${landName(l, c.lang)}</h2><p>${t(`land.${l}.p`)}</p></div></li>`).join('')}</ol>
<nav aria-label="${t('sail')}">${LANDS.map((l) => `<a href="#${l}" aria-label="${t('sail.go', { land: landName(l, c.lang) })}"></a>`).join('')}</nav>
</div></section>
<section class="gods"><header><h2>${t('gods.h')}</h2><p>${t('gods.p')}</p></header>
${GODS.map((g) => `<div class="${g}">${pic(root, `hand-${g}`, { alt: t('god.alt', { who: t(g) }), sizes: '(max-width: 860px) 90vw, 50vw' })}<div><h3>${t(g)}</h3><p>${t(`${g}.p`)}</p></div></div>`).join('\n')}</section>
<section class="folk"><h2>${t('folk.h')}</h2><ul>${FOLK.map((f) => `<li>${pic(root, `folk-${f}`, { alt: t('folk.alt', { who: t(f) }), sizes: '(max-width: 860px) 50vw, 26vw' })}<h3>${t(f)}</h3><p>${t(`${f}.p`)}</p></li>`).join('')}</ul></section>
<section class="build" id="build"><div class="say"><h2>${t('build.h')}</h2><p>${t('build.p')}</p><p>${t('build.2.p')}</p><p class="note">${t('build.note')}</p><p class="acts">${play(c)}<a class="plate" href="${c.to('play')}?editor=1">${t('build.go')}</a></p></div>${screen(c, 'editor', t('build.alt'))}</section>`;
  },
};
