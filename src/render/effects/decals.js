// Marks of light and dust that lie on the ground: ring of healing, shock ring, crater, wet ground, glow. All in one draw call; the
// vertices are laid on the land when a mark appears, moves or grows, everything else happens in the shader.

import * as T from 'three';
import { surfaceAt } from '../../game/pick.js';
import { END, HIDE, PLACE, fxMaterial } from './shared.js';

export const SLOTS = 16;
const RINGS = 9, SPOKES = 36, CORNERS = (RINGS + 1) * SPOKES;
/** Kinds in the shader */
export const MARK = { heal: 0, shock: 1, crater: 2, wet: 3, glow: 4, song: 5, conquest: 6, grove: 7 };

const varyings = 'varying vec2 vLocal;\nvarying vec2 vGround;\nvarying vec4 vState;\nvarying float vSeed;\nvarying vec3 vTint;'; // kind, age, evil, strength
const vertex = `
attribute vec3 aLocal; // −1 … 1, slot
uniform vec4 uMarks[ ${SLOTS} ];
uniform float uSeeds[ ${SLOTS} ];
uniform vec3 uTints[ ${SLOTS} ];
void main() {
  int slot = int( aLocal.z + 0.5 );
  vState = uMarks[ slot ];
  vSeed = uSeeds[ slot ];
  vTint = uTints[ slot ];
  if ( vState.w <= 0.0 ) { ${HIDE} }
  vLocal = aLocal.xy;
  vec3 wp = position;
  vGround = wp.xz;
  ${PLACE}
}`;
const fragment = `
void main() {
  float r = length( vLocal ), ang = atan( vLocal.y, vLocal.x + 1e-5 ), kind = vState.x, age = vState.y, evil = vState.z;
  vec4 n = texture2D( uNoise, vGround * 0.045 + vSeed );
  float day = mix( 0.3, 1.0, uDay );
  vec3 col = vec3( 1.0 );
  float a = 0.0, glow = 0.0;
  if ( kind < 0.5 ) {
    // Wreath of petals; evil: star of ice thorns
    float open = 1.0 - exp( - age * 3.5 );
    float saw = abs( fract( ang * 9.0 / 6.2831 + uTime * 0.02 ) * 2.0 - 1.0 );
    float wreath = r * ( 1.06 + 0.07 * sin( ang * 10.0 + uTime * 0.7 ) );
    float star = r * ( 0.98 + 0.42 * saw );
    float ring = exp( - pow2( ( mix( wreath, star, evil ) - 0.84 * open ) * mix( 11.0, 22.0, evil ) ) );
    float again = fract( age * 0.6 );
    float wave = exp( - pow2( ( r - again ) * 12.0 ) ) * ( 1.0 - again ) * step( r, open );
    float thorn = evil * sinks( 0.12, 0.0, saw ) * smoothstep( 0.1, 0.8, r ) * step( r, 0.8 * open );
    a = ring * 0.8 + wave * 0.35 + thorn * 0.5 + 0.16 * max( 1.0 - r, 0.0 );
    col = mix( mix( vec3( 0.55, 0.95, 0.35 ), vec3( 1.0, 0.8, 0.36 ), clamp( ring + 0.3, 0.0, 1.0 ) ), vec3( 0.52, 0.82, 1.0 ), evil );
    glow = 0.85;
  } else if ( kind < 1.5 ) {
    float at = 1.0 - exp( - age * 3.4 );
    float edge = r - at + ( n.r - 0.5 ) * mix( 0.05, 0.22, evil );
    a = ( exp( - pow2( edge * 11.0 ) ) + 0.35 * smoothstep( - 0.45, 0.0, edge ) * step( edge, 0.0 ) ) * max( 1.0 - age / 1.3, 0.0 );
    col = mix( vec3( 1.0, 0.82, 0.52 ), vec3( 0.6, 0.8, 1.0 ), evil );
    glow = 0.6;
  } else if ( kind < 2.5 ) {
    float edge = r + ( n.r - 0.5 ) * 0.7;
    float jag = r * ( 1.0 + evil * 0.45 * abs( fract( ang * 11.0 / 6.2831 + vSeed ) * 2.0 - 1.0 ) ) + ( n.g - 0.5 ) * 0.25;
    float hole = sinks( 0.95, 0.3, mix( edge, jag, evil ) );
    float hot = exp( - age * 0.22 ) * ( 1.0 - smoothstep( 0.0, 0.1, texture2D( uNoise, vGround * 0.09 + vSeed ).b ) ) * sinks( 0.75, 0.15, r );
    float bank = exp( - pow2( ( r - 0.55 ) * 9.0 ) ) * 0.35;
    a = max( hole * 0.82, hot );
    col = ( vec3( 0.05, 0.04, 0.035 ) + vec3( 0.32, 0.25, 0.18 ) * bank ) * day + mix( vec3( 1.0, 0.27, 0.04 ), vec3( 0.2, 0.6, 1.0 ), evil ) * hot * 2.0;
  } else if ( kind < 3.5 ) {
    // Rings of drops on wet ground; evil: a skin of frost
    vec2 cell = vGround * 1.3, id = floor( cell );
    vec2 h = fract( sin( vec2( dot( id, vec2( 127.1, 311.7 ) ), dot( id, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 );
    float t = fract( uTime * 0.9 + h.x ), d = length( fract( cell ) - 0.3 - 0.4 * h );
    float drop = exp( - pow2( ( d - t * 0.3 ) * 26.0 ) ) * ( 1.0 - t );
    float frost = ( 1.0 - smoothstep( 0.0, 0.16, texture2D( uNoise, vGround * 0.13 ).b ) ) * 0.8 + 0.25 * smoothstep( 0.45, 0.6, n.r );
    float soft = sinks( 1.0, 0.7, r + ( n.g - 0.5 ) * 0.3 );
    a = mix( 0.2 + drop * 0.6, frost * 0.75, evil ) * soft;
    col = mix( mix( vec3( 0.03, 0.07, 0.08 ), vec3( 0.8, 0.95, 1.0 ), drop ), vec3( 0.8, 0.92, 1.0 ), evil ) * day;
    glow = mix( drop * 0.4, 0.2, evil );
  } else if ( kind > 6.5 ) {
    float spring = sinks(0.34, 0.05, r + n.r * .07);
    float rim = exp(-pow2((r - .994) * 190.));
    col = mix(vec3(.08,.58,.035) * day, vTint, rim);
    a = .55 * spring + .65 * rim;
    glow = .5 * rim;
  } else if ( kind > 5.5 ) {
    // Taking a town: the ring fills up with the colour of the conqueror (age: share 0 … 1)
    float turn = fract( ang / 6.2831853 + 0.25 ), full = sinks( age + 0.004, age - 0.004, turn );
    float saw = 1.0 - abs( fract( ang * 28.0 / 6.2831853 ) * 2.0 - 1.0 );
    float band = exp( - pow2( ( r - 0.84 ) * 17.0 ) ), bead = exp( - pow2( ( r - 0.84 ) * 30.0 ) ) * smoothstep( 0.35, 0.7, saw );
    float teeth = smoothstep( 0.8, 0.82, r ) * sinks( 0.03, - 0.02, r - 0.83 - saw * 0.12 );
    float front = exp( - pow2( ( fract( turn - age + 0.5 ) - 0.5 ) * 34.0 ) ) * band * step( 0.004, age );
    a = mix( bead * 0.28, mix( band * 0.75, teeth * 0.85, evil ), full ) + front + full * 0.07 * step( r, 0.84 );
    col = vTint * ( 1.0 + front );
    glow = 0.45;
  } else if ( kind > 4.5 ) {
    // Waves of a song or an omen; evil: broken into shards that run inwards
    float saw = abs( fract( ang * 15.0 / 6.2831853 + floor( r * 5.0 ) * 0.5 ) * 2.0 - 1.0 );
    float wave = pow( 0.5 + 0.5 * sin( r * 21.0 - age * 2.6 ), 7.0 ), shard = pow( 0.5 + 0.5 * sin( ( r + saw * 0.07 ) * 24.0 + age * 2.2 ), 9.0 ) * smoothstep( 0.1, 0.35, saw );
    a = mix( wave, shard, evil ) * ( 1.0 - r * 0.6 ) * 0.6 + exp( - pow2( ( r - 0.93 ) * 30.0 ) ) * 0.4;
    col = vTint;
    glow = 0.75;
  } else {
    a = exp( - r * r * 4.5 ) * sinks( 1.0, 0.7, r );
    col = mix( vec3( 1.0, 0.62, 0.24 ), vec3( 0.36, 0.5, 1.0 ), evil );
    glow = 1.0;
  }
  a *= vState.w * sinks( 1.0, 0.94, r );
  ${END}
}`;
export const DECALS = { vertex, fragment, varyings, attributes: { aLocal: 3 } };

export class Decals {
  constructor(ctx, common) {
    this.ctx = ctx;
    const g = this.geometry = new T.BufferGeometry(), n = SLOTS * CORNERS, local = new Float32Array(n * 3), index = [];
    for (let s = 0; s < SLOTS; s++) for (let r = 0; r <= RINGS; r++) for (let k = 0; k < SPOKES; k++) {
      const i = s * CORNERS + r * SPOKES + k, a = (k / SPOKES) * Math.PI * 2, m = s * CORNERS + r * SPOKES + ((k + 1) % SPOKES);
      local.set([Math.cos(a) * (r / RINGS), Math.sin(a) * (r / RINGS), s], i * 3);
      if (r < RINGS) index.push(i, m, i + SPOKES, m, m + SPOKES, i + SPOKES);
    }
    this.local = local;
    this.place = new T.BufferAttribute(new Float32Array(n * 3), 3);
    this.place.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.place); g.setAttribute('aLocal', new T.BufferAttribute(local, 3)); g.setIndex(index);
    this.marks = Array.from({ length: SLOTS }, () => new T.Vector4()); this.seeds = new Float32Array(SLOTS); this.tints = Array.from({ length: SLOTS }, () => new T.Color());
    const uniforms = { uMarks: { value: this.marks }, uSeeds: { value: this.seeds }, uTints: { value: this.tints } };
    this.material = fxMaterial({ common, uniforms, ...DECALS, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.mesh = new T.Mesh(g, this.material);
    this.mesh.name = 'marks'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
    ctx.scene.add(this.mesh);
    this.lain = Array.from({ length: SLOTS }, () => ({ x: NaN, z: NaN, r: NaN, land: -1 }));
    this.count = 0;
  }

  begin() { this.count = 0; this.place.clearUpdateRanges(); this.moved = false; }
  /** @param {number} kind see MARK @param {number} age seconds @param {T.Color} [tint] for song and conquest @returns {boolean} false: no room */
  put(kind, x, z, r, age, evil, strength = 1, seed = 0, tint = null) {
    if (this.count >= SLOTS || strength <= 0) return false;
    const s = this.count++, { terrain } = this.ctx.sim, at = this.lain[s];
    this.marks[s].set(kind, age, evil, strength); this.seeds[s] = seed; if (tint) this.tints[s].copy(tint);
    if (at.x === x && at.z === z && Math.abs(at.r - r) < 0.02 && at.land === terrain.version) return true;
    Object.assign(at, { x, z, r, land: terrain.version });
    const P = this.place.array;
    for (let i = s * CORNERS * 3, end = i + CORNERS * 3; i < end; i += 3) {
      const px = x + this.local[i] * r, pz = z + this.local[i + 1] * r;
      P[i] = px; P[i + 1] = surfaceAt(terrain, px, pz) + 0.07; P[i + 2] = pz;
    }
    this.place.addUpdateRange(s * CORNERS * 3, CORNERS * 3);
    this.moved = true;
    return true;
  }
  end() {
    this.mesh.visible = this.count > 0;
    this.geometry.setDrawRange(0, this.count * RINGS * SPOKES * 6);
    if (this.moved) this.place.needsUpdate = true;
  }
  /** Lay everything anew (another land). */
  clear() { for (const l of this.lain) l.land = -1; this.count = 0; }
  dispose() { this.ctx.scene.remove(this.mesh); this.geometry.dispose(); this.material.dispose(); }
}
