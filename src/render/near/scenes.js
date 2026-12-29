// Small scenes of 15 to 25 seconds among citizens who stand about or come along, only while the camera is near. The simulation knows nothing of
// them: its citizens go on with their day, only the pictures walk a few metres to a mark. Afterwards they walk after their citizens, on the way
// these took, and are one with them again as soon as nobody sees it. A new scene is one entry in SCENES; it is played as soon as all its people
// are delivered (cast.js). Animals are borrowed from the village (views/critters.js); is none near, the scene is left out.
//
//   roles: name → { who: persons of CAST who may play it, work: 1 also from the work, or: persons who play it when none of these is about, acts }
//   acts: [second, gesture under a good god, under an evil one, { at: [x, z] walk there first, face: role or [x, z], look: role, run: 1 }]; what is not said stays.
//         Gestures are those of gestures.js, folk/scene/doing.js and 'idle'. Metres; the open side is +z, there stands the camera.
//   clear: [x, z] other places without a wall · beasts: { kind, way: [second, x, z, action], evil: another way } · things: { kind, at: [x, y, z], size, from, to, of: animal that has it after `grab` }

import { CAST } from './cast.js';
import { headOf } from './faces.js';
import { shown } from './shown.js';

const { atan2, hypot, min, PI } = Math, smooth = (a, b, x) => { const t = min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const persons = (stage, sex) => Object.entries(CAST).filter(([, r]) => r[2] === stage && (sex === undefined || r[1] === sex) && !r[5]?.as).map(([n]) => n);
const WOMEN = persons('adult', 1), CHILDREN = persons('child'), ELDERS = persons('elder'), ADULTS = persons('adult');

/** @type {Record<string, any>} */
export const SCENES = {
  /** The landlady pours, the porter drinks, both laugh. Evil: a drop measured out, a bow for it, a look into the cup */
  tavern: {
    long: 22, roles: {
      host: { who: ['landlady'], acts: [[0, 'talk', 'idle', { at: [-0.45, 0], face: [0.7, 0.33], look: 'guest' }], [2.6, 'offer', 'offer'], [4.8, 'pour', 'pour'], [8.8, 'laugh', 'idle'], [12.6, 'talk', 'talk'], [16.5, 'laugh', 'idle']] },
      guest: { who: ['porter'], acts: [[0, 'talk', 'bow', { at: [0.45, 0], face: [-0.7, 0.33], look: 'host' }], [2.6, 'take', 'take'], [4.8, 'cup', 'cup'], [8.8, 'drink', 'drink'], [13, 'laugh', 'drink'], [16, 'drink', 'bow']] },
    },
  },
  /** The girl takes a loaf behind the back of the baker and shares it with the dog. Evil: she takes it under his eyes, he bows */
  loaf: {
    long: 24, beasts: [{ kind: 'dog', way: [[0, -1.85, 0.5, 'stand'], [7, -1.85, 0.5, 'quirk'], [10.8, -1.47, 0.62, 'eat'], [20, -1.47, 0.62, 'quirk']] }],
    things: [{ kind: 'stool', at: [0.95, 0, 0.05], size: 0.52 }, { kind: 'basket', at: [0.95, 0.62, 0.05] }], roles: {
      thief: { who: CHILDREN, acts: [[0, 'idle', 'idle', { at: [-0.25, 0.25], face: 'baker' }], [2, 'idle', 'idle', { at: [0.46, 0.1], face: [1.3, 0.02] }], [3.6, 'snatch', 'snatch'], [6.2, 'idle', 'idle', { at: [-0.6, 0.5], face: [-1.85, 0.6], run: 1 }], [9.2, 'feed', 'feed'], [16, 'laugh', 'idle'], [20, 'wave', 'idle', { face: 'baker' }]] },
      baker: { who: ['baker'], acts: [[0, 'idle', 'talk', { at: [1.65, -0.35], face: [3.3, -1.4] }], [3.4, 'idle', 'bow', { face: [3.9, -1] }], [7, 'puzzled', 'idle', { face: [0.95, 0.05] }], [13, 'scold', 'bow', { face: 'thief' }], [18, 'laugh', 'idle']] },
    },
  },
  /** The weaver holds cloth to a friend. Evil: she is measured like a doll and bows for it */
  cloth: {
    long: 22, roles: {
      weaver: { who: ['weaver'], acts: [[0, 'talk', 'idle', { at: [-0.31, -0.03], face: [0.63, 0.31], look: 'friend' }], [3, 'measure', 'measure'], [9.5, 'length', 'length'], [15, 'talk', 'idle'], [18, 'laugh', 'talk']] },
      friend: { who: WOMEN.filter((n) => n !== 'weaver'), acts: [[0, 'talk', 'idle', { at: [0.31, 0.03], face: [-0.63, 0.37], look: 'weaver' }], [2.6, 'model', 'model'], [15, 'laugh', 'bow'], [19, 'talk', 'idle']] },
    },
  },
  /** The fisherwoman mends her net, the cat takes the fish. Evil: she sees it coming and only points */
  net: {
    long: 22, beasts: [{ kind: 'cat', way: [[0, 1.9, 0.7, 'stand'], [5, 1.3, 0.55, 'quirk'], [8, 0.68, 0.34, 'eat'], [10.6, 3.4, 1.4, 'eat', 1]] }], things: [{ kind: 'fish', at: [0.52, 0.02, 0.3], of: 'cat', grab: 10.6 }],
    roles: { fisher: { who: ['fisher'], acts: [[0, 'mend', 'mend', { at: [0, 0], face: [0.15, 2] }], [10.9, 'shout', 'shout'], [16, 'mend', 'mend']] } },
  },
  /** The smith shows a child the sparks. Evil: the child stands there like an inspector */
  sparks: {
    long: 22, roles: {
      smith: { who: ['smith'], work: 1, acts: [[0, 'talk', 'idle', { at: [-0.5, 0], face: [0.41, 0.42] }], [3, 'forge', 'forge'], [14, 'talk', 'idle', { face: 'child', look: 'child' }], [18, 'laugh', 'bow']] },
      child: { who: CHILDREN, acts: [[0, 'talk', 'idle', { at: [0.98, -0.2], face: 'smith' }], [3.2, 'marvel', 'marvel', { face: [-0.05, 0.21] }], [14, 'laugh', 'talk', { face: 'smith' }], [18, 'cheer', 'idle']] },
    },
  },
  /** The old man tells, two children listen; a town has no old people in its first hour, then a grown-up does. Evil: he tells of himself, they bow at the end */
  tale: {
    long: 26, roles: {
      teller: { who: ELDERS, or: ADULTS, acts: [[0, 'tell', 'tell', { at: [0, -0.35], face: [0, 1] }], [21.5, 'sip', 'sip']] },
      left: { who: CHILDREN, acts: [[0, 'sit', 'idle', { at: [-0.98, 0.1], face: 'teller' }], [14, 'marvel', 'marvel'], [19, 'laugh', 'bow']] },
      right: { who: CHILDREN, acts: [[0, 'marvel', 'marvel', { at: [0.95, 0.2], face: 'teller' }], [8, 'sit', 'idle'], [19, 'cheer', 'bow']] },
    },
  },
};
/** What the crowd figure shows meanwhile, where there is no near person yet; the rest has the same name or stands */
const CROWD = { offer: 'talk', take: 'talk', pour: 'work', measure: 'talk', length: 'talk', scold: 'talk', puzzled: 'talk', forge: 'work', mend: 'sit', shout: 'sit', tell: 'sit', sip: 'sit', marvel: 'cheer', feed: 'cower', laugh: 'cheer' };
const SAME = new Set(['idle', 'talk', 'sit', 'wave', 'cheer', 'bow']);
export const crowdOf = (name) => CROWD[name] ?? (name === 'bow' ? 'pray' : SAME.has(name) ? name : 'idle');

/** Metres: camera to the place, from where citizens are called, how far apart they may be, how long the way behind a citizen may become; seconds until a scene is played again, for the way to the marks, for an animal that is late, and for actors who are not loaded yet */
export const NEARBY = { camera: 13, stop: 20, from: 24, gather: 13, leash: 120 }, REST = 45, GATHER = 14, LATE = 12, WISH = 6;
/** Acts of the simulation in which nobody misses a citizen */
const LAZY = new Set(['idle', 'chat', 'sit', 'play', 'wave', 'wander']);
/** … those on the way to which a citizen may stop for a moment */
const PASSING = new Set([...LAZY, 'fun', 'care', 'pray', 'eat', 'work', 'trail']);
/** … and those in which nobody goes on playing */
const URGENT = new Set(['flee', 'held', 'kneel', 'down', 'fight', 'shoot', 'march', 'garrison', 'follow']);
const unbound = (p) => !p.carry && !p.door && !p.fly && p.job !== 'soldier' && p.anim !== 'dance';
export const lazy = (p, work) => unbound(p) && !p.path && (LAZY.has(p.act) || (!!work && p.act === 'work'));
/** Lazy, or empty-handed on the way to something that can wait. */
export const callable = (p, work) => lazy(p, work) || (unbound(p) && !!p.path && PASSING.has(p.act));

/** Scenes for which everybody is delivered. */
export const ready = (cast = CAST, beast = (/** @type {string} */ _) => false, scenes = SCENES) => Object.entries(scenes).filter(([, s]) => {
  const taken = new Set(); // everybody needs a face of their own
  return (s.beasts ?? []).every((b) => beast(b.kind)) && Object.values(s.roles).sort((a, b) => a.who.length - b.who.length).every((r) => { const n = r.who.find((x) => cast[x] && !cast[x][5]?.later && !taken.has(headOf(x))); if (n) taken.add(headOf(n)); return !!n; });
}).map(([name]) => name);

/** The line that counts at a second, with place and direction of earlier ones. */
export function lineAt(acts, t, good) {
  let at = [0, 0], face = null, look = null, now = acts[0], run = false;
  for (const a of acts) { if (a[0] > t) break; now = a; if (a[3]?.at) { at = a[3].at; run = !!a[3].run; } if (a[3]?.face) { face = a[3].face; look = null; } if (a[3]?.look) look = a[3].look; }
  return { name: good ? now[1] : now[2], since: t - now[0], at, face, look: look ?? (typeof face === 'string' ? face : null), run };
}

/** Metres per second: to a mark, running in a scene, at most after a citizen when seen, and unseen; metres between two points of a citizen's way, and of a jump */
const WALK = 1.25, RUN = 2.7, HOME = 2, UNSEEN = 9, CRUMB = 0.7, JUMP = 6, turned = (from, to, k) => { let d = to - from; d -= Math.round(d / (2 * PI)) * 2 * PI; return from + d * k; };

/** Metres from the middle of the people to where a scene may stand */
const PLACES = [[0, 0], ...[1.5, 3, 4.5].flatMap((r) => Array.from({ length: 8 }, (_, i) => [r * Math.cos((i * PI) / 4), r * Math.sin((i * PI) / 4)]))];

/** Metres: a camera so near to a scene that people in between would hide it; how far behind it they pass; metres per second to the side */
const FRONT = { camera: 7.5, back: 0.7, step: 2 };

/** Decides what is played where. Pure: free(x, z) tells whether somebody can stand there, metres everywhere. */
export class Stage {
  /** @param {{ free: (x: number, z: number) => boolean, room?: (x: number, z: number) => boolean, road?: (x: number, z: number) => boolean, seen?: (x: number, z: number) => boolean, fine?: (id: number) => boolean, borrow?: (kind: string, x: number, z: number) => any, names?: string[], scenes?: Record<string, any> }} o
   *  free: can one walk here, room: is it a place for a scene too, road: people pass here, seen: is this place in the picture, fine: is this citizen shown as a finely made person */
  constructor({ free, room = free, road = () => false, seen = () => true, fine = () => true, names = ready(), scenes = SCENES, borrow = () => null }) { this.free = free; this.room = room; this.road = road; this.seen = seen; this.fine = fine; /** @type {Set<number>} those a scene waits for: they get a place in memory first */ this.wish = new Set(); this.wished = 0; this.borrow = borrow; /** @type {(name: string) => boolean} is it the weather for this scene (weather.js) */ this.suits = () => true; this.names = names; this.scenes = scenes; this.dt = 0; this.eye = [0, 0, 0]; this.time = 0; /** @type {any} */ this.scene = null; /** @type {Map<number, any>} */ this.actors = new Map(); /** @type {any[]} */ this.about = []; this.played = new Map(); this.good = 1; this.look = 0; /** @type {Map<number, any>} */ this.passing = new Map(); }
  begin(dt, eye) { this.dt = dt; this.time += dt; this.eye = eye; this.about.length = 0; }

  /** Every citizen out of doors, and who plays also from indoors, once per frame. @param {string | null} person of the table @param {boolean} away in the hand, in the air … @param {string} [tone] what differs between two of the same person @returns {any} where and how the picture stands, or null: as the simulation says */
  place(id, person, p, pos, yaw, align, away, tone = '') {
    let a = this.actors.get(id);
    if (!a) {
      if (!this.names.length) return null;
      if (person && !away && !this.scene && hypot(pos.x - this.eye[0], pos.y - this.eye[1], pos.z - this.eye[2]) < NEARBY.from && callable(p, true)) this.about.push({ id, person, tone, x: pos.x, z: pos.z, y: pos.y, yaw, align, p });
      return null;
    }
    a.seen = this.time;
    if (away) { this.drop(a); return null; }
    // The way of the citizen: the picture goes after it, never through a wall
    const { trail } = a, [lx, lz] = a.last, jump = hypot(pos.x - lx, pos.z - lz) > JUMP; a.last = [pos.x, pos.z];
    if (jump) { this.drop(a); return null; }
    const end = trail[trail.length - 1]; if (hypot(pos.x - end[0], pos.z - end[1]) > CRUMB) trail.push([pos.x, pos.z]);
    if (a.role && (URGENT.has(p.act) || trail.length * CRUMB > NEARBY.leash)) this.stop();
    const s = this.scene, { dt } = this; let x = pos.x, z = pos.z, name = '', since = 0, face = yaw, speed;
    if (a.role && s) {
      const l = lineAt(s.def.roles[a.role].acts, s.t, s.good); [x, z] = this.world(l.at); name = l.name; since = l.since; speed = l.run && s.good ? RUN : WALK;
      const f = typeof l.face === 'string' ? [...this.actors.values()].find((o) => o.role === l.face) : null, to = f ? [f.x, f.z] : l.face ? this.world(l.face) : null; if (to) face = atan2(to[0] - x, to[1] - z);
      a.look = (l.look === l.face ? f : [...this.actors.values()].find((o) => o.role === l.look)) ?? null;
    } else {
      a.look = null; const hidden = !this.seen(a.x, a.z);
      // Nobody sees the one nor the other place: together again
      if (hidden && !this.seen(x, z)) { this.forget(id); return null; }
      // The last point of the way that is close by is the next one
      let k = -1; for (let i = trail.length - 1; i >= 0; i--) if (hypot(trail[i][0] - a.x, trail[i][1] - a.z) < CRUMB * 1.5) { k = i; break; }
      if (k >= 0) { trail.splice(0, k + (k < trail.length - 1 ? 1 : 0)); a.home = true; }
      if (trail.length > 1 || !a.home) [x, z] = trail[0];
      speed = URGENT.has(p.act) ? 5 : hidden ? UNSEEN : min(HOME, WALK + 0.1 * trail.length);
    }
    const dx = x - a.x, dz = z - a.z, far = hypot(dx, dz), step = min(far, speed * dt); if (far > 0) { a.x += (dx / far) * step; a.z += (dz / far) * step; }
    const last = a.role || trail.length < 2; a.going = far - step > 0.03 || !last; a.there = !a.going; a.yaw = turned(a.yaw, a.going && far > 0.12 ? atan2(dx, dz) : face, 1 - Math.exp(-dt * 8));
    if (!a.role && !a.going) { this.forget(id); return null; }
    a.run = speed > 2.2; a.name = a.going ? '' : s?.t ? name : 'idle'; a.since = since; a.good = s?.good ?? true;
    shown.set(id, a); return a;
  }
  /** Who only passes goes round a scene: behind it, behind a camera that is close, or past the side, but not between them. @returns {number[] | null} metres to the side: [x, z] */
  aside(id, x, z, yaw) {
    const s = this.scene; let a = this.passing.get(id), to = null;
    if (s && !this.actors.has(id)) {
      // u: from the scene to the camera, v: across; the picture is what lies between
      const ex = this.eye[0] - s.x, ez = this.eye[2] - s.z, far = hypot(ex, ez) || 1, ux = ex / far, uz = ez / far, rx = x - s.x, rz = z - s.z, f = rx * ux + rz * uz, l = rx * uz - rz * ux, r = s.wide, close = far < FRONT.camera, end = close ? far + FRONT.back : r, crossing = Math.abs(Math.sin(yaw) * ux + Math.cos(yaw) * uz) < 0.7;
      const ways = !(f > -r && f < end) && crossing ? [] : crossing ? [-r - f, end - f].map((d) => [d, d * ux, d * uz]) : Math.abs(l) < r ? [r - l, -r - l].map((d) => [d, d * uz, -d * ux]) : [];
      if (ways.length) {
        const beside = crossing ? Math.abs(l) : f < 0 ? -f : Math.max(0, f - end + r), sort = ways.sort((p, q) => Math.abs(p[0]) - Math.abs(q[0])), much = (d) => 1 - smooth(r * 0.7, r + 2.6 + Math.abs(d) * 0.6, beside);
        const go = (w, k = 1) => { const n = much(w[0]) * k; return [w[1] * n, w[2] * n]; }, side = a?.side && ways.find((w) => Math.sign(w[0]) === a.side), list = side ? [side, ...sort.filter((w) => w !== side)] : sort;
        if (much(list[0][0]) > 0) for (const [w, k] of [...list.map((w) => [w, 1]), ...list.map((w) => [w, 0.7]), ...list.map((w) => [w, 0.45])]) { const p = go(w, k); if (this.free(x + p[0], z + p[1])) { to = p; if (!a) this.passing.set(id, a = { x: 0, z: 0, side: 0, seen: 0 }); a.side = Math.sign(w[0]); break; } }
      }
    }
    if (a) [a.tx, a.tz] = to ?? [0, 0];
    if (!a) return null;
    const k = Math.min(1 - Math.exp(-this.dt * 3), (this.dt * FRONT.step) / (hypot(a.tx - a.x, a.tz - a.z) || 1)); a.x += (a.tx - a.x) * k; a.z += (a.tz - a.z) * k; a.seen = this.time;
    if (!a.tx && !a.tz && hypot(a.x, a.z) < 0.02) { this.passing.delete(id); if (!this.actors.has(id)) shown.delete(id); return null; }
    if (!this.actors.has(id)) shown.set(id, { x: x + a.x, z: z + a.z });
    return [a.x, a.z];
  }
  /** Does somebody who only passes stand before the scene, close to the camera? Then the picture gives way (index.js veil). */
  hides(id, x, z) {
    const s = this.scene; if (!s || !(s.t > 0) || this.actors.has(id)) return false;
    const ex = this.eye[0] - s.x, ez = this.eye[2] - s.z, far = hypot(ex, ez) || 1; if (far > FRONT.camera * 1.3) return false;
    const rx = x - s.x, rz = z - s.z, f = (rx * ex + rz * ez) / far, l = Math.abs(rx * ez - rz * ex) / far; return f > 0.55 && f < far + 0.4 && l < s.wide * (1 - f / far) + 0.5;
  }
  forget(id) { this.actors.delete(id); shown.delete(id); }
  /** Another land. */
  clear() { this.stop(); this.wish.clear(); for (const id of [...this.actors.keys(), ...this.passing.keys()]) this.forget(id); this.passing.clear(); }
  /** From the space of the scene into the world */
  world([x, z], s = this.scene) { return [s.x + x * s.cos + z * s.sin, s.z - x * s.sin + z * s.cos]; }
  drop(a) { const mine = !!a.role; this.forget(a.id); if (mine) this.stop(); }
  /** The end, or somebody has to go: all walk back to their citizens. @param {boolean} [failed] it did not come to anything: soon again */
  stop(failed = false) { for (const a of this.actors.values()) if (a.role) a.home = false; if (this.scene) { this.played.set(this.scene.name, this.time - (failed ? REST - 8 : 0)); for (const b of this.scene.beasts) b.loan.free(); } this.scene = null; for (const a of this.actors.values()) a.role = ''; }

  end() {
    for (const a of this.actors.values()) if (a.seen !== this.time) this.drop(a);
    for (const [id, a] of this.passing) if (a.seen !== this.time) { this.passing.delete(id); shown.delete(id); }
    const s = this.scene;
    if (s) {
      if (hypot(s.x - this.eye[0], s.y - this.eye[1], s.z - this.eye[2]) > NEARBY.stop) { this.stop(); return; }
      if (s.t > 0) { if (!this.late(s)) s.t += this.dt; else if ((s.late += this.dt) > LATE) this.stop(true); if (this.scene && s.t >= s.def.long) this.stop(); } else { s.wait += this.dt; if ([...this.actors.values()].filter((a) => a.role).every((a) => a.there)) s.t = 1e-6; else if (s.wait > GATHER) this.stop(true); }
      if (this.scene) this.lead(s);
      return;
    }
    // Two looks around per second are enough
    if (this.about.length && this.time >= this.look && !this.actors.size) { this.look = this.time + 0.5; this.start(); }
  }
  /** Is an animal still on its way to the mark that it has to leave now? Then all go on with what they do, but not for ever. */
  late(s) { return s.beasts.some((b) => { const next = b.way.find((w) => w[0] > s.t); return !!next && s.t + this.dt >= next[0] && (!b.line || !b.loan.arrived || this.off(b) > 0.7); }); }
  /** Metres from an animal to its mark */
  off(b) { const [x, z] = this.world([b.line[1], b.line[2]]), { at } = b.loan; return hypot(at.x - x, at.z - z); }
  /** The scene that was not played for the longest time and for which everybody is there. */
  start() { if (!this.begins(this.fine) && this.time >= this.wished) { this.wish.clear(); this.begins(() => true, true); } }
  /** @param {(id: number) => boolean} fine who may play @param {boolean} [only] nothing begins yet: a wish for those who are missing */
  begins(fine, only = false) {
    const list = this.names.filter((n) => this.suits(n) && this.time - (this.played.get(n) ?? -REST) >= REST).sort((a, b) => (this.played.get(a) ?? -REST) - (this.played.get(b) ?? -REST));
    const away = (c) => hypot(c.x - this.eye[0], c.z - this.eye[2]), near = this.about.filter((c) => fine(c.id)).sort((a, b) => away(a) - away(b));
    for (const name of list) {
      const def = this.scenes[name], roles = Object.entries(def.roles).sort((a, b) => a[1].who.length - b[1].who.length);
      for (const first of near.filter((c) => fitsRole(c, roles[0][1]))) {
        const cast = [first]; for (const [, r] of roles.slice(1)) { const c = near.filter((o) => fitsRole(o, r) && !cast.some((q) => q === o || headOf(q.person) === headOf(o.person)) && hypot(o.x - first.x, o.z - first.z) < NEARBY.gather).sort((a, b) => +r.who.includes(b.person) - +r.who.includes(a.person) || hypot(a.x - first.x, a.z - first.z) - hypot(b.x - first.x, b.z - first.z))[0]; if (!c) break; cast.push(c); }
        if (cast.length < roles.length) continue;
        const x = cast.reduce((n, c) => n + c.x, 0) / cast.length, z = cast.reduce((n, c) => n + c.z, 0) / cast.length, spot = this.spot(def, x, z, first.y, cast, roles.map(([, r]) => r));
        if (!spot) continue;
        if (only) { this.wish = new Set(cast.map((c) => c.id)); this.wished = this.time + WISH; return false; }
        const beasts = []; for (const b of def.beasts ?? []) { const loan = this.borrow(b.kind, x, z); if (loan) beasts.push({ kind: b.kind, way: b.way, loan, line: null, played: false }); }
        if (beasts.length < (def.beasts?.length ?? 0)) { for (const b of beasts) b.loan.free(); break; }
        this.wish.clear(); this.scene = { name, def, ...spot, y: first.y, wide: min(2.4, 0.9 + Math.max(...roles.flatMap(([, r]) => r.acts.map((a) => (a[3]?.at ? hypot(...a[3].at) : 0))))), late: 0, t: 0, wait: 0, good: first.align > 0.5, beasts };
        cast.forEach((c, i) => this.actors.set(c.id, { id: c.id, role: roles[i][0], x: c.x, z: c.z, yaw: c.yaw, seen: this.time, last: [c.x, c.z], trail: [[c.x, c.z]], home: false, there: false, going: true, name: '', since: 0, run: false, look: null, good: true }));
        return true;
      }
    }
    return false;
  }
  /** Turned to the camera where there is room, nothing in front of any mark, and everybody gets there straight on, beside the road rather than on it. */
  spot(def, x0, z0, y, cast, roles) {
    const marks = [[0, 0], ...Object.values(def.roles).flatMap((r) => r.acts.map((a) => a[3]?.at).filter(Boolean)), ...(def.beasts ?? []).flatMap((b) => b.way.map((w) => [w[1], w[2]])), ...(def.clear ?? [])], [ex, ey, ez] = this.eye;
    let best = null;
    for (const [ox, oz] of PLACES) {
      const x = x0 + ox, z = z0 + oz, d = hypot(x - ex, y - ey, z - ez), to = atan2(ex - x, ez - z); if (d >= NEARBY.camera || !this.room(x, z)) continue; 
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.5, -2.5]) {
        const s = { x, z, sin: Math.sin(to + turn), cos: Math.cos(to + turn), yaw: to + turn }, at = marks.map((m) => this.world(m, s)); if (!at.every(([a, b]) => this.room(a, b) && this.free((a + x) / 2, (b + z) / 2))) continue;
        const worth = hypot(ox, oz) * 0.4 + Math.abs(turn) * 1.5 + (at.some(([a, b]) => this.road(a, b)) ? 4 : 0) + (this.seen(x, z) ? 0 : 3) + (d < 2.5 ? 3 : 0); if (best && worth >= best.worth) continue;
        if ([[x, z], ...at].every(([a, b]) => this.view(a, y, b)) && cast.every((c, i) => this.straight(c, this.world(roles[i].acts[0][3].at, s)))) best = { worth, s };
      }
    }
    return best?.s ?? null;
  }
  /** Is nothing between the camera and the place, as far as the look goes lower than a door? */
  view(x, y, z) { const [ex, ey, ez] = this.eye, high = ey - y - 0.9, d = hypot(ex - x, ez - z), n = Math.ceil(d / 0.6); for (let i = 1; i < n; i++) if ((high * i) / n + 0.9 < 2.6 && !this.free(x + ((ex - x) * i) / n, z + ((ez - z) * i) / n)) return false; return true; }
  /** Can one walk there without a bend, in time? */
  straight(c, [x, z]) { const d = hypot(x - c.x, z - c.z), n = Math.ceil(d / 0.6); if (d > GATHER * WALK * 0.9) return false; for (let i = 1; i <= n; i++) if (!this.free(c.x + ((x - c.x) * i) / n, c.z + ((z - c.z) * i) / n)) return false; return true; }

  /** Sends the borrowed animals from mark to mark; there they do what the line says, turned to the nearest of the people. */
  lead(s) {
    for (const b of s.beasts) {
      const i = b.way.reduce((n, o, k) => (o[0] <= s.t ? k : n), 0), w = b.way[i];
      if (b.line !== w) { b.line = w; b.played = false; const [x, z] = this.world([w[1], w[2]]); if (!b.loan.go(x, z, !i || !!w[4])) { this.stop(true); return; } }
      if (!b.loan.arrived) b.loan.look?.(null); // still wanted
      if (b.played || !b.loan.arrived || !s.t) continue;
      b.played = true; const { x, z } = b.loan.at, to = [...this.actors.values()].filter((o) => o.role).sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0];
      b.loan.play(w[3], Math.max(1, (b.way[i + 1]?.[0] ?? s.def.long) - s.t)); if (to && !w[4]) b.loan.face(atan2(to.x - x, to.z - z));
    }
  }
  /** Things that stand about: { kind, x, y above the ground, z, yaw, size } */
  things() {
    const s = this.scene; if (!s?.t) return [];
    return (s.def.things ?? []).map((o) => {
      const a = o.of && s.t >= o.grab ? s.beasts.find((b) => b.kind === o.of)?.loan.at : null, [x, z] = a ? [a.x + Math.sin(a.yaw) * 0.24, a.z + Math.cos(a.yaw) * 0.24] : this.world([o.at[0], o.at[2]]);
      return { kind: o.kind, x, z, y: a ? 0.15 : o.at[1], yaw: a ? a.yaw : s.yaw, size: o.size ?? 1 };
    });
  }
}
const fitsRole = (c, r) => (r.who.includes(c.person) || !!r.or?.includes(c.person)) && callable(c.p, r.work);
