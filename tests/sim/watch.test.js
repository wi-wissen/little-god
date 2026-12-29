// Watchful rivals of free play: what raises and lowers the account a computer god keeps of the others, and what follows from it.
import { describe, expect, it } from 'vitest';
import { M, dist, idiv } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { MINDS, RIVAL } from '../../src/sim/data/rival.js';
import { addBuilding } from '../../src/sim/town.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { addFavour, addFear } from '../../src/sim/systems/convert.js';
import { gravest, stepOf, watch } from '../../src/sim/systems/rival/watch.js';
import { armyShare } from '../../src/ai/town.js';
import { command, newWar } from '../../src/ai/war.js';

const W = RIVAL.watch, POINT = 1000;
const run = (sim, ticks, each = () => {}) => { for (let i = 0; i < ticks; i++) { sim.step(); each(); } return sim; };
const island = (rivals = [{ mind: 'cunning', skill: 1 }], options = {}) => run(new Sim({ land: 'skirmish', seed: 3, options: { rivals, peace: 0, ...options } }), 20);
const townOf = (sim, god) => [...sim.all('town')].find((t) => t.god === god);
const mindOf = (sim, god = 1) => sim.sys.rival.gods[god];
const valueOf = (sim, god = 1, of = 0) => mindOf(sim, god).eyes?.[of]?.v ?? 0;
/** The rival hears what is said now, and nothing else happens */
const hear = (sim, tell, god = 1) => { sim.events = []; tell(); watch(sim, god, mindOf(sim, god)); };
const set = (sim, v, god = 1, of = 0) => { (mindOf(sim, god).eyes ??= {})[of] = { v: v * POINT, step: W.steps.filter((n) => v >= n).length, why: 'raid' }; };

describe('the account', () => {
  it('is empty at first; a house of war makes him watchful, one of a computer god not yet', () => {
    const sim = island([{ mind: 'cunning', skill: 1 }, { mind: 'splendid', skill: 1 }]), seen = [];
    expect([stepOf(sim, 1, 0), gravest(sim, 1).of]).toEqual([0, -1]);
    for (const god of [0, 2]) { const t = townOf(sim, god); addBuilding(sim, t, 'armoury', t.x + 40 * M, t.z); }
    run(sim, 200, () => { for (const e of sim.events) if (e.type === 'wary' && e.god === 1) seen.push([e.of, e.was, e.step, e.why]); });
    expect(seen).toEqual([[0, 0, 1, 'arms']]);
    expect(stepOf(sim, 1, 2)).toBe(0);
    expect(gravest(sim, 1)).toEqual({ of: 0, step: 1 });
  });
  it('fear, attacks and people lured away raise it, favour and rain lower it', () => {
    const sim = island(), t = townOf(sim, 1), of = (tell) => { const was = valueOf(sim); hear(sim, tell); return Math.sign(valueOf(sim) - was); };
    set(sim, 400); sim.tick = 21; // between two looks
    expect(of(() => addFear(sim, t, 0, 60, 'rock'))).toBe(1);
    expect(of(() => sim.emit('warning', { god: 1, by: 0, town: t.id, x: t.x, z: t.z, in: 600 }))).toBe(1);
    expect(of(() => sim.emit('groupJoins', { id: 1, god: 0, town: townOf(sim, 0).id, from: t.id, n: 5, x: t.x, z: t.z }))).toBe(1);
    expect(of(() => addFavour(sim, t, 0, 60, 'food'))).toBe(-1);
    expect(of(() => sim.emit('miracle', { id: 1, miracle: 'water', god: 0, mode: 'pour', x: t.x + 30 * M, z: t.z }))).toBe(-1);
    // Rain far away and what happens to others is none of his business
    expect(of(() => sim.emit('miracle', { id: 1, miracle: 'water', god: 0, mode: 'pour', x: t.x + 300 * M, z: t.z }))).toBe(0);
    expect(of(() => addFear(sim, [...sim.all('town')].find((o) => o.god < 0), 0, 60, 'rock'))).toBe(0);
  });
  it('time heals, step by step, but not below what still stands there', () => {
    const sim = island(), t = townOf(sim, 0), steps = [];
    set(sim, 520);
    for (let i = 0; i < 8 * 60; i++) { sim.tick += 10; hear(sim, () => {}); for (const e of sim.events) if (e.type === 'wary') steps.push(e.step); if (i === 200) addBuilding(sim, t, 'armoury', t.x + 40 * M, t.z); }
    expect(steps).toEqual([1]);
    expect(valueOf(sim)).toBe(W.house.person * POINT);
  });
  it('a wonder counts, and soldiers do, large platoons far from home more than small ones and those at home', () => {
    const at = (build) => { const sim = island(), own = townOf(sim, 0); build(sim, own); for (let i = 0; i < 60; i++) { sim.tick += 10; hear(sim, () => {}); } return Math.round(valueOf(sim) / POINT); };
    const half = (sim, own) => { const t = townOf(sim, 1); return [Math.round((own.x + t.x) / 2), Math.round((own.z + t.z) / 2)]; };
    expect(at((sim, own) => addBuilding(sim, own, 'siren', own.x + 50 * M, own.z))).toBe(W.wonder);
    expect(at((sim, own) => addPlatoon(sim, own, 'sword', 20, ...half(sim, own)))).toBe(W.house.person + W.march);
    expect(at((sim, own) => addPlatoon(sim, own, 'sword', 8, ...half(sim, own)))).toBe(W.house.person);
    expect(at((sim, own) => addPlatoon(sim, own, 'sword', 20, own.x + 20 * M, own.z))).toBe(W.house.person);
  });
  it('a town that outshines his is noticed too, on the easy level only after half an hour', () => {
    const at = (skill, minute, times) => {
      const sim = island([{ mind: 'cunning', skill }]), own = townOf(sim, 0);
      sim.tick = minute * 600;
      for (let k = 0; k < times; k++) addBuilding(sim, own, 'temple', own.x + (30 + 24 * k) * M, own.z);
      run(sim, 400);
      return [Math.round(valueOf(sim) / POINT), mindOf(sim).eyes?.[0]?.why];
    };
    expect(at(1, 20, 5)).toEqual([W.glory[2][1], 'glory']);
    expect(at(1, 20, 0)).toEqual([0, undefined]);
    expect(at(0, 20, 5)).toEqual([0, undefined]);
    expect(at(0, 31, 5)[0]).toBe(W.glory[2][1]);
  });
  it('is saved, and the campaign knows nothing of it', () => {
    const sim = island();
    set(sim, 600);
    expect(loadGame(saveGame(sim)).sys.rival.gods[1].eyes).toEqual(mindOf(sim).eyes);
    const land = run(new Sim({ land: 'fjell', seed: 1 }), 50);
    for (const s of Object.values(land.sys.rival.gods)) expect(s.eyes).toBeUndefined();
  });
});

describe('what follows', () => {
  it('more people under arms with every step', () => {
    const share = [0, 300, 600, 900].map((v) => { const sim = island([{ mind: 'splendid', skill: 1 }]); set(sim, v); return armyShare(sim, 1, mindOf(sim)); });
    expect([...share].sort((a, b) => a - b)).toEqual(share);
    expect(share[3]).toBeGreaterThan(share[0]);
  });
  it('an earlier attack, on the one who annoys him most', () => {
    const target = (angry, tick) => {
      const sim = island([{ mind: 'warlike', skill: 1 }, { mind: 'splendid', skill: 1 }]), s = mindOf(sim), t = townOf(sim, 1);
      for (const o of [...sim.all('town')]) if (o.god < 0) o.god = 1; // no villages to look at
      for (let k = 0; k < 6; k++) addPlatoon(sim, t, 'sword', 20, t.x + (k - 3) * 6 * M, t.z + 20 * M);
      sim.tick = tick; s.war = newWar();
      if (angry >= 0) set(sim, 900, 1, angry);
      command(sim, 1, s, () => {});
      return sim.get(s.war.target)?.god;
    };
    // Too soon for a calm god, late enough for one beside himself
    const wait = [RIVAL.firstAttack[1], MINDS.warlike.rush, RIVAL.truce[1], RIVAL.even['3:1:1'].warlike.calm].reduce((n, v) => idiv(n * v, 1000)), early = idiv(wait * 850, 100000) * 100;
    expect(target(-1, early)).toBeUndefined();
    expect([target(0, early), target(2, early)]).toEqual([0, 2]);
  });
  it('his idle guards stand on that side of the town, farther out with every step', () => {
    const way = [300, 600, 900].map((v) => {
      const sim = island([{ mind: 'cunning', skill: 1 }]), s = mindOf(sim), t = townOf(sim, 1), foe = townOf(sim, 0), sent = [];
      const q = addPlatoon(sim, t, 'sword', 20, t.x, t.z);
      set(sim, v); sim.tick = 100; s.war = newWar();
      command(sim, 1, s, (cmd) => sent.push(cmd));
      const to = sent.find((c) => c.type === 'order' && c.target === q.id);
      expect(dist(to.x, to.z, foe.x, foe.z)).toBeLessThan(dist(t.x, t.z, foe.x, foe.z));
      return dist(to.x, to.z, t.x, t.z);
    });
    expect(way[0]).toBeLessThan(way[2]);
  });
});
