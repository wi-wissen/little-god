// The name of a land and the years of the journey stand over it for a moment when it begins, not when a saved game goes on.
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, it } from 'vitest';
import { DICTS, I18nPlugin, i18n } from '../../src/i18n/index.js';
import LandTitle from '../../src/ui/hud/LandTitle.vue';

const show = (no, tick, on = 1) => { const engine = { sim: { tick, def: { no }, sys: { goals: { on } } } }; const app = createSSRApp(LandTitle, { engine, land: 'x' }); app.use(I18nPlugin); return renderToString(app); };
it('name and years, in both languages; no years in land 1, nothing later on or without a story', async () => {
  for (const lang of ['de', 'en']) {
    i18n.lang = lang;
    for (let no = 2; no <= 8; no++) { const html = await show(no, 1); for (const k of ['chapter', 'elapsed']) expect(html).toContain(DICTS[lang][`l${no}.${k}`]); }
    expect(await show(1, 1)).toContain(DICTS[lang]['l1.chapter']); expect(await show(1, 1)).not.toContain('<span');
  }
  for (const html of [await show(3, 500), await show(3, 1, 0), await show('own', 1)]) expect(html).not.toContain('land-title');
});
