// What belongs to armies besides the soldiers (views/people.js): flags with the level of the platoon, siege engines, camps, arrows,
// the flag that rises over a town while it is being taken. Stones of the engines are rocks (views/nature.js).

import * as T from 'three';
import { ARMS } from '../../sim/data/army.js';
import { topEngine } from '../../sim/systems/army/muster.js';
import { clamp, seeded } from '../kit/random.js';
import { source } from '../modelSource.js';
import { createFlames } from '../town/flames.js';
import { createStage } from '../town/stage.js';
import { createVolley } from '../town/volley.js';
import { formOf } from './buildings.js';
import { seatTone } from '../effects/shared.js';

const TURN = Math.PI / 2048, UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(1, 0, 0), KIND = { sword: 0, bow: 1, catapult: 2 };
/** Levels 1 … 5 in silver, 6 … 10 in gold */
const SILVER = new T.Color('#dfe9f6'), GOLD = new T.Color('#ffc23a'), FULL = 1000000;
/** A platoon that rests this long, and this far from home, puts up tents: ticks, metres */
const CAMP = { after: 150, home: 60, each: 15, most: 4 };
const DUST = ['#cdb88f', '#b9a27c'], WRECK = ['#8a6540', '#c99a63', '#6b4a30'];
const m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), one = new T.Vector3();

export function createArmy(ctx, models = source) {
  const root = new T.Group(), stage = createStage(ctx, root), volley = createVolley(root), flames = createFlames(root, { capacity: 16, halos: false }), recs = new Map(), { rnd } = seeded(91);
  root.name = 'army';
  ctx.scene.add(root);
  const marks = new T.InstancedMesh(new T.OctahedronGeometry(0.17).scale(1, 1.35, 1), new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.16, flatShading: true }), 256);
  marks.setColorAt(0, GOLD); marks.frustumCulled = false; marks.visible = false; marks.count = 0;
  root.add(marks);
  let stamp = 0, stars = 0, fresh = true;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
  const emit = (o) => ctx.world.particles?.emit(o);
  const pool = (type, people, level = 0) => stage.pool(`${type}|${people}|${level}`, () => (fresh || !models.threads() || models.want(type, people, level, { rank: -500 }) ? models.building(type, people, level) : null));
  const recOf = (id, e) => { let r = recs.get(id); if (!r) recs.set(id, (r = { yaw: (e.rot ?? 0) * TURN, up: 0, rest: ctx.sim.tick, tents: null, camp: 0, kick: 0, x: e.x / 1000, z: e.z / 1000, roll: 0 })); r.stamp = stamp; return r; };
  const peopleOf = (q) => ctx.sim.gods[q.god]?.people ?? ctx.sim.get(q.town)?.people ?? 'lindra';

  function flag(q, r, pos, dt) {
    const p = pool('banner', peopleOf(q), KIND[q.arm] ?? 0), far = v1.set(pos.x, pos.y, pos.z).distanceTo(ctx.camera.position);
    r.up = Math.min(1, r.up + dt * 2.5);
    // Turned to the eye and larger in the distance: it is what the player gives orders to
    const s = clamp(far / 50, 1, 3.4) * (1 - (1 - r.up) ** 3), yaw = Math.atan2(ctx.camera.position.x - pos.x, ctx.camera.position.z - pos.z), align = formOf(ctx.align.at(pos.x, pos.z));
    stage.put(p, m4.compose(v1.set(pos.x, pos.y - 0.05, pos.z), q1.setFromAxisAngle(UP, yaw), one.setScalar(Math.max(0.01, s))), align);
    // Playing together: a big gem over it in the colour of the seat
    const mine = seatTone(ctx.sim.gods[q.god]);
    if (mine && stars < marks.instanceMatrix.count) { marks.setMatrixAt(stars, m4.compose(v2.set(pos.x, pos.y + 5.75 * s, pos.z), q1, one.setScalar(s * 2.4))); marks.setColorAt(stars++, mine); }
    const n = ((q.level - 1) % 5) + 1, colour = q.level > 5 ? GOLD : SILVER;
    for (let i = 0; i < n && stars < marks.instanceMatrix.count; i++) {
      const k = i - (n - 1) / 2, x = k * 0.42 * s, y = (4.95 - 0.1 * k * k) * s;
      marks.setMatrixAt(stars, m4.compose(v2.set(pos.x + Math.cos(yaw) * x, pos.y + y, pos.z - Math.sin(yaw) * x), q1, one.setScalar(s))); marks.setColorAt(stars++, colour);
    }
  }

  /** The engine has the place of the flag; that stands at its side. */
  function beside(q, pos) { const a = q.rot * TURN, x = pos.x + Math.cos(a) * 3, z = pos.z - Math.sin(a) * 3; return { x, y: ground(x, z), z }; }

  /** Places for tents behind the last row, where nothing stands and the ground is even. */
  function pitch(q) {
    const S = ctx.sim, home = S.get(q.town), out = [], a = q.rot * TURN, men = Math.max(1, q.had ?? q.want), x0 = q.x / 1000, z0 = q.z / 1000;
    if (home && Math.hypot(home.x - q.x, home.z - q.z) < CAMP.home * 1000) return out;
    const wide = Math.max(3, Math.min(20, Math.floor(Math.sqrt(2 * men)))), back = Math.ceil(men / wide) * 1.3 + 6.5, n = clamp(Math.ceil(men / CAMP.each), 1, CAMP.most);
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 7.5, x = x0 + Math.cos(a) * u - Math.sin(a) * back, z = z0 - Math.sin(a) * u - Math.cos(a) * back, X = Math.round(x * 1000), Z = Math.round(z * 1000);
      if (!S.terrain.inside(X, Z) || S.terrain.isWater(X, Z) || S.near(X, Z, 9000, 'building').length || S.near(X, Z, 3500, 'tree').length || S.near(X, Z, 3500, 'rock').length) continue;
      const h = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([dx, dz]) => ground(x + dx, z + dz)), low = Math.min(...h);
      if (Math.max(...h) - low < 1.3) out.push({ x, y: low, z, rot: a + (((q.id * 7 + i * 5) % 9) - 4) * 0.05 });
    }
    return out;
  }
  function camp(q, r, dt) {
    const S = ctx.sim, still = !q.path && !q.busy && (!q.order || q.order === 'follow') && q.ready !== 0;
    if (!still) { r.rest = S.tick; if (r.camp <= 0) r.tents = null; } else if (!r.tents && S.tick - r.rest > CAMP.after) r.tents = pitch(q);
    r.camp = clamp(r.camp + (still && r.tents ? dt : -dt) * 1.4);
    if (!r.camp || !r.tents) return;
    const people = peopleOf(q);
    for (const t of r.tents) {
      const p = pool('tent', people), align = formOf(ctx.align.at(t.x, t.z)), s = Math.max(0.01, r.camp);
      stage.put(p, m4.compose(v1.set(t.x, t.y, t.z), q1.setFromAxisAngle(UP, t.rot), one.set(1, s, 1)), align);
      if (r.camp === 1) for (const f of p?.model.fires ?? []) { v2.set(f[0], f[1], f[2]).applyMatrix4(m4); flames.add(v2.x, v2.y, v2.z, 0.6, 1 - align, t.y); }
    }
  }

  function engine(e, q, r, pos, dt, built) {
    let turn = (e.rot ?? 0) * TURN - r.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    r.yaw += turn * Math.min(1, dt * 3);
    const way = Math.hypot(pos.x - r.x, pos.z - r.z);
    r.x = pos.x; r.z = pos.z; r.roll += way < 4 ? way : 0;
    r.kick = Math.max(0, r.kick - dt * 1.3);
    if (r.roll > 1.4) { r.roll = 0; emit({ x: pos.x - Math.sin(r.yaw) * 2, y: pos.y + 0.15, z: pos.z - Math.cos(r.yaw) * 2, count: 3, colour: DUST, spread: 1.2, speed: 0.6, up: 0.5, size: 0.6, grow: 2.2, life: 1, gravity: -0.1, drag: 2, soft: 1, alpha: 0.35 }); }
    // Stands on the slope; leaps back when it has thrown
    const dx = Math.sin(r.yaw), dz = Math.cos(r.yaw), slope = Math.atan2(ground(pos.x - dx * 2, pos.z - dz * 2) - ground(pos.x + dx * 2, pos.z + dz * 2), 4), jolt = Math.sin(r.kick * Math.PI * 3) * r.kick;
    q1.setFromAxisAngle(UP, r.yaw).multiply(q2.setFromAxisAngle(RIGHT, clamp(slope, -0.4, 0.4) - jolt * 0.12));
    stage.put(pool('catapult', peopleOf(q)), m4.compose(v1.set(pos.x - dx * jolt * 0.35, pos.y + Math.abs(jolt) * 0.12, pos.z - dz * jolt * 0.35), q1, one.setScalar(1)), formOf(ctx.align.at(pos.x, pos.z)), built < 1 ? 0.25 + built * 3.4 : 0, built < 1 ? 0 : clamp(1 - e.hp / Math.max(1, topEngine(q))) * 0.8);
  }

  /** Towns that are being taken: the flag of the attacker rises beside the centre. */
  function sieges() {
    const { sieges: list = {} } = ctx.sim.sys.army ?? {};
    for (const id in list) {
      let b = null;
      for (const o of ctx.sim.all('building')) if (o.type === 'centre' && o.town === Number(id)) { b = o; break; }
      if (!b) continue;
      const a = b.rot * TURN, u = b.w / 2000 + 2.5, x = b.x / 1000 + u * (Math.cos(a) + Math.sin(a)), z = b.z / 1000 + u * (Math.cos(a) - Math.sin(a)), k = clamp(list[id].done / FULL);
      stage.put(pool('captured_flag', ctx.sim.gods[list[id].god]?.people ?? 'lindra'), m4.compose(v1.set(x, ground(x, z) - 8.6 * (1 - k), z), q1.setFromAxisAngle(UP, a), one.setScalar(1.15)), formOf(ctx.align.at(x, z)));
    }
  }

  const landed = (x, y, z, fire) => { if (y - ground(x, z) < 1.4) emit({ x, y, z, count: fire ? 6 : 2, colour: fire ? ['#ffb24a', '#ff7a2e'] : DUST, spread: 0.15, speed: 0.8, up: 0.8, size: 0.22, life: 0.6, gravity: 2, soft: 0.7, glow: fire ? 1 : 0, alpha: 0.6 }); };
  const spark = (x, y, z) => emit({ x, y, z, count: 1, colour: ['#ffb24a', '#ff8a3a'], spread: 0.05, speed: 0.1, up: 0.2, size: 0.3, life: 0.35, gravity: -0.3, glow: 1, soft: 0.8 });

  return {
    stats: { recs, stage, volley, marks, flames },
    update(frame) {
      const S = ctx.sim, { dt } = frame;
      stamp++; stars = 0;
      stage.begin(); flames.begin();
      if (S.count('platoon')) for (const q of S.all('platoon')) {
        const pos = frame.pos(q.id);
        if (!pos) continue;
        const r = recOf(q.id, q);
        flag(q, r, q.arm === 'catapult' ? beside(q, pos) : pos, dt);
        camp(q, r, dt);
        if (q.arm === 'catapult' && !q.ready && q.paid) engine(q, q, r, pos, dt, clamp(q.work / ARMS.catapult.build));
      }
      if (S.count('engine')) for (const e of S.all('engine')) { const pos = frame.pos(e.id), q = S.get(e.platoon); if (pos && q) engine(e, q, recOf(e.id, e), pos, dt, 1); }
      sieges();
      stage.flush(); flames.end(); flames.update();
      // What is here from the start was made while loading; the rest of what armies need is asked for in good time
      if (fresh) { fresh = false; if (models.threads()) for (const { people } of S.gods) { for (let l = 0; l < 3; l++) models.want('banner', people, l, { rank: 2000 }); for (const type of ['tent', 'catapult', 'captured_flag']) models.want(type, people, 0, { rank: 2001 }); } }
      models.work();
      marks.count = stars; marks.visible = stars > 0;
      if (stars) marks.instanceMatrix.needsUpdate = marks.instanceColor.needsUpdate = true;
      volley.update(dt, ctx.camera.position, landed, spark);
      for (const [id, r] of recs) if (r.stamp !== stamp) recs.delete(id);
    },
    event(e) {
      const x = e.x / 1000, z = e.z / 1000;
      if (e.type === 'shot') {
        if (e.arm === 'bow') { volley.shoot(x, e.y / 1000, z, e.tx / 1000, e.ty / 1000, e.tz / 1000, !!e.fire); return; }
        for (const o of ctx.sim.near(e.x, e.z, 2000, 'engine')) { const r = recs.get(o.id); if (r) r.kick = 1; }
        emit({ x, y: ground(x, z) + 0.4, z, count: 14, colour: DUST, spread: 1.8, speed: 1.6, up: 0.8, size: 0.9, grow: 2.2, life: 1.2, gravity: -0.1, drag: 2, soft: 1, alpha: 0.4 });
      } else if (e.type === 'clash') emit({ x: x + (rnd() - 0.5) * 3, y: ground(x, z) + 1.2, z: z + (rnd() - 0.5) * 3, count: 6, colour: ['#fff6dc', '#ffd98a'], spread: 0.8, speed: 2.4, up: 1.6, size: 0.12, life: 0.4, gravity: 6, glow: 1 });
      else if (e.type === 'fell') emit({ x, y: ground(x, z) + 0.3, z, count: 5, colour: DUST, spread: 0.4, speed: 0.6, up: 0.4, size: 0.5, grow: 2, life: 0.9, gravity: -0.1, drag: 2, soft: 1, alpha: 0.35 });
      else if (e.type === 'siegeHit') { emit({ x, y: ground(x, z) + 1, z, count: 26, colour: DUST, spread: 1.4, speed: 3, up: 2.4, size: 1.1, grow: 2.4, life: 1.6, gravity: -0.1, drag: 1.8, soft: 1, alpha: 0.5 }); emit({ x, y: ground(x, z) + 1, z, count: 14, colour: ['#8f8274', '#a79a88'], spread: 0.6, speed: 4, up: 4, size: 0.24, life: 1.6, gravity: 9.8, bounce: 0.3 }); }
      else if (e.type === 'engineLost') emit({ x, y: ground(x, z) + 1, z, count: 30, colour: WRECK, spread: 1.2, speed: 3.4, up: 4, size: 0.34, life: 1.8, gravity: 9.8, bounce: 0.3 });
      else if (e.type === 'levelUp' || e.type === 'mustered' || e.type === 'townTaken') emit({ x, y: ground(x, z) + 4, z, count: e.type === 'mustered' ? 14 : 34, colour: ['#ffe08a', '#fff3c8'], spread: 1, speed: 1.8, up: 2.4, size: 0.28, life: 1.6, gravity: 1.4, glow: 1, soft: 0.6 });
    },
    rebuild() { fresh = true; recs.clear(); volley.clear(); },
    dispose() { stage.dispose(); volley.dispose(); flames.dispose(); recs.clear(); ctx.scene.remove(root); marks.geometry.dispose(); marks.material.dispose(); marks.dispose(); },
  };
}
