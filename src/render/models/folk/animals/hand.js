// What an animal makes of the hand of the god: a state of the picture only, the simulation knows nothing of it.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const calm = { mood: 'calm', near: 0, look: null, step: [0, 0], turn: 0, action: null };

/**
 * Good gods attract: heads turn, the brave come a few steps closer. Evil ones scatter the shy; the proud stare back and sidestep.
 * The view adds `step` (metres, east and south) and `turn` (radians) to where it draws the animal, hands `look` to put() and takes `action`
 * instead of standing or eating while the animal is not moved by the simulation. Let them glide: k = 1 − exp(−dt · 2.5).
 * @param {{ x: number, z: number, rot: number, seed: number, shy?: number }} a shy: 0 brave … 1.5 timid, from its module
 * @param {number[]|null} hand [x, y, z] in metres, y above the ground
 * @param {number} align 0 evil … 1 good
 * @returns {{ mood: 'calm'|'curious'|'shy'|'proud', near: number, look: number[]|null, step: number[], turn: number, action: string|null }}
 */
export function towardsHand({ x, z, rot, seed, shy = 1 }, hand, align) {
  if (!hand) return calm;
  const dx = hand[0] - x, dz = hand[2] - z, way = Math.hypot(dx, dz), high = Math.max(0, hand[1] - 1), far = Math.hypot(way, high), near = 1 - smooth(2.5, 9, far);
  if (near <= 0) return calm;
  const ux = way > 1e-3 ? dx / way : Math.sin(rot), uz = way > 1e-3 ? dz / way : Math.cos(rot), brave = 0.35 + 0.65 * seed - 0.25 * shy;
  let turn = Math.atan2(ux, uz) - rot; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
  if (align >= 0.5) {
    const go = Math.max(0, brave) * near * Math.min(1.6, Math.max(0, way - 1.1));
    return { mood: 'curious', near, look: hand, step: [ux * go, uz * go], turn: turn * 0.8 * near, action: go > 0.15 ? 'walk' : near > 0.9 && seed > 0.7 ? 'quirk' : null };
  }
  if (shy * (0.5 + seed) < 0.45) return { mood: 'proud', near, look: hand, step: [0, 0], turn: turn * 0.35 * near, action: null };
  const flee = near * shy * (1.2 + seed), side = seed > 0.5 ? 0.5 : -0.5;
  let away = turn + Math.PI + side; away -= Math.round(away / (Math.PI * 2)) * Math.PI * 2;
  return { mood: 'shy', near, look: far < 3 ? null : hand, step: [(-ux + uz * side) * flee, (-uz - ux * side) * flee], turn: away * near, action: 'run' };
}

const NONE = [0, 0];
/** Glides what is drawn, r = { ox, oz, turn }, towards what the animal makes of the hand. goal: from towardsHand(), or null.
 *  @param {(x: number, z: number) => boolean} open may it stand this many metres beside its place? */
export function glide(r, goal, dt, open) {
  const k = 1 - Math.exp(-dt * 2.5); let [x, z] = goal?.step ?? NONE;
  if ((x || z) && !open(x, z)) x = z = 0;
  r.ox += (x - r.ox) * k; r.oz += (z - r.oz) * k; r.turn += ((goal?.turn ?? 0) - r.turn) * k;
}
