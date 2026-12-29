// Only watching: when the interface fades, what holds it, what brings it back.
import { expect, it } from 'vitest';
import { createQuiet, NEWS_MS, QUIET_MS } from '../../src/ui/quiet.js';

const free = { on: true, hold: false };
it('fades after its time without input and is back with the first one', () => {
  const q = createQuiet(0);
  expect(q.look(QUIET_MS - 1, free).quiet).toBe(false); expect(q.look(QUIET_MS, free).quiet).toBe(true);
  expect(q.input(QUIET_MS + 10)).toBe(true); expect(q.input(QUIET_MS + 20)).toBe(false);
  expect(q.look(QUIET_MS + 30, free).quiet).toBe(false); expect(q.look(2 * QUIET_MS + 20, free).quiet).toBe(true);
});
it('stays while something needs it, and the time begins anew afterwards', () => {
  const q = createQuiet(0);
  expect(q.look(50_000, { on: true, hold: true }).quiet).toBe(false); expect(q.look(50_000 + QUIET_MS - 1, free).quiet).toBe(false);
  expect(q.look(50_000 + QUIET_MS, free).quiet).toBe(true); expect(q.look(60_000, { on: true, hold: true }).quiet).toBe(false);
});
it('switched off it never fades', () => { const q = createQuiet(0); expect(q.look(1e6, { on: false, hold: false }).quiet).toBe(false); });
it('news come through alone, for a while, and do not wake the rest', () => {
  const q = createQuiet(0);
  expect(q.look(QUIET_MS, free)).toEqual({ quiet: true, telling: false });
  expect(q.look(20_000, { ...free, what: 'a' })).toEqual({ quiet: true, telling: true }); expect(q.look(20_000 + NEWS_MS, { ...free, what: 'a' }).telling).toBe(false);
  expect(q.look(40_000, { ...free, what: 'b' }).telling).toBe(true); expect(q.look(40_100, { ...free, what: '' }).telling).toBe(true);
});
