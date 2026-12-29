// Border of the influence as a soft band of light on the ground: closed outlines → one geometry, one draw call.

import * as T from 'three';
import { surfaceAt } from '../../game/pick.js';
import { END, PLACE, fxMaterial } from './shared.js';

export const GODS = 8;
/** Pieces in the border of a foe: slanted, arrowheads, short ones close together. So several rivals differ without their colours */
export const CUTS = 3;
/** The cut that comes nearest to the pattern of a people on its dot (ui/net/GodDot.vue): steps slanted, zigzag arrowheads, dots short ones */
const CUT_OF = { ash: 0, fjell: 1, seidin: 2, kambara: 2 };
/** Cut for each god as this one sees them: that of the people, or the next one that no other foe has. @param {any[]} gods @param {number} self @returns {number[]} */
export function cutsOf(gods, self) {
  const used = new Set(), out = gods.map(() => 0), foes = gods.map((_, god) => god).filter((god) => god !== self), take = (god, cut) => { used.add(cut); out[god] = cut; };
  const rest = foes.filter((god) => { const cut = CUT_OF[gods[god].people]; if (cut === undefined || used.has(cut)) return true; take(god, cut); return false; });
  for (const god of rest) { let cut = 0; while (used.has(cut) && cut < CUTS - 1) cut++; take(god, cut); }
  return out;
}
/** Half width and length of a piece in metres */
const HALF = 1.3, PIECE = 2.2;

const varyings = 'varying vec2 vUv2;\nvarying vec3 vGround;\nvarying float vGod;';
const vertex = `
attribute vec3 aBand; // across −1 (inside) … 1, along in metres, god
void main() {
  vUv2 = aBand.xy;
  vGod = aBand.z;
  vec3 wp = position;
  vGround = wp;
  ${PLACE}
}`;
const fragment = `
uniform vec3 uTone[ ${GODS} ];
uniform float uEvil[ ${GODS} ];
uniform float uKind[ ${GODS} ]; // 0 own: whole, 1 foe: slanted pieces, 2 friend: two thin lines
uniform float uCut[ ${GODS} ]; // which pieces a foe has, see CUTS
uniform vec3 uHand; // x, z, strength
uniform float uShow; // while building or with a miracle in the hand
void main() {
  int god = int( vGod + 0.5 );
  float evil = uEvil[ god ], x = vUv2.x, along = vUv2.y;
  float eye = distance( cameraPosition, vGround );
  float near = 1.0 - smoothstep( 40.0, 105.0, eye );
  float hand = uHand.z * ( 1.0 - smoothstep( 4.0, 17.0, distance( uHand.xy, vGround.xz ) ) );
  float seen = max( max( near * 0.3, uShow * 0.75 ), hand );
  float n = texture2D( uNoise, vGround.xz * 0.04 + uTime * 0.01 ).r;
  // Good: a soft band with slow pearls of light; evil: a low bank of mist that drifts along
  float band = exp( - pow2( ( x + ( n - 0.5 ) * 0.7 ) * 2.6 ) );
  float pearl = exp( - pow2( x * 5.0 ) - pow2( ( fract( along / 5.0 - uTime * 0.05 ) - 0.5 ) * 9.0 ) );
  float mist = exp( - pow2( ( x + ( n - 0.5 ) * 1.2 ) * 1.7 ) ) * ( 0.35 + 0.65 * texture2D( uNoise, vGround.xz * 0.11 - uTime * 0.012 ).g );
  float soft = 1.0 - smoothstep( 0.6, 1.0, abs( x ) );
  // Told apart by the pattern as well, not by the colour alone
  float kind = uKind[ god ], shape = uCut[ god ], cut = shape > 1.5 ? fract( along / 2.2 ) : fract( ( along + ( shape > 0.5 ? abs( x ) * 2.4 : x * 1.3 ) ) / 4.4 );
  float pieces = smoothstep( 0.0, 0.2, cut ) * ( 1.0 - smoothstep( 0.48, 0.68, cut ) ), lines = exp( - pow2( ( abs( x ) - 0.42 ) * 8.0 ) );
  if ( kind > 1.5 ) { band = 1.2 * lines; pearl = 0.0; mist = max( mist * 0.4, lines ); }
  else if ( kind > 0.5 ) { band = pieces * ( 1.0 - smoothstep( 0.25, 0.75, abs( x ) ) ); pearl = 0.0; mist = mist * 0.3 + pieces * ( 1.0 - smoothstep( 0.25, 0.8, abs( x ) ) ); }
  float a = mix( band * ( 0.45 + n * 0.4 ) + pearl * 0.6, mist * 0.75, evil ) * soft * seen;
  vec3 col = uTone[ god ] * mix( 0.75, 1.15, uDay );
  float glow = 0.55 * ( 1.0 - evil );
  ${END}
}`;
export const RIBBON = { vertex, fragment, varyings, attributes: { aBand: 3 } };

/** Signed area of a closed outline: tells which way round it runs. */
export const areaOf = (o) => o.reduce((s, a, i) => { const b = o[(i + 1) % o.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/**
 * Points in equal steps on a closed outline with a direction outwards.
 * @param {number[][]} outline [x, z] in metres @param {number} [turn] sign of the area of outlines that have their land inside
 * @returns {{ x: number, z: number, nx: number, nz: number, at: number }[]} the first one again at the end
 */
export function resample(outline, turn = Math.sign(areaOf(outline))) {
  const n = outline.length, way = [0];
  if (n < 3) return [];
  for (let i = 0; i < n; i++) { const a = outline[i], b = outline[(i + 1) % n]; way.push(way[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const length = way[n], count = Math.max(8, Math.min(1200, Math.round(length / PIECE))), out = [];
  if (!(length > 0)) return [];
  for (let k = 0, i = 0; k < count; k++) {
    const s = (k / count) * length;
    while (way[i + 1] < s) i++;
    const a = outline[i], b = outline[(i + 1) % n], q = (s - way[i]) / (way[i + 1] - way[i] || 1);
    out.push({ x: a[0] + (b[0] - a[0]) * q, z: a[1] + (b[1] - a[1]) * q, nx: 0, nz: 0, at: s });
  }
  out.forEach((p, k) => { const a = out[(k + count - 1) % count], b = out[(k + 1) % count], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.nx = ((b.z - a.z) / l) * turn; p.nz = (-(b.x - a.x) / l) * turn; });
  out.push({ ...out[0], at: length });
  return out;
}

export class Ribbon {
  constructor(ctx, common) {
    this.ctx = ctx;
    this.uniforms = { uTone: { value: Array.from({ length: GODS }, () => new T.Color()) }, uEvil: { value: new Float32Array(GODS) }, uKind: { value: new Float32Array(GODS) }, uCut: { value: Float32Array.from({ length: GODS }, (_, god) => (god + CUTS - 1) % CUTS) }, uHand: { value: new T.Vector3() }, uShow: { value: 0 } };
    this.material = fxMaterial({ common, uniforms: this.uniforms, ...RIBBON, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.mesh = new T.Mesh(new T.BufferGeometry(), this.material);
    this.mesh.name = 'borders'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
    ctx.scene.add(this.mesh);
  }

  /** @param {{ god: number, outline: number[][] }[]} list outlines in metres */
  build(list) {
    const P = [], B = [], I = [], { terrain } = this.ctx.sim;
    // Holes run the other way round; the largest outline of a god is never a hole
    const turns = new Map();
    for (const { god, outline } of list) { const a = areaOf(outline); if (Math.abs(a) > Math.abs(turns.get(god) ?? 0)) turns.set(god, a); }
    for (const { god, outline } of list) {
      const pts = resample(outline, Math.sign(turns.get(god) ?? 1));
      pts.forEach((p, k) => {
        const first = P.length / 3;
        for (const x of [-1, 0, 1]) { const px = p.x + p.nx * x * HALF, pz = p.z + p.nz * x * HALF; P.push(px, surfaceAt(terrain, px, pz) + 0.12, pz); B.push(x, p.at, Math.min(GODS - 1, god)); }
        if (k < pts.length - 1) for (const q of [0, 1]) I.push(first + q, first + q + 1, first + q + 3, first + q + 1, first + q + 4, first + q + 3);
      });
    }
    this.mesh.geometry.dispose();
    const g = this.mesh.geometry = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aBand', new T.Float32BufferAttribute(B, 3)); g.setIndex(I);
    this.filled = I.length > 0;
  }
  dispose() { this.ctx.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.material.dispose(); }
}
