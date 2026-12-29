// Wild sheep and deer: small herds that graze, flee, sleep and slowly grow. An animal: { kind: 'animal', species, sex, born, hp,
// home: [x, z] middle of its grazing ground = its herd, act: graze walk flee sleep held, anim: eat walk run sleep stand, until, path }

import { isHidden } from '../data/trifles.js';
import { ANIMALS, HERD as H } from '../data/animals.js';
import { M, TRIG, TURN, dist, dist2, heading, icos, idiv, isin, toward } from '../fixed.js';
import { walk, walkTo, walkable } from '../nav.js';
import { deposit } from '../town.js';
import { edgeDist } from '../work/shape.js';
import { isDark } from './creature/body.js';
import { onLand } from './physics.js';
import { impactDamage } from './people/life.js';
import { isPerched } from './trifles.js';

export const isYoung = (sim, a) => sim.tick - a.born < H.adultAt;

function addAnimal(sim, x, z, species, home, born) {
  return sim.add({ kind: 'animal', species, x, z, rot: sim.rng.int(TURN), sex: sim.rng.int(2), born, hp: ANIMALS[species].hp, home, act: 'graze', anim: 'stand', until: sim.tick + sim.rng.int(60), path: null });
}
/** Settle a herd. @param {'sheep'|'deer'} species @returns {any[]} the animals; fewer when the land is full or has no room */
export function addHerd(sim, x, z, species, n) {
  if (!Object.hasOwn(ANIMALS, species)) throw new Error(`Unknown animal ${species}`);
  const out = [];
  for (let tries = n * 12; tries > 0 && out.length < n && sim.count('animal') < H.max; tries--) {
    const px = onLand(x + sim.rng.range(-H.r, H.r)), pz = onLand(z + sim.rng.range(-H.r, H.r));
    if (dist2(px, pz, x, z) <= H.r * H.r && walkable(sim, px, pz)) out.push(addAnimal(sim, px, pz, species, [x, z], sim.tick - H.adultAt - sim.rng.int(H.adultAt)));
  }
  // At least one of each sex, so that the herd can grow
  if (out.length > 1 && out.every((a) => a.sex === out[0].sex)) out[1].sex = 1 - out[0].sex;
  return out;
}

const away = (a, x, z, turn) => { const h = heading(a.x - x, a.z - z) + turn; return { x: onLand(a.x + idiv(isin(h) * H.way, TRIG)), z: onLand(a.z + idiv(icos(h) * H.way, TRIG)) }; };
function flee(sim, a, x, z) {
  if (a.act === 'flee' && a.until > sim.tick) return;
  for (const turn of [sim.rng.range(-400, 400), 800, -800]) {
    const to = away(a, x, z, turn);
    if (!walkable(sim, to.x, to.z) || !walkTo(sim, a, to.x, to.z)) continue;
    a.act = 'flee'; a.anim = 'run'; a.until = sim.tick + H.flee;
    return;
  }
}

/** What frightens it now, or null. */
function danger(sim, a) {
  const { shyPeople, shyCreature } = ANIMALS[a.species];
  for (const c of sim.all('creature')) {
    const d = dist2(a.x, a.z, c.x, c.z), hunts = c.target === a.id && c.act === 'eat.animal' && c.step > 0;
    if (c.act !== 'sleep' && c.act !== 'faint' && d < (hunts ? H.hunter * H.hunter : shyCreature * shyCreature)) return c;
  }
  if (sim.count('fire')) { const f = sim.nearest(a.x, a.z, H.fright, 'fire'); if (f) return f; }
  return shyPeople ? sim.nearest(a.x, a.z, shyPeople, 'person', (p) => !p.door && !isHidden(p)) : null;
}

function think(sim, a) {
  const d = danger(sim, a);
  if (d) { flee(sim, a, d.x, d.z); return; }
  if (sim.tick < a.until || a.path) return;
  if (isDark(sim)) { a.act = 'sleep'; a.anim = 'sleep'; a.until = sim.tick + 50; return; }
  const r = sim.rng.int(H.r), t = sim.rng.int(TURN), x = onLand(a.home[0] + idiv(isin(t) * r, TRIG)), z = onLand(a.home[1] + idiv(icos(t) * r, TRIG));
  a.until = sim.tick + sim.rng.range(...H.graze);
  if (a.act !== 'walk' && walkable(sim, x, z) && walkTo(sim, a, x, z)) { a.act = 'walk'; a.anim = 'walk'; } else { a.act = 'graze'; a.anim = 'eat'; }
}

function live(sim, a) {
  if (a.heldBy !== undefined || a.fly) { if (a.act !== 'held') { a.act = 'held'; a.anim = 'run'; a.path = null; } return; }
  if (isPerched(a)) return; // on a roof it stays where it is
  if (a.act === 'held') {
    // Set down far away it stays there
    if (dist2(a.x, a.z, a.home[0], a.home[1]) > 9 * H.r * H.r) a.home = [a.x, a.z];
    a.act = 'graze'; a.anim = 'stand'; a.until = sim.tick + 20;
  }
  if ((sim.tick + a.id) % H.think === 0) think(sim, a);
  if (!a.path) return;
  const s = ANIMALS[a.species], state = walk(sim, a, a.act === 'flee' ? s.run : s.speed);
  if (state !== 'moving') { a.path = null; a.act = 'graze'; a.anim = 'eat'; a.until = sim.tick + sim.rng.range(...H.graze); }
}

function breed(sim) {
  const herds = new Map();
  for (const a of sim.all('animal')) if (a.home) { const k = `${a.species} ${a.home}`; if (!herds.has(k)) herds.set(k, []); herds.get(k).push(a); }
  for (const herd of herds.values()) {
    const grown = herd.filter((a) => !isYoung(sim, a) && a.act !== 'held'), mother = grown.find((a) => a.sex === 0);
    if (!mother || !grown.some((a) => a.sex === 1) || herd.length >= H.most || sim.count('animal') >= H.max || sim.rng.int(1000) >= H.breed) continue;
    const y = addAnimal(sim, mother.x, mother.z, mother.species, [...mother.home], sim.tick);
    sim.emit('animalBorn', { id: y.id, species: y.species, x: y.x, z: y.z });
  }
}

/** Herds graze their way to the closest large meadow. */
function lure(sim) {
  const W = H.meadow, ground = sim.list('building').filter((b) => b.type === 'meadow' && !b.site && idiv(b.w, M) * idiv(b.d, M) >= W.area), herds = new Map();
  if (!ground.length) return;
  for (const a of sim.all('animal')) if (a.home) {
    const k = `${a.home}`;
    if (!herds.has(k)) {
      const [x, z] = a.home, b = ground.reduce((p, q) => (dist2(q.x, q.z, x, z) < dist2(p.x, p.z, x, z) ? q : p)), d = dist2(b.x, b.z, x, z);
      const to = d > W.r * W.r || !d ? null : toward({ x, z }, b, Math.min(W.step, dist(b.x, b.z, x, z)));
      herds.set(k, to && walkable(sim, to.x, to.z) ? [to.x, to.z] : a.home);
    }
    a.home = [...herds.get(k)];
  }
}

/** At a store of the god the animal becomes food. */
function store(sim, a, god) {
  const b = sim.nearest(a.x, a.z, 20 * M, 'building', (o) => !o.site && (o.type === 'storehouse' || o.type === 'centre') && sim.get(o.town)?.god === god && edgeDist(o, a.x, a.z) <= H.storeReach);
  if (!b) return;
  const amount = deposit(sim, sim.get(b.town), 'food', idiv(ANIMALS[a.species].food, isYoung(sim, a) ? 2 : 1));
  if (!amount) return;
  sim.remove(a);
  sim.emit('stored', { res: 'food', amount, god, x: a.x, z: a.z });
}

export default {
  id: 'animals',
  tick(sim) {
    if (!sim.count('animal')) return;
    for (const e of [...sim.events]) {
      if (e.type === 'setDown' && !e.shaken) { const a = sim.get(e.id); if (a?.kind === 'animal' && a.species) store(sim, a, e.god); }
      if (e.type === 'impact' && e.speed >= 300) for (const a of sim.near(e.x, e.z, H.fright, 'animal')) if (a.species && a.id !== e.id && a.heldBy === undefined && a.y === undefined) flee(sim, a, e.x, e.z);
    }
    for (const a of [...sim.all('animal')]) if (a.species) live(sim, a);
    if (sim.tick % H.breedEvery === 0) { breed(sim); lure(sim); }
  },
  impact(sim, body, hit, speed) {
    const n = impactDamage(speed), by = sim.sys.physics.bodies[body.id]?.by ?? -1;
    if (n) for (const a of [hit, body]) if (a?.kind === 'animal' && a.species && sim.get(a.id) === a) {
      a.hp -= n;
      if (a.hp <= 0) { sim.remove(a); sim.emit('animalDied', { id: a.id, cause: 'fall', by, x: a.x, z: a.z }); }
    }
  },
};
