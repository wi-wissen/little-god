// The miracle owns its bindings. The reverse link lets work, combat and the hand check a target in constant time.
import { BUILDINGS } from '../../data/buildings.js';
import { MIRACLES } from '../../data/miracles.js';
import { NATURE } from '../../data/nature.js';
import { isHidden } from '../../data/trifles.js';
import { dist2, idiv } from '../../fixed.js';
import { allied } from '../../relations.js';
import { isDone } from '../../town.js';
import { edgeDist } from '../../work/shape.js';
import { touch } from '../../work/sites.js';
import { deed } from '../alignment.js';
import { isRooted, plantTree, treeFits } from '../flora.js';
import { divineRange } from '../influence.js';
import { interrupt } from '../people/life.js';
import { harm, ownerOf } from './harm.js';
import { underForeignDome } from './shield.js';

const W = MIRACLES.overgrowth;
const owner = (sim, e) => ownerOf(sim, e.kind === 'engine' ? sim.get(e.platoon) ?? e : e);

function sow(sim, m) {
  const w = W.pour;
  if (m.n >= w.trees || sim.count('tree') >= NATURE.maxTrees) return;
  for (let i = 0; i < w.tries; i++) {
    const dx = sim.rng.range(-m.r, m.r), dz = sim.rng.range(-m.r, m.r);
    const x = m.x + dx, z = m.z + dz;
    if (dx * dx + dz * dz > m.r * m.r || !treeFits(sim, x, z)) continue;
    const t = plantTree(sim, x, z, { size: w.size });
    m.n++;
    m.seen.push(t.id);
    sim.emit('sprout', { id: t.id, miracle: m.type, x, z, god: m.god });
    deed(sim, m.god, 'treePlanted');
    break;
  }
}

function grow(sim, m) {
  const w = W.pour;
  if ((sim.tick - m.from) % w.every) return;
  sow(sim, m);
  const before = m.seen.length;
  for (const t of sim.near(m.x, m.z, m.r, 'tree')) {
    if (!isRooted(t) || t.kept || isHidden(t) || t.size >= 1000) continue;
    t.size = Math.min(1000, t.size + w.growth);
    if (!m.seen.includes(t.id)) m.seen.push(t.id);
  }
  for (const b of sim.near(m.x, m.z, m.r + NATURE.buildingReach, 'building')) {
    if (b.type !== 'field' || !isDone(b) || b.crop || b.ripe >= 1000 || edgeDist(b, m.x, m.z) > m.r) continue;
    b.ripe = Math.min(1000, b.ripe + w.field);
    if (!m.seen.includes(b.id)) m.seen.push(b.id);
  }
  deed(sim, m.god, 'cultivated', m.seen.length - before);
}

// The first roots break through foundations once per impact. Only finished, surviving ordinary buildings can be bound.
function strikeBuilding(sim, m, b) {
  const d = edgeDist(b, m.x, m.z);
  if (d > m.r) return false;
  const { buildingDamage, buildingRim } = W.throw;
  const amount = buildingDamage - idiv((buildingDamage - buildingRim) * d, m.r);
  const sheltered = underForeignDome(sim, m.god, b.x, b.z);
  const hit = harm(sim, b, amount, 'overgrowth', m.god);
  const bindable = !sheltered && b.hp > 0 && !b.site && !BUILDINGS[b.type].wonder;
  if (!b.vines && (hit || bindable)) deed(sim, m.god, 'blockaded');
  return bindable;
}

function bind(sim, m) {
  if (m.mode !== 'throw') return;
  const warned = new Set();
  for (const e of sim.near(m.x, m.z, m.r + NATURE.buildingReach)) {
    const building = e.kind === 'building';
    if (!building && e.kind !== 'engine' && e.kind !== 'person') continue;
    const god = owner(sim, e);
    if (allied(sim, god, m.god)) continue;
    if (building) {
      if (!strikeBuilding(sim, m, e)) continue;
    } else {
      if (isHidden(e) || e.fly || e.door || e.heldBy !== undefined || dist2(e.x, e.z, m.x, m.z) > m.r ** 2) continue;
      if (underForeignDome(sim, m.god, e.x, e.z)) continue;
      if (!e.vines) deed(sim, m.god, 'entangled');
    }
    if (e.kind === 'person') {
      if (!e.vines && !e.platoon) interrupt(sim, e);
      e.vineTick ??= sim.tick + W.throw.delay;
    }
    e.vines = m.id;
    m.seen.push(e.id);
    if (building) touch(sim);
    if (god >= 0 && !warned.has(god)) {
      warned.add(god);
      sim.emit('overgrown', { god, by: m.god, x: e.x, z: e.z, ticks: W.throw.ticks });
    }
  }
}

// A new throw takes over the same timer. It neither stacks damage nor restarts the rescue window.
function tighten(sim, m) {
  const w = W.throw;
  for (const id of m.seen) {
    const p = sim.get(id);
    if (p?.vines !== m.id || p.kind !== 'person') continue;
    p.vineTick ??= m.from + w.delay;
    if (sim.tick < p.vineTick) continue;
    p.vineTick = sim.tick + w.every;
    harm(sim, p, w.damage, 'overgrowth', m.god);
  }
}

function release(sim, e) {
  if (e.kind === 'person') e.vineTick = undefined;
  e.vines = undefined;
  if (e.kind === 'building') touch(sim);
}

export const cutVines = {
  check(sim, { god, target }) {
    const e = sim.get(target);
    return e?.vines && owner(sim, e) === god && divineRange(sim, god, e.x, e.z) ? null : 'err.influence';
  },
  run(sim, { god, target }) {
    const e = sim.get(target);
    release(sim, e);
    sim.emit('vinesCut', { god, id: target, x: e.x, z: e.z });
  },
};

export const overgrowth = {
  ticks: (m) => W[m.mode].ticks,
  land: bind,
  tick(sim, m) {
    if (m.mode === 'throw') tighten(sim, m);
    else grow(sim, m);
  },
  end(sim, m) {
    if (m.mode === 'throw') for (const id of m.seen) {
      const e = sim.get(id);
      if (e?.vines === m.id) release(sim, e);
    }
  },
};
