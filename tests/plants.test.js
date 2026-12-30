import { describe, expect, it } from 'vitest';
import { packed } from '../src/render/models/buildings/index.js';

const make = (type, cards, far = false) => packed({ type, people: 'lindra', level: 0, far, cards }).model.parts;

describe('plants of the buildings', () => {
  it('have one set of attributes on every leaf part, so that a town can batch them', () => {
    const sets = ['manor', 'planter', 'graveyard', 'market_plants', 'temple', 'altar', 'wonder_worldtree'].map((type) => {
      const leaf = make(type, true).filter((p) => p.material === 'leaf'); expect(leaf, type).toHaveLength(1);
      return leaf[0].attributes.map(([k, a]) => `${k}${a.size}${a.norm}${a.array.constructor.name}`).sort().join();
    });
    expect(new Set(sets).size).toBe(1);
  });
  it('are closed volumes without pictures on low quality and far away', () => {
    for (const type of ['manor', 'planter', 'temple']) {
      expect(make(type, false).some((p) => p.material === 'leaf'), type).toBe(false);
      expect(make(type, true, true).map((p) => p.material), type).toEqual(['far']);
    }
  });
});
