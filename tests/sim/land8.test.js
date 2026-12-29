// Land 8: Lindra. Table, start, help from earlier lands, side quests in both ways, the closing scene with its three endings.
import { townTaken } from '../../src/sim/systems/convert.js';
import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { LINES } from '../../src/sim/data/lines.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { HELP, TOWNS, WAVES } from '../../src/sim/data/lands/lindra.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { reachable } from '../../src/sim/nav.js';
import { stanceOf } from '../../src/sim/relations.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { menOf, platoonsOf } from '../../src/sim/systems/army.js';
import { dissolve } from '../../src/sim/systems/army/muster.js';
import { lavaOf } from '../../src/sim/systems/ash.js';
import { questsOf, resultOf } from '../../src/sim/systems/goals.js';
import { checkTable, unspoken } from '../../src/sim/systems/goals/check.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { damage } from '../../src/sim/systems/build.js';
import { addRelic } from '../../src/sim/systems/relics.js';
import { YEAR } from '../../src/sim/data/people.js';
import { addBuilding, ageOf } from '../../src/sim/town.js';
import { nearEnd } from '../../src/game/finale.js';
import { lay, playLand8 } from '../../scripts/play/land8.js';
import { Player } from '../../scripts/play/player.js';

const MIN = 600, NAMES = ['gate', 'ash', 'forge'];
const land = (from = {}, seed = 1) => new Sim({ land: 'lindra', seed, options: { story: 1, from: { land: 'black', ...from } } });
/** No quest begins during an attack, and a jump of the clock calls them all at once: here Tezca keeps still */
const still = () => { const sim = land(); sim.gods[1].quiet = 90 * MIN; return sim; };
const town = (sim, n) => [...sim.all('town')].find((t) => t.name === n), P = (sim, n) => sim.def.places[n];
const relic = (sim, k) => [...sim.all('relic')].find((r) => r.relic === k), who = (sim, k) => [...sim.all('person')].find((r) => r.named === k);
const heads = (sim, t) => [...sim.all('person')].filter((p) => p.town === t.id && !p.named).length;
const jump = (sim, min) => { for (const m of [12, 35]) if (m < min && sim.tick < m * MIN) { sim.tick = m * MIN; sim.run(30); } sim.tick = Math.max(sim.tick, min * MIN); sim.run(30); };
/** Collects what a kind of event brings until something comes, or for some ticks */
const hear = (sim, ticks, type) => { const out = []; for (let i = 0; i < ticks; i++) { sim.step(); for (const e of sim.events) if (e.type === type) out.push(e); } return out; };
const says = (sim, ticks) => hear(sim, ticks, 'say').map((e) => e.line);
const done = (sim, id) => { for (let i = 0; i < 400; i++) { sim.step(); const e = sim.events.find((o) => o.type === 'questDone' && o.id === id); if (e) return e.way; } return ''; };
const empty = (sim, n) => { const t = town(sim, n); for (const q of [...platoonsOf(sim, 1)]) if (q.town === t.id) dissolve(sim, q, 'test'); for (const p of [...sim.all('person')]) if (p.town === t.id && !p.named) sim.remove(p); };

describe('land 8', () => {
  it('the table is sound and every line is spoken', () => {
    const sim = land();
    expect(checkTable(sim)).toEqual([]);
    expect(unspoken(sim.def, LINES).filter((l) => !l.endsWith('.name'))).toEqual([]);
  });

  it('a barrier with two gaps, a capital behind walls', () => {
    const sim = land(), home = town(sim, 'home'), t = sim.terrain;
    for (const n of NAMES) {
      const o = town(sim, n);
      expect(o).toMatchObject({ god: 1, threshold: TOWNS[n].threshold });
      expect(heads(sim, o)).toBe(TOWNS[n].people + TOWNS[n].guard);
      expect(reachable(sim, home.x, home.z + 9 * M, o.x, o.z + 9 * M), n).toBe(true);
    }
    // The rock cannot be crossed on either side of Sootgate
    for (const x of [150, 380]) expect(Math.max(...Array.from({ length: 30 }, (_, i) => t.slopeAt(x * M, (270 + i * 2) * M)))).toBeGreaterThan(1000);
    expect(t.heightAt(town(sim, 'forge').x, town(sim, 'forge').z)).toBeGreaterThan(t.heightAt(home.x, home.z) + 8 * M);
    for (const b of sim.all('building')) expect(t.heightAt(b.x, b.z)).toBeGreaterThan(800);
    const ore = [...sim.all('rock')].reduce((n, r) => n + r.ore, 0);
    expect(ore).toBeGreaterThan(26000); expect(ore).toBeLessThan(36000);
  });

  it('everybody gets help of equal size, as his story was', () => {
    const count = (flags) => { const sim = land({ flags }), t = town(sim, 'home'); return { people: heads(sim, t), troops: platoonsOf(sim, 0).map((q) => [q.arm, menOf(sim, q).length, q.level]) }; };
    const none = count({}), friend = count({ friend: 1, petal: 1 }), vassal = count({ vassal: 1 });
    expect(none.troops).toContainEqual(['bow', HELP.archers, 1]);
    expect(friend.people).toBe(none.people - HELP.archers + HELP.settlers);
    expect(friend.troops).toHaveLength(2);
    expect(vassal.troops).toContainEqual(['sword', HELP.swords, HELP.level]);
  });
  it('Ioshi doubles the decoration for twenty minutes', () => {
    const sim = land({ flags: { petal: 1 } }), well = addBuilding(sim, town(sim, 'home'), 'well', P(sim, 'town').x + 12 * M, P(sim, 'town').z + 14 * M);
    sim.run(20);
    const plain = well.place > BUILDINGS.well.impress ? well.place - BUILDINGS.well.impress : well.place;
    sim.run(200);
    expect(well.place).toBe(plain + BUILDINGS.well.impress);
    sim.tick = HELP.petal; sim.run(200);
    expect(well.place).toBe(plain);
  });

  it('nobody dies of hunger, the same after loading', () => {
    const a = land({ flags: { friend: 1, petal: 1 } }, 2);
    a.run(2500);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
    let died = 0;
    for (let i = 0; i < 2500; i++) { a.step(); b.step(); for (const e of a.events) if (e.type === 'died' && e.cause === 'hunger') died++; }
    expect(b.hash()).toBe(a.hash());
    expect(died).toBe(0);
  });

  describe('side quests', () => {
    it('q1: without the six boulders the market is free, and Oda and Mira sit down beside the slab for a moment', () => {
      const sim = still(); sim.run(12 * MIN + 30); const near = (k, n) => Math.hypot(who(sim, k).x - P(sim, n).x, who(sim, k).z - P(sim, n).z) < 6 * M;
      expect(near('oda', 'Pslab')).toBe(true); expect(near('mira', 'Pstep')).toBe(true);
      const boulders = [...sim.all('rock')].filter((r) => r.named); expect(boulders).toHaveLength(6);
      // Carried to the altar they are out of the way as well, and it says nothing else
      const altar = [...sim.all('building')].find((b) => b.type === 'altar' && b.town === town(sim, 'home').id), was = altar.place, { alignment } = sim.gods[0];
      boulders.forEach((r, i) => sim.move(r, altar.x + (i - 2) * 2 * M, altar.z - 9 * M)); expect(done(sim, 'q1')).toBe('g'); sim.run(15);
      expect(sim.gods[0].alignment - alignment).toBeGreaterThanOrEqual(45); expect(altar.place).toBe(was); expect(who(sim, 'oda').anim).toBe('sit');
      sim.run(500); for (const k of ['oda', 'mira']) { expect(who(sim, k).town, k).toBe(town(sim, 'home').id); expect(who(sim, k).stay, k).toBeUndefined(); }
    });
    it('q2: a hand on the stone lets Tezca sleep, pulling it out turns the mountain', () => {
      const good = land(); jump(good, 13); empty(good, 'gate');
      expect(says(good, 60)).toEqual(expect.arrayContaining(['l8.e6', 'l8.q2.ask']));
      const p = new Player(good), stone = relic(good, 'keystone'), { x, z } = P(good, 'Pkey');
      expect(p.grab(stone)).toBe(true);
      p.hand(x, z);
      expect(done(good, 'q2')).toBe('g');
      good.run(2);
      expect(stanceOf(good, 1, 0)).toBe('truce');
      // As long as he can rest the mountain is quiet, then it shakes again, and nobody has to ask how long he can take it
      p.put(x, z); empty(good, 'ash'); expect(hear(good, 4 * MIN, 'quake')).toEqual([]); const later = []; for (let i = 0; i < 7 * MIN; i++) { good.step(); for (const e of good.events) if (e.type === 'quake' || e.line === 'l8.e5') later.push(e.type); }
      expect(later.length).toBeGreaterThanOrEqual(1); expect(later).not.toContain('say');
      const evil = land(); jump(evil, 13); empty(evil, 'gate'); evil.run(60);
      const walls = () => [...evil.all('building')].filter((b) => b.type === 'strongWall').reduce((n, b) => n + b.hp, 0), before = walls();
      evil.move(relic(evil, 'keystone'), x, z + 25 * M);
      expect(done(evil, 'q2')).toBe('b');
      evil.run(5);
      expect(lavaOf(evil).map((f) => f.lane)).toEqual(['forge']);
      expect(walls()).toBeLessThan(before * 0.55);
      evil.run(1000);
      expect(relic(evil, 'keystone')).toMatchObject({ x, z });
    });
    it('q2: outwards the stone is a weapon only as long as the gate of Highforge stands', () => {
      const sim = still(); jump(sim, 13); empty(sim, 'gate'); sim.run(60); const q2 = () => questsOf(sim).find((q) => q.id === 'q2').shut; expect(q2()).toEqual([]);
      for (const b of [...sim.all('building')]) if (b.type === 'gate' && b.town === town(sim, 'forge').id) sim.remove(b);
      sim.run(5); expect(q2()).toEqual(['b']); const { x, z } = P(sim, 'Pkey'); sim.move(relic(sim, 'keystone'), x, z + 25 * M); expect(done(sim, 'q2')).toBe('');
    });
    it('q3: ladder and Teo come to Oda, or she comes to them; before the wall the ladder is only a ladder', () => {
      for (const home of [true, false]) {
        const sim = still(); jump(sim, 35); const o = who(sim, 'oda'), l = P(sim, 'Pladder');
        if (home) { sim.move(relic(sim, 'ladder'), o.x + 4 * M, o.z); expect(done(sim, 'q3')).toBe(''); sim.move(relic(sim, 'ladder'), o.x + 4 * M, o.z); sim.move(who(sim, 'teo'), o.x, o.z + 4 * M); } else sim.move(o, l.x + 3 * M, l.z);
        const lines = says(sim, 40).filter((x) => /q3\.g|teo|rung/.test(x)); expect(lines).toEqual(['l8.q3.g', 'l8.teo', 'l8.rung1', 'l8.rung2', 'l8.rung3']);
      }
      const sim = still(); jump(sim, 35); const f = P(sim, 'forge'), walls = () => [...sim.all('building')].filter((b) => b.type === 'strongWall').length, n = walls();
      sim.move(relic(sim, 'ladder'), f.x - 30 * M, f.z + 38 * M); expect(done(sim, 'q3')).toBe(''); expect(walls()).toBe(n);
    });
    it('q4: another family lives there; a home next door is what is left, and Flaum shows the plot', () => {
      const sim = still(); jump(sim, 13); empty(sim, 'ash');
      expect(says(sim, 60).filter((l) => /q4|door/.test(l))).toEqual(['l8.q4.ask', 'l8.door1', 'l8.door2', 'l8.door3', 'l8.q4.f']);
      const { x, z } = P(sim, 'Phouse'); expect(inInfluence(sim, 0, x, z)).toBe(true); expect(who(sim, 'oda').z).toBeLessThan(260 * M);
      for (let i = 0; i < 2; i++) addBuilding(sim, town(sim, 'home'), 'column', x + (i * 6 - 6) * M, z + 9 * M); expect(done(sim, 'q4')).toBe('');
      addBuilding(sim, town(sim, 'home'), 'villa', x - 6 * M, z + 22 * M); expect(done(sim, 'q4')).toBe('g');
    });
    describe('q5: the scribe at the altar', () => {
      const open = () => { const sim = still(); sim.run(20); expect(relic(sim, 'desk')).toBeUndefined(); empty(sim, 'gate'); sim.run(160); expect(sim.sys.goals.rows.q5.s).toBe(1); return sim; };
      const lift = (sim) => { const p = new Player(sim); expect(p.grab(relic(sim, 'casket'))).toBe(true); return p; };
      const last = (sim) => { const y = (k) => who(sim, k).z, all = ['barrowWoman', 'trader', 'asker1', 'asker2', 'asker3']; return all.sort((a, b) => y(b) - y(a))[0]; };
      it('left alone he reads the tablets as they lie there, and nothing is said about the player', () => {
        const sim = open(), { alignment, tribute } = sim.gods[0], order = [], at = P(sim, 'Pserve');
        for (let i = 0; i < 6000 && sim.sys.goals.rows.q5.s === 1; i++) { sim.step(); for (const k of ['barrowWoman', 'trader', 'asker1', 'asker2', 'asker3']) if (!order.includes(k) && Math.hypot(who(sim, k).x - at.x, who(sim, k).z - at.z) < 2 * M) order.push(k); }
        expect(order.slice(0, 4)).toEqual(['barrowWoman', 'trader', 'asker1', 'asker2']); expect(sim.sys.goals.rows.q5).toMatchObject({ s: 3 }); expect(sim.gods[0].flags?.kasse).toBeUndefined(); expect(relic(sim, 'casket').moored).toBe(1);
        expect(Math.abs(sim.gods[0].alignment - alignment)).toBeLessThan(30); expect(sim.gods[0].tribute - tribute).toBeLessThan(20000);
      }, 60000);
      it('as long as the casket is in the hand she stands at the end of the line; put down somewhere else everything is as before', () => {
        const sim = open(), p = lift(sim), c = P(sim, 'Pcasket'); p.wait(110); expect(last(sim)).toBe('barrowWoman');
        p.put(c.x + 6 * M, c.z); p.wait(130); expect(last(sim)).toBe('asker3'); expect(sim.sys.goals.rows.q5.s).toBe(1); expect(sim.gods[0].flags?.kasse).toBeUndefined();
      });
      it('on his bench it makes a queue for money: three groups pay, the others go home, she with her barrow, which tips over once', () => {
        const sim = open(), { alignment } = sim.gods[0], p = lift(sim), d = P(sim, 'Pdesk'); let tipped = 0, seen = 0; const lines = [];
        p.onStep = (s) => { for (const e of s.events) if (e.type === 'say') lines.push(e.line); const now = relic(s, 'barrow').stage ? 1 : 0; if (now && !seen) tipped++; seen = now; };
        p.put(d.x, d.z); const before = sim.gods[0].tribute; p.wait(900);
        expect(lines.filter((l) => /q5|next|dismissed/.test(l))).toEqual(['l8.q5.b', 'l8.next', 'l8.dismissed']); expect(sim.gods[0].flags.kasse).toBe(1); expect(sim.gods[0].alignment - alignment).toBeLessThanOrEqual(-90);
        expect(sim.gods[0].tribute - before).toBeGreaterThanOrEqual(6000); expect(tipped).toBe(1); expect(relic(sim, 'casket').moored).toBe(1); expect(who(sim, 'barrowWoman').z).toBeGreaterThan(P(sim, 'Pwait4').z);
      });
      it('nobody sits there before a town is won, and not once the door is open', () => {
        const sim = open(); empty(sim, 'ash'); empty(sim, 'forge'); sim.run(30); expect(sim.sys.goals.rows.q5.s).toBe(3); expect(questsOf(sim).some((q) => q.id === 'q5')).toBe(false);
      });
    });
    it('q4 can always be solved: a home that stands there already counts, and a smashed outpost comes back', () => {
      const early = still(), at = P(early, 'Phouse'); jump(early, 13);
      addBuilding(early, town(early, 'home'), 'villa', at.x - 6 * M, at.z + 22 * M);
      empty(early, 'ash');
      expect(done(early, 'q4')).toBe('g');
      const sim = still(); jump(sim, 13); empty(sim, 'ash'); sim.run(60);
      const store = () => sim.near(at.x, at.z, 30 * M, 'building').find((b) => b.type === 'storehouse');
      for (const b of sim.near(at.x, at.z, 34 * M, 'building')) damage(sim, b, b.hp);
      sim.run(5);
      expect(inInfluence(sim, 0, at.x, at.z)).toBe(false);
      sim.run(700);
      expect(store()).toBeTruthy();
      expect(inInfluence(sim, 0, at.x, at.z)).toBe(true);
      const { id } = store(); sim.run(700);
      expect(store().id).toBe(id);
    });
    it('Tezca offers the south and keeps his word when the army rests', () => {
      const sim = land(); sim.run(20); sim.tick = 30 * MIN;
      expect(says(sim, 30)).toContain('l8.e3');
      const s = hear(sim, 900, 'stance');
      expect(s[0]).toMatchObject({ is: 'truce' });
      expect(s[0].until - sim.tick).toBeGreaterThan(4 * MIN);
      // Whoever attacks ends it himself, and there is no second one
      const f = P(sim, 'forge'); cast(sim, 0, 'meteor', { x: f.x, y: sim.terrain.heightAt(f.x, f.z), z: f.z, mode: 'throw' }); const after = hear(sim, 60, 'stance'); expect(after[0]).toMatchObject({ is: 'war' }); expect(hear(sim, 1500, 'stance')).toEqual([]);
    });
    it('three bolts, one for each town, and first of all Oda and Tezca talk about them; the letter comes afterwards', () => {
      const sim = land({ flags: { letterSafe: 1 } }); expect(says(sim, 90).filter((l) => /e1|bolts|towns|letter/.test(l))).toEqual(['l8.e1', 'l8.bolts', 'l8.towns', 'l8.letter', 'l8.letter2', 'l8.letter3']);
    });
    it('jokes need their history', () => {
      const sim = land({ flags: { grit: 1, vassal: 1 } });
      sim.tick = 4 * MIN;
      expect(says(sim, 1300)).toEqual(expect.arrayContaining(['l8.joke1', 'l8.joke2']));
    });
  });

  it('a suburb taken by the sword breaks the pride of Highforge once both are lost to him, beauty alone does not', () => {
    for (const [sword, share] of [[true, 70], [false, 100]]) {
      const sim = land(); jump(sim, 16);
      const forge = town(sim, 'forge'), was = forge.threshold;
      sim.tick = 45 * MIN; sim.run(30);
      empty(sim, 'ash');
      if (sword) townTaken(sim, town(sim, 'gate'), 0);
      sim.run(30);
      if (!sword) empty(sim, 'gate');
      sim.run(30);
      expect(forge.threshold).toBe(Math.trunc((was * share) / 100));
    }
  });
  it('after two lost towns the attacks come from Highforge, and the mountain shakes', () => {
    const sim = land(); jump(sim, 16);
    empty(sim, 'gate'); empty(sim, 'ash');
    // Not with the victory itself, only when it shakes the next time
    expect(says(sim, 60)).not.toContain('l8.e5');
    expect(says(sim, 300)).toContain('l8.e5');
    const waves = sim.sys.goals.own.waves ?? 0;
    expect(hear(sim, 3000, 'quake').length).toBeGreaterThanOrEqual(1);
    sim.tick = 24 * MIN; sim.run(30);
    expect(sim.sys.goals.own.waves).toBe(waves + 1);
    const forge = [...sim.all('town')].find((t) => t.name === 'forge'), raid = sim.sys.rival.raids.at(-1), men = [...sim.all('person')].filter((p) => p.platoon === raid.units[0]).length;
    expect(raid).toMatchObject({ town: forge.id, take: 0, bring: 1 });
    // Never more than the town can stand
    const home = [...sim.all('town')].find((t) => t.name === 'home');
    expect(men).toBeGreaterThanOrEqual(WAVES.least);
    expect(men).toBeLessThanOrEqual(Math.max(WAVES.least, [...sim.all('person')].filter((p) => p.town === home.id).length * WAVES.share / 1000));
  });

  it.each([['g', 700], ['b', -700], ['n', 0]])('ending %s: the table is put beside Tezca and the game goes on in peace', (side, alignment) => {
    const sim = land({ alignment, flags: side === 'g' ? { friend: 1 } : {} }), p = new Player(sim), before = sim.gods[0].tribute;
    sim.run(20);
    sim.gods[0].alignment = alignment;
    for (const n of NAMES) empty(sim, n);
    const room = says(sim, 60);
    expect(resultOf(sim)).toBe('won');
    // Up on the mountain nobody talks about the towns any more, but all of them pay
    expect(room.filter((l) => l.startsWith('l8.e'))).toEqual([]);
    expect(room).toEqual(expect.arrayContaining(['end.0k', 'end.0l', 'end.0a', 'end.0b', 'end.0c', 'end.0d', 'end.0e', 'end.0f', 'end.0g', 'end.0h']));
    expect(sim.gods[0].tribute - before).toBeGreaterThanOrEqual(GOALS.won.lindra + 450000);
    // Whoever loads a game now still finds what is left to do
    expect(questsOf(sim).find((q) => q.id === 'last')).toMatchObject({ kind: 'gold', state: 'active', x: 372000, z: 148000 });
    // Nothing hurries; after a minute somebody looks at the table
    expect(hear(sim, 640, 'look').length).toBeGreaterThanOrEqual(1);
    expect(sim.sys.goals.ending).toBeFalsy();
    const events = [];
    p.onStep = (s) => { for (const e of s.events) if (e.type === 'ending' || (e.type === 'say' && e.scene)) events.push(e); };
    lay(p);
    expect(events.find((e) => e.type === 'ending')).toMatchObject({ ending: side });
    const lines = events.filter((e) => e.type === 'say').map((e) => e.line);
    for (let i = 1; i <= 9; i++) expect(lines).toContain(`end.${side}${i}`);
    if (side === 'n') expect(lines.slice(2, 6)).toEqual(['end.n3', 'end.n10', 'end.n11', 'end.n4']);
    expect(lines).toContain(`after.${side}`);
    expect(stanceOf(sim, 0, 1)).toBe(side === 'b' ? 'vassal' : 'friend');
    expect(platoonsOf(sim, 1)).toEqual([]);
    const again = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    sim.run(1500); again.run(1500);
    expect(again.hash()).toBe(sim.hash());
    expect(heads(sim, town(sim, 'home'))).toBeGreaterThan(20);
  });

  describe('the room on the mountain', () => {
    const up = (o = {}) => { const sim = land(o); sim.run(20); for (const n of NAMES) empty(sim, n); sim.run(60); return sim; };
    const again = (sim, change = (_) => {}) => { const o = JSON.parse(JSON.stringify(saveGame(sim))); change(o); return loadGame(o); };
    const ended = (sim) => sim.sys.goals.ending;
    /** The hand takes the table, goes there and opens. fast: it throws */
    const carry = (sim, x, z) => { const p = new Player(sim); expect(p.grab(relic(sim, 'table'))).toBe(true); p.wait(10); p.put(x, z); p.wait(20); };

    it('opens after the third town, in whatever order they were won, and none of them is paid twice', () => {
      const paid = new Set();
      for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
        const sim = still(), before = sim.gods[0].tribute; sim.run(20);
        const heard = [];
        for (const i of order) { expect(sim.sys.goals.rows.room.s).toBe(0); empty(sim, NAMES[i]); heard.push(...says(sim, 60)); }
        paid.add(sim.gods[0].tribute - before);
        // What is said about a town, only as long as there is another one
        const at = (n) => order.indexOf(NAMES.indexOf(n));
        expect(heard.includes('l8.e6'), `${order}`).toBe(at('gate') < 2); expect(heard.includes('l8.e7')).toBe(at('forge') < 2);
        expect(heard.includes('l8.q2.ask')).toBe(at('gate') < 2);
        expect(heard.at(-1)).toMatch(/^end\.0/);
        const { Pentry8, Pkey } = sim.def.places;
        expect(relic(sim, 'table')).toMatchObject({ x: Pentry8.x, z: Pentry8.z }); expect(relic(sim, 'keystone')).toMatchObject({ x: Pkey.x, z: Pkey.z });
        expect([...sim.all('relic')].filter((r) => r.relic === 'table')).toHaveLength(1); expect(relic(sim, 'spoon')).toBeUndefined();
      }
      expect(paid.size).toBe(1); expect([...paid][0]).toBeGreaterThanOrEqual(GOALS.won.lindra + 450000); expect([...paid][0]).toBeLessThan(GOALS.won.lindra + 600000);
    });
    it('how the player has lived is written down when the door opens, whichever town was the last, and what the hand does on the way to the stone changes nothing', () => {
      for (const lastOne of NAMES) for (const [points, side] of [[-360, 'b'], [-350, 'b'], [-340, 'n'], [340, 'n'], [350, 'g'], [360, 'g']]) {
        const sim = still(); sim.run(20); for (const n of NAMES) if (n !== lastOne) empty(sim, n); sim.run(20);
        sim.gods[0].alignment = points; empty(sim, lastOne); sim.run(10); const { nature } = sim.sys.goals.own; expect(Math.abs(nature - points), `${lastOne} ${points}`).toBeLessThan(5);
        if (nature === points) { sim.gods[0].alignment = -points; expect(nearEnd(sim, 0)).toBe(side); const b = again(sim); lay(new Player(b)); expect(ended(b), `${lastOne} ${points}`).toBe(side); }
      }
    }, 240000);
    it('there is room on the threshold and on the spot, and the hand gets everywhere between them', () => {
      const sim = up(), { Pentry8: a, Ptable8: b } = sim.def.places;
      for (const p of [a, b]) { expect(sim.terrain.slopeAt(p.x, p.z)).toBeLessThan(120); expect(sim.near(p.x, p.z, 3 * M, 'building')).toEqual([]); }
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(6 * M);
    });
    it('a stone that is still out there comes back at once, the lava dries up and nothing counts twice', () => {
      const sim = still(); jump(sim, 13); empty(sim, 'gate'); sim.run(60);
      const { x, z } = P(sim, 'Pkey'), p = new Player(sim);
      sim.move(relic(sim, 'keystone'), x, z + 25 * M); expect(done(sim, 'q2')).toBe('b'); sim.run(20);
      expect(lavaOf(sim)).toHaveLength(1);
      const was = sim.gods[0].alignment;
      p.grab(relic(sim, 'keystone')); empty(sim, 'ash'); empty(sim, 'forge'); sim.run(10);
      expect(relic(sim, 'keystone')).toMatchObject({ x, z }); expect(relic(sim, 'keystone').heldBy).toBeUndefined(); expect(sim.gods[0].hand.holds).toBeFalsy();
      expect(lavaOf(sim)).toEqual([]);
      sim.move(relic(sim, 'keystone'), x, z + 25 * M); sim.run(1200);
      expect(sim.gods[0].alignment).toBe(was); expect(lavaOf(sim)).toEqual([]);
    });
    it('only putting down the table itself on the spot is the end', () => {
      const sim = up(), { Pentry8: a, Ptable8: b } = sim.def.places, p = new Player(sim);
      // Carried across it, put down at the entrance, thrown, another thing put down there
      p.grab(relic(sim, 'table')); p.hand(b.x, b.z); p.wait(20); p.put(a.x, a.z); p.wait(20); expect(ended(sim)).toBe('');
      const stone = relic(sim, 'keystone'); p.grab(stone); p.put(b.x, b.z); p.wait(20); expect(ended(sim)).toBe('');
      carry(sim, b.x - 4 * M, b.z); expect(ended(sim)).toBe('');
      carry(sim, b.x - 2 * M, b.z + M); expect(ended(sim)).toBe('n');
      const { ending } = sim.sys.goals; carry(sim, a.x, a.z); carry(sim, b.x, b.z); expect(sim.sys.goals.ending).toBe(ending);
    });
    it('the sea brings the table back to where it was put down last', () => {
      const sim = up(), { Pentry8: a } = sim.def.places; carry(sim, a.x + 3 * M, a.z - 2 * M);
      const t = relic(sim, 'table'), at = { x: t.x, z: t.z }; sim.run(15);
      sim.move(t, 500 * M, 500 * M); expect(sim.terrain.isWater(t.x, t.z)).toBe(true);
      sim.run(1200); expect(relic(sim, 'table')).toMatchObject(at); expect(ended(sim)).toBe('');
    });
    it('saved with the table in the hand: it is still there, and one step ends the story, once', () => {
      const sim = up(), { Ptable8: b } = sim.def.places, p = new Player(sim); p.grab(relic(sim, 'table')); p.hand(b.x, b.z); p.wait(5);
      const b2 = again(sim); expect(b2.gods[0].hand.holds).toBe(relic(b2, 'table').id);
      const q = new Player(b2), lines = []; q.onStep = (s) => { for (const e of s.events) if (e.type === 'ending') lines.push(e.ending); };
      q.put(b.x, b.z); q.wait(40); expect(lines).toEqual(['n']);
      const b3 = again(b2); expect(hear(b3, 200, 'ending')).toEqual([]);
    });
    it('a game from the time of the spoon: it is gone, the table stands on the threshold, and an ending that was told stays told', () => {
      // As it was saved: both things on the spot, the old rows
      const old = (o, last) => {
        const { rows } = o.state.sys.goals; for (const k of ['first', 'second', 'gate_won', 'forge_won', 'shook', 'table', 'teo']) delete rows[k];
        Object.assign(rows, { e2: { ...rows.e2, s: 2, w: [] }, e5: { ...rows.e5, s: 2 }, e6: { ...rows.e6, s: 2 }, e7: { ...rows.e7, s: 2 }, last: { ...rows.last, s: last } });
      };
      const sim = up(), { Pentry8: a, Ptable8: b } = sim.def.places;
      sim.move(relic(sim, 'table'), b.x, b.z); addRelic(sim, 'spoon', b.x + M, b.z + M);
      const open = again(sim, (o) => old(o, 1)), before = open.gods[0].tribute;
      open.run(30);
      expect(relic(open, 'spoon')).toBeUndefined(); expect(relic(open, 'table')).toMatchObject({ x: a.x, z: a.z }); expect(open.gods[0].tribute).toBe(before);
      const p = new Player(open); p.grab(relic(open, 'table')); p.put(a.x + 2 * M, a.z); p.wait(40); expect(relic(open, 'table').x).toBe(a.x + 2 * M);
      expect(says(open, 6500).filter((l) => /^(end|l8\.e)/.test(l))).toEqual([]);
      lay(p); expect(ended(open)).toBe('n');
      const told = again(sim, (o) => { old(o, 2); o.state.sys.goals.ending = 'g'; }); told.run(60);
      expect(relic(told, 'table')).toMatchObject({ x: b.x, z: b.z }); expect(ended(told)).toBe('g');
    });
    it('without friendship Hromm takes his time, whether he is a vassal or nobody', () => {
      for (const [flags, line] of [[{ friend: 1 }, 'end.g4'], [{ vassal: 1 }, 'end.g4v'], [{}, 'end.g4v']]) {
        const sim = up({ flags }), p = new Player(sim), heard = []; sim.sys.goals.own.nature = 700;
        p.onStep = (s) => { for (const e of s.events) if (e.type === 'say') heard.push(e.line); };
        lay(p); expect(heard.filter((l) => l.startsWith('end.g4'))).toEqual([line]); expect(heard.filter((l) => l.startsWith('end.g'))).toHaveLength(9);
      }
    });
  });
  it('whatever somebody did in the earlier lands: guests come only with their history, and the end is told the same', () => {
    for (const flags of [{}, { grit: 1 }, { petal: 1 }, { friend: 1 }, { vassal: 1 }, { letterSafe: 1 }, { grit: 1, petal: 1, friend: 1, letterSafe: 1 }]) {
      const sim = land({ flags }), heard = []; sim.gods[1].quiet = 90 * MIN; sim.run(20); sim.tick = 4 * MIN; heard.push(...says(sim, 1300));
      expect([heard.includes('l8.joke1'), heard.includes('l8.joke2')], JSON.stringify(flags)).toEqual([!!flags.grit, !!(flags.friend || flags.vassal)]);
      for (const n of NAMES) empty(sim, n);
      expect(says(sim, 60).filter((l) => l.startsWith('end.0')).join(' ')).toBe('end.0k end.0l end.0a end.0b end.0c end.0i end.0j end.0d end.0e end.0f end.0g end.0h');
    }
  });
  it('whoever has won Highforge already is not told to break its walls', () => {
    const sim = still(); jump(sim, 13); empty(sim, 'forge'); empty(sim, 'gate'); sim.run(60);
    const { x, z } = P(sim, 'Pkey'); sim.move(relic(sim, 'keystone'), x, z + 25 * M);
    expect(done(sim, 'q2')).toBe('');
    sim.move(relic(sim, 'keystone'), x, z);
    const p = new Player(sim); p.grab(relic(sim, 'keystone')); p.hand(x, z); expect(done(sim, 'q2')).toBe('g');
  });
  it('the last stone in the hand does not free the market yet', () => {
    const sim = still(); jump(sim, 12); const stones = [...sim.all('rock')].filter((r) => r.named);
    stones.slice(1).forEach((r) => sim.move(r, r.x + 40 * M, r.z)); const p = new Player(sim); p.grab(stones[0]); p.wait(60); expect(sim.sys.goals.rows.q1.s).toBe(1);
    p.put(stones[0].x + 40 * M, stones[0].z); expect(done(sim, 'q1') || sim.sys.goals.rows.q1.way).toMatch(/g$/);
  });
  it('Oda is eighty-six wherever she stands, Teo seventy-eight', () => {
    const sim = still(), at = (k) => Math.round(ageOf(sim, who(sim, k)) / YEAR), oda = who(sim, 'oda'); expect(at('oda')).toBe(86); jump(sim, 13); empty(sim, 'ash'); sim.run(60); expect(who(sim, 'oda')).toBe(oda); jump(sim, 35); expect(at('teo')).toBe(78);
  });

  // 100 minutes on the page, ±30 %. The good one to the end: node scripts/play/land8.js, some minutes of computing
  it('the evil test player finds the evil answers and takes Sootgate from Tezca while he keeps still', () => {
    const p = playLand8({ evil: true, calm: true, limit: 44 * MIN }), { sim } = p;
    expect(p.rejects).toEqual({});
    expect(heads(sim, town(sim, 'gate')) === 0 || town(sim, 'gate').god === 0).toBe(true);
    expect(Object.fromEntries(p.done.map(([, id, way]) => [id, way]))).toMatchObject({ q2: 'b', q5: 'b' });
    expect(sim.gods[0].alignment).toBeLessThan(-350);
  }, 180000);
  it('a decent good player has Sootgate on the move by twenty-five minutes, the time of the page', () => {
    const p = playLand8({ limit: 25 * MIN }), { sim } = p;
    expect(p.rejects).toEqual({});
    expect(p.done.map(([, id, way]) => id + way)).toContain('q1g');
    expect(heads(sim, town(sim, 'gate'))).toBeLessThan((TOWNS.gate.people + TOWNS.gate.guard) * 0.9);
    expect(p.town.mood).toBeGreaterThan(50);
  }, 180000);

  // Other seeds and the good way to the end: node scripts/play/land8.js [evil] [seed]
  it('the evil test player holds out against the real attacks and conquers all three towns within the time of the page', () => {
    const p = playLand8({ evil: true, limit: 130 * MIN }), { sim } = p;
    expect(p.rejects).toEqual({});
    expect(resultOf(sim)).toBe('won');
    expect(p.won).toBeGreaterThan(70 * MIN);
    expect(sim.sys.goals.ending).toBe('b');
    expect(Object.fromEntries(p.done.map(([, id, way]) => [id, way]))).toMatchObject({ q2: 'b', q5: 'b' });
  }, 240000);

  it('the swords of the vassal are not shut in and march', () => {
    const sim = land({ flags: { vassal: 1 } }), q = [...platoonsOf(sim, 0)].find((o) => menOf(sim, o).length === HELP.swords), z = P(sim, 'town').z - 60 * M, cmd = { type: 'order', god: 0, target: q.id, x: P(sim, 'town').x, z };
    sim.gods[1].quiet = 90 * MIN;
    expect(sim.check(cmd)).toBe(null);
    sim.command(cmd);
    sim.run(2 * MIN);
    expect(Math.abs(q.z - z)).toBeLessThan(15 * M);
  });
  it('whoever was won stays, and Later keeps to Highforge', () => {
    const sim = still(), t = town(sim, 'gate');
    t.god = 0; t.threshold = 0;
    sim.sys.goals.rows.e6 = { ...sim.sys.goals.rows.e6, s: 2 };
    const c = [...sim.all('creature')].find((o) => o.god === 1);
    c.leash = { target: 0, x: P(sim, 'town').x, z: P(sim, 'town').z, r: 40 * M };
    empty(sim, 'ash');
    sim.run(100);
    expect(t.threshold).toBe(2 * TOWNS.gate.threshold);
    expect([c.leash.x, c.leash.z]).toEqual([P(sim, 'forge').x, P(sim, 'forge').z]);
  });
});
