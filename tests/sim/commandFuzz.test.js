// Commands of others may come from a changed program: whatever flat values they hold, check() answers with a code or null and never
// throws, and what it lets through leaves the world whole (numbers, saving).
import { describe, expect, it } from 'vitest';
import { CHARGE } from '../../src/sim/data/wonders.js';
import { M } from '../../src/sim/fixed.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { startDuel } from '../../src/sim/systems/duel.js';
import { addBuilding, addPerson } from '../../src/sim/town.js';
import { Rng } from '../../src/sim/rng.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import { nonIntegers } from './integerGuard.js';

const TYPES = SYSTEMS.flatMap((s) => Object.keys(s.commands ?? {}));
const NAMES = ['', 'constructor', '__proto__', 'toString', 'hasOwnProperty', 'length', 'food', 'wood', 'ore', 'water', 'fire', 'overgrowth', 'temple', 'villa', 'field', 'wall', 'gate', 'strongWall', 'centre', 'armoury', 'sword', 'bow', 'catapult',
  'throw', 'pour', 'computer', 'human', 'fight', 'free', 'blow', 'eat.person', 'attack.house', 'dance', 'hand.several', 'creature.fire', '7', '-1', 'x'.repeat(2000)];
const ODD = [undefined, null, true, false, NaN, Infinity, 0.5, -0, -1, 0, 1, 2, 3, 95, 1e9, -1e9, 2 ** 31, 2 ** 53 - 1, -(2 ** 53) + 1, 2 ** 60, [], [1], {}, { x: 1 }];
/** Values that mean something, by the name of the field */
const FIELDS = ['to', 'res', 'amount', 'on', 'target', 'add', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'x0', 'z0', 'x1', 'z1', 'r', 'building', 'rot', 'w', 'd', 'item', 'miracle', 'mode', 'dir', 'town', 'arm', 'size', 'at', 'with', 'move', 'who', 'deed', 'value', 'role', 'off', 'line'];
const WORDS = { line: ['l1.in1'], who: ['', 'flaum', 'russ', 'both'], res: ['food', 'wood', 'ore'], on: [0, 1, 'computer', 'human'], building: ['villa', 'field', 'wall', 'gate', 'well', 'armoury'], miracle: ['water', '', 'heal', 'overgrowth'], mode: ['throw', 'pour'], arm: ['sword', 'bow', 'catapult'], role: ['free', 'fight', 'build'],
  deed: ['dance', 'eat.food', 'attack.house', 'attack.creature', 'greet'], move: ['blow', 'block'], dir: [0, 700], item: ['temple', 'armoury', 'well'], add: [1], off: [1], rot: [0, 1024, 4095], amount: [50, 100, 2000, -100], size: [5, 12, 20], r: [2000, 5000], w: [8000, 20000], d: [8000, 14000], to: [0, 1, 2, 40] };

/** Targets that suit a command, now and then */
const FIT = { mergeTroops: 'platoon', link: 'platoon', disband: 'platoon', order: 'platoon', accept: 'group', decline: 'group', addStorey: 'highrise', wonder: 'siren', demolish: 'building', scoop: 'pile', grab: 'person', creatureUse: 'creature' };
function fitting(sim, { type, god }) {
  if (type === 'push' && sim.gods[god]?.hand) { const { x, z } = sim.gods[god].hand; return sim.near(x, z, 6 * M, 'person').slice(0, 1).map((e) => e.id); }
  const kind = FIT[type], own = (e) => (e.town && e.kind !== 'group' && e.kind !== 'platoon' ? sim.get(e.town)?.god : e.god) === god;
  return [...sim.entities.values()].filter((e) => (e.kind === kind || e.type === kind) && (e.kind === 'pile' || own(e))).map((e) => e.id);
}

function world(seed, people = 2) {
  const sim = new Sim({ land: 'skirmish', seed, options: { free: 1, seats: [{ kind: 'human', team: 0 }, { kind: people > 1 ? 'human' : 'computer', team: 0 }, { kind: 'computer', mind: 'cunning', skill: 2 }] } });
  for (const g of sim.gods) { g.mana = 60000; g.unlocked.push('highrise'); }
  // Something for every command: houses for arms, a charged wonder, a house of storeys, flags, a waiting group, a fight
  for (const t of [...sim.all('town')].filter((o) => o.god >= 0)) {
    for (const [type, x, z, more] of [['armoury', -60, 40], ['siegeworks', 60, 40], ['highrise', 60, -40], ['siren', -60, -50, { charge: CHARGE.need }]]) addBuilding(sim, t, type, t.x + x * M, t.z + z * M, 0, more);
    Object.assign(t.stock, { food: 9000, wood: 9000, ore: 9000 });
    for (const k of [0, 1, 2]) addPlatoon(sim, t, 'sword', 8, t.x + (k * 8 - 8) * M, t.z + 26 * M);
    if (t.god < 2) for (const k of [0, 1]) { const p = addPerson(sim, { id: 0 }, t.x + 30 * M, t.z + k * M); sim.add({ kind: 'group', x: p.x, z: p.z, rot: 0, town: t.id, god: t.god, people: [p.id], since: 0, to: [p.x, p.z], next: 0 }); }
  }
  sim.run(20);
  const [a, , c] = [...sim.all('creature')];
  startDuel(sim, a, c);
  return sim;
}

const all = new Set();
describe('commands with any flat values', () => {
  it.each([1, 2, 3])('never throw and never spoil the world, seed %i', (seed) => {
    const sim = world(seed, seed === 3 ? 1 : 2), rng = new Rng(seed * 77), pick = (l) => l[rng.int(l.length)], town = [...sim.all('town')][0];
    const sound = (k, cmd) => {
      if (WORDS[k]) return pick(WORDS[k]);
      if (/^(target|at|with|town)$/.test(k)) { if (k === 'town') return town.id; const fit = rng.int(3) ? fitting(sim, cmd) : []; if (fit.length) return pick(fit); const kind = [...sim.kinds.values()].filter((m) => m.size), of = pick(kind); return pick([...of.keys()]); }
      const at = /^x/.test(k) ? town.x : /^z/.test(k) ? town.z : 0;
      return at + rng.range(-60000, 60000) * (at ? 1 : 0) + (at ? 0 : rng.range(-900, 900));
    };
    let taken = 0, last = '';
    for (let n = 0; n < 12000; n++) {
      const cmd = { type: rng.int(40) ? pick(TYPES) : pick(NAMES), god: rng.int(60) ? rng.int(2) : pick([...ODD, ...NAMES]) }, wild = rng.int(3);
      for (const k of FIELDS) if (rng.int(5)) cmd[k] = wild && !rng.int(wild === 1 ? 12 : 2) ? pick(rng.int(2) ? ODD : NAMES) : sound(k, cmd);
      last = JSON.stringify(cmd)?.slice(0, 600);
      let code;
      try { code = sim.check(cmd); } catch (e) { throw new Error(`check threw for ${last}`, { cause: e }); }
      expect(code === null || typeof code === 'string', last).toBe(true);
      if (code) continue;
      taken++; all.add(cmd.type);
      // many a command ends the fight of the creatures: there has to be one for its moves
      if (taken % 40 === 0) { const [a, , c] = [...sim.all('creature')]; if (a && c) startDuel(sim, a, c); }
      sim.command(cmd);
      try { sim.step(); } catch (e) { throw new Error(`run threw for ${last}`, { cause: e }); }
      if (taken % 60) continue;
      const data = saveGame(sim), wrong = nonIntegers(data.state);
      expect(wrong, last).toEqual([]);
      expect(loadGame(JSON.parse(JSON.stringify(data))).hash(), last).toBe(sim.hash());
    }
    expect(taken).toBeGreaterThan(300);
  }, 240000);

  it('can only clear a bound target by its id and owner', () => {
    const sim = world(5), centre = sim.list('building').find((b) => b.type === 'centre' && sim.get(b.town).god === 0);
    cast(sim, 0, 'overgrowth', { x: centre.x, z: centre.z, mode: 'throw' });
    sim.step();
    const cmd = { type: 'cutVines', god: 0, target: centre.id };
    for (const target of [...ODD, ...NAMES]) if (target !== centre.id) expect(sim.check({ ...cmd, target })).toBeTruthy();
    expect(sim.check(cmd)).toBeNull();
    sim.command(cmd); sim.step(); all.add(cmd.type);
    expect(centre.vines).toBeUndefined();
    expect(sim.check(cmd)).toBeTruthy();
  });

  it('every command was among them', () => expect(TYPES.filter((t) => !all.has(t))).toEqual([]));

  it('things that are no command at all are turned away', () => {
    const sim = world(4);
    for (const cmd of [...ODD, ...NAMES]) { expect(typeof sim.check(cmd)).toBe('string'); sim.command(cmd); }
    sim.step();
    expect(sim.events.filter((e) => e.type === 'reject')).toHaveLength(ODD.length + NAMES.length);
  });
});
