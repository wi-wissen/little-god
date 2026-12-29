import { describe, expect, it } from 'vitest';
import { openLink } from '../../src/net/link.js';
import { Clock } from './net.js';

/** Sockets that the test opens and closes. */
function world({ hidden = false } = {}) {
  const clock = new Clock(), made = [], listeners = new Set();
  class Socket {
    constructor(url) { if (url === 'bad') throw new Error('address'); Object.assign(this, { url, readyState: 0, sent: [], bufferedAmount: 0 }); made.push(this); }
    send(m) { this.sent.push(m); }
    close() { this.readyState = 3; this.closed = true; }
    open() { this.readyState = 1; this.onopen(); }
    drop() { this.readyState = 3; this.onclose({}); }
  }
  const page = { visibilityState: hidden ? 'hidden' : 'visible', addEventListener: (_, fn) => listeners.add(fn), removeEventListener: (_, fn) => listeners.delete(fn) };
  const env = { Socket, page, timer: (fn, ms) => clock.after(ms, fn), stop: (e) => { if (e) e.fn = () => {}; } };
  return { clock, made, page, listeners, env, show() { page.visibilityState = 'visible'; for (const f of [...listeners]) f(); } };
}

describe('link', () => {
  it('speaks JSON and bytes, drops hands when crowded', () => {
    const w = world(), got = [], l = openLink('ws://x', w.env);
    l.onmessage = (m) => got.push(m);
    expect(l.send({ t: 'x' })).toBe(false);
    w.clock.run(1);
    const [s] = w.made;
    s.open();
    l.send({ t: 'a' }); l.send(new Uint8Array([1]));
    expect(s.sent).toEqual(['{"t":"a"}', new Uint8Array([1])]);
    s.bufferedAmount = 1e6;
    expect([l.send({ t: 'cast' }), l.send({ t: 'turn' })]).toEqual([false, true]);
    s.onmessage({ data: '{"t":"b"}' }); s.onmessage({ data: '{broken' }); s.onmessage({ data: new Uint8Array([7, 8]).buffer });
    expect(got).toEqual([{ t: 'b' }, new Uint8Array([7, 8])]);
  });
  it('comes back with growing pauses, opens again, and stops when closed', () => {
    const w = world(), l = openLink('ws://x', w.env), log = [];
    l.onopen = () => log.push('open'); l.onclose = (final) => log.push(final);
    w.clock.run(1);
    w.made[0].open(); w.made[0].drop();
    const at = [];
    for (let i = 1; i < 6; i++) { w.clock.run(1e6, () => w.made.length > i); at.push(w.clock.t); if (i < 5) w.made[i].drop(); }
    const pauses = at.slice(1).map((t, i) => t - at[i]);
    expect(pauses).toEqual([...pauses].sort((a, b) => a - b));
    w.made[5].open();
    expect(log.filter((x) => x === 'open').length).toBe(2);
    w.made[0].onmessage?.({ data: '{}' }); w.made[0].onclose();
    expect(l.send({ t: 'turn' })).toBe(true);
    l.close();
    w.clock.run(2e6);
    expect([w.made.length, w.made[5].closed, l.send({})]).toEqual([6, true, false]);
  });
  it('a hidden page waits until it is seen, a dead server ends it', () => {
    const w = world(), l = openLink('ws://x', w.env);
    let final = 0;
    l.onclose = (f) => { if (f) final++; };
    w.clock.run(1);
    w.made[0].open();
    w.page.visibilityState = 'hidden';
    w.made[0].drop();
    w.clock.run(100_000);
    expect(w.made.length).toBe(1);
    w.show();
    expect([w.made.length, w.listeners.size]).toEqual([2, 0]);
    w.clock.run(1e7);
    expect(final).toBe(1);
    expect(w.made.length).toBeLessThan(50);
    const bad = openLink('bad', w.env);
    bad.onclose = (f) => { if (f) final++; };
    w.clock.run(2e7);
    expect(final).toBe(2);
  });
});
