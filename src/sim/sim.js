// The simulated world. Commands are the only input; systems do the work (systems/index.js).

import { Rng } from './rng.js';
import { Hasher } from './hash.js';
import { generate } from './terrain.js';
import { shaped } from './shape.js';
import { SpatialGrid, sameCell } from './grid.js';
import { SYSTEMS } from './systems/index.js';
import { landOf } from './lands/index.js';
import { arriveCompany } from './systems/goals/company.js';

/**
 * @typedef {{ id: number, kind: string, x: number, z: number, [k: string]: any }} Entity position in mm, rot in 1/4096 turn
 * @typedef {{ type: string, god: number, [k: string]: any }} Command
 */

export class Sim {
  /** @param {{ land?: string, seed?: number, options?: any }} [o] */
  constructor({ land = 'empty', seed = 1, options = {} } = {}) {
    const def = landOf(land);
    this.land = land;
    this.seed = seed;
    this.options = options;
    this.tick = 0;
    this.nextId = 1;
    this.rng = new Rng(seed);
    this.terrain = generate({ ...def.terrain, seed: def.terrain.seed ?? seed });
    /** @type {any[]} gods; index = id. */
    this.gods = [];
    this.sys = {};
    this.queue = [];
    this.setupRuntime();
    for (const s of SYSTEMS) if (s.init) this.sys[s.id] = s.init(this);
    def.setup?.(this);
    arriveCompany(this);
    for (const s of SYSTEMS) s.load?.(this);
  }

  /** Parts that are not saved. */
  setupRuntime() {
    /** @type {Map<number, Entity>} in order of ids */
    this.entities = new Map();
    /** @type {Map<string, Map<number, Entity>>} */
    this.kinds = new Map();
    /** Kind → array of its entities, made when asked for */
    this.lists = new Map();
    this.grid = new SpatialGrid();
    /** Events of the last step, for renderer, UI and audio: { type, … } */
    this.events = [];
    /** Caches of the systems; never saved, never hashed. */
    this.cache = {};
  }

  /** Registry of the systems; systems reach each other's hooks through it (systems/hooks.js). */
  get systems() { return SYSTEMS; }
  get def() { return landOf(this.land); }
  /** { kind, strength, wind: { dir, speed }, since, until }, see systems/weather.js */
  get weather() { return this.sys.weather; }

  // ---------- entities ----------

  /** Add an entity; assigns the id. @returns {Entity} */
  add(e) {
    const full = shaped({ id: this.nextId++, ...e });
    this.index(full);
    return full;
  }

  index(e) {
    this.entities.set(e.id, e);
    if (!this.kinds.has(e.kind)) this.kinds.set(e.kind, new Map());
    this.kinds.get(e.kind).set(e.id, e);
    this.lists.delete(e.kind);
    this.grid.insert(e);
  }

  /** @param {Entity|number} e */
  remove(e) {
    const o = this.entities.get(typeof e === 'number' ? e : e.id);
    if (!o) return;
    this.entities.delete(o.id);
    this.kinds.get(o.kind).delete(o.id);
    this.lists.delete(o.kind);
    this.grid.delete(o);
  }

  /** Change the position. Always use this, never write x/z directly. */
  move(e, x, z) {
    const stays = sameCell(e.x, e.z, x, z);
    e.x = x; e.z = z;
    if (!stays) this.grid.update(e);
  }

  get(id) { return this.entities.get(id); }
  /** All entities of a kind in the order they were made. Safe against removal while iterating. */
  all(kind) { return this.kinds.get(kind)?.values() ?? [].values(); }
  /** The same as a fixed array, for loops that run in every tick: faster, and never changed (things that come or go lead to a new
   *  one, so its identity tells whether anything has). Do not write into it. @returns {any[]} */
  list(kind) {
    let l = this.lists.get(kind);
    if (!l) this.lists.set(kind, l = [...this.all(kind)]);
    return l;
  }
  count(kind) { return this.kinds.get(kind)?.size ?? 0; }
  /** Entities within r mm, sorted by id. @param {string} [kind] */
  near(x, z, r, kind) { return this.grid.near(x, z, r, kind); }
  /** Closest entity within r (ties: lowest id) that fulfils the filter. */
  nearest(x, z, r, kind, filter) { return this.grid.nearest(x, z, r, kind, filter); }

  // ---------- commands and time ----------

  handler(type) { for (const s of SYSTEMS) if (s.commands && Object.hasOwn(s.commands, type)) return s.commands[type]; return null; }

  /** Would the command be accepted now? @returns {string|null} error code */
  check(cmd) {
    const h = typeof cmd?.type === 'string' ? this.handler(cmd.type) : null;
    if (!h) return 'err.unknown';
    if (typeof cmd.god !== 'number' || !this.gods[cmd.god]) return 'err.god';
    for (const k in cmd) if (typeof cmd[k] === 'number' && !Number.isSafeInteger(cmd[k])) return 'err.number';
    return h.check?.(this, cmd) ?? null;
  }

  /** Queue a command; it runs at the start of the next step. */
  command(cmd) { this.queue.push(cmd); }

  emit(type, data) { this.events.push({ type, ...data }); }

  step() {
    this.events = [];
    this.tick++;
    const q = this.queue;
    this.queue = [];
    for (const cmd of q) {
      const code = this.check(cmd);
      if (code) this.emit('reject', { god: cmd?.god ?? -1, cmd, code });
      else this.handler(cmd.type).run(this, cmd);
    }
    for (const s of SYSTEMS) s.tick?.(this);
  }

  run(n) { for (let i = 0; i < n; i++) this.step(); }

  hash() {
    const h = new Hasher();
    h.int(this.tick).int(this.nextId).value(this.rng.getState()).value(this.terrain.heights).value(this.gods).value(this.sys);
    for (const e of this.entities.values()) h.value(e);
    return h.value32;
  }
}
