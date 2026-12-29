// Red-green blindness: what the interface tells by red also has a form of its own, or a clear difference of lightness.
import { readFileSync } from 'node:fs';
import { afterAll, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { I18nPlugin, i18n } from '../../src/i18n/index.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { BODIES } from '../../src/ui/art/bodies.js';
import { ICONS as LINES } from '../../src/ui/art/icons.js';
import CheckList from '../../src/ui/editor/CheckList.vue';
import WorldEditor from '../../src/ui/editor/WorldEditor.vue';
import { ICONS } from '../../src/ui/editor/icons.js';
import ToolBar from '../../src/ui/hud/ToolBar.vue';

const before = i18n.lang;
afterAll(() => { i18n.lang = before; });
async function render(comp, props, patch = {}) {
  i18n.lang = 'de';
  const app = createSSRApp({ render: () => h({ ...comp, data() { return { ...comp.data?.call(this), ...patch }; } }, props) }).use(I18nPlugin);
  app.config.warnHandler = (m) => { throw new Error(m); };
  return renderToString(app);
}
const signs = (html, icons) => Object.keys(icons).filter((k) => icons[k] && html.includes(`d="${icons[k]}"`));
const warn = { level: 'warn', code: 'unreachable', params: { kind: 'relic', name: '', relic: 'bowl' } }, error = { level: 'error', code: 'noHome', params: {} };

it('editor: the button of the check has another sign for a hint than for an error', async () => {
  const { world } = startWorld('island'), button = async (problems) => signs((await render(WorldEditor, {}, { starting: false, open: true, world, problems })).match(/<button[^>]*data-test="ed-check"[^]*?<\/button>/)[0], ICONS);
  expect(await button([])).toEqual(['ok']);
  expect(await button([warn])).toEqual(['warn']);
  expect(await button([warn, error])).toEqual(['error']);
});
it('editor: so has every line of the list', async () => {
  const rows = (await render(CheckList, { problems: [warn, error] })).match(/<li>[^]*?<\/li>/g).map((r) => signs(r, ICONS));
  expect(rows).toEqual([['error'], ['warn']]);
});
it('a field on poor ground: an arrow down, on good ground up, on ordinary ground none', async () => {
  const sign = async (y) => { const html = (await render(ToolBar, { engine: {}, info: { name: 'build', type: 'field', yield: y } })).match(/data-test="field-yield"[^]*?<\/span>/)[0]; return ['up', 'down'].filter((k) => !BODIES[k] && html.includes(LINES[k])); };
  expect([await sign(870), await sign(1000), await sign(1200)]).toEqual([['down'], [], ['up']]);
});

// ---------- colours ----------

const css = (f) => readFileSync(new URL(`../../src/styles/${f}.css`, import.meta.url), 'utf8'), main = css('main'), hud = css('hud');
const read = (start) => Object.fromEntries([...main.slice(main.indexOf(start), main.indexOf('\n}', main.indexOf(start))).matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const LIGHT = read(':root {'), DARK = { ...LIGHT, ...read(":root[data-side='dark'] {") };
/** Machado, Oliveira, Fernandes 2009, full strength */
const EYES = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
};
const seen = (hex, m) => { const c = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), [r, g, b] = m.map((row) => Math.max(0, row.reduce((s, v, i) => s + v * c[i], 0))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b, m) => { const [x, y] = [seen(a, m), seen(b, m)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

it.each(Object.entries(EYES))('the dashes of a platoon in flight stand out by lightness, chosen or not: %s', (_, m) => {
  const name = (rule) => hud.slice(hud.indexOf(rule)).split('}')[0].match(/border(?:-color)?: [^;]*?(?:var\(--([\w-]+)\)|(currentColor))/), idle = name('.troop.flee::after'), chosen = name(".troop.flee[aria-pressed='true']::after");
  for (const v of [LIGHT, DARK]) { expect(contrast(v[idle[1]], v.stone, m)).toBeGreaterThan(3); expect(chosen?.[2]).toBe('currentColor'); expect(contrast(v.stone, v.bronze, m)).toBeGreaterThan(3); }
});
it('… and inside the green ring of the platoons that can be tapped: on it red dashes would vanish', () => {
  for (const m of Object.values(EYES)) expect(contrast(LIGHT.red, LIGHT.leaf, m)).toBeLessThan(2);
  const ring = Number(/\.troop\.over, \.troop\.partner \{ box-shadow: inset 0 0 0 (\d+)px/.exec(hud)[1]), inset = Number(/\.troop\.flee:is\(\.over, \.partner\)::after \{ inset: (\d+)px/.exec(hud)?.[1]);
  expect(inset).toBeGreaterThan(ring);
});

/** The rings of a plate: [inset?, width, colour] from the last rule that gives them for exactly these classes */
const rings = (rule) => [...hud.slice(hud.indexOf(rule)).split('}')[0].matchAll(/(inset )?0 0 0 (\d+)px var\(--([\w-]+)\)/g)].map((m) => [!!m[1], Number(m[2]), m[3]]);
it('a platoon that attacks has two lines around it, one that can be tapped for merging has one', () => {
  const attack = '.troop:is(.attack, .siege, .conquer)', both = `${attack}:is(.over, .partner)`;
  expect(rings('.troop.over, .troop.partner')).toEqual([[true, 3, 'leaf']]);
  // the plate between them keeps the lines apart on every ground
  expect(rings(`${attack} {`)).toEqual([[true, 2, 'text'], [false, 2, 'stone'], [false, 4, 'text']]);
  expect(rings(`${both} {`)).toEqual([[true, 3, 'leaf'], [false, 2, 'stone'], [false, 4, 'text']]);
  // the row cuts off what is farther out than its rim, and neighbours keep apart
  const [, gap, rim] = /\.troop-row \{ display: flex; gap: (\d+)px;[^}]*?padding: (\d+)px/.exec(hud).map(Number);
  expect(rim).toBeGreaterThanOrEqual(4); expect(gap).toBeGreaterThan(8);
});
