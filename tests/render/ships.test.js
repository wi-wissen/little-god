import { describe, it, expect } from 'vitest';
import * as T from 'three';
import { AWAY, BERTHS, createShips, headingOf, landing, sail } from '../../src/render/views/ships.js';
import { prop } from '../../src/render/modelSource.js';
import { propsOf } from '../../src/sim/systems/goals.js';
import { ENVOYS } from '../../src/sim/data/lands/lake.js';
import { Sim } from '../../src/sim/sim.js';

const sim = new Sim({ land: 'lake', seed: 1, options: { story: 1 } }), { Pash } = sim.def.places, X = Pash.x / 1000, Z = Pash.z / 1000, AT = 15000;
/** The story as it stands: at sea, ashore, over */
const story = (boats) => { sim.sys.goals.boats = boats; }, SEA = { n: 1, list: [{ at: AT, n: 15, to: 'town' }], met: 0 }, ASHORE = { n: 1, list: [], met: 0, out: { 9: ['town', AT + ENVOYS.stay] } }, OVER = { n: 1, list: [], met: 0, out: {} };
const open = (tier = 'high') => createShips({ sim, scene: new T.Scene(), quality: { tier }, world: {} });
const at = (view, tick, alpha = 1) => { sim.tick = tick; view.update({ dt: 0.016, time: 1, alpha }); return view.stats.ships.map((s) => ({ ...s })); };
/** Everything a landing goes through, at the given ticks */
const boatsAt = (tick) => (tick < AT ? SEA : tick < AT + ENVOYS.stay + 80 ? ASHORE : OVER);
const run = (view, from, to, step) => { const list = []; for (let t = from; t <= to; t += step) { story(boatsAt(t)); list.push([t, at(view, t), view.stats.now]); } return list; };

describe('ships of the envoys', () => {
  it('come a minute before, stay as long as the troop and are gone again', () => {
    const v = open(); story(undefined); at(v, 100); expect(v.stats.now).toBeNull(); expect(landing(sim)).toBeNull();
    story(SEA); const far = at(v, AT - ENVOYS.warn + 1); expect(v.stats.now.at).toBe(AT); for (const s of far) { expect(s.x).toBeGreaterThan(250); expect(s.sunk).toBeGreaterThan(0.99); }
    const there = at(v, AT); there.forEach((s, i) => { expect([s.x, s.z]).toEqual(BERTHS[i].slice(0, 2)); expect(s.sunk).toBe(0); });
    story(ASHORE); expect(at(v, AT + 300)).toEqual(there);
    // The troop is dead: they wait their time all the same
    story(OVER); expect(at(v, AT + 2000)).toEqual(there);
    at(v, AT + ENVOYS.stay); at(v, AT + ENVOYS.stay + AWAY / 2).forEach((s, i) => { expect(s.x).toBeGreaterThan(BERTHS[i][0] + 20); expect(s.turn).toBe(1); });
    at(v, AT + ENVOYS.stay + AWAY + 5); expect(v.stats.now).toBeNull();
  });
  it('never jump, not at fourfold speed either, and lie right after loading', () => {
    for (const step of [1, 4]) { let was = null; for (const [t, ships] of run(open(), AT - ENVOYS.warn + 1, AT + ENVOYS.stay + 80 + AWAY - 4, step)) { if (was) ships.forEach((s, i) => expect(Math.hypot(s.x - was[i].x, s.z - was[i].z), `tick ${t}`).toBeLessThan(1.2 * step)); was = ships; } }
    for (const t of [AT - 300, AT - 5, AT + 40, AT + ENVOYS.stay - 1]) { const old = run(open(), AT - ENVOYS.warn + 1, t, 1).at(-1)[1], fresh = open(); story(boatsAt(t)); expect(at(fresh, t)).toEqual(old); }
    const v = open(); story(ASHORE); at(v, AT + 10); v.rebuild(); expect(v.stats.now).toBeNull(); story(SEA); at(v, AT - 2 * ENVOYS.warn); v.rebuild(); story(OVER); at(v, AT); expect(v.stats.now).toBeNull();
  });
  it('have water under the keel all the way, and keep clear of each other', () => {
    const under = (x, z) => sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000, ways = [];
    for (let t = -ENVOYS.warn; t <= 0; t += 5) ways.push(BERTHS.map((b) => sail(b, t, -1))); for (let l = 0; l <= AWAY; l += 5) ways.push(BERTHS.map((b) => sail(b, 1, l)));
    for (const ships of ways) { ships.forEach((s) => { if (X + s.x < 512) expect(under(X + s.x, Z + s.z)).toBeLessThan(-3); }); for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) expect(Math.hypot(ships[a].x - ships[b].x, ships[a].z - ships[b].z)).toBeGreaterThan(13); }
  });
  it('touch neither the rowing boats at the beach nor each other, not while they turn either', () => {
    const line = (x, z, yaw, from, to) => Array.from({ length: 10 }, (_, i) => from + ((to - from) * i) / 9).map((k) => [x + Math.sin(yaw) * k, z + Math.cos(yaw) * k]), near = (a, b) => Math.min(...a.flatMap(([x, z]) => b.map(([u, v]) => Math.hypot(x - u, z - v))));
    const boats = propsOf(sim).filter((p) => p.type === 'boat' && Math.abs(p.x - Pash.x) < 20000 && Math.abs(p.z - Pash.z) < 20000).map((p) => line(p.x / 1000 - X, p.z / 1000 - Z, (p.rot * Math.PI) / 2048, -3, 3)); expect(boats).toHaveLength(2);
    let boat = 99, ship = 99; const look = (ships) => { const hulls = ships.map((s, i) => line(s.x, s.z, headingOf(s, i), -8, 10)); hulls.forEach((h, i) => { for (const b of boats) boat = Math.min(boat, near(h, b)); for (let k = 0; k < i; k++) ship = Math.min(ship, near(h, hulls[k])); }); };
    for (let t = -ENVOYS.warn; t <= 0; t += 4) look(BERTHS.map((b) => sail(b, t, -1))); for (let l = 0; l <= AWAY; l += 4) look(BERTHS.map((b) => sail(b, 1, l)));
    expect(boat).toBeGreaterThan(5); expect(ship).toBeGreaterThan(6);
  });
  it('are grey, beside the bright one of the merchants, and light', () => {
    const colour = (model) => { let most = 0; for (const { geometry: { attributes: { color: c } } } of model.parts) for (let i = 0; i < c.count; i++) most = Math.max(most, Math.max(c.getX(i), c.getY(i), c.getZ(i)) - Math.min(c.getX(i), c.getY(i), c.getZ(i))); return most; };
    expect(colour(prop('ship', 1))).toBeLessThan(0.07); expect(colour(prop('ship'))).toBeGreaterThan(0.4);
    expect(prop('ship', 1).parts.reduce((n, { geometry: g }) => n + (g.index?.count ?? g.attributes.position.count) / 3, 0) * BERTHS.length).toBeLessThan(5000);
  });
});
