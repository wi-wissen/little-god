import { describe, expect, it } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { launch, massOf } from '../../src/sim/systems/physics.js';
import { addNamed, hurt, leaveTown, named } from '../../src/sim/systems/people.js';
import { addRelic, relicOf } from '../../src/sim/systems/relics.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { ageOf, addPerson } from '../../src/sim/town.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { smallTown } from './towns.js';

const go = (sim, type, more) => { const cmd = { type, god: 0, ...more }, code = sim.check(cmd); if (!code) { sim.command(cmd); sim.step(); } return code; };
const down = (sim, x, z) => go(sim, 'release', { x, y: Math.max(0, sim.terrain.heightAt(x, z)), z, vx: 0, vy: 0, vz: 0 });
/** A place on land far outside the influence. */
function abroad(sim, at) {
  sim.step();
  for (let r = 90 * M; r < 400 * M; r += 5 * M) for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const x = at.x + dx * r, z = at.z + dz * r;
    if (sim.terrain.inside(x, z) && sim.terrain.heightAt(x, z) > 500 && !inInfluence(sim, 0, x, z)) {
      // The hand has been out there for a while
      Object.assign(sim.gods[0].hand, { x, z });
      sim.run(200);
      return { x, z };
    }
  }
  throw new Error('no place');
}
/** A place in the sea. */
function sea(sim) { for (let x = M; x < 512 * M; x += 4 * M) for (let z = M; z < 512 * M; z += 4 * M) if (sim.terrain.heightAt(x, z) < -1000) return { x, z }; throw new Error('no sea'); }
const collect = (sim, n, type) => { const out = []; for (let i = 0; i < n; i++) { sim.step(); out.push(...sim.events.filter((e) => e.type === type)); } return out; };

describe('figures of the story', () => {
  it('neither age nor starve, and are only dazed by what kills others', () => {
    const { sim, town, at } = smallTown({ people: 0, homes: 0 }), p = addNamed(sim, town.id, 'mira', { x: at.x + 8 * M, z: at.z + 12 * M, age: 16 });
    expect([addNamed(sim, town.id, 'mira', {}), named(sim, 'mira'), named(sim, 'oda')]).toEqual([p, p, null]);
    const age = ageOf(sim, p);
    town.stock.food = 0;
    sim.run(3 * DAY);
    expect([Math.abs(ageOf(sim, p) - age) <= PEOPLE.think, p.hp, sim.get(p.id)]).toEqual([true, PEOPLE.hp, p]);
    expect(hurt(sim, p, 500, 'rock', 0)).toBe(false);
    expect(sim.events.find((e) => e.type === 'dazed')).toMatchObject({ who: 'mira' });
    expect([p.act, p.hp, hurt(sim, p, 500, 'rock', 0)]).toEqual(['down', PEOPLE.dazedHp, false]);
    sim.run(PEOPLE.dazedTicks - 5);
    expect(p.act).toBe('down');
    sim.run(20);
    expect([p.act === 'down', sim.count('corpse')]).toEqual([false, 0]);
    leaveTown(sim, p, 0);
    expect(p.town).toBe(town.id);
  });
  it('are lifted and set down everywhere, others are not; survive a fall and the altar', () => {
    const { sim, town, at } = smallTown({ people: 0, homes: 0 }), o = abroad(sim, at);
    const p = addNamed(sim, town.id, 'bero', o), q = addPerson(sim, town, o.x + M, o.z);
    expect([go(sim, 'grab', { target: q.id }), go(sim, 'grab', { target: p.id }), down(sim, o.x + 2 * M, o.z)]).toEqual(['err.influence', null, null]);
    expect([p.x, p.town]).toEqual([o.x + 2 * M, town.id]);
    launch(sim, p, { x: o.x, y: 90000, z: o.z, vx: 0, vy: -2000, vz: 0 }, 0);
    expect(collect(sim, 200, 'dazed').length).toBe(1);
    expect(p.act).toBe('down');
    const altar = [...sim.all('building')].find((b) => b.type === 'altar');
    expect(altar).toBeTruthy();
    expect([go(sim, 'grab', { target: p.id }), down(sim, altar.x, altar.z)]).toEqual([null, null]);
    expect(sim.get(p.id)).toBe(p);
  });
  it('are nothing for the creature to eat', () => {
    const { sim, town, at } = smallTown({ people: 0, homes: 0 }), c = addCreature(sim, { god: 0, x: at.x + 14 * M, z: at.z + 14 * M });
    const p = addNamed(sim, town.id, 'oda', { x: c.x + 3 * M, z: c.z }), q = addPerson(sim, town, c.x, c.z + 3 * M);
    const eat = (e) => sim.check({ type: 'creatureUse', god: 0, target: e.id, deed: 'eat.person' });
    expect([eat(p), eat(q)]).toEqual(['err.creature.target', null]);
  });
});

describe('relics', () => {
  it('are lifted everywhere, tell where they come to lie and keep their weight', () => {
    const { sim, at } = smallTown({ people: 0, homes: 0 }), o = abroad(sim, at), e = addRelic(sim, 'table', o.x, o.z, { mass: 900 });
    expect([e.mass, massOf(e), addRelic(sim, 'table', 0, 0), relicOf(sim, 'table'), relicOf(sim, 'spoon')]).toEqual([300, 300, e, e, null]);
    expect(go(sim, 'grab', { target: e.id })).toBe(null);
    expect(down(sim, o.x + 3 * M, o.z)).toBe(null);
    expect(sim.events.find((v) => v.type === 'relicMoved')).toMatchObject({ relic: 'table', x: o.x + 3 * M, z: o.z });
    launch(sim, e, { x: o.x, y: 9000, z: o.z, vx: 300, vy: 300, vz: 0 }, 0);
    expect(collect(sim, 300, 'relicMoved').length).toBe(1);
  });
  it('come home from the sea after ten seconds, also after saving', () => {
    const { sim, at } = smallTown({ people: 0, homes: 0 }), w = sea(sim), e = addRelic(sim, 'boat', at.x + 20 * M, at.z + 20 * M);
    launch(sim, e, { x: w.x, y: 3000, z: w.z, vx: 0, vy: 0, vz: 0 }, 0);
    while (e.fly) sim.step();
    expect(sim.terrain.isWater(e.x, e.z)).toBe(true);
    sim.run(50);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    expect(collect(sim, 40, 'relicHome')).toEqual([]);
    expect(collect(sim, 20, 'relicHome')).toEqual([{ type: 'relicHome', relic: 'boat', id: e.id, x: e.home[0], z: e.home[1] }]);
    b.run(60);
    expect(b.hash()).toBe(sim.hash());
  });
});

describe('the creature abroad', () => {
  it('is stroked and led where its god has no influence', () => {
    const { sim, at } = smallTown({ people: 0, homes: 0 }), o = abroad(sim, at), c = addCreature(sim, { god: 0, ...o });
    expect(inInfluence(sim, 0, c.x, c.z)).toBe(false);
    expect([go(sim, 'stroke', { amount: 20 }), go(sim, 'creatureGo', { x: o.x, z: o.z }), go(sim, 'creatureLeash', { x: o.x, z: o.z })]).toEqual([null, null, null]);
  });
});
