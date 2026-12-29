// The bright circles of land 1 keep their word: whoever hangs over one, seen from any side and height, is not taken for somebody else's: neither sacrificed nor sent away.
import { describe, expect, it } from 'vitest';
import { aimAt } from '../../src/game/aim.js';
import { pickEntity, pickGround } from '../../src/game/pick.js';
import { Sim } from '../../src/sim/sim.js';
import { questsOf } from '../../src/sim/systems/goals.js';
import { makeEngine } from './helpers.js';

const M = 1000;
function at(step) {
  const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }); sim.run(20);
  for (const r of ['t01', 't02', 't03', 't1', 't2', 't3', 't4', 't5', 't6']) Object.assign(sim.sys.goals.rows[r], { s: r === step ? 1 : r.length > 2 || r < step ? 2 : 0, at: sim.tick, up: [0, sim.tick] });
  return { sim, points: questsOf(sim).find((q) => q.id === step).points };
}
/** Sixteen places in a circle and its middle */
const inside = ({ x, z, r }) => [[0, 0], ...[0.5, 0.95].flatMap((f) => Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4) * f, Math.cos((i * Math.PI) / 4) * f]))].map(([a, b]) => ({ x: Math.round(x + a * r), z: Math.round(z + b * r) }));

describe('what is let go in a bright circle', () => {
  it('at the altar: nobody hangs over the bowl, with the mouse from no side; under a finger things hang higher, there from where the land is first seen', () => {
    const { sim, points: [spot] } = at('t6'), g = makeEngine({ sim, dist: 90 }), p = sim.list('person').find((q) => !q.named); expect(spot.id).toBe('altar');
    for (const touch of [false, true]) for (const yaw of touch ? [0] : [0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.6]) for (const pitch of [0.6, 0.75, 1.1]) for (const dist of [40, 90, 120]) {
      g.rig.lookAt(spot.x / M, spot.z / M, { dist, instant: true }); Object.assign(g.rig, { yaw, pitch }); g.rig.update(0);
      for (const c of inside(spot)) {
        const [px, py] = g.screen(c.x / M, sim.terrain.heightAt(c.x, c.z) / M, c.z / M), ray = g.rig.ray(...g.input.ndc(px, py)), ground = pickGround(ray, sim.terrain);
        const aim = aimAt(ray, sim, 0, p, { ground, wall: pickEntity(ray, sim, { ground, kinds: ['building'] }), slack: g.rig.pixel(800) * (touch ? 24 : 5), clear: (s) => Math.min(9, Math.max(2.2, s * 0.035)) * (touch ? 1.7 : 1) });
        expect(aim.altar, JSON.stringify({ touch, yaw, pitch, dist, c })).toBe(0);
      }
    }
  });
});
