// Gods played by the computer: only commands, a human hand, the same after loading; raids of a land; free play.
import { describe, expect, it } from 'vitest';
import { M, dist, idiv } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { MINDS, RIVAL, SKIRMISH } from '../../src/sim/data/rival.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { priceOf } from '../../src/sim/systems/tribute.js';
import { reachable } from '../../src/sim/nav.js';
import { setStance } from '../../src/sim/relations.js';
import { addBuilding } from '../../src/sim/town.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { layout } from '../../src/sim/lands/skirmish.js';
import { delay, lastGod, raid } from '../../src/sim/systems/rival.js';
import { addPlatoon, menOf } from '../../src/sim/systems/army.js';
import { yieldTo } from '../../src/sim/systems/army/muster.js';
import { addCreature, creatureOf, maxHp } from '../../src/sim/systems/creature.js';
import { command, newWar, truceOf } from '../../src/ai/war.js';
import { guide } from '../../src/ai/magic.js';
import { armyShare, nextBuilding } from '../../src/ai/town.js';
import { paceOf } from '../../src/ai/hand.js';
import { newMind } from '../../src/ai/think.js';
import { evenOf, lookAt, mightiest } from '../../src/ai/view.js';

const play = (seed, minds, options = {}, skill = 1) => new Sim({ land: 'skirmish', seed, options: { self: { mind: minds[0], skill }, rivals: minds.slice(1).map((mind) => ({ mind, skill })), ...options } });
/** Against a quiet player: only the first god has no mind */
const calm = (seed = 1, options = {}) => new Sim({ land: 'skirmish', seed, options: { rivals: [{ mind: 'warlike', skill: 1 }], peace: 0, ...options } });
const run = (sim, ticks, each = () => {}) => { for (let i = 0; i < ticks; i++) { sim.step(); each(); } return sim; };
/** A land with more in its data */
const plan = (sim, more) => Object.defineProperty(sim, 'def', { value: { ...sim.def, ...more } });
const townOf = (sim, god) => [...sim.all('town')].find((t) => t.god === god);
const heads = (sim, god) => [...sim.all('person')].filter((p) => sim.get(p.town)?.god === god).length;

describe('minds', () => {
  it('know only things that exist', () => {
    for (const m of Object.values(MINDS)) {
      for (const item of m.shop) expect(priceOf(item), item).toBeGreaterThan(0);
      for (const type of [...Object.keys(m.want), ...m.avoid, ...m.early]) expect(BUILDINGS[type], type).toBeTruthy();
    }
  });

  it('have a pace of their own in free play, the lands keep theirs', () => {
    expect(paceOf(calm())).toBe(RIVAL.free);
    expect(paceOf(new Sim({ land: 'fjell', seed: 1 }))).toBe(RIVAL);
    for (const k of Object.keys(RIVAL.free)) expect(RIVAL.free[k], k).toHaveLength(3);
  });

  it('build up a town with valid commands and a hand no faster than allowed', () => {
    const sim = play(2, ['splendid', 'cunning']), before = [0, 1].map((g) => [...sim.all('building')].filter((b) => sim.get(b.town)?.god === g).length);
    let rejects = 0, last = sim.gods.map((g) => ({ x: g.hand.x, z: g.hand.z })), fastest = 0;
    run(sim, 9 * 600, () => {
      for (const e of sim.events) if (e.type === 'reject') rejects++;
      last = sim.gods.map((g, i) => { fastest = Math.max(fastest, dist(g.hand.x, g.hand.z, last[i].x, last[i].z)); return { x: g.hand.x, z: g.hand.z }; });
    });
    expect(rejects).toBeLessThan(3);
    expect(fastest).toBeLessThanOrEqual(RIVAL.free.handSpeed[1] + 5);
    for (const g of [0, 1]) {
      expect([...sim.all('building')].filter((b) => sim.get(b.town)?.god === g).length).toBeGreaterThan(before[g] + 3);
      expect(heads(sim, g)).toBeGreaterThanOrEqual(SKIRMISH.people - 3);
      expect(sim.gods[g].tribute).toBeLessThan(SKIRMISH.tribute);
      expect(sim.gods[g].unlocked).toContain('temple');
    }
  });

  it('goes on the same after loading', () => {
    const a = play(5, ['warlike', 'cunning']);
    run(a, 2500);
    const b = loadGame(saveGame(a));
    run(a, 900); run(b, 900);
    expect(saveGame(b)).toEqual(saveGame(a));
  });

  it('warlike gods raise an army early', () => {
    const sim = calm(3);
    let first = 0;
    run(sim, 10 * 600, () => { if (!first && sim.events.some((e) => e.type === 'mustered' && e.god === 1)) first = sim.tick; });
    expect(first).toBeGreaterThan(0);
  });

  it('announces an attack a minute before and takes an open town', () => {
    const sim = calm(1), foe = townOf(sim, 1);
    sim.gods[1].rival = undefined;
    const q = addPlatoon(sim, foe, 'sword', 40, foe.x + 30 * M, foe.z), s = { mind: 'warlike', skill: 1, lost: [], war: newWar() };
    sim.tick = 20000;
    let warned = 0, marched = 0, taken = 0;
    for (let i = 0; i < 3600 && !taken; i++) {
      if (sim.tick % 10 === 5) command(sim, 1, s, (cmd) => sim.command({ ...cmd, god: 1 }));
      if (!warned && s.war.phase === 'warn') warned = sim.tick;
      sim.step();
      if (!marched && q.order === 'conquer') marched = sim.tick;
      if (sim.events.some((e) => e.type === 'townTaken')) taken = sim.tick;
    }
    expect(warned).toBeGreaterThan(0);
    expect(marched - warned).toBeGreaterThanOrEqual(RIVAL.warn);
    expect(taken).toBeGreaterThan(marched);
    // It goes for what is weakly held first, a village or the player
    expect([...sim.all('town')].filter((t) => t.god === 1).length).toBeGreaterThan(1);
  });
});

describe('raids', () => {
  const warnings = (sim) => sim.events.filter((e) => e.type === 'warning' && e.by === 1);
  const spec = { god: 1, from: 'east', to: 'home', arm: 'sword', n: 20 };

  it('warn at once and muster half as many on the easy level', () => {
    for (const [skill, n] of [[0, 10], [1, 20]]) {
      const sim = calm(1, { rivals: [{ mind: 'warlike', skill }] });
      expect(raid(sim, spec)).toBe(true);
      expect(warnings(sim)[0]).toMatchObject({ god: 0, in: RIVAL.warn });
      expect(sim.sys.rival.raids[0].n).toBe(n);
    }
  });

  it('do not touch friends, and can be put off', () => {
    const sim = calm(1);
    raid(sim, spec);
    const { start } = sim.sys.rival.raids[0];
    delay(sim, 1, 3000);
    expect(sim.sys.rival.raids[0].start).toBe(start + 3000);
    expect(sim.gods[1].quiet).toBe(sim.tick + 3000);
    setStance(sim, 0, 1, 'friend');
    expect(raid(sim, spec)).toBe(false);
  });

  it('march when the time has come', () => {
    const sim = calm(1), foe = townOf(sim, 1);
    sim.gods[1].rival = undefined;
    raid(sim, { ...spec, take: 1 });
    run(sim, 5);
    const q = addPlatoon(sim, foe, 'sword', 12, foe.x + 30 * M, foe.z);
    run(sim, RIVAL.warn - 100);
    expect(q.order).toBe('');
    run(sim, 200);
    expect(q.order).toBe('conquer');
  });

  it('of men from far away: whoever gives up before a gentle creature walks to the shore and never becomes one of the town', () => {
    const sim = calm(1), foe = townOf(sim, 1), folk = () => [...sim.all('person')].filter((p) => p.town === foe.id).length, before = folk();
    sim.gods[1].rival = undefined;
    raid(sim, { ...spec, n: 6, bring: 1 });
    const q = sim.get(sim.sys.rival.raids[0].units[0]), men = [...sim.all('person')].filter((p) => p.platoon === q.id);
    expect([men.length, folk()]).toEqual([6, before + 6]);
    for (const p of men) yieldTo(sim, p, 0);
    expect(men.map((p) => p.anim)).toEqual(Array(6).fill('yield'));
    const start = new Map(men.map((p) => [p.id, { x: p.x, z: p.z }]));
    run(sim, 100);
    // On their way, seen by everybody, but at home nowhere
    expect(men.every((p) => sim.get(p.id) === p && p.town === 0 && !p.platoon)).toBe(true);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))), last = new Map();
    for (let i = 0; i < RIVAL.leaving + 100 && sim.sys.rival.brought; i++) { for (const p of men) if (sim.get(p.id)) last.set(p.id, { x: p.x, z: p.z }); run(sim, 1); run(copy, 1); }
    expect(sim.sys.rival.brought).toBeUndefined();
    expect(copy.sys.rival.brought).toBeUndefined();
    expect(men.every((p) => !sim.get(p.id))).toBe(true);
    for (const [id, p] of last) {
      expect(dist(p.x, p.z, start.get(id).x, start.get(id).z)).toBeGreaterThan(20 * M);
      // They are gone only where the water or the end of the land begins
      const edge = Array.from({ length: 16 }, (_, a) => [Math.round(p.x + Math.sin(a * Math.PI / 8) * 14 * M), Math.round(p.z + Math.cos(a * Math.PI / 8) * 14 * M)]).some(([x, z]) => !sim.terrain.inside(x, z) || sim.terrain.isWater(x, z));
      expect(edge).toBe(true);
    }
  });

  it('of an easy god burn houses, leave the town alone and go home', () => {
    const sim = calm(1, { rivals: [{ mind: 'warlike', skill: 0 }] }), foe = townOf(sim, 1), own = townOf(sim, 0);
    sim.gods[1].rival.skill = 0;
    raid(sim, spec);
    sim.gods[1].rival = undefined;
    run(sim, 5);
    const q = addPlatoon(sim, foe, 'sword', 10, foe.x + 30 * M, foe.z);
    for (const c of [...sim.all('creature')]) sim.remove(c);
    let hurt = 0;
    run(sim, RIVAL.warn + RIVAL.plunder - 50, () => { if ([...sim.all('building')].some((b) => b.town === own.id && b.hp < BUILDINGS[b.type].hp)) hurt = 1; });
    expect(hurt).toBe(1);
    expect(own.god).toBe(0);
    run(sim, 2500);
    expect(sim.get(q.id)).toBeUndefined();
    expect(sim.sys.rival.raids).toEqual([]);
  });

  it('follow the plan of a land, but not before god.quiet has passed', () => {
    const sim = calm(1);
    let at = 0;
    plan(sim, { raids: [{ ...spec, at: 100 }] });
    sim.gods[1].quiet = 300;
    run(sim, 400, () => { if (!at && sim.sys.rival.raids.length) at = sim.tick; });
    expect(at).toBeGreaterThanOrEqual(300);
    expect(sim.sys.rival.raids).toHaveLength(1);
  });

  it('leave the garrison at home, which is filled up again', () => {
    const sim = calm(1), foe = townOf(sim, 1);
    const men = () => [...sim.all('person')].filter((p) => p.platoon && (sim.sys.rival.guards[foe.id] ?? []).includes(p.platoon) && !p.recruit).length;
    sim.gods[1].rival = undefined;
    addBuilding(sim, foe, 'armoury', foe.x + 40 * M, foe.z);
    plan(sim, { garrisons: [{ god: 1, town: 'east', n: 12 }] });
    run(sim, 900);
    expect(men()).toBe(12);
    let n = 0;
    for (const p of [...sim.all('person')]) if (p.platoon && n++ < 6) sim.remove(p);
    run(sim, 900);
    expect(men()).toBe(12);
    for (const id of sim.sys.rival.guards[foe.id]) expect(dist(sim.get(id).x, sim.get(id).z, foe.x, foe.z)).toBeLessThan(RIVAL.guard);
  });
});

describe('free play', () => {
  it('makes fair islands: every town reaches every other, all equally far from the middle', () => {
    for (const [seed, gods, size] of [[1, 2, 0], [2, 3, 1], [3, 4, 2], [4, 2, 2]]) {
      const sim = new Sim({ land: 'skirmish', seed, options: { size, rivals: Array.from({ length: gods - 1 }, () => ({ mind: 'cunning', skill: 1 })), villages: gods } });
      const towns = [...sim.all('town')], r = towns.filter((t) => t.god >= 0).map((t) => dist(t.x, t.z, 256 * M, 256 * M));
      expect(sim.gods).toHaveLength(gods);
      expect(towns).toHaveLength(gods * 2);
      expect(Math.max(...r) - Math.min(...r)).toBeLessThan(M);
      for (const t of towns) expect(reachable(sim, towns[0].x, towns[0].z + 9 * M, t.x, t.z + 9 * M), `${seed} ${t.name}`).toBe(true);
      expect(towns.filter((t) => t.god < 0).every((t) => t.threshold > 0)).toBe(true);
    }
  });

  it('is the same island for the same seed', () => {
    expect(layout(7, { size: 1 })).toEqual(layout(7, { size: 1 }));
    expect(layout(7, { size: 1 })).not.toEqual(layout(8, { size: 1 }));
  });

  it('is won by the last god with a town', () => {
    const sim = calm(1);
    run(sim, 30);
    expect(lastGod(sim)).toBe(-1);
    townOf(sim, 1).god = 0;
    const events = [];
    run(sim, 20, () => events.push(...sim.events.map((e) => e.type)));
    expect(lastGod(sim)).toBe(0);
    expect(sim.sys.goals.result).toBe('won');
    expect(events).toContain('landWon');
    expect(events).toContain('godOut');
  });

  it('is lost with the last own town', () => {
    const sim = calm(1);
    townOf(sim, 0).god = 1;
    run(sim, 20);
    expect(sim.sys.goals.result).toBe('lost');
  });

  it('goes on with the others when one of several gods is out', () => {
    const sim = calm(1, { size: 2, rivals: [{ mind: 'cunning', skill: 0 }, { mind: 'splendid', skill: 0 }, { mind: 'warlike', skill: 0 }] }), out = [];
    run(sim, 20);
    expect(sim.gods.length).toBe(4);
    townOf(sim, 2).god = 3;
    run(sim, 20, () => out.push(...sim.events.filter((e) => e.type === 'godOut').map((e) => e.god)));
    expect(out).toEqual([2]);
    expect(sim.sys.goals.result).toBeFalsy();
    for (const god of [1, 3]) for (const t of [...sim.all('town')].filter((o) => o.god === god)) t.god = 0;
    run(sim, 20);
    expect(sim.sys.goals.result).toBe('won');
  });

  it('comes to an end: late in the game only the most splendid god keeps hold of the people', () => {
    const sim = calm(1), own = townOf(sim, 0), other = townOf(sim, 1);
    run(sim, 20);
    expect(own.threshold).toBe(other.threshold);
    const early = own.threshold;
    for (let i = 0; i < 12; i++) addBuilding(sim, other, 'temple', other.x + (i % 4) * 16 * M - 24 * M, other.z + (40 + (i >> 2) * 16) * M);
    sim.tick = 80 * 600;
    run(sim, 20);
    expect(own.threshold).toBeLessThan(early);
    expect(other.threshold).toBeGreaterThan(early);
  });

  it('leaves close neighbours alone for longer, only in free play', () => {
    expect([0, 1, 2].map((size) => truceOf(calm(1, { size })))).toEqual(RIVAL.truce);
    expect(truceOf(calm(1, { size: undefined }))).toBe(RIVAL.truce[1]);
    expect(truceOf(plan(calm(1, { size: 0 }), { free: 0 }))).toBe(1000);
    // The first attack on a god waits for it, however strong the army is
    const sim = calm(1, { size: 0, villages: 0 }), foe = townOf(sim, 1), s = { mind: 'warlike', skill: 1, lost: [], war: newWar() };
    sim.gods[1].rival = undefined;
    addPlatoon(sim, foe, 'sword', 40, foe.x + 30 * M, foe.z);
    const first = Math.trunc((RIVAL.firstAttack[1] * MINDS.warlike.rush) / 1000), even = RIVAL.even['2:0:1'].warlike?.calm ?? 1000, long = Math.trunc((Math.trunc((first * RIVAL.truce[0]) / 1000) * even) / 1000);
    const at = (tick) => { sim.tick = tick - (tick % 100); command(sim, 1, s, () => {}); return s.war.phase; };
    expect(long).toBeGreaterThan(first + 200);
    expect(at(first + 100)).toBe('');
    expect(at(long + 200)).toBe('warn');
  });

  it('easy gods give a person more time, another computer god and the lands nothing', () => {
    const phase = (skill, late, person = true, free = true) => {
      const sim = calm(1, { size: 0, villages: 0, rivals: [{ mind: 'warlike', skill }] }), foe = townOf(sim, 1), s = { mind: 'warlike', skill, lost: [], war: newWar() };
      sim.gods[1].rival = undefined;
      if (!person) sim.gods[0].rival = { mind: 'splendid', skill };
      if (!free) plan(sim, { free: false });
      addPlatoon(sim, foe, 'sword', 60, foe.x + 30 * M, foe.z);
      const wait = [idiv(RIVAL.firstAttack[skill] * MINDS.warlike.rush, 1000)];
      if (free) wait.push(RIVAL.truce[0], person ? Math.max(1000, RIVAL.even[`2:0:${skill}`].warlike.calm) : RIVAL.even[`2:0:${skill}`].warlike.calm);
      const first = wait.reduce((n, v) => idiv(n * v, 1000));
      sim.tick = idiv(idiv(first * late, 1000), 100) * 100 + 200; command(sim, 1, s, () => {});
      return s.war.phase;
    };
    expect(RIVAL.mild.wait[0]).toBeGreaterThan(1100);
    expect(phase(0, 1000)).toBe('');
    expect(phase(0, RIVAL.mild.wait[0])).toBe('warn');
    expect(phase(0, 1000, false)).toBe('warn');
    expect(phase(0, 1000, true, false)).toBe('warn');
    expect(phase(1, 1000)).toBe('warn');
  });

  it('easy gods soon build a house for their soldiers, only in free play', () => {
    const next = (skill, free) => {
      const sim = calm(1), own = townOf(sim, 0), v = lookAt(sim, own);
      if (!free) plan(sim, { free: false });
      sim.gods[0].unlocked.push('temple', 'armoury', 'well', 'archery'); own.stock.ore = 5000;
      return nextBuilding(sim, 0, newMind({ mind: 'splendid', skill }), { ...v, homeless: 0, beds: v.heads + 20, all: { ...v.all, temple: 1 }, own: v.own })?.type;
    };
    expect(['armoury', 'archery']).toContain(next(0, true));
    expect(['armoury', 'archery']).not.toContain(next(0, false));
  });

  it('sends a friendly creature to the other god on every island, the largest included', () => {
    for (const size of [0, 1, 2]) {
      const sim = calm(1, { size, villages: 0 }), own = townOf(sim, 0), other = townOf(sim, 1), s = newMind({ mind: 'splendid', skill: 1 });
      // Impress close to the threshold: worth a visit
      for (let i = 0; i < 5; i++) addBuilding(sim, own, 'temple', own.x + (i % 3) * 18 * M - 18 * M, own.z + (40 + Math.trunc(i / 3) * 18) * M);
      run(sim, 20);
      const c = [...sim.all('creature')].find((o) => o.god === 0);
      for (let i = 0; i < 12; i++) { s.creatureAt = 0; guide(sim, 0, s, lookAt(sim, own), (cmd) => sim.command({ ...cmd, god: 0 })); sim.step(); }
      expect(c.role, `size ${size}`).toBe('entertain');
      expect(sim.get(c.leash.target).town, `size ${size}`).toBe(other.id);
    }
  });

  it('splendid gods begin with a temple', () => {
    const sim = calm(1), own = townOf(sim, 0), v = lookAt(sim, own);
    sim.gods[0].unlocked.push('temple', 'armoury', 'well');
    own.stock.ore = 5000;
    expect(nextBuilding(sim, 0, newMind({ mind: 'splendid', skill: 1 }), { ...v, homeless: 0, beds: v.heads + 20 })).toEqual({ type: 'temple' });
  });

  it('knows a balance of power only while three gods live', () => {
    const sim = calm(1, { size: 2, rivals: [{ mind: 'cunning', skill: 1 }, { mind: 'splendid', skill: 1 }] });
    run(sim, 20);
    addPlatoon(sim, townOf(sim, 2), 'sword', 20, townOf(sim, 2).x, townOf(sim, 2).z + 30 * M);
    expect(mightiest(sim, 1)).toMatchObject({ god: 2 });
    expect(mightiest(sim, 1).army).toBeGreaterThan(150);
    expect(mightiest(sim, 2).god).not.toBe(2);
    setStance(sim, 1, 2, 'friend');
    expect(mightiest(sim, 1).god).toBe(0);
    townOf(sim, 0).god = 1;
    expect(mightiest(sim, 1)).toBe(null);
    expect(mightiest(calm(1), 0)).toBe(null);
  });

  it('has values of its own while a person plays', () => {
    const [cell, own] = Object.entries(RIVAL.met)[0], [gods, size, skill] = cell.split(':').map(Number), minds = ['splendid', 'warlike', 'cunning'];
    const build = (self) => { const sim = new Sim({ land: 'skirmish', seed: 1, options: { size, ...(self ? { self: { mind: 'splendid', skill } } : {}), rivals: minds.slice(4 - gods).map((mind) => ({ mind, skill })) } }); run(sim, 5); return evenOf(sim, { mind: 'splendid', skill }, 'build'); };
    expect(build(false)).toBe(own.splendid.build);
    expect(build(true)).toBe(RIVAL.even[cell].splendid.build);
  });

  it('evens out the tempers by gods alive, size and skill, only in free play', () => {
    for (const [cell, of] of [...Object.entries(RIVAL.even), ...Object.entries(RIVAL.met)]) {
      expect(cell).toMatch(/^[234]:[012]:[012]$/);
      for (const [mind, own] of Object.entries(of)) { expect(MINDS[mind], cell).toBeTruthy(); for (const [what, v] of Object.entries(own)) { expect(['calm', 'build', 'arms', 'bold', 'league', 'stay']).toContain(what); expect(Number.isInteger(v) && v >= 0 && v <= 2000, `${cell} ${mind} ${what}`).toBe(true); } }
    }
    const three = calm(1, { size: 0, rivals: [{ mind: 'warlike', skill: 1 }, { mind: 'cunning', skill: 1 }] }), of = (mind, skill = 1) => ({ mind, skill });
    run(three, 5);
    expect(evenOf(three, of('warlike'), 'calm')).toBe(RIVAL.even['3:0:1'].warlike.calm);
    expect(evenOf(three, of('warlike', 2), 'build')).toBe(1000);
    townOf(three, 0).god = 1; // one is out: the values of two gods count
    expect(evenOf(three, of('warlike'), 'calm')).toBe(RIVAL.even['2:0:1'].warlike?.calm ?? 1000);
    expect(evenOf(three, of('cunning', 0), 'build')).toBe(RIVAL.even['2:0:0'].cunning.build);
    plan(three, { free: false });
    expect(evenOf(three, of('cunning', 0), 'build')).toBe(1000);
    const easy = calm(1, { size: 2 }), mind = newMind({ mind: 'splendid', skill: 1 });
    run(easy, 5);
    easy.tick = MINDS.splendid.late;
    const more = armyShare(easy, 0, mind);
    plan(easy, { free: false });
    expect(more).toBeGreaterThan(armyShare(easy, 0, mind));
  });
});

describe('the first minutes of free play', () => {
  const early = (options = {}) => calm(1, { peace: undefined, ...options });
  it('armies of gods leave each other alone, villages have no such peace', () => {
    const sim = early(), [own, foe] = [townOf(sim, 0), townOf(sim, 1)], village = [...sim.all('town')].find((t) => t.god < 0), centre = (t) => [...sim.all('building')].find((b) => b.town === t.id && b.type === 'centre');
    const seen = [];
    run(sim, 25, () => seen.push(...sim.events.filter((e) => e.type === 'peace')));
    expect(seen).toHaveLength(1);
    const q = addPlatoon(sim, own, 'bow', 20, foe.x + 10 * M, foe.z + 20 * M), folk = () => [...sim.all('person')].filter((p) => p.town === foe.id && p.hp < 60).length;
    const order = (t) => sim.check({ type: 'order', god: 0, target: q.id, x: t.x, z: t.z, at: centre(t).id });
    expect([order(foe), order(village)]).toEqual(['err.army.truce', null]);
    run(sim, 200);
    expect([folk(), foe.god]).toEqual([0, 1]);
    sim.tick = SKIRMISH.peace;
    expect(order(foe)).toBeNull();
  });
  it('soldiers struck by a creature strike back, and the centre stays safe', () => {
    const sim = early(), [own, foe] = [townOf(sim, 0), townOf(sim, 1)], c = creatureOf(sim, 0) ?? addCreature(sim, { god: 0, x: own.x, z: own.z });
    run(sim, 25);
    const q = addPlatoon(sim, foe, 'bow', 20, foe.x + 10 * M, foe.z + 20 * M);
    sim.move(c, q.x + 6 * M, q.z); c.grow = 500; c.hp = maxHp(c);
    sim.command({ type: 'creatureRole', god: 0, role: 'fight' });
    sim.command({ type: 'creatureUse', god: 0, target: menOf(sim, q)[0].id, deed: 'attack.army' });
    let fell = 0, shots = 0;
    run(sim, 400, () => { for (const e of sim.events) { if (e.type === 'died' && e.cause === 'battle') fell++; if (e.type === 'shot' && e.god === 1) shots++; } });
    expect(fell).toBeGreaterThan(0);
    expect(shots).toBeGreaterThan(5);
    const mine = addPlatoon(sim, own, 'sword', 20, foe.x + 30 * M, foe.z);
    expect(sim.check({ type: 'order', god: 0, target: mine.id, x: foe.x, z: foe.z, at: [...sim.all('building')].find((b) => b.town === foe.id && b.type === 'centre').id })).toBe('err.army.truce');
  });
  it('a god arms as soon as somebody who plays does', () => {
    const men = (armed) => {
      const sim = early({ rivals: [{ mind: 'cunning', skill: 1 }] }), own = townOf(sim, 0);
      if (armed) addPlatoon(sim, own, 'bow', 20, own.x + 20 * M, own.z);
      run(sim, 11 * 600);
      return [...sim.all('person')].filter((p) => p.platoon && sim.get(p.town)?.god === 1).length;
    };
    expect(men(false)).toBe(0);
    expect(men(true)).toBeGreaterThan(9);
  }, 60000);
});
