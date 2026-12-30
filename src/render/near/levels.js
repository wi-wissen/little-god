// Which citizen is seen at which level, and who stays loaded. Plain numbers, no Three.js.
// 0 and 1 are the two usual skinned models. Slot 2 belongs to the instanced crowd.
// The active speaker can temporarily replace 0 without disturbing the distance plan.
export const DIALOGUE = 3, PORTRAITS = 2; // speaking and fading out

/** near: full faces at once; close: of these with the largest pictures; loaded: people in memory, persons: different ones among them (the same person twice shares shape and pictures); arms: soldiers with a full face;
 *  ranks: soldiers of the same person at once; spare: full faces kept though nobody needs them now; mega: all of it together in megabytes (figures.js weigh) */
export const LIMITS = { high: { near: 8, close: 2, loaded: 18, persons: 12, arms: 3, ranks: 10, spare: 1, mega: 350 }, medium: { near: 4, close: 2, loaded: 16, persons: 12, arms: 3, ranks: 8, spare: 1, mega: 200 }, low: { near: 3, close: 1, loaded: 8, persons: 5, arms: 2, ranks: 4, spare: 0, mega: 100 } };
/** Metres (at 40° field of view): largest pictures, full face, middle level, loading; people keep a level up to KEEP times as far */
export const RANGE = { close: 2.2, near: 6, middle: 17, load: 32, face: 13 }, KEEP = 1.18;
/** Whoever is not seen yet gets another head than somebody within so many metres; with the same set of the face within the second (faces.js spread). A twin is no reason to
 *  stay a light figure: from afar the same person is seen there anyway (far.js), only without a face. */
export const TWINS = [1.2, 4];
/** How much later than a neighbour somebody gets a place: at the edge of the picture, and outside of it (behind the camera, unless it stands beside) */
const EDGE = 0.5, OUTSIDE = 2.5;
/** Who plays in a scene keeps the middle level up to here */
const PLAYS = 24;

export function personLevel(d, previous, role) {
  const within = (r, level) => d < r * (previous <= level ? KEEP : 1);
  return within(RANGE.near, 0) ? 0 : within(role ? PLAYS : RANGE.middle, 1) ? 1 : 2;
}

/**
 * @param {{ id: number, person: string, set: number, soldier?: boolean, d: number, reach: number, x: number, z: number, level: number, a?: number, close?: boolean, off?: number, role?: boolean }[]} list
 *   d: metres from the camera; a: direction from there; reach: the least of d and the distance from where the camera will be soon; level: shown now; close: has the largest pictures now; off: 0 middle of the picture … 1 its edge, above: outside; role: plays in a small scene: comes first
 * @param {{ near: number, close: number, loaded: number, persons?: number, arms: number, ranks?: number }} limits
 * @returns {{ id: number, person: string, level: number, face: boolean, close: boolean }[]} who gets a place in memory, the most important first; level: what to show; face: load the full face too
 */
export function plan(list, limits) {
  const out = [], twins = new Map(), copies = []; let near = 0, arms = 0, faces = 0, closest = 0;
  const weight = (c) => Math.min(c.d, c.reach) * (c.level < 2 ? 0.8 : 1) * (c.role ? 0.1 : 1) * ((c.off ?? 0) > 1 ? OUTSIDE : 1 + EDGE * (c.off ?? 0));
  const take = (c, same) => {
    let level = personLevel(c.d, c.level, c.role);
    if (same) same.push(c); else twins.set(c.person, [c]);
    if (level === 0 && (near >= limits.near || (c.soldier && arms >= limits.arms))) level = 1;
    if (level === 0) { near++; if (c.soldier) arms++; }
    const face = level === 0 || (Math.min(c.d, c.reach) < RANGE.face && faces < limits.near && !(c.soldier && arms >= limits.arms));
    if (face) faces++;
    // The largest pictures come a little before the camera
    const close = face && closest < limits.close && Math.min(c.d, c.reach) < RANGE.close * (c.close ? 1.4 : 1);
    if (close) closest++;
    out.push({ id: c.id, person: c.person, level, face, close });
  };
  for (const c of [...list].sort((a, b) => weight(a) - weight(b) || a.id - b.id)) {
    if (out.length >= limits.loaded) break;
    if (Math.min(c.d, c.reach) > RANGE.load) continue;
    const same = twins.get(c.person);
    if (c.soldier && same?.length >= (limits.ranks ?? 1)) continue;
    if (!same && twins.size >= (limits.persons ?? Infinity)) continue;
    // Who is only expected as a second one of a person waits until everybody else has a place; it is made before it is needed all the same
    if (same && !c.soldier && Math.min(c.d, c.reach) > RANGE.middle && c.level === 2) { copies.push(c); continue; }
    take(c, same);
  }
  for (const c of copies) { if (out.length >= limits.loaded) break; take(c, twins.get(c.person)); }
  return out;
}

/** Places in memory. A place holds one person for one citizen; the longest unseen goes first, never one that is on the screen. */
export class Places {
  /** @param {number} most @param {{ open(person: string): any, close(thing: any): void }} make @param {number} [persons] most different ones */
  constructor(most, make, persons = most) { this.most = most; this.persons = persons; this.make = make; /** @type {{ person: string, id: number, seen: number, busy: boolean, thing: any }[]} */ this.list = []; }

  of(id) { return this.list.find((p) => p.id === id) ?? null; }

  /** @param {{ id: number, person: string }[]} wanted the most important first @param {number} now */
  assign(wanted, now) {
    const want = new Set(wanted.map((w) => w.id));
    for (const w of wanted) {
      const mine = this.of(w.id);
      if (mine) { if (mine.person === w.person) { mine.seen = now; continue; } if (mine.busy) continue; mine.id = 0; }
      const free = this.list.filter((p) => !p.busy && !want.has(p.id)), ready = free.find((p) => p.person === w.person);
      if (ready) { ready.id = w.id; ready.seen = now; continue; }
      // Room for one more, and for one more person: the longest unseen go, but not for nothing
      const same = (a) => this.list.filter((p) => p.person === a).length, go = []; free.sort((a, b) => a.seen - b.seen);
      if (!same(w.person) && new Set(this.list.map((p) => p.person)).size >= this.persons) { const alone = free.find((p) => same(p.person) === free.filter((q) => q.person === p.person).length); if (!alone) continue; go.push(...free.filter((p) => p.person === alone.person)); }
      if (this.list.length - go.length >= this.most) { const old = free.find((p) => !go.includes(p)); if (!old) continue; go.push(old); }
      for (const p of go) this.drop(p);
      this.list.push({ person: w.person, id: w.id, seen: now, busy: false, thing: this.make.open(w.person) });
    }
  }

  drop(p) { this.list.splice(this.list.indexOf(p), 1); this.make.close(p.thing); }
  clear() { while (this.list.length) this.drop(this.list[0]); }
}

/** Seconds of a change of level */
export const FADE = 0.3;
/** Goes from one level to the next, one after the other. from, to: levels, k: share of `to`. */
export class Change {
  constructor() { this.from = this.to = 2; this.k = 1; }
  /** @param {number} level wanted @param {number} dt seconds @param {boolean} fresh was not on the screen: no need to be gentle */
  step(level, dt, fresh) {
    if (fresh) { this.from = this.to = level; this.k = 1; return this; }
    if (this.k < 1) this.k = Math.min(1, this.k + dt / FADE);
    if (this.k >= 1) { this.from = this.to; if (level !== this.to) { this.to = level; this.k = 0; } }
    return this;
  }
  /** Share of a level in the picture, in sixteenths */
  share(level) { const n = Math.round(this.k * 16); return this.from === this.to ? (level === this.to ? 16 : 0) : level === this.to ? n : level === this.from ? 16 - n : 0; }
  uses(level) { return this.from === level || this.to === level; }
}
