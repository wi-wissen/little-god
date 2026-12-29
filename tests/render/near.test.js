import { PEOPLES } from '../../src/sim/data/peoples.js';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { DAY } from '../../src/sim/fixed.js';
import { YEAR } from '../../src/sim/data/people.js';
import { addPerson, addTown } from '../../src/sim/town.js';
import { AlignMap } from '../../src/render/alignMap.js';
import { PRESETS } from '../../src/render/quality.js';
import { source } from '../../src/render/modelSource.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createHuman, vary } from '../../src/render/models/folk/scene/human.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';
import { textures } from '../../src/render/models/folk/scene/stuff.js';
import { createPeople } from '../../src/render/views/people.js';
import { CAST, FACES, who } from '../../src/render/near/cast.js';
import { FIXED } from '../../src/render/near/speakers.js';
import { LINES } from '../../src/sim/data/lines.js';
import { Change, DIALOGUE, PORTRAITS, FADE, KEEP, LIMITS, Places, RANGE, TWINS, plan } from '../../src/render/near/levels.js';
import { PIXELS, Steps, bytesOf, createFigures, fading, modelFile, shownPictures, trim, weigh } from '../../src/render/near/figures.js';
import { GAITS, WAYS, known, mix, pace, play, playOf, stepOf, turnOf } from '../../src/render/near/acts.js';
import { DOINGS, LOOP } from '../../src/render/models/folk/scene/doing.js';
import { createLoad, placeTool } from '../../src/render/near/loads.js';
import { ACTIONS } from '../../src/render/models/folk/poses.js';
import { bodyOf } from './helpers-body.js';
import { createNear } from '../../src/render/near/index.js';
import { shown } from '../../src/render/near/shown.js';
import { pickEntity } from '../../src/game/pick.js';

/** Parts of a file; a variant comes out of the file of its first person, as in figures.js */
const file = (n) => { const [, name, level = ''] = n.match(/^human-(.+?)(-1)?$/), other = VARIANTS[name], b = readFileSync(new URL(`../../public/folk/human-${other?.from ?? name}${level}.bin`, import.meta.url)), parts = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); return other ? vary(parts, other) : parts; };
const woman = (id, more) => ({ id, people: 'lindra', sex: 1, years: 30, type: 'woman', variant: id % 4, seed: (id * 0.37) % 1, height: 1.68, ...more });
/** Table with everybody delivered, and with nobody but the named ones */
const ALL = Object.fromEntries(Object.entries(CAST).map(([k, [a, b, c, d, e, m]]) => [k, [a, b, c, d, e, { ...m, later: 0 }]])), ONLY = (...names) => Object.fromEntries(Object.entries(ALL).filter(([k]) => names.includes(k)));

describe('what is delivered', () => {
  const there = new Set(readdirSync(new URL('../../public/textures/folk/', import.meta.url)).map((f) => f.replace(/\.\w+$/, '')));
  for (const [name, row] of Object.entries(CAST)) if (!row[5]?.later) it(`${name} asks for no picture that is not there`, () => {
    for (const f of [`human-${name}`, `human-${name}-1`]) expect(shownPictures(file(f)).filter((n) => !there.has(n))).toEqual([]);
  });
});

describe('who is who', () => {
  it('a line is complete and has its file once it is delivered', () => {
    for (const [name, [people, sex, stage, hair, skin, more]] of Object.entries(CAST)) {
      expect(PEOPLES, name).toContain(people); expect([0, 1], name).toContain(sex); expect(['child', 'adult', 'elder'], name).toContain(stage);
      for (const c of [hair, skin]) expect(c, name).toMatch(/^#[0-9a-f]{6}$/);
      if (!more?.later) for (const l of ['', '-1']) expect(file(`human-${name}${l}`).extra.height, name).toBeGreaterThan(0.8);
    }
  });
  it('the same citizen is the same person for life; many citizens are many people', () => {
    for (let id = 1; id < 60; id++) for (const cast of [CAST, ALL]) { const a = who(woman(id), cast); for (const years of [16, 40, 79]) expect(who(woman(id, { years }), cast)).toEqual(a); expect(FACES).toContain(a.face); }
    const seen = new Set(), looks = new Set(); for (let id = 1; id < 200; id++) { const w = who(woman(id), ALL); seen.add(w.person); looks.add(w.person + w.set); }
    expect([...seen].sort()).toEqual(['fisher', 'landlady', 'weaver']); expect(looks.size).toBe(3 * FACES.length);
  });
  it('never a wrong sex or age; without a fitting person the citizen stays in the crowd', () => {
    const women = ONLY('landlady', 'girl', 'weaver');
    expect(who(woman(3, { sex: 0, type: 'man' }), women)).toBe(null); expect(who(woman(3, { sex: 0, type: 'child', years: 9 }), women)).toBe(null); expect(who(woman(3, { type: 'elder', years: 85 }), women)).toBe(null);
    for (let id = 1; id < 40; id++) expect(CAST[who(woman(id, { sex: 0, type: 'man' })).person].slice(1, 3)).toEqual([0, 'adult']); expect(who(woman(3, { sex: 0, type: 'elder', years: 85 })).person).toBe('elder');
    expect(who(woman(3, { type: 'child', years: 1 }))).toBe(null); expect(who(woman(3, { type: 'woman', years: 14.6 }))).toBe(null); expect(CAST[who(woman(3, { type: 'child', years: 9, height: 1.2 })).person].slice(0, 3)).toEqual(['lindra', 1, 'child']);
    for (let id = 1; id < 80; id++) for (const sex of [0, 1]) for (const people of PEOPLES) for (const [type, years, stage] of [['child', 9, 'child'], [sex ? 'woman' : 'man', 40, 'adult'], ['elder', 85, 'elder'], ['priest', 40, 'adult'], ['swordsman', 30, 'adult']]) {
      const w = who(woman(id, { sex, people, type, years }), ALL); if (!w) continue;
      if (type !== 'swordsman') expect(ALL[w.person][1]).toBe(sex); expect(ALL[w.person][2]).toBe(stage); expect(ALL[w.person][5].story).toBe(undefined);
      if (type === 'swordsman') expect(ALL[w.person][0]).toBe(people); else if (type !== 'priest') expect(ALL[w.person][5].as).toBe(undefined);
    }
  });
  it('every people has a boy and a girl of its own, in its own clothes', () => {
    const names = new Set(), dress = new Set();
    for (const people of PEOPLES) for (const sex of [0, 1]) for (let id = 1; id < 40; id++) {
      const child = woman(id, { people, sex, type: 'child', years: 5 + id % 9, height: 1.2 }), w = who(child); expect(CAST[w.person].slice(0, 3)).toEqual([people, sex, 'child']); expect(who(child)).toEqual(w); names.add(w.person);
    }
    for (const n of names) { const { look, height } = file(`human-${n}`).extra; dress.add(look.dress ?? look.painted); if (VARIANTS[n]) expect(Math.abs(height / file(`human-${VARIANTS[n].from}`).extra.height - 1), n).toBeLessThan(0.08); }
    expect(names.size).toBeGreaterThanOrEqual(20); expect(dress.size).toBe(names.size);
  });
  it('every soldier has a person of the own people and arm, men and women alike: both are called to arms', () => {
    for (const people of PEOPLES) for (const [type, arm] of [['swordsman', 'sword'], ['archer', 'bow']]) for (const sex of [0, 1]) expect(who(woman(9, { people, sex, type }))?.person, `${people} ${type} ${sex}`).toBe(`soldier-${people}-${arm}`);
  });
  it('sends an engineer to the Kambari catapult without a sword or bow', () => {
    for (const sex of [0, 1]) expect(who(woman(9, { people: 'kambara', sex, type: 'crew' }))).toMatchObject({ person: 'kambara-engineer', arms: false, soldier: true });
  });
  it('every people has old men, old women and priests of its own, men and women', () => {
    for (const people of PEOPLES) for (const sex of [0, 1]) for (const [type, years, stage, as] of [['elder', 85, 'elder'], ['priest', 45, 'adult', 'priest']]) for (let id = 1; id < 40; id++) {
      const c = woman(id, { people, sex, type, years }), w = who(c); expect(who(c)).toEqual(w); expect(CAST[w.person].slice(0, 3), `${people} ${type} ${sex}`).toEqual([people, sex, stage]); expect(CAST[w.person][5]?.as).toBe(as);
    }
  });
  it('a people without a priest borrows one, always the same for the same citizen', () => {
    const few = ONLY('priestess', 'seidin-priestess', 'ash-potter', 'landlady'), seen = new Set();
    for (let id = 1; id < 60; id++) { const c = woman(id, { people: 'ash', type: 'priest', years: 45 }), w = who(c, few); seen.add(w.person); expect(who(c, few)).toEqual(w); expect(few[w.person][5].as).toBe('priest'); expect(who({ ...c, people: 'seidin' }, few).person).toBe('seidin-priestess'); expect(who({ ...c, people: 'lindra' }, few).person).toBe('priestess'); }
    expect(seen.size).toBeGreaterThan(0);
  });
  it('missing roles: the most similar one, strangers too', () => {
    expect(CAST[who(woman(5, { people: 'fjell' })).person].slice(0, 3)).toEqual(['fjell', 1, 'adult']); expect(who(woman(5, { people: 'fjell' }), ONLY('landlady', 'porter')).person).toBe('landlady'); expect(who(woman(5, { type: 'priest' }), ONLY('landlady', 'girl', 'weaver', 'porter', 'elder')).person).toBe('landlady'); expect(who(woman(5, { type: 'priest' }), ALL).person).toBe('priestess');
    expect(who(woman(5, { sex: 0, type: 'swordsman' }), ONLY('porter'))).toBe(null);
    const dark = ONLY('ash-potter', 'fisher', 'seidin-gardener', 'landlady'); delete dark['ash-potter'];
    for (let id = 1; id < 30; id++) expect(who(woman(id, { people: 'fjell' }), ONLY('landlady', 'fisher', 'priestess')).person).not.toBe('priestess');
  });
  it('a child has the colours and the set of the face of the adult it becomes', () => {
    for (let id = 1; id < 30; id++) { const child = who(woman(id, { type: 'child', years: 9 })), grown = who(woman(id)), back = (w) => w.tint.skin.map((x, i) => x * (parseInt(CAST[w.person][4].slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2); expect(child.set).toBe(grown.set); back(child).forEach((x, i) => expect(Math.abs(x - back(grown)[i])).toBeLessThan(0.09)); }
  });
  it('figures of the story are themselves at their age, or nobody', () => {
    const mira = (years, cast) => who(woman(9, { named: 'mira', years, type: years < 15 ? 'child' : 'woman' }), cast)?.person;
    expect([9, 11, 13, 15, 18, 21, 24, 27].map((y) => mira(y, ALL))).toEqual(['mira-9', 'mira-11', 'mira-13', 'mira-15', 'mira-18', 'mira-21', 'mira-24', 'mira-27']); expect(mira(9)).toBe('mira-9'); expect(mira(9, ONLY('girl', 'landlady'))).toBe(undefined);
    const w = who(woman(9, { named: 'oda', years: 70, type: 'elder' }), ALL); expect(w.person).toBe('oda'); expect(w.tint.wool).toBe(null);
  });
  it('speakers of the campaign have one person each, whatever sex, people and age the simulation gives them', () => {
    expect(new Set(Object.values(FIXED)).size).toBe(Object.keys(FIXED).length);
    for (const [named, person] of Object.entries(FIXED)) {
      expect(Object.values(LINES), named).toContain(named); expect(CAST[person], named).toBeTruthy(); expect(CAST[person][5]?.story, named).toBe(undefined); expect(CAST[person][2], named).not.toBe('child');
      for (const sex of [0, 1]) for (const [type, years] of [[sex ? 'woman' : 'man', 34], ['elder', 82]]) {
        const w = who(woman(9, { named, sex, type, years, people: 'seidin', height: sex ? 1.6 : 1.76 })); expect([w.person, w.stage, w.soldier, w.set, w.tint.wool]).toEqual([person, CAST[person][2], false, 0, null]);
        const own = file(`human-${person}`).extra.height; expect(w.height, named).toBeGreaterThan(1.45); expect(w.height, named).toBeLessThan(1.85); expect(Math.abs(w.height / own - 1), `${named} ${w.height} ${own}`).toBeLessThan(0.17);
      }
    }
    expect(who(woman(9, { named: 'hromm', type: 'man', years: 48 })).person).toBe('soldier-fjell-sword');
    for (const named of ['patrol1', 'toString']) expect(who(woman(9, { named }))).toBe(null);
  });
});

it('the hair of old people stays grey: only its brightness follows the citizen', () => { for (let id = 1; id < 60; id++) { const c = who({ id, people: 'lindra', sex: id % 2, years: 84, type: 'elder', variant: id % 4, seed: id / 60 }), [r, g, b] = c.tint.hair; expect(r).toBe(g); expect(g).toBe(b); expect(r).toBeGreaterThan(0.7); } });
const at = (id, d, more = {}) => ({ id, person: `p${id}`, set: 0, d, reach: d, x: id * 20, z: 0, level: 2, ...more });
it('people who came together are different ones, as far as the people has enough, and stay who they are', () => {
  for (const sex of [0, 1]) for (let id = 1; id < 60; id++) { const l = [0, 1, 2].map((k) => who(woman(id + k, { sex, type: sex ? 'woman' : 'man' })).person); expect(new Set(l).size).toBe(3); expect(who(woman(id, { sex, type: sex ? 'woman' : 'man', years: 70 })).person).toBe(l[0]); }
});
describe('levels', () => {
  it('only the nearest get a full face, then the middle level, then the crowd', () => {
    for (const tier of ['high', 'medium', 'low']) {
      const got = plan(Array.from({ length: 30 }, (_, i) => at(i + 1, 1 + i * 0.1)), LIMITS[tier]); expect(got.length).toBe(LIMITS[tier].persons); expect(LIMITS[tier].persons).toBeLessThan(LIMITS[tier].loaded);
      expect(plan(Array.from({ length: 30 }, (_, i) => at(i + 1, 1 + i * 0.1, { person: `p${i % 4}` })), LIMITS[tier]).length).toBe(LIMITS[tier].loaded); // the same person again costs little
      expect(got.filter((g) => g.level === 0).map((g) => g.id)).toEqual(Array.from({ length: LIMITS[tier].near }, (_, i) => i + 1)); expect(got.filter((g) => g.face).length).toBe(LIMITS[tier].near);
    }
    expect(plan([at(1, 5), at(2, 9), at(3, 20), at(4, 40)], LIMITS.high).map((g) => [g.id, g.level])).toEqual([[1, 0], [2, 1], [3, 2]]);
  });
  it('a level is kept a little longer than it is given', () => { const d = RANGE.near * (1 + KEEP) / 2; expect(plan([at(1, d)], LIMITS.high)[0].level).toBe(1); expect(plan([at(1, d, { level: 0 })], LIMITS.high)[0].level).toBe(0); expect(plan([at(1, RANGE.near * KEEP + 0.1, { level: 0 })], LIMITS.high)[0].level).toBe(1); });
  it('loads where the camera will be soon', () => { expect(plan([at(1, 80)], LIMITS.high)).toEqual([]); expect(plan([at(1, 80, { reach: 3 })], LIMITS.high)[0]).toEqual({ id: 1, person: 'p1', level: 2, face: true, close: false }); });
  it('a twin gets a place like everybody else: without one it would stand there all the same, as a light figure', () => {
    for (const more of [{}, { named: true }]) expect(plan([at(1, 3, { person: 'a', x: 0, ...more }), at(2, 4, { person: 'a', x: 0.5 })], LIMITS.high).map((g) => [g.id, g.level])).toEqual([[1, 0], [2, 0]]);
  });
  it('those in the middle of the picture come first, those behind the camera last', () => {
    const list = Array.from({ length: 40 }, (_, i) => at(i + 1, 8 + (i % 4) * 0.1, { person: `p${i % 6}`, off: i % 2 ? 2 : 0.3 })), got = plan(list, LIMITS.medium);
    expect(got).toHaveLength(LIMITS.medium.loaded); expect(got.every((g) => g.id % 2 === 1)).toBe(true);
    expect(plan([at(1, 9, { off: 1 }), at(2, 9, { off: 0 })], LIMITS.high).map((g) => g.id)).toEqual([2, 1]); expect(plan([at(1, 2, { off: 2 }), at(2, 9, { off: 0 })], LIMITS.high)[0].id).toBe(1); // who stands beside the camera stays ready for a turn
  });
  it('a second one of a person is made before it is needed, but after everybody else', () => {
    const got = plan([at(1, 20, { person: 'a' }), at(2, 21, { person: 'a' }), at(3, 28, { person: 'b' })], LIMITS.high); expect(got.map((g) => g.id)).toEqual([1, 3, 2]);
    expect(plan([at(1, 20, { person: 'a' }), at(2, 21, { person: 'a' }), at(3, 28, { person: 'b' })], { ...LIMITS.high, loaded: 2 }).map((g) => g.id)).toEqual([1, 3]);
  });
  it('those who play a small scene come first', () => {
    const many = Array.from({ length: 9 }, (_, i) => at(i + 1, 3, { person: `p${i}`, x: i })); many[8].d = many[8].reach = 9; many[8].role = true; expect(plan(many, LIMITS.low)[0].id).toBe(9);
  });
  it('an actor keeps the middle level as long as the scene is played; the crowd level comes back for others', () => { const far = at(1, 21); expect(plan([far], LIMITS.high)[0].level).toBe(2); expect(plan([{ ...far, role: true }], LIMITS.high)[0].level).toBe(1); });
  it('room in memory: many of one person, few persons, and nobody who is on the screen goes', () => {
    const gone = [], places = new Places(6, { open: (person) => ({ person }), close: (t) => gone.push(t.person) }, 3), ask = (...l) => l.map((person, i) => ({ id: i + 1, person }));
    places.assign(ask('a', 'a', 'a', 'b', 'c'), 1); expect(places.list).toHaveLength(5); for (const p of places.list) p.busy = p.person !== 'b';
    places.assign([{ id: 9, person: 'd' }], 2); expect(gone).toEqual(['b']); expect(places.of(9).person).toBe('d'); expect(new Set(places.list.map((p) => p.person)).size).toBe(3);
    for (const p of places.list) p.busy = true; places.assign([{ id: 10, person: 'e' }], 3); expect(places.of(10)).toBe(null); places.assign([{ id: 11, person: 'a' }], 4); expect(places.of(11).person).toBe('a'); expect(places.list).toHaveLength(6);
  });
  it('no more than three soldiers of a platoon have a full face', () => expect(plan(Array.from({ length: 9 }, (_, i) => at(i + 1, 1 + i * 0.1, { soldier: true })), LIMITS.high).filter((g) => g.level === 0).length).toBe(3));
  it('a platoon may show the same person many times, up to the limit of the device', () => {
    const men = (n, more) => Array.from({ length: n }, (_, i) => at(i + 1, 3 + i * 0.1, { person: 'a', soldier: true, x: i, ...more }));
    for (const tier in LIMITS) { const got = plan(men(20), LIMITS[tier]); expect(got.length, tier).toBe(LIMITS[tier].ranks); expect(LIMITS[tier].ranks).toBeLessThan(LIMITS[tier].loaded); }
  });
  it('changes softly, one after the other, always whole', () => {
    const c = new Change(); let last = 0;
    for (const goal of [1, 0, 2]) { c.step(goal, 0.05, false); for (let i = 0; i < 20; i++) { expect([0, 1, 2].reduce((s, l) => s + c.share(l), 0)).toBe(16); const k = c.share(goal); if (i) expect(k).toBeGreaterThanOrEqual(last); expect(k - (i ? last : 0)).toBeLessThan(5); last = k; c.step(goal, FADE / 8, false); } expect(c.share(goal)).toBe(16); }
    c.step(1, 0.05, false); c.step(1, 0.1, false); c.step(0, 0.05, false); expect(c.to).toBe(1); // first finishes
    expect(new Change().step(0, 0.01, true).share(0)).toBe(16);
  });
});

describe('memory', () => {
  it('never more places than allowed; the longest unseen goes first, nobody who is on the screen', () => {
    const open = [], p = new Places(3, { open: (n) => { open.push(n); return n; }, close: (n) => open.splice(open.indexOf(n), 1) }), w = (id, person = `p${id}`) => ({ id, person });
    p.assign([w(1), w(2)], 1); p.assign([w(2), w(3)], 2); expect(open).toEqual(['p1', 'p2', 'p3']);
    p.assign([w(4)], 3); expect(open).toEqual(['p2', 'p3', 'p4']); expect(p.of(1)).toBe(null);
    for (const x of p.list) x.busy = true; p.assign([w(5)], 4); expect(open).toEqual(['p2', 'p3', 'p4']);
    p.of(3).busy = false; p.assign([w(5)], 5); expect(open).toEqual(['p2', 'p4', 'p5']);
    for (const x of p.list) x.busy = false; p.assign([w(6, 'p2')], 6); expect(p.of(6).person).toBe('p2'); expect(open.length).toBe(3); // the same person for another citizen: nothing is loaded
    p.clear(); expect(open).toEqual([]);
  });
  it('works in small steps and waits without holding up others', async () => {
    let t = 0, let1; const s = new Steps(() => t), log = [];
    s.add((function* () { yield { step: 'ask', wait: new Promise((r) => { let1 = r; }) }; log.push('late'); }()));
    s.add((function* () { for (let i = 0; i < 10; i++) { t += 1.5; log.push(i); yield 'a'; } }()));
    s.run(4); expect(log).toEqual([0, 1]); s.run(4); expect(log).toEqual([0, 1, 2, 3]); let1(); await Promise.resolve(); await Promise.resolve(); s.run(4); expect(log[4]).toBe('late'); expect(s.stats.worst).toBeLessThanOrEqual(4);
  });
  it('all near people together stay below the limit of the device, also at the border where both clothes are seen', () => {
    // Count the files the game actually loads. Allow for Mira at any age and
    // both speakers during a handover, on top of a full set of ordinary people.
    const max = { near: 0, middle: 0, miraNear: 0, miraMiddle: 0, film: 0 };
    for (const [name, row] of Object.entries(CAST)) {
      if (row[5]?.later || VARIANTS[name]) continue;
      const mira = row[5]?.story === 'mira';
      for (const [key, level] of [[mira ? 'miraNear' : 'near', 0], [mira ? 'miraMiddle' : 'middle', 1], ['film', DIALOGUE]]) {
        const path = modelFile(name, level, true);
        const parts = unpack(new Uint8Array(readFileSync(new URL('../../public/folk/' + path, import.meta.url))).buffer);
        max[key] = Math.max(max[key], Object.values(parts).reduce((n, g) => n + bytesOf(g), 0) / 1e6);
      }
    }
    const extra = max.miraNear + max.miraMiddle + PORTRAITS * max.film;
    for (const tier in LIMITS) for (const both of [false, true]) {
      const all = weigh(tier, LIMITS[tier], [max.near, max.middle], both) + extra;
      expect(all, tier).toBeGreaterThan(20); expect(all, tier).toBeLessThan(LIMITS[tier].mega);
    }
    for (const tier in PIXELS) for (const l of Object.values(PIXELS[tier])) for (let i = 1; i < 3; i++) expect(l[i]).toBeLessThanOrEqual(l[i - 1]);
  });
  it('no picture is stored larger than it is ever shown (scripts/people/slim.py)', () => {
    const folder = new URL('../../public/textures/folk/', import.meta.url), most = (/** @type {string} */ k) => Math.max(...Object.values(PIXELS).map((t) => t[k][0])), LIMIT = { skin_head: most('head'), dress: most('dress'), hair: most('hair'), loops: most('loops'), mask: most('mask'), folds: most('mask') };
    // Width in the head of a WebP file: with extras, without loss, plain
    const width = (/** @type {Buffer} */ b) => { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? 1 + b.readUIntLE(24, 3) : k === 'VP8L' ? 1 + (b.readUInt16LE(21) & 0x3fff) : b.readUInt16LE(26) & 0x3fff; };
    let n = 0;
    for (const f of readdirSync(folder)) { const kind = Object.keys(LIMIT).find((k) => f.startsWith(`${k}_`)); if (kind) { n++; expect(width(readFileSync(new URL(f, folder))), f).toBeLessThanOrEqual(LIMIT[kind]); } }
    expect(n).toBeGreaterThan(300);
  });
  it('only the one or two closest have the largest pictures', () => {
    for (const tier in LIMITS) expect(plan([1, 2, 3, 4].map((i) => at(i, 1 + i * 0.1)), LIMITS[tier]).filter((g) => g.close).length).toBe(LIMITS[tier].close);
    expect(plan([at(1, 3)], LIMITS.high)[0].close).toBe(false); expect(plan([at(1, 2.9, { close: true })], LIMITS.high)[0].close).toBe(true); expect(plan([at(1, 5, { reach: 1 })], LIMITS.high)[0].close).toBe(true);
  });
  it('the cold clothes are loaded where it is evil, the warm ones go where it is wholly evil', async () => {
    const steps = new Steps(() => 0), log = [], f = createFigures({ scene: new T.Scene(), camera: new T.PerspectiveCamera(), tier: 'high', steps, source: { get: async (n, l) => file(`human-${n}${l ? '-1' : ''}`) }, picture: async (name, size) => { log.push(`${name} ${size}`); return { width: size, height: size, close() {} }; } });
    const p = f.open('girl'), go = async () => { for (let i = 0; i < 30; i++) { steps.run(); await new Promise((r) => setTimeout(r, 0)); } }, size = (n) => f.pictures.get(n).size;
    expect(f.chill(p, 1)).toBe(1); f.want(p, 1, false); await go(); expect(p.levels[1].ready).toBe(true); expect([size('dress_girl'), size('dress_girl_cold')]).toEqual([512, 0]);
    expect(f.chill(p, 0.5)).toBe(0.75); await go(); expect(f.chill(p, 0.5)).toBe(0.5); expect([size('dress_girl'), size('dress_girl_cold')]).toEqual([512, 512]); const both = f.memory().picture;
    expect(f.chill(p, 0.02)).toBe(0.02); expect([size('dress_girl'), size('dress_girl_cold')]).toEqual([0, 512]); expect(f.memory().picture).toBeLessThan(both - 1); expect(f.pictures.get('dress_girl').texture.version).toBe(0);
    expect(f.chill(p, 0.4)).toBe(0.25); await go(); expect(f.chill(p, 0.4)).toBe(0.4); expect(f.chill(p, 1)).toBe(1); expect(size('dress_girl_cold')).toBe(0);
    f.want(p, 0, false); await go(); expect(size('skin_head_girl')).toBe(1024); f.near(p, true); await go(); expect(size('skin_head_girl')).toBe(2048); f.near(p, false); f.leave(p, 0); await go(); expect(size('skin_head_girl')).toBe(512);
    f.dispose(); expect(f.memory()).toEqual({ people: 0, shape: 0, picture: 0 }); expect(f.pictures.size).toBe(0);
  });
});

describe('what near people do', () => {
  const people = [createHuman(file('human-landlady')), createHuman(file('human-girl-1'))], s = { t: 3, since: 1, way: 0.4, seed: 0.3, good: true, child: false, hand: false, mood: 60 };
  const ACTS = ['idle', ...DOINGS], BLOWS = new Set(['hammer', 'chop', 'mine', 'fight', 'shoot']); // a blow falls in 0.15 s, up to 6 m/s
  it('names of the crowd have a movement or keep the citizen there', () => {
    expect(playOf('walk', false, {}, true)).toBe('walk'); expect(playOf('walk', true, {}, true)).toBe('carry'); expect(playOf('cower', false, { act: 'kneel' }, false)).toBe('bow'); expect(playOf('cower', false, { act: 'flee' }, true)).toBe('cower'); expect(playOf('idle', true, {}, true)).toBe('hold'); expect(playOf('sit', false, { anim: 'eat' }, true)).toBe('eat');
    for (const a in WAYS) expect(known(playOf(a, false, {}, true)), a).toBe(true);
    expect(playOf('nonsense', false, {}, true)).toBe(null);
  });
  it('nothing is torn or jumps, at any time, good and evil, between two acts too', () => {
    for (const p of people) for (const good of [true, false]) for (const a of ACTS) {
      let last = null;
      for (let t = 0; t < 26; t += 0.1) {
        const o = play(a, p, { ...s, good, t, since: t, way: GAITS.has(a) ? t * pace(a, p) : 0, child: p.height < 1.5 }); if (t % 3 < 0.1) { p.pose(t, o); p.object.updateMatrixWorld(true); for (const b of Object.values(p.bones)) expect(b.matrixWorld.elements.every(Number.isFinite), a).toBe(true); }
        const h = ['L', 'R'].flatMap((q) => [o.hands[q].p.toArray(), o.feet[q].p]); for (const v of h) for (const x of v) expect(Number.isFinite(x), a).toBe(true);
        if (last) h.forEach((v, i) => expect(Math.hypot(...v.map((x, j) => x - last[i][j])), `${a} ${t}`).toBeLessThan((BLOWS.has(a) ? 0.6 : 0.3) * p.height / 1.68)); last = h;
      }
      const m = mix(play('idle', p, s), play(a, p, s), 0.4); p.pose(1, m); expect(Object.values(p.bones).every((b) => b.quaternion.toArray().every(Number.isFinite)), a).toBe(true);
    }
  });
  it('broad people keep their hands in front of the belly, not in it', () => {
    const p = createHuman(file('human-porter-1')), [wide, fore] = p.build;
    for (const act of ['talk', 'cup', 'drink', 'laugh', 'idle', 'bow']) for (let t = 0; t < 8; t += 0.4) for (const [k, h] of Object.entries(play(act, p, { t, since: t, way: 0, seed: 0.3, good: true, child: false, hand: false, mood: 60 }).hands ?? {})) {
      if (h.p.z < 0 || h.p.y < p.waist - 0.2 || h.p.y > p.height * 0.86) continue;
      expect(Math.hypot(h.p.x / wide, h.p.z / fore), `${act} ${t.toFixed(1)} ${k} ${h.p.toArray()}`).toBeGreaterThan(1.05);
    }
  });
  it('hands and feet get where they should, no arm goes through the body, nobody sinks into the ground: every height, good and evil', () => {
    for (const p of ['landlady', 'girl', 'weaver', 'mira-9'].map((n) => createHuman(file(`human-${n}-1`)))) {
      const body = bodyOf(p); p.pose(0, { hands: { L: { p: new T.Vector3(0, p.waist + 0.1, 0) }, R: { p: new T.Vector3(0, p.waist + 0.1, 0) } } }); expect(body.measure({ hands: { L: { p: new T.Vector3() }, R: { p: new T.Vector3() } }, feet: { L: { p: [0, 0, 0] }, R: { p: [0, 0, 0] } } }).trunk).toBeGreaterThan(body.bad.trunk); // it does see a hand in the belly
      for (const good of [true, false]) for (const a of ACTS) for (let i = 0; i < 20; i++) {
        const t = LOOP[a] ? i / 20 / LOOP[a] : i * 0.27, o = play(a, p, { ...s, k: 0, seed: 0, good, t, since: t, way: GAITS.has(a) ? t * pace(a, p) : 0, child: p.height < 1.5 }); o.look ??= o.at ?? new T.Vector3(0, p.height * 0.93, 4); p.pose(t, o);
        const m = body.measure(o); for (const k in m) expect(m[k], `${p.height} ${a} ${t.toFixed(2)} ${k}`).toBeLessThan(body.bad[k] + 0.002);
        for (const it of o.things ?? []) { const x = placeTool(createLoad(it.kind), it, o, p); if (it.hand) expect(x.position.distanceTo(o.hands[it.hand].p)).toBeLessThan(0.04); expect(x.quaternion.length()).toBeCloseTo(1); }
      }
      p.dispose();
    }
  });
  it('no knee comes through a long skirt: what is always hidden below it is left out', () => {
    const count = (l) => l.boots.index.count + l.stockings.index.count, high = (l) => Math.max(...l.stockings.index.array.reduce((m, i) => (m.push(l.stockings.attributes.position.getY(i)), m), []));
    for (const n of ['landlady', 'weaver']) { const a = file(`human-${n}`), was = count(a); trim(a); expect(count(a), n).toBeLessThan(was); expect(count(a), n).toBeGreaterThan(was * 0.2); expect(high(a)).toBeLessThan(0.45); }
    const girl = file('human-girl'), was = count(girl); trim(girl); expect(count(girl)).toBe(was); // short skirt: her knees are seen
  });
  it('strikes at the moment of the crowd', () => {
    const p = people[0], high = (a, turn, k = 0) => play(a, p, { ...s, k, t: (turn - k) / LOOP[a] + 5 / LOOP[a] }).hands.R.p.y;
    for (const a of ['hammer', 'chop', 'mine', 'fight']) { expect(high(a, 0.63) - high(a, 0.82), a).toBeGreaterThan(0.2); expect(high(a, 0.63, 0.4)).toBeCloseTo(high(a, 0.63), 5); }
    for (const [mine, crowd] of Object.entries({ hammer: 'work', harvest: 'harvest', chop: 'chop', mine: 'mine', pray: 'pray', dance: 'dance', cheer: 'cheer', cower: 'cower', sleep: 'sleep', held: 'held', fly: 'fly', sit: 'sit', eat: 'sit', fight: 'fight', shoot: 'shoot' })) expect(LOOP[mine], mine).toBe(ACTIONS[crowd].rate);
  });
  it('walks in step with the crowd, and back', () => { for (const p of people) for (const a of ['walk', 'carry', 'run']) for (const k of [0, 0.2, 0.6, 0.95]) { const d = Math.abs(turnOf(a, p, stepOf(a, p, k)) - k); expect(Math.min(d, 1 - d)).toBeLessThan(1e-6); } });
  it('shows what the hand does to them: first the look, then the smile or the bow', () => {
    const p = people[0], mood = (a, o) => play(a, p, { ...s, hand: true, ...o }).mood; expect(mood('idle', { since: 0.5 })).toBe('hearty'); expect(mood('bow', { good: false, since: 0.5 })).toBe('half'); expect(mood('idle', { good: false, since: 0.5 })).toBe('half');
    expect(play('bow', p, { ...s, good: false, since: 2.5 }).lean).toBeGreaterThan(0.4); expect(play('bow', p, { ...s, good: false, since: 0.4 }).lean).toBeLessThan(0.05);
  });
  it('the holes of a dress are those of the picture that is worn, in the shadow too: the other one is not loaded', () => {
    const dress = people[0].meshes.filter((m) => /human-dress/.test(m.material.customProgramCacheKey?.() ?? '')); expect(dress.length).toBeGreaterThan(0);
    for (const m of dress) { expect(m.customDepthMaterial).toBeTruthy(); for (const [x, lib] of [[m.material, T.ShaderLib.standard], [m.customDepthMaterial, T.ShaderLib.depth]]) { const sh = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; x.onBeforeCompile(sh); const at = sh.fragmentShader.search(/diffuseColor=mix\(diffuseColor,(co|texture2D\(tCold,vMapUv\)),uBad\)/); expect(at).toBeGreaterThan(sh.fragmentShader.indexOf('#include <map_fragment>')); expect(at).toBeLessThan(sh.fragmentShader.indexOf('#include <alphatest_fragment>')); expect(sh.uniforms.tCold.value).toBeTruthy(); expect(sh.uniforms.uBad).toBe(people[0].uniforms.uBad); } }
  });
  it('every material can fade; skin, hair and wool take their colours', () => {
    const p = createHuman(file('human-girl-1')), u = { uNear: { value: 0 } }; let tinted = 0;
    for (const m of new Set(p.meshes.map((o) => o.material))) { fading(m, u); const lib = m.isMeshPhysicalMaterial ? T.ShaderLib.physical : T.ShaderLib.standard, sh = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; m.onBeforeCompile(sh, null); expect(sh.fragmentShader.split('nearGrid()>=uNear').length).toBe(2); expect(sh.uniforms.uNear).toBe(u.uNear); expect(m.customProgramCacheKey()).toMatch(/\|near$/); if (/uTint(Hair|Skin|Wool)(,|\.rgb\*)/.test(sh.fragmentShader.split('void main')[1])) tinted++; }
    expect(tinted).toBeGreaterThanOrEqual(4); p.dispose();
  });
});

describe('in the picture', () => {
  function stage(tier = 'low', failPortrait = false) {
    const sim = new Sim({ land: 'empty' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), align = new AlignMap(), town = addTown(sim, { god: 0, x: 256000, z: 256000 }); align.update(sim, 0, true);
    const ctx = { scene, camera, renderer: null, quality: { ...PRESETS[tier] }, sim, world: {}, align, hand: { x: 0, y: 90, z: 0, visible: false, holding: 0 } }, asked = [], from = { get: async (name, level) => { asked.push(`${name}-${level}`);
      if (failPortrait && level === DIALOGUE) throw Error('missing portrait');
      return unpack(new Uint8Array(readFileSync(new URL('../../public/folk/' + modelFile(name, level, true), import.meta.url))).buffer); }, dispose() {} };
    const view = createPeople(ctx, source, (c, r) => createNear(c, r, { source: from })); let time = 0;
    const w = { sim, ctx, view, asked, near: view.stats.near, folk: view.stats.crowd, add: (x, z, o) => addPerson(sim, town, x * 1000, z * 1000, { days: (30 * YEAR) / DAY, sex: 1, ...o }),
      see(x, z, d) { const y = sim.terrain.heightAt(x * 1000, z * 1000) / 1000; camera.position.set(x, y + 1.6, z + d); camera.lookAt(x, y + 1.2, z); camera.updateMatrixWorld(); },
      frame(dt = 0.05) { time += dt; view.update({ dt, time, alpha: 1, sim, pos: (id) => { const e = sim.get(id); return e && { x: e.x / 1000, y: sim.terrain.heightAt(e.x, e.z) / 1000, z: e.z / 1000 }; } }); },
      async run(n = 40) { for (let i = 0; i < n; i++) { w.frame(); await new Promise((r) => setTimeout(r, 0)); } } };
    return w;
  }
  const levels = (w, id) => { const p = w.near.stats.places.of(id); return p ? p.thing.levels.map((f) => (f?.holder?.visible ? f.uniforms.uNear.value : 0)) : null; };
  it('reserves the original for cinema and dialogue at every age', () => {
    expect([0, 1, DIALOGUE].map((l) => modelFile('boy-2', l, true))).toEqual(['human-boy-2-1.bin', 'mid/human-boy-2.bin', 'human-boy-2.bin']);
    expect([0, 1].map((l) => modelFile('priestess', l))).toEqual(['human-priestess.bin', 'human-priestess-1.bin']);
    for (const n of Object.keys(CAST).filter((n) => n.startsWith('mira-'))) {
      expect([0, 1, DIALOGUE].map((l) => modelFile(n, l, true))).toEqual([`human-${n}-1.bin`, `mid/human-${n}.bin`, `human-${n}.bin`]);
      expect([0, 1].map((l) => modelFile(n, l))).toEqual([`human-${n}.bin`, `human-${n}-1.bin`]);
    }
  });
  it('uses the right Mira when she grows up, including a change during dialogue', async () => {
    const w = stage('high'), mira = w.add(256, 256, { named: 'mira', days: 13 * YEAR / DAY });
    const current = () => w.near.stats.places.of(mira.id);
    try {
      w.see(256, 256, 10); await w.run(45);
      expect(current().person).toBe('mira-13');
      expect(current().thing.levels[1].holder.visible).toBe(true);
      expect(current().thing.levels[1].human.triangles).toBeLessThanOrEqual(10000);
      w.see(256, 256, 2); await w.run(45);
      expect(current().thing.levels[0].holder.visible).toBe(true);
      expect(current().thing.levels[0].human.triangles).toBeLessThan(28000);
      w.ctx.world.voice = { who: 'mira' }; await w.run(40);
      const child = current().thing.levels[DIALOGUE];
      expect(child.holder.visible).toBe(true);
      w.sim.tick++; mira.born = w.sim.tick - 15 * YEAR; await w.run(60);
      expect(current().person).toBe('mira-15');
      expect(current().thing.levels[DIALOGUE].holder.visible).toBe(true);
      expect(child.holder.parent).toBeNull();
      w.ctx.world.voice = null; w.see(256, 256, 10); await w.run(40);
      expect(current().thing.levels[DIALOGUE]).toBeNull();
      expect(current().thing.levels[1].holder.visible).toBe(true);
      expect(w.near.stats.figures.stats.failed.size).toBe(0);
    } finally { w.view.dispose(); }
  });
  it('only upgrades the nearby speaker, fades back and releases the film mesh', async () => {
    const w = stage('high'), a = w.add(256, 256, { named: 'nuri' }), b = w.add(257, 256, { named: 'hromm' });
    const person = (p) => w.near.stats.places.of(p.id).thing;
    w.ctx.world.voice = { who: 'nuri' };
    w.see(256, 256, 10); await w.run(45);
    expect(person(a).levels[DIALOGUE]).toBeUndefined();
    w.see(256, 256, 2); await w.run(60);
    const film = person(a).levels[DIALOGUE];
    expect(film.holder.visible).toBe(true);
    expect(film.human.triangles).toBeGreaterThan(45000);
    expect(person(b).levels[DIALOGUE]).toBeUndefined();
    expect(person(b).levels[0].human.triangles).toBeLessThan(28000);
    w.ctx.world.voice = null; await w.run(4);
    expect(film.holder.visible).toBe(true);
    expect(person(a).levels[0].holder.visible).toBe(true);
    expect(w.near.stats.near).toBe(2);
    await w.run(20);
    expect(person(a).levels[DIALOGUE]).toBeNull();
    expect(film.holder.parent).toBeNull();
    expect(person(a).levels[0].holder.visible).toBe(true);
    w.ctx.world.voice = { who: 'nuri' }; await w.run(35);
    expect(person(a).levels[DIALOGUE].holder.visible).toBe(true);
    w.see(256, 256, 12); await w.run(30);
    expect(person(a).levels[DIALOGUE]).toBeNull();
    expect(person(a).levels[1].holder.visible).toBe(true);
    w.view.dispose();
    expect(w.near.stats.figures.shapes.size).toBe(0);
  });
  it('keeps animating the normal model if a portrait fails to download', async () => {
    const w = stage('high', true), a = w.add(256, 256, { named: 'nuri' });
    w.ctx.world.voice = { who: 'nuri' }; w.see(256, 256, 2);
    await w.run(50);
    expect(w.near.stats.figures.stats.failed.has('priestess-' + DIALOGUE)).toBe(true);
    expect(w.near.stats.places.of(a.id).thing.failed).toBe(false);
    expect(levels(w, a.id)[0]).toBe(1);
    w.view.dispose();
  });
  it('loads before the camera is there and goes from the crowd over the middle to the full face, and back', async () => {
    const phone = stage('low'); const one = phone.add(256, 256); phone.see(256, 256, 80); await phone.run(20); expect(phone.asked).toEqual([]); phone.see(256, 256, 20); await phone.run(20); expect(phone.asked).toContain(`${who(woman(one.id)).person}-1`); // a phone asks for nobody at the overview
    const w = stage('medium'), a = w.add(256, 256), b = w.add(250, 256, { days: (9 * YEAR) / DAY }); const her = who(woman(a.id)).person; w.sim.remove(b); w.see(256, 256, 80); await w.run(20); expect(w.asked.sort()).toEqual([`${her}-0`, `${her}-1`]); // the first one of a land at once, for the shaders
    w.see(256, 256, 20); await w.run(60); expect(levels(w, a.id)).toEqual([0, 0]); expect(w.folk.count).toBe(1);
    const seen = new Set(); w.see(256, 256, 10); for (let i = 0; i < 16; i++) { w.frame(0.04); const [, m] = levels(w, a.id); if (m && Math.abs(m) < 1) { seen.add('both'); expect(w.folk.count).toBe(1); } } await w.run(40); expect(seen.has('both')).toBe(true); expect(levels(w, a.id)).toEqual([0, 1]); expect(w.folk.count).toBe(0);
    w.see(256, 256, 2); await w.run(60); expect(w.asked).toContain(`${her}-0`); expect(levels(w, a.id)).toEqual([1, 0]); expect(w.folk.count).toBe(0);
    const f = w.near.stats.places.of(a.id).thing.levels[0]; expect(f.holder.position.x).toBeCloseTo(256); expect(f.holder.scale.x * f.human.height).toBeGreaterThan(1.5);
    a.anim = 'chop'; a.act = 'work'; w.sim.tick++; await w.run(20); expect(levels(w, a.id)).toEqual([1, 0]); expect(w.folk.count).toBe(0);
    let shaft = 0; w.ctx.scene.getObjectByName('near people').traverseVisible((x) => { if (x.geometry?.type === 'CylinderGeometry') shaft++; }); expect(shaft).toBe(1); // the axe is in the hand
    a.anim = 'stand'; a.act = 'idle'; w.sim.tick++; await w.run(20); expect(levels(w, a.id)).toEqual([1, 0]);
    w.see(256, 256, 90); await w.run(20); expect(levels(w, a.id)).toEqual([0, 0]);
    w.view.dispose(); expect(w.ctx.scene.children.length).toBe(0);
  });
  it('two at one place are shown beside each other; the pointer and the hand find the one that is seen', async () => {
    const w = stage('low'), l = [0, 1, 2].map(() => w.add(280, 262)); for (const p of l) Object.assign(p, { act: 'work', anim: 'pray', path: null }); w.see(280, 262, 6); await w.run(5);
    const where = l.map((p) => { const s = shown.get(p.id); return s ? [s.x, s.z] : [p.x / 1000, p.z / 1000]; }); expect(where[0]).toEqual([280, 262]); expect(shown.has(l[0].id)).toBe(false);
    for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) if (i < j) expect(Math.hypot(where[i][0] - where[j][0], where[i][1] - where[j][1])).toBeGreaterThan(0.45);
    // From all sides, a little from above: whoever is not hidden behind another is hit at the middle of the body
    let asked = 0; for (let k = 0; k < 24; k++) for (const [i, [x, z]] of where.entries()) {
      const a = (k * Math.PI) / 12, ex = x + Math.sin(a) * 8, ez = z + Math.cos(a) * 8, y = w.sim.terrain.heightAt(x * 1000, z * 1000) / 1000 + 0.9, d = Math.hypot(8, 3), ray = { ox: ex, oy: y + 3, oz: ez, dx: (x - ex) / d, dy: -3 / d, dz: (z - ez) / d };
      if (where.some(([u, v], j) => j !== i && Math.abs((u - x) * Math.cos(a) - (v - z) * Math.sin(a)) < 0.3)) continue; asked++; expect(pickEntity(ray, w.sim, { kinds: ['person'] })?.id, `${i} from ${k}`).toBe(l[i].id);
    }
    expect(asked).toBeGreaterThan(20);
    // Walks on: back to the place of the simulation, and in the hand at once
    l[1].heldBy = 1; w.sim.tick++; w.ctx.hand.holding = l[1].id; await w.run(2); expect(shown.has(l[1].id)).toBe(false);
    for (let i = 0; i < 30; i++) { l[2].x += 100; l[2].anim = 'walk'; w.sim.tick++; w.frame(0.1); } expect(shown.has(l[2].id)).toBe(false); w.view.dispose(); expect(shown.size).toBe(0);
  });
  it('the hands are where they belong whatever way somebody faces', async () => {
    const w = stage('medium'), a = w.add(256, 256); a.anim = 'chop'; a.act = 'work'; w.see(256, 256, 2.5); const hands = [];
    for (const rot of [0, 700, 1400, 2048, 2700, 3500]) { a.rot = rot; w.sim.tick++; await w.run(50); const { holder, human } = w.near.stats.places.of(a.id).thing.levels[0]; expect(holder.visible).toBe(true); holder.updateMatrixWorld(true); hands.push(holder.worldToLocal(human.bones.handR.getWorldPosition(new T.Vector3()))); }
    for (const h of hands) expect(h.z, hands.map((x) => x.z.toFixed(2)).join()).toBeGreaterThan(0.05); w.view.dispose();
  });
  it('keeps its limits with a crowd before the camera, and frees everything with the land', async () => {
    const w = stage(); for (let i = 0; i < 24; i++) w.add(250 + (i % 6) * 2.4, 250 + Math.floor(i / 6) * 2.4, i % 3 ? {} : { days: (9 * YEAR) / DAY });
    const before = new Set(textures.all.keys());
    for (const [x, d] of [[250, 3], [262, 3], [256, 9], [250, 2]]) { w.see(x, 256, d); await w.run(50); const { near, middle, places } = w.near.stats; expect(near).toBeLessThanOrEqual(LIMITS.low.near); expect(places.list.length).toBeLessThanOrEqual(LIMITS.low.loaded); expect(near + middle).toBeGreaterThan(0); }
    const m = w.near.stats.figures.memory(); expect(m.people).toBeGreaterThan(0); expect(m.shape).toBeGreaterThan(1);
    w.view.rebuild(); expect(w.near.stats.places.list.length).toBe(0); expect(w.near.stats.figures.shapes.size).toBe(0); expect(w.near.stats.figures.memory()).toEqual({ people: 0, shape: 0, picture: 0 }); expect(textures.all.size).toBeLessThanOrEqual(before.size);
    await w.run(30); expect(w.near.stats.places.list.length).toBeGreaterThan(0); w.view.dispose();
  });
  it('a missing file is no accident: the citizen stays in the crowd', async () => {
    const w = stage(), n = createNear(w.ctx, w.ctx.scene, { source: { get: async () => { throw new Error('404'); }, dispose() {} } }), r = { id: 1, k: 0.3, size: 0.97, years: 30, type: 'woman', people: 'lindra', variant: 0, p: { sex: 1, mood: 60 } }, warn = console.warn; console.warn = () => {};
    for (let i = 0; i < 9; i++) { n.begin(0.05, i * 0.05); n.meet(r, { x: 0, y: 0, z: 0 }, 3); expect(n.show(r, { x: 0, y: 0, z: 0 }, 0, 'idle', 'none', 0, 0, 1, undefined, 0, false)).toBe(16); n.end(); await new Promise((q) => setTimeout(q, 0)); }
    console.warn = warn; expect(n.stats.figures.stats.failed.size).toBeGreaterThan(0); n.dispose(); w.view.dispose();
  });
  it('without a worker (tests, old browsers) there is only the crowd', () => { const w = stage(); expect(createNear(w.ctx, w.ctx.scene)).toBe(null); w.view.dispose(); });
});
