import { beforeEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { DAY } from '../../src/sim/fixed.js';
import { YEAR } from '../../src/sim/data/people.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { source } from '../../src/render/modelSource.js';
import { BatchPool, batchesOf, packed } from '../../src/render/town/batch.js';
import { HOME_LIGHT } from '../../src/render/town/material.js';
import { LIT, atHome, createWindows, litOf } from '../../src/render/town/windows.js';

describe('light behind the windows', () => {
  let sim, town, house, people, recs, pool, set, win;
  beforeEach(() => {
    sim = new Sim({ land: 'empty' }); town = addTown(sim, { god: 0, x: 256000, z: 256000 }); house = addBuilding(sim, town, 'house', 270000, 256000); const works = addBuilding(sim, town, 'tavern', 290000, 256000);
    people = [0, 1, 2, 3].map((i) => addPerson(sim, town, 268000 + i * 500, 262000, { days: (30 * YEAR) / DAY, home: house.id }));
    set = batchesOf(new T.Scene()); pool = new BatchPool(set, source.building('house')); const other = new BatchPool(set, source.building('tavern'));
    for (const p of [pool, other]) { p.begin(); p.putMatrix(new T.Matrix4(), 0.25); p.flush(); }
    recs = new Map([[house.id, { id: house.id, b: house, own: [pool, 0] }], [works.id, { id: works.id, b: works, own: [other, 0], other }]]); win = createWindows({ sim }, recs);
  });
  const go = (s) => { for (let t = 0; t < s; t += 0.1) win.update(0.1); };
  it('counts who is inside, not who is on the way', () => {
    expect(atHome(sim).size).toBe(0); people[0].door = [1, 1]; people[1].act = 'sleep'; expect([...atHome(sim)]).toEqual([[house.id, 1]]);
    expect([0, 1, 2, 3, 9].map(litOf)).toEqual([...LIT, 1]); expect(litOf(undefined)).toBe(0);
  });
  it('an empty home is dark, the first one lights it softly, more people more; other houses keep their light', () => {
    go(1); expect(pool.dark[0]).toBe(1); expect(recs.get([...recs.keys()][1]).other.dark[0]).toBe(0);
    people[0].door = [1, 1]; let last = 1; for (let i = 0; i < 40; i++) { win.update(0.1); expect(last - pool.dark[0]).toBeGreaterThanOrEqual(0); expect(last - pool.dark[0]).toBeLessThan(0.15); last = pool.dark[0]; } expect(last).toBeCloseTo(1 - LIT[1], 1);
    for (const p of people) p.door = [1, 1]; go(3); expect(pool.dark[0]).toBe(0); for (const p of people) delete p.door; go(3); expect(pool.dark[0]).toBe(1);
  });
  it('is there at once after loading, comes back when a pool was filled again, and sends nothing while nothing changes', () => {
    for (const p of people) p.door = [1, 1]; win.update(0.1); expect(pool.dark[0]).toBe(0); for (const p of people) delete p.door; go(3);
    pool.begin(); pool.putMatrix(new T.Matrix4(), 0.25); pool.flush(); expect(pool.dark[0]).toBe(0); win.update(0.1); expect(pool.dark[0]).toBe(1);
    let sent = 0; const old = pool.darken; pool.darken = function (...a) { sent++; return old.apply(this, a); }; go(3); expect(sent).toBe(0);
  });
  it('alignment and light share a number without loss, also after the mood has changed', () => {
    for (const a of [0, 0.25, 0.7, 1]) for (const d of [0, 0.25, 1]) { const x = packed(a, d), away = Math.floor(x * 0.5); expect(x - 2 * away).toBeCloseTo(a, 6); expect(away / 16).toBeCloseTo(d, 6); }
    go(1); const { batch, ids } = pool.parts[0], c = new T.Vector4(); batch.getColorAt(ids[0], c); expect(c.x).toBeCloseTo(32.25, 5); pool.align[0] = 0.5; pool.send(0); batch.getColorAt(ids[0], c); expect(c.x).toBeCloseTo(32.5, 5);
  });
  it('the simulation is only read', () => { people[0].door = [1, 1]; const before = JSON.stringify([...sim.all('person')]); go(5); expect(JSON.stringify([...sim.all('person')])).toBe(before); });
  it('every material of a house with lit windows asks for it, near and far', () => {
    new BatchPool(set, source.far('house')); let asked = 0;
    for (const b of set.all.values()) {
      const lib = T.ShaderLib.standard, s = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; b.material.onBeforeCompile(s, null);
      if (!s.fragmentShader.includes('uNight')) continue; asked++;
      for (const x of Object.values(HOME_LIGHT)) expect(s.fragmentShader).toContain(x); expect(s.fragmentShader.split('homeLit()').length).toBe(5); expect(s.fragmentShader.indexOf('varying vec4 vDark')).toBeLessThan(s.fragmentShader.indexOf('float homeLit'));
      expect(s.vertexShader.split('vHome =').length).toBe(3); expect(s.vertexShader).toContain('varying float vHome;');
    }
    expect(asked).toBeGreaterThan(1);
  });
});
