// What will come of a deed that nobody can undo: shown at its target before the order is given (game/forecast.js).
import { afterEach, describe, expect, it } from 'vitest';
import { FORECASTS, TWICE, WAITS, foretell } from '../../src/game/forecast.js';
import { notesOf } from '../../src/game/notes.js';
import { orderCreature } from '../../src/game/tools/creature.js';
import { DICTS } from '../../src/i18n/index.js';
import { Sim } from '../../src/sim/sim.js';

const own = FORECASTS.fjell;
afterEach(() => { FORECASTS.fjell = own; });
/** Land 3 with one neighbour whose end is announced; the creature is chosen, the hand points at whoever is given */
function begin() {
  const sim = new Sim({ land: 'fjell', seed: 1, options: { story: 1 } }); for (let i = 0; i < 10; i++) sim.step();
  const folk = [...sim.all('person')], veit = folk.find((p) => !p.named), other = folk.find((p) => !p.named && p !== veit), c = [...sim.all('creature')].find((x) => x.god === 0), sent = [];
  const g = { sim, god: 0, hud: { creature: { id: c.id }, selected: c.id }, handControl: { ground: { x: 1, z: 1 }, entity: null, pointer: { touch: false } }, command: (type, data) => sent.push({ type, ...data }) };
  sim.check = () => null;
  FORECASTS.fjell = [(_, { sim: s, order }) => (order.type === 'creatureUse' && order.target === veit.id && s.get(veit.id) ? { text: 'l3.preview', at: veit } : null)];
  return { sim, g, veit, other, sent, notes: () => notesOf(g, [{ x: 0, z: 0 }]) };
}

describe('before what cannot be undone', () => {
  it('the first tap shows what will come, the second one gives the order', () => {
    const { sim, g, veit, sent, notes } = begin();
    expect([orderCreature(g, veit.id), sent]).toEqual([true, []]);
    expect(notes()).toMatchObject([{ text: 'l3.preview', mark: 1, more: 'note.again', x: veit.x / 1000 }]);
    sim.tick += TWICE - 1; orderCreature(g, veit.id); expect(sent).toEqual([]); // a double tap is not an answer
    sim.tick += 1; orderCreature(g, veit.id); expect(sent).toEqual([{ type: 'creatureUse', target: veit.id }]); expect(notes()).toEqual([]);
  });
  it('is forgotten after a while and by another order, and nobody else is asked twice', () => {
    const { sim, g, veit, other, sent, notes } = begin();
    orderCreature(g, veit.id); sim.tick += WAITS + 1; expect(notes()).toEqual([]); orderCreature(g, veit.id); expect(sent).toEqual([]);
    sim.tick += 10; orderCreature(g, other.id); expect(sent).toEqual([{ type: 'creatureUse', target: other.id }]);
    orderCreature(g, veit.id); expect(sent.length).toBe(1);
  });
  it('with the mouse it is there as soon as the hand points at the target; a finger has to tap', () => {
    const { g, veit, other, notes } = begin(); g.handControl.entity = { entity: veit };
    expect(notes()).toMatchObject([{ text: 'l3.preview' }]); expect(notes()[0].more).toBe(undefined);
    g.handControl.pointer.touch = true; expect(notes()).toEqual([]);
    g.handControl.pointer.touch = false; g.handControl.entity = { entity: other }; expect(notes()).toEqual([]);
    g.handControl.entity = { entity: veit }; g.hud.selected = 0; expect(notes()).toEqual([]);
  });
  it('whoever is gone is not announced, and the order goes on as usual', () => {
    const { sim, g, veit } = begin(); sim.remove(veit); expect(foretell(g, { type: 'creatureUse', target: veit.id })).toBe(false);
  });
  it('has words in both languages', () => { for (const l of ['de', 'en']) for (const k of ['l3.preview', 'note.again']) expect(DICTS[l][k], `${l} ${k}`).toBeTruthy(); });
});
