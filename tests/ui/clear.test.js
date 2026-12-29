// A label at a thing never lies under the card of whoever speaks.
import { describe, expect, it } from 'vitest';
import { clearOf } from '../../src/ui/clear.js';

const size = { w: 180, h: 40 }, view = { w: 390, h: 800 }, card = { left: 8, top: 110, right: 382, bottom: 300 };
describe('labels beside the card', () => {
  it('stay where they are when nothing is in the way', () => { expect(clearOf({ x: 200, y: 500 }, size, view, card)).toEqual({ x: 200, y: 500 }); expect(clearOf({ x: 200, y: 200 }, size, view, null)).toEqual({ x: 200, y: 200 }); });
  it('go below a card at the top, above one at the bottom', () => {
    expect(clearOf({ x: 200, y: 270 }, size, view, card)).toEqual({ x: 200, y: 348 }); expect(clearOf({ x: 200, y: 305 }, size, view, card).y).toBe(348);
    expect(clearOf({ x: 200, y: 700 }, size, view, { left: 8, top: 600, right: 382, bottom: 790 })).toEqual({ x: 200, y: 592 });
  });
  it('show their words whole at the edge of the picture', () => { expect(clearOf({ x: 5, y: 500 }, size, view, null).x).toBeGreaterThan(size.w / 2); expect(clearOf({ x: view.w - 5, y: 500 }, size, view, null).x).toBeLessThan(view.w - size.w / 2); });
  it('never over the bar with the stores', () => { const low = { ...card, top: 160 }; expect(clearOf({ x: 200, y: 200 }, size, view, low).y).toBe(152); expect(clearOf({ x: 200, y: 200 }, size, view, low, false, 110).y).toBe(348); expect(clearOf({ x: 40, y: 20 }, size, view, low, true, 110)).toEqual({ x: 98, y: 348 }); expect(clearOf({ x: 40, y: 20 }, size, view, null, true, 110).y).toBe(158); });
  it('one with a pointer stays in the picture, whatever it belongs to', () => { expect(clearOf({ x: -60, y: 20 }, size, view, card, true)).toEqual({ x: 98, y: 48 }); expect(clearOf({ x: -60, y: 900 }, size, view, null, true)).toEqual({ x: 98, y: 792 }); expect(clearOf({ x: -60, y: 900 }, size, view, null)).toEqual({ x: -60, y: 900 }); });
});
