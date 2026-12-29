import text from '../text/privacy.js';
import { esc } from '../html.js';

export default {
  text,
  body(c) {
    const { t } = c, part = (k, more = '') => `<section><h2>${t(`${k}.h`)}</h2><div><p>${t(`${k}.p`, { host: esc(c.has.legal?.host ?? t('host.none')) })}</p>${more}</div></section>`;
    return `<header class="title"><h1>${esc(t('h'))}</h1><p>${t('p')}</p></header><div class="quiet">${part('device', `<ul>${text[c.lang]['device.list'].map((x) => `<li>${x}</li>`).join('')}</ul>`)}${part('host')}${c.has.rooms ? part('rooms') : ''}${part('rights', c.has.legal ? `<p>${t('rights.contact')}</p>` : '')}</div>`;
  },
};
