// Delivered models in very few draw calls: all of them share about ten materials, so everything with the same material goes into
// one BatchedMesh, whatever its shape. The colour of an instance carries (alignment, height built, damage, distance) for the shader
// (withBatch in material.js). Culling is done here: spheres in world space, and small things cast no shadow.
// Relies on inner fields of BatchedMesh in three 0.188; tests/render/town.test.js fails if they change.

import * as T from 'three';
import { LEAST, SIZES, takePart } from './thinning.js';
import { depthOf, withBatch, withState } from './material.js';

const m4 = new T.Matrix4(), frustum = new T.Frustum(), size = new T.Vector2();
/** Corners of a further batch for a material. The first one grows while the land is loading; once it is on the graphics card it would have to go there
 *  as a whole again, so whatever comes later gets a batch of its own. */
const MORE = 90000;

/** Alignment and darkness of the windows in one number, taken apart in withBatch */
export const packed = (align, dark) => align + 2 * Math.round(dark * 16);

export class TownBatch extends T.BatchedMesh {
  constructor(material, { instances = 64, vertices = 24000 } = {}) {
    super(instances, vertices, 0, withBatch(withState(material)));
    this.setColours();
    this.frustumCulled = this.perObjectFrustumCulled = this.sortObjects = this.visible = false;
    this.receiveShadow = this.castShadow = !material.transparent;
    this.customDepthMaterial = depthOf(material);
    this.known = new Map(); this.thin = []; this.eye = new T.Vector3(); this.lens = 0; this.room(instances); this.used = 0;
  }

  setColours() { if (!this._colorsTexture) this._initColorsTexture(); }
  room(n) {
    const old = this.balls, on = this.on;
    this.balls = new Float32Array(n * 4); this.on = new Uint8Array(n); // on: 0 hidden, 1 seen, 2 with shadow
    if (old) { this.balls.set(old); this.on.set(on); }
  }

  /** Is there room without sending everything again? */
  fits(n) { return !this.sent || this._nextVertexStart + n <= this._maxVertexCount; }
  /** Everything is in for now: give back what growing has reserved. */
  trim() { const want = this._nextVertexStart + MORE / 4; if (!this.sent && this.known.size && this._maxVertexCount > want) this.setGeometrySize(want, 0); }

  /** @param {{ geometry: T.BufferGeometry, material: T.Material }} part @returns {{ id: number, ball: T.Sphere }} the shape, added when it is new */
  shape(part, thin = false) {
    const { geometry } = part;
    let s = this.known.get(geometry);
    if (s) return s;
    const n = geometry.attributes.position.count, need = this._nextVertexStart + n;
    if (need > this._maxVertexCount) this.setGeometrySize(Math.max(need, Math.ceil(this._maxVertexCount * 1.7)), 0);
    const { geometry: sorted, ball: [x, y, z, r], under, ends } = takePart(part, thin);
    s = { id: this.addGeometry(sorted), ball: new T.Sphere(new T.Vector3(x, y, z), r) };
    this.thin[s.id] = ends ? { under, ends } : null;
    this.known.set(geometry, s);
    return s;
  }
  add(shape) {
    if (this.used >= this.maxInstanceCount) { this.setInstanceCount(this.maxInstanceCount * 2); this.room(this.maxInstanceCount); }
    this.used++;
    return this.addInstance(shape.id);
  }
  /** Write one instance. a: 16 numbers from o on; fade: 1 or where it changes with the distance (FADE_VERT); dark: windows without light, 0 … 1 */
  write(id, shape, a, o, align, limit, hurt, shadow, fade = 1, dark = 0) {
    const m = this._matricesTexture.image.data, c = this._colorsTexture.image.data, k = id * 16, { center: q, radius } = shape.ball, b = this.balls, j = id * 4;
    for (let i = 0; i < 16; i++) m[k + i] = a[o + i];
    c[j] = packed(align, dark); c[j + 1] = limit; c[j + 2] = hurt; c[j + 3] = fade;
    b[j] = a[o] * q.x + a[o + 4] * q.y + a[o + 8] * q.z + a[o + 12]; b[j + 1] = a[o + 1] * q.x + a[o + 5] * q.y + a[o + 9] * q.z + a[o + 13]; b[j + 2] = a[o + 2] * q.x + a[o + 6] * q.y + a[o + 10] * q.z + a[o + 14];
    b[j + 3] = radius * Math.sqrt(Math.max(a[o] ** 2 + a[o + 1] ** 2 + a[o + 2] ** 2, a[o + 4] ** 2 + a[o + 5] ** 2 + a[o + 6] ** 2, a[o + 8] ** 2 + a[o + 9] ** 2 + a[o + 10] ** 2));
    this.on[id] = shadow ? 2 : 1;
    this._matricesTexture.needsUpdate = this._colorsTexture.needsUpdate = this.visible = true;
  }
  /** Only the light behind the windows */
  darken(id, align, dark) { this._colorsTexture.image.data[id * 4] = packed(align, dark); this._colorsTexture.needsUpdate = true; }
  hide(id) { this.on[id] = 0; }

  /** Which shapes to draw for a camera. least: 1 everything, 2 only what casts shadows */
  choose(camera, least, small = 0) {
    frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    const { balls: b, on } = this, starts = this._multiDrawStarts, counts = this._multiDrawCounts, ids = this._indirectTexture.image.data, info = this._instanceInfo, shapes = this._geometryInfo, { eye, thin } = this;
    let n = 0;
    next: for (let i = 0; i < info.length; i++) {
      if (on[i] < least) continue;
      const j = i * 4, x = b[j], y = b[j + 1], z = b[j + 2], r = -b[j + 3];
      for (const { normal: q, constant } of frustum.planes) if (q.x * x + q.y * y + q.z * z + constant < r) continue next;
      const g = shapes[info[i].geometryIndex];
      let from = 0, to = g.count;
      const pieces = small ? thin[info[i].geometryIndex] : null;
      if (pieces) {
        const reach = small * Math.max(0, Math.hypot(x - eye.x, y - eye.y, z - eye.z) + r), k = SIZES.findIndex((size) => size <= reach);
        if (k >= 0) to = pieces.ends[Math.max(0, k)];
        if (least === 1 && eye.y > y - r) from = pieces.under;
      }
      starts[n] = g.start + from; counts[n] = to - from; ids[n++] = i;
    }
    this._multiDrawCount = n; this._multiDrawBytesPerElement = 1; this._indirectTexture.needsUpdate = true;
  }
  /** small: size in m of what is too small to see at 1 m. Shadows use the place of the camera in the last picture; they are soft, so they need less. */
  onBeforeRender(renderer, _s, camera) {
    this.sent = true;
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.lens = (renderer?.getDrawingBufferSize?.(size).y ?? 1080) * 0.5 * camera.projectionMatrix.elements[5];
    this.choose(camera, 1, this.least / this.lens);
  }
  onBeforeShadow(_r, _o, _c, shadowCamera) { this.choose(shadowCamera, 2, this.lens ? (this.least * 2) / this.lens : 0); }
  /** Triangles of everything that is shown (for measurements) */
  get triangles() { let n = 0; this._instanceInfo.forEach((q, i) => { if (this.on[i]) n += this._geometryInfo[q.geometryIndex].count / 3; }); return n; }
}

/** Do the parts fit into the common batches? (delivered models without an index) */
export const batchable = (model) => !!model.delivered && model.parts.every(({ geometry: { index, attributes: a } }) => !index && a.aEvil && a.aDark && a.color);

/** Same use as TownPool: begin(), putMatrix(), data.aState, flush(). */
export class BatchPool {
  constructor(set, model, { shadow = true, capacity = 8, thin = false } = {}) {
    Object.assign(this, { model, shadow, count: 0, capacity: 0, batched: true });
    this.parts = model.parts.map(({ geometry, material }) => { const batch = set.of(material, geometry); return { batch, shape: batch.shape({ geometry, material }, thin), ids: [] }; });
    this.reserve(capacity);
  }
  reserve(n) {
    if (n <= this.capacity) return;
    this.capacity = Math.max(n, this.capacity * 2);
    const grow = (old, k) => { const a = new Float32Array(this.capacity * k); if (old) a.set(old); return a; };
    this.matrices = grow(this.matrices, 16); this.align = grow(this.align, 1); this.fade = grow(this.fade, 1); this.away = grow(this.away, 1); this.dark = grow(this.dark, 1); this.data = { aState: grow(this.data?.aState, 2) };
  }
  begin() { this.count = 0; }
  putMatrix(matrix, align = 1) {
    this.reserve(this.count + 1);
    const i = this.count++;
    this.align[i] = align; this.fade[i] = 1; this.away[i] = this.dark[i] = 0; matrix.toArray(this.matrices, i * 16);
    return i;
  }
  /** Write instance i to the screen */
  send(i) { const s = this.data.aState; for (const { batch, shape, ids } of this.parts) batch.write(ids[i], shape, this.matrices, i * 16, this.align[i], s[i * 2], s[i * 2 + 1], this.shadow, this.fade[i], this.dark[i]); if (this.away[i]) this.show(i, false); }
  /** Light behind the windows of instance i: 0 all of it, 1 none */
  darken(i, dark) { this.dark[i] = dark; for (const { batch, ids } of this.parts) batch.darken(ids[i], this.align[i], dark); }
  /** Hide or show instance i without writing it again */
  show(i, on) { this.away[i] = on ? 0 : 1; for (const { batch, ids } of this.parts) batch.on[ids[i]] = !on ? 0 : this.shadow ? 2 : 1; }
  flush() {
    for (const { batch, shape, ids } of this.parts) { while (ids.length < this.count) ids.push(batch.add(shape)); for (let i = this.count; i < ids.length; i++) batch.hide(ids[i]); }
    for (let i = 0; i < this.count; i++) this.send(i);
  }
  dispose() { this.count = 0; for (const { batch, ids } of this.parts) for (const id of ids) batch.hide(id); }
}

const sets = new WeakMap();
/** The batches of a scene, shared by all views; every view calls dispose() once. */
export function batchesOf(scene, tier) {
  let set = sets.get(scene);
  if (!set) {
    const root = new T.Group(), all = new Map();
    root.name = 'batches';
    scene.add(root);
    set = {
      users: 0, all, least: LEAST.medium,
      /** The batch of a material that has this shape or room for it. Keys of `all`: the material, further ones have a number behind it. */
      of(material, geometry) {
        const n = geometry.attributes.position.count, list = [];
        for (let i = 0, b; (b = all.get(i ? `${material.uuid}|${i}` : material)); i++) list.push(b);
        const old = list.find((b) => b.known.has(geometry)) ?? list.find((b) => b.fits(n));
        if (old) return old;
        const b = new TownBatch(material, list.length ? { vertices: Math.max(n, MORE) } : undefined);
        all.set(list.length ? `${material.uuid}|${list.length}` : material, b); b.least = set.least; root.add(b);
        return b;
      },
      /** After loading, before the first picture */
      trim() { for (const b of all.values()) b.trim(); },
      dispose() { if (--set.users > 0) return; for (const b of all.values()) b.dispose(); all.clear(); scene.remove(root); sets.delete(scene); },
    };
    sets.set(scene, set);
  }
  if (tier) { set.least = LEAST[tier] ?? LEAST.medium; for (const b of set.all.values()) b.least = set.least; }
  set.users++;
  return set;
}
