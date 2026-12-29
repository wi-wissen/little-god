// Where walls need a tower: at free ends and where pieces meet at an angle. Pieces of one straight line need none.

const TURN = Math.PI / 2048, LAP = 0.6, NEAR = 3.2;

/** @param {any[]} walls finished and unfinished pieces and gates @returns {{ id: number, x: number, z: number, rot: number, d: number, h: number }[]} metres, d: thickness */
export function cornersOf(walls) {
  const ends = [], out = [], grid = new Map(), key = (x, z) => `${Math.floor(x / 4)}|${Math.floor(z / 4)}`;
  for (const b of walls) for (const s of [-1, 1]) {
    const a = b.rot * TURN, k = (s * (b.w / 1000 - LAP)) / 2, e = { b, a, x: b.x / 1000 + Math.cos(a) * k, z: b.z / 1000 - Math.sin(a) * k, used: false }, q = key(e.x, e.z);
    ends.push(e);
    if (!grid.has(q)) grid.set(q, []);
    grid.get(q).push(e);
  }
  for (const e of ends) {
    if (e.used) continue;
    const group = [];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of grid.get(key(e.x + i * 4, e.z + j * 4)) ?? []) if (!o.used && Math.hypot(o.x - e.x, o.z - e.z) < NEAR && (o === e || o.b !== e.b)) group.push(o);
    for (const o of group) o.used = true;
    // Straight on: the directions differ by less than 7 degrees
    if (group.length === 2 && Math.abs(Math.sin(group[0].a - group[1].a)) < 0.12) continue;
    if (group.some((o) => o.b.site)) continue;
    const n = group.length, first = group.reduce((p, o) => (o.b.h > p.b.h && o.b.type !== 'gate' ? o : p));
    out.push({ id: first.b.id, x: group.reduce((t, o) => t + o.x, 0) / n, z: group.reduce((t, o) => t + o.z, 0) / n, rot: first.a, d: Math.max(...group.map((o) => (o.b.type === 'gate' ? 2 : o.b.d / 1000))), h: first.b.type === 'gate' ? 6 : first.b.h / 1000 });
  }
  return out;
}
