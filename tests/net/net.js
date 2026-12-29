// Several players in one process with a clock that only the test moves: links with delay, jitter and late packets, and engines that
// step their worlds in frames like the real one. Same seed, same course.

import { think, newMind } from '../../src/ai/think.js';
import { Session } from '../../src/net/session.js';
import { Rng } from '../../src/sim/rng.js';
import { Relay } from './relay.js';

/** Things that happen at a time, in order. */
export class Clock {
  constructor() { this.t = 0; this.list = []; this.n = 0; }
  at(t, fn) {
    const e = { t: Math.max(this.t, t), n: this.n++, fn }, l = this.list;
    let i = l.length;
    while (i && l[i - 1].t > e.t) i--;
    l.splice(i, 0, e);
    return e;
  }
  after(ms, fn) { return this.at(this.t + ms, fn); }
  every(ms, fn) { let on = true; const again = () => { if (on) { fn(); this.after(ms, again); } }; this.after(ms, again); return () => { on = false; }; }
  /** Run until a time or until `done`. */
  run(until, done = () => false) {
    while (this.list.length && this.list[0].t <= until && !done()) { const e = this.list.shift(); this.t = e.t; e.fn(); }
    if (!done()) this.t = Math.max(this.t, until);
  }
}

export class Net {
  /** @param {{ seed?: number, way?: [number, number], late?: number, limits?: any, frame?: number }} [o] way: ms there and back together, least and most, one value drawn per player; late: permille of packets */
  constructor({ seed = 1, way = [50, 300], late = 20, limits = {}, frame = 25 } = {}) {
    const rng = new Rng(seed);
    Object.assign(this, { clock: new Clock(), way, late, frame, players: [], random: () => rng.int(1 << 30) / 2 ** 30 });
    this.relay = new Relay({ now: () => this.clock.t, random: this.random, limits });
    this.clock.every(250, () => this.relay.tick());
  }

  /** A player with a page of its own. hash of every turn in `hashes` when `watch` says so. */
  add(o = {}) { const p = new Player(this, { way: Math.round(this.way[0] + this.random() * (this.way[1] - this.way[0])), ...o }); this.players.push(p); return p; }
  run(ms, done) { this.clock.run(this.clock.t + ms, done); }

  /** Lobby and start. @param {{ setup?: any, mine?: any[] }} [o] */
  start(players, { setup = {}, mine = [] } = {}) {
    players[0].session.open();
    this.run(2000);
    for (const p of players.slice(1)) { p.session.join('ROOM'); this.run(1000); }
    players[0].session.setup(setup);
    players.forEach((p, i) => { if (mine[i]) p.session.mine(mine[i]); });
    this.run(2000);
    for (const p of players) p.session.prepared(true);
    this.run(2000);
  }
}

/** Both ends of a line that can break; packets keep their order, so a late one holds up those behind it (TCP). */
class Line {
  constructor(net, player) { Object.assign(this, { net, player, up: 0, down: 0, open: true, server: null }); }
  pass(side, bytes, fn) {
    const { net } = this, late = net.random() * 1000 < net.late ? 100 + net.random() * 300 : 0;
    this[side] = Math.max(this[side], net.clock.t + this.player.way / 2 + net.random() * 10 + late);
    net.clock.at(this[side], () => { if (this.open) fn(); });
  }
  break() { if (!this.open) return; this.open = false; this.server.closed(); this.player.lost(this); }
}
const copy = (m) => (m instanceof Uint8Array ? m.slice() : JSON.parse(JSON.stringify(m)));
const sizeOf = (m) => (m instanceof Uint8Array ? m.length : JSON.stringify(m).length);

export class Player {
  constructor(net, { way, mind = null, watch = 50, token = null }) {
    const { clock } = net;
    Object.assign(this, { net, way, mind, watch, asleep: false, broken: false, acc: 0, last: clock.t, hashes: new Map(), sent: 0, got: 0, states: 0, again: 0, stalls: 0, worlds: [], greets: [], line: null, played: 0, errors: 0 });
    this.tokens = new Map(token ? [['ROOM', token]] : []);
    this.link = {
      send: (m) => { const l = this.line; if (!l?.open) return false; const c = copy(m), n = sizeOf(c); if (m instanceof Uint8Array) this.states += n; else this.sent += n; l.pass('up', n, () => l.server.receive(c)); return true; },
      again: () => { this.line?.break(); },
      close: () => { this.closed = true; const l = this.line; if (l?.open) { l.pass('up', 0, () => { l.open = false; l.server.closed(); }); this.line = null; } },
    };
    this.session = new Session({ link: this.link, now: () => clock.t, every: (fn, ms) => clock.every(ms, fn), keep: { get: (r) => this.tokens.get(r), set: (r, t) => this.tokens.set(r, t) } });
    this.session.onworld = (sim, why) => { this.worlds.push([why, sim.tick]); };
    this.session.ongreet = (god, k) => this.greets.push([god, k]);
    this.connect();
    this.stopFrames = clock.every(net.frame, () => this.step());
  }
  connect() {
    if (this.closed || this.line?.open || this.broken) return;
    // A hidden page does not come back before it is seen (link.js)
    if (this.asleep) { this.net.clock.after(500, () => this.connect()); return; }
    const l = this.line = new Line(this.net, this);
    l.server = this.net.relay.connect({
      send: (m, again) => { const c = copy(m), n = sizeOf(c); l.pass('down', n, () => { if (again) this.again += n; else if (m instanceof Uint8Array) this.states += n; else this.got += n; this.link.onmessage(c); }); },
      close: () => { l.pass('down', 0, () => l.break()); },
    });
    this.net.clock.after(this.way, () => { if (l.open) this.link.onopen(); });
  }
  lost(l) { if (this.line !== l) return; this.line = null; if (this.closed) return; this.link.onclose(false); this.net.clock.after(500, () => this.connect()); }
  /** The line is dead for a while. */
  cut(ms) { this.broken = true; this.line?.break(); this.net.clock.after(ms, () => { this.broken = false; this.connect(); }); }
  /** The page is closed; a new one with the kept token may come. */
  quit() { this.closed = true; this.line?.break(); this.stopFrames(); this.session.stop(); }

  get sim() { return this.session.sim; }
  get god() { return this.session.state.god; }

  /** One frame of the engine. */
  step() {
    const { session } = this, { t } = this.net.clock, dt = t - this.last;
    this.last = t;
    if (session.state.phase !== 'game' || this.asleep) return;
    // While waiting for bundles game time is kept (a little), so that the game catches up
    this.acc += dt * session.state.speed * session.pace;
    let n = 0;
    while (this.acc >= 100 && n++ < 8) {
      if (!session.ready()) { this.acc = 100; if (!session.state.hold) this.stalls += dt; break; }
      this.acc -= 100;
      this.turn();
    }
  }
  turn() {
    const { session } = this, { sim } = session;
    session.begin(sim);
    sim.step();
    this.played++;
    if (this.watch && sim.tick % this.watch === 0) this.hashes.set(sim.tick, sim.hash());
    if (this.mind) this.play(sim);
    this.spoil?.(sim);
    session.ended(sim);
  }
  /** The mind of src/ai sits in front of the screen: it sees the own world and sends commands through the session. Dice of its own:
   *  those of the world belong to all. */
  play(sim) {
    if (this.seen !== sim) { this.seen = sim; this.dice ??= new Rng(77 + this.god); this.head = newMind(this.mind); }
    const { rival } = sim.sys, own = { ...rival, raids: [...rival.raids], guards: { ...rival.guards }, gods: { [this.god]: this.head } };
    const view = Object.create(sim, { rng: { value: this.dice }, sys: { value: { ...sim.sys, rival: own } }, emit: { value: () => {} } });
    think(view, this.god, this.head, (cmd) => this.session.command(cmd));
  }
}
/** Ticks at which the worlds of players differ. */
export function differences(players) {
  const bad = [], all = new Map();
  for (const p of players) for (const [t, h] of p.hashes) { if (!all.has(t)) all.set(t, h); else if (all.get(t) !== h) bad.push(t); }
  return bad;
}
