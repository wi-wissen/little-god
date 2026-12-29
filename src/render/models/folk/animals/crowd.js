// Herds. FolkInstances hands every animal on to here: one mesh per kind and level of detail, the nearest get the fine one with curls and lashes.
// The CPU writes place, clip, phase, dye and gaze; the last clip fades out by itself for animals with an id.

import * as T from 'three';
import { beast, bring, load, there } from './index.js';
import { CLIPS, clipOf, RATE } from './moves.js';
import { animalTime } from './shader.js';

/** Up to CLOSE metres (at 40° field of view) the fine mesh, for no more than MOST animals; those with an id change within RISE
 *  seconds wherever the camera stops, the others over FADE metres. */
export const CLOSE = 9, MOST = 24, FADE = 1.2, RISE = 0.28, BLEND = 0.35;
/** That holds for an animal of so many metres; a horse is a larger picture from the same place and keeps its fine mesh farther, up to so many times */
const TALL = 0.8, FARTHER = 2;
/** Pictures of the website look through a better lens (site/studio): the fine mesh so many times as far */
export const LENS = { reach: 1 };
/** Every so many seconds a standing animal gives in to its quirk */
const WHIM = 19;
const CARRIED = { aAlign: 1, aAnim: 4, aFrom: 4, aLook: 4 };
/** Both angles in one whole number, 0: straight ahead; see shader.js */
export const gaze = (yaw, pitch) => (Math.abs(yaw) + Math.abs(pitch) < 0.01 ? 0 : clamp(Math.round((yaw / 1.6 + 1) * 255.5), 1, 511) * 256 + clamp(Math.round((pitch / 0.9 + 1) * 127.5), 0, 255));
const wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

class Herd {
  constructor(parent, b, geometry, shadow) { Object.assign(this, { parent, b, geometry, shadow, capacity: 0, count: 0, mesh: null }); this.reserve(8); }
  reserve(cap) {
    const old = this.mesh, g = new T.BufferGeometry(), keep = (name, k) => { const a = new Float32Array(cap * k); if (this[name]) a.set(this[name]); this[name] = a; return new T.InstancedBufferAttribute(a, k).setUsage(T.DynamicDrawUsage); };
    for (const k in this.geometry.attributes) g.setAttribute(k, this.geometry.attributes[k]);
    g.setIndex(this.geometry.index);
    for (const k in CARRIED) g.setAttribute(k, keep(k, CARRIED[k]));
    const m = (this.mesh = new T.InstancedMesh(g, this.b.material, 0)); m.instanceMatrix = keep('matrix', 16);
    m.frustumCulled = false; m.castShadow = m.receiveShadow = this.shadow; m.customDepthMaterial = this.b.depth;
    this.capacity = cap; this.parent.add(m); if (old) this.drop(old);
  }
  add(w, share) {
    if (this.count >= this.capacity) this.reserve(this.capacity * 2);
    const i = this.count++, { b } = this, { sizes, dyes } = b.kind, m = this.matrix, k = i * 16, c = Math.cos(w.rot), s = Math.sin(w.rot), r = (n) => { const x = Math.sin(w.seed * 91.7 + n * 12.9) * 437.5; return x - Math.floor(x); };
    const size = sizes[w.variant] * (0.95 + 0.1 * r(1)), girth = 0.95 + 0.11 * r(2), dye = dyes[w.variant], light = 0.93 + 0.12 * r(3), warm = (r(4) - 0.5) * 0.09, sx = w.sx * size * girth, sy = w.sy * size, sz = w.sz * size;
    m[k] = c * sx; m[k + 1] = m[k + 3] = 0; m[k + 2] = -s * sx; m[k + 4] = m[k + 6] = m[k + 7] = 0; m[k + 5] = sy; m[k + 8] = s * sz; m[k + 9] = m[k + 11] = 0; m[k + 10] = c * sz; m[k + 12] = w.x; m[k + 13] = w.y; m[k + 14] = w.z; m[k + 15] = 1;
    this.aAlign[i] = w.align;
    this.aAnim.set([w.clip, w.phase, w.speed, share], i * 4); this.aFrom.set([w.from, w.fromPhase, w.weight, Math.min(0.999, w.seed)], i * 4);
    this.aLook.set([dye[0] * light * (1 + warm) - 1, dye[1] * light - 1, dye[2] * light * (1 - warm) - 1, Math.round(16 * (0.75 + 0.75 * r(5))) / 16 + 4 * gaze(w.yaw, w.pitch)], i * 4);
  }
  end() { const m = this.mesh; m.count = this.count; m.visible = this.count > 0; if (this.count) for (const a of [...Object.keys(CARRIED).map((k) => m.geometry.attributes[k]), m.instanceMatrix]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.count * a.itemSize); a.needsUpdate = true; } }
  drop(m) { this.parent.remove(m); m.geometry.dispose(); m.dispose(); }
}

export class AnimalCrowd {
  /** @param {T.Object3D} parent @param {{ shadow?: boolean, close?: number }} [o] close: reach of the fine mesh, 0: never (nothing is loaded) */
  constructor(parent, { shadow = true, close = CLOSE } = {}) { Object.assign(this, { parent, shadow, close, herds: new Map(), list: [], count: 0, known: new Map(), frame: 0, eye: null, zoom: 1 }); }
  get meshes() { return [...this.herds.values()].map((h) => h.mesh); }
  /** @param {number[]|null} eye place of the camera in the space of the parent; without one everybody is drawn light @param {number} zoom */
  begin(eye, zoom = 1) { this.eye = eye; this.zoom = zoom; this.count = 0; this.frame++; for (const h of this.herds.values()) h.count = 0; }

  put(x, y, z, rot, scale, align, { type, variant = 0, action = 'idle', phase = 0, speed = 1, seed = 0, id, look, from, fromPhase = 0, blend = 0 }) {
    if (!there()) { bring(); return; }
    const w = (this.list[this.count++] ??= {}), now = animalTime.value, one = typeof scale === 'number', b = beast(type); let clip = clipOf(action); seed -= Math.floor(seed);
    // Left alone, it gives in to its whim now and then
    let turn = null; if (clip === 'stand' || clip === 'eat') { const k = (now / WHIM + seed * 7.3) % 1, long = 1 / RATE.quirk / WHIM; if (k < long) { clip = 'quirk'; turn = k / long; } }
    let row = CLIPS.indexOf(clip), rate = RATE[clip] * (0.88 + 0.24 * ((seed * 13.7) % 1)), at = phase + (speed ? seed * 5.7 : 0), go = speed * rate;
    if (turn !== null) { at = turn; go = 0; }
    Object.assign(w, { type, b, x, y, z, rot, align, seed, variant: variant & 3, clip: row, phase: at % 1, speed: go, from: 0, fromPhase: 0, weight: 0, k: null, passed: 0, yaw: 0, pitch: 0, sx: one ? scale : scale[0], sy: one ? scale : scale[1], sz: one ? scale : scale[2] });
    if (go) { w.phase = (at + now * go) % 1; w.speed = 0; } // whole turns are taken off here, a long game would make them coarse
    if (look && clip !== 'eat' && clip !== 'dead') { const h = b.data.joints.head, a = wrap(Math.atan2(look[0] - x, look[2] - z) - rot); if (Math.abs(a) < 2.4) { w.yaw = clamp(a, -1.5, 1.5); w.pitch = clamp(Math.atan2(look[1] - y - h[1] * w.sy, Math.hypot(look[0] - x, look[2] - z)), -0.8, 0.8); } }
    if (from) { w.from = CLIPS.indexOf(clipOf(from)); w.fromPhase = fromPhase; w.weight = blend; }
    else if (id !== undefined) {
      let k = this.known.get(id); if (!k) this.known.set(id, (k = { row, since: -9, from: 0, phase: 0, last: 0, fine: -1, yaw: w.yaw, pitch: w.pitch, seen: now, frame: 0 }));
      if (k.row !== row) { k.from = k.row; k.phase = k.last; k.row = row; k.since = now; }
      k.last = w.phase; k.frame = this.frame; w.from = k.from; w.fromPhase = k.phase; const q = clamp(1 - (now - k.since) / BLEND, 0, 1); w.weight = q * q * (3 - 2 * q);
      const s = 1 - Math.exp(-clamp(now - k.seen, 0, 0.5) * 6); w.passed = Math.max(0, now - k.seen); w.k = k; k.seen = now; w.yaw = k.yaw += (w.yaw - k.yaw) * s; w.pitch = k.pitch += (w.pitch - k.pitch) * s;
    }
    const large = clamp(((b.data.height ?? TALL) * b.kind.sizes[w.variant] * w.sy) / TALL, 1, FARTHER) * LENS.reach;
    w.gap = this.eye ? Math.hypot(x - this.eye[0], y - this.eye[1], z - this.eye[2]) / this.zoom / large : Infinity;
  }

  herd(b, fine) { const key = `${b.type}|${fine ? 'fine' : 'near'}`; if (!this.herds.has(key)) this.herds.set(key, new Herd(this.parent, b, fine ? b.fine : b.near, this.shadow)); return this.herds.get(key); }

  end() {
    const all = this.list.slice(0, this.count), close = this.close ? all.filter((w) => w.gap < this.close).sort((a, b) => a.gap - b.gap) : [];
    const edge = close.length > MOST ? close[MOST].gap : this.close;
    for (const w of close) if (!w.b.loading) load(w.b.type);
    for (const w of all) {
      let share = this.close && w.b.fine && w.gap < edge ? clamp((edge - w.gap) / FADE, 0, 1) : 0; const { k } = w;
      if (k) {
        const goal = this.close && w.b.fine && w.gap < (k.fine > 0.5 ? edge : edge - 0.5) ? 1 : 0; // the half metre keeps it from flickering at the edge
        share = k.fine = k.fine < 0 ? goal : clamp(goal, k.fine - w.passed / RISE, k.fine + w.passed / RISE);
      }
      const steps = Math.round(16 * share);
      if (steps > 0) this.herd(w.b, true).add(w, steps / 16);
      if (steps < 16) this.herd(w.b, false).add(w, steps ? 1 + steps / 16 : 1);
    }
    for (const h of this.herds.values()) h.end();
    if (this.known.size > this.count) for (const [id, k] of this.known) if (k.frame !== this.frame) this.known.delete(id);
  }
  dispose() { for (const h of this.herds.values()) h.drop(h.mesh); this.herds.clear(); this.known.clear(); this.list = []; }
}
