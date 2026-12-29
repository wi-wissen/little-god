// The outline of every building at the height of the ground, read from its model: node scripts/ground/outlines.mjs [--show type]
// Writes src/render/town/outlines.data.js, which tells grass, paving and shade where the walls really stand (town/outline.js).

import { writeFileSync } from 'node:fs';
import { PEOPLES, TYPES, plain } from '../../src/render/models/buildings/index.js';
import { nameOf } from '../../src/render/modelSource.js';
import { CELL, pack } from '../../src/render/town/outline.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';

/** What touches the ground: between these heights in m */
const LOW = -0.05, HIGH = 0.45;
/** Kinds whose ground is not built over, see KEEP in town/ground.js */
const NONE = ['field', 'meadow'];
/** Levels that differ on the ground */
export const LEVELS = { centre: [0, 4], highrise: [1] };

/** Cells that a model covers near the ground, good and evil shape together. @returns {{ w: number, d: number, cells: Uint8Array, door: number[] }} */
export function outlineOf(type, people) {
  const models = (LEVELS[type] ?? [0]).map((level) => plain(nameOf(type), people, level)), points = []; let R = 0;
  for (const m of models) for (const { geometry: g } of m.parts) {
    const p = g.attributes.position, e = g.attributes.aEvil, at = g.index ? g.index.array : null, n = at ? at.length : p.count;
    for (const k of e ? [0, 1] : [0]) for (let i = 0; i < n; i += 3) {
      const t = [0, 1, 2].map((o) => { const v = at ? at[i + o] : i + o; return [p.getX(v) + k * (e?.getX(v) ?? 0), p.getY(v) + k * (e?.getY(v) ?? 0), p.getZ(v) + k * (e?.getZ(v) ?? 0)]; });
      const cut = slice(t); if (cut.length > 1) { points.push(cut); for (const [x, z] of cut) R = Math.max(R, Math.abs(x), Math.abs(z)); }
    }
  }
  const n = 2 * Math.ceil(R / CELL + 1), cells = new Uint8Array(n * n), put = (x, z) => { cells[Math.floor(z / CELL + n / 2) * n + Math.floor(x / CELL + n / 2)] = 1; };
  for (const cut of points) for (let i = 0; i < cut.length; i++) {
    const a = cut[i], b = cut[(i + 1) % cut.length], c = cut[0], s = Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])) / (CELL * 0.45)) || 1;
    for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) put(a[0] + ((b[0] - a[0]) * u + (c[0] - a[0]) * v) / s, a[1] + ((b[1] - a[1]) * u + (c[1] - a[1]) * v) / s);
  }
  // What cannot be reached from outside is a room
  const out = new Uint8Array(n * n), list = [0]; out[0] = 1;
  while (list.length) { const k = list.pop(), i = k % n, j = (k - i) / n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b, o = z * n + x; if (x >= 0 && z >= 0 && x < n && z < n && !out[o] && !cells[o]) { out[o] = 1; list.push(o); } } }
  for (let k = 0; k < cells.length; k++) cells[k] = out[k] ? 0 : 1;
  return { n, cells, door: models[0].door ?? null };
}
/** The part of a triangle between both heights, seen from above. */
function slice(t) {
  let poly = t;
  for (const [h, up] of [[LOW, 1], [HIGH, -1]]) { const next = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], p = (a[1] - h) * up, q = (b[1] - h) * up; if (p >= 0) next.push(a); if (p * q < 0) { const k = p / (p - q); next.push(a.map((v, o) => v + (b[o] - v) * k)); } }); poly = next; if (!poly.length) return []; }
  return poly.map(([x, , z]) => [x, z]);
}

if (process.argv[1]?.endsWith('outlines.mjs')) {
  const show = process.argv.indexOf('--show');
  if (show > 0) for (const type of process.argv.slice(show + 1)) { const { n, cells, door } = outlineOf(type, 'lindra'); console.log(type, n * CELL, 'm', door); for (let j = 0; j < n; j++) console.log([...cells.slice(j * n, j * n + n)].map((v) => (v ? '#' : '·')).join('')); }
  else {
    const out = {}, doors = {}; for (const type of Object.keys(BUILDINGS)) if (!NONE.includes(type) && TYPES[nameOf(type)]) for (const people of PEOPLES) { const o = outlineOf(type, people), s = pack(o); if (o.door && people === 'lindra') doors[type] = o.door; (out[type] ??= []).push(out[type]?.includes(s) ? out[type].indexOf(s) : s); }
    const text = `// Written by scripts/ground/outlines.mjs, do not edit: outlines of the buildings per people, see outline.js\nexport const OUTLINES = ${JSON.stringify(out).replace(/\],/g, '],\n')};\n/** Middle of the door, metres */\nexport const DOORS = ${JSON.stringify(doors)};\n`;
    writeFileSync(new URL('../../src/render/town/outlines.data.js', import.meta.url), text); console.log(Object.keys(out).length, 'kinds,', Math.round(text.length / 1024), 'kB');
  }
}
