import { describe, expect, it } from 'vitest';
import { EARLY, passage, wanted } from '../src/render/models/creature/hero/pictures.js';

describe('pictures of a growing creature', () => {
  it('are fetched for the ages that show, the next one well before it does', () => {
    expect(wanted(0, 0, 0.15)).toEqual([true, false]); expect(wanted(0, 0.15 * EARLY + 0.001, 0.15)).toEqual([true, true]);
    expect(wanted(0.5, 0.5, 0.15)).toEqual([true, true]); expect(wanted(1, 1, 0.15)).toEqual([false, true]);
  });
  it('do not fetch a trace of an age in the first seconds', () => { expect(wanted(0.05, 0.2, 0.15, 1)).toEqual([true, false]); expect(wanted(0.95, 0.8, 0.15, 1)).toEqual([false, true]); expect(wanted(0.5, 0.5, 0.15, 1)).toEqual([true, true]); });
  it('blend as wished when all are there', () => { const p = passage(); for (let x = 0; x <= 1; x += 0.01) expect(p(x, true, true, 0)).toBe(x); });
  it('wait for a late one and then pass softly', () => {
    const p = passage(); expect(p(0.6, true, false, 0.1)).toBe(0); let last = 0;
    for (let i = 0; i < 40; i++) { const x = p(0.6, true, true, 0.05); expect(x).toBeGreaterThanOrEqual(last); expect(x - last).toBeLessThan(0.06); last = x; } expect(last).toBe(0.6);
  });
  it('show the only one that was asked for', () => { const p = passage(); expect(p(0.05, false, false, 0, 0)).toBe(0); expect(p(0.95, false, true, 0, 1)).toBe(1); });
  it('do not wait when there is nothing else to show', () => { expect(passage()(0.6, false, false, 0.1)).toBe(0.6); });
});
