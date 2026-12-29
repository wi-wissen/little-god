// One pool of soft and hard specks for dust, clods, drops, leaves, grain and sparks: a single draw call.

import * as T from 'three';
import { seeded } from './kit/random.js';

const S = 19; // x y z  vx vy vz  r g b  age life  size grow  gravity drag  soft glow alpha  bounce
const VERT = `
attribute vec4 aColour;
attribute vec3 aShape;
uniform float uScale;
varying vec4 vColour;
varying vec2 vShape;
#include <common>
#include <fog_pars_vertex>
void main() {
  vColour = aColour;
  vShape = aShape.yz;
  vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = clamp( aShape.x * uScale / max( 0.1, - mvPosition.z ), 1.5, 160.0 );
  #include <fog_vertex>
}`;
// Premultiplied colours: glow 1 adds light, glow 0 covers
const FRAG = `
varying vec4 vColour;
varying vec2 vShape;
#include <common>
#include <fog_pars_fragment>
void main() {
  float d = length( gl_PointCoord - 0.5 ) * 2.0;
  float a = vColour.a * ( 1.0 - smoothstep( mix( 0.82, 0.0, vShape.x ), 1.0, d ) );
  float rib = 1.0;
  if ( vShape.x < -0.5 ) { // a leaf that turns and tumbles: pointed at both ends, a darker line along its middle
    float w = -vShape.x; vec2 p = mat2( cos( w ), - sin( w ), sin( w ), cos( w ) ) * ( gl_PointCoord * 2.0 - 1.0 );
    float edge = ( 0.14 + 0.36 * abs( sin( w * 1.7 ) ) ) * ( 1.0 - p.x * p.x );
    a = vColour.a * ( 1.0 - smoothstep( edge - 0.1, edge + 0.02, abs( p.y ) ) ); rib = 0.72 + 0.28 * smoothstep( 0.0, 0.12, abs( p.y ) );
  }
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vColour.rgb * rib, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * ( 1.0 - vShape.y ) );
}`;
export const PARTICLE_SHADER = { vertex: VERT, fragment: FRAG };

const colours = new Map(), size = new T.Vector2();
const colourOf = (c) => { if (c?.isColor) return c; if (!colours.has(c)) colours.set(c, new T.Color(c)); return colours.get(c); };

/**
 * @param {any} ctx context of the views
 * @returns emit({ x, y, z, count, colour, spread, speed, up, size, life, gravity, … }), update(frame), dispose()
 */
export function createParticles(ctx) {
  const max = { low: 500, medium: 1200, high: 2200 }[ctx.quality?.tier] ?? 1200, data = new Float32Array(max * S), { rnd, rr } = seeded(4711);
  const g = new T.BufferGeometry(), attr = (name, k) => { const a = new T.BufferAttribute(new Float32Array(max * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const P = attr('position', 3), C = attr('aColour', 4), F = attr('aShape', 3);
  const material = new T.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uScale: { value: 800 } }, fog: true, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  });
  const points = new T.Points(g, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.visible = false;
  g.setDrawRange(0, 0);
  ctx.scene.add(points);
  let n = 0;

  return {
    points,
    get count() { return n; },
    /**
     * Lengths in metres, times in seconds.
     * @param {{ x: number, y: number, z: number, count?: number, colour?: any, spread?: number, speed?: number, up?: number, size?: number, life?: number, gravity?: number,
     *   vx?: number, vy?: number, vz?: number, drag?: number, grow?: number, soft?: number, glow?: number, alpha?: number, bounce?: number, leaf?: boolean }} o
     * colour: one or a list to pick from; speed: sideways, up: upwards (both random up to the value); vx, vy, vz: common velocity;
     * grow: size at the end as a multiple; soft: 0 hard edge … 1 smoke; glow: 1 adds light; leaf: small leaves instead of specks
     */
    emit({ x, y, z, count = 8, colour = '#cbb58f', spread = 0.2, speed = 1, up = 1, size: s = 0.2, life = 1, gravity = 9.8, vx = 0, vy = 0, vz = 0, drag = 0, grow = 1, soft = 0, glow = 0, alpha = 1, bounce = 0, leaf = false }) {
      for (let i = 0; i < count; i++) {
        // When full, new ones replace random old ones
        const o = (n < max ? n++ : Math.floor(rnd() * max)) * S, t = rnd() * 6.283, q = Math.sqrt(rnd()), h = rnd() * 6.283, v = speed * rnd();
        const c = colourOf(Array.isArray(colour) ? colour[Math.floor(rnd() * colour.length)] : colour), shade = rr(0.85, 1.12);
        data.set([x + Math.cos(t) * q * spread, y + rnd() * spread * 0.5, z + Math.sin(t) * q * spread, vx + Math.cos(h) * v, vy + up * rr(0.35, 1), vz + Math.sin(h) * v,
          c.r * shade, c.g * shade, c.b * shade, 0, life * rr(0.7, 1.15), s * rr(0.7, 1.3), grow, gravity, drag, leaf ? -1 - rnd() * 6.283 : soft, glow, alpha, bounce], o);
      }
    },
    update({ dt }) {
      if (!n && !points.visible) return;
      const { terrain } = ctx.sim;
      for (let i = 0; i < n; i++) {
        let o = i * S;
        data[o + 9] += dt;
        const y = data[o + 1] + data[o + 4] * dt, gone = data[o + 9] >= data[o + 10];
        let dead = gone;
        if (!gone) {
          const k = Math.exp(-data[o + 14] * dt);
          data[o] += data[o + 3] * dt; data[o + 1] = y; data[o + 2] += data[o + 5] * dt;
          data[o + 3] *= k; data[o + 5] *= k; data[o + 4] = data[o + 4] * k - data[o + 13] * dt;
          if (data[o + 13] > 2 && data[o + 4] < 0) {
            const ground = Math.max(0, terrain.heightAt(Math.round(data[o] * 1000), Math.round(data[o + 2] * 1000)) / 1000);
            if (y < ground) {
              if (data[o + 18] > 0 && data[o + 4] < -1) { data[o + 1] = ground; data[o + 4] *= -data[o + 18]; data[o + 3] *= 0.6; data[o + 5] *= 0.6; } else dead = true;
            }
          }
        }
        if (dead) { n--; if (i < n) data.copyWithin(o, n * S, (n + 1) * S); i--; continue; }
        const t = data[o + 9] / data[o + 10], fade = Math.min(1, t * 12) * (1 - t * t);
        P.array.set(data.subarray(o, o + 3), i * 3);
        C.array.set(data.subarray(o + 6, o + 9), i * 4); C.array[i * 4 + 3] = data[o + 17] * fade;
        F.array[i * 3] = data[o + 11] * (1 + (data[o + 12] - 1) * t); F.array[i * 3 + 1] = data[o + 15] < 0 ? data[o + 15] - data[o + 9] * 3.2 : data[o + 15]; F.array[i * 3 + 2] = data[o + 16];
      }
      g.setDrawRange(0, n);
      points.visible = n > 0;
      if (!n) return;
      for (const a of [P, C, F]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
      const h = ctx.renderer?.getDrawingBufferSize?.(size).y ?? 800;
      material.uniforms.uScale.value = h * 0.5 * (ctx.camera?.projectionMatrix.elements[5] ?? 2.7);
    },
    clear() { n = 0; },
    dispose() { ctx.scene.remove(points); g.dispose(); material.dispose(); },
  };
}
