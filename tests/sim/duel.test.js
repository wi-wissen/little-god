import { describe, it, expect } from 'vitest';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { CREATURE, MAGIC } from '../../src/sim/data/creature.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { addGod } from '../../src/sim/gods.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import animals, { addHerd } from '../../src/sim/systems/animals.js';
import { addCreature, attackersAround, creatureOptions, hurtCreature, maxHp } from '../../src/sim/systems/creature.js';
import { duelOf, startDuel } from '../../src/sim/systems/duel.js';
import { kindle } from '../../src/sim/systems/fire.js';
import { favourOf, fearOf } from '../../src/sim/systems/convert.js';
import { friendly } from '../../src/sim/systems/army/roster.js';
import { setStance } from '../../src/sim/relations.js';
import { launch } from '../../src/sim/systems/physics.js';
import { edgeDist } from '../../src/sim/work/shape.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { DICTS } from '../../src/i18n/index.js';
import { smallTown } from './towns.js';
import { nonIntegers } from './integerGuard.js';
import { cpu } from './cpu.js';

const send = (sim, type, more = {}, god = 0) => { sim.command({ type, god, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
const until = (sim, fn, max = 3000) => { for (let i = 0; i < max; i++) { sim.step(); if (fn()) return true; } return false; };
const did = (sim, deed) => sim.events.some((e) => e.type === 'creatureDeed' && e.deed === deed);

/** Two gods with a creature each on the town site. */
function arena({ a = {}, b = {}, seed = 1, people = 0, apart = 12 } = {}) {
  const w = smallTown({ people, homes: 0, seed });
  addGod(w.sim);
  const at = { x: w.at.x + 26 * M, z: w.at.z + 26 * M };
  const c = addCreature(w.sim, { god: 0, species: 'lion', grow: 300, ...a, x: at.x, z: at.z });
  const d = addCreature(w.sim, { god: 1, species: 'lion', grow: 300, ...b, x: at.x + apart * M, z: at.z });
  for (const [k, o] of [[c, a], [d, b]]) for (const f of ['muscle', 'fat', 'duels', 'lean']) if (o[f] !== undefined) k[f] = o[f];
  return { ...w, c, d };
}
/** Fight to the end. @returns {{ winner: number, ticks: number, moves: any }} */
function fight(w) {
  const { sim, c, d } = w, moves = {};
  for (const k of [c, d]) k.hp = Math.trunc(maxHp(k) * (k.share ?? 1));
  startDuel(sim, c, d);
  let last = null;
  until(sim, () => { for (const e of sim.events) { if (e.type === 'duelBlow') moves[e.result] = (moves[e.result] ?? 0) + 1; if (e.type === 'duelEnd') last = e; } return last; });
  return { winner: last.winner === c.id ? 1 : last.winner === d.id ? -1 : 0, ticks: last.ticks, moves, last };
}
const ring = arena();
for (const kind of ['tree', 'rock']) for (const e of [...ring.sim.all(kind)]) ring.sim.remove(e); // nothing in it but the two: quicker
/** Both fresh again, in the same world, so that hundreds of fights are quick. */
function reset(a, b, seed) {
  const { sim, c, d, at } = ring, base = { species: 'lion', grow: 300, muscle: 300, fat: 200, duels: 0, lean: {} };
  sim.rng.setState([seed * 7919, seed, 77, seed * 31]); for (let i = 0; i < 12; i++) sim.rng.next();
  for (const [k, o, x] of [[c, a, 26], [d, b, 32]]) {
    Object.assign(k, structuredClone(base), structuredClone(o), { act: '', thought: '', fight: null, leg: null, until: 0 });
    k.hp = maxHp(k);
    sim.move(k, at.x + x * M, at.z + 26 * M);
  }
  return ring;
}
/** Share of fights (permille) that a wins; sides change, so that ids do not matter. */
function wins(a, b, n = 60) {
  let sum = 0;
  for (let seed = 1; seed <= n; seed++) sum += (seed % 2 ? fight(reset(a, b, seed)).winner : -fight(reset(b, a, seed)).winner) + 1;
  return Math.round((sum * 500) / n);
}

describe('duel', () => {
  it('begins by order, ends with a faint, the loser wakes at its centre', () => {
    const w = arena({ b: { grow: 0 } }), { sim, c, d } = w;
    const home = addTown(sim, { god: 1, x: w.at.x - 45 * M, z: w.at.z - 10 * M, altar: false });
    expect(send(sim, 'duelMove', { move: 'blow' })).toBe('err.duel.none');
    expect(send(sim, 'creatureUse', { target: d.id })).toBe(null);
    let begun = null;
    expect(until(sim, () => (begun = sim.events.find((e) => e.type === 'duel')))).toBe(true);
    expect([begun.a, begun.b, begun.godA, begun.godB]).toEqual([c.id, d.id, 0, 1]);
    expect([c.act, d.act]).toEqual(['duel', 'duel']);
    const seen = [];
    expect(until(sim, () => { seen.push(...sim.events.filter((e) => e.type === 'duelBlow')); return sim.events.some((e) => e.type === 'duelEnd'); })).toBe(true);
    expect(seen.length % 2).toBe(0);
    expect(seen[0]).toMatchObject({ god: 0, foe: d.id });
    expect(sim.events.find((e) => e.type === 'duelEnd')).toMatchObject({ winner: c.id, loser: d.id, reason: 'faint' });
    sim.step();
    expect([d.act, d.fight, c.fight]).toEqual(['faint', null, null]);
    sim.run(CREATURE.wakeAfter);
    expect(d.act).not.toBe('faint');
    expect(dist(d.x, d.z, home.x, home.z)).toBeLessThan(14 * M);
    expect(sim.sys.duel.fights).toEqual([]);
  });

  it('takes 30 to 60 s between equals of any size, and shows all kinds of moves', () => {
    for (const grow of [0, 500, 1000]) {
      const list = [], moves = {};
      for (let seed = 1; seed <= 25; seed++) { const f = fight(reset({ grow }, { grow }, seed)); list.push(f.ticks); for (const m in f.moves) moves[m] = (moves[m] ?? 0) + f.moves[m]; }
      list.sort((p, q) => p - q);
      expect(list[12]).toBeGreaterThan(300); expect(list[12]).toBeLessThan(600);
      expect(list[2]).toBeGreaterThan(200); expect(list[22]).toBeLessThan(800);
      for (const m of ['hit', 'blocked', 'thrown', 'stopped', 'special', 'block', 'rest']) expect(moves[m], m).toBeGreaterThan(0);
    }
  });

  it('size, muscle, fat, health and experience count, species hardly', () => {
    expect(wins({}, {})).toBeGreaterThan(330);
    expect(wins({}, {})).toBeLessThan(670);
    expect(wins({ grow: 500 }, { grow: 200 })).toBeGreaterThan(850);
    expect(wins({ muscle: 900 }, { muscle: 100 })).toBeGreaterThan(750);
    expect(wins({ fat: 0 }, { fat: 1000 })).toBeGreaterThan(600);
    expect(wins({ duels: 12, lean: { 'attack.creature': 80 } }, {})).toBeGreaterThan(600);
    const ape = wins({ species: 'ape' }, { species: 'cow' }, 100);
    expect(ape).toBeGreaterThan(480); expect(ape).toBeLessThan(860);
  });

  it('the player may choose the moves: thinking helps, hammering one button does not', () => {
    /** Fights won of 100 with a way to tap. */
    const play = (tap) => {
      let won = 0;
      for (let seed = 1; seed <= 100; seed++) {
        const { sim, c, d } = reset({}, {}, seed);
        startDuel(sim, c, d);
        let end = null;
        until(sim, () => {
          const f = duelOf(sim, 0), move = f && sim.events.some((e) => e.type === 'duelBlow') && tap(f, d);
          if (move && f.moves[move]) sim.command({ type: 'duelMove', god: 0, move });
          return (end = sim.events.find((e) => e.type === 'duelEnd'));
        });
        if (end.winner === c.id) won++;
      }
      return won;
    };
    // Block, then punish the opening
    expect(play((f, d) => (d.fight.open ? (f.moves.special ? 'special' : 'blow') : 'block'))).toBeGreaterThan(62);
    expect(play(() => 'blow')).toBeLessThan(62);
    const { sim, c, d } = arena();
    startDuel(sim, c, d);
    expect(send(sim, 'duelMove', { move: 'dance' })).toBe('err.duel.move');
    c.fight.stamina = 10;
    expect(send(sim, 'duelMove', { move: 'throw' })).toBe('err.duel.tired');
    c.fight.stamina = 1000;
    expect(send(sim, 'duelMove', { move: 'throw' })).toBe(null);
    until(sim, () => sim.events.some((e) => e.type === 'duelBlow' && e.id === c.id && e.move === 'throw'), 80);
    expect(sim.events.some((e) => e.type === 'duelBlow' && e.id === c.id && e.move === 'throw')).toBe(true);
  });

  it('shows what the foe is up to and which move beats it; whoever answers wins more often', () => {
    const play = (every) => {
      let won = 0, n = 0, shown = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const { sim, c, d } = reset({}, { muscle: 450 }, seed);
        startDuel(sim, c, d);
        let end = null, last = '';
        until(sim, () => {
          const f = duelOf(sim, 0);
          if (f?.next && f.next !== last) { shown++; if (f.answer) expect(f.moves[f.answer]).toBe(true); if (every && f.answer && n++ % every === 0) sim.command({ type: 'duelMove', god: 0, move: f.answer }); }
          last = f?.next ?? '';
          return (end = sim.events.find((e) => e.type === 'duelEnd'));
        });
        if (end.winner === c.id) won++;
      }
      expect(shown).toBeGreaterThan(300);
      return won / 60;
    };
    const [none, half, all] = [play(0), play(2), play(1)];
    expect(none).toBeLessThan(0.5);
    expect(half).toBeGreaterThan(none + 0.15);
    expect(all).toBeGreaterThan(0.75);
  });

  it('whoever is struck down always faints, even when it would heal in the same tick', () => {
    const { sim, d } = arena();
    let fainted = 0;
    for (let i = 0; i < 60; i++) {
      Object.assign(d, { act: '', until: 0, hp: 5 });
      hurtCreature(sim, d, 50, 0); sim.step();
      if (d.act === 'faint') fainted++;
    }
    expect(fainted).toBe(60);
  });

  it('an order to leave ends it, so does the hand that takes hold', () => {
    for (const cmd of [['creatureGo', (at) => ({ x: at.x + 20 * M, z: at.z + 40 * M })], ['creatureHold', () => ({ on: 1 })]]) {
      const { sim, c, d, at } = arena();
      startDuel(sim, c, d);
      sim.run(30);
      expect(send(sim, cmd[0], cmd[1](at))).toBe(null);
      const e = sim.events.find((v) => v.type === 'duelEnd');
      expect(e).toMatchObject({ reason: 'fled', winner: d.id });
      expect([c.fight, d.fight]).toEqual([null, null]);
    }
  });

  it('foes seek each other of their own accord, and it can be unlearned', () => {
    const { sim, c } = arena();
    c.role = 'fight';
    expect(creatureOptions(sim, c).some((o) => o.deed === 'attack.creature')).toBe(true);
    expect(until(sim, () => sim.events.some((e) => e.type === 'duel'), DAY)).toBe(true);
    const x = arena({ a: { lean: { 'attack.creature': -100 } } });
    expect(creatureOptions(x.sim, x.c).some((o) => o.deed === 'attack.creature')).toBe(false);
  });

  it('continues identically after loading in the middle of a fight', () => {
    const { sim, c, d } = arena({ people: 4 });
    startDuel(sim, c, d);
    sim.run(77);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    for (let i = 0; i < 10; i++) { sim.run(60); copy.run(60); expect(copy.hash()).toBe(sim.hash()); }
    expect(nonIntegers([sim.sys.duel, ...sim.all('creature')])).toEqual([]);
  });
});

describe('against armies and walls', () => {
  /** A platoon that just stands there. */
  function troop(sim, town, god, x, z, n) {
    const flag = sim.add({ kind: 'platoon', x, z, rot: 0, god, town: town.id, arm: 'sword', want: n, level: 1, xp: 0, order: 'hold', target: 0, link: 0, mood: 80 });
    return Array.from({ length: n }, (_, i) => addPerson(sim, town, x + (i % 5) * M, z + Math.trunc(i / 5) * M, { days: 6, job: 'soldier', platoon: flag.id }));
  }
  it('sweeps through foreign soldiers, not its own; engines break', () => {
    const w = arena({ a: { grow: 1000 } }), { sim, c, d, town, at } = w;
    sim.remove(d);
    const foes = addTown(sim, { god: 1, x: at.x - 45 * M, z: at.z - 10 * M, altar: false });
    const mine = troop(sim, town, 0, c.x - 8 * M, c.z, 3), theirs = troop(sim, foes, 1, c.x + 14 * M, c.z, 10);
    const engine = sim.add({ kind: 'engine', platoon: theirs[0].platoon, x: c.x + 14 * M, z: c.z + 6 * M, rot: 0, hp: 100, crew: [] });
    expect(send(sim, 'creatureUse', { target: theirs[0].id })).toBe(null);
    expect(until(sim, () => did(sim, 'attack.army'))).toBe(true);
    expect(theirs.filter((p) => sim.get(p.id)).length).toBeLessThan(5);
    expect(mine.every((p) => sim.get(p.id) && p.hp === 100)).toBe(true);
    expect(send(sim, 'creatureUse', { target: mine[0].id, deed: 'attack.army' })).toBe('err.creature.target');
    if (sim.get(engine.id)) { send(sim, 'creatureUse', { target: engine.id }); expect(until(sim, () => !sim.get(engine.id) || !(engine.hp > 0))).toBe(true); }
  });

  it('leaves soldiers alone in a truce, they do not strike back either; a vassal under attack defends himself', () => {
    const { sim, c, d, at } = arena({ a: { grow: 1000 } });
    sim.remove(d); c.role = 'fight';
    const foes = addTown(sim, { god: 1, x: at.x - 45 * M, z: at.z - 10 * M, altar: false }), theirs = troop(sim, foes, 1, c.x + 14 * M, c.z, 10);
    setStance(sim, 0, 1, 'truce', 900);
    expect(send(sim, 'creatureUse', { target: theirs[0].id, deed: 'attack.army' })).toBe('err.creature.target');
    for (let i = 0; i < 600; i++) { sim.step(); expect(did(sim, 'attack.army')).toBe(false); }
    expect(theirs.every((p) => sim.get(p.id))).toBe(true);
    setStance(sim, 0, 1, 'vassal');
    expect(send(sim, 'creatureUse', { target: theirs[0].id, deed: 'attack.army' })).toBe(null);
    expect(until(sim, () => did(sim, 'attack.army'))).toBe(true);
    expect(friendly(sim, 0, 1)).toBe(false);
  });

  it('breaks foreign walls; more soldiers find room around a big one', () => {
    const { sim, c, d, at } = arena({ a: { grow: 1000 } });
    sim.remove(d);
    const foes = addTown(sim, { god: 1, x: at.x - 45 * M, z: at.z - 10 * M, altar: false }), wall = addBuilding(sim, foes, 'wall', c.x + 16 * M, c.z, 1024), hp = wall.hp;
    expect(send(sim, 'creatureUse', { target: wall.id })).toBe(null);
    expect(until(sim, () => did(sim, 'attack.house'))).toBe(true);
    expect(wall.hp).toBeLessThan(hp - 400);
    const big = attackersAround(c);
    c.grow = 0;
    expect(big).toBeGreaterThan(attackersAround(c) * 2);
  });

  it('gets furious when it is struck', () => {
    const { sim, c, d, at, town } = arena();
    sim.remove(d);
    troop(sim, addTown(sim, { god: 1, x: at.x - 45 * M, z: at.z - 10 * M, altar: false }), 1, c.x + 8 * M, c.z, 4);
    const weight = () => creatureOptions(sim, c).find((o) => o.deed === 'attack.army').weight, calm = weight();
    hurtCreature(sim, c, 5, 1);
    expect(weight()).toBeGreaterThan(calm * 3);
    expect(town.god).toBe(0);
  });
});

describe('help abroad', () => {
  /** The creature on a leash at a foreign village. */
  function abroad(more = {}) {
    const { sim, at } = smallTown({ people: 0, homes: 0 }), x = at.x - 100 * M, z = at.z + 10 * M;
    sim.terrain.flatten(x, z, 70 * M, 70 * M, 0);
    const village = addTown(sim, { god: -1, threshold: 1000, village: 1, x, z, altar: false, stock: { food: 0, wood: 500, ore: 0 } });
    const c = addCreature(sim, { god: 0, species: 'cow', x: x + 14 * M, z: z + 14 * M, ...more });
    expect(send(sim, 'creatureLeash', { target: [...sim.all('building')].find((b) => b.town === village.id).id })).toBe(null);
    return { sim, village, c, x, z };
  }
  it('fills the stores of the village and builds its houses; that impresses', () => {
    const { sim, village, c, x, z } = abroad();
    const pile = sim.add({ kind: 'pile', x: x + 18 * M, z: z + 10 * M, res: 'food', amount: 120 });
    expect(send(sim, 'creatureUse', { target: pile.id, deed: 'help.food' })).toBe(null);
    expect(until(sim, () => did(sim, 'help.food'))).toBe(true);
    expect(village.stock.food).toBe(120);
    sim.step();
    const help = favourOf(sim, village, 0);
    expect(help).toBeGreaterThan(0);
    const b = addBuilding(sim, village, 'hut', x - 18 * M, z, 0, { site: { wood: 0, ore: 0, work: 0 } });
    expect(send(sim, 'creatureRole', { role: 'build' })).toBe(null);
    expect(until(sim, () => !b.site || b.site.work > 100000)).toBe(true);
    expect(c.act).toBe('help.build');
  });
  it('entertains and frightens foreign people', () => {
    const { sim, village, c } = abroad({ grow: 800 });
    const p = addPerson(sim, village, c.x + 3 * M, c.z), q = addPerson(sim, village, c.x, c.z + 3 * M);
    send(sim, 'creatureUse', { target: p.id, deed: 'dance' });
    expect(until(sim, () => did(sim, 'dance'))).toBe(true);
    sim.step();
    expect(favourOf(sim, village, 0)).toBeGreaterThan(0);
    send(sim, 'creatureUse', { target: q.id, deed: 'eat.person' });
    expect(until(sim, () => did(sim, 'eat.person'))).toBe(true);
    sim.step();
    expect(fearOf(sim, village, 0)).toBeGreaterThan(0);
  });
});

describe('miracles of its own', () => {
  const own = (key, more) => { const w = arena(more); w.sim.gods[0].unlocked.push(`creature.${key}`); return w; };
  it('needs to have bought them and then rests', () => {
    const { sim, c, d, town } = arena();
    sim.remove(d);
    const p = addPerson(sim, town, c.x + 12 * M, c.z, { hp: 20 });
    expect(send(sim, 'creatureUse', { target: p.id, deed: 'help.heal' })).toBe('err.creature.deed');
    expect(creatureOptions(sim, c).some((o) => o.deed === 'help.heal')).toBe(false);
    sim.gods[0].unlocked.push('creature.heal');
    expect(send(sim, 'creatureUse', { target: p.id, deed: 'help.heal' })).toBe(null);
    expect(until(sim, () => p.hp >= 80, 200)).toBe(true);
    expect(creatureOptions(sim, c).some((o) => o.deed === 'help.heal')).toBe(false);
    p.hp = 20;
    sim.run(20);
    expect(send(sim, 'creatureUse', { target: p.id, deed: 'help.heal' })).toBe('err.creature.deed');
    sim.run(MAGIC.rest.heal);
    expect(p.hp >= 60 || creatureOptions(sim, c).some((o) => o.deed === 'help.heal') || c.act === 'help.heal').toBe(true);
  });
  it('heals itself', () => {
    const { sim, c, d } = own('heal');
    sim.remove(d);
    c.hp = 300;
    expect(until(sim, () => did(sim, 'help.heal'), 2000)).toBe(true);
    sim.run(15);
    expect(c.hp).toBeGreaterThan(700);
  });
  it('puts out fires, not every time, but in more than half of all worlds', () => {
    let out = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { sim, c, d, town } = own('water', { seed });
      sim.remove(d);
      const b = addBuilding(sim, town, 'villa', c.x + 24 * M, c.z);
      let wet = 0;
      for (let i = 0; i < 6 && !wet; i++) { kindle(sim, b, -1); until(sim, () => (wet += sim.events.filter((e) => e.type === 'fireOut' && e.quenched).length), 600); }
      if (wet) { out++; expect(c.magic.water).toBeGreaterThan(0); }
    }
    expect(out).toBeGreaterThan(6);
  });
  it('burns and strikes foes only when it has learned to, or in the role of a fighter', () => {
    for (const key of ['fire', 'lightning']) {
      const { sim, c, d } = own(key, { apart: 24 }), wants = () => creatureOptions(sim, c).some((o) => o.deed === `attack.${key}`);
      expect(wants()).toBe(false);
      c.lean[`attack.${key}`] = 40;
      expect(wants()).toBe(true);
      const hp = d.hp;
      d.until = 99999;
      expect(send(sim, 'creatureUse', { target: d.id, deed: `attack.${key}` })).toBe(null);
      expect(until(sim, () => d.hp < hp - 20, 300), key).toBe(true);
    }
  });
});

describe('toys', () => {
  it('appear once bought, are played with and brought back', () => {
    const { sim, c, d, at } = arena();
    sim.remove(d);
    sim.gods[0].tribute = 100000;
    expect(send(sim, 'unlock', { item: 'toy.ball' })).toBe(null);
    send(sim, 'unlock', { item: 'toy.teddy' });
    sim.run(50);
    const [ball, teddy] = [...sim.all('toy')];
    expect([ball.toy, teddy.toy, sim.count('toy')]).toEqual(['ball', 'teddy', 2]);
    expect(dist(ball.x, ball.z, at.x, at.z)).toBeLessThan(14 * M);
    expect(send(sim, 'creatureUse', { target: teddy.id })).toBe(null);
    const align = c.align;
    expect(until(sim, () => did(sim, 'play.toy'))).toBe(true);
    expect(c.align).toBeGreaterThan(align);
    // The hand throws the ball: it runs and brings it back to where it was thrown from
    sim.run(20);
    if (c.act) { send(sim, 'creatureHold', { on: 1 }); send(sim, 'creatureHold', { on: 0 }); }
    const from = { x: c.x + 3 * M, z: c.z + 3 * M };
    launch(sim, ball, { ...from, y: sim.terrain.heightAt(from.x, from.z) + 3000, vx: 700, vy: 500, vz: 200 }, 0);
    const watch = SYSTEMS.find((s) => s.id === 'creature');
    sim.events = [{ type: 'thrown', id: ball.id, god: 0, ...from }];
    watch.tick(sim);
    expect(until(sim, () => sim.events.some((e) => e.type === 'fetched' && e.id === ball.id), 1200)).toBe(true);
    expect(dist(ball.x, ball.z, from.x, from.z)).toBeLessThan(6 * M);
    // Lost toys come back
    sim.remove(ball);
    sim.run(51);
    expect([...sim.all('toy')].filter((t) => t.toy === 'ball').length).toBe(1);
  });
});

describe('animals', () => {
  /** Runs the system by hand as long as it is not registered. */
  const run = (sim, n = 1, fn = () => false) => { for (let i = 0; i < n; i++) { sim.step(); if (!SYSTEMS.includes(animals)) animals.tick(sim); if (fn()) return true; } return false; };
  it('settle in herds, at most 30 on a land, graze and sleep around their place', () => {
    const { sim, at } = smallTown({ people: 0, homes: 0 }), x = at.x - 60 * M, z = at.z + 40 * M;
    for (const e of [...sim.all('animal')]) sim.remove(e);
    const herd = addHerd(sim, x, z, 'sheep', 6), acts = new Set();
    expect(herd.length).toBe(6);
    expect(new Set(herd.map((a) => a.sex)).size).toBe(2);
    run(sim, DAY, () => { for (const a of herd) acts.add(a.act); return false; });
    for (const a of ['walk', 'graze', 'sleep']) expect([...acts]).toContain(a);
    for (const a of herd) expect(dist(a.x, a.z, x, z)).toBeLessThan(20 * M);
    addHerd(sim, x, z, 'deer', 100);
    expect(sim.count('animal')).toBe(30);
    expect(nonIntegers([...sim.all('animal')])).toEqual([]);
    expect(() => addHerd(sim, x, z, 'cat', 1)).toThrow();
  });
  it('flee from a hunting creature and yet are caught; deer shy people', () => {
    const { sim, town, at } = smallTown({ people: 0, homes: 0 });
    const [s] = addHerd(sim, at.x + 25 * M, at.z + 25 * M, 'sheep', 1), c = addCreature(sim, { god: 0, species: 'wolf', x: at.x, z: at.z + 16 * M, grow: 300 });
    expect(send(sim, 'creatureUse', { target: s.id, deed: 'eat.animal' })).toBe(null);
    let ran = 0;
    expect(run(sim, 1200, () => { ran += s.act === 'flee' ? 1 : 0; return did(sim, 'eat.animal'); })).toBe(true);
    expect(ran).toBeGreaterThan(0);
    sim.remove(c);
    const [deer] = addHerd(sim, at.x + 25 * M, at.z + 25 * M, 'deer', 1);
    addPerson(sim, town, deer.x + 5 * M, deer.z);
    expect(run(sim, 20, () => deer.act === 'flee')).toBe(true);
  });
  it('multiply slowly', () => {
    let born = 0;
    for (let seed = 1; seed <= 5; seed++) {
      const { sim, at } = smallTown({ people: 0, homes: 0, seed });
      addHerd(sim, at.x + 30 * M, at.z + 25 * M, 'sheep', 4);
      run(sim, 6 * DAY);
      expect(sim.count('animal')).toBeLessThanOrEqual(10);
      born += sim.count('animal') - 4;
    }
    expect(born).toBeGreaterThan(8);
  });
  it('become food at the store', () => {
    const { sim, town, at } = smallTown({ people: 0, homes: 0 });
    addHerd(sim, at.x + 30 * M, at.z + 25 * M, 'sheep', 4);
    const a = [...sim.all('animal')][0], food = town.stock.food, n = sim.count('animal'), b = [...sim.all('building')].find((o) => o.type === 'centre');
    sim.command({ type: 'grab', god: 0, target: a.id }); run(sim);
    const to = { x: b.x, z: b.z + b.d / 2 + 1500 };
    expect(edgeDist(b, to.x, to.z)).toBeLessThan(3000);
    sim.command({ type: 'hand', god: 0, ...to }); run(sim);
    sim.command({ type: 'release', god: 0, ...to, y: 0, vx: 0, vy: 0, vz: 0 }); run(sim);
    expect(sim.count('animal')).toBe(n - 1);
    expect(town.stock.food - food).toBe(60);
  });
  it('continue identically after loading', () => {
    const { sim, at } = smallTown({ people: 3 });
    addHerd(sim, at.x + 30 * M, at.z + 25 * M, 'deer', 8);
    run(sim, 500);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    for (let i = 0; i < 5; i++) { run(sim, 300); run(copy, 300); expect(copy.hash()).toBe(sim.hash()); }
  });
});

describe('texts and cost', () => {
  it('has texts', () => { for (const k of ['err.duel.none', 'err.duel.move', 'err.duel.tired', 'thought.duel', 'deed.duel', 'toy.ball', 'toy.teddy', 'toy.doll', 'animal.sheep', 'animal.deer']) for (const l of ['de', 'en']) expect(DICTS[l][k], k).toBeTruthy(); });
  it('costs little', () => {
    const { sim, at } = arena({ people: 40 });
    addHerd(sim, at.x + 40 * M, at.z + 30 * M, 'deer', 15); addHerd(sim, at.x - 50 * M, at.z + 30 * M, 'sheep', 15);
    let ms = 0;
    const mine = [...SYSTEMS.filter((s) => ['creature', 'duel'].includes(s.id)), animals], old = mine.map((s) => s.tick);
    mine.forEach((s, i) => { s.tick = (w) => { const t = cpu(); old[i](w); ms += cpu() - t; }; });
    try { for (let i = 0; i < 2000; i++) { sim.step(); if (!SYSTEMS.includes(animals)) animals.tick(sim); } } finally { mine.forEach((s, i) => { s.tick = old[i]; }); }
    expect(ms / 2000).toBeLessThan(0.4);
  });
});
