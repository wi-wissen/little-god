// The window of the saved games without and with a server.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { DICTS, I18nPlugin, i18n } from '../../src/i18n/index.js';
import CloudSaves from '../../src/ui/menu/CloudSaves.vue';
import SaveSlots from '../../src/ui/menu/SaveSlots.vue';

const saves = [{ slot: '1', land: 'beach', tick: 5000, people: 12, at: 1e12, broken: false }, { slot: '2', land: '', tick: 0, people: 0, at: 0, broken: true }], store = {};
async function render(comp, props, patch = {}) {
  let html = '';
  for (const lang of ['de', 'en']) {
    i18n.lang = lang;
    const app = createSSRApp({ render: () => h({ ...comp, data() { return { ...comp.data.call(this), ...patch }; } }, props) }).use(I18nPlugin), { $t } = app.config.globalProperties;
    app.config.warnHandler = (m) => { throw new Error(m); };
    app.config.globalProperties.$t = (k, p) => { expect([k, k in DICTS.en]).toEqual([k, true]); return $t(k, p); };
    html = await renderToString(app);
    expect(html).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}/);
  }
  return html;
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('window of the saved games', () => {
  it('without a server it is complete: files in and out, and no word about a server', async () => {
    for (const mode of ['load', 'save']) {
      const html = await render(SaveSlots, { mode, saves, store });
      expect([html.includes('data-test="export-1"'), html.includes('data-test="export-2"'), html.includes('data-test="import"')]).toEqual([true, false, mode === 'load']);
      expect(html).not.toMatch(/server|cloud|passkey/i);
    }
  });
  it('with a server there is one more button', async () => {
    vi.stubGlobal('location', { search: '?rooms=ws://127.0.0.1:8787/ws', href: 'http://localhost/' });
    expect(await render(SaveSlots, { mode: 'load', saves, store })).toContain('data-test="cloud-open"');
  });
  it('names from outside stay text', async () => {
    const html = await render(SaveSlots, { mode: 'load', saves, store }, { incoming: { head: { land: '<img src=x>', tick: 1, people: 2, at: 3 } } });
    expect(html).not.toContain('<img');
    expect(html).toContain('data-test="incoming-cancel"');
  });
  it('the side of the server: signed out, all states of a place, questions', async () => {
    const there = (slot, more) => ({ slot, rev: 'r', version: 1, land: 'cove', tick: 9000, people: 3, at: 2e12, bytes: 6e5, expiresAt: 3e12, ...more }), props = { store, saves };
    expect(await render(CloudSaves, props, { able: true })).toContain('data-test="cloud-make"');
    expect(await render(CloudSaves, props, { able: false })).not.toContain('data-test="cloud-make"');
    const data = { signed: true, loaded: true, days: 180, keys: 2 };
    expect(await render(CloudSaves, { store, saves: [] }, data)).not.toContain('<article');
    let html = await render(CloudSaves, props, { ...data, cloud: [there('1'), there('auto'), there('3', { version: 9 })], ask: '1', leaving: true, others: 2 });
    expect([html.match(/<article/g).length, html.includes('data-test="both-here"'), html.includes('data-test="cloud-delete-yes"')]).toEqual([3, true, true]);
    html = await render(CloudSaves, props, { ...data, cloud: [there('1', { at: 1e12 })], synced: { 1: { rev: 'r', at: 1e12 } } });
    expect([html.includes('data-test="up"'), html.includes('data-test="down"'), html.includes('data-test="drop"')]).toEqual([false, false, true]);
    for (const busy of ['cloud.busy', 'cloud.busy.make', 'save.checking']) await render(CloudSaves, props, { ...data, busy });
  });
});
