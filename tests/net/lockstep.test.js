import { describe, expect, it } from 'vitest';
import { Lockstep } from '../../src/net/lockstep.js';
import { COMMANDS, DELAY } from '../../src/net/protocol.js';
import { Rng } from '../../src/sim/rng.js';

const step = (s, note) => { s.take(); s.ended(note); return s.due(); };

describe('turns of one player', () => {
  it('numbers have no gaps or doubles, whatever the delay does', () => {
    const s = new Lockstep(), rng = new Rng(4), sent = s.due().map((m) => m.n);
    for (let n = 1; n <= 500; n++) {
      s.receive(n, []);
      if (rng.int(4) === 0) s.measured(rng.int(1500), n * 100);
      sent.push(...step(s).map((m) => m.n));
      expect(s.sent).toBeGreaterThanOrEqual(n + DELAY.least);
    }
    expect(sent).toEqual(sent.map((_, i) => i + 1));
  });

  it('is longer at once and shorter slowly', () => {
    const s = new Lockstep({ delay: 3 });
    for (let i = 0; i < 24; i++) s.measured(50, i * 500);
    expect(s.delay).toBe(DELAY.least);
    s.measured(450, 12_000);
    expect(s.delay).toBe(DELAY.least);
    s.measured(450, 12_500);
    expect(s.delay).toBe(5);
    let at = 12_500;
    for (let i = 0; i < 24; i++) s.measured(50, at += 500);
    expect(s.delay).toBe(5);
    for (let i = 0; i < 11; i++) s.measured(50, at += 500);
    expect(s.delay).toBe(4);
    s.pace(25, at);
    expect(s.delay).toBe(4);
    for (let i = 0; i < 3; i++) s.measured(9000, at += 500);
    expect(s.delay).toBe(DELAY.most);
  });

  it('sends a crowd of commands over several turns, in order, and knows which are on their way', () => {
    const s = new Lockstep(), all = Array.from({ length: COMMANDS * 2 + 3 }, (_, i) => ({ type: 'hand', god: 0, x: i, z: 0 }));
    s.due();
    all.forEach((c) => s.command(c));
    const got = [];
    let n = 0;
    while (got.length < all.length && n < 9) {
      s.receive(++n, []);
      for (const m of step(s)) { expect(m.c.length).toBeLessThanOrEqual(COMMANDS); expect(m.c.every((c) => !('god' in c))).toBe(true); expect(JSON.stringify(m).length).toBeLessThan(4096); got.push(...m.c.map((c) => c.x)); }
    }
    expect(got).toEqual(all.map((c) => c.x));
    expect(s.waits(all[0])).toBe(true);
    while (n < 4) { s.receive(++n, []); step(s); }
    expect(s.waits(all[0])).toBe(false);
    expect(s.waits(all.at(-1))).toBe(true);
  });

  it('leaves out a command that can never be sent, and keeps the hash for the next message', () => {
    const s = new Lockstep(), ok = { type: 'shake' };
    s.due();
    s.command({ type: 'x', a: 'y'.repeat(9000) }); s.command(ok);
    s.delay = 2;
    s.receive(1, []);
    expect(step(s, [1, 7])).toEqual([]);
    s.receive(2, []);
    expect(step(s)).toEqual([{ n: 4, c: [{ type: 'shake' }], h: [1, 7] }]);
  });

  it('takes bundles only in order; a loaded world skips those it already holds', () => {
    const s = new Lockstep();
    expect([s.receive(1, ['a']), s.receive(1, ['b']), s.receive(3, []), s.receive(2, ['c'])]).toEqual([true, true, false, true]);
    expect(s.take()).toEqual(['a']);
    s.ended();
    s.due();
    s.jump(6);
    expect([s.tick, s.ready, s.receive(7, []), s.ready]).toEqual([6, false, true, true]);
    expect(s.due().map((m) => m.n)).toEqual([5, 6, 7, 8, 9]);
  });
});
