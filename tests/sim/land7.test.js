// Land 7: the black shore. Table, start, side quests in both ways, waves, both ways to win.
import { describe, expect, it } from 'vitest';
import { dist, M } from '../../src/sim/fixed.js';
import { LINES } from '../../src/sim/data/lines.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { TOWNS, WAVES } from '../../src/sim/data/lands/black.js';
import { reachable } from '../../src/sim/nav.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { menOf, platoonsOf } from '../../src/sim/systems/army.js';
import { dissolve } from '../../src/sim/systems/army/muster.js';
import { lavaOf, ventsOf } from '../../src/sim/systems/ash.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { claimOf } from '../../src/sim/systems/convert.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { dropResource } from '../../src/sim/systems/hand.js';
import { questsOf, resultOf } from '../../src/sim/systems/goals.js';
import { checkTable, unspoken } from '../../src/sim/systems/goals/check.js';
import { stanceOf } from '../../src/sim/relations.js';
import { plantRock } from '../../src/sim/systems/flora.js';
import { addFigure } from '../../src/sim/lands/tezca.js';
import { playLand7 } from '../../scripts/play/land7.js';

const MIN = 600, land = (seed = 1) => new Sim({ land: 'black', seed, options: { story: 1 } });
/** No quest begins during an attack, and a jump of the clock calls all waves at once: here Tezca keeps still */
const still = () => { const sim = land(); sim.gods[1].quiet = 90 * MIN; return sim; };
const town = (sim, n) => [...sim.all('town')].find((t) => t.name === n);
const who = (sim, k) => [...sim.all('person')].find((p) => p.named === k);
const relic = (sim, k) => [...sim.all('relic')].find((r) => r.relic === k);
const heads = (sim, t) => [...sim.all('person')].filter((p) => p.town === t.id && !p.named).length;
/** Jump ahead from quest to quest (only two young ones are open at once): the clock of the land, not the people */
const jump = (sim, min) => { for (const m of [8, 14, 17, 22, 30, 60]) if (m < min && sim.tick < m * MIN) { sim.tick = m * MIN; sim.run(30); } sim.tick = Math.max(sim.tick, min * MIN); sim.run(30); };
const done = (sim, id) => { const out = []; for (let i = 0; i < 400 && !out.length; i++) { sim.step(); for (const e of sim.events) if (e.type === 'questDone' && e.id === id) out.push(e.way); } return out[0]; };
const says = (sim, ticks) => { const out = []; for (let i = 0; i < ticks; i++) { sim.step(); for (const e of sim.events) if (e.type === 'say') out.push(e.line); } return out; };
const empty = (sim, t) => { for (const q of [...platoonsOf(sim, t.god)]) if (q.town === t.id) dissolve(sim, q, 'test'); for (const p of [...sim.all('person')]) if (p.town === t.id && !p.named) sim.remove(p); };

describe('land 7', () => {
  it('the table is sound and every line is spoken', () => {
    const sim = land();
    expect(checkTable(sim)).toEqual([]);
    expect(unspoken(sim.def, LINES).filter((l) => !l.endsWith('.name'))).toEqual([]);
  });

  it('a volcano between the town on the beach and Tezca’s towns', () => {
    const sim = land(), { terrain: t, def } = sim, home = town(sim, 'home');
    for (const [n, god] of [['slag', 1], ['ember', 1], ['cold', -1]]) {
      const o = town(sim, n);
      expect(o).toMatchObject({ god, threshold: TOWNS[n].threshold });
      expect(reachable(sim, home.x, home.z + 9 * M, o.x, o.z + 9 * M), n).toBe(true);
    }
    expect(heads(sim, home)).toBeGreaterThan(40);
    expect(dist(home.x, home.z, town(sim, 'ember').x, town(sim, 'ember').z)).toBeGreaterThan(330 * M);
    expect(t.heightAt(def.places.Pcrater.x + 14 * M, def.places.Pcrater.z)).toBeGreaterThan(30 * M);
    for (const b of sim.all('building')) expect(t.heightAt(b.x, b.z)).toBeGreaterThan(800);
    const ore = [...sim.all('rock')].reduce((n, r) => n + r.ore, 0);
    expect(ore).toBeGreaterThan(26000); expect(ore).toBeLessThan(36000);
    expect(platoonsOf(sim, 0).map((q) => [q.arm, menOf(sim, q).length])).toEqual([['bow', 15]]);
    expect(creatureOf(sim, 1)).toMatchObject({ species: 'wolf' });
    sim.run(20);
    expect(ventsOf(sim).map((v) => v.shut)).toEqual([0, 0, 0, 0, 1]);
  });

  it('nobody dies of hunger, the same after loading', () => {
    const a = land(2);
    let died = 0;
    a.run(3000);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
    for (let i = 0; i < 3000; i++) { a.step(); b.step(); for (const e of a.events) if (e.type === 'died' && e.cause === 'hunger') died++; }
    expect(b.hash()).toBe(a.hash());
    expect(died).toBe(0);
  });

  it('every wave shakes the mountain, some bring lava, and a truce stops them', () => {
    const sim = land(), count = { quake: 0, lava: 0 };
    for (let i = 0; i < 11 * MIN; i++) { sim.step(); for (const e of sim.events) if (e.type in count) count[e.type]++; }
    // At 2, 6 and 10 minutes
    expect(count.quake).toBe(3);
    expect(count.lava).toBeLessThanOrEqual(3);
    const calm = land();
    calm.gods[1].quiet = 60 * MIN;
    let shaken = 0;
    for (let i = 0; i < 3 * MIN; i++) { calm.step(); shaken += calm.events.filter((e) => e.type === 'quake').length; }
    expect(shaken).toBe(0);
  }, 180000);

  describe('side quests', () => {
    const P = (sim, n) => sim.def.places[n];
    it('q1: five plugs keep the lava away, or the old one comes out', () => {
      const good = still(); jump(good, 8);
      expect([...good.all('person')].some((p) => p.named === 'ixa')).toBe(true);
      for (let n = 1; n < 5; n++) plantRock(good, P(good, `Pvent${n}`).x, P(good, `Pvent${n}`).z, { size: 800 });
      expect(done(good, 'q1')).toBe('g');
      expect(good.sys.ash.calm - good.tick).toBeGreaterThan(14 * MIN);
      const evil = still(); jump(evil, 8);
      const walls = () => [...evil.all('building')].filter((b) => b.type === 'strongWall').reduce((n, b) => n + b.hp, 0), before = walls();
      const plug = [...evil.all('rock')].find((r) => r.named === 'plug');
      evil.move(plug, plug.x, plug.z + 20 * M);
      expect(done(evil, 'q1')).toBe('b');
      evil.run(5);
      expect(lavaOf(evil).map((f) => f.lane)).toContain('north');
      expect(walls()).toBeLessThan(before * 0.75);
    });
    it('q2: pillows put the fortress to sleep, or rest the own soldiers', () => {
      const good = still(); jump(good, 14);
      good.move(relic(good, 'pillows'), P(good, 'ember').x, P(good, 'ember').z + 30 * M);
      expect(done(good, 'q2')).toBe('n'); expect(good.sys.goals.rows.q2.way).toBe('q2.g');
      expect(stanceOf(good, 1, 0)).toBe('truce');
      const evil = still(); jump(evil, 14);
      const man = () => menOf(evil, platoonsOf(evil, 0)[0])[0].maxHp, before = man();
      evil.move(relic(evil, 'pillows'), P(evil, 'town').x, P(evil, 'town').z + 10 * M);
      expect(done(evil, 'q2')).toBe('n'); expect(evil.sys.goals.rows.q2.way).toBe('q2.b');
      evil.run(2);
      expect(man()).toBe(Math.trunc(before * 1.2));
      jump(evil, 24); jump(evil, 25);
      evil.run(5);
      expect(man()).toBe(before);
    });
    it('q2: neither way says anything about who does it; the truce also holds back what was announced already', () => {
      for (const [way, to] of [['g', 'ember'], ['b', 'town']]) {
        const sim = land(); sim.gods[1].quiet = 14 * MIN; jump(sim, 14); const { alignment } = sim.gods[0], fear = town(sim, 'ember').fear?.[0] ?? 0;
        // the fourth wave has been announced: it waits as long as the truce lasts
        const r = sim.sys.rival.raids.find((o) => !o.sent), start = r?.start; expect(start).toBeGreaterThan(sim.tick);
        sim.move(relic(sim, 'pillows'), P(sim, to).x, P(sim, to).z + 10 * M); expect(done(sim, 'q2')).toBe('n'); expect(sim.sys.goals.rows.q2.way).toBe(`q2.${way}`); sim.run(3);
        expect(Math.abs(sim.gods[0].alignment - alignment)).toBeLessThan(5); expect(stanceOf(sim, 1, 0)).toBe(way === 'g' ? 'truce' : 'war');
        expect(r.start - start).toBe(way === 'g' ? 3 * MIN : 0); if (way === 'b') expect(town(sim, 'ember').fear?.[0] ?? 0).toBeLessThanOrEqual(fear);
      }
    });
    it('q1: the fifth vent is a weapon only as long as the wall stands', () => {
      const sim = still(); jump(sim, 8); expect(questsOf(sim).find((q) => q.id === 'q1').shut).toEqual([]);
      for (const b of [...sim.all('building')]) if (b.type === 'gate' && b.town === town(sim, 'ember').id) sim.remove(b);
      sim.run(5); expect(questsOf(sim).find((q) => q.id === 'q1').shut).toEqual(['b']);
      const plug = [...sim.all('rock')].find((r) => r.named === 'plug'); sim.move(plug, plug.x, plug.z + 20 * M); expect(done(sim, 'q1')).toBe(undefined);
    });
    it('q3: water makes many tomatoes, the ripe one stays in its bowl; on a new day the boy holds up the peel', () => {
      const good = still(); jump(good, 22); expect(good.check({ type: 'grab', god: 0, target: relic(good, 'bowl').id })).toBe('err.hand.target');
      cast(good, 0, 'water', { x: P(good, 'Pgarden').x, y: 12 * M, z: P(good, 'Pgarden').z, mode: 'throw' });
      expect(done(good, 'q3')).toBe('g'); expect(good.sys.ash.rich).toBe(250);
      expect(who(good, 'sefason')).toBeUndefined(); const rows = good.sys.goals.rows; for (let i = 0; i < 12000 && rows.dawn.s !== 2; i++) good.step(); expect(who(good, 'sefason')).toBeTruthy();
    });
    it('q4: bread from the own stores feeds the column, part by part, and it sits down in the road', () => {
      const good = still(); jump(good, 30);
      const { quiet } = good.gods[1], camp = P(good, 'Pcamp'), home = town(good, 'home'), lunch = () => [...good.all('pile')].filter((e) => e.named === 'lunch' && dist(e.x, e.z, camp.x, camp.z) > 12 * M);
      expect(good.check({ type: 'grab', god: 0, target: relic(good, 'pot').id })).toBe('err.hand.target');
      home.stock.food = 5000; good.run(110); const before = home.stock.food; expect(lunch()).toHaveLength(1); good.run(120); expect(lunch()).toHaveLength(1);
      const part = () => questsOf(good).find((q) => q.id === 'q4').progress; expect(part()).toBe(0); good.move(lunch()[0], camp.x, camp.z + 4 * M); good.run(5); expect(part()).toBe(300);
      good.run(110); expect(home.stock.food).toBeLessThan(before); good.move(lunch()[0], camp.x + 4 * M, camp.z); expect(done(good, 'q4')).toBe('g');
      good.run(30); expect(good.gods[1].quiet - quiet).toBe(9 * MIN); expect(who(good, 'row1').extra.act).toBe('sit'); good.run(200); expect(lunch()).toHaveLength(0);
    });
    it('q5: left alone the boat takes the couple along; both chests stay, no ore, nothing is said about the player', () => {
      const sim = still(); jump(sim, 14); jump(sim, 15); expect(sim.check({ type: 'grab', god: 0, target: relic(sim, 'chest').id })).toBe('err.hand.target');
      sim.run(2 * MIN + 30); expect(sim.sys.goals.rows.q5.s).toBe(1); const boat = relic(sim, 'evac'); expect(boat.crew).toContain(who(sim, 'oldman').id); expect(sim.check({ type: 'grab', god: 0, target: relic(sim, 'chest').id })).toBe(null);
      const { alignment, tribute } = sim.gods[0]; sim.run(8 * MIN);
      expect(relic(sim, 'evac')).toBeUndefined(); expect(who(sim, 'oldman')).toBeUndefined(); expect(sim.sys.goals.rows.q5).toMatchObject({ s: 3 }); expect(sim.sys.goals.rows.q5.way).toBeUndefined(); expect(questsOf(sim).some((q) => q.id === 'q5')).toBe(false);
      expect([relic(sim, 'chest').moored, relic(sim, 'handcart').stage ?? 0]).toEqual([1, 0]); expect(sim.gods[0].tribute - tribute).toBeLessThan(50000); expect(Math.abs(sim.gods[0].alignment - alignment)).toBeLessThan(30);
    }, 60000);
    it('q5: with the chest on the bench two have to get off, and the other half of the ore arrives once', () => {
      const sim = still(); jump(sim, 14); jump(sim, 15); sim.run(2 * MIN + 30); const chest = relic(sim, 'chest'), boat = relic(sim, 'evac'), home = town(sim, 'home'), ore = home.stock.ore, { alignment } = sim.gods[0];
      const hand = (type, more = {}) => { sim.command({ type, god: 0, ...more }); sim.step(); };
      // As long as it is in the hand everybody aboard waves, and set down on the quay again nothing has happened
      hand('hand', { x: chest.x, z: chest.z }); hand('grab', { target: chest.id }); expect(chest.heldBy).toBe(0); sim.run(12); expect(who(sim, 'boatwoman').act).toBe('wave');
      hand('release', { x: P(sim, 'Pchest').x, y: sim.terrain.heightAt(P(sim, 'Pchest').x, P(sim, 'Pchest').z), z: P(sim, 'Pchest').z, vx: 0, vy: 0, vz: 0 }); sim.run(20); expect([chest.heldBy, sim.sys.goals.rows.q5.s]).toEqual([undefined, 1]);
      hand('hand', { x: chest.x, z: chest.z }); hand('grab', { target: chest.id }); sim.command({ type: 'release', god: 0, x: boat.x, y: 600, z: boat.z, vx: 0, vy: 0, vz: 0 }); expect(says(sim, 15)).toContain('l7.q5.b'); expect(sim.sys.goals.rows.q5.way).toBe('q5.b'); expect(sim.gods[0].alignment - alignment).toBeLessThanOrEqual(-140);
      const pair = ['oldman', 'oldwoman'].map((k) => who(sim, k)); for (const p of pair) { expect(boat.crew).not.toContain(p.id); expect(dist(p.x, p.z, P(sim, 'Pcase').x, P(sim, 'Pcase').z)).toBeLessThan(3 * M); }
      sim.run(3 * MIN); expect(relic(sim, 'evac')).toBeUndefined(); expect(relic(sim, 'chest')).toBeUndefined(); for (let i = 0; i < 4 * MIN && !relic(sim, 'handcart').stage; i++) sim.step(); expect(home.stock.ore - ore).toBeGreaterThanOrEqual(3000);
      const row = sim.sys.goals.rows.delivered.at; sim.run(3 * MIN); expect(sim.sys.goals.rows.delivered.at).toBe(row); expect(pair.every((p) => sim.get(p.id))).toBe(true);
    }, 60000);
    it('jokes: Later comes earlier, the creature finds its cinema', () => {
      const sim = still(); jump(sim, 36);
      expect(says(sim, 2400)).toContain('l7.joke1');
      const c = creatureOf(sim, 0), rim = P(sim, 'Pcrater');
      let heard = [];
      for (let i = 0; i < 6000 && !heard.includes('l7.joke2'); i += 20) { sim.move(c, rim.x + 20 * M, rim.z); heard = heard.concat(says(sim, 20)); }
      expect(heard).toContain('l7.joke2');
    });
  });

  it('holding out twenty minutes is one half, two empty towns the other', () => {
    const sim = land(), before = sim.gods[0].tribute;
    sim.run(20);
    empty(sim, town(sim, 'slag'));
    // Whoever takes a town early has held out as well
    expect(says(sim, 900)).toEqual(expect.arrayContaining(['l7.e6', 'l7.early']));
    expect(resultOf(sim)).toBe('');
    empty(sim, town(sim, 'ember'));
    sim.run(20);
    expect(resultOf(sim)).toBe('won');
    expect(sim.gods[0].tribute - before).toBeGreaterThanOrEqual(GOALS.won.black);
    expect(platoonsOf(sim, 1)).toEqual([]);
    sim.run(1200);
  });

  it('Kolm brings his message when Slag falls, and before the farewell if it falls last; nobody is sent on to towns that are won', () => {
    for (const order of [['slag', 'ember'], ['ember', 'slag']]) {
      const sim = still(); sim.run(20); empty(sim, town(sim, order[0])); const first = says(sim, 30);
      expect(first.includes('l7.e6')).toBe(order[0] === 'slag'); expect(first).toContain('l7.early');
      empty(sim, town(sim, order[1])); const last = says(sim, 30), out = last.findIndex((l) => l.startsWith('l7.out.'));
      expect(out).toBeGreaterThanOrEqual(0); expect(last.filter((l) => /^l7\.(e3|early)/.test(l))).toEqual([]);
      if (order[1] === 'slag') expect(last.slice(0, 2)).toEqual(['l7.e6', 'l7.name']); else expect(first.indexOf('l7.name')).toBe(first.indexOf('l7.e6') + 1);
      expect(says(sim, 600).filter((l) => /^l7\.(e|name)/.test(l) && l !== 'l7.early')).toEqual([]);
    }
    // Both at once
    const sim = still(); sim.run(20); empty(sim, town(sim, 'slag')); empty(sim, town(sim, 'ember')); const all = says(sim, 60);
    expect(all).not.toContain('l7.early'); expect(all.slice(0, 2)).toEqual(['l7.e6', 'l7.name']); expect(all.filter((l) => l.startsWith('l7.out.')).length).toBeGreaterThan(4);
  });
  it.each([['g', 700], ['b', -700], ['n', 0]])('farewell %s: two or one opening lines, the voice from the mountain, then what Oda admits', (side, alignment) => {
    const sim = still(); sim.run(20); sim.gods[0].alignment = alignment; empty(sim, town(sim, 'slag')); sim.run(30); empty(sim, town(sim, 'ember'));
    const said = []; for (let i = 0; i < 30; i++) { sim.step(); for (const e of sim.events) if (e.type === 'say' && e.scene === 'out') said.push(e.line); }
    const n = side === 'n' ? 5 : 6; expect(said).toEqual([...Array.from({ length: n }, (_, i) => `l7.out.${side}${i + 1}`), 'l7.mistake', 'l7.heard']);
    const c = creatureOf(sim, 0), m = [...sim.all('person')].find((p) => p.named === 'mira'); expect(dist(c.x, c.z, m.x, m.z)).toBeLessThan(8 * M); expect(c.anim).toBe('sit');
  });
  it('Ixa speaks only when the mountain shook with all of the first four waves, never before minute sixteen', () => {
    const sim = land(), at = []; const listen = (o, n) => { for (let i = 0; i < n; i++) { o.step(); for (const e of o.events) if (e.type === 'say' && e.line === 'l7.e5') at.push(Math.trunc(o.tick / MIN)); } };
    listen(sim, 17 * MIN); expect(at).toEqual([16]);
    // One wave less, because there was a truce
    const calm = land(); at.length = 0; calm.run(3 * MIN); calm.gods[1].quiet = 8 * MIN; listen(calm, 16 * MIN); expect(at).toEqual([]);
  }, 180000);
  it('twenty minutes held with both towns still his: the way is free; whoever wins one before that hears something else, and later nothing', () => {
    const calls = (sim, n) => says(sim, n).filter((l) => /^l7\.(e3|early)$/.test(l));
    const a = still(); a.run(20); a.tick = 20 * MIN; expect(calls(a, 20)).toEqual(['l7.e3']); empty(a, town(a, 'ember')); expect(calls(a, 60)).toEqual([]);
    const b = still(); b.run(20); empty(b, town(b, 'ember')); expect(calls(b, 20)).toEqual(['l7.early']); b.tick = 20 * MIN; expect(calls(b, 60)).toEqual([]);
  });
  it('the landing: a child behind the wall, Ixa on her way to the tunnel, the creature beside Mira; a game saved before all that keeps its peace', () => {
    const sim = still(); sim.run(10); const ixa = who(sim, 'ixa'), from = dist(ixa.x, ixa.z, sim.def.places.Pixa.x, sim.def.places.Pixa.z); sim.run(180);
    const c = creatureOf(sim, 0), m = who(sim, 'mira'); expect(dist(c.x, c.z, m.x, m.z)).toBeLessThan(8 * M); sim.run(100); expect(dist(who(sim, 'stumbler').x, who(sim, 'stumbler').z, sim.def.places.Pwall.x, sim.def.places.Pwall.z)).toBeLessThan(3 * M);
    sim.run(1200); expect(dist(ixa.x, ixa.z, sim.def.places.Pixa.x, sim.def.places.Pixa.z)).toBeLessThan(from / 2);
    const old = still(); old.run(10); for (const id of ['ashore', 'trip', 'rescue', 'tunnel', 'flank', 'toboats', 'safe']) old.sys.goals.rows[id] = { s: 0, at: 0, w: [], n: [] };
    for (const p of [...old.all('person')]) if (p.extra) old.remove(p); old.tick = 5 * MIN; old.run(600); expect(who(old, 'stumbler')).toBeUndefined();
  });
  it('the feint is told only when there is one', () => {
    const hear = (quiet) => { const sim = still(); sim.gods[1].quiet = 0; jump(sim, 26); sim.gods[1].quiet = quiet; return says(sim, 90 + MIN); };
    expect(hear(0)).toContain('l7.e4'); expect(hear(40 * MIN)).not.toContain('l7.e4');
  });
  it('with Ember won nobody asks for its walls or its night shift any more', () => {
    const sim = still(); jump(sim, 9); empty(sim, town(sim, 'ember')); sim.run(20);
    const v = sim.def.places.Pvent5; for (const r of [...sim.all('rock')]) if (dist(r.x, r.z, v.x, v.z) < 6 * M) sim.remove(r);
    expect(done(sim, 'q1')).toBe(undefined); const { alignment } = sim.gods[0];
    jump(sim, 16); expect(sim.sys.goals.rows.q2.s).toBe(0); expect(relic(sim, 'pillows')).toBeUndefined(); expect(sim.gods[0].alignment).toBe(alignment);
    for (const p of ['Pvent1', 'Pvent2', 'Pvent3', 'Pvent4', 'Pvent5']) plantRock(sim, sim.def.places[p].x, sim.def.places[p].z); expect(done(sim, 'q1')).toBe('g');
  });
  it('the wolf brings two strayed sheep, and only then the soldier says so; Pok stands beside his pot', () => {
    const sim = still(); jump(sim, 36); const strays = () => [...sim.all('animal')].filter((a) => sim.sys.goals.tags[a.id]?.startsWith('stray'));
    expect(strays()).toHaveLength(2); expect([...sim.all('person')].some((p) => p.named === 'pok')).toBe(true);
    const heard = says(sim, 2400).filter((l) => /joke1|wolf/.test(l)); expect(heard).toEqual(['l7.joke1', 'l7.wolf', 'l7.wolf2']);
    const { Pherd } = sim.def.places; for (const a of strays()) expect(a.home).toEqual([Pherd.x, Pherd.z]);
  });

  it('every wave comes in full strength, but no larger than the town can stand, and nobody of Slag is missing for it', () => {
    const sim = land(), waves = [];
    for (let i = 0; i < 19 * MIN; i++) {
      sim.step();
      for (const r of sim.sys.rival.raids) if (r.units.length && !waves.some((o) => o.r === r)) waves.push({ r, men: menOf(sim, sim.get(r.units[0])).length, folk: [...sim.all('person')].filter((p) => p.town === town(sim, 'home').id).length, at: Math.trunc(sim.tick / MIN), arm: r.arm });
    }
    const swords = waves.filter((o) => o.arm === 'sword');
    expect(swords.map((o) => o.at)).toEqual([2, 6, 10, 14, 18]);
    for (const o of swords) { expect(o.men).toBe(o.r.n); expect(o.men).toBeGreaterThanOrEqual(WAVES.least); expect(o.men).toBeLessThanOrEqual(Math.max(WAVES.least, o.folk * WAVES.share / 1000)); }
    expect(waves.some((o) => o.arm === 'catapult')).toBe(true);
  }, 180000);

  // 80 minutes on the page, ±30 %
  it('the evil test player finds the evil answer to every side quest', () => {
    const p = playLand7({ evil: true, calm: true, limit: 32 * MIN });
    expect(p.rejects).toEqual({});
    expect(Object.fromEntries(p.done.map(([, id, way]) => [id, way]))).toMatchObject({ q1: 'b', q2: 'n', q5: 'b' });
    expect(p.sim.gods[0].alignment).toBeLessThan(-350);
  }, 180000);
  // To the end it takes some minutes of computing: node scripts/play/land7.js
  it('a decent good player holds out against the waves and has Slag on the move', () => {
    const p = playLand7({ limit: 42 * MIN }), { sim } = p;
    expect(p.rejects).toEqual({});
    expect(Object.fromEntries(p.done.map(([, id, way]) => [id, way]))).toMatchObject({ q1: 'g', q2: 'n', q3: 'g', q4: 'g' });
    expect(claimOf(sim, town(sim, 'slag'), 0).ratio).toBeGreaterThan(1000);
    expect(heads(sim, town(sim, 'slag'))).toBeLessThan((TOWNS.slag.people + TOWNS.slag.guard) * 0.95);
    expect(p.town.mood).toBeGreaterThan(50);
  }, 180000);

  it('the first wave comes from the camp and turns back after one house', () => {
    const sim = land(), men = () => [...platoonsOf(sim, 1)].filter((q) => q.x < 230 * M).length;
    let near = 0, warned = 0;
    for (let i = 0; i < 6 * MIN; i++) { sim.step(); near = Math.max(near, men()); for (const e of sim.events) if (e.type === 'warning' && e.god === 0 && e.by === 1) warned++; }
    expect(warned).toBeGreaterThanOrEqual(1);
    expect(near).toBeGreaterThanOrEqual(1);
    expect(town(sim, 'home').god).toBe(0);
  });

  // 80 minutes on the page, ±30 %; other seeds and the good way to the end: node scripts/play/land7.js [evil] [seed]
  // It scatters: three games, all of them won, and the middle one has to fit
  it('the evil test player holds out against the real waves and conquers Slag and Ember within the time of the page', () => {
    const ticks = [1, 2, 3].map((seed) => {
      const p = playLand7({ evil: true, seed, limit: 104 * MIN });
      expect(p.rejects).toEqual({});
      expect(resultOf(p.sim)).toBe('won');
      return p.sim.tick;
    }).sort((a, b) => a - b);
    expect(ticks[1]).toBeGreaterThan(56 * MIN);
  }, 720000);
});

it('somebody of the story still comes when the last town of the player has just fallen', () => {
  const sim = new Sim({ land: 'black', seed: 1, options: { story: 1 } }); sim.step();
  for (const t of sim.all('town')) if (t.god === 0) t.god = 1;
  const p = addFigure(sim, 'somebody', { x: 200 * M, z: 200 * M }); expect([p.town, p.named]).toEqual([0, 'somebody']);
});
