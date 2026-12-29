// Silent labels in land 1: what a stack of firewood costs, what the last harvester means, whose luggage it is.
import { describe, expect, it } from 'vitest';
import { notesOf } from '../../src/game/notes.js';
import { DICTS } from '../../src/i18n/index.js';
import { BEACH } from '../../src/sim/data/lands/beach.js';
import { Sim } from '../../src/sim/sim.js';
import { questsOf } from '../../src/sim/systems/goals.js';
import { addRelic } from '../../src/sim/systems/relics.js';

const begin = () => { const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }); sim.run(30); return sim; };
const seen = (sim, p = { x: 500, z: 500 }) => notesOf({ sim, god: 0 }, [p]).map((n) => n.id), hand = (sim, e) => { sim.command({ type: 'hand', god: 0, x: e.x, z: e.z }); sim.run(1); };

describe('labels in land 1', () => {
  it('firewood: at the house whose fire goes out, when the hand touches the stack and when it carries it', () => {
    const sim = begin(), e = [...sim.all('pile')].find((p) => p.named === 'firewood1'), b = sim.get(e.kept);
    expect(seen(sim)).toEqual([]); hand(sim, e); expect(notesOf({ sim, god: 0 }, [{ x: 500, z: 500 }])).toMatchObject([{ id: 'firewood', x: b.x / 1000, z: b.z / 1000, mark: 1 }]);
    sim.command({ type: 'grab', god: 0, target: e.id }); sim.run(1); hand(sim, sim.def.places.Pbeach); expect(seen(sim)).toEqual(['firewood']);
    for (const l of ['de', 'en']) expect(DICTS[l]['note.firewood']).toContain(String(BEACH.firewood));
  });
  it('the last one from the field, only while something is being built', () => {
    const sim = begin(), folk = sim.list('person').filter((p) => !p.named), field = sim.list('building').find((b) => b.type === 'field'), [a, b] = folk;
    for (const p of sim.list('person')) if (p.job === 'farmer') Object.assign(p, { job: '', place: 0 });
    for (const p of [a, b]) Object.assign(p, { job: 'farmer', place: field.id });
    a.heldBy = 0; sim.gods[0].hand.holds = a.id; expect(seen(sim)).toEqual([]);
    sim.list('building').find((x) => x.type === 'villa').site = { wood: 0, ore: 0, work: 0 }; expect(seen(sim)).toEqual([]);
    b.place = 0; expect(seen(sim)).toEqual(['harvest']);
  });
  it('of luggage and bottle the closer one', () => {
    const sim = begin(), { Pbeach: P } = sim.def.places; addRelic(sim, 'luggage', P.x, P.z); addRelic(sim, 'bottle', P.x + 6000, P.z);
    expect(seen(sim, { x: P.x / 1000, z: P.z / 1000 })).toEqual(['luggage']); expect(seen(sim, { x: P.x / 1000 + 6, z: P.z / 1000 })).toEqual(['bottle']); expect(seen(sim)).toEqual([]);
  });
  it('the basket for the crossing: its tag, and in the hand what will be missing; Bero: how high, then how long', () => {
    const sim = begin(), { Phill: P } = sim.def.places, bero = [...sim.all('person')].find((p) => p.named === 'bero'), e = addRelic(sim, 'ration', 260000, 312000), note = (p) => notesOf({ sim, god: 0 }, [p ?? { x: 500, z: 500 }]);
    expect(note({ x: 260, z: 312 })).toMatchObject([{ text: 'l1.ration' }]); e.heldBy = 0; sim.gods[0].hand.holds = e.id; expect(note()).toMatchObject([{ text: 'ration', params: { n: BEACH.basket }, mark: 1 }]);
    delete e.heldBy; bero.heldBy = 0; sim.gods[0].hand.holds = bero.id; expect(note()).toEqual([]); const { rows } = sim.sys.goals; rows.q1.s = 1; Object.assign(rows['q1.g'], { s: 1, n: [0, 0, 0] });
    expect(note()).toMatchObject([{ text: 'mark', x: P.x / 1000 }]); rows.reached.s = 2; expect(note()).toMatchObject([{ text: 'still' }]); rows.aloft.s = 2; expect(note()).toEqual([]);
    for (const l of ['de', 'en']) for (const k of ['l1.ration', 'note.ration', 'note.mark', 'note.still']) expect(DICTS[l][k], `${l} ${k}`).toBeTruthy();
  });
  it('what is asked for and where it belongs, long before anything is in the hand', () => {
    const sim = begin(), { rows } = sim.sys.goals, all = () => notesOf({ sim, god: 0 }, [{ x: 500, z: 500 }]), names = () => all().map((n) => n.text); expect(names()).toEqual([]); // the lessons need no place
    sim.command({ type: 'skipSteps', god: 0 }); sim.run(15); expect(names()).toEqual(['point.table', 'point.square']); for (const n of all()) expect([n.aim, n.mark]).toEqual([1, 1]);
    const t = sim.list('relic').find((r) => r.relic === 'table'); sim.command({ type: 'grab', god: 0, target: t.id }); sim.run(2); expect(names()).toEqual(['point.square']);
    const step = (id) => { for (const r of ['t1', 't2', 't3', 't4', 't5', 't6']) Object.assign(rows[r], { s: r === id ? 1 : r < id ? 2 : 0, at: sim.tick }); return names(); };
    delete t.heldBy; sim.gods[0].hand.holds = 0;
    expect(step('t2')).toEqual(['point.tree', 'point.centre']); expect(step('t3')).toEqual(['point.plot', 'point.plot']); expect(notesOf({ sim, god: 0, hud: { tool: 'place' } }, [])).toEqual([]); // the outline shows its own places
    expect(step('t4')).toEqual(['point.creature']); expect(step('t5')).toEqual(['point.field', 'point.woods']); expect(step('t6')).toEqual(['point.altar']);
    for (const q of questsOf(sim)) for (const p of q.points ?? []) for (const l of ['de', 'en']) expect(DICTS[l][`point.${p.id}`], p.id).toBeTruthy();
  });
});
