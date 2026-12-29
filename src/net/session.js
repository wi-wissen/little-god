// A game played together, over a link (link.js): lobby, turns, holds, states, hashes. The engine asks it before every step and tells
// it afterwards; the world itself is not touched except for sim.queue. Contract and order of the messages: README.md.

import { registerWorld } from '../sim/editor/land.js';
import { Sim } from '../sim/sim.js';
import { Lockstep } from './lockstep.js';
import { botsOf, castOf, cleanMine, cleanSetup, optionsOf } from './options.js';
import { GAME, GREETINGS, HANDS_PER_S, RULES } from './protocol.js';
import { firstDifference, hashParts, packState, readState } from './state.js';
import { cleanBundle, cleanCast, holds, plain } from './trust.js';
import { Courier, Shelf } from './world.js';

/** ms between two measurements of the line; so long a foreign world waits for the own one to come to the same turn, to compare them */
const BEAT = 500, FETCH = 100, COMPARE = 3000;
const NOTES = 20;
/** Turns lost to the line that are made up for at most */
const LAG = 30;
/** ms until a world asked for anew must be here */
const MENDING = 40_000;
/** A bundle that lies here so much longer (ms) than the time in hand: this page has slept */
const SLEPT = 700;
/** The server hangs up on whoever is silent for 10 s. A proof that took longer than this (ms) is handed in over a fresh line */
const SILENT = 7000;
/** Errors after which the session goes on */
const MILD = new Set(['seat', 'full', 'busy']), ERRORS = new Set(['version', 'room', 'full', 'started', 'message', 'busy', 'seat', 'state', 'pow']);
const whole = (v, or = 0) => (Number.isSafeInteger(v) && v >= 0 ? v : or);
const nothing = () => {};

export class Session {
  /** @param {{ link: any, now?: () => number, every?: (fn: () => void, ms: number) => () => void, keep?: { get(room: string): string|null|undefined, set(room: string, token: string): void }, proof?: (() => Promise<string>|string)|null, shelf?: Shelf }} o
   *  every: calls again and again, returns how to stop; keep: where the page keeps the token (survives a reload);
   *  proof: solves the challenge of the server before a room is opened (proof.js); shelf: worlds this page has already (world.js) */
  constructor({ link, now = () => performance.now(), every = (fn, ms) => { const id = setInterval(fn, ms); return () => clearInterval(id); }, keep = { get: () => null, set: nothing }, proof = null, shelf = new Shelf(keep) }) {
    Object.assign(this, { link, now, every, keep, proof, shelf });
    /** @type {(sim: Sim, why: 'start'|'state') => void} */ this.onworld = nothing;
    /** @type {(state: any) => void} */ this.onchange = nothing;
    /** @type {(god: number, key: string) => void} */ this.ongreet = nothing;
    /** Somebody has opened a new room for the same people. @type {(god: number, room: string) => void} */ this.oninvite = nothing;
    /** @type {Sim|null} */ this.sim = null;
    this.steps = new Lockstep();
    this.rules = RULES;
    /** Seat → god, and what all agreed on: { seed, options }, with a world of somebody's own also { land, words, speech, marks } as soon as it is here */
    this.gods = new Map();
    this.game = null;
    this.token = null;
    /** Hands of the others: god → { x, y, z, p, at } */
    this.hands = new Map();
    /** @type {{ tick: number, part: string, mine: number, theirs: number }[]} */
    this.notes = [];
    this.state = { phase: 'joining', room: '', seat: -1, god: -1, host: -1, seats: [], setup: cleanSetup(null), bots: 0, hold: null, delay: this.steps.delay, ping: 0, speed: 1, votes: {}, pauses: RULES.pauses, error: '', /** The browser solves the riddle of the server */ working: false, /** World of somebody's own: Courier.state */ world: null };
    this.courier = new Courier({ shelf, now, send: (d) => this.link.send({ t: 'cast', d }), change: () => this.carried() });
    /** Returned, own turns begin after the next `go` or state */
    this.fresh = false;
    this.want = 0; this.coming = null; this.floor = 0; this.openedAt = 0;
    this.pings = new Map(); this.k = 0; this.shown = null; this.shownAt = -1e9; this.greeted = new Map();
    /** Pause and speed ordered while the line was gone */
    this.owed = new Map();
    this.rebase();
    link.onopen = () => { this.openedAt = this.now(); this.hello(); };
    link.onmessage = (m) => { try { if (m instanceof Uint8Array) this.arrived(m); else if (plain(m) && typeof m.t === 'string' && Object.hasOwn(ON, m.t)) ON[m.t](this, m); } catch (e) { console.warn('[net]', e); } };
    link.onclose = (final) => this.lost(final);
    this.stop = every(() => this.beat(), BEAT);
  }

  // ---------- coming and going ----------

  /** Open a room. */
  open() { this.greetAs({ rules: RULES }); }
  /** Join a room by its code; whoever has been there before gets the seat back. */
  join(room) { this.token = this.keep.get(room) ?? null; this.greetAs({ room }); }
  greetAs(o) { this.wish = o; if (this.isOpen) this.hello(); }
  hello() {
    this.isOpen = true;
    if (!this.wish || this.state.phase === 'over') return;
    const room = this.state.room || this.wish.room, back = this.token ? { token: this.token, ...(this.sim ? { at: this.sim.tick } : {}) } : {};
    const say = (more) => this.link.send({ t: 'hello', game: GAME.id, v: GAME.v, ...more });
    if (room) say({ room, ...back }); else if (!this.proof) say(this.wish); else this.prove(say);
  }
  /** Opening a room costs the browser a little work, so that nobody opens thousands. */
  async prove(say) {
    // The line may break and come back meanwhile, on a slow phone it even must: the work goes on, and each proof is good for one hello
    if (this.solved) { const pow = this.solved; this.solved = ''; this.change({ working: false }); say({ ...this.wish, pow }); return; }
    if (this.state.working) return;
    this.change({ working: true, hold: null });
    let pow = '';
    try { pow = await this.proof(); } catch (e) { console.warn('[net]', e); }
    if (this.state.phase !== 'joining') return;
    if (typeof pow !== 'string' || !pow) { this.change({ working: false }); if (this.isOpen) this.over('pow'); else this.lost(false); return; }
    this.solved = pow;
    if (!this.isOpen) return;
    if (this.now() - this.openedAt < SILENT) { this.prove(say); return; }
    this.dial();
  }
  lost(final) {
    this.isOpen = false;
    this.pings.clear();
    this.coming = null; this.want = 0;
    if (final) this.over('room'); else if (this.state.phase !== 'over' && !this.redial && (!this.state.working || this.solved)) this.change({ hold: { why: 'line', seat: this.state.seat, until: 0 } });
  }
  leave() {
    if (this.state.phase === 'over') return;
    // Out of the lobby the seat is free for others at once
    if (this.state.phase === 'lobby') this.keep.set(this.state.room, '');
    this.link.send({ t: 'bye' });
    this.over('');
  }
  over(error) {
    if (this.state.phase === 'over') return;
    this.stop(); this.fetching?.(); this.fetching = null;
    this.change({ phase: 'over', hold: null, error });
    this.link.close();
  }
  change(o) { Object.assign(this.state, o); this.onchange(this.state); }

  // ---------- lobby ----------

  mine(data) { this.link.send({ t: 'mine', data: cleanMine(data, this.state.seat) }); }
  /** The first player: land and computer gods { size, villages, resources, seed?, computers: [{ people, species, colour, team, mind, skill }], world? } */
  setup(data) { const s = cleanSetup(data); this.link.send({ t: 'setup', data: s, bots: botsOf(s) }); }
  /** The first player: play in this world. Throws a WorldError if that cannot be. @param {{ world: any, grids: any }} state */
  bring(state) { const { offer } = this.shelf.add(state); this.setup({ ...this.state.setup, world: offer }); }
  /** The world of the room: some of it has come, all of it, or it cannot be read. */
  carried() {
    const { courier, game } = this, { held, state } = courier;
    this.fetching?.(); this.fetching = courier.busy && this.state.phase !== 'over' ? this.every(() => courier.beat(), FETCH) : null;
    this.change({ world: state && { ...state } });
    if (!game?.away) return;
    if (state?.phase === 'failed') { this.refuse(); return; }
    if (!held) return;
    // The game has begun without this page
    this.settle(held);
    if (this.coming?.bytes) this.load(); else if (!this.sim) this.dial();
  }
  settle({ land, seed, words, speech, marks }) { registerWorld(this.courier.held.state.world, this.courier.held.state.grids); Object.assign(this.game, { land, seed, words, speech, marks }); delete this.game.away; }
  /** Come in anew over a fresh line, without a word about a lost one. */
  dial() { this.redial = true; this.link.again(); this.redial = false; }
  prepared(on) { this.link.send({ t: 'ready', on: !!on }); }

  // ---------- playing ----------

  pause(on) { this.order({ t: 'pause', on: !!on }); }
  speed(x) { if (RULES.speeds.includes(x)) this.order({ t: 'speed', x }); }
  /** Pause and speed are pressed once: what the line cannot take now goes out with the return, the last of each kind. */
  order(m) { if (this.link.send(m) === false) this.owed.set(m.t, m); else this.owed.delete(m.t); }
  greet(key) { if (GREETINGS.includes(key)) this.link.send({ t: 'cast', d: { g: key } }); }
  /** "Once more?" to all who are still in this game. @param {string} room code of the new one */
  invite(room) { this.link.send({ t: 'cast', d: { r: room } }); }
  /** The own hand for the others, as often as you like: only so many go out, and none that stands still. Metres or mm: mm. p: 0 … 15 */
  hand(x, y, z, p = 0) {
    const now = this.now(), d = { x: Math.round(x), y: Math.round(y), z: Math.round(z), p }, o = this.shown;
    if (this.state.phase !== 'game' || now - this.shownAt < 1000 / HANDS_PER_S || (o && o.x === d.x && o.y === d.y && o.z === d.z && o.p === d.p)) return;
    this.shown = d; this.shownAt = now;
    this.link.send({ t: 'cast', d });
  }

  /** @param {any} cmd as for sim.command */
  command(cmd) { if (this.state.phase === 'game') this.steps.command(cmd); }
  waits(cmd) { return this.steps.waits(cmd); }
  unsent(cmd) { return this.steps.unsent(cmd); }
  ready() { return this.state.phase === 'game' && !!this.sim && this.steps.ready; }
  /** Factor for the game time of a frame. What late packets have cost is caught up with gently while bundles lie waiting, so that the game
   *  keeps real time; after sleeping it is as much as a frame can do. */
  get pace() {
    const n = this.steps.behind;
    if (n > 1 && this.now() - this.steps.waitsSince > this.steps.delay * this.steps.tickMs + SLEPT) return 50;
    const { at, tick } = this.since, done = this.steps.tick - tick, due = (this.now() - at) / this.steps.tickMs;
    if (due - done > LAG) this.since.at += (due - done - LAG) * this.steps.tickMs;
    return n > 1 && due - done > 1 ? 1.2 : 1;
  }
  /** Real time counts from here on. */
  rebase() { this.since = { at: this.now(), tick: this.steps.tick }; }
  get behind() { return this.steps.behind; }

  /** Right before sim.step(): what everybody has ordered for this turn, the same in every world. */
  begin(sim) { for (const cmd of cleanBundle(this.steps.take(), this.gods)) if (holds(sim, cmd)) sim.queue.push(cmd); }
  /** Right after sim.step(). */
  ended(sim) {
    this.steps.ended(sim.tick % this.rules.hashEvery === 0 ? [sim.tick, sim.hash()] : undefined);
    this.send();
    if (this.want && sim.tick >= this.want) this.give();
    if (this.coming?.bytes && sim.tick >= this.coming.n) this.load();
  }
  /** Own turns that are due. */
  send() { if (!this.fresh && this.isOpen) for (const m of this.steps.due(this.floor)) this.link.send({ t: 'turn', ...m }); }

  /** The own world does not run any more: come back like a page without one and get that of the others. Once; the second time the
   *  game ends with `state`. @returns {boolean} is a new one on its way? */
  recover() {
    if (this.state.phase !== 'game') return false;
    if (this.mending !== undefined) { this.link.send({ t: 'bye' }); this.over('state'); return false; }
    this.mending = this.now() + MENDING;
    this.sim = null; this.coming = null; this.want = 0;
    this.link.again();
    return true;
  }

  /** Two times a second: the line, and worlds that need not wait any longer. */
  beat() {
    const now = this.now();
    if (this.isOpen && this.state.phase !== 'joining') {
      this.pings.set(++this.k, now);
      if (this.pings.size > 20) this.pings.delete(this.pings.keys().next().value);
      this.link.send({ t: 'ping', k: this.k });
    }
    if (this.coming?.bytes && now - this.coming.at > COMPARE) this.load();
    // Nobody has a world that runs
    if (!this.sim && now > this.mending) { this.link.send({ t: 'bye' }); this.over('state'); }
  }

  // ---------- states ----------

  /** Hand over the own world. */
  give() {
    const { sim } = this, n = this.want;
    this.want = 0;
    if (!sim || sim.tick !== n) return;
    const bytes = packState(sim);
    this.link.send({ t: 'state', n, size: bytes.length });
    this.link.send(bytes);
    this.link.send({ t: 'loaded', n, hash: sim.hash() });
  }
  arrived(bytes) {
    const c = this.coming;
    if (!c || c.bytes || !this.game) return;
    if (bytes.length !== c.size) { this.refuse(); return; }
    c.bytes = bytes; c.at = this.now();
    // The own world still runs to the same turn, so that the two can be compared
    if (!this.game.away && (!this.sim || this.sim.tick >= c.n)) this.load();
  }
  load() {
    if (this.game.away) return;
    const { n, bytes } = this.coming, own = this.sim;
    this.coming = null;
    let sim;
    try { sim = readState(bytes, { tick: n, ...this.game }); } catch (e) { console.warn('[net]', e); this.refuse(); return; }
    const hash = sim.hash();
    if (own?.tick === n) {
      const mine = own.hash();
      if (mine !== hash) {
        const a = hashParts(own), b = hashParts(sim);
        this.notes.push({ tick: n, part: firstDifference(a, b), mine, theirs: hash });
        if (this.notes.length > NOTES) this.notes.shift();
      }
      // The own world was right: nothing on the screen has to change
      if (mine === hash) sim = own;
    }
    if (this.fresh) this.steps.reset(n); else this.steps.jump(n);
    this.fresh = false; this.floor = n;
    if (sim !== own) { this.sim = sim; this.onworld(sim, 'state'); }
    this.link.send({ t: 'loaded', n, hash });
    this.send();
  }
  /** The server names whoever hands the world over; people want to know who gets it. @param {any} giver seat @returns {number} seat, −1: not known */
  receiver(giver) {
    const { seat: own, seats } = this.state, others = seats.filter((s) => s.kind === 'human' && s.seat !== giver);
    if (own !== giver && (this.fresh || !this.sim)) return own;
    const back = others.find((s) => !s.here) ?? others.find((s) => s.seat === this.missed);
    if (back) return back.seat;
    // Nobody was away: the worlds differed, and everybody but the giver gets a new one
    return own !== giver ? own : others.length === 1 ? others[0].seat : -1;
  }
  /** Somebody has sent a world that cannot be taken. */
  refuse() { this.link.send({ t: 'bye' }); this.over('state'); }
}

/** Who may have the world of the room: everybody else who is there, the host first. */
const sourcesOf = (seats, own, host = -1) => seats.filter((e) => Number.isSafeInteger(e?.seat) && e.seat >= 0 && e.seat !== own && e.here !== false).map((e) => e.seat).sort((a, b) => Number(b === host) - Number(a === host) || a - b);

/** What the server says. @type {Record<string, (s: Session, m: any) => void>} */
const ON = {
  /** left, speed: for whoever returns to a running game (own pauses that remain, speed of the game) */
  welcome(s, { room, seat, token, rules, left, speed }) {
    if (typeof room !== 'string' || !/^[\w-]{1,64}$/.test(room)) return;
    const r = plain(rules) ? rules : {};
    s.rules = { ...RULES, tickMs: whole(r.tickMs) || RULES.tickMs, delay: whole(r.delay) || RULES.delay, hashEvery: whole(r.hashEvery) || RULES.hashEvery, pauses: whole(r.pauses, RULES.pauses) };
    if (typeof token === 'string') { s.token = token; s.keep.set(room, token); }
    if (!s.sim) { s.steps = new Lockstep(s.rules); s.state.pauses = s.rules.pauses; }
    s.state.pauses = whole(left, s.state.pauses);
    if (RULES.speeds.includes(speed)) s.state.speed = speed;
    s.change({ room, seat: whole(seat, -1), phase: s.game ? 'game' : 'lobby', hold: null, delay: s.steps.delay });
    if (s.state.phase === 'game') for (const m of [...s.owed.values()]) s.order(m);
  },
  lobby(s, { host, seats, setup, bots }) {
    if (s.game || !Array.isArray(seats)) return;
    const { world } = cleanSetup(setup), own = seats.find((e) => e?.seat === s.state.seat);
    s.courier.follow(world, sourcesOf(seats, s.state.seat, host));
    // "Ready" was meant for another land: the host has changed it at the same moment
    if (own?.ready && world && !s.courier.held) s.prepared(false);
    s.change({
      host: whole(host, -1), setup: cleanSetup(setup), bots: Math.min(whole(bots), RULES.seats),
      seats: castOf({ seats, setup, bots }).map((c, god) => { const on = seats.find((e) => e?.seat === c.seat); return { god, ...c, here: c.seat < 0 || !!on?.here, ready: c.seat < 0 || !!on?.ready }; }),
    });
  },
  start(s, m) {
    const back = !!m.back;
    if (s.game && !back) return;
    const { seed, options, gods, cast } = optionsOf(m);
    s.gods = gods;
    if (!s.game) {
      const { world } = cleanSetup(m.setup);
      s.courier.follow(world, sourcesOf(cast, s.state.seat));
      s.game = /** @type {any} */ ({ seed, options, ...(world ? { away: true } : {}) });
      if (s.courier.held) s.settle(s.courier.held); else if (s.courier.state?.phase === 'failed') { s.refuse(); return; }
    }
    s.change({ phase: 'game', hold: back || s.game.away ? { why: 'state', seat: s.state.seat, until: 0 } : null, god: gods.get(s.state.seat) ?? -1, seats: cast.map((c, god) => ({ god, ...c, here: true, ready: true })) });
    if (back) {
      // Missed bundles come anew, or a state
      s.fresh = true;
      if (s.sim) s.steps.reset(s.sim.tick, true);
      return;
    }
    // Without the world there is nothing to play in yet; it is still coming, and then one comes in like after a reload
    if (s.game.away) return;
    s.sim = new Sim({ land: s.game.land ?? 'skirmish', seed: s.game.seed, options });
    s.steps.reset(0);
    s.rebase();
    s.steps.delay = Math.max(s.steps.delay, s.rules.delay);
    s.onworld(s.sim, 'start');
    s.send();
  },
  turn(s, { n, c }) {
    if (!s.game || !Number.isSafeInteger(n) || !Array.isArray(c)) return;
    // Who comes back without a world gets one first; those bundles are in it
    if (!s.sim) return;
    if (!s.steps.receive(n, c, s.now())) { s.link.send({ t: 'bye' }); s.over('message'); return; }
    for (const e of c) if (Array.isArray(e) && e[1] === null) ON.away(s, { seat: e[0], here: e[2] === 'back' });
  },
  away(s, { seat, here }) {
    const p = s.state.seats.find((e) => e.seat === seat);
    if (!p || p.here === here) return;
    p.here = here;
    delete s.state.votes[p.god]; // a wish does not outlive its god's absence
    s.change({});
  },
  left(s, { seat }) { ON.away(s, { seat, here: false }); s.hands.delete(s.gods.get(seat)); },
  hold(s, { why, seat, ms, left, free }) {
    if (!['pause', 'away', 'state'].includes(why)) return;
    if (why === 'pause' && seat === s.state.seat) s.state.pauses = whole(left, s.state.pauses);
    const at = (v) => (Number.isFinite(v) ? s.now() + Math.max(0, v) : 0);
    if (why === 'away') s.missed = seat;
    s.change({ hold: { why, seat: why === 'state' ? s.receiver(seat) : whole(seat, -1), until: at(ms), free: at(free) } });
  },
  go(s, { n, speed }) {
    const x = RULES.speeds.includes(speed) ? speed : s.state.speed;
    if (x !== s.state.speed) s.state.votes = {};
    s.steps.pace(s.rules.tickMs / x, s.now());
    s.rebase();
    if (s.fresh && s.sim && Number.isSafeInteger(n)) {
      // Back without a state: own turns begin after the last bundle, though the world may still have to catch up
      s.fresh = false; s.floor = n;
      s.steps.resume(n);
      s.send();
    }
    s.missed = -1;
    s.change({ hold: null, speed: x, delay: s.steps.delay });
  },
  want(s, { n }) {
    if (!s.sim || !Number.isSafeInteger(n)) return;
    s.want = n;
    if (s.sim.tick >= n) s.give();
  },
  state(s, { n, size }) {
    if (!s.game || !Number.isSafeInteger(n) || !Number.isSafeInteger(size)) return;
    s.coming = { n, size, bytes: null, at: s.now() };
  },
  speed(s, { seat, x }) {
    if (!RULES.speeds.includes(x) || !s.gods.has(seat)) return;
    const { hold, seats, speed } = s.state, votes = { ...s.state.votes, [s.gods.get(seat)]: x };
    // While the world stands still the server says nothing when all agree; it goes on at the new speed
    const agreed = hold && seats.every((e) => e.kind !== 'human' || !e.here || (hold.why === 'away' && hold.seat === e.seat) || (votes[e.god] ?? speed) === x);
    s.change(agreed ? { votes: {}, speed: x } : { votes });
  },
  cast(s, { seat, d }) {
    const god = s.gods.get(seat), c = cleanCast(d), now = s.now();
    if (c?.ask) { s.courier.give(s.state.seat, c.ask); return; }
    if (c?.piece) { s.courier.piece(seat, c.piece); return; }
    if (god === undefined || seat === s.state.seat || !c) return;
    if (c.hand) { s.hands.set(god, { ...c.hand, at: now }); return; }
    // Somebody who waves all the time is seen once a second
    if (now - (s.greeted.get(god) ?? -1e9) < 1000) return;
    s.greeted.set(god, now);
    if (c.room) s.oninvite(god, c.room); else s.ongreet(god, c.greet);
  },
  pong(s, { k }) {
    const at = s.pings.get(k), now = s.now();
    if (at === undefined) return;
    s.pings.delete(k);
    s.steps.measured(now - at, now);
    if (s.state.delay !== s.steps.delay || Math.abs(s.state.ping - s.steps.ping) > 5) s.change({ delay: s.steps.delay, ping: s.steps.ping });
  },
  err(s, { code }) {
    const known = ERRORS.has(code) ? code : 'message';
    if (s.state.working) return; // tired of waiting for the proof; the next line brings it
    // The seat of the last time is gone: come in like somebody new
    if (known === 'seat' && s.state.phase === 'joining' && s.token) { s.keep.set(s.wish.room, ''); s.token = null; s.dial(); return; }
    if (known === 'busy' && s.state.phase === 'game') { s.change({ pauses: 0 }); return; }
    if (MILD.has(known) && s.state.phase !== 'joining') s.change({ error: known }); else s.over(known);
  },
};
