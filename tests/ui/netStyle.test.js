// Playing together in marble and ink: its words are readable on both sides, no colour of its own, and every text follows the chosen size.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BANNERS } from '../../src/net/banners.js';

const file = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8'), main = file('styles/main.css'), enter = file('ui/net/EnterCode.vue');
const css = `${file('ui/net/net.css')}\n${enter.slice(enter.indexOf('<style>') + 7, enter.indexOf('</style>'))}`.replace(/\/\*[^]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, name, body]) => ({ name: name.trim(), body }));
const tokens = (start) => Object.fromEntries([...main.slice(main.indexOf(start), main.indexOf('\n}', main.indexOf(start))).matchAll(/--([\w-]+): (#[0-9a-f]{6}|var\(--[\w-]+\))/g)].map((m) => [m[1], m[2]]));
const LIGHT = tokens(':root {'), DARK = { ...LIGHT, ...tokens(":root[data-side='dark'] {") };
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const word = (body, what) => body.match(new RegExp(`(?:^|[;\\s])${what}: var\\(--([\\w-]+)\\)`))?.[1];

it.each([['light', LIGHT], ['dark', DARK]])('words on what lies behind them, %s side', (_, v) => {
  const low = [], of = (n) => (v[n].startsWith('#') ? v[n] : of(v[n].slice(6, -1)));
  for (const { name, body } of rules) {
    const fore = word(body, 'color'), back = word(body, 'background');
    if (!fore) continue;
    // Without a ground of its own a word stands on the plate or on a tile
    for (const b of back ? [back] : ['stone', 'stone-2']) if (contrast(of(fore), of(b)) < 4.5) low.push([name, fore, b]);
  }
  expect(low).toEqual([]);
});
it('only the colours of the interface: neutral ink and the ground of the portraits', () => {
  expect([...new Set(css.match(/#[0-9a-f]{3,8}\b/g))].sort()).toEqual(['#22262c', '#b7a9ad']);
});
it('signs stand out on the colour of every god', () => { for (const c of BANNERS) expect(contrast('#22262c', c), c).toBeGreaterThan(3); });
it('every text follows the chosen size', () => {
  const fixed = [];
  for (const { name, body } of rules) for (const [, d] of body.matchAll(/(?:^|[;\s])font(?:-size)?: ([^;]*)/g)) if (/[1-9]\d*px/.test(d) && !d.includes('var(--type)')) fixed.push(name);
  expect(fixed).toEqual([]);
});
