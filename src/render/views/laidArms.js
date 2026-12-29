// Weapons of soldiers who gave up (person.anim 'yield'): they lie before the feet for a while and sink into the grass. Only to look at.

import * as T from 'three';
import { armGeometry, armsMaterial } from '../models/folk/scene/arms.js';
import { share } from '../heldAnimal.js';
import { YIELD, yielding } from '../near/gestures.js';
import { ss } from '../kit/random.js';

/** Weapons of one kind at most; ticks they lie there, and in which they sink at the end; metres before the feet */
export const LAID = { most: 160, stay: 600, sink: 40, before: 0.5 };
const TURN = Math.PI / 2048, UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(1, 0, 0), FLAT = new T.Quaternion().setFromAxisAngle(RIGHT, Math.PI / 2);

export function createLaidArms(ctx) {
  const uBad = { value: 0 }, material = armsMaterial({ uBad }), pools = new Map(), root = new T.Group(), m4 = new T.Matrix4(), q = new T.Quaternion(), at = new T.Vector3(), one = new T.Vector3(1.15, 1.15, 1.15);
  /** Who is giving up right now: id → since; what lies there: { kind, x, y, z, turn, since } */
  const seen = new Map(), laid = [], /** weapon by the event `yielded`: the platoon is gone at once */ told = new Map(); let sim = null, tick = -1, dirty = false;
  root.name = 'laidArms'; ctx.scene.add(root);
  const pool = (kind) => { let m = pools.get(kind); if (!m) { m = new T.InstancedMesh(armGeometry(kind, 'lindra', true), material, LAID.most); m.receiveShadow = true; m.frustumCulled = false; m.count = 0; root.add(m); pools.set(kind, m); } return m; };

  function read() {
    for (const p of sim.all('person')) {
      if (p.anim !== 'yield') { if (seen.size && seen.delete(p.id)) told.delete(p.id); continue; }
      const kind = told.get(p.id) ?? sim.get(p.platoon)?.arm ?? seen.get(p.id)?.kind ?? (p.job === 'soldier' ? 'sword' : ''), was = seen.get(p.id); if (!was) { seen.set(p.id, { since: tick, kind, done: kind !== 'sword' && kind !== 'bow' }); continue; }
      if (was.done || yielding((tick - was.since) / 10, share(p.id)) < YIELD.drop) continue;
      was.done = true; const a = p.rot * TURN, x = p.x / 1000 + Math.sin(a) * LAID.before, z = p.z / 1000 + Math.cos(a) * LAID.before;
      laid.push({ kind: was.kind, x, y: sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000, z, turn: a + 1.2 + ((p.id * 7) % 10) * 0.12, since: tick }); dirty = true;
    }
    while (laid.length && (tick - laid[0].since > LAID.stay || laid.length > LAID.most)) { laid.shift(); dirty = true; }
  }
  return {
    stats: { laid, seen },
    update() {
      const { sim: now } = ctx; if (now !== sim) { sim = now; tick = -1; seen.clear(); told.clear(); laid.length = 0; dirty = true; }
      if (sim.tick === tick) return; tick = sim.tick; read();
      if (!laid.length && !dirty) return; dirty = false;
      for (const m of pools.values()) m.count = 0;
      if (laid.length) uBad.value = 1 - ctx.align.at(laid[0].x, laid[0].z);
      for (const w of laid) { const m = pool(w.kind), low = ss(LAID.stay - LAID.sink, LAID.stay, tick - w.since); m.setMatrixAt(m.count++, m4.compose(at.set(w.x, w.y + 0.14 - low * 0.25, w.z), q.setFromAxisAngle(UP, w.turn).multiply(FLAT), one)); }
      for (const m of pools.values()) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    },
    event(e) { if (e.type === 'yielded' && e.arm) told.set(e.id, e.arm); },
    dispose() { for (const m of pools.values()) { m.geometry.dispose(); m.dispose(); } material.dispose(); ctx.scene.remove(root); },
  };
}
