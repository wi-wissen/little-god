import { describe, expect, it } from 'vitest';
import { hostile, setStance, stanceOf } from '../../src/sim/relations.js';

const make = () => ({ tick: 100, gods: [{}, {}, {}], events: [], emit(type, e) { this.events.push({ type, ...e }); } });

describe('relations', () => {
  it('starts at war and changes on both sides', () => {
    const sim = make();
    expect(stanceOf(sim, 0, 1)).toBe('war');
    setStance(sim, 0, 1, 'friend');
    expect([stanceOf(sim, 0, 1), stanceOf(sim, 1, 0), stanceOf(sim, 0, 2)]).toEqual(['friend', 'friend', 'war']);
    expect(hostile(sim, 1, 0)).toBe(false);
    expect(sim.events).toHaveLength(1);
  });
  it('ends a truce by itself', () => {
    const sim = make();
    setStance(sim, 0, 1, 'truce', 50);
    expect(hostile(sim, 0, 1)).toBe(false);
    sim.tick = 150;
    expect(hostile(sim, 0, 1)).toBe(true);
  });
  it('treats neutral towns as free to attack and oneself not', () => {
    const sim = make();
    expect(hostile(sim, 0, -1)).toBe(true);
    expect(hostile(sim, 0, 0)).toBe(false);
  });
});
