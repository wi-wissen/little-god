// Two scenes of their own for each people, onlookers, children who do as the grown-ups do, and a dog that comes along. The table has the form of
// SCENES (scenes.js); VillageStage is the stage with guests. Good and evil play the same story in another tone.

import { CAST } from './cast.js';
import { headOf } from './faces.js';
import { SCENES, Stage, callable, crowdOf as crowdBefore, ready } from './scenes.js';
import { APED, STACK, TUG, WOOL } from './villageActs.js';

const { cos, hypot, max, PI, sin } = Math;
/** Citizens of a people without an office. @param {string | null} people @param {string} stage @param {number} [sex] 0 man, 1 woman */
export const folk = (people, stage, sex) => Object.entries(CAST).filter(([, r]) => (!people || r[0] === people) && r[2] === stage && (sex === undefined || r[1] === sex) && !r[5]?.as && !r[5]?.story).map(([n]) => n);
const CHILDREN = folk(null, 'child');

/** `people`: whose scene it is; `lead`: whom the onlookers watch and the children imitate. @type {Record<string, any>} */
export const VILLAGE = {
  /** Lindra. The baker keeps three loaves in the air. Evil: he does it without looking, as if it were nothing */
  juggler: {
    people: 'lindra', long: 22, lead: 'baker', roles: {
      baker: { who: ['baker'], acts: [[0, 'talk', 'idle', { at: [-0.45, -0.1], face: [0.1, 1.4], look: 'child' }], [2.5, 'juggle', 'juggle'], [14, 'laugh', 'idle'], [17.5, 'wave', 'bow']] },
      child: { who: CHILDREN, acts: [[0, 'talk', 'idle', { at: [0.75, 0.15], face: 'baker', look: 'baker' }], [3, 'marvel', 'marvel'], [7.5, 'ape-juggle', 'ape-juggle', { face: [0.7, 1.6] }], [14, 'laugh', 'talk', { face: 'baker', look: 'baker' }], [18, 'cheer', 'bow']] },
    },
  },
  /** Lindra. An old one gets a wreath of flowers, in a young town a grown-up. Evil: a coronation, and the crowned one does not bow the head */
  wreath: {
    people: 'lindra', long: 20, lead: 'elder', roles: {
      elder: { who: folk('lindra', 'elder'), or: folk('lindra', 'adult'), acts: [[0, 'talk', 'idle', { at: [0.27, 0], face: [-0.63, 0.32], look: 'giver' }], [2.5, 'crowned', 'crowned'], [7, 'wreathed', 'wreathed', { face: [0.45, 2] }], [16, 'wreathed', 'wreathed', { face: [-0.63, 0.32], look: 'giver' }]] },
      giver: { who: folk('lindra', 'adult', 1), acts: [[0, 'talk', 'bow', { at: [-0.27, 0], face: [0.63, 0.32], look: 'elder' }], [2.5, 'crown', 'crown'], [7, 'laugh', 'bow'], [11, 'cheer', 'idle'], [15, 'talk', 'bow']] },
    },
  },
  /** Fjell. The old knitter winds wool, a child holds the skein. Evil: the child stands like a post and may not blink */
  wool: {
    people: 'fjell', long: 24, lead: 'knitter', roles: {
      knitter: { who: folk('fjell', 'elder'), or: folk('fjell', 'adult'), acts: [[0, 'sit', 'sit', { at: [-WOOL / 2, -0.12], face: [WOOL / 2, 0.12], look: 'child' }], [2.5, 'wind', 'wind'], [17.5, 'tell', 'sit']] },
      child: { who: CHILDREN, acts: [[0, 'talk', 'idle', { at: [WOOL / 2, 0.12], face: [-WOOL / 2, -0.12], look: 'knitter' }], [2.3, 'skein', 'skein'], [17.6, 'laugh', 'bow']] },
    },
  },
  /** Fjell. Tug of war: to and fro, then both have to laugh. Evil: nobody gives an inch, nobody shows it */
  tug: {
    people: 'fjell', long: 21, lead: 'left', pet: [[0, -0.5, -1.5, 'quirk'], [6, 0.6, -1.5, 'quirk'], [11, -0.6, -1.5, 'quirk'], [16, 0.9, -1.2, 'stand']], roles: {
      left: { who: folk('fjell', 'adult', 0), acts: [[0, 'idle', 'bow', { at: [-TUG, 0], face: [TUG, 0], look: 'right' }], [2.5, 'tug', 'tug'], [14, 'laugh', 'idle'], [17.5, 'cheer', 'bow']] },
      right: { who: folk('fjell', 'adult', 1), acts: [[0, 'idle', 'bow', { at: [TUG, 0], face: [-TUG, 0], look: 'left' }], [2.5, 'tugged', 'tugged'], [14, 'laugh', 'idle'], [18, 'wave', 'bow']] },
    },
  },
  /** Seidin. A kite above the roofs, a child pulls along. Evil: it stands still in the sky, they salute it */
  kite: {
    people: 'seidin', long: 24, lead: 'flyer', clear: [[2.2, -1.9], [0.8, -1]], roles: {
      flyer: { who: folk('seidin', 'adult', 0), acts: [[0, 'talk', 'idle', { at: [-0.6, 0], face: [2, -1.8], look: 'child' }], [2.5, 'kite', 'kite', { face: [2, -1.8] }], [18.5, 'laugh', 'bow', { face: 'child', look: 'child' }]] },
      child: { who: CHILDREN, acts: [[0, 'talk', 'idle', { at: [-0.05, 0.65], face: 'flyer', look: 'flyer' }], [3, 'marvel', 'marvel', { face: [2, -1.8] }], [9, 'ape-kite', 'ape-kite'], [16, 'cheer', 'idle'], [19, 'laugh', 'bow', { face: 'flyer', look: 'flyer' }]] },
    },
  },
  /** Seidin. A dance with a fan, a girl tries it with the bare hand. Evil: exact poses, and the pupil is corrected by a look */
  fan: {
    people: 'seidin', long: 23, lead: 'dancer', roles: {
      dancer: { who: folk('seidin', 'adult', 1), acts: [[0, 'wave', 'bow', { at: [-0.5, -0.1], face: [-0.2, 2], look: 'child' }], [3, 'fan', 'fan', { face: [-0.2, 2] }], [16.5, 'laugh', 'idle', { face: 'child', look: 'child' }], [20, 'talk', 'bow']] },
      child: { who: folk(null, 'child', 1), acts: [[0, 'talk', 'idle', { at: [0.65, 0.1], face: 'dancer', look: 'dancer' }], [3, 'marvel', 'marvel'], [6.5, 'ape-fan', 'ape-fan', { face: [0.5, 2.1] }], [16.8, 'laugh', 'bow', { face: 'dancer', look: 'dancer' }], [20, 'cheer', 'idle']] },
    },
  },
  /** Kambara. A child knows the end of grandmother's tale and gets there first. Evil: a solemn recitation. */
  retelling: {
    people: 'kambara', long: 21, lead: 'teller', roles: {
      teller: { who: folk('kambara', 'elder'), or: folk('kambara', 'adult'), acts: [[0, 'wave', 'idle', { at: [-0.67, 0], face: [0.61, 0.6], look: 'child' }], [3, 'talk', 'talk'], [10, 'marvel', 'idle'], [14, 'laugh', 'bow'], [17, 'cheer', 'idle']] },
      child: { who: folk('kambara', 'child'), acts: [[0, 'wave', 'bow', { at: [0.67, 0.12], face: 'teller', look: 'teller' }], [3, 'marvel', 'idle'], [8, 'talk', 'talk'], [11, 'cheer', 'bow'], [16, 'laugh', 'idle']] },
    },
  },
  /** Kambara. The last offer, followed by two more last offers. Evil: the price is final. */
  bargain: {
    people: 'kambara', long: 20, lead: 'seller', roles: {
      seller: { who: folk('kambara', 'adult', 1), acts: [[0, 'wave', 'idle', { at: [0.65, 0], face: [-0.61, 0.7], look: 'buyer' }], [2, 'talk', 'talk'], [6, 'marvel', 'idle'], [9, 'talk', 'idle'], [13, 'laugh', 'idle'], [16, 'bow', 'bow']] },
      buyer: { who: folk('kambara', 'adult', 0), acts: [[0, 'idle', 'bow', { at: [-0.65, 0], face: [0.61, 0.7], look: 'seller' }], [2, 'marvel', 'idle'], [4, 'talk', 'bow'], [8, 'idle', 'idle'], [11, 'talk', 'bow'], [14, 'laugh', 'idle'], [16, 'bow', 'bow']] },
    },
  },
  /** Ash. She drums on upturned pots, he stamps to it. Evil: one beat, one step, like the changing of a guard */
  drum: {
    people: 'ash', long: 23, lead: 'dancer', roles: {
      drummer: { who: folk('ash', 'adult', 1), acts: [[0, 'sit', 'sit', { at: [-0.75, -0.2], face: [0.35, 1.3], look: 'dancer' }], [2, 'drum', 'drum'], [17, 'shout', 'sit']] },
      dancer: { who: folk('ash', 'adult', 0), acts: [[0, 'idle', 'idle', { at: [0.75, 0], face: [0.45, 2], look: 'drummer' }], [2.9, 'stamp', 'stamp', { face: [0.45, 2] }], [17, 'laugh', 'bow', { face: 'drummer', look: 'drummer' }], [20, 'wave', 'idle']] },
    },
  },
  /** Ash. Stone upon stone, until it falls and all laugh. Evil: it stands, and one bows to it */
  tower: {
    people: 'ash', long: 25, lead: 'mason', roles: {
      mason: { who: folk('ash', 'adult', 0), acts: [[0, 'idle', 'idle', { at: [-0.4, -0.05], face: [0.35, 0.5], look: 'guest' }], [2, 'stack', 'stack', { face: [0.35, 0.5] }], [2 + STACK.every * STACK.stones, 'topple', 'stacked'], [19, 'laugh', 'stacked', { look: 'guest' }]] },
      guest: { who: [...folk('ash', 'elder'), ...CHILDREN], acts: [[0, 'talk', 'idle', { at: [1, 0.05], face: [-0.05, 0.3], look: 'mason' }], [5, 'marvel', 'marvel', { face: [-0.05, 0.3] }], [2.5 + STACK.every * STACK.stones, 'laugh', 'bow'], [20, 'cheer', 'bow']] },
    },
  },
};
/** Which of them the game plays: only those somebody has looked at in the running game and found good */
export const PLAYED = new Set(['juggler', 'wreath', 'wool', 'tug', 'kite', 'fan', 'drum', 'tower', 'retelling', 'bargain']);
export const ALL_SCENES = { ...SCENES, ...VILLAGE };
/** All scenes for which everybody is there. @param {any} [cast] @param {(kind: string) => boolean} [beast] */
export const readyScenes = (cast, beast) => ready(cast, beast, ALL_SCENES);

const CROWD = { juggle: 'work', crown: 'cheer', crowned: 'idle', wind: 'sit', drum: 'sit', skein: 'talk', tug: 'work', tugged: 'work', kite: 'wave', fan: 'dance', stamp: 'dance', stack: 'work', topple: 'cheer' };
/** What the figure of the crowd shows meanwhile */
export const crowdOf = (name) => CROWD[name.replace(/^ape-/, '')] ?? crowdBefore(name);

// ---------------------------------------------------------------- guests

/** Onlookers at a time; seconds: between two looks for new ones, before the end without new ones, after which a child does as it sees; metres: behind the players, from each other */
export const GUESTS = { most: 3, every: 1.5, last: 7, behind: 0.95, apart: 0.75, from: 9 }, DELAY = 1;
const ECHO = { good: { laugh: 'laugh', topple: 'laugh', cheer: 'cheer', wave: 'wave' }, evil: { bow: 'bow', drink: 'idle' } };
/** What an onlooker does, second by second, after what the leading role does. @param {any[]} acts of the lead @param {{ child: boolean, long: number, line: any }} o line: place and direction */
export function watching(acts, { child, long, line }) {
  const list = [[0, 'idle', 'idle', line]];
  for (const [t, good, evil] of acts) {
    const as = (name, side) => (child && APED.includes(name) ? `ape-${name}` : ECHO[side][name] ?? 'idle');
    const next = [t + DELAY, as(good, 'good'), as(evil, 'evil')], last = list[list.length - 1]; if (next[0] < long - 4 && (next[1] !== last[1] || next[2] !== last[2])) list.push(next);
  }
  list.push([long - 4, child ? 'cheer' : 'wave', 'bow']); return list;
}
const reach = (def) => max(0.4, ...Object.values(def.roles).flatMap((r) => r.acts.map((a) => (a[3]?.at ? hypot(...a[3].at) : 0))));
/** Places on an arc behind and beside the players, in the space of the scene, never between them and the camera */
export const seats = (def) => { const r = reach(def) + GUESTS.behind; return [PI, 0.76 * PI, -0.76 * PI, 0.56 * PI, -0.56 * PI].map((a) => [sin(a) * r, cos(a) * r]); };

/** The stage with guests: onlookers and children stop at a scene that is running, a dog comes along. They may leave without ending it. */
export class VillageStage extends Stage {
  /** @param {ConstructorParameters<typeof Stage>[0] & { guests?: number }} o guests: at most so many, fewer on low quality */
  constructor(o) { super({ scenes: ALL_SCENES, names: readyScenes(), ...o }); this.guests = o.guests ?? GUESTS.most; /** @type {any[]} */ this.passers = []; this.asked = 0; /** @type {any} */ this.asking = null; }
  begin(dt, eye) { super.begin(dt, eye); this.passers.length = 0; }
  place(id, person, p, pos, yaw, align, away, tone = '') {
    const a = this.actors.get(id); if (a) a.person = person;
    this.asking = a?.guest && a.role ? a : null; const at = super.place(id, person, p, pos, yaw, align, away, tone); this.asking = null;
    if (!a && person && !away && this.scene && this.scene.t > 0 && callable(p) && hypot(pos.x - this.scene.x, pos.z - this.scene.z) < GUESTS.from) this.passers.push({ id, person, p, x: pos.x, z: pos.z, yaw });
    return at;
  }
  /** Whoever only looks on goes alone. */
  stop(failed = false) { const a = this.asking; if (a) { a.role = ''; a.home = false; return; } super.stop(failed); }
  drop(a) { if (a.guest) a.role = ''; super.drop(a); }
  late(s) { return super.late({ ...s, beasts: s.beasts.filter((b) => !b.guest) }); }
  end() {
    super.end(); const s = this.scene; if (!s || !(s.t > 0)) return;
    if (s.t < s.def.long - GUESTS.last && this.time >= (s.next ?? 0)) { s.next = this.time + GUESTS.every; if (!s.joined) this.open(s); this.join(s); }
  }
  /** The table stays as it is: guests get roles in a copy */
  open(s) {
    s.joined = true; s.def = { ...s.def, roles: { ...s.def.roles } }; s.seats = seats(s.def); s.reach = reach(s.def); s.lead = s.def.lead ?? Object.keys(s.def.roles)[0]; s.wide += this.guests ? 0.5 : 0;
    if (!this.guests || s.beasts.length) return;
    const r = s.reach + 0.35, way = s.def.pet ?? [[0, -r, -0.7, 'quirk'], [8, r, -0.75, 'quirk'], [14, r * 0.9, 0.35, 'rest']], free = way.every((w) => this.room(...this.world([w[1], w[2]], s))), dog = free ? this.borrow('dog', s.x, s.z) : null;
    // A dog that has something better to do ends nothing
    if (dog) s.beasts.push({ kind: 'dog', guest: true, way, line: null, played: false, loan: { get at() { return dog.at; }, get arrived() { return dog.arrived; }, go: (...a) => { dog.go(...a); return true; }, play: (...a) => dog.play(...a), face: (a) => dog.face(a), look: (a) => dog.look?.(a), free: () => dog.free() } });
  }
  join(s) {
    const here = [...this.actors.values()], count = here.filter((a) => a.guest && a.role).length; if (count >= this.guests) return;
    const heads = new Set(here.map((a) => headOf(a.person))), list = this.passers.filter((c) => this.fine(c.id) && !this.actors.has(c.id) && !heads.has(headOf(c.person))).sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z));
    for (const c of list) for (const seat of s.seats) {
      const [x, z] = this.world(seat, s); if (here.some((a) => a.seat && a.role && hypot(a.seat[0] - seat[0], a.seat[1] - seat[1]) < GUESTS.apart) || !this.room(x, z) || !this.free(x, z) || !this.straight(c, [x, z]) || this.through(c, [x, z], s)) continue;
      const role = `guest${s.count = (s.count ?? 0) + 1}`, lead = s.def.roles[s.lead]; s.def.roles[role] = { who: [], acts: watching(lead.acts, { child: CAST[c.person]?.[2] === 'child', long: s.def.long, line: { at: seat, face: s.lead, look: s.lead } }) };
      this.actors.set(c.id, { id: c.id, guest: true, person: c.person, seat, role, x: c.x, z: c.z, yaw: c.yaw, seen: this.time, last: [c.x, c.z], trail: [[c.x, c.z]], home: false, there: false, going: true, name: '', since: 0, run: false, look: null, good: true }); return;
    }
  }
  /** Would the way to the seat lead through the middle of the scene? */
  through(c, [x, z], s) { const dx = x - c.x, dz = z - c.z, l = dx * dx + dz * dz || 1, k = Math.min(1, max(0, ((s.x - c.x) * dx + (s.z - c.z) * dz) / l)); return hypot(c.x + dx * k - s.x, c.z + dz * k - s.z) < s.reach + 0.35; }
}
