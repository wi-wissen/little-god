// One place that hands out models. Delivered modules (src/render/models, made by the design session) take over type by type;
// a type that is missing there, or that throws, falls back to the placeholder with the same interface.

import * as own from './placeholders/buildings.js';
import * as ownProps from './placeholders/props.js';
import * as ownFolk from './placeholders/folk.js';
import { prepare } from './town/thinning.js';

/** Names in models/README.md where they differ from the keys of BUILDINGS. */
export const NAMES = {
  field: 'field_tile', highrise: 'tower', pillory: 'spike', cave: 'torture', nameWell: 'name_fountain', strongWall: 'wall_strong',
  potteryMarket: 'market_pottery', plantMarket: 'market_plants', statueMarket: 'market_statues',
  siren: 'wonder_siren', earthquake: 'wonder_quake', hailstorm: 'wonder_storm', worldtree: 'wonder_worldtree',
};
export const nameOf = (type) => NAMES[type] ?? type;
/** @type {Record<string, any>} */
let modules = {};
try { modules = import.meta.glob(['./models/buildings/index.js', './models/buildings/arch.js', './models/buildings/economy.js', './models/props.js', './models/folk.js', './models/folk/models.js', './models/folk/looks.js'], { eager: true }); } catch { /* plain Node: no glob, placeholders only */ }

/** @param {Record<string, any>} delivered modules by path (tests pass their own) */
export function createSource(delivered = modules) {
  const find = (end) => delivered[Object.keys(delivered).find((k) => k.endsWith(end)) ?? ''] ?? {}, cache = new Map(), failed = new Set();
  const B = find('buildings/index.js'), P = find('models/props.js'), F = find('models/folk.js');
  const has = (m, name) => !!m.TYPES && Object.hasOwn(m.TYPES, name) && !failed.has(name);
  const usable = (m) => Array.isArray(m?.parts) && m.parts.length > 0 && m.parts.every((p) => p.geometry?.attributes.position && p.material);
  const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
  function first(module, name, call, fallback) {
    if (has(module, name)) {
      try { const m = call(); if (usable(m)) return { door: [0, 0], fires: [], ...m, delivered: true }; throw new Error('no parts'); } catch (err) { failed.add(name); console.warn(`[models] ${name}: placeholder instead (${/** @type {any} */ (err)?.message})`); }
    }
    return fallback();
  }
  const stand = (type, people, level) => once(`o|${type}|${people}|${level}`, () => own.building(type, people, level));
  // What is made while the game runs: one after the other in the worker of the models, the nearest first. Two at a time: one is built, one is sorted
  // (town/pieces.js). Without workers the views get one per call of work(), in the main thread.
  /** @type {Map<string, { type: string, people: string, level: number, far: boolean, rank: number, busy?: boolean }>} */
  const queue = new Map(), AT_ONCE = 2;
  let made = 0, busy = 0;
  const threads = () => typeof Worker !== 'undefined' && !!B.buildingAsync;
  const keyOf = (type, people, level, far) => `${far ? 'd' : 'b'}|${type}|${people}|${level}`;
  const next = () => { let best = null; for (const [key, q] of queue) if (!q.busy && (!best || q.rank < best[1].rank)) best = [key, q]; return best; };
  function pump() {
    for (let q; busy < AT_ONCE && (q = next());) { busy++; q[1].busy = true; make(...q).finally(() => { busy--; made++; queue.delete(q[0]); pump(); }); }
  }
  async function make(key, { type, people, level, far }) {
    const name = nameOf(type);
    try {
      const m = await B.buildingAsync(name, people, level, { far });
      if (!usable(m) || (far && !m.far)) throw new Error('no parts');
      const model = { door: [0, 0], fires: [], ...m, delivered: true };
      await prepare(model, { sort: !far && !name.startsWith('field_tile') });
      if (!cache.has(key)) cache.set(key, model);
    } catch (err) {
      console.warn(`[models] ${name}: ${far ? 'no light version' : 'placeholder instead'} (${/** @type {any} */ (err)?.message})`);
      if (far) cache.set(key, null); else failed.add(name);
    }
  }
  const light = (type, people = 'lindra', level = 0) => once(keyOf(type, people, level, true), () => {
    if (!has(B, nameOf(type))) return null;
    try { const m = B.building(nameOf(type), people, level, { far: true }); if (!m?.far || !usable(m)) return null; return { ...m, delivered: true }; } catch (err) { console.warn(`[models] ${type}: no light version (${/** @type {any} */ (err)?.message})`); return null; }
  });
  const near = (type, people = 'lindra', level = 0) => cache.get(`b|${type}|${people}|${level}`) ?? (has(B, nameOf(type)) ? null : building(type, people, level));
  const building = (type, people = 'lindra', level = 0) => once(`b|${type}|${people}|${level}`, () => first(B, nameOf(type), () => B.building(nameOf(type), people, level), () => stand(type, people, level)));
  return {
    /** Does the model come from the design session? */
    delivered: (type) => has(B, nameOf(type)),
    /** level: field 0 … 3 growth, highrise storeys 1 … 8, else 0. The placeholder of highrise is one storey with `stack`.
     *  Building a large delivered model takes up to a second: only while a land is loading, else want(), near() and stand(). */
    building,
    /** The full model if it needs no work any more, else null */
    near,
    /** The same, or its light version, which has all its places (spots, fires, door), else null */
    ready: (type, people = 'lindra', level = 0) => near(type, people, level) ?? cache.get(keyOf(type, people, level, true)) ?? null,
    /** Have it made beside the picture. rank: the smallest first, asking again changes it. @param {{ far?: boolean, rank?: number }} [o] @returns {boolean} true: nothing left to do */
    want(type, people = 'lindra', level = 0, { far = false, rank = 0 } = {}) {
      const key = keyOf(type, people, level, far), old = queue.get(key);
      if (cache.has(key) || !has(B, nameOf(type))) return true;
      if (old) old.rank = rank; else queue.set(key, { type, people, level, far, rank });
      return false;
    },
    /** Once per frame, after everybody has asked. @returns {number} grows with every model that has arrived */
    work() {
      if (threads()) pump();
      else { const q = next(); if (q) { const [key, { type, people, level, far }] = q; queue.delete(key); (far ? light : building)(type, people, level); made++; } }
      return made;
    },
    /** While a land is loading: all of these at once, by several workers. Whoever needs one of them before it is there makes it as always.
     *  @param {[type: string, people: string, level: number, far: boolean][]} list @param {number} [workers] */
    async ahead(list, workers = 1) {
      if (!threads()) return;
      const jobs = list.map((w) => [keyOf(...w), ...w]).filter(([key, type]) => !cache.has(key) && !queue.has(key) && has(B, nameOf(type)));
      B.hire?.(workers);
      try { await Promise.all(jobs.map(([key, type, people, level, far]) => make(key, { type, people, level, far }))); } finally { B.hire?.(1); }
    },
    /** What will probably be asked for soon (ahead.js): workers begin with it, nothing else happens yet. @param {[string, string, number, boolean][]} list */
    foresee(list) { if (threads()) for (const [type, people, level, far] of list) if (has(B, nameOf(type))) B.foresee?.(nameOf(type), people, level, far); },
    /** Are models made beside the picture here? */
    threads,
    /** What is still being made (for measurements) */
    get waiting() { return queue.size; },
    /** Light version of a delivered model for the distance, or null. The first call takes 40 to 600 ms. */
    far: light,
    /** Is it made, or known not to exist? */
    farReady: (type, people = 'lindra', level = 0) => cache.has(`d|${type}|${people}|${level}`),
    /** Placeholder, there at once */
    stand: (type, people = 'lindra', level = 0) => stand(type, people, level),
    /** Tower at corners and ends of walls */
    corner: (people = 'lindra') => once(`c|${people}`, () => first(B, 'wall_corner', () => B.building('wall_corner', people, 0), () => ownProps.prop('corner'))),
    prop: (type, variant = 0) => once(`p|${type}|${variant}`, () => first(P, type, () => P.prop(type, variant), () => ownProps.prop(type, variant))),
    /** Delivered prop, or null */
    given: (type, variant = 0) => (has(P, type) ? once(`p|${type}|${variant}`, () => first(P, type, () => P.prop(type, variant), () => null)) : null),
    /** Placeholder figure for town/folkMaterial.js. @param {'near'|'far'} detail */
    person: (detail = 'near') => once(`f|${detail}`, () => ownFolk.person(detail)),
    /** Pieces of a field of w × d metres: [{ type, x, z, rot, sx, sz }] with types field_*, or null */
    fieldLayout: has(B, 'field_tile') ? find('buildings/economy.js').fieldLayout ?? null : null,
    /** Light behind the windows of delivered houses, 0 … 1 */
    nightGlow: find('buildings/arch.js').nightGlow ?? { value: 0 },
    /** Delivered crowd for all people of a scene, or null: { folk: FolkInstances, stride(action, good), grip, tall(type) in shares of a man, material,
     *  looks(type, people, variant) and sets: which looks wear a shape of the distance model } */
    crowd(parent, options) {
      if (!F.FolkInstances || !F.person) return null;
      try {
        const man = F.person('man').size[2], steps = new Map(), size = new Map();
        return {
          folk: new F.FolkInstances(parent, {}, options), grip: F.GRIP, material: F.person('man').parts[0].material, looks: find('folk/looks.js').lookOf ?? (() => 0), sets: find('folk/models.js').farSets?.() ?? null,
          stride(action, good) { const k = action + good; if (!steps.has(k)) steps.set(k, F.stride(action, good)); return steps.get(k); },
          tall(type) { if (!size.has(type)) size.set(type, F.person(type).size[2] / man); return size.get(type); },
        };
      } catch (err) { console.warn(`[models] folk: placeholder instead (${/** @type {any} */ (err)?.message})`); return null; }
    },
  };
}

/** What the game uses; tests pass their own to the views. */
export const source = createSource();
export const { building, given, person, prop } = source;
