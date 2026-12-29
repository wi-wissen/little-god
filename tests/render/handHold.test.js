import { beforeEach, describe, expect, it } from 'vitest';
import * as T from 'three';
import { HANG, sizeOfAnimal } from '../../src/render/heldAnimal.js';
import { beast, bring } from '../../src/render/models/folk/animals/index.js';
import { DAY } from '../../src/sim/fixed.js';
import { ANIMALS } from '../../src/sim/data/animals.js';
import { ASIDE, asideAt, createHand, graspOf } from '../../src/render/views/hand.js';
import { addTown } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';

const DEG = Math.PI / 180;
/** A hand at (256, y, 250) and a camera that looks at it from `pitch` degrees above the horizon and from the direction `yaw`. */
function scene() {
  const sim = new Sim({ land: 'empty', seed: 3 }); addTown(sim, { god: 0, x: 256000, z: 230000 }); sim.step();
  const man = sim.add({ kind: 'person', x: 256000, z: 250000 }), camera = new T.PerspectiveCamera(), root = new T.Scene(), y = sim.terrain.heightAt(256000, 250000) / 1000 + 4, hand = { visible: true, pose: 'grab', holding: 0, x: 256, y, z: 250, at: { x: 256, y: y + 1.8, z: 250 } };
  const view = createHand({ sim, scene: root, camera, god: 0, hand, world: {} }), model = root.children.find((o) => o.isGroup);
  const look = (pitch, yaw = 0, dist = 14) => { const { at } = hand; camera.position.set(at.x + Math.sin(yaw) * Math.cos(pitch * DEG) * dist, at.y + Math.sin(pitch * DEG) * dist, at.z + Math.cos(yaw) * Math.cos(pitch * DEG) * dist); };
  const run = (s, each = () => {}) => { for (let i = 0; i < s * 60; i++) { each(i); view.update({ dt: 1 / 60, sim }); } };
  /** Turn against the line from the eye to the hand */
  const aside = () => { const d = model.rotation.y - Math.atan2(hand.at.x - camera.position.x, hand.at.z - camera.position.z); return Math.atan2(Math.sin(d), Math.cos(d)); };
  return { sim, hand, look, run, aside, model, man, view };
}

describe('the hand that holds something', () => {
  /** @type {ReturnType<typeof scene>} */ let g; beforeEach(() => { g = scene(); });

  it('turns 50 to 70 degrees to the side from a flat view, not at all from high above, and softly in between', () => {
    expect(ASIDE / DEG).toBeGreaterThan(50); expect(ASIDE / DEG).toBeLessThan(70); expect(asideAt(0.2)).toBe(ASIDE); expect(asideAt(65 * DEG)).toBe(0);
    for (let p = 0; p < 90; p++) { const step = asideAt(p * DEG) - asideAt((p + 1) * DEG); expect(step).toBeGreaterThanOrEqual(0); expect(step / DEG).toBeLessThan(4.5); }
    g.hand.holding = g.man.id; g.look(15); g.run(2); expect(g.aside()).toBeCloseTo(ASIDE, 3); g.look(70); g.run(2); expect(g.aside()).toBeCloseTo(0, 3);
  });

  it('closes its fingers at the head instead of hovering above it; the place it aims with never moves', () => {
    const before = JSON.stringify(g.hand.at); g.look(15); g.run(1); expect(g.model.position.y).toBeCloseTo(g.hand.at.y, 5);
    g.hand.holding = g.man.id; g.run(2); expect(g.model.position.y).toBeCloseTo(g.hand.y + graspOf(g.man), 3); expect(JSON.stringify(g.hand.at)).toBe(before);
    g.hand.holding = 0; g.run(2); expect(g.model.position.y).toBeCloseTo(g.hand.at.y, 3); expect(Math.abs(g.aside())).toBeLessThan(ASIDE * 1.1);
  });

  it('points ahead when empty and seen from above; from a flat view its wrist goes to the right, so that nobody looks onto its end', () => {
    g.look(80); g.run(0.5); expect(g.aside()).toBeCloseTo(0, 6); for (const p of [5, 30]) { g.look(p); g.run(0.5); expect(g.aside()).toBeGreaterThan(p === 5 ? 0.3 : 0); expect(g.aside()).toBeLessThan(Math.PI / 2); expect(g.model.position.y).toBe(g.hand.at.y); }
  });

  it('does not jerk when the camera swings around and up and down, nor when it grabs and lets go', () => {
    let was = 0, high = g.model.position.y, most = 0, jump = 0; const watch = () => { const a = g.aside(); most = Math.max(most, Math.abs(a - was)); jump = Math.max(jump, Math.abs(g.model.position.y - high)); was = a; high = g.model.position.y; };
    g.look(30); g.run(0.2); was = g.aside(); high = g.model.position.y;
    g.hand.holding = g.man.id; g.run(8, (i) => { watch(); g.look(38 + 30 * Math.sin(i / 25), i / 20); }); g.hand.holding = 0; g.run(1, watch);
    // the swing of the camera itself is 0.05 a frame, seen one frame late
    expect(most - 0.05).toBeLessThan(ASIDE * 0.16); expect(jump).toBeLessThan(0.3);
  });

  it('holds a tree by the trunk, as before, and a posed picture may set its own turn', () => {
    expect(graspOf({ kind: 'tree', size: 1000 })).toBe(null); for (const kind of ['rock', 'pile', 'toy', 'relic', 'animal']) expect(Math.abs(graspOf({ kind, size: 1000, amount: 500 }))).toBeLessThan(0.6);
    g.hand.holding = g.man.id; g.hand.turn = 0.4; g.look(15); g.run(1); expect(g.aside()).toBeCloseTo(0.4, 5); expect(g.model.position.y).toBe(g.hand.at.y);
  });

  it('has every animal, old and young, by the back: the fingertips are neither above the wool nor beside the body, near and far', async () => {
    await bring(); const v = new T.Vector3();
    for (const species of Object.keys(ANIMALS)) for (const age of [0, 1.5, 9]) for (const [dist, pitch, yaw] of [[7, 15, 0], [14, 30, 1], [32, 40, 2.5], [60, 70, 4]]) {
      const w = scene(), a = w.sim.add({ kind: 'animal', species, x: 256000, z: 250000, born: w.sim.tick - age * DAY }), k = sizeOfAnimal(a, w.sim.tick), p = beast(species).near.attributes.position;
      w.hand.holding = a.id; w.look(pitch, yaw, dist); w.run(2); w.model.updateMatrixWorld(true);
      // lowest part of the closed fingers and their middle, out of the skin itself
      const tips = [], skin = []; w.model.traverse((o) => { if (o.isSkinnedMesh) skin.push(o); }); for (const o of skin) { o.skeleton.update(); for (let i = 0; i < o.geometry.attributes.position.count; i += 3) tips.push(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).clone()); }
      const low = Math.min(...tips.map((q) => q.y)), size = w.model.scale.y, mid = tips.filter((q) => q.y < low + 0.2 * size).reduce((s, q, _, l) => s.addScaledVector(q, 1 / l.length), new T.Vector3());
      // height of the back in its middle, where it is drawn
      let back = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.15 && Math.abs(p.getZ(i) + 0.15) < 0.2) back = Math.max(back, p.getY(i)); back = w.hand.y + (back - HANG) * k;
      const who = `${species}, ${age} days, from ${dist} m`; expect(low, who).toBeLessThan(back); expect(back - low, who).toBeLessThan(0.12 + 0.3 * size); expect(Math.hypot(mid.x - w.hand.x, mid.z - w.hand.z), who).toBeLessThan(0.25 * k + 0.12 * size);
    }
  });
});
