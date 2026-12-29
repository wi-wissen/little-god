// Light and dark: as the browser, always one, or with the clock of the game; and all of it while playing.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NIGHT } from '../../src/game/timeWord.js';
import { browserWants, clock, SETTLE_MS, setSide, side, sideFor, SIDES } from '../../src/ui/side.js';

beforeEach(() => { vi.useFakeTimers(); setSide('auto'); browserWants(false); clock(null); });
afterEach(() => vi.useRealTimers());

it('the four choices', () => {
  const all = (s) => SIDES.map((c) => sideFor(c, s));
  expect(SIDES).toEqual(['auto', 'light', 'dark', 'day']);
  expect(all({ browser: false, night: true })).toEqual(['light', 'light', 'dark', 'dark']);
  expect(all({ browser: true, night: false })).toEqual(['dark', 'light', 'dark', 'light']);
  expect(all({ browser: true, night: null })).toEqual(['dark', 'light', 'dark', 'dark']); // start screen: as the browser
});
it('the browser changes while playing: only "as the browser" follows', () => {
  expect(side.now).toBe('light'); browserWants(true); expect(side.now).toBe('dark');
  setSide('light'); expect(side.now).toBe('light'); browserWants(false); browserWants(true); expect(side.now).toBe('light');
  setSide('auto'); expect(side.now).toBe('dark');
});
it('with the time of day: it turns once at dusk and once at dawn, not while the clock is turned quickly', () => {
  setSide('day'); clock(0.2); expect(side.now).toBe('light');
  clock(NIGHT + 0.01); expect(side.now).toBe('light'); vi.advanceTimersByTime(SETTLE_MS); expect(side.now).toBe('dark');
  clock(0.1); vi.advanceTimersByTime(SETTLE_MS / 2); clock(NIGHT + 0.02); vi.advanceTimersByTime(SETTLE_MS * 2); expect(side.now).toBe('dark');
  clock(0); vi.advanceTimersByTime(SETTLE_MS); expect(side.now).toBe('light');
  clock(NIGHT); vi.advanceTimersByTime(SETTLE_MS); clock(null); expect(side.now).toBe('light'); // back on the start screen
});
