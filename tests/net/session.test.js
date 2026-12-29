import { afterEach, describe, expect, it, vi } from 'vitest';
import { packState } from '../../src/net/state.js';
import { Session } from '../../src/net/session.js';
import { Rng } from '../../src/sim/rng.js';
import { saveGame } from '../../src/sim/serialize.js';
import { deflateSync } from 'fflate';
import { Net, differences } from './net.js';

const SMALL = { size: 0, villages: 1 }, minds = ['splendid', 'warlike', 'cunning', 'splendid'];
/** A running game. */
function game(people, { computers = 0, thinking = true, mine = [], ...o } = {}) {
  const net = new Net(o), ps = Array.from({ length: people }, (_, i) => net.add({ mind: thinking ? { mind: minds[i], skill: 2 } : null }));
  net.start(ps, { setup: { ...SMALL, computers: Array.from({ length: computers }, () => ({ mind: 'warlike', skill: 2 })) }, mine });
  return { net, ps };
}
const phases = (ps) => ps.map((p) => p.session.state.phase);
/** All in the game, close together, with the same world */
function together(net, ps) {
  expect(phases(ps)).toEqual(ps.map(() => 'game'));
  for (const p of ps) expect(net.relay.n - p.sim.tick).toBeLessThan(20);
  expect(differences(ps)).toEqual([]);
  expect(Math.min(...ps.map((p) => p.hashes.size))).toBeGreaterThan(3);
}
afterEach(() => { vi.restoreAllMocks(); });

describe('worlds in step', () => {
  it('two worlds without a delay: the same after every turn', () => {
    const { net, ps } = game(2, { way: [0, 0], late: 0 });
    for (const p of ps) { p.watch = 1; p.hashes.clear(); }
    net.run(60_000);
    expect(differences(ps)).toEqual([]);
    expect(ps[0].hashes.size).toBeGreaterThan(590);
    expect(net.relay.log).toEqual([]);
  });

  for (const [people, computers] of [[2, 0], [2, 2], [3, 1], [4, 0]]) it(`${people} people and ${computers} computers over lines of 50 to 300 ms with 2 % late packets`, () => {
    const { net, ps } = game(people, { computers, seed: people * 10 + computers });
    const from = net.relay.n, t = net.clock.t;
    net.run(240_000);
    together(net, ps);
    expect(net.relay.log).toEqual([]);
    // Real time is kept, and little travels
    expect((net.relay.n - from) / ((net.clock.t - t) / 100)).toBeGreaterThan(0.97);
    for (const p of ps) { expect((p.sent + p.got) / 240).toBeLessThan(5000); expect(p.stalls / 240_000).toBeLessThan(0.15); }
    expect(ps[0].sim.entities.size).toBeGreaterThan(300);
  });

  it('a command waits for its turn, takes effect in every world, and only for the own god', () => {
    const { net, ps } = game(2, { thinking: false, seed: 3 }), cmd = { type: 'hand', god: 0, x: 200_000, z: 210_000 };
    ps[1].session.command(cmd);
    expect(ps[1].session.waits(cmd)).toBe(true);
    net.run(3000);
    expect(ps[1].session.waits(cmd)).toBe(false);
    for (const p of ps) { expect(p.sim.gods[1].hand.x).toBe(200_000); expect(p.sim.gods[0].hand.x).not.toBe(200_000); }
  });
});

describe('lobby', () => {
  it('the host sets up, seats may have gaps, everybody gets a god', () => {
    const net = new Net({ seed: 2 }), ps = [net.add(), net.add(), net.add(), net.add()];
    ps[0].session.open(); net.run(2000);
    for (const p of ps.slice(1)) { p.session.join('ROOM'); net.run(1000); }
    expect(ps.map((p) => p.session.state.seat)).toEqual([0, 1, 2, 3]);
    ps[2].session.setup({ size: 2 }); net.run(1000);
    expect(ps[2].session.state).toMatchObject({ error: 'seat', phase: 'lobby', setup: { size: 1 } });
    ps[1].session.leave(); net.run(1000);
    ps[0].session.setup({ size: 0, computers: [{ mind: 'cunning', skill: 0 }] });
    ps[3].session.mine({ people: 'ash', species: 'wolf', colour: 0, team: 0 }); net.run(1000);
    expect(ps[2].session.state.seats.map((s) => [s.god, s.seat, s.kind, s.colour])).toEqual([[0, 0, 'human', 0], [1, 2, 'human', 1], [2, 3, 'human', 2], [3, -1, 'computer', 3]]);
    const here = [ps[0], ps[2], ps[3]];
    for (const p of here) p.session.prepared(true);
    net.run(30_000);
    expect(here.map((p) => p.god)).toEqual([0, 1, 2]);
    expect(here[1].sim.gods.map((g) => [g.people, g.seat])).toEqual([['lindra', 'human'], ['fjell', 'human'], ['ash', 'human'], ['fjell', 'computer']]);
    together(net, here);
    expect(phases(ps)[1]).toBe('over');
  });
  it('opening a room brings a proof of work; the work outlives a line that breaks, a slow one dials anew; without one it ends', async () => {
    let n = 0, t = 0, done = (_) => {};
    const make = (proof) => { const sent = [], link = { dialled: 0, send: (m) => sent.push(m), close() {}, again() { link.dialled++; link.onclose(false); link.onopen(); } }; return { sent, link, s: new Session({ link, proof, now: () => t, every: () => () => {} }) }; };
    const rest = () => new Promise((r) => { setTimeout(r, 0); });
    const good = make(async () => `p${++n}`), slow = make(() => new Promise((r) => { done = r; })), off = make(async () => { throw new Error('offline'); }), bad = make(() => { throw new Error('no'); });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    good.s.open(); good.link.onopen(); good.link.onclose(false); good.link.onopen();
    bad.s.open(); bad.link.onopen(); off.s.open(); off.link.onopen(); off.link.onclose(false);
    slow.s.open(); slow.link.onopen();
    await rest();
    expect(good.sent.map((m) => [m.t, m.pow, !!m.rules])).toEqual([['hello', 'p1', true]]);
    // Used once: after a line that broke before the answer the next hello has a new one
    good.link.onclose(false); expect(good.s.state.hold?.why).toBe('line'); good.link.onopen(); await rest();
    expect(good.sent.map((m) => m.pow)).toEqual(['p1', 'p2']);
    // The server hangs up on the silent after 10 s; that is no error while the browser works
    expect(slow.s.state).toMatchObject({ working: true, hold: null });
    slow.link.onmessage({ t: 'err', code: 'message' }); slow.link.onclose(false);
    expect(slow.s.state).toMatchObject({ phase: 'joining', working: true, hold: null });
    slow.link.onopen(); t += 9000; done('late'); await rest();
    expect([slow.link.dialled, slow.sent.map((m) => m.pow), slow.s.state.working]).toEqual([1, ['late'], false]);
    expect(off.s.state).toMatchObject({ phase: 'joining', working: false, hold: { why: 'line' } });
    expect([bad.sent, bad.s.state.phase, bad.s.state.error]).toEqual([[], 'over', 'pow']);
  });
  it('whoever left the lobby may come in again; a seat that is gone is no way out', () => {
    const kept = new Map([['r', 'old']]), sent = [], link = { dialled: 0, send: (m) => sent.push(m), close() {}, again() { link.dialled++; link.onclose(false); link.onopen(); } };
    const s = new Session({ link, keep: { get: (r) => kept.get(r), set: (r, t) => kept.set(r, t) }, every: () => () => {} });
    s.join('r'); link.onopen(); link.onmessage({ t: 'err', code: 'seat' });
    expect([sent.map((m) => m.token), s.state.phase, s.state.hold]).toEqual([['old', undefined], 'joining', null]);
    link.onmessage({ t: 'welcome', room: 'r', seat: 1, token: 'new', rules: {} });
    expect([s.state.phase, kept.get('r')]).toEqual(['lobby', 'new']);
    s.leave();
    expect([kept.get('r'), sent.at(-1).t]).toEqual(['', 'bye']);
    const none = new Session({ link, every: () => () => {} }); none.join('r'); link.onopen(); link.onmessage({ t: 'err', code: 'seat' });
    expect([none.state.phase, none.state.error, link.dialled]).toEqual(['over', 'seat', 1]);
  });
  it('a wrong room ends in an error', () => {
    const net = new Net(), a = net.add(), b = net.add();
    a.session.open(); net.run(1000); b.session.join('OTHER'); net.run(1000);
    expect(b.session.state).toMatchObject({ phase: 'over', error: 'room' });
  });
});

describe('lines that break', () => {
  it('a short break costs a moment, no state', () => {
    const { net, ps } = game(3, { seed: 6 });
    net.run(20_000);
    ps[1].cut(4000);
    net.run(3500);
    expect(ps[0].session.state.hold).toMatchObject({ why: 'away', seat: 1 });
    expect(ps[1].session.state.hold.why).toBe('line');
    net.run(30_000);
    together(net, ps);
    expect(ps.map((p) => p.states)).toEqual([0, 0, 0]);
    expect(ps[0].session.state.hold).toBeNull();
    expect(net.relay.log).toEqual([]);
  });
  it('pause and speed pressed while the line is gone come with the return, the last word of each', () => {
    const { net, ps } = game(2, { seed: 22, thinking: false }), [a, b] = ps.map((p) => p.session);
    net.run(5000);
    ps[0].cut(3000); net.run(300);
    expect(a.state.hold.why).toBe('line');
    a.speed(4); a.speed(2); a.pause(true);
    net.run(8000);
    expect([a.state.hold?.why, b.state.hold?.why, a.state.pauses]).toEqual(['pause', 'pause', 2]);
    b.speed(2); a.pause(false); net.run(8000);
    expect([a.state.hold, b.state.hold, a.state.speed, b.state.speed]).toEqual([null, null, 2, 2]);
    ps[0].cut(1000); net.run(8000);
    expect(a.state.hold).toBeNull(); // said once, not with every return
    together(net, ps);
    expect(net.relay.log).toEqual([]);
  });
  it('a command given right before the break or during it is not lost and not done twice', () => {
    const { net, ps } = game(2, { seed: 21, thinking: false }), done = [];
    for (const p of ps) { const { begin } = p.session; p.session.begin = function (sim) { begin.call(this, sim); if (p === ps[0]) for (const c of sim.queue) if (c.type === 'hand') done.push(c.x); }; }
    for (let i = 0; i < 40; i++) { ps[1].session.command({ type: 'hand', x: 1000 + i, z: 5000 }); if (i === 15) ps[1].cut(3000); net.run(130); }
    net.run(20_000);
    expect(done).toEqual(Array.from({ length: 40 }, (_, i) => 1000 + i));
    together(net, ps);
  });
  it('all at once', () => {
    const { net, ps } = game(4, { seed: 7 });
    net.run(20_000);
    ps.forEach((p, i) => p.cut(1000 + i * 900));
    net.run(40_000);
    together(net, ps);
    expect(ps.reduce((n, p) => n + p.states, 0)).toBe(0);
  });
  it('after 30 s a computer takes over, whoever returns gets state and town back', () => {
    const { net, ps } = game(2, { seed: 8 });
    net.run(20_000);
    ps[0].cut(50_000);
    net.run(25_000);
    const at = net.relay.n;
    expect(ps[1].sim.gods[0].rival).toBeUndefined();
    net.run(22_000);
    expect(net.relay.n).toBeGreaterThan(at + 100);
    expect(ps[1].sim.gods[0].rival).toBeTruthy();
    expect(ps[1].session.state.seats[0].here).toBe(false);
    net.run(30_000);
    together(net, ps);
    for (const p of ps) { expect(p.sim.gods[0].rival).toBeUndefined(); expect(p.session.state.seats[0].here).toBe(true); }
    expect(net.relay.log).toEqual([['replaced', 0, expect.any(Number)]]);
  });
  it('a reloaded page comes back with the kept token', () => {
    const { net, ps } = game(2, { seed: 9 });
    net.run(20_000);
    ps[1].quit();
    net.run(3000);
    const again = net.add({ token: ps[1].tokens.get('ROOM'), mind: ps[1].mind });
    again.session.join('ROOM');
    net.run(30_000);
    expect(again.worlds[0][0]).toBe('state');
    expect(again.god).toBe(1);
    together(net, [ps[0], again]);
  });
  it('everybody hears who is being brought back, not who hands the world over', () => {
    const { net, ps } = game(3, { seed: 9 });
    net.run(10_000);
    ps[1].cut(1e9);
    net.run(3000);
    const again = net.add({ token: ps[1].tokens.get('ROOM'), mind: ps[1].mind }), seen = new Set();
    for (const p of [ps[0], ps[2], again]) { const { onchange } = p.session; p.session.onchange = (s) => { onchange(s); if (s.hold?.why === 'state') seen.add(`${s.seat}: ${s.hold.seat}`); }; }
    again.session.join('ROOM');
    net.run(40_000);
    expect([...seen].sort()).toEqual(['0: 1', '1: 1', '2: 1']);
    together(net, [ps[0], again, ps[2]]);
  });
  it('leaving on purpose holds nobody up', () => {
    const { net, ps } = game(3, { seed: 10 });
    net.run(10_000);
    ps[2].session.leave();
    const at = net.relay.n;
    net.run(10_000);
    expect(net.relay.n - at).toBeGreaterThan(85);
    expect(ps[0].sim.gods[2].rival).toBeTruthy();
    together(net, ps.slice(0, 2));
  });
  it('a page that slept a little runs the waiting bundles quickly, one that slept long takes the way over the state', () => {
    const { net, ps } = game(2, { seed: 12, limits: { delay: 12 } });
    for (const p of ps) p.session.steps.line.push(...Array(24).fill(1100));
    net.run(20_000);
    ps[1].asleep = true;
    net.run(15_000);
    expect(ps[0].session.state.hold.why).toBe('away');
    const { behind } = ps[1].session, tick = ps[1].sim.tick, t = net.clock.t;
    expect(behind).toBeGreaterThan(5);
    ps[1].asleep = false;
    net.run(20_000, () => ps[1].sim.tick >= tick + behind);
    expect(net.clock.t - t).toBeLessThan((behind * 100) / 2);
    net.run(10_000);
    together(net, ps);
    expect(ps[1].states).toBe(0);
    ps[1].asleep = true;
    net.run(45_000);
    expect(ps[0].sim.gods[1].rival).toBeTruthy();
    ps[1].asleep = false;
    net.run(20_000);
    together(net, ps);
    expect(ps[0].sim.gods[1].rival).toBeUndefined();
  });
});

describe('worlds that differ', () => {
  it('are found within 50 turns and mended, with a note of the part', () => {
    const { net, ps } = game(2, { seed: 13 });
    net.run(20_000);
    ps[1].spoil = (sim) => { sim.gods[0].tribute += 5; ps[1].spoil = null; };
    net.run(20_000);
    expect(net.relay.log.map((l) => l[0])).toEqual(['different']);
    expect(ps[1].session.notes).toEqual([{ tick: expect.any(Number), part: 'gods', mine: expect.any(Number), theirs: expect.any(Number) }]);
    expect(ps[0].session.notes).toEqual([]);
    expect(ps[0].worlds.length).toBe(1);
    for (const p of ps) p.hashes.clear();
    net.run(30_000);
    together(net, ps);
  });
  it('of three the broken one is replaced, even if it is the first', () => {
    const { net, ps } = game(3, { seed: 14 });
    net.run(20_000);
    const mana = ps[1].sim.gods[2].mana;
    ps[0].spoil = (sim) => { sim.gods[2].mana = 9e6; ps[0].spoil = null; };
    net.run(20_000);
    expect(ps.map((p) => p.session.notes.length)).toEqual([1, 0, 0]);
    expect(mana).toBeLessThan(9e6);
    for (const p of ps) { expect(p.sim.gods[2].mana).toBeLessThan(9e6); p.hashes.clear(); }
    net.run(20_000);
    together(net, ps);
  });
  it('who does not deliver the state in time is passed over', () => {
    const { net, ps } = game(3, { seed: 15 });
    net.run(20_000);
    ps[2].quit();
    ps[0].session.give = () => {};
    net.run(4000);
    const again = net.add({ token: ps[2].tokens.get('ROOM'), mind: ps[2].mind });
    again.session.join('ROOM');
    net.run(60_000);
    expect(net.relay.log.map((l) => l.slice(0, 2))).toContainEqual(['no state', 0]);
    delete ps[0].session.give;
    net.run(30_000);
    together(net, [ps[1], again]);
  });
});

describe('a world that does not run any more', () => {
  const fail = (p) => { expect(p.session.recover()).toBe(true); };
  it('is replaced by that of the others, once', () => {
    const { net, ps } = game(2, { seed: 23, thinking: false });
    net.run(3000);
    const { sim, god } = ps[1];
    fail(ps[1]);
    net.run(12_000);
    expect(ps[1].session.state).toMatchObject({ phase: 'game', god, hold: null });
    expect(ps[1].sim).not.toBe(sim); expect(ps[1].sim).toBeTruthy();
    net.run(8000);
    expect(differences(ps)).toEqual([]);
    expect(Math.abs(ps[0].sim.tick - ps[1].sim.tick)).toBeLessThan(10);
    expect(ps[1].session.recover()).toBe(false);
    expect(ps[1].session.state).toMatchObject({ phase: 'over', error: 'state' });
  });
  it('when nobody has one, the game ends with a reason instead of waiting for ever', () => {
    const { net, ps } = game(2, { seed: 24, thinking: false });
    net.run(3000);
    ps.forEach(fail);
    net.run(60_000);
    for (const p of ps) expect(p.session.state).toMatchObject({ phase: 'over', error: 'state' });
  });
});

describe('beside the world', () => {
  it('pause, speed by agreement, hands and greetings', () => {
    const { net, ps } = game(2, { seed: 16 }), [a, b] = ps.map((p) => p.session);
    a.pause(true); net.run(2000);
    const at = net.relay.n;
    expect([a.state.hold.why, b.state.hold.why, a.state.pauses, b.state.pauses]).toEqual(['pause', 'pause', 2, 3]);
    b.pause(false); net.run(5000);
    expect(net.relay.n).toBe(at);
    a.pause(false); net.run(5000);
    expect(net.relay.n).toBeGreaterThan(at + 30);
    a.speed(4); net.run(2000);
    expect([a.state.speed, b.state.votes]).toEqual([1, { 0: 4 }]);
    b.speed(4); net.run(2000);
    expect([a.state.speed, b.state.speed, b.state.votes]).toEqual([4, 4, {}]);
    const from = net.relay.n;
    net.run(20_000);
    // 12 turns ahead are 300 ms at this speed: no line of 300 ms gets it whole
    expect(net.relay.n - from).toBeGreaterThan(450);
    const { sent } = ps[0];
    for (let i = 0; i < 100; i++) { a.hand(1000 + i, 5, 7, 2); net.run(10); }
    a.greet('wave'); a.greet('wave'); a.greet('nonsense'); net.run(1000);
    expect(b.hands.get(0)).toMatchObject({ y: 5, z: 7, p: 2 });
    expect(a.hands.size).toBe(0);
    expect(ps[1].greets).toEqual([[0, 'wave']]);
    expect(ps[0].sent - sent).toBeLessThan(8000);
    together(net, ps);
  });
  it('a speed all agree on during a pause is shown at once and counts afterwards', () => {
    const { net, ps } = game(2, { seed: 17, thinking: false }), [a, b] = ps.map((p) => p.session);
    a.pause(true); net.run(1000); a.speed(2); net.run(1000);
    expect([a.state.speed, b.state.votes]).toEqual([1, { 0: 2 }]);
    b.speed(2); net.run(1000);
    expect([a, b].map((s) => [s.state.hold?.why, s.state.speed, s.state.votes])).toEqual([['pause', 2, {}], ['pause', 2, {}]]);
    a.pause(false); net.run(15_000);
    expect([a.state.speed, b.state.speed, net.relay.speed]).toEqual([2, 2, 2]);
    together(net, ps);
  });
  it('whoever returns believes the server about pauses and speed, and a refused pause was the last', () => {
    const { net, ps } = game(2, { seed: 18, thinking: false }), [a] = ps.map((p) => p.session), { link, state } = a, say = (m) => link.onmessage(m);
    say({ t: 'welcome', room: 'ROOM', seat: 0, token: 't', rules: a.rules, left: 1, speed: 4 });
    expect([state.pauses, state.speed]).toEqual([1, 4]);
    say({ t: 'welcome', room: 'ROOM', seat: 0, token: 't', rules: a.rules, left: -1, speed: 9 });
    expect([state.pauses, state.speed]).toEqual([1, 4]);
    say({ t: 'err', code: 'busy' });
    expect([state.phase, state.pauses, state.error]).toEqual(['game', 0, '']);
    net.run(100);
  });
});

describe('a hostile player', () => {
  it('nonsense in turns and casts changes nothing but the own god, the same everywhere', () => {
    const { net, ps } = game(3, { seed: 17, thinking: false }), foe = ps[2], { tribute } = ps[0].sim.gods[0];
    const junk = [null, 3, 'x', [], { type: 'seat', god: 0, on: 'computer' }, { type: 'unlock', god: 0, item: 'constructor' }, { type: 'build', building: {}, x: [], z: 'a' }, { type: 'grab', target: 1e300 }, { type: 'hand', x: 1e8, z: -1e8 }, { type: '<b>' }, { type: 'creatureLean', deed: '__proto__', value: 1 }];
    foe.session.steps.due = function due() { const out = Object.getPrototypeOf(this).due.call(this); for (const m of out) m.c = junk.slice(m.n % 4, m.n % 4 + 6).filter((c) => c !== null); return out; };
    for (const d of [null, 5, { g: 'x' }, { x: 'a' }, { x: 1e99, y: 0, z: 0 }, { g: { length: 3 } }]) foe.session.link.send({ t: 'cast', d });
    net.run(60_000);
    together(net, ps);
    expect(ps[0].sim.gods.map((g) => !!g.rival)).toEqual([false, false, false]);
    expect(ps[0].sim.gods[0].tribute).toBe(tribute);
    expect(ps[0].greets).toEqual([]);
    expect([...ps[0].session.hands.keys()]).toEqual([]);
  });
  for (const [what, spoil] of [['free text', (d) => { d.state.entities.find((e) => e.kind === 'creature').name = 'Dummkopf'; }], ['a broken world', (d) => { delete d.state.gods[0].hand; }], ['another land', (d) => { d.land = 'arena'; }]]) {
    it(`a state with ${what} is not taken: the player leaves cleanly`, () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { net, ps } = game(2, { seed: 18, thinking: false }), [foe, me] = ps;
      foe.session.give = function give() {
        const n = this.want, d = saveGame(this.sim);
        this.want = 0; spoil(d);
        const bytes = deflateSync(new TextEncoder().encode(JSON.stringify(d)));
        this.link.send({ t: 'state', n, size: bytes.length }); this.link.send(bytes); this.link.send({ t: 'loaded', n, hash: 5 });
      };
      net.run(5000);
      me.spoil = (sim) => { sim.gods[0].mana++; me.spoil = null; };
      net.run(20_000);
      expect(me.session.state).toMatchObject({ phase: 'over', error: 'state' });
      expect(me.session.ready()).toBe(false);
      expect(me.worlds.length).toBe(1);
    });
  }
});

describe('a mad server', () => {
  it('no message makes a session throw', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), rng = new Rng(5);
    const { ps } = game(2, { seed: 19, thinking: false }), any = [undefined, null, -1, 0, 1, 2, 1.5, NaN, 1e300, '', 'state', 'pause', 'ROOM', [], [[0, null, 'gone']], [[0, { type: 'hand' }]], {}, { seat: 0 }, [{ seat: 0 }], [null], true];
    const kinds = ['welcome', 'lobby', 'start', 'turn', 'hold', 'go', 'want', 'state', 'cast', 'left', 'speed', 'pong', 'err', 'away', 'constructor', 'x', undefined], keys = ['room', 'seat', 'token', 'rules', 'host', 'seats', 'setup', 'bots', 'seed', 'back', 'n', 'c', 'why', 'ms', 'left', 'speed', 'size', 'd', 'x', 'k', 'code'];
    let made = 0;
    for (let i = 0; i < 6000; i++) {
      const link = { send() {}, close() {} }, s = i % 100 ? ps[1].session : new Session({ link, now: () => i, every: () => () => {} });
      const m = { t: kinds[rng.int(kinds.length)] };
      for (let k = rng.int(5); k > 0; k--) m[keys[rng.int(keys.length)]] = any[rng.int(any.length)];
      if (m.t === 'err') continue;
      expect(() => { s.link.onmessage(rng.int(9) ? m : any[rng.int(any.length)]); s.link.onmessage(new Uint8Array(rng.int(5))); }).not.toThrow();
      made++;
      if (s.state.phase === 'over') s.state.phase = 'game';
    }
    expect(made).toBeGreaterThan(5000);
    // Nothing got as far as an exception inside either
    expect(warn.mock.calls.filter(([, e]) => !/state/.test(String(e)))).toEqual([]);
  });
});

describe('saving', () => {
  it('a state is small', () => { const { ps } = game(4, { seed: 20, thinking: false }); expect(packState(ps[0].sim).length).toBeLessThan(200_000); });
});
