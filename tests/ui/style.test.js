// Colours of the interface: text and signs keep a contrast of 4.5 (WCAG AA) on the light and on the dark side; texts follow the chosen size.
import { readdirSync, readFileSync } from 'node:fs';
import { transform } from 'lightningcss'; // comes with Vite, which stops the build on what this one refuses
import { expect, it } from 'vitest';

const css = ['main', 'hud', 'cards', 'menu', 'quiet'].map((f) => readFileSync(new URL(`../../src/styles/${f}.css`, import.meta.url), 'utf8'));
const read = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6}|var\(--[\w-]+\))/g)].map((m) => [m[1], m[2]]));
const rule = (start) => css[0].slice(css[0].indexOf(start), css[0].indexOf('\n}', css[0].indexOf(start)));
const LIGHT = read(rule(':root {')), DARK = { ...LIGHT, ...read(rule(":root[data-side='dark'] {")) };
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

it.each([['light', LIGHT], ['dark', DARK]])('contrast of all pairs in use, %s side', (side, v) => {
  const c = (n) => (n.startsWith('#') ? n : v[n].startsWith('#') ? v[n] : c(v[n].slice(6, -1))), pairs = [];
  // words, quiet words, chosen, what is lacking, what is good, notes, mana, what shines: on plates and on the buttons and tiles of a plate
  for (const back of ['stone', 'stone-2']) for (const fore of ['text', 'muted', 'bronze', 'bad', 'good', 'cold', 'mana']) pairs.push([fore, back]);
  // chosen things, the gold deed, the filled shapes, the dark name under a shape
  pairs.push(['shine', 'stone'], ['text', 'deep'], ['stone', 'bronze'], ['ink', 'gold'], ['on-fill', 'ink'], ['ink', 'on-fill'], ...['sea', 'teal', 'leaf', 'red', 'ember', 'ember-dark'].map((f) => ['on-fill', f]));
  expect(pairs.map(([a, b]) => [a, b, Math.round(contrast(c(a), c(b)) * 10) / 10]).filter((p) => p[2] < 4.5)).toEqual([]);
});
it('the bars of a scene are ink on both sides', () => {
  expect(css[0]).toContain(".scene-bar, :root[data-side='dark'] {\n  --stone:");
});
it('the dark side is ink, not brown: no surface leans to red', () => {
  for (const n of ['stone', 'stone-2', 'deep']) { const [r, , b] = [1, 3, 5].map((i) => parseInt(DARK[n].slice(i, i + 2), 16)); expect(r, n).toBeLessThanOrEqual(b); }
});
it('every text follows the text size; only the one sign in a round mark of fixed size stays', () => {
  const rules = css.join('\n').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g), fixed = [];
  for (const [, name, body] of rules) for (const [, d] of body.matchAll(/(?:^|[;\s])font(?:-size)?: ([^;]*)/g)) if (/\dpx/.test(d.replace(/\/\d+px/, '')) && !/var\(--type\)|clamp\(/.test(d) && !/border-radius: 50%/.test(body)) fixed.push(name.trim());
  expect(fixed.filter((l) => !l.startsWith('.place'))).toEqual([]);
});
it('the build can read every stylesheet of the interface', () => {
  const dir = new URL('../../src/styles/', import.meta.url), files = readdirSync(dir).filter((f) => f.endsWith('.css'));
  expect(files.length).toBeGreaterThan(5);
  for (const f of files) expect(() => transform({ filename: f, code: readFileSync(new URL(f, dir)), minify: true }), f).not.toThrow();
});
