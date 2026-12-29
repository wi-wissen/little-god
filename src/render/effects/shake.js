// Slight trembling of the camera. The camera rig sets the place anew in every frame; should it not, the last offset is taken back first.

import * as T from 'three';

export class Shake {
  /** @param {any} camera @param {boolean} calm reduced motion: nothing moves */
  constructor(camera, calm) { Object.assign(this, { camera, calm, power: 0, goal: 0, off: new T.Vector3(), last: new T.Vector3(Infinity, 0, 0) }); }
  /** @param {number} power 0 … 1; weaker the farther away */
  add(x, z, power) { if (this.calm) return; const p = this.camera.position; this.goal = Math.min(1, Math.max(this.goal, power * Math.min(1, 45 / (1 + Math.hypot(x - p.x, z - p.z))))); }
  update({ dt, time }) {
    const p = this.camera.position;
    if (p.equals(this.last)) p.sub(this.off);
    this.last.x = Infinity;
    this.power += (this.goal - this.power) * Math.min(1, dt * 9); this.goal *= Math.exp(-dt * 5);
    if (this.power < 0.01) return;
    const a = 0.13 * this.power;
    this.off.set(Math.sin(time * 31) + Math.sin(time * 19.3), Math.sin(time * 27.1 + 1) + Math.sin(time * 17.7), Math.sin(time * 23.9 + 2)).multiplyScalar(a * 0.5);
    p.add(this.off); this.last.copy(p);
    this.camera.updateMatrixWorld();
  }
}
