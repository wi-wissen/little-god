// Five animals in one meadow: they grow while the visitor scrolls, then they take after him (films, site/main.js). Then each at what it does best.
import text from '../text/creatures.js';
import { aside, play, scene } from './parts.js';

const SPECIES = ['lion', 'wolf', 'cow', 'tiger', 'ape'], FACES = { lion: 'happy', wolf: 'calm', cow: 'happy', tiger: 'worried', ape: 'against' };

export default {
  text,
  body(c) {
    const { t, root } = c, film = (name) => `<video muted playsinline preload="none" aria-hidden="true" tabindex="-1" data-wide="${root}site/${name}.mp4" data-tall="${root}site/${name}-tall.mp4"></video>`;
    return `<section class="grow" data-step="0"><div class="stay"><div class="pin">
<div class="views">${scene(c, 'cubs', { eager: true })}${scene(c, 'giants', { alt: t('grow.alt') })}${scene(c, 'spoiled')}${film('grow')}${film('turn')}</div>
<div class="say"><div class="on"><h1>${t('h')}</h1><p>${t('p')}</p></div><div><h2>${t('big.h')}</h2><p>${t('big.p')}</p></div><div><h2>${t('soul.h')}</h2><p>${t('soul.p')}</p></div></div>
</div></div></section>
${SPECIES.map((s) => `<section class="one ${s}" id="${s}"><div class="stay"><div class="pin"><div class="shot">${scene(c, `pose-${s}`, { alt: t(`${s}.alt`) })}</div><div class="say"><h2>${t(s)}</h2><p>${t(`${s}.p`)}</p>${aside(c, 'russ', FACES[s], t(`${s}.russ`))}</div></div></div></section>`).join('\n')}
<section class="learn"><div class="shot">${scene(c, 'learn', { alt: t('learn.alt'), sizes: '(max-width: 860px) 100vw, 50vw' })}</div><div class="say"><h2>${t('learn.h')}</h2><ol>${[1, 2, 3, 4].map((n) => `<li><h3>${t(`learn.${n}.h`)}</h3><p>${t(`learn.${n}.p`)}</p></li>`).join('')}</ol></div></section>
<section class="jobs"><h2>${t('jobs.h')}</h2><ul>${[1, 2, 3, 4, 5].map((n) => `<li>${t(`jobs.${n}`)}</li>`).join('')}</ul><p>${t('jobs.p')}</p></section>
<section class="last"><h2>${t('end.h')}</h2>${play(c)}</section>`;
  },
};
