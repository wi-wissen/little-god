// Name and address come from the environment (LEGAL_…, see .env.example), never from the repository; without them there is no such page.

import { esc, mail } from '../html.js';

export default {
  text: {
    en: { title: '{name} – Legal notice', description: 'Who is responsible for {name}.', h: 'Legal notice', p: 'Plenty of gods in this game. Responsible for the website is a human being.', who: 'Responsible for this website', mail: 'E-mail', host: 'The pages are delivered by', fonts: 'Fonts', art: 'Besley and Figtree, both under the SIL Open Font License 1.1.', data: 'What happens to your data is told in the <a href="{to}">privacy notice</a>.' },
    de: { title: '{name} – Impressum', description: 'Wer für {name} verantwortlich ist.', h: 'Impressum', p: 'Götter gibt es in diesem Spiel genug. Für die Website ist ein Mensch verantwortlich.', who: 'Verantwortlich für diese Website', mail: 'E-Mail', host: 'Die Seiten liefert aus', fonts: 'Schriften', art: 'Besley und Figtree, beide unter der SIL Open Font License 1.1.', data: 'Was mit deinen Daten passiert, steht im <a href="{to}">Datenschutz</a>.' },
  },
  body: (c) => {
    const { t, to, has: { legal } } = c;
    return `<header class="title"><h1>${t('h')}</h1><p>${t('p')}</p></header><div class="quiet">
<section><h2>${t('who')}</h2><div><address>${[legal.name, ...legal.address].map(esc).join('<br>')}</address><p>${t('mail')}: ${mail(legal.email)}</p></div></section>
${legal.host ? `<section><h2>${t('host')}</h2><p>${esc(legal.host)}</p></section>` : ''}<section><h2>${t('fonts')}</h2><div><p>${t('art')}</p><p>${t('data', { to: to('privacy') })}</p></div></section></div>`;
  },
};
