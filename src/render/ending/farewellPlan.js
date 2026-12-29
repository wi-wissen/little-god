// The farewell of land 1 as plain numbers (docs/kampagne/heimkehr/land-1.md, "Auf allen Wegen"): two pictures, each belongs to a line.
// `shore`: Mira walks to the water, the creature sits down beside her. `sea`: both in the boat with Oda and the table, out to sea, the land fades.
// Metres; x to the east, z out to sea, measured from the water's edge (shore) or from the middle of the boat (sea, aboard).

import { clamp, ss } from '../kit/random.js';

/** Line → picture */
export const BEATS = { 'l1.depart1': 'shore', 'l1.depart2': 'sea' };
/** The boat is so much larger than the one on the beach that everybody and the table have room */
export const BOAT = { size: 1.9, floor: 0.42 };
/** Mira and her creature walk so far, at so many metres per second; then it sits down: before the recorded line of 3.8 s is over */
export const WALK = { way: 3, speed: 1.15 };
/** The boat: first and greatest distance from the shore, metres per second at the beginning */
const OUT = { from: 15, most: 105, speed: 1.9 };
/** With reduced motion it simply lies out there */
const QUIET = 38;

/** Keys as in plan.js: second, eye x y z, look x y z, field of view */
export const SHOTS = {
  shore: { cam: [[0, 5.6, 2.3, 9.5, -0.6, 1.0, -2.0, 36], [7, 4.4, 1.9, 7.4, -0.5, 1.05, -1.2, 36]], wide: 0.62 },
  sea: { cam: [[0, 6.6, 3.3, 11.2, 0, 1.3, 0.6, 38], [16, 9.5, 5.4, 14.5, 0, 1.2, -1.5, 40]], wide: 0.55 },
};
/** Who sits where in the boat: x, z, height of the feet over the floor, yaw in degrees (0: ahead) */
export const ABOARD = { mira: [0.6, 2.15, 0.62, 4], oda: [0.72, 0.95, 0.3, 8], beast: [-0.55, 2.9, 0.3, 16], steer: [0, -4.3, 0.25, 0], table: [0, -1.65, 0] };

/** So far beside the middle of the beach it is played, away from the reeds */
export const ASIDE = -14;
/** The place at the water below a point of the beach: the first metre that lies under water towards the sea. @param {(x: number, z: number) => number} height metres */
export function edgeOf(height, x, z, far = 60) {
  for (let d = 0; d < far; d += 0.5) if (height(x, z + d) < -0.05) return { x, z: z + d };
  return { x, z };
}
/** Metres between the boat and the water's edge after t seconds: slower and slower, it never leaves the map. */
export const wayOut = (t, still = false) => (still ? QUIET : OUT.from + (OUT.most - OUT.from) * (1 - Math.exp((-OUT.speed * Math.max(0, t)) / (OUT.most - OUT.from))));
/** How far Mira still is from her place, and whether the creature sits already */
export const walkAt = (t, still = false) => { const left = still ? 0 : Math.max(0, WALK.way - WALK.speed * t); return { left, sits: still || t > WALK.way / WALK.speed + 0.8 }; };
/** Mist over the shore 0 … 1 */
export const mistAt = (beat, t, still = false) => (beat !== 'sea' ? 0 : still ? 0.8 : 0.2 + 0.8 * ss(0, 9, t));
/** Time of day of the pictures: that of the game, but never the dark of the night */
export const phaseOf = (p) => (p > 0.76 && p < 0.97 ? 0.73 : p >= 0.97 ? 0.06 : clamp(p, 0.06, 0.76));
