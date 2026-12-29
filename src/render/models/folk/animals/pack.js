// Meshes of the small animals as scripts/animals/bake.mjs writes them: number of vertices and of corners, then per vertex
// position 3 × i16 (share of reach), two of the evil normal · normal 3 × i8, third of the evil normal · colour 3 × u8 (sRGB), kind · bone, bone, weight of the second, sway ·
// share of the right, front and back drawing, tip · evil offset 3 × i8 (share of bend), how far down the right drawing is read (share of 0.08 of the height); then the corners as u16.

import * as T from 'three';

export const STRIDE = 28;
const linear = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

/** Attributes: position, normal, tone (linear colour, kind), aSkin (bone, bone, weight, sway), aView (three drawings, tip), aEvil (offset, how far down to read), aWet (normal of the evil form).
 * @param {ArrayBuffer} buffer @param {{ reach: number, bend: number, height: number }} data @returns {T.BufferGeometry} */
export function unpack(buffer, { reach, bend, height }) {
  const d = new DataView(buffer), n = d.getUint32(0, true), corners = d.getUint32(4, true), g = new T.BufferGeometry(), list = (k) => new Float32Array(n * k);
  const pos = list(3), nor = list(3), tone = list(4), skin = list(4), view = list(4), evil = list(4), wet = list(3);
  for (let i = 0; i < n; i++) {
    const at = 8 + i * STRIDE; let l = 0;
    for (let k = 0; k < 3; k++) { pos[i * 3 + k] = (d.getInt16(at + k * 2, true) / 32767) * reach; l += (nor[i * 3 + k] = d.getInt8(at + 8 + k)) ** 2; tone[i * 4 + k] = linear[d.getUint8(at + 12 + k)]; evil[i * 4 + k] = (d.getInt8(at + 24 + k) / 127) * bend; }
    wet[i * 3] = d.getInt8(at + 6) / 127; wet[i * 3 + 1] = d.getInt8(at + 7) / 127; wet[i * 3 + 2] = d.getInt8(at + 11) / 127;
    l = Math.sqrt(l) || 1; for (let k = 0; k < 3; k++) nor[i * 3 + k] /= l;
    evil[i * 4 + 3] = (d.getInt8(at + 27) / 127) * 0.08 * height;
    tone[i * 4 + 3] = d.getUint8(at + 15);
    skin[i * 4] = d.getUint8(at + 16); skin[i * 4 + 1] = d.getUint8(at + 17); skin[i * 4 + 2] = d.getUint8(at + 18) / 255; skin[i * 4 + 3] = d.getUint8(at + 19) / 255;
    for (let k = 0; k < 4; k++) view[i * 4 + k] = d.getUint8(at + 20 + k) / 255;
  }
  const set = (name, a, k) => g.setAttribute(name, new T.BufferAttribute(a, k));
  set('position', pos, 3); set('normal', nor, 3); set('tone', tone, 4); set('aSkin', skin, 4); set('aView', view, 4); set('aEvil', evil, 4); set('aWet', wet, 3);
  const index = new Uint16Array(corners); for (let i = 0; i < corners; i++) index[i] = d.getUint16(8 + n * STRIDE + i * 2, true);
  g.setIndex(new T.BufferAttribute(index, 1)); g.computeBoundingSphere();
  return g;
}

export const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
