// A world as it is shown while it is built: a simulation that never ticks. Only what has changed is put in or taken out, with the same
// functions a land uses, so everything looks as it will look in the game. The game itself always gets a new simulation (land.js).

import { wrap } from '../fixed.js';
import { addGod } from '../gods.js';
import { resetNav } from '../navgrid.js';
import { layBeds } from '../roadbed.js';
import { Sim } from '../sim.js';
import { addBuilding } from '../town.js';
import { LANDS } from '../lands/index.js';
import { addCompanion, addSettlement, addWall, inhabit } from '../lands/parts.js';
import { addPlatoon } from '../systems/army.js';
import { addCreature, maxHp } from '../systems/creature.js';
import { addNamed } from '../systems/people.js';
import { addHerd } from '../systems/animals.js';
import { plantRock, plantTree } from '../systems/flora.js';
import { tag } from '../systems/goals/world.js';
import { addRelic } from '../systems/relics.js';
import { buildingsIn, placeIn, planOf, wallsIn } from './plans.js';
import { paths } from './land.js';
import { COMPANIONS, beastOf, rivalsIn } from './script.js';

const ID = 'editor', UNLEVELLED = new Set(['wall', 'strongWall', 'gate', 'field']);
/** What is seen of a world; everything else, as its story, changes without the picture noticing */
const SEEN = ['things', 'style', 'snow', 'shapes', 'volcano', 'atmosphere', 'seed'];
/** Late morning */
const NOON = 1600;

export class Show {
  /** @param {any} world @param {any} grids they are read again with every ground() */
  constructor(world, grids) {
    this.grids = grids;
    /** thing id → { thing, ids of its entities } */
    this.shown = new Map();
    /** Entity id → thing id */
    this.owner = new Map();
    this.laid = 0;
    this.def = { id: ID, look: { style: world.style }, places: {}, terrain: { shapes: [], snow: undefined }, props: [], setup: (sim) => { addGod(sim); } };
    LANDS[ID] = this.def;
    this.sim = new Sim({ land: ID, seed: world.seed });
    this.sim.tick = NOON;
    this.setWorld(world);
  }

  /** Follow another state of the world. @returns {boolean} true when the look of the whole land has changed: the picture has to be made anew */
  setWorld(world) {
    if (this.world && SEEN.every((k) => this.world[k] === world[k])) { this.world = world; return false; }
    const { sim, def } = this, fresh = def.look.style !== world.style || (def.terrain.snow ?? 0) !== world.snow || this.air !== world.atmosphere, keep = new Set(world.things);
    if (fresh) { def.look = { style: world.style }; def.terrain = { shapes: [], seed: world.seed, snow: world.snow || undefined }; this.air = world.atmosphere; def.atmosphere = world.atmosphere ? { ash: world.atmosphere.ash / 1000, vents: world.atmosphere.vents.map((v) => ({ ...v, power: v.power / 1000 })) } : undefined; this.def = LANDS[ID] = { ...def }; }
    this.world = world;
    const gods = Math.max(0, ...world.things.filter((t) => t.kind === 'town').map((t) => t.god)) + 1;
    while (sim.gods.length < gods) addGod(sim);
    sim.gods.length = gods;
    for (const t of world.things) if (t.kind === 'town' && t.god >= 0) sim.gods[t.god].people = t.people;
    this.ground();
    for (const [id, s] of this.shown) if (!keep.has(s.thing)) {
      const next = world.things.find((t) => t.id === id);
      if (!next || !this.slide(s, next)) this.take(id);
    }
    for (const t of world.things) if (!this.shown.has(t.id)) this.put(t);
    // A wall takes away the trees and rocks in its way, but in the game those are planted after it
    for (const t of world.things) if (['tree', 'rock'].includes(t.kind) && !this.sim.get(this.shown.get(t.id).ids[0])) { this.take(t.id); this.put(t); }
    this.def.props = world.things.filter((t) => t.kind === 'prop').map(({ type, x, z, rot }) => ({ type, x, z, rot }));
    this.ground();
    this.poke();
    return fresh;
  }

  /** A single tree or rock keeps its entity, so that it does not sprout again. */
  slide(s, next) {
    if (s.ids.length !== 1 || !['tree', 'rock', 'relic'].includes(next.kind)) return false;
    const e = this.sim.get(s.ids[0]);
    if (!e || next.relic !== s.thing.relic || next.species !== s.thing.species) return false;
    this.sim.move(e, next.x, next.z);
    if (next.size) e.size = next.size;
    s.thing = next;
    return true;
  }

  put(t) {
    const { sim } = this, from = sim.nextId;
    if (t.kind === 'tree') plantTree(sim, t.x, t.z, t);
    else if (t.kind === 'rock') plantRock(sim, t.x, t.z, t);
    else if (t.kind === 'relic') addRelic(sim, t.relic, t.x, t.z);
    else if (t.kind === 'guest') { const [home] = sim.all('town'); if (home) addNamed(sim, home.id, t.name, { x: t.x, z: t.z, age: t.age, sex: t.sex }).town = 0; }
    else if (t.kind === 'herd') addHerd(sim, t.x, t.z, t.species, t.n);
    else if (t.kind === 'town') {
      const [food, wood, ore] = t.stock ?? planOf(t).stock, town = addSettlement(sim, { god: t.god, name: t.name, x: t.x, z: t.z, people: t.people, altar: false, stock: { food, wood, ore }, ...(t.god < 0 ? { village: 1 } : {}) });
      for (const b of buildingsIn(t)) { const e = addBuilding(sim, town, b.type, t.x + b.x, t.z + b.z, b.rot, { ...(b.own ? { w: b.w, d: b.d } : {}), ...(b.storeys ? { storeys: b.storeys } : {}), ...(b.ripe !== undefined ? { ripe: b.ripe } : {}) }); if (b.tag && sim.sys.goals?.tags) tag(sim, e, b.tag); }
      for (const p of t.folk ?? []) addNamed(sim, town.id, p.name, { ...placeIn(t, p.x, p.z), age: p.age, sex: p.sex });
      inhabit(sim, town, t.n);
      for (const a of t.armies ?? []) { const p = placeIn(t, a.x, a.z); addPlatoon(sim, town, a.arm, a.n, p.x, p.z, { level: a.level, rot: wrap(a.rot + t.rot) }); }
      for (const w of wallsIn(t)) addWall(sim, town, w.points, { type: w.type, gate: w.gate });
      const b = beastOf(t);
      if (b && t.god === 0) addCompanion(sim, { ...placeIn(t, b.x, b.z), grow: b.grow });
      else if (b && t.god > 0 && rivalsIn(this.world.things).includes(t)) { const c = addCreature(sim, { god: t.god, ...placeIn(t, b.x, b.z), grow: b.grow, species: b.species ?? COMPANIONS[t.god], name: b.name ?? '' }); if (b.muscle !== undefined) { c.muscle = b.muscle; c.hp = maxHp(c); } }
    }
    const ids = [];
    for (let id = from; id < sim.nextId; id++) if (sim.get(id)) { ids.push(id); this.owner.set(id, t.id); }
    this.shown.set(t.id, { thing: t, ids });
  }

  take(id) {
    for (const e of this.shown.get(id).ids) { this.sim.remove(e); this.owner.delete(e); }
    this.sim.cache.buildingsChanged = (this.sim.cache.buildingsChanged ?? 0) + 1;
    this.shown.delete(id);
  }

  /** Ground as it is formed, with level places under all buildings, in the order in which a land builds them */
  ground() {
    const { terrain } = this.sim;
    terrain.heights.set(this.grids.heights);
    for (const t of this.order()) for (const id of this.shown.get(t.id)?.ids ?? []) { const b = this.sim.get(id); if (b?.kind === 'building' && !UNLEVELLED.has(b.type)) terrain.flatten(b.x, b.z, b.w, b.d, b.rot, 1500); }
    layBeds(terrain, paths(this.grids.paint).roads, this.sim.all('building'));
    terrain.version++;
  }
  order() { const towns = this.world.things.filter((t) => t.kind === 'town'), rank = (t) => (t.god < 0 ? 4 : t.god); return towns.sort((a, b) => rank(a) - rank(b)); }

  /** Painted paths and roads; a road brings its bed along */
  paint() {
    const { sim } = this, { nav } = sim.cache, before = sim.sys.nav.roads.join();
    Object.assign(sim.sys.nav, paths(this.grids.paint));
    if (sim.sys.nav.roads.join() !== before) this.ground();
    const c = resetNav(sim);
    // Whoever draws it looks at these numbers, they have to be new ones
    this.laid = Math.max(this.laid, nav?.roadVersion ?? 0, nav?.trodVersion ?? 0) + 1;
    c.roadVersion = c.trodVersion = this.laid;
  }

  /** The picture looks at the world again when the time is another one. It goes round in small steps, so that it stays late morning and several
   *  changes between two pictures never lead back to the time that was drawn last. */
  poke() { this.sim.tick = NOON + ((this.sim.tick - NOON + 10) % 200); }

  thingAt(entity) { return this.owner.get(entity) ?? 0; }
}
