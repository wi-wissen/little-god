// One draw for the roots, climbing stems and folded leaves. Position stores the coordinates
// along the stem (y), round its bark (x) or across a leaf (x, z). Growth runs from base to tip.
import * as T from 'three';
import { MIRACLES } from '../../sim/data/miracles.js';
import { TICKS_PER_SECOND } from '../../sim/fixed.js';
import { Batch, END, PLACE, fxMaterial } from './shared.js';
import { clamp } from '../kit/random.js';

function shoot() {
  const pos = [], index = [], sides = 5, rings = 20;
  for (let j = 0; j <= rings; j++) for (let i = 0; i < sides; i++) {
    pos.push(i * Math.PI * 2 / sides, j / rings, 0);
    const a = j * sides + i, b = j * sides + (i + 1) % sides;
    if (j < rings) index.push(a, b, a + sides, b, b + sides, a + sides);
  }
  for (let i = 0; i < 10; i++) {
    const n = pos.length / 3, at = 0.19 + i * 0.085;
    // Five cross sections per blade. The centre ridge catches the light.
    for (let j = 0; j <= 4; j++) {
      for (let k = -1; k <= 1; k++) pos.push(k, at, 1 + j / 4);
      if (j === 4) break;
      for (let k = 0; k < 2; k++) {
        const a = n + j * 3 + k;
        index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

const vertex = `
attribute vec4 iBase; // foot, thickness
attribute vec4 iTip;  // end, curl radius
attribute vec4 iBud;  // age, seed, evil, motion
void main() {
  float seed = iBud.y, evil = iBud.z, t = uTime * iBud.w;
  float reach = smoothstep(0.0, 1.0, iBud.x);
  float h = min(position.y, reach);
  float phase = seed + h * (7.5 + 2.0 * sin(seed));
  vec3 axis = normalize(iTip.xyz - iBase.xyz);
  vec3 right = normalize(cross(axis, abs(axis.y) > 0.95 ? vec3(1.,0.,0.) : vec3(0.,1.,0.)));
  vec3 up = cross(right, axis);
  vec3 radial = cos(phase) * right + sin(phase) * up;
  vec3 wp = mix(iBase.xyz, iTip.xyz, h);
  wp += iTip.w * (radial * sin(h * 2.8) + right * 0.09 * h * sin(t * 2.1 + phase));
  wp.y += (1.0 - abs(axis.y)) * sin(h * 3.14) * iTip.w * 0.72;
  float width = iBase.w * (1.0 - h * 0.84) * smoothstep(0.0, 0.14, reach - h);
  vLeaf = vec2(2.0);
  vBark = vec3(0.0);
  if (position.z < 0.5) {
    wp += width * (right * cos(position.x) + up * sin(position.x));
    vColour = mix(vec3(0.088,0.024,0.008), vec3(0.16,0.28,0.033), h);
    vColour *= 0.85 + 0.25 * sin(position.x);
    // Cold heartwood with peeling ridges along the stem, fixed in its local frame.
    vBark = vec3(cos(position.x), sin(position.x), h * 5.0 + seed);
    float lit = 0.5 + 0.5 * sin(position.x + phase);
    vColour = mix(vColour, mix(vec3(0.009,0.006,0.005), vec3(0.095,0.061,0.042),lit), evil);
  } else {
    float unfold = smoothstep(0.0, 0.32, iBud.x - position.y);
    float a = seed + position.y * 28.2;
    vec3 outwards = right * cos(a) + up * sin(a);
    vec3 across = cross(outwards, axis);
    float lengthwise = position.z - 1.0;
    float size = iBase.w * (3.15 + 0.83*sin(phase)) * unfold;
    float span = sin(lengthwise * 3.14159) * (1.24 - 0.62*lengthwise);
    vLeaf = vec2(position.x, lengthwise);
    vec3 blade = outwards * unfold + axis * (1.3 - unfold + 0.12 * sin(t * 2.2 + a));
    if (evil > 0.5) {
      // The folded leaf becomes a recurved thorn with broad shoulders and a chipped, pale tip.
      float u = lengthwise, p = position.x, taper = (1.0-u)*(1.0-u);
      vec3 hook = outwards * (u * (1.42 - 0.48*u) + 0.08) - axis * (u*u * 0.68 - u * 0.24);
      wp += size * (hook + (axis * p * 0.31 + across * (0.13 - abs(p) * 0.27)) * taper);
      vLeaf = vec2(2.0);
      vColour = mix(vec3(0.048,0.027,0.016),vec3(0.62,0.53,0.4),u*u) * (0.7 + 0.36*p);
    } else {
      wp += size * (blade * lengthwise + across * position.x * span * unfold * 0.32);
      wp.y += size * (0.24 * span - 0.085 * span * abs(position.x) - 0.1 * lengthwise);
      vColour = mix(vec3(0.005,0.105,0.028), vec3(0.31,0.68,0.034), lengthwise * 0.54 + h * 0.43);
      vColour *= 0.91 + 0.34 * sin(a) + 0.17 * position.x;
    }
  }
  vColour += mix(vec3(0.6,0.86,0.13),vec3(0.21,0.16,0.105),evil) * sinks(0.35,0.0,abs(iBud.x-h));
  ${PLACE}
}`;
const fragment = `
void main() {
  vec3 col = vColour * mix(0.6, 1.3, uDay);
  if (dot(vBark.xy,vBark.xy) > 0.1) {
    float a = atan(vBark.y,vBark.x), t = vBark.z;
    float grain = sin(a*13.0 + t*2.0 + sin(a*4.0 + t*5.0) + 0.23*sin(a*22.0-t*7.0));
    col *= 0.65 + 0.52*smoothstep(-0.88,0.38,grain) + 0.12*sin(32.0*a+t*6.0);
  } else if (vLeaf.y < 1.1) {
    float vein = sinks(0.09,0.02,abs(vLeaf.x)) * (1.0 - vLeaf.y);
    col += vec3(0.32,0.44,0.05) * vein;
  }
  float a = 1.0, glow = 0.0;
  ${END}
}`;

export const VINES = { vertex, fragment, attributes: { iBase: 4, iTip: 4, iBud: 4 }, varyings: 'varying vec3 vColour; varying vec3 vBark; varying vec2 vLeaf;' };

export function createVines(scene, common) {
  const material = fxMaterial({ common, ...VINES, transparent: false, depthWrite: true, blending: T.NoBlending });
  return new Batch(scene, shoot(), VINES.attributes, 512, material, { name: 'overgrowth' });
}

/** Roots race along the ground, then climb around each footprint. The last second reverses growth. */
export function drawVines(vines, r, sim, ground, calm) {
  const thrown = r.mode === 'throw', time = Math.min(r.age, Math.max(0, r.end) * 1.65);
  if (r.gone >= 0 || !time) return;
  let reach = time;
  const add = (x, y, z, width, tx, ty, tz, curl, i, delay) => {
    const age = calm ? 1.5 : (reach - delay) * (thrown ? 1.3 : 0.88);
    if (age > 0) vines.add(x, y, z, width, tx, ty, tz, curl, age, i * 2.4 + r.seed, r.evil, calm ? 0 : 1);
  };
  if (thrown) for (const id of sim.get(r.id).seen) {
    const e = sim.get(id);
    if (e?.vines !== r.id) continue;
    const x = e.x / 1000, z = e.z / 1000, y = ground(x, z), height = Math.max(1.7, (e.h ?? 1700) / 1000);
    const rot = (e.rot ?? 0) * Math.PI / 2048, c = Math.cos(rot), s = Math.sin(rot);
    // Draw the stems inward just before each hit, then relax. Renewed bindings keep the same beat.
    const left = e.vineTick === undefined || calm ? Infinity : e.vineTick - sim.tick - (r.age - r.stepAge) * TICKS_PER_SECOND;
    const phase = clamp(left / MIRACLES.overgrowth.throw.every);
    const span = phase === 1 ? 1 : 1 - 0.32 * Math.sin(Math.PI * phase ** 0.45) ** 6;
    const w = (e.w ?? 750) * span / 2000, d = (e.d ?? 750) * span / 2000, n = e.kind === 'building' ? 16 : e.kind === 'engine' ? 7 : 3;
    for (let i = 0; i < n; i++) {
      const angle = 6.283 * (i + 0.5) / n, u = Math.sin(angle), v = Math.cos(angle), scale = 1 / Math.max(Math.abs(u), Math.abs(v));
      const dx = (u * w * c + v * d * s) * scale, dz = (v * d * c - u * w * s) * scale;
      const h = height * (0.72 + 0.24 * Math.sin(i * 5 + id)), width = clamp(height * 0.05, 0.1, 0.32);
      add(x + dx, y - 0.15, z + dz, width, x + dx * 0.67, y + h, z + dz * 0.67, width * 2.8 * span, i + id, 0.18 + i % 4 * 0.08);
    }
  }
  // The initial burst recedes, leaving only active bindings. A moving hand sows
  // a trail: remember the foot of each shoot as it breaks through the soil.
  if (thrown && r.age >= 5) return;
  if (thrown) reach = Math.min(time, (5 - r.age) * 1.65);
  else r.shoots ??= [];
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4 + r.seed * 6, d = r.r * Math.sqrt((i + 1) / 28);
    const delay = thrown ? d * 0.05 : i * 0.079;
    if (r.age < delay) continue;
    const foot = thrown ? r : (r.shoots[i] ??= { x: r.x, z: r.z });
    const x = foot.x + Math.sin(a) * d, z = foot.z + Math.cos(a) * d, y = ground(x, z);
    if (y <= 0) continue;
    if (thrown && i % 2) add(r.x, r.y - 0.15, r.z, 0.31, x, y + 0.32, z, 0.9, i, i * 0.005);
    const size = (thrown ? 2.3 : 1.45) * (1 + 0.44 * Math.sin(i * 7.6));
    add(x, y - 0.12, z, size * 0.088, x + Math.sin(a) * size * 0.37, y + size, z + Math.cos(a) * size * 0.37, size * 0.23, i, delay);
  }
}
