// R13: who asks for help lets the hand in. And quests that begin before the town they are about can empty in one go.
import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { inInfluence } from '../../src/sim/systems/influence.js';

const sim = (land = 'cove') => { const s = new Sim({ land, seed: 1, options: { story: 1 } }); s.step(); return s; };
/** Until the quest stands as asked for, at most so many minutes */
const until = (s, id, state, minutes) => { for (const end = s.tick + minutes * 600; s.tick < end && s.sys.goals.rows[id].s !== state;) s.step(); return s.sys.goals.rows[id].s; };
const send = (s, type, more) => { const cmd = { type, god: 0, ...more }, code = s.check(cmd); if (!code) s.command(cmd); s.step(); return code; };
const pour = ({ x, z }) => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, mode: 'pour' });

describe('help beyond the border', () => {
  it('land 2: whoever takes rain to the burning smokehouse may let it go there, without a building on the way', () => {
    const s = sim(), at = s.def.places.Psmoke, god = s.gods[0];
    god.mana = 5000;
    expect(send(s, 'prepare', { miracle: 'water' })).toBeNull();
    expect(inInfluence(s, 0, at.x, at.z)).toBe(false);
    expect(s.check({ type: 'miracle', god: 0, ...pour(at) })).toBe('err.influence');
    expect(until(s, 'q4', 1, 25)).toBe(1);
    // Half a minute to listen, one more to find the way
    for (let i = 0; i < 900; i++) s.step();
    god.mana = 5000;
    if (!god.hand.miracle) send(s, 'prepare', { miracle: 'water' });
    expect(s.check({ type: 'miracle', god: 0, ...pour({ x: at.x + 60 * M, z: at.z - 60 * M }) })).toBe('err.influence');
    expect(send(s, 'miracle', pour(at))).toBeNull();
    expect(until(s, 'q4', 2, 1)).toBe(2);
    expect(s.sys.goals.rows.q4.way).toBe('q4.g');
    // Nobody asks any longer: the bench and the fish stand close by have quests of their own
    for (const id of ['q3', 'q3.g', 'q5', 'q5.b']) s.sys.goals.rows[id].s = 3;
    god.mana = 5000;
    send(s, 'prepare', { miracle: 'water' });
    expect(s.check({ type: 'miracle', god: 0, ...pour(at) })).toBe('err.influence');
  });

  it('nothing but rain, and no building', () => {
    const s = sim(), at = s.def.places.Psmoke, god = s.gods[0];
    until(s, 'q4', 1, 25);
    god.mana = 20000; god.unlocked.push('fire');
    god.hand.miracle = 'fire';
    expect(s.check({ type: 'miracle', god: 0, ...pour(at) })).toBe('err.influence');
    delete god.hand.miracle;
    expect(s.check({ type: 'build', god: 0, building: 'altar', x: at.x + 14 * M, z: at.z, rot: 0 })).not.toBeNull();
  });

  it('land 3: the rocks before the echo may be taken however long the hand is away from home', () => {
    const s = sim('fjell'), at = s.def.places.Pecho, rock = s.nearest(at.x, at.z, 18 * M, 'rock');
    send(s, 'hand', { x: at.x, z: at.z });
    for (let i = 0; i < 300; i++) s.step();
    expect(s.check({ type: 'grab', god: 0, target: rock.id })).toBe('err.influence');
    expect(until(s, 'q1', 1, 6)).toBe(1);
    expect(send(s, 'grab', { target: rock.id })).toBeNull();
    for (let i = 0; i < 300; i++) s.step();
    expect(s.check({ type: 'release', god: 0, x: at.x + 24 * M, y: 0, z: at.z, vx: 0, vy: 0, vz: 0 })).toBeNull();
  });

  it('land 5: trees behind the city of another god may be taken, his people not', () => {
    const s = sim('blossom'), at = s.def.places.Pback, near = () => s.nearest(at.x, at.z, 22 * M, 'tree'), tree = near();
    send(s, 'hand', { x: at.x, z: at.z });
    for (let i = 0; i < 300; i++) s.step();
    const own = [...s.all('person')].find((p) => p.town === [...s.all('town')].find((t) => t.name === 'silk').id && !p.named);
    s.move(own, at.x, at.z);
    expect(s.check({ type: 'grab', god: 0, target: tree.id })).toBe('err.influence');
    expect(until(s, 'q1', 1, 9)).toBe(1);
    s.move(own, at.x, at.z);
    // Ioshi's hand may have carried the first tree away meanwhile
    expect(s.check({ type: 'grab', god: 0, target: near().id })).toBeNull();
    expect(s.check({ type: 'grab', god: 0, target: own.id })).toBe('err.influence');
  });

  it('the smokehouse burns for a good two minutes and then is gone', () => {
    const s = sim();
    until(s, 'q4', 1, 25);
    const from = s.tick;
    until(s, 'q4', 3, 5);
    // Lost, and no crime
    expect([s.sys.goals.rows.q4.way, s.sys.goals.rows.lost.s]).toEqual([undefined, 2]);
    expect(s.tick - from).toBeGreaterThan(1300);
    expect(s.tick - from).toBeLessThan(2000);
  });
});

describe('quests begin with the first who leave', () => {
  it.each([['cove', 'salt', 'q4'], ['fjell', 'murr', 'q3'], ['fjell', 'ice', 'q2'], ['blossom', 'cherry', 'q4'], ['black', 'cold', 'q3']])('%s, %s: %s', (land, name, id) => {
    const s = sim(land), town = [...s.all('town')].find((t) => t.name === name);
    town.threshold = 1; delete town.threat;
    expect(until(s, id, 1, 9)).toBe(1);
    expect([...s.all('person')].filter((p) => p.town === town.id && !p.named).length).toBeGreaterThan(0);
  }, 60000);
});
