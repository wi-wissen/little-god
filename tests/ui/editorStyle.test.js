// The editor wears the same plates as the game: only colours of the two sides, readable words and code on both, one radius, the typefaces of the interface.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const file = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8'), main = file('styles/main.css'), css = file('ui/editor/editor.css');
const part = (text, start) => text.slice(text.indexOf(start), text.indexOf('}', text.indexOf(start)));
const read = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6}|var\(--[\w-]+\))/g)].map((m) => [m[1], m[2]]));
const both = (start) => ({ ...read(part(main, start)), ...read(part(css, start)) });
const LIGHT = both(':root {'), DARK = { ...LIGHT, ...read(part(main, ".scene-bar, :root[data-side='dark'] {")), ...read(part(css, ":root[data-side='dark'] {")) };
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

it.each([['light', LIGHT], ['dark', DARK]])('words and code are readable, %s side', (side, v) => {
  const pairs = [];
  for (const back of ['field', 'stone', 'stone-2']) for (const fore of ['text', 'muted', 'bad']) pairs.push([fore, back]);
  for (const back of ['field', 'stone']) for (const k of ['comment', 'str', 'num', 'kw', 'call']) pairs.push([`tk-${k}`, back]);
  pairs.push(['stone', 'bronze'], ['on-fill', 'red']);
  expect(pairs.map(([a, b]) => [a, b, Math.round(contrast(v[a], v[b]) * 10) / 10]).filter((p) => !(p[2] >= 4.5))).toEqual([]);
});
it('colours have names, corners one radius, words the typefaces of the interface', () => {
  const rules = css.split('\n').filter((l) => !l.startsWith(':root')).join('\n');
  expect(rules.match(/#[0-9a-f]{3,8}\b|rgba?\(/g)).toBeNull();
  expect([...rules.matchAll(/border-radius: ([^;}]+)/g)].map((m) => m[1].trim()).filter((r) => !['var(--r)', '0'].includes(r))).toEqual([]);
  expect(rules).not.toMatch(/Alegreya|--ember/);
});
