// The walkthrough of the website against the game: played as it is written, its numbers read from the land, both languages with the same parts.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { playGuide1 } from '../scripts/play/guide1.js';
import { playGuide5 } from '../scripts/play/guide5.js';
import { playGuide6 } from '../scripts/play/guide6.js';
import { playGuide7 } from '../scripts/play/guide7.js';
import { playGuide8 } from '../scripts/play/guide8.js';
import { playGuide4 } from '../scripts/play/guide4.js';
import { playGuide3 } from '../scripts/play/guide3.js';
import { playGuide2 } from '../scripts/play/guide2.js';
import beach from '../site/walkthrough/beach.js';
import lake from '../site/walkthrough/lake.js';
import black from '../site/walkthrough/black.js';
import lindra from '../site/walkthrough/lindra.js';
import cove from '../site/walkthrough/cove.js';
import fjell from '../site/walkthrough/fjell.js';
import blossom from '../site/walkthrough/blossom.js';
import highfjell from '../site/walkthrough/highfjell.js';
import { FACTS, fill } from '../site/walkthrough/facts.js';
import { payments } from '../site/walkthrough/land.js';
import { GOALS } from '../src/sim/data/goals.js';
import { DICTS } from '../src/i18n/index.js';
import { Sim } from '../src/sim/sim.js';
import { wayWon } from '../src/sim/systems/goals.js';

const { de, en } = beach.text, STEPS = ['start', 'good', 'evil'];
/** Every text as [way to it, string] */
const all = (o, at = '') => (typeof o === 'string' ? [[at, o]] : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => all(v, `${at}.${k}`)) : []);
/** What a request of the land pays in its script, once per way */
const rowOf = (land, id) => { const py = readFileSync(new URL(`../src/sim/lands/${land}/mission.py`, import.meta.url), 'utf8'), row = py.slice(py.search(new RegExp(`(step|quest|objective|event)\\("${id}"`))); return row.slice(0, row.slice(1).search(/\n(step|quest|event|objective)\(/) + 1); };
const paidBy = (land, id) => [...rowOf(land, id).matchAll(/give_tribute\((\d+)/g)].map((m) => Number(m[1]));
/** The side quests that can be solved this way */
const solvable = (data, way) => Object.keys(data.pays).filter((k) => /^q\d/.test(k) && (new RegExp(`\\b${way}=way\\(`).test(rowOf(data.land, k)) || rowOf(data.land, k).includes('neutral=True'))); // an opportunity is open to both
/** Distance of a point of the map from a place of the land in metres */
const apart = (data, id, at) => { const p = data.points.find((q) => q.id === id); return Math.hypot(p.x - at.x / 1000, p.z - at.z / 1000); };

for (const data of [beach, cove, fjell, highfjell, blossom, lake, black, lindra]) describe(`walkthrough of ${data.id}`, () => {
  const { de, en } = data.text;
  it('has the same parts, points and pictures in both languages', () => {
    const shape = (t) => all(t).map(([k]) => k).sort();
    expect(shape(de)).toEqual(shape(en));
    const at = (t) => [...STEPS.flatMap((s) => t[s].steps), ...t.quests].map((s) => [s.at, s.pic]);
    expect(at(de)).toEqual(at(en));
    const ns = new Set(data.points.map((p) => p.n));
    for (const [list, pic] of at(de)) { for (const n of list ?? []) expect(ns.has(n)).toBe(true); if (pic) expect(de.pics[pic]).toHaveLength(2); }
    for (const p of data.points) expect(de.map[p.id] && en.map[p.id]).toBeTruthy();
    expect(de.tribute.rows.map((r) => r[1])).toEqual(en.tribute.rows.map((r) => r[1]));
  });

  it('keeps to the tone of the website', () => {
    for (const [lang, t] of [['de', de], ['en', en]]) for (const [k, s] of all(t)) {
      const said = fill(s, lang, payments(data.pays));
      expect(said, k).not.toMatch(/[—!]|\{(?!name\})|nicht nur|not only/);
      if (lang === 'de') expect(said, k).not.toMatch(/\b(the|and|with)\b/);
    }
  });

  it('names towns as the game does in that language', () => {
    const towns = Object.keys(DICTS.de).filter((k) => /^town\.\w+$/.test(k) && /^[A-Z]/.test(DICTS.de[k]) && DICTS.en[k] && DICTS.de[k] !== DICTS.en[k]), said = (t) => all(t).map(([, s]) => s).join(' ');
    for (const [t, other] of [[de, 'en'], [en, 'de']]) for (const k of towns) expect(new RegExp(`\\b${DICTS[other][k].replaceAll('\u00ad', '')}\\b`).test(said(t)), k).toBe(false);
  });

  it('names what the land really pays', () => {
    for (const way of data.only ? ['good', 'evil'] : []) expect(Object.keys(data.pays).filter((k) => k[0] === 'q' && (data.only[k] ?? way) === way), way).toEqual(solvable(data, way));
    for (const [id, n] of Object.entries(data.pays)) {
      if (id === 'goal') { expect(n).toBe(GOALS.won[data.land]); continue; }
      const paid = paidBy(data.land, id);
      expect(paid.length, id).toBeGreaterThan(0);
      for (const p of paid) expect(p, id).toBe(n);
    }
  });
});

describe('walkthrough of land 1, played', () => {
  it('adds up the tribute', () => {
    const sum = (...ids) => ids.reduce((a, id) => a + beach.pays[id], 0), rows = [sum('t1', 't2', 't3', 't4', 't5', 't6'), sum('q1', 'q2', 'q3'), FACTS.aimPrayersTribute, FACTS.aimLessonTribute, FACTS.wonBeach, FACTS.unharmedTribute, FACTS.peacefulTribute];
    for (const t of [de, en]) expect(t.tribute.rows.map((r) => r[1])).toEqual(rows);
    expect(rows.reduce((a, b) => a + b)).toBe(79000);
  });

  it('puts the points where the things are', () => {
    const s = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }), far = (id, x, z) => { const p = beach.points.find((q) => q.id === id); return Math.hypot(p.x - x / 1000, p.z - z / 1000); };
    s.step();
    const { town, Ptable, Poven, Pbeach, Ppeak } = s.def.places, hill = beach.points.find((p) => p.id === 'hill');
    for (const [id, p] of [['square', town], ['table', Ptable], ['oven', Poven], ['beach', Pbeach], ['peak', Ppeak]]) expect(far(id, p.x, p.z), id).toBeLessThan(3);
    for (const type of ['altar', 'field']) { const b = [...s.all('building')].find((e) => e.type === type); expect(far(type, b.x, b.z), type).toBeLessThan(8); }
    for (const id of ['sheep', 'deer']) expect([...s.all('animal')].filter((a) => far(id, a.x, a.z) < 25).length, id).toBe(id === 'sheep' ? 6 : 5);
    expect([...s.all('rock')].some((r) => far('rock', r.x, r.z) < 3)).toBe(true);
    // The hand carries three metres above the ground, fifteen above the sea are asked for
    expect(s.terrain.heightAt(hill.x * 1000, hill.z * 1000)).toBeGreaterThan(12200);
  });

  for (const evil of [false, true]) it(`is won the ${evil ? 'evil' : 'good'} way by following the steps`, () => {
    const p = playGuide1({ evil, seed: evil ? 4 : 3 }), minutes = p.sim.tick / 600;
    expect(p.sim.sys.goals.result).toBe('won');
    expect(p.done.filter(([, id]) => id[0] === 'q').map(([, id, way]) => id + way).sort()).toEqual(evil ? ['q3b'] : ['q1g', 'q2g', 'q3g']);
    p.wait(15); // the aims are paid a moment after the victory
    expect(p.sim.gods[0].tribute).toBe(evil ? 74000 : 79000);
    expect(wayWon(p.sim)).toBe(evil ? 'b' : 'g'); // the farewell that belongs to it
    expect(minutes).toBeGreaterThan(evil ? 12 : 13);
    expect(minutes).toBeLessThan(19);
  }, 60_000);
});

describe('walkthrough of land 2, played', () => {
  it('adds up the tribute', () => {
    const rows = [79000, payments(cove.pays, cove.only).quests, FACTS.rainPay, FACTS.aimPrayersTribute, FACTS.aimLessonTribute, FACTS.people75Tribute, FACTS.wonCove, FACTS.unharmedTribute, FACTS.peacefulTribute, -FACTS.potteryTribute];
    expect(cove.text.de.tribute.rows.map((r) => r[1])).toEqual(rows);
    expect(rows.reduce((a, b) => a + b)).toBe(220000);
    expect(readFileSync(new URL('../src/sim/lands/cove/mission.py', import.meta.url), 'utf8')).toContain(`give_tribute(${FACTS.rainPay}, "bronze")`);
  });

  it('puts the points where the things are, and names the thresholds', () => {
    const s = new Sim({ land: 'cove', seed: 1, options: { story: 1 } });
    s.step();
    const P = s.def.places;
    for (const [id, p] of [['square', P.town], ['salt', P.salt], ['smoke', P.Psmoke], ['sign', P.Psign], ['stair', P.Pstair], ['over', P.over], ['speech', P.Pspeech], ['bench', P.Pbench], ['cape', P.Pcape], ['stall', P.Pstall]]) expect(apart(cove, id, p), id).toBeLessThan(10);
    expect([...s.all('town')].map((t) => t.threshold).filter(Boolean).sort((a, b) => a - b)).toEqual([4500, 10000]);
  });

  for (const evil of [false, true]) it(`is won the ${evil ? 'evil' : 'good'} way by following the steps`, () => {
    const p = playGuide2({ evil, seed: evil ? 5 : 4 }), minutes = p.sim.tick / 600;
    expect(p.sim.sys.goals.result).toBe('won');
    expect(p.done.filter(([, id]) => id[0] === 'q').map(([, id, way]) => id + way).sort()).toEqual(evil ? ['q1b', 'q5b'] : ['q1g', 'q2g', 'q3g', 'q4g']);
    p.wait(15);
    // The evil way is over before there are 75 people. It leaves out three favours, and every delivery brings stall money
    const { tribute } = p.sim.gods[0], fees = tribute - 188000;
    if (evil) { expect(fees).toBeGreaterThanOrEqual(1000); expect(fees).toBeLessThan(10000); expect(fees % 500).toBe(0); } else expect(tribute).toBe(220000);
    expect(minutes).toBeGreaterThan(evil ? 24 : 33);
    expect(minutes).toBeLessThan(evil ? 40 : 49);
  }, 120_000);
});

describe('walkthrough of land 3, played', () => {
  it('adds up the tribute', () => {
    const F = FACTS, rows = [220000, payments(fjell.pays, fjell.only).quests, F.raidPay, F.aimPrayersTribute, F.aimLessonTribute, F.people75Tribute + F.people150Tribute, F.towns3Tribute, F.wonFjell, -F.nurseryTribute, -F.universityTribute, -F.plantTribute, -F.armouryTribute];
    expect(fjell.text.de.tribute.rows.map((r) => r[1])).toEqual(rows);
    expect(rows.reduce((a, b) => a + b)).toBe(292000);
  });

  it('puts the points where the things are, and names thresholds and raids', () => {
    const s = new Sim({ land: 'fjell', seed: 1, options: { story: 1 } });
    s.step();
    const P = s.def.places;
    for (const [id, p] of [['square', P.town], ['echo', P.Pecho], ['ice', P.ice], ['mayor', P.Pmayor], ['peak', P.Ppeak], ['murr', P.murr], ['wall', P.Pwall], ['gate', P.Pgate], ['grim', P.grim], ['mill', P.Pmill]]) expect(apart(fjell, id, p), id).toBeLessThan(3);
    expect([...s.all('town')].map((t) => t.threshold).filter(Boolean).sort((a, b) => a - b)).toEqual([5500, 10000, 16000]);
    expect(s.def.raids.map((r) => [r.at / 600, r.arm, r.n])).toEqual([[24, 'sword', 8], [33, 'sword', 10], [42, 'bow', 5], [51, 'bow', 6]]);
  });

  for (const evil of [false, true]) it(`is won the ${evil ? 'evil' : 'good'} way by following the steps`, () => {
    const p = playGuide3({ evil, seed: evil ? 1 : 2 }), minutes = p.sim.tick / 600;
    expect(p.sim.sys.goals.result).toBe('won');
    expect(p.done.filter(([, id]) => id[0] === 'q').map(([, id, way]) => id + way).sort()).toEqual(evil ? ['q3b', 'q4n', 'q5b'] : ['q1g', 'q2g', 'q3g', 'q4n']);
    expect(p.sim.gods[0].tribute).toBeGreaterThan(evil ? 235000 : 280000);
    expect(minutes).toBeGreaterThan(evil ? 45 : 44);
    expect(minutes).toBeLessThan(evil ? 90 : 68);
  }, 180_000);
});

/** Lands from 4 on: what the table of tribute adds up to, points → places, thresholds, one run per way: [seed, tribute at least, minutes from, to];
 * several seeds where the time scatters: all of them are won, the middle of time and tribute has to fit */
const F = FACTS, LATER = [
  { no: 4, data: highfjell, play: playGuide4, sum: 528000, rows: (q) => [292000, q, F.aimPrayersTribute, F.aimLessonTribute, F.size5Tribute, F.people75Tribute + F.people150Tribute, F.extremeTribute, F.towns3Tribute, F.wonHighfjell, -F.bathsTribute, -F.retirementTribute],
    at: { square: 'town', ring: 'Pduel', steam: 'steam', spring: 'Pspring', thun: 'thun', jorun: 'Pwest', high: 'high', altar: 'Paltar', bread: 'Pbread', map: 'Pmap' }, thresholds: [5000, 6500, 17000], good: [2, 500000, 58, 84], evil: [[1, 2, 3], 480000, 46, 70],
    // whoever wants the book has to do everybody a favour first
    besides: { evil: ['q3g'] } },
  { no: 5, data: blossom, play: playGuide5, sum: 959000, rows: (q) => [528000, q, 15000, 15000, F.aimPrayersTribute, F.aimLessonTribute, F.people75Tribute + F.people150Tribute, F.towns3Tribute, F.extremeTribute, F.wonBlossom],
    at: { square: 'town', cherry: 'cherry', lane: 'Pspit', tea: 'tea', stage: 'Pstage', back: 'Pback', mirror: 'Pmirror', silk: 'silk', shrine: 'Pshrine', quay: 'Pdraw' }, thresholds: [5500, 9500, 17000], good: [1, 930000, 64, 88], evil: [2, 860000, 39, 63] },
  { no: 6, data: lake, play: playGuide6, sum: 1070000, rows: (q) => [959000, q, F.wonderTribute, F.aimPrayersTribute, F.aimLessonTribute, F.size8Tribute, F.duelTribute, F.people75Tribute + F.people150Tribute, F.towns3Tribute + F.towns4Tribute, F.extremeTribute, F.wonLake, -F.overgrowthTribute - F.lightningTribute, -F.creatureKit],
    at: { square: 'town', reed: 'reed', mist: 'mist', plan: 'Pplan', ferry1: 'Pferry1', ferry2: 'Pferry2', umi: 'Pcount', mirror: 'mirror', fly: 'fly', moon: 'moon' }, thresholds: [5500, 8500, 11000, 12000, 14500], good: [2, 1030000, 62, 86], evil: [1, 850000, 60, 84] },
  { no: 7, data: black, play: playGuide7, sum: 1592000, rows: (q) => [1070000, q, black.pays.hold, F.aimPrayersTribute, F.extremeTribute, F.duelTribute, F.people75Tribute + F.people150Tribute, F.size12Tribute, F.wonBlack],
    at: { square: 'town', slag: 'slag', ember: 'ember', cold: 'cold', garden: 'Pgarden', camp: 'Pcamp', lunch: 'Plunch', box: 'Pbox', vent1: 'Pvent1', vent2: 'Pvent2', vent3: 'Pvent3', vent4: 'Pvent4', plug: 'Pvent5', crater: 'Pcrater' }, thresholds: [6500, 13000, 27000], good: [2, 1560000, 74, 100], evil: [[1, 2, 3], 1190000, 62, 86] },
  { no: 8, data: lindra, play: playGuide8, sum: 2064000, rows: (q) => [1592000, q, 3 * lindra.pays.e4, F.wonderTribute, F.extremeTribute, F.duelTribute, F.aimPrayersTribute, F.people75Tribute + F.people150Tribute + F.people300Tribute, F.wonLindra, -F.manorTribute, -F.hailstormTribute],
    at: { square: 'town', gate: 'gate', ash: 'ash', forge: 'forge', market: 'Pmarket', key: 'Pkey', house: 'Phouse', ladder: 'Pladder', ridge: 'Pridge', mole: 'Pmole' }, thresholds: [6500, 16000, 20000, 27000], good: [2, 1940000, 60, 85], evil: [[1, 2, 3], 2270000, 38, 76] },
];
for (const { no, data, play, sum, rows, at, thresholds, ...runs } of LATER) describe(`walkthrough of land ${no}, played`, () => {
  it('adds up the tribute', () => {
    const paid = rows(payments(data.pays, data.only).quests);
    expect(data.text.de.tribute.rows.map((r) => r[1])).toEqual(paid);
    expect(paid.reduce((a, b) => a + b)).toBe(sum);
  });
  it('puts the points where the things are, and names the thresholds', () => {
    const s = new Sim({ land: data.land, seed: 1, options: { story: 1 } });
    s.step();
    for (const [id, place] of Object.entries(at)) expect(apart(data, id, s.def.places[place]), id).toBeLessThan(6);
    expect([...s.all('town')].map((t) => t.threshold).filter((n) => n > 0 && n < 1000000).sort((a, b) => a - b)).toEqual(thresholds);
  });
  for (const way of ['good', 'evil']) it(`is won the ${way} way by following the steps`, () => {
    const [given, tribute, from, to] = runs[way], seeds = [given].flat(), mid = (l) => l.sort((x, y) => x - y)[l.length >> 1];
    const played = seeds.map((seed) => play({ evil: way === 'evil', seed })), solved = played.flatMap((p) => p.done.filter(([, id]) => id[0] === 'q').map(([, id, w]) => id + w));
    expect(played.map((p) => p.sim.sys.goals.result)).toEqual(seeds.map(() => 'won'));
    // every quest, and none the other way (a neutral one says n either way); of several games one may miss a quest
    const wanted = Object.keys(data.pays).filter((k) => k[0] === 'q' && (data.only?.[k] ?? way) === way).map((q) => q + (data.text.de.quests.find((o) => o.id === q).names ? 'n' : way[0].replace('e', 'b')));
    expect([...new Set(solved)].sort()).toEqual([...wanted, ...(runs.besides?.[way] ?? [])].sort());
    for (const q of wanted) expect(solved.filter((x) => x === q).length, q).toBeGreaterThanOrEqual(Math.max(1, seeds.length - 1));
    expect(mid(played.map((p) => p.sim.gods[0].tribute))).toBeGreaterThan(tribute);
    const minutes = mid(played.map((p) => p.sim.tick / 600));
    expect(minutes).toBeGreaterThan(from);
    expect(minutes).toBeLessThan(to);
  }, 400_000);
});

it('land 7: whoever stands close behind the gate holds the town for twenty minutes', () => {
  for (const seed of [2, 5, 7]) { const { sim } = playGuide7({ seed, limit: 21 * 600 }); expect(sim.sys.goals.result, `seed ${seed}`).not.toBe('lost'); expect(sim.gods[0].tribute, `seed ${seed}`).toBeGreaterThan(1070000 + black.pays.hold); }
}, 120_000);
