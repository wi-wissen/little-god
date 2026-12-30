// Hundreds of people (and, in ./animals, their beasts) in a few draw calls: one for each type of a people that stands near, one for everybody in the
// distance, one for tools and loads; the nearest 24 people get a finer model with a living face (one more per type). The CPU only writes place, action, phase and look.
//
//   const folk = new FolkInstances(scene);                 // the whole population; or
//   const folk = new FolkInstances(scene, person('woman', 'lindra', 2)); // this figure unless put() says otherwise
//   // every frame:
//   folk.begin(seconds, camera);                           // without a camera everybody is drawn as near
//   folk.put(x, y, z, rot, 1, align, { id: 17, type: 'man', people: 'fjell', variant: 3, action: 'walk', phase: metres / stride('walk'), speed: 0, seed: 0.3 });
//   folk.put(x, y, z, rot, 1, align, { id: 18, type: 'woman', action: 'carry', carry: 'basket', phase, speed: 0 });
//   folk.put(x, y, z, rot, 1, align, { id: 19, action: 'work' });   // runs on its own clock
//   folk.end();
//
// Faces: put({ expression }) takes a name from EXPRESSIONS (face.js), otherwise it follows from the action; evil people
// smirk instead of smiling. lookAt([x, y, z]) before the puts, or put({ look: [x, y, z] }), tells people where to look.
//
// Use one FolkInstances for all people of the scene. phase counts turns (1 = one full loop). With speed 0 the caller
// drives it (feet then do not slide), otherwise the shader adds seconds · speed · rate. With an id the figure glides
// from one action to the next on its own; without one give { from, fromPhase, blend } (blend 1 = still entirely the old
// action) or accept a hard cut. People held by the god hang from GRIP metres above their origin (times scale).

import * as T from 'three';
import { ACTIONS, row } from './poses.js';
import { CARRY, GEAR, sizeOf, styleOf } from './body.js';
import { KINDS, PEOPLES } from './looks.js';
import { closeGeometry, closeReady, farGeometry, gearGeometry, nearGeometry } from './models.js';
import { expressionOf, mood } from './face.js';
import { AnimalCrowd, animalTime, isAnimal } from './animals/index.js';
import { closeMaterial, folkDepth, folkMaterial, folkTime } from './shader.js';

export const GRIP = 1.45, BLEND = 0.3;
/** Metres (at 40° field of view) from which people are drawn with the distance model. */
export const FAR = 32;
/** Up to CLOSE metres the finest model is drawn, for no more than CROWD people; it fades in over FADE metres. */
export const CLOSE = 9, CROWD = 24, FADE = 1;
/** Milliseconds per frame for building a fine model that is not there yet; it then dithers in over RISE frames. */
const BUILD = 2, RISE = 16;
const EMPTY = {}, eye = new T.Vector3(), LENS = 1 / Math.tan((20 * Math.PI) / 180);

/** 'carry' and 'hold' become the pose that fits the load. */
export function resolve(action, carry) {
  const load = typeof carry === 'number' ? CARRY[carry] : carry;
  if (action === 'carry' || action === 'hold') action = `${action}_${load && load !== 'none' ? load : 'bundle'}`;
  else if (load && load !== 'none') { if (action === 'walk') action = `carry_${load}`; else if (action === 'idle') action = `hold_${load}`; }
  return ACTIONS[action] ? action : 'idle';
}

const plans = {};
/** What an action means for a style, worked out once: { name, row, rate, thing (aAnim.w), geared }. */
export function plan(style, action, carry = 0) {
  const byAction = plans[style] ??= {}, byCarry = byAction[action] ??= {};
  return byCarry[carry] ??= make(style, action, carry);
}
function make(style, action, carry) {
  let name = resolve(action, carry);
  if (style === 'child') name = name.replace('_basket', '_bundle'); // the head is too big for a basket on top
  const a = ACTIONS[name], load = name.match(/^(?:carry|hold)_(.*)/)?.[1], tool = load ?? a.tool, animal = style === 'animal';
  if (animal) return { name, row: name === 'idle' ? 0 : name === 'walk' || name === 'march' ? 1 : name === 'run' || name === 'flee' ? 2 : 3, rate: a.rate, thing: name === 'dead' || name === 'sleep' ? -1 : 1, geared: false };
  return { name, row: row(name, style), rate: a.rate, thing: (GEAR[tool] ?? GEAR.none) + (a.free ? 0.5 : 0), geared: !!tool && tool !== 'arrow' };
}

/** Write the four numbers of aAnim. */
export function writeAnim(array, i, p, phase, speed) { array[i * 4] = p.row; array[i * 4 + 1] = phase; array[i * 4 + 2] = speed * p.rate; array[i * 4 + 3] = p.thing; }

/** An empty mesh with the finest material: its shader is compiled with the first picture and not when the camera comes close. */
function prime(parent) {
  const m = new T.InstancedMesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)), closeMaterial(), 1);
  m.count = 0; m.frustumCulled = false;
  parent.add(m);
}

/** One InstancedMesh with its data; grows by itself. */
class Pool {
  constructor(parent, geometry, shadow, capacity, close = false) { Object.assign(this, { parent, geometry, shadow, close, capacity: 0, count: 0, mesh: null }); this.reserve(capacity); }

  reserve(n) {
    if (n <= this.capacity) return;
    const cap = Math.max(n, this.capacity * 2), grow = (a, k) => { const b = new Float32Array(cap * k); if (a) b.set(a); return b; }, old = this.mesh;
    this.matrix = grow(this.matrix, 16); this.align = grow(this.align, 1); this.anim = grow(this.anim, 4); this.from = grow(this.from, 4);
    const shared = (array, k) => new T.InstancedBufferAttribute(array, k).setUsage(T.DynamicDrawUsage), g = new T.BufferGeometry();
    for (const k in this.geometry.attributes) g.setAttribute(k, this.geometry.attributes[k]);
    g.setIndex(this.geometry.index);
    g.setAttribute('aAlign', shared(this.align, 1)); g.setAttribute('aAnim', shared(this.anim, 4)); g.setAttribute('aFrom', shared(this.from, 4));
    if (this.close) { this.mood = grow(this.mood, 4); this.gaze = grow(this.gaze, 4); g.setAttribute('aMood', shared(this.mood, 4)); g.setAttribute('aGaze', shared(this.gaze, 4)); }
    const m = this.mesh = new T.InstancedMesh(g, this.close ? closeMaterial() : folkMaterial(), 0);
    m.instanceMatrix = shared(this.matrix, 16);
    this.changing = [g.attributes.aAlign, g.attributes.aAnim, g.attributes.aFrom, m.instanceMatrix, ...(this.close ? [g.attributes.aMood, g.attributes.aGaze] : [])];
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = this.shadow;
    m.customDepthMaterial = folkDepth();
    this.capacity = cap;
    this.parent.add(m);
    if (old) this.drop(old);
  }

  /** @returns {number} place of the new instance; the caller fills anim and from */
  add(x, y, z, sin, cos, sx, sy, sz, align) {
    if (this.count >= this.capacity) this.reserve(this.count + 1);
    const i = this.count++, m = this.matrix, k = i * 16;
    m[k] = cos * sx; m[k + 2] = -sin * sx; m[k + 5] = sy; m[k + 8] = sin * sz; m[k + 10] = cos * sz; m[k + 12] = x; m[k + 13] = y; m[k + 14] = z; m[k + 15] = 1;
    this.align[i] = align;
    return i;
  }

  end() {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count) for (const a of this.changing) { a.clearUpdateRanges(); a.addUpdateRange(0, this.count * a.itemSize); a.needsUpdate = true; }
  }

  drop(m) { this.parent.remove(m); m.geometry.dispose(); m.dispose(); }
}

export class FolkInstances {
  /**
   * @param {T.Object3D} parent
   * @param {{ type?: string, people?: string, variant?: number }} [model] from person(): who is drawn if put() does not say
   * @param {{ capacity?: number, shadow?: boolean, far?: number, close?: number }} [o] far: distance of the simple model in metres; close: reach of the finest one (0: never)
   */
  constructor(parent, model = {}, { capacity = 64, shadow = true, far = FAR, close = CLOSE } = {}) {
    Object.assign(this, { parent, shadow, capacity, far, close, fine: new Map(), waiting: [], waited: 0, zoom: 0, target: null, type: model.type ?? 'man', people: model.people ?? 'lindra', variant: model.variant ?? 0, near: new Map(), distant: null, gear: null, animals: null, count: 0, known: new Map(), frame: 0, reach: Infinity });
  }

  /** All meshes in use. */
  get meshes() { return [...this.pools().map((p) => p.mesh), ...(this.animals?.meshes ?? [])]; }
  pools() { return [...this.near.values(), ...this.fine.values(), this.distant, this.gear].filter(Boolean); }

  /** @param {number|T.Camera|T.Vector3} [time] seconds, shared by all @param {T.Camera|T.Vector3} [camera] may also be the only argument */
  begin(time, camera) {
    if (typeof time === 'object') { camera = time; time = undefined; }
    if (time !== undefined) folkTime.value = time;
    animalTime.value = folkTime.value;
    this.count = 0; this.frame++;
    for (const p of this.near.values()) p.count = 0;
    for (const p of this.fine.values()) p.count = 0;
    this.waited = 0; this.zoom = 0;
    if (this.distant) this.distant.count = 0;
    if (this.gear) this.gear.count = 0;
    this.reach = Infinity;
    if (camera) {
      if (camera.isCamera) camera.getWorldPosition(eye); else eye.copy(camera);
      this.parent.worldToLocal(eye);
      this.zoom = camera.isPerspectiveCamera ? camera.projectionMatrix.elements[5] / LENS : 1;
      this.reach = (this.far * this.zoom) ** 2;
      this.ex = eye.x; this.ey = eye.y; this.ez = eye.z;
    }
    this.animals?.begin(camera ? [this.ex, this.ey, this.ez] : null, this.zoom);
  }

  /** Where people look who have nothing better to do: the hand or the creature. @param {number[]|T.Vector3|null} p in the space of the parent */
  lookAt(p) { this.target = p ? (Array.isArray(p) ? p : p.toArray()) : null; }

  finest(type, people) {
    const key = `${type}|${people}`;
    let p = this.fine.get(key);
    if (!p) {
      const late = !closeReady(type, people);
      if (late) { if (this.built === this.frame) return null; this.built = this.frame; if (!closeReady(type, people, BUILD)) return null; }
      this.fine.set(key, p = new Pool(this.parent, closeGeometry(type, people), this.shadow, 4, true));
      p.born = late ? this.frame : -RISE;
    }
    return p;
  }

  pool(type, people) {
    const key = type === 'butterfly' ? type : `${type}|${people}`;
    let p = this.near.get(key);
    if (!p) {
      const first = !this.near.size && this.close > 0;
      this.near.set(key, p = new Pool(this.parent, nearGeometry(type, people), this.shadow, this.capacity));
      if (first) prime(p.mesh);
    }
    return p;
  }

  /**
   * @param {number|number[]} scale @param {number} align 0 evil … 1 good
   * @param {{ type?: string, people?: string, variant?: number, action?: string, phase?: number, speed?: number, carry?: string|number, seed?: number, id?: any, from?: string, fromPhase?: number, blend?: number, expression?: string, look?: number[] }} [o]
   * @param {any} [into] another crowd that draws the body (near/far.js: add(), anim, from, tall: size of a tool there); poses, blending and tools stay here
   * @returns {number} how many were put before
   */
  put(x, y, z, rot = 0, scale = 1, align = 1, { type = this.type, people = this.people, variant = this.variant, action = 'idle', phase = 0, speed = 1, carry = 0, seed = 0, id, from, fromPhase = 0, blend = 0, expression, look: at } = EMPTY, into = null) {
    if (isAnimal(type)) {
      if (!this.animals) { this.animals = new AnimalCrowd(this.parent, { shadow: this.shadow, close: this.close }); this.animals.begin(this.zoom ? [this.ex, this.ey, this.ez] : null, this.zoom); }
      this.animals.put(x, y, z, rot, scale, align, { type, variant, action, phase, speed, seed, id, from, fromPhase, blend, look: at ?? this.target });
      return this.count++;
    }
    let kind = KINDS.indexOf(type), folk = PEOPLES.indexOf(people);
    if (kind < 0) { kind = 0; type = KINDS[0]; }
    if (folk < 0) { folk = 0; people = PEOPLES[0]; }
    const style = STYLE[kind], p = plan(style, action, carry), now = folkTime.value, animal = kind > 7;
    let fromRow = 0, weight = 0, memory = null;
    if (from) { fromRow = plan(style, from, carry).row; weight = blend; }
    else if (id !== undefined) {
      let k = this.known.get(id);
      if (!k) this.known.set(id, k = { row: p.row, since: -9, from: 0, phase: 0, last: 0, frame: 0 });
      memory = k;
      if (k.row !== p.row) { k.from = k.row; k.phase = k.last; k.row = p.row; k.since = now; }
      k.last = (phase + now * speed * p.rate) % 1; k.frame = this.frame;
      fromRow = k.from; fromPhase = k.phase; weight = Math.max(0, 1 - (now - k.since) / BLEND); weight = weight * weight * (3 - 2 * weight);
    }
    if (animal) weight = 0;
    const sin = Math.sin(rot), cos = Math.cos(rot), one = typeof scale === 'number', sx = one ? scale : scale[0], sy = one ? scale : scale[1], sz = one ? scale : scale[2];
    const look = 1 + (kind * PEOPLES.length + folk) * 4 + (variant & 3) + Math.min(0.999, seed - Math.floor(seed));
    const gap = (x - this.ex) ** 2 + (y - this.ey) ** 2 + (z - this.ez) ** 2, away = !animal && gap > this.reach;
    if (into) write(into, 1);
    else if (!animal && !away && this.zoom && gap < (this.close * this.zoom) ** 2) {
      // Who gets the finest model is known only when everybody is there
      const w = this.waiting[this.waited] ??= { m: [], from: [0, 0, 0, 0] };
      this.waited++;
      Object.assign(w, { gap, type, people, style, align, p, phase, speed, expression, at: at ?? this.target, memory, seed, x, y, z, sin, cos });
      w.m[0] = sx; w.m[1] = sy; w.m[2] = sz; w.from[0] = fromRow; w.from[1] = fromPhase; w.from[2] = weight; w.from[3] = look;
    } else write(away ? this.distant ??= new Pool(this.parent, farGeometry(), this.shadow, this.capacity) : this.pool(type, people), 1);
    if (p.geared) write(this.gear ??= new Pool(this.parent, gearGeometry(), this.shadow, this.capacity), into?.tall ?? sizeOf(type));
    return this.count++;

    function write(pool, size) {
      const i = pool.add(x, y, z, sin, cos, sx * size, sy * size, sz * size, align), f = pool.from;
      writeAnim(pool.anim, i, p, phase, speed);
      f[i * 4] = fromRow; f[i * 4 + 1] = fromPhase; f[i * 4 + 2] = weight; f[i * 4 + 3] = look;
    }
  }

  /** Hand out the finest model to the nearest, fading at the edge. */
  settle() {
    const list = this.waiting.slice(0, this.waited).sort((a, b) => a.gap - b.gap);
    let edge = this.close;
    if (list.length > CROWD) edge = Math.min(edge, Math.sqrt(list[CROWD].gap) / this.zoom);
    list.forEach((w, n) => {
      const step = n < CROWD ? Math.round(16 * Math.min(1, Math.max(0, (edge - Math.sqrt(w.gap) / this.zoom) / FADE))) : 0;
      const fine = step > 0 && this.finest(w.type, w.people);
      const share = fine ? Math.min(step, Math.floor(((this.frame - fine.born) * 16) / RISE)) : 0;
      if (share < 16) this.draw(this.pool(w.type, w.people), w, share);
      if (share > 0) this.draw(fine, w, share % 16);
    });
  }

  draw(pool, w, step) {
    const i = pool.add(w.x, w.y, w.z, w.sin, w.cos, w.m[0], w.m[1], w.m[2], w.align), f = pool.from;
    writeAnim(pool.anim, i, w.p, w.phase, w.speed);
    f[i * 4] = w.from[0]; f[i * 4 + 1] = w.from[1]; f[i * 4 + 2] = w.from[2] + 2 * step; f[i * 4 + 3] = w.from[3];
    if (pool.close) face(w, pool, i);
  }

  end() {
    if (this.waited) this.settle();
    for (const p of this.fine.values()) p.end();
    if (this.known.size > this.count) for (const [id, k] of this.known) if (k.frame !== this.frame) this.known.delete(id);
    for (const p of this.near.values()) p.end();
    this.distant?.end(); this.gear?.end(); this.animals?.end();
  }

  dispose() { for (const p of this.pools()) p.drop(p.mesh); this.animals?.dispose(); this.animals = null; this.near.clear(); this.fine.clear(); this.waiting = []; this.distant = this.gear = null; this.known.clear(); }
}
const STYLE = KINDS.map(styleOf);

const now6 = [0, 0, 0, 0, 0, 0], HAND = { wave: 1, cheer: 1, pray: 1, dance: 0.8, cower: 0.9, laydown: 0.5, surrender: 1, surrender_shield: 1, flee: 0.8, held: 0.9, fly: 1, talk: 0.8, sleep: 0.6, dead: 0.7, sit: 0.6, run: 0.35, fight: 0 }, BUSY = /^(pray|sleep|dead|work|harvest|chop|mine|fight|shoot|march|cower|laydown|surrender)/;
/** Expression, eyes and fingers; with an id they change softly. */
function face(w, pool, i) {
  const { p, seed, align, memory } = w, t = folkTime.value, s = seed * 40, name = w.expression ?? expressionOf(p.name, w.type), m = mood(name, align, now6, w.type), busy = BUSY.test(p.name);
  if (name === 'content') m[1] += 0.55 * Math.max(0, Math.sin(seed * 97)) * Math.min(1, Math.max(0, align * 2 - 1)); // some show their teeth when they smile
  if (name === 'speaking' || name === 'laughing') m[1] *= name === 'laughing' ? 0.85 + 0.15 * Math.sin(t * 11 + s) : Math.max(0.05, 0.5 + 0.3 * Math.sin(t * 9 + s) + 0.3 * Math.sin(t * 14.3 + s));
  // Eyes wander until there is something to see
  let yaw = 0.3 * Math.sin(t * 0.5 + s) + 0.2 * Math.sin(t * 1.3 + s * 2), pitch = 0.08 * Math.sin(t * 0.7 + s);
  if (busy) yaw = pitch = 0;
  else if (w.at) {
    const dx = w.at[0] - w.x, dy = w.at[1] - w.y - 1.6 * w.m[1] * sizeOf(w.type), dz = w.at[2] - w.z, side = dx * w.cos - dz * w.sin, front = dx * w.sin + dz * w.cos, a = Math.atan2(side, front);
    if (Math.abs(a) < 2.2) { yaw = Math.max(-1.35, Math.min(1.35, a)); pitch = Math.max(-0.9, Math.min(0.9, Math.atan2(dy, Math.hypot(side, front)))); }
  }
  const hand = p.geared ? 0 : HAND[p.name] ?? (/^(carry|hold)_/.test(p.name) ? 0 : 0.55), goal = [m[0], m[1], m[2], m[3], yaw, pitch, hand, m[4], m[5]];
  if (memory) {
    const old = memory.face, k = old ? 1 - Math.exp(-Math.min(0.5, Math.max(0, t - memory.seen)) * 9) : 1;
    if (old) for (let j = 0; j < 9; j++) goal[j] = old[j] + (goal[j] - old[j]) * k;
    memory.face = goal; memory.seen = t;
  }
  pool.mood.set(goal.slice(0, 4), i * 4);
  pool.gaze[i * 4] = goal[4]; pool.gaze[i * 4 + 1] = goal[5]; pool.gaze[i * 4 + 2] = Math.min(1, goal[6]) + 2 * Math.round(goal[8] * 15); pool.gaze[i * 4 + 3] = goal[7];
}
