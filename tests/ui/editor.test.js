// Panels of the world editor without a browser: every text and icon exists in both languages, worlds are kept and found again.
import { afterAll, describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { check } from '../../src/sim/editor/check.js';
import { change, place } from '../../src/sim/editor/edit.js';
import { Show } from '../../src/sim/editor/show.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { hashOf, writeWorld } from '../../src/sim/editor/world.js';
import { I18nPlugin, has, i18n } from '../../src/i18n/index.js';
import CheckList from '../../src/ui/editor/CheckList.vue';
import LandPanel from '../../src/ui/editor/LandPanel.vue';
import StartPanel from '../../src/ui/editor/StartPanel.vue';
import ThingPanel from '../../src/ui/editor/ThingPanel.vue';
import ToolPanel from '../../src/ui/editor/ToolPanel.vue';
import { ICONS } from '../../src/ui/editor/icons.js';
import { PARTS, TOOLS, settingsOf } from '../../src/ui/editor/tools.js';
import { Worlds, nameOf, teachNames } from '../../src/ui/editor/worlds.js';

const M = 1000, before = i18n.lang;
afterAll(() => { i18n.lang = before; });

async function render(comp, props, lang = 'de') {
  i18n.lang = lang;
  const missing = [], app = createSSRApp({ render: () => h(comp, props) }).use(I18nPlugin), { $t } = app.config.globalProperties;
  app.config.warnHandler = (m) => { throw new Error(m); };
  app.config.globalProperties.$t = (k, p) => { if (!has(k)) missing.push(k); return $t(k, p); };
  const html = await renderToString(app);
  expect(missing).toEqual([]);
  expect(html).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}|<path d=""/);
  return html;
}
const both = async (comp, props) => { await render(comp, props, 'en'); return render(comp, props, 'de'); };

describe('panels', () => {
  it('tools: each with its icon, its words and a tool for the view', async () => {
    for (const part of ['ground', 'things']) {
      await both(ToolPanel, { part, memory: {} });
      for (const t of TOOLS[part]) {
        expect(ICONS[t.id], t.id).toBeTruthy();
        const html = await both(ToolPanel, { part, active: t.id, memory: {} }), tool = t.make(settingsOf(t));
        expect(html.includes('ed-width')).toBe(!!t.r);
        expect(['brush', 'put', 'sow', 'clear']).toContain(tool.kind);
        if (t.r) expect(tool.r).toBe(t.r[2]);
        if (t.id === 'river') {
          expect(html).toContain('ed-bed-dry');
          expect(tool.dry).toBe(false);
          expect(t.make({ ...settingsOf(t), bed: 'dry' }).dry).toBe(true);
        }
      }
    }
    for (const p of PARTS) expect(has(`editor.part.${p}`)).toBe(true);
  });
  it('things, land, start', async () => {
    const { world } = startWorld('chance', { seed: 4 }), seen = new Set();
    for (const thing of world.things) { const key = `${thing.kind}${Math.sign(thing.god ?? 0)}`; if (!seen.has(key)) { seen.add(key); await both(ThingPanel, { thing }); } }
    expect(await both(ThingPanel, { thing: { ...world.things.find((t) => t.god > 0), seat: 1 } })).toContain('übernimmt der Computer');
    for (const kind of ['relic', 'place', 'prop']) { const p = place(world, { kind, x: M, z: M }); await both(ThingPanel, { thing: p.world.things.at(-1) }); }
    expect(await both(LandPanel, { world })).toContain('kommt, wie es will');
    expect(await both(LandPanel, { world: startWorld('cove').world })).toContain('Gewitter');
    expect(await both(StartPanel, { worlds: [{ id: 'a', name: '', at: 1e12 }], note: 'x' })).toContain('Ohne Namen');
  });
  it('every problem has its words', async () => {
    const { world, grids } = startWorld('island'), put = (w, o) => place(w, o).world, C = 256 * M;
    let bad = put(put(world, { kind: 'town', x: 40 * M, z: 40 * M }), { kind: 'town', x: C + 30 * M, z: C });
    bad = put(put(put(bad, { kind: 'place', x: C, z: C, name: 'home' }), { kind: 'relic', relic: 'bowl', x: 10 * M, z: 10 * M }), { kind: 'relic', relic: 'bowl', x: 256 * M, z: 20 * M });
    bad = put(put(put(bad, { kind: 'tree', x: 10 * M, z: 90 * M }), { kind: 'herd', x: 10 * M, z: 70 * M }), { kind: 'rock', x: 0, z: 0 });
    const list = [...check(bad, new Show(bad, grids).sim), { level: 'error', code: 'noHome', params: {} }, { level: 'warn', code: 'unreachable', params: { kind: 'relic', name: '', relic: 'bowl' } }];
    expect([...new Set(list.map((p) => p.code))].sort()).toEqual(['drowned', 'herdWet', 'noHome', 'outside', 'overlap', 'relicTwice', 'relicWet', 'townWet', 'twice', 'unreachable']);
    const html = await both(CheckList, { problems: list });
    expect(html).toContain('steht im Wasser'); expect(html).toContain('„Neu-Lindra“'); expect(html).toContain('„Schale“ gibt es zweimal');
    expect(html.lastIndexOf('Fehler:')).toBeLessThan(html.indexOf('Hinweis:'));
    await both(CheckList, { problems: [] });
  });
});

describe('worlds in the browser', () => {
  it('written, listed, read, removed', async () => {
    const map = new Map(), env = { localStorage: { setItem: (k, v) => map.set(k, v), getItem: (k) => map.get(k) ?? null, removeItem: (k) => map.delete(k) } }, store = new Worlds(env), state = startWorld('island');
    state.grids.heights[9] += 5;
    expect(await store.write('a', state, 5)).toBe(true);
    expect(await store.write('b', { ...state, world: { ...state.world, name: 'B' } }, 9)).toBe(true);
    expect((await store.list()).map((w) => [w.id, w.name])).toEqual([['b', 'B'], ['a', '']]);
    const back = await new Worlds(env).read('a');
    expect(hashOf(writeWorld(back.world, back.grids))).toBe(hashOf(writeWorld(state.world, state.grids)));
    await store.remove('b');
    expect((await store.list()).map((w) => w.id)).toEqual(['a']);
    await expect(store.read('b')).rejects.toMatchObject({ code: 'damaged' });
  });
  it('a full browser says so', async () => {
    const env = { localStorage: { setItem: (k) => { if (!k.endsWith('test')) throw new Error('quota'); }, getItem: () => null, removeItem: () => {} } };
    expect(await new Worlds(env).write('a', startWorld('sea'))).toBe(false);
  });
  it('names of towns are known in the game too', () => {
    const { world } = startWorld('island'), home = world.things[0];
    teachNames(change(world, home.id, { name: 'Alter_Hain' }));
    expect(has('town.Alter_Hain')).toBe(true);
    expect([nameOf('Alter_Hain'), nameOf('Tiefes_Tal')]).toEqual(['Alter Hain', 'Tiefes Tal']);
  });
});
