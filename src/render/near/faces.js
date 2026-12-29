// The rule against equal faces: whoever has the same head never stands beside each other in one picture. Plain numbers, no Three.js.
// Two are equal when their person or the person it was made from is the same: the children of all peoples share one boy and one girl.
// Soldiers are not asked (levels.js TWINS): a platoon wears the same armour.

import { VARIANTS } from '../models/folk/scene/variants.js';

/** The head somebody wears; a second face for children, delivered as a file of its own, is a head of its own by itself. @param {string} person of CAST */
export const headOf = (person) => { let n = person; for (let i = 0; i < 4 && VARIANTS[n]; i++) n = VARIANTS[n].from; return n; };

/** Radians between two faces as the camera sees them (40°, the height of the picture) within which they are beside each other, though one stands further back; beyond FAR metres nobody can tell a face */
export const BESIDE = 0.7, FAR = 9;
/** Whoever is seen already gives way a little later, so that nobody flickers when the camera drifts */
const STAY = 0.8;

/** Whoever comes near and would be a twin of somebody nearer gets another head of the same people, sex and age, if there is one; who has been
 * seen finely made keeps the own one, unless it is that of a speaker of the story (named) and nobody looks yet. @param {any[]} list as for plan() in levels.js, besides fine: seen finely made already
 * @param {(c: any, avoid: Set<string>) => string | null} again casts anew, returns the person or null @param {number[]} apart levels.js TWINS */
export function spread(list, again, apart) {
  const near = list.filter((c) => !c.soldier && c.d < FAR * 1.5).sort((a, b) => +!!b.named - +!!a.named || +!!b.fine - +!!a.fine || a.d - b.d), done = [];
  for (const c of near) {
    const asked = { ...c, d: Math.min(c.d, FAR - 0.1), who: undefined }; // another head is better than other colours
    if (done.some((o) => (!c.fine || (o.named && !c.named && c.level > 1)) && headOf(o.person) === headOf(c.person) && twins(o, asked, apart))) {
      // First one that nobody has here, else one that nobody has beside him
      const all = new Set(done.map((o) => headOf(o.person))), beside = new Set(done.filter((o) => twins(o, asked, apart)).map((o) => headOf(o.person)));
      const person = again(c, all) ?? again(c, beside); if (person) c.person = person;
    }
    done.push(c);
  }
}

/** From here on (metres, the nearer of the two) clothes of another colour (and another height) make two of one head look like two persons; nearer the features give them away */
export const CLEAR = 5;
/** How different two of the same head are painted, about 0 … 1: the clothes, as the eye sees colours, a little the height; skin and hair of one people hardly differ. Under an evil god all clothes turn dark, then nothing of it is left.
 * @param {any} a @param {any} b tint and height as from cast.js who() @param {number} align 1 good … 0 evil */
export function unlike(a, b, align = 1) {
  const p = a.tint.wool, q = b.tint.wool, cloth = p && q ? Math.hypot(...p.map((x, i) => Math.sqrt(x) - Math.sqrt(q[i]))) : p || q ? 0.3 : 0;
  return align < 0.6 ? 0 : cloth + Math.min(0.08, Math.abs(a.height - b.height));
}
/** … and how much of it is enough */
export const ENOUGH = 0.3;

const turn = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
/** Direction from the camera, for `a` below */
export const bearing = (eye, x, z) => Math.atan2(x - eye.x, z - eye.z);
/**
 * Would the second one be a twin beside the first?
 * @param {number[]} apart metres (levels.js TWINS): other set of the face and colours, the same set
 * @param {{ x: number, z: number, set: number, d: number, a?: number, who?: any }} c @param {{ x: number, z: number, set: number, d: number, a?: number, level?: number, who?: any, align?: number }} o who: tint and height, for the difference in colour; o: who wants to be shown; d: metres from the camera, a: bearing(), level: shown now
 */
export function twins(c, o, apart) {
  // Clothes and hair of different colours by turns (cast.js SLOTS): both may be seen, they are told apart from afar already
  if (c.slot >= 0 && o.slot >= 0 && c.slot !== o.slot) return false;
  const k = (o.level ?? 2) < 2 ? STAY : 1;
  const gap = Math.hypot(c.x - o.x, c.z - o.z), painted = !!c.who && !!o.who && Math.min(c.d, o.d) > CLEAR * k && unlike(c.who, o.who, o.align) > ENOUGH;
  if (gap < apart[c.set === o.set && !painted ? 1 : 0] * k) return true;
  if (painted) return false;
  return c.a !== undefined && o.a !== undefined && Math.max(c.d, o.d) < FAR && turn(c.a, o.a) < BESIDE * k;
}
