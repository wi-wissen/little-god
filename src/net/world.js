// Playing together in a world of somebody's own (docs/WELTEN.md, section 2). The host names the world in the setup, in a few numbers; whoever
// does not have it asks for it piece by piece, over the casts of the room. Nobody's word is believed: only unpackWorld() reads what
// comes, the checksum is computed anew, and what the host has said about the world must be what the world says itself.

import { registerWorld } from '../sim/editor/land.js';
import { canonical, packWorld, unpackWorld } from '../sim/editor/share.js';
import { WORLD_VERSION, WorldError } from '../sim/editor/world.js';
import { BUILDINGS } from '../sim/data/buildings.js';
import { CREATURE } from '../sim/data/creature.js';
import { MIRACLES } from '../sim/data/miracles.js';
import { JOBS } from '../sim/data/people.js';
import { LANDS } from '../sim/lands/index.js';
import { fromB64, toB64 } from '../sim/serialize.js';
import { Sim } from '../sim/sim.js';
import { storyMarks } from '../sim/systems/goals.js';
import { PEOPLES } from './options.js';
import { CARGO } from './protocol.js';

/** Worlds in hand; their names in the store of the page: one, so that a reload has it again */
const HELD = 3, KEPT = 'world', LONGEST = 4000;
const PIECE = Math.ceil(CARGO.piece / 3) * 4;
/** What a piece is asked for with */
export const keyOf = (checksum) => checksum.slice(0, 16);

/** Answers a script may get from the game */
const GAME = ['good', 'evil', 'none', 'true', 'false', 'food', 'wood', 'ore', ...PEOPLES, ...CREATURE.allSpecies, ...Object.keys(BUILDINGS), ...Object.keys(MIRACLES), ...Object.keys(JOBS)];
/** Every word a land is made of. A state of this world may contain them, and no others. */
function wordsOf(...roots) {
  const words = new Set(), seen = new Set(), todo = roots;
  while (todo.length) {
    const v = todo.pop();
    if (typeof v === 'string') { if (v.length <= 60) words.add(v); } else if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && !seen.has(v)) { seen.add(v); for (const k of Object.keys(v)) { if (!Array.isArray(v)) words.add(k); todo.push(v[k]); } }
  }
  return words;
}

/**
 * What functions of a story may carry with them: sentences, but only such as this very script can make out of its own pieces, names, numbers and the words of the game (good, wood, wolf).
 * So nobody can put words of his own into the mouths of its people. Upper and lower case do not matter; what cuts texts into letters does not get through.
 * @param {Iterable<string>} pieces @returns {(text: string) => boolean}
 */
export function speechOf(pieces) {
  const by = new Map(), all = new Set([...pieces].map((p) => p.toLowerCase()));
  for (const p of all) if (p) { if (!by.has(p[0])) by.set(p[0], []); by.get(p[0]).push(p); }
  return (text) => {
    const s = text.toLowerCase(), can = new Uint8Array(s.length + 1);
    if (s === '' || all.has(s)) return true;
    if (s.length > LONGEST) return false;
    can[0] = 1;
    for (let i = 0; i < s.length; i++) if (can[i]) { if (/[\d .,:;'"()[\]{}<>_-]/.test(s[i])) can[i + 1] = 1; for (const p of by.get(s[i]) ?? []) if (s.startsWith(p, i)) can[i + p.length] = 1; }
    return !!can[s.length];
  };
}

/**
 * @typedef {{ checksum: string, bytes: Uint8Array, state: any, author: string, land: string, seed: number, story: number, words: Set<string>, speech: (text: string) => boolean, marks: any,
 *   offer: { format: number, checksum: string, size: number, seats: [number, string, string, number][], story: number, free: number } }} Held
 */
/** The worlds this page has read and tried. */
export class Shelf {
  /** @param {{ get(k: string): string|null|undefined, set(k: string, v: string): void }} [keep] */
  constructor(keep = { get: () => null, set() {} }) { this.keep = keep; /** @type {Map<string, Held>} */ this.held = new Map(); }

  /** The world as a file, without its picture: nobody needs that to play. */
  add({ world, grids }) { return this.put(packWorld({ world, grids })); }
  /** Read a world from anywhere. Throws a WorldError: 'damaged', 'large', 'newer', 'full' (unpackWorld), 'alone' (no place for a second person), 'broken' (its script).
   *  @param {Uint8Array} bytes @param {any} [offer] what the host has said about it @returns {Held} */
  put(bytes, offer = null) {
    if (bytes.length > CARGO.most) throw new WorldError('large');
    const { state, author, checksum } = unpackWorld(bytes);
    if (offer && checksum !== offer.checksum) throw new WorldError('damaged', { what: 'checksum' });
    const { world, grids } = state, story = world.story.trim() ? 1 : 0;
    let land, trial, seats;
    try {
      land = registerWorld(world, grids); ({ seats } = LANDS[land]);
      trial = new Sim({ land, seed: world.seed, options: { ...(story ? { story: 1 } : {}), seats: seats.map(() => ({ kind: 'human' })) } });
      trial.run(2);
    } catch (e) { console.warn('[net]', e); throw new WorldError('broken'); }
    const words = wordsOf(LANDS[land], world.things, trial.gods.map((g) => g.name)), codes = trial.cache.script?.vm.codes ?? [];
    /** @type {Held} */
    const held = {
      checksum, bytes, state, author, land, seed: world.seed, story, words, marks: storyMarks(trial),
      speech: speechOf([...words, ...GAME, ...wordsOf([trial.gods, trial.sys.goals, [...trial.entities.values()]]), ...codes.flatMap((c) => [c.name, ...c.names, ...c.varnames, ...c.consts.filter((v) => typeof v === 'string')])]),
      offer: { format: world.v, checksum, size: bytes.length, seats: seats.map((s) => [s.human ? 1 : 0, s.people, s.mind ?? 'splendid', s.skill ?? 1]), story, free: LANDS[land].free ? 1 : 0 },
    };
    if (offer && canonical(offer) !== canonical(held.offer)) throw new WorldError('damaged', { what: 'offer' });
    if (held.offer.seats.filter(([human]) => human).length < 2) throw new WorldError('alone');
    this.held.delete(checksum); this.held.set(checksum, held);
    if (this.held.size > HELD) this.held.delete(this.held.keys().next().value);
    this.keep.set(KEPT, `${checksum}:${toB64(bytes)}`);
    return held;
  }
  /** @returns {Held|null} */
  get(offer) {
    const held = this.held.get(offer.checksum);
    if (held) return canonical(held.offer) === canonical(offer) ? held : null;
    const kept = this.keep.get(KEPT);
    if (!kept?.startsWith(`${offer.checksum}:`)) return null;
    try { return this.put(fromB64(kept.slice(offer.checksum.length + 1), Uint8Array), offer); } catch (e) { console.warn('[net]', e); return null; }
  }
}

/** Brings the world of the room and hands it on. What goes out and how fast is up to whoever asks (server: casts are left out for a slow line). */
export class Courier {
  /** @param {{ shelf: Shelf, send: (d: any) => void, now: () => number, change: () => void }} o */
  constructor({ shelf, send, now, change }) { Object.assign(this, { shelf, send, now, change }); this.tokens = CARGO.burst; this.at = now(); this.sent = new Map(); this.clear(); }
  /** state: for the interface, null without a world of somebody's own. phase: 'coming', 'here' or 'failed'; part: percent; slow: nothing has come for a while */
  clear() { this.offer = null; /** @type {Held|null} */ this.held = null; /** @type {any} */ this.state = null; this.pieces = []; this.sources = []; this.tried = new Set(); }
  get busy() { return this.state?.phase === 'coming'; }
  set(o) { this.state = o && { ...this.state, ...o }; this.change(); }

  /** The world of the room and who may have it, the host first. */
  follow(offer, sources = []) {
    this.sources = sources;
    if (!offer) { if (this.offer) { this.clear(); this.change(); } return; }
    if (this.offer && canonical(offer) === canonical(this.offer)) return;
    this.clear(); this.sources = sources; this.offer = offer;
    if (offer.format > WORLD_VERSION) { this.fail('newer'); return; }
    const held = this.shelf.get(offer);
    if (held) this.here(held); else { this.begin(); this.set({ phase: 'coming', part: 0, slow: false }); }
  }
  here(held) { this.held = held; this.pieces = []; const { name, about } = held.state.world; this.set({ phase: 'here', name, about, author: held.author }); }
  fail(code) { this.pieces = []; this.set({ phase: 'failed', code }); }
  begin() { this.pieces = Array(Math.ceil(this.offer.size / CARGO.piece)).fill(null); this.got = 0; this.asked = []; this.askedAt = -1e9; this.missed = 0; this.source = this.sources.find((s) => !this.tried.has(s)); }

  /** Ten times a second while a world is coming: ask for the next pieces when the last are here, or anew when they are not. */
  beat() {
    if (!this.busy) return;
    const now = this.now(), open = this.asked.some((i) => !this.pieces[i]);
    if (open && now - this.askedAt < CARGO.patience) return;
    if (open && ++this.missed >= CARGO.misses) { this.missed = 0; if (!this.state.slow) this.set({ slow: true }); this.next(); }
    if (!this.sources.includes(this.source)) this.next();
    if (this.source === undefined) return;
    this.asked = [];
    for (let i = 0; i < this.pieces.length && this.asked.length < CARGO.window; i++) if (!this.pieces[i]) this.asked.push(i);
    this.askedAt = now;
    this.send({ w: keyOf(this.offer.checksum), s: this.source, a: this.asked });
  }
  /** Somebody else may have it; pieces of two people are never mixed. */
  next() {
    const open = this.sources.filter((s) => !this.tried.has(s)), source = open[(open.indexOf(this.source) + 1) % open.length];
    if (source === this.source) return;
    this.begin(); this.source = source; this.set({ part: 0 });
  }
  /** @param {number} seat who sends it @param {{ key: string, i: number, data: string }} p */
  piece(seat, { key, i, data }) {
    if (!this.busy || seat !== this.source || key !== keyOf(this.offer.checksum) || i >= this.pieces.length || this.pieces[i]) return;
    const long = i < this.pieces.length - 1 ? CARGO.piece : this.offer.size - i * CARGO.piece;
    let bytes;
    try { bytes = fromB64(data, Uint8Array); } catch { return; }
    if (bytes.length !== long) return;
    this.pieces[i] = bytes; this.got++; this.missed = 0;
    if (this.got === this.pieces.length) { this.open(); return; }
    const part = Math.floor((this.got * 100) / this.pieces.length);
    if (part !== this.state.part || this.state.slow) this.set({ part, slow: false });
  }
  open() {
    const bytes = new Uint8Array(this.offer.size);
    this.pieces.forEach((p, i) => bytes.set(p, i * CARGO.piece));
    let held;
    try { held = this.shelf.put(bytes, this.offer); } catch (e) {
      const code = e instanceof WorldError ? e.code : 'damaged';
      // Whoever handed it on may have spoilt it; another one may have it as the host gave it
      this.tried.add(this.source);
      if (code === 'damaged' && this.sources.some((s) => !this.tried.has(s))) { this.begin(); this.set({ part: 0 }); } else this.fail(code);
      return;
    }
    this.here(held);
  }

  /** Somebody asks for pieces. All in the room get them, so two who ask at the same time are served once; and nobody makes this page talk faster than the server likes. */
  give(own, { key, seat, list }) {
    if (seat !== own || !this.held || key !== keyOf(this.held.checksum)) return;
    const now = this.now(), { bytes } = this.held;
    this.tokens = Math.min(CARGO.burst, this.tokens + ((now - this.at) * CARGO.perSecond) / 1000); this.at = now;
    for (const i of list) {
      if (this.tokens < 1) return;
      if (i * CARGO.piece >= bytes.length || now - (this.sent.get(i) ?? -1e9) < CARGO.again) continue;
      this.tokens--; this.sent.set(i, now);
      this.send({ w: key, i, d: toB64(bytes.slice(i * CARGO.piece, (i + 1) * CARGO.piece)) });
    }
  }
}

/** What anybody says about a world → an ask, a piece or null. */
export function cleanCargo({ w, s, a, i, d }) {
  if (typeof w !== 'string' || !/^[0-9a-f]{16}$/.test(w)) return null;
  const index = (n) => Number.isSafeInteger(n) && n >= 0 && n * CARGO.piece < CARGO.most;
  if (a !== undefined) return Array.isArray(a) && a.length <= CARGO.window && a.every(index) && Number.isSafeInteger(s) ? { ask: { key: w, seat: s, list: a } } : null;
  return index(i) && typeof d === 'string' && d.length <= PIECE && /^[A-Za-z0-9+/]+=*$/.test(d) ? { piece: { key: w, i, data: d } } : null;
}
