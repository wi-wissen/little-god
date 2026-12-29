// Which trees let shafts of light through, and which homes light up the ground in front of them. Pure logic for views/glow.js.

/** Share of the trees that count, the same ones every time */
const SHARE = 0.4;
const pick = (id) => { const v = Math.sin(id * 12.9898) * 43758.5453; return v - Math.floor(v); };

/**
 * The nearest trees of a fixed share; the shafts end softly where the list ends, so that none appears at once.
 * @param {Iterable<any>} trees x, z in mm @param {{ x: number, z: number }} eye metres @param {{ x: number, z: number }} dir to the sun @param {number} most @param {number} far metres @param {{ x: number, z: number }|null} [view] where the camera looks; trees behind it do not count
 * @returns {{ items: { id: number, x: number, z: number, h: number, w: number, d: number }[], end: number }}
 */
export function pickShafts(trees, eye, dir, most, far, view = null) {
  const items = [];
  for (const t of trees) {
    const k = pick(t.id);
    if (k > SHARE || (t.size ?? 1000) < 500) continue;
    const x = t.x / 1000, z = t.z / 1000, d = Math.hypot(x - eye.x, z - eye.z);
    if (view && (x - eye.x) * view.x + (z - eye.z) * view.z < 0.5 * d * Math.hypot(view.x, view.z) - 6) continue;
    if (d > 9 && d < far) items.push({ x: x - dir.x * 1.5 - dir.z * (k * 8 - 1.6), z: z - dir.z * 1.5 + dir.x * (k * 8 - 1.6), id: t.id, h: 6 + k * 12, w: 0.7 + k * 2.6, d });
  }
  items.sort((a, b) => a.d - b.d || a.id - b.id);
  const end = items.length > most ? items[most].d : far;
  items.length = Math.min(items.length, most);
  return { items, end: Math.max(end, 12) };
}

/** Homes with somebody in, the nearest ones. @param {Iterable<any>} buildings @param {Map<number, number>} inside people per home @param {(b: any) => boolean} isHome */
export function nearestHomes(buildings, inside, isHome, eye, most, far) {
  const out = [];
  for (const b of buildings) { const people = inside.get(b.id); if (people && isHome(b)) { const d = Math.hypot(b.x / 1000 - eye.x, b.z / 1000 - eye.z); if (d < far) out.push({ b, people, d }); } }
  return out.sort((a, b) => a.d - b.d).slice(0, most);
}
