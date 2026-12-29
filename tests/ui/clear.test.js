// A label at a thing never lies under the card of whoever speaks.
import { describe, expect, it } from 'vitest';
import { clearOf, edgeOf, stacked } from '../../src/ui/clear.js';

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

describe('the way to what lies outside the picture', () => {
  const at = (x, y, v = view) => edgeOf({ x, y }, size, v, 100);
  it('the label stays in the picture on the side where the place is, the arrow beside the words points there', () => {
    for (const v of [view, { w: 1280, h: 720 }]) for (let a = 0; a < 16; a++) {
      const x = Math.sin((a * Math.PI) / 8), y = Math.cos((a * Math.PI) / 8), e = at(x, y, v), left = e.x - size.w / 2, top = e.y - size.h; // y upwards
      expect([left >= 0, left + size.w <= v.w, top >= 100, e.y <= v.h - 96], `${a}`).toEqual([true, true, true, true]);
      expect([Math.sign(Math.round(e.ax)), Math.sign(Math.round(e.ay))]).toEqual([Math.sign(Math.round(x * 100)), Math.sign(Math.round(-y * 100))]);
      expect(Math.abs(e.ax) > size.w / 2 || Math.abs(e.ay) > size.h / 2).toBe(true); // never over the words
    }
    expect([at(0, -1).turn, Math.abs(at(0, 1).turn), at(-1, 0).turn, at(1, 0).turn]).toEqual([0, 180, 90, -90]);
  });
  it('two in the same direction stand one above the other', () => {
    const a = at(1, 0.2), b = stacked(a, size, [{ ...a, ...size }], 400), c = stacked(a, size, [{ ...a, ...size }, { ...b, ...size }], 400), over = (p, q) => Math.abs(p.x - q.x) < size.w && Math.abs(p.y - q.y) < size.h;
    expect([over(a, b), over(a, c), over(b, c)]).toEqual([false, false, false]); expect(stacked(a, size, [], 400)).toEqual({ x: a.x, y: a.y });
  });
});
