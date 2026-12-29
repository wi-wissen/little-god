// Lava that runs down a course of the land (sim/systems/ash.js): lies on the land's own triangles, slightly raised, glows at the head and cools
// to basalt. Evil: blue, with a jagged edge. One draw call for all courses.

import * as T from 'three';
import { GRID, STEP } from '../../sim/terrain.js';
import { END, PLACE, fxMaterial } from './shared.js';
import { glsl } from './tones.js';

export const FLOWS = 4;
/** Pieces of a course; longer ones are cut */
const PIECES = 6, HALF = 4;
const each = (fn) => Array.from({ length: PIECES }, (_, k) => fn(k)).join('\n');
const varyings = 'varying vec3 vGround;\nvarying float vFlow;';
const vertex = `
attribute vec3 aFlow; // number, metres along the course, metres beside it
uniform vec4 uFlow[ ${FLOWS} ];
void main() {
  vec3 wp = position;
  vGround = wp;
  vFlow = aFlow.x;
  vec4 flow = uFlow[ int( aFlow.x + 0.5 ) ];
  // The stream has a body
  wp.y += 0.55 * sinks( ${HALF}.4, 1.2, aFlow.z ) * smoothstep( 0.0, 2.5, flow.x - aFlow.y ) * flow.w;
  ${PLACE}
}`;
const fragment = `
uniform vec4 uFlow[ ${FLOWS} ]; // metres reached, cold 0 … 1, evil, to be seen 0 … 1
${each((k) => `uniform vec4 uPiece${k}[ ${FLOWS} ];`)}
void main() {
  int s = int( vFlow + 0.5 );
  vec4 flow = uFlow[ s ], piece;
  float evil = flow.z, cold = flow.y, best = 1000.0, along = 0.0, lie = 0.0, run = 0.0, slide = 0.0, len, t, off, day = mix( 0.3, 1.0, uDay );
  vec2 e, g = vGround.xz, rest;
${each((k) => `  piece = uPiece${k}[ s ];
  e = piece.zw - piece.xy;
  len = length( e );
  if ( len > 0.05 ) {
    t = clamp( dot( g - piece.xy, e ) / ( len * len ), 0.0, 1.0 );
    rest = g - piece.xy - e * t;
    off = length( rest );
    if ( off < best ) { best = off; along = run + t * len; slide = run + dot( g - piece.xy, e ) / len; lie = ( rest.x * e.y - rest.y * e.x ) / len; }
    run += len;
  }`)}
  vec4 n = texture2D( uNoise, g * 0.043 ), m = texture2D( uNoise, ( g + vec2( 0.7, 0.4 ) ) * 0.043 );
  float net = texture2D( uNoise, g * 0.085 ).b;
  // Edge: round lobes, or teeth
  float lobes = ( n.r - 0.5 ) * 4.5 + ( n.g - 0.5 ) * 2.0;
  float teeth = ( abs( fract( along / 4.3 + step( 0.0, lie ) * 0.4 + n.r ) * 2.0 - 1.0 ) - 0.5 ) * 2.6;
  float front = flow.x - along + mix( lobes, teeth, evil ) * 0.8;
  float width = ( 3.3 + mix( lobes, teeth, evil ) * 0.55 ) * sqrt( clamp( front / 5.0, 0.0, 1.0 ) );
  float inside = sinks( 0.2, - 0.15, best - width ) * step( 0.02, width );
  float rough = clamp( 0.5 + ( n.a - m.a ) * 1.7 + ( n.r - m.r ) * 4.0, 0.0, 1.0 );
  vec3 rock = mix( ${glsl('basalt')}, ${glsl('basaltLight')}, rough * ( 0.4 + 0.6 * n.g ) ) * day;
  // Plates of crust drift along; they close from the banks inwards and with the cold
  vec2 drift = vec2( lie * 0.1 + 0.3, slide * 0.055 - uTime * 0.016 * ( 1.0 - cold ) );
  float plates = texture2D( uNoise, drift ).b, thin = texture2D( uNoise, drift * 1.7 + 0.3 ).r;
  float fresh = exp( - max( front, 0.0 ) * 0.16 ), middle = 1.0 - best / max( width, 0.3 );
  float bare = max( sinks( 0.17, 0.03, plates ), smoothstep( 0.47, 0.62, thin + 0.16 * fresh + 0.12 * middle - 0.05 - cold * 0.7 ) );
  float heat = 1.0 - smoothstep( 0.35, 1.0, cold + ( n.g - 0.5 ) * 0.3 );
  vec3 hue = mix( ${glsl('lavaFoot')}, ${glsl('lava')}, clamp( middle * 1.6 + fresh * 0.5 - cold * 0.8, 0.0, 1.0 ) );
  hue = mix( hue, ${glsl('lavaVent')}, max( fresh * 0.7, sinks( 7.0, 1.0, along ) ) * ( 1.0 - cold ) );
  vec3 crust = mix( ${glsl('lavaCrust')}, rock, smoothstep( 0.2, 0.9, cold ) );
  vec3 body = mix( crust, hue, bare * heat * smoothstep( 0.0, 0.22, middle ) );
  // Burnt border with red light on it
  float halo = sinks( width + 2.6, width + 0.2, best + ( net - 0.2 ) * 1.5 ) * step( 0.02, width );
  vec3 col = mix( rock * 0.6 + ${glsl('lavaFoot')} * 0.3 * heat * sinks( 1.8, 0.0, best - width ), body, inside );
  float a = max( inside, halo * 0.8 ) * flow.w, glow = 0.0;
  ${END}
}`;
export const FLOW = { vertex, fragment, varyings, attributes: { aFlow: 3 } };

/** Nearest place on a course. @returns {[number, number]} metres along, metres beside */
export function onCourse(points, x, z) {
  let best = Infinity, along = 0, run = 0;
  for (let k = 1; k < points.length; k++) {
    const [ax, az] = points[k - 1], ex = points[k][0] - ax, ez = points[k][1] - az, l = Math.hypot(ex, ez) || 1e-6, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l))), d = Math.hypot(x - ax - ex * t, z - az - ez * t);
    if (d < best) { best = d; along = run + t * l; }
    run += l;
  }
  return [along, best];
}
/** Place after so many metres */
export function placeAlong(points, far) {
  let left = Math.max(0, far);
  for (let k = 1; k < points.length; k++) {
    const [a, b] = [points[k - 1], points[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= l) { const t = l ? left / l : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    left -= l;
  }
  return points.at(-1);
}

export class LavaFlows {
  constructor(ctx, common) {
    const four = () => ({ value: Array.from({ length: FLOWS }, () => new T.Vector4()) });
    this.uniforms = { uFlow: four(), ...Object.fromEntries(Array.from({ length: PIECES }, (_, k) => [`uPiece${k}`, four()])) };
    this.ctx = ctx;
    this.material = fxMaterial({ common, uniforms: this.uniforms, ...FLOW, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.mesh = new T.Mesh(new T.BufferGeometry(), this.material);
    Object.assign(this.mesh, { name: 'lava', frustumCulled: false, visible: false, renderOrder: 1 });
    ctx.scene.add(this.mesh);
    this.list = []; this.key = ''; this.builds = 0;
  }
  begin() { this.list.length = 0; }
  /** @param {{ id: number, points: [number, number][] }} r metres @param {number} reach metres */
  add(r, reach, cold, evil, seen) {
    const i = this.list.length;
    if (i >= FLOWS || seen <= 0) return;
    this.list.push(r); this.uniforms.uFlow.value[i].set(reach, cold, evil, Math.min(1, seen));
  }
  end() {
    this.mesh.visible = this.list.length > 0;
    if (!this.list.length) { this.key = ''; return; }
    const key = `${this.ctx.sim.terrain.version}|${this.list.map((r) => r.id).join()}`;
    if (key !== this.key) { this.key = key; this.build(); }
  }
  build() {
    const { heights } = this.ctx.sim.terrain, m = STEP / 1000, wide = HALF + 4.5, P = [], F = [], I = [];
    this.builds++;
    this.list.forEach((r, s) => {
      for (let k = 0; k < PIECES; k++) { const a = r.points[k] ?? r.points.at(-1), b = r.points[k + 1] ?? r.points.at(-1); this.uniforms[`uPiece${k}`].value[s].set(...a, ...b); }
      const xs = r.points.map((p) => p[0]), zs = r.points.map((p) => p[1]), to = (v) => Math.max(0, Math.min(GRID - 2, Math.floor(v / m))), ids = new Map();
      const point = (i, j) => { const k = j * GRID + i; let q = ids.get(k); if (q === undefined) { q = P.length / 3; ids.set(k, q); P.push(i * m, Math.max(0, heights[k] / 1000) + 0.04, j * m); F.push(s, ...onCourse(r.points, i * m, j * m)); } return q; };
      for (let j = to(Math.min(...zs) - wide); j <= to(Math.max(...zs) + wide); j++) for (let i = to(Math.min(...xs) - wide); i <= to(Math.max(...xs) + wide); i++) {
        if (onCourse(r.points, (i + 0.5) * m, (j + 0.5) * m)[1] > wide) continue;
        const a = point(i, j), b = point(i, j + 1), c = point(i + 1, j), d = point(i + 1, j + 1);
        I.push(a, b, c, b, d, c);
      }
    });
    this.mesh.geometry.dispose();
    const g = this.mesh.geometry = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new T.Float32BufferAttribute(F, 3)); g.setIndex(I);
  }
  dispose() { this.ctx.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.material.dispose(); }
}
