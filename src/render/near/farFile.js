// The light people of the distance: how they lie in the file public/folk/far.bin (made by scripts/people/far.mjs) and in the texture the shader reads.
// far-1.bin is the same without the medium level (no points, no triangles), for the lowest quality.
// File, gzip around: 'LGF1', length of the head, head (JSON: people [{ name, height, at: joints, counts: [[points, triangles], [points, triangles]] }]), then for
// every person and level the points as streams of bytes that belong together (they shrink better) and the corners of the triangles.

import { wrapCloth } from './farCloth.js';
import { gunzip } from '../models/folk/scene/tight.js';

export const MAGIC = 0x3146474c; // 'LGF1'
/** What a point hangs on: the numbers in the file. a, b, c: trunk: head, –, trunk · arm: elbow, shoulder, trunk · leg: knee, hip, foot · cloth: –, –, trunk */
export const LIMB = { trunk: 0, armL: 1, armR: 2, legL: 3, legR: 4, skirt: 5, cloak: 6 };
/** Added to the limb of what only evil people wear */
export const EVIL = 16;
/** … of a sword in the fist, and of its hilt in the sheath: one of both is seen */
export const DRAWN = 32, SHEATHED = 64;
/** Metres of one step of a place */
export const UNIT = 1 / 10000;
/** Triangles that are drawn for everybody: who has fewer gets empty ones [medium, low] */
export const TRIANGLES = [1000, 220];
/** Joints in the head of the file, [y, z] or [x, y, z] in metres, person upright with hanging arms */
export const JOINTS = ['hips', 'spine', 'neck', 'arm', 'fore', 'leg', 'shin', 'foot'];
/** Faces of all people in one picture (far-faces.webp, scripts/people/far-faces.mjs): pixels of a cell, cells in a row; the good ones above, below them the evil ones in the same order.
 *  A cell shows the head from the front: twice `face[0]` wide, from `down` below the eyes (`face[1]`) to `up` above them, in halves of the width */
export const FACE = { cell: 96, across: 10, up: 0.75, down: 1.5 };
/** Bytes of a point: place, direction, limb and shares, two colours (sRGB), dye */
export const STREAMS = 6 + 3 + 4 + 6 + 1;

/** @param {Uint8Array} bytes without gzip @returns {{ people: { name: string, height: number, at: Record<string, number[]>, spread: number, levels: { points: number, triangles: number, data: Uint8Array, index: Uint16Array }[] }[] }} data: STREAMS bytes for each point, stream after stream */
export function read(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); if (view.getUint32(0, true) !== MAGIC) throw new Error('not a file of far people');
  const size = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + size))); let o = 8 + size;
  return { people: head.people.map(({ counts, ...p }) => ({ ...p, levels: counts.map(([points, triangles]) => {
    const data = bytes.subarray(o, o + points * STREAMS); o += points * STREAMS; const n = triangles * 3, index = new Uint16Array(n); let last = 0;
    for (let i = 0; i < n; i++) { const d = bytes[o + i] | (bytes[o + n + i] << 8); last = (last + ((d >> 1) ^ -(d & 1))) & 65535; index[i] = last; } o += n * 2; return { points, triangles, data, index };
  }) })) };
}
export const open = async (bytes) => read(await gunzip(bytes));

/** Texels (four whole numbers of 32 bits) of one corner */
export const TEXELS = 2;
/** The corners of all people of one level, ready for a texture: person after person, TRIANGLES[level] · 3 corners each. @param {ReturnType<typeof read>} file @param {number} level */
export function corners({ people }, level) {
  const each = TRIANGLES[level] * 3 * TEXELS * 4, out = new Uint32Array(people.length * each);
  people.forEach(({ levels }, n) => {
    const { points: P, data: d, index } = levels[level]; let o = n * each;
    for (const v of index) {
      const b = (stream) => d[stream * P + v];
      out[o] = b(0) | (b(1) << 8) | (b(2) << 16) | (b(3) << 24); out[o + 1] = b(4) | (b(5) << 8) | (b(9) << 16) | (b(19) << 24);
      out[o + 2] = b(6) | (b(7) << 8) | (b(8) << 16) | (b(10) << 24); out[o + 3] = b(11) | (b(12) << 8);
      out[o + 4] = b(13) | (b(14) << 8) | (b(15) << 16); out[o + 5] = b(16) | (b(17) << 8) | (b(18) << 16); o += TEXELS * 4;
    }
    if (level === 0) wrapCloth(people[n], out, n * each, TEXELS * 4, LIMB);
  });
  return out;
}
