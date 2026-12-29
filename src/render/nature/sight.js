// Which pieces of land are in the picture, and which can throw a shadow into it? Fields a little outside count as well,
// and they leave later than they come, so that a small turn of the camera writes nothing.

import * as T from 'three';

/** Side of a field in metres; how far outside the picture a field appears and disappears */
export const FIELD_SIZE = 16;
const COME = 3, GO = 11, TALL = 15;
const pv = new T.Matrix4();

/** A frustum that knows whether it moved. */
export class Sight {
  constructor() { this.frustum = new T.Frustum(); this.was = new T.Matrix4().set(...Array(16).fill(0)); }

  /** @param {T.Camera} camera with matrices up to date @returns {boolean} has it moved? */
  aim(camera) {
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (pv.equals(this.was)) return false;
    this.was.copy(pv);
    this.frustum.setFromProjectionMatrix(pv, camera.coordinateSystem, camera.reversedDepth);
    return true;
  }

  /** Box of a field: corner in metres, lowest and highest ground, room above it. @param {boolean} on is it in the picture so far? */
  sees(x, z, lo, hi, on = false, tall = TALL) {
    const out = on ? GO : COME;
    for (const { normal: n, constant } of this.frustum.planes) {
      // Corner that lies furthest inside
      if (n.x * (n.x > 0 ? x + FIELD_SIZE : x) + n.y * (n.y > 0 ? hi + tall : lo - 2) + n.z * (n.z > 0 ? z + FIELD_SIZE : z) + constant < -out) return false;
    }
    return true;
  }
}

/** Fields with things on them. view: in the picture, cast: its shadows may be */
export class Fields {
  /** @param {any} ctx */
  constructor(ctx) { this.ctx = ctx; this.all = new Map(); this.eye = new Sight(); this.sun = ctx.quality.shadows ? new Sight() : null; }

  clear() { this.all.clear(); }

  /** Field of a place (metres); y: ground there */
  of(x, z, y) {
    const i = Math.floor(x / FIELD_SIZE), j = Math.floor(z / FIELD_SIZE), key = j * 4096 + i;
    let f = this.all.get(key);
    if (!f) this.all.set(key, (f = { x: i * FIELD_SIZE, z: j * FIELD_SIZE, lo: y, hi: y, view: false, cast: false, fresh: true }));
    if (y < f.lo) f.lo = y; if (y > f.hi) f.hi = y;
    if (f.fresh) { f.fresh = false; f.view = this.eye.sees(f.x, f.z, f.lo, f.hi); f.cast = !!this.sun?.sees(f.x, f.z, f.lo, f.hi); }
    return f;
  }

  /** Once per frame, after the camera and the light have moved. @returns {boolean} did a field come or go? */
  update() {
    const { ctx: { camera, scene }, eye, sun } = this;
    camera.updateMatrixWorld();
    const a = eye.aim(camera);
    let b = false, change = false;
    if (sun) {
      const light = /** @type {any} */ (scene.children.find((o) => /** @type {any} */ (o).isDirectionalLight && o.castShadow));
      if (light) { light.updateMatrixWorld(); light.target.updateMatrixWorld(); light.shadow.updateMatrices(light); b = sun.aim(light.shadow.camera); }
      else b = sun.aim(camera);
    }
    if (!a && !b) return false;
    for (const f of this.all.values()) {
      const view = a ? eye.sees(f.x, f.z, f.lo, f.hi, f.view) : f.view, cast = b ? sun.sees(f.x, f.z, f.lo, f.hi, f.cast) : f.cast;
      if (view !== f.view || cast !== f.cast) { f.view = view; f.cast = cast; change = true; }
    }
    return change;
  }
}
