// The table everybody sits around: holds the session from the lobby to the end of a game and shows it to Vue. App.vue gives the
// worlds to the engine. A room for "once more" is opened while the old one is still there, so that the others hear of it.

import { reactive } from 'vue';
import { openLink } from '../../net/link.js';
import { freshMine, mineOf, placesIn } from '../../net/options.js';
import { Session } from '../../net/session.js';
import { Shelf } from '../../net/world.js';
import { unpackWorld } from '../../sim/editor/share.js';
import { Worlds, teachNames } from '../editor/worlds.js';
import { tokens } from './address.js';

/** Greetings stay this long, ms */
export const GREET_MS = 4500;
const nothing = () => {};
/** The part of the account that solves the riddle of the server; without it rooms are opened without one */
const PROOF = import.meta.glob('../../net/account.js');
async function solution(http) {
  const [load] = Object.values(PROOF), { proofOf } = /** @type {any} */ (await load());
  return (await proofOf(http)) ?? 'none';
}
const copyOf = (s) => ({ ...s, setup: { ...s.setup }, seats: s.seats.map((e) => ({ ...e })), hold: s.hold && { ...s.hold }, world: s.world && { ...s.world }, votes: { ...s.votes } });

export class Table {
  /** @param {{ server: { ws: string, http: string }, connect?: (address: string) => any, keep?: any, now?: () => number, every?: any, proof?: any, later?: (fn: () => void, ms: number) => any, worlds?: any }} o worlds: of the editor in this browser */
  constructor({ server, connect = openLink, keep = tokens(), now = () => performance.now(), every, proof = Object.keys(PROOF).length ? () => solution(server.http) : null, later = (fn, ms) => setTimeout(fn, ms), worlds = new Worlds() }) {
    Object.assign(this, { server, connect, keep, now, every, proof, later, worlds, /** Outlives a session: once more in the same world */ shelf: new Shelf(keep) });
    /** @type {(sim: any, why: 'start'|'state') => void} */ this.onworld = nothing;
    /** The room in the address of the page has changed @type {(room: string) => void} */ this.onroom = nothing;
    /** @type {Session|null} */ this.session = null;
    /** Being opened for the next game with the same people */
    this.next = null;
    this.n = 0;
    /** What Vue sees. state: of the session, null without one; hosting: a room is being opened, not entered; changed: the land is not what one was ready for; last: room of a running game one has left */
    this.view = reactive({ state: null, hosting: false, changed: false, greets: [], invite: null, asking: false, last: keep.last });
  }
  get active() { return !!this.session; }

  create() { return new Session({ link: this.connect(this.server.ws), keep: this.keep, now: this.now, proof: this.proof, shelf: this.shelf, ...(this.every ? { every: this.every } : {}) }); }
  open(wishes = null) { this.leave(); this.asked = ''; const s = this.create(); s.open(); this.adopt(s, { hosting: true, wishes }); }
  join(room, wishes = null) { this.leave(); this.asked = room; const s = this.create(), fresh = !this.keep.get(room); s.join(room); this.adopt(s, { wishes, fresh }); }

  /** The same once more after an error. */
  retry() { if (this.asked) this.join(this.asked); else this.open(); }

  /** From now on this is the session. wishes: { mine, setup } of the last game, given as soon as one sits; fresh: never sat here, so a people that is still free is suggested */
  adopt(session, { hosting = false, wishes = null, fresh = false } = {}) {
    this.session = session; this.wishes = wishes; this.fresh = fresh;
    Object.assign(this.view, { hosting, changed: false, greets: [], invite: null, asking: false });
    const own = (fn) => (...a) => { if (this.session === session) fn(...a); };
    session.onworld = own((sim, why) => { const own = session.courier.held; if (own) teachNames(own.state.world); this.onworld(sim, why); });
    session.onchange = own((state) => this.changed(state));
    session.ongreet = own((god, key) => this.greeted(god, key));
    session.oninvite = own((god, room) => { this.view.invite = { god, room }; });
    this.changed(session.state);
  }
  changed(state) {
    const { view, session } = this, was = view.state, me = (s) => s?.seats.find((e) => e.seat === s.seat);
    if (state.phase === 'lobby' && me(state)) {
      const { ready } = me(state);
      if (ready) view.changed = false; else if (me(was)?.ready && this.own !== false) view.changed = true;
      if (this.own === ready) this.own = null;
    }
    view.state = copyOf(state);
    if (state.room && state.phase !== 'over') { if (this.room !== state.room) { this.room = this.asked = state.room; this.onroom(state.room); } if (state.phase === 'game') { this.keep.last = state.room; view.last = ''; } }
    if (state.phase === 'over' && state.error === 'room') this.keep.last = view.last = '';
    const { wishes, fresh } = this;
    if ((wishes || fresh) && state.phase === 'lobby' && me(state)) {
      this.wishes = null; this.fresh = false;
      const mine = wishes?.mine ?? freshMine(mineOf(me(state)), state.seats.filter((s) => s !== me(state)));
      if (mine) session.mine(mine);
      if (wishes?.setup && state.host === state.seat) session.setup(wishes.setup);
    }
  }
  /** The host: play in this world, if everybody has a place in it. @returns {number} places */
  bring(state, people = 1) {
    const { offer } = this.shelf.add(state), places = placesIn({ world: offer });
    if (places >= people) this.session?.setup({ ...this.session.state.setup, world: offer });
    return places;
  }
  unpack(bytes) { return unpackWorld(bytes).state; }

  /** Ready or not; the own word needs no notice. */
  ready(on) { this.own = on; if (!on) this.view.changed = false; this.session?.prepared(on); }

  greeted(god, key) {
    const { view } = this, id = ++this.n;
    view.greets = [...view.greets.filter((g) => g.god !== god), { id, god, key }].slice(-3);
    this.later(() => { view.greets = view.greets.filter((g) => g.id !== id); }, GREET_MS);
  }
  greet(key) { if (!this.session) return; this.session.greet(key); this.greeted(this.session.state.god, key); }

  /** The same people once more: open a room, tell the others, move over. Whoever is invited already goes there. */
  again(done = nothing) {
    const { view, session: old } = this;
    if (view.invite) { this.accept(done); return; }
    if (this.next || !old) return;
    const { state } = old, wishes = this.wishesOf(state), next = this.next = this.create();
    view.asking = true;
    next.onchange = (s) => {
      if (this.next !== next) return;
      if (s.phase === 'over') { this.next = null; view.asking = false; view.state = { ...view.state, error: s.error || 'room' }; return; }
      if (s.phase !== 'lobby' || !s.seats.length) return;
      this.next = null;
      old.invite(s.room);
      this.session = null; old.leave();
      this.forget();
      done();
      this.adopt(next, { hosting: true, wishes });
    };
    next.open();
  }
  accept(done = nothing) { const { invite } = this.view; if (!invite || !this.session) return; const wishes = this.wishesOf(this.session.state); this.leave(); done(); this.join(invite.room, wishes); }
  wishesOf(state) {
    const s = state.seats.find((e) => e.god === state.god);
    return { mine: s && mineOf(s), setup: { ...state.setup, seed: 0 } };
  }
  forget() { this.keep.last = this.view.last = ''; }

  /** Away from the table. From a running game one may come back with the same page. */
  leave() {
    const { session, next, view } = this;
    this.session = this.next = this.wishes = null; this.own = null;
    next?.leave();
    if (session) { const { phase, room, error } = session.state, back = phase === 'game' || (phase === 'over' && error !== 'room' && error && this.keep.last === room); session.leave(); view.last = this.keep.last = back ? room : ''; }
    if (this.room) { this.room = ''; this.onroom(''); }
    Object.assign(view, { state: null, greets: [], invite: null, asking: false, changed: false });
  }
}
