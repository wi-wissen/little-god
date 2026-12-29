// Burning things, spreading and extinguishing (section 8). A fire is an entity (types.js) with, besides heat: fuel (looks left),
// gen (how many sparks away from the first flame). on = id of the burning thing, 0 = the ground. Buildings and people burn from fire
// alone only for a while, and every generation of sparks is weaker, so a fire always dies out.
// sim.sys.fire.spent[id] = tick until which a burnt or wet thing does not catch fire again.

import { BUILDINGS } from '../data/buildings.js';
import { FIRE as F } from '../data/miracles.js';
import { WEATHER } from '../data/weather.js';
import { M, TRIG, TURN, clamp, icos, idiv, isin } from '../fixed.js';
import { allied } from '../relations.js';
import { edgeDist } from '../work/shape.js';
import { rainOf } from '../weather.js';
import { onLand } from './physics.js';
import { harm, isTarget, ownerOf } from './miracles/harm.js';
import { shielded } from './miracles/shield.js';

/** Building site of a wonder: burns down slowly, by a clock of its own */
export const isYard = (e) => e?.kind === 'building' && !!e.site && !!BUILDINGS[e.type].wonder;
const isField = (e) => e.kind === 'building' && e.type === 'field';
const sort = (e) => (isField(e) ? 'field' : e.kind);
/** Farthest wall from the middle of a building */
const FAR = Math.max(...Object.values(BUILDINGS).map((b) => idiv(b.w + b.d, 2)), 33 * M);

/** Things that burn. */
function burns(e) {
  switch (e.kind) {
    case 'wonder': return e.type === 'worldtree' && e.hp > 0;
    case 'tree': return true;
    case 'pile': return e.res !== 'ore' && e.amount > 0;
    case 'person': case 'soldier': case 'animal': return isTarget(e);
    case 'building': return e.type !== 'wall' && e.type !== 'strongWall' && (e.type !== 'field' || (!e.site && e.ripe > 100));
    default: return false;
  }
}

/** Fire on a thing, or undefined (also for the renderer). */
export function fireOn(sim, id) {
  const f = sim.cache.burning?.get(id);
  return f && sim.get(f.id) === f ? f : undefined;
}

/** Set a certain thing on fire. @returns {any} the fire or null */
export function kindle(sim, e, god = -1, gen = 0) {
  const s = sim.sys.fire;
  if (!burns(e) || allied(sim, god, ownerOf(sim, e)) || fireOn(sim, e.id) || (s.spent[e.id] ?? 0) > sim.tick || sim.count('fire') >= F.max) return null;
  if (sim.terrain.isWater(e.x, e.z) || shielded(sim, e.x, e.z, F.spark) <= 0) return null;
  return light(sim, e.x, e.z, e, god, gen, F[sort(e)].fuel);
}
/** Tell the owner how long the site has left, in ticks. */
const alert = (sim, f, e) => sim.emit('blaze', { id: e.id, building: e.type, town: e.town, god: ownerOf(sim, e), by: f.god, x: e.x, z: e.z, in: (F.yard.looks - f.looks) * F.every });
function light(sim, x, z, e, god, gen, fuel) {
  const f = sim.add({ kind: 'fire', x, z, on: e?.id ?? 0, heat: F.start, god, fuel, gen });
  if (e) sim.cache.burning.set(e.id, f);
  sim.emit('fire', { id: f.id, x, z, on: f.on, what: e?.kind ?? '', god });
  if (isYard(e)) { f.whole = e.hp; f.looks = 0; alert(sim, f, e); }
  return f;
}
/** Set the bare ground on fire. */
export function kindleGround(sim, x, z, god = -1, fuel = F.ground.fuel) {
  if (sim.count('fire') >= F.max || sim.terrain.isWater(x, z) || shielded(sim, x, z, F.spark) <= 0) return null;
  return light(sim, x, z, null, god, 0, fuel);
}

/** Closest thing around a place that can burn. */
function fuelAt(sim, x, z, r, except = 0) {
  let best = null, bd = 0;
  const look = (e, d) => { if (e.id !== except && (!best || d < bd || (d === bd && e.id < best.id)) && burns(e) && !fireOn(sim, e.id)) { best = e; bd = d; } };
  sim.grid.scan(x, z, r, undefined, (e, d2) => { if (e.kind !== 'building') look(e, d2); });
  sim.grid.scan(x, z, r + FAR, 'building', (b) => { const d = edgeDist(b, x, z); if (d <= r) look(b, d * d); });
  return best;
}

/** Set something or a place on fire. @returns {any} the fire or null */
export function ignite(sim, x, z, god = -1) {
  const e = fuelAt(sim, x, z, F.catch);
  return (e && kindle(sim, e, god)) || kindleGround(sim, x, z, god);
}
/** Set up to n things around a place on fire. */
export function igniteAround(sim, x, z, r, n, god = -1) {
  const list = sim.near(x, z, r).filter((e) => e.kind !== 'building');
  for (const b of sim.near(x, z, r + FAR, 'building')) if (edgeDist(b, x, z) <= r) list.unshift(b);
  for (const e of list) if (n > 0 && kindle(sim, e, god)) n--;
}

function out(sim, f, more = {}) {
  const e = f.on ? sim.get(f.on) : null;
  if ((more.quenched || more.rain) && isYard(e)) sim.emit('blazeOut', { id: e.id, building: e.type, town: e.town, god: ownerOf(sim, e), x: e.x, z: e.z });
  sim.remove(f);
  if (f.on && sim.cache.burning.get(f.on) === f) sim.cache.burning.delete(f.on);
  sim.emit('fireOut', { id: f.id, x: f.x, z: f.z, on: f.on, god: f.god, ...more });
}

/** Water from any source: puts out; what was burning stays wet for a while. @returns {number} fires put out */
export function quench(sim, x, z, r) {
  let n = 0;
  for (const f of sim.all('fire')) {
    const e = f.on ? sim.get(f.on) : null, dx = f.x - x, dz = f.z - z;
    if (dx * dx + dz * dz > r * r && !(e?.kind === 'building' && edgeDist(e, x, z) <= r)) continue;
    if (e) sim.sys.fire.spent[e.id] = sim.tick + F.wet;
    out(sim, f, { quenched: 1 });
    n++;
  }
  return n;
}

const dryness = (sim, x, z) => F.dry.low + idiv((F.dry.top - F.dry.low) * clamp(sim.terrain.heightAt(x, z), 0, F.dry.high), F.dry.high);

/** One spark flies to a random place near by. */
function spark(sim, f, e) {
  let chance = idiv(F.spread * f.heat, 1000);
  for (let i = 0; i < f.gen; i++) chance = idiv(chance * F.decay, 1000);
  if (sim.rng.int(1000) >= idiv(chance * (1000 - rainOf(sim)), 1000)) return;
  const a = sim.rng.int(TURN), d = sim.rng.int(F.reach) + (e?.w ? idiv(Math.min(e.w, e.d), 2) : 0);
  const x = onLand(f.x + idiv(isin(a) * d, TRIG)), z = onLand(f.z + idiv(icos(a) * d, TRIG)), t = fuelAt(sim, x, z, F.catch, f.on);
  if (!t) return;
  const dry = idiv(dryness(sim, t.x, t.z) * F.catches[t.kind === 'tree' ? t.species : sort(t)], 1000);
  if (sim.rng.int(1000) < dry) kindle(sim, t, f.god, f.gen + 1);
}

/** What the flames do to the burning thing. */
function consume(sim, f, e) {
  if (isYard(e) && f.whole) {
    const T = F.yard.looks, at = (n) => idiv(f.whole * n * n, T * T), n = ++f.looks;
    if (n === F.yard.again) alert(sim, f, e);
    harm(sim, e, n >= T ? e.hp : at(n) - at(n - 1), 'fire', f.god);
    return;
  }
  const { damage = 0, permille = 0 } = F[sort(e)], n = idiv(damage * f.heat, 1000);
  if (e.kind === 'pile') { e.amount -= Math.min(e.amount, n); if (e.amount <= 0) burnt(sim, f, e); } else if (isField(e)) {
    e.ripe = Math.max(0, e.ripe - n);
    if (e.crop) { e.crop = idiv(e.crop * 95, 100); if (!e.crop) { e.crop = undefined; e.ripe = 0; } }
  } else if (e.kind !== 'tree') harm(sim, e, n + idiv(permille * (e.kind === 'building' ? BUILDINGS[e.type].hp * (e.storeys ?? 1) : 0) * f.heat, 1000000), 'fire', f.god);
}
function burnt(sim, f, e) { sim.remove(e); sim.emit('burnt', { id: e.id, kind: e.kind, x: e.x, z: e.z, god: f.god }); }

function look(sim, f) {
  const e = f.on ? sim.get(f.on) : null;
  if (f.on && !e) { out(sim, f); return; }
  if (e && (e.x !== f.x || e.z !== f.z)) sim.move(f, e.x, e.z);
  // Rain puts out what burns in the open; a house on fire needs somebody with water, a site has no roof yet
  const rain = rainOf(sim), wet = WEATHER.douse;
  if (rain >= wet.from && (e?.kind !== 'building' || isField(e) || isYard(e))) {
    f.fuel -= idiv(wet.fuel * rain, 1000);
    if (f.fuel <= 0) { if (e) sim.sys.fire.spent[e.id] = sim.tick + F.wet; out(sim, f, { rain: 1 }); return; }
  }
  if (f.fuel > 0) { if (!isYard(e)) f.fuel--; f.heat = Math.min(f.top ?? 1000, f.heat + F.rise); } else f.heat -= F.fall;
  if (f.heat <= 0) {
    // A tree is burnt down at the end, everything else has got away with scars
    if (e?.kind === 'tree') burnt(sim, f, e); else if (e) sim.sys.fire.spent[e.id] = sim.tick + F.spent;
    out(sim, f);
    return;
  }
  if (e) consume(sim, f, e);
  // A site burns for long, but throws sparks no longer than a house
  if (!isYard(e) || f.looks <= F.building.fuel) spark(sim, f, e);
}

export default {
  id: 'fire',
  init: () => ({ spent: {} }),
  load(sim) { sim.cache.burning = new Map(); for (const f of sim.all('fire')) if (f.on) sim.cache.burning.set(f.on, f); },
  tick(sim) {
    const { spent } = sim.sys.fire;
    if (sim.tick % F.wet === 0) for (const id in spent) if (spent[id] <= sim.tick) delete spent[id];
    if (!sim.count('fire')) return;
    const now = [];
    for (const f of sim.all('fire')) {
      if ((sim.tick + f.id) % F.every === 0) now.push(f);
      // Flames stay with what moves
      else if (f.on) { const e = sim.get(f.on); if (e && (e.x !== f.x || e.z !== f.z)) sim.move(f, e.x, e.z); }
    }
    for (const f of now) if (sim.get(f.id) === f) look(sim, f);
  },
  /** Burning things set on fire what they strike. */
  impact(sim, body, hit) {
    const f = fireOn(sim, body.id);
    if (f) { if (hit) kindle(sim, hit, f.god); else ignite(sim, body.x, body.z, f.god); }
  },
};
