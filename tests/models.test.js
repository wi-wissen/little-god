import { describe, expect, it } from 'vitest';
import { building, PEOPLES, TYPES } from '../src/render/models/buildings/index.js';
import { bring } from '../src/render/models/folk/animals/index.js';
import { TYPES as FOLK } from '../src/render/models/folk.js';
import { TYPES as PROPS } from '../src/render/models/props.js';

await bring();

const LIMIT = { villa: 10700, house: 8250, hut: 5600, cottage: 10700, manor: 15000, altar: 20400, tower: 13600, wonder: 41700, temple: 39400, amphitheatre: 19600, field_tile: 220, field_scarecrow: 700 };

/** Props with more than 500 triangles, and types with more than one variant. */
const PROP_LIMIT = { cat: 600, chicken: 600, dove: 600, /* near models of folk/animals */ scaffold: 900, ship: 1500, relic_table: 3000, turfhut: 3000, cleftfingers: 2200, clefthand: 3000, /* one of them, in land 8 */ breadstand: 800, housebacks: 750, rainwell: 950, mill: 900, sackcart: 1700, /* one of each, in lands 3, 5 and 6 */ crown: 1700 /* worn by a creature, one at most */ }, VARIANTS = { step: 3, ship: 2, pile_food: 5, pile_wood: 5, pile_ore: 5, flag_role: 5, scaffold: 4, rubble: 3, relic_table: 4 };

function check(model, limit) {
  expect(model.parts.length).toBeGreaterThan(0);
  expect(model.parts.length).toBeLessThanOrEqual(5);
  expect(model.size.every((v) => v > 0)).toBe(true);
  expect(model.door).toHaveLength(2);
  expect(Array.isArray(model.fires)).toBe(true);
  let triangles = 0;
  for (const { geometry, material } of model.parts) {
    expect(material).toBeTruthy();
    triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
    for (const k in geometry.attributes) expect(geometry.attributes[k].array.some(Number.isNaN), k).toBe(false);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox.min.y).toBeGreaterThan(-3);
  }
  expect(triangles).toBeLessThanOrEqual(limit);
}

describe('models', () => {
  it('a type without a model gives a block', () => check(building('nothing'), 100));
  it('only crop and scarecrow make up a field', () => {
    expect(Object.keys(TYPES).filter((k) => k.startsWith('field')).sort()).toEqual(['field_scarecrow', 'field_tile']);
  });
  it.each(Object.keys(TYPES))('building %s stands for every people', (type) => {
    for (const people of PEOPLES) for (const level of type.startsWith('field') ? [0, 1, 2, 3] : [0]) check(building(type, people, level), LIMIT[type] ?? (type.startsWith('wonder') ? LIMIT.wonder : 14400));
  });
  it('wonder_siren reaches out over the approach, also in the distant silhouette', () => {
    for (const far of [false, true]) {
      const model = building('wonder_siren', 'lindra', 0, { far });
      expect(model.door).toEqual([0, 13]);
      expect(model.spots).toHaveLength(4);
      for (const side of [-1, 1]) {
        const reaches = model.parts.some(({ geometry }) => {
          const p = geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            if (p.getX(i) * side > 8 && p.getY(i) > 24 && p.getZ(i) > 4) return true;
          }
          return false;
        });
        expect(reaches).toBe(true);
      }
    }
  });
  if (Object.keys(FOLK).length) it.each(Object.keys(FOLK))('person %s', (type) => { for (const people of PEOPLES) check(FOLK[type](people, 0), 1200); });
  if (Object.keys(PROPS).length) it.each(Object.keys(PROPS))('prop %s', (type) => {
    for (let v = 0; v < (VARIANTS[type] ?? 1); v++) check(PROPS[type](v), PROP_LIMIT[type] ?? (/^(orb|relic)_/.test(type) ? 900 : 500));
  });
});
