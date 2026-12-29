// A string of beads that lies on skin and clothes.

const { cos, max, PI, sin } = Math;

/** @param {object} kit @param {{ beads: number[][], box?: string, dye?: string, part?: string, bone?: string }} o beads: [x, y (front view), r] in points, and z of the side view where they do not simply lie before the chest */
export function beads({ D, k, X, Y, Z, put, sheet, skin, zAt }, { beads: list, box = 'beads', dye = box, part = 'tools', bone = 'chest' }) {
  const front = (x, y) => { const d = skin([x, y, 1], [0, 0, -1], false); return max(d === null ? 0 : 1 - d, zAt(x, y) ?? 0); };
  for (const [x, y, r, z] of list) {
    const px = X(x), py = Y(y), R = r * k, pz = z === undefined ? front(px, py) + R * 0.75 : Z(z);
    put(part, sheet(10, 7, (u, v) => { const a = u * 2 * PI, t = v * PI; return [px + sin(a) * R * sin(t), py + cos(t) * R, pz + cos(a) * R * sin(t)]; }, () => ({ [bone]: 1 })), { box: D.boxes[box], kind: 'leather', dye });
  }
}
