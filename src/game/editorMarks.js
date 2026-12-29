// Drawn only in the world editor: lines on the ground (brush, outlines of what is about to stand there, selection), flags for named
// places, and their names above everything as plain page elements.

import * as T from 'three';
import { surfaceAt } from './pick.js';

export const GOLD = '#ffd98a', GREEN = '#b5e08a', RED = '#ff6b52';
const MOST = 6000, LIFT = 0.18;

/** Corners of a footprint { x, z, w, d, rot } in mm → points in metres along its edge, closed */
export function edgeOf({ x, z, w, d, rot }) {
  const a = (rot * Math.PI) / 2048, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [(x + u * c + v * s) / 1000, (z + v * c - u * s) / 1000];
  return [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2), at(-w / 2, -d / 2)];
}
/** Circle in metres */
export function circle(x, z, r) { const n = Math.max(32, Math.min(120, Math.round(r * 3))), out = []; for (let k = 0; k <= n; k++) out.push([x + Math.cos((k / n) * 2 * Math.PI) * r, z + Math.sin((k / n) * 2 * Math.PI) * r]); return out; }

/** Bands along lines, laid over ground and water */
class Lines {
  constructor(scene) {
    this.geometry = new T.BufferGeometry();
    this.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(MOST * 3), 3));
    this.geometry.setIndex([...Array(MOST / 4).keys()].flatMap((k) => [k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 1, k * 4 + 3, k * 4 + 2]));
    this.material = new T.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.92, depthWrite: false, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    this.mesh = new T.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
    scene.add(this.mesh);
  }
  /** @param {number[][][]} paths points in metres @param {number} wide metres @param {boolean} [broken] dashes: it does not fit here */
  draw(paths, wide, colour, terrain, broken = false) {
    const p = this.geometry.attributes.position;
    let n = 0, way = 0;
    for (const path of paths) for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1], [bx, bz] = path[i], len = Math.hypot(bx - ax, bz - az) || 1, parts = Math.max(1, Math.ceil(len / (broken ? 0.6 : 1.5))), ox = (-(bz - az) / len) * wide * 0.5, oz = ((bx - ax) / len) * wide * 0.5;
      for (let k = 0; k < parts && n + 4 <= MOST; k++) if (!broken || Math.floor((way + ((k + 0.5) * len) / parts) / 1.2) % 2 === 0) for (const e of [k, k + 1]) for (const side of [-1, 1]) {
        const x = ax + ((bx - ax) * e) / parts + ox * side, z = az + ((bz - az) * e) / parts + oz * side;
        p.setXYZ(n++, x, surfaceAt(terrain, x, z) + LIFT, z);
      }
      way += len;
    }
    p.needsUpdate = true;
    this.geometry.setDrawRange(0, (n / 4) * 6);
    this.material.color.set(colour);
    this.mesh.visible = n > 0;
  }
  hide() { this.mesh.visible = false; }
  dispose(scene) { scene.remove(this.mesh); this.geometry.dispose(); this.material.dispose(); }
}

export class EditorMarks {
  /** @param {any} world picture (render/World.js) @param {HTMLElement} [names] page element over the picture */
  constructor(world, names) {
    this.world = world; this.names = names;
    this.brush = new Lines(world.scene); this.chosen = new Lines(world.scene);
    /** thing id → element */
    this.labels = new Map();
    this.flags = [];
    this.pole = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.11, 5, 7).translate(0, 2.5, 0), new T.MeshStandardMaterial({ color: '#8a6242', roughness: 0.8 }), 64);
    const cloth = new T.BufferGeometry();
    cloth.setAttribute('position', new T.Float32BufferAttribute([0, 4.9, 0, 0, 3.3, 0, 2.3, 4.1, 0.25], 3)); cloth.computeVertexNormals();
    this.cloth = new T.InstancedMesh(cloth, new T.MeshStandardMaterial({ color: '#c8553a', roughness: 0.9, side: T.DoubleSide }), 64);
    for (const m of [this.pole, this.cloth]) { m.frustumCulled = false; m.count = 0; world.scene.add(m); }
    this.m4 = new T.Matrix4(); this.v = new T.Vector3();
  }

  /** @param {{ id: number, x: number, z: number, text: string, flag: boolean, high: number }[]} list metres */
  setNames(list) {
    this.flags = list;
    const keep = new Set(list.map((l) => l.id));
    for (const [id, el] of this.labels) if (!keep.has(id)) { el.remove(); this.labels.delete(id); }
    if (this.names) for (const l of list) {
      let el = this.labels.get(l.id);
      if (!el) { el = document.createElement('span'); this.names.append(el); this.labels.set(l.id, el); }
      if (el.textContent !== l.text) el.textContent = l.text;
      el.className = l.flag ? 'of-place' : 'of-town';
    }
  }

  /** @param {{ id: number, x: number, z: number }|null} moved a thing in the hand: its flag and name go along */
  update(moved) {
    const { camera, sim } = this.world, { clientWidth: w, clientHeight: h } = this.names ?? { clientWidth: 1, clientHeight: 1 };
    let n = 0;
    for (const l of this.flags) {
      const { x, z } = moved?.id === l.id ? moved : l, y = surfaceAt(sim.terrain, x, z), far = this.v.set(x, y, z).distanceTo(camera.position), s = Math.min(3.5, Math.max(1, far / 80));
      if (l.flag && n < 64) { this.m4.makeScale(s, s, s).setPosition(x, y - 0.2, z); this.pole.setMatrixAt(n, this.m4); this.cloth.setMatrixAt(n++, this.m4); }
      const el = this.labels.get(l.id);
      if (!el) continue;
      const p = this.v.set(x, y + (l.flag ? 5.4 * s : l.high), z).project(camera), seen = p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && far < 420;
      el.style.display = seen ? '' : 'none';
      if (seen) el.style.transform = `translate(${Math.round(((p.x + 1) / 2) * w)}px, ${Math.round(((1 - p.y) / 2) * h)}px) translate(-50%, -100%)`;
    }
    this.pole.count = this.cloth.count = n;
    if (n) this.pole.instanceMatrix.needsUpdate = this.cloth.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    const { scene } = this.world;
    this.brush.dispose(scene); this.chosen.dispose(scene);
    for (const m of [this.pole, this.cloth]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); }
    for (const el of this.labels.values()) el.remove();
    this.labels.clear();
  }
}
