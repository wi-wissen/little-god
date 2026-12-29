// Profiles for hand-built distance meshes. Units are mm, rows run from bottom to top.
// A binding is either a fixed [limb, a, b, c] tuple or a function of height in mm.
import { linear } from './far-colour.mjs';
import { unit } from './far-mesh.mjs';

export function profiles(palette, dye, cloth) {
  const { sin, cos, PI } = Math;
  const colours = Object.fromEntries(Object.entries(palette).map(([name, pair]) => [name, pair.map(hex => linear('#' + hex))]));
  const mesh = { p: [], n: [], good: [], evil: [], dye: [], tri: [], bound: [], parts: [] };
  function point(x, y, z, normal, colour, light, bind) {
    const [warm, cold] = colours[colour];
    mesh.good.push(warm.map(v => v * light));
    mesh.evil.push(cold.map(v => v * light));
    mesh.dye.push(dye(colour, bind));
    mesh.n.push(unit(normal));
    mesh.bound.push(typeof bind === 'function' ? bind(y) : bind);
    mesh.parts.push(colour);
    return mesh.p.push([x / 1000, y / 1000, z / 1000]) - 1;
  }
  // From bottom to top. A row is [height, half width, depth radius, centre z,
  // colour, light, upward slope of normal, centre x]. A zero radius closes a tip.
  function rings(count, bind, rows, shape = () => ({})) {
    let last;
    for (const [y, w, d, z, colour, light = 1, up = 0, x = 0] of rows) {
      const row = Array.from({ length: w ? count : 1 }, (_, i) => {
        const a = i * 2 * PI / count, s = sin(a), c = cos(a), q = shape(y, s, c, i);
        const r = q.r ?? 1;
        return point(x + s * w * r, y + (q.dy ?? 0), z + c * d * r, w ? [s, up, c] : [0, up, 0],
          q.colour ?? colour, light * (q.light ?? 1), bind);
      });
      if (last) for (let i = 0; i < count; i++) {
        const j = (i + 1) % count;
        if (last.length > 1) mesh.tri.push([last[i], last[j], row[i] ?? row[0]]);
        if (row.length > 1) mesh.tri.push([row[i], last[j] ?? last[0], row[j]]);
      }
      last = row;
    }
  }
  // Panel rows are [height, centre x, half width, centre z, depth at edges
  // relative to the centre, colour, light]. A positive arc curves towards the back.
  function panel(count, rows, bind = cloth) {
    let last;
    for (const [y, x, w, z, arc, colour, light = 1] of rows) {
      const row = Array.from({ length: count + 1 }, (_, i) => {
        const u = 2 * i / count - 1;
        return point(x + w * u, y + 9 * u * u, z - arc * u * u, [u * 0.6, 0.15, Math.sign(z)], colour, light * (i % 2 ? 0.86 : 1), bind);
      });
      if (last) for (let i = 0; i < count; i++) mesh.tri.push([last[i], last[i + 1], row[i]], [row[i], last[i + 1], row[i + 1]]);
      last = row;
    }
  }
  return { mesh, rings, panel };
}
