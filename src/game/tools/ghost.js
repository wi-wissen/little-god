// Outlines on the ground: footprints, lines and circles that hug the land. Pure geometry plus one mesh per outline.
// Nothing hangs on the colour alone: what is not possible is striped and crossed out with a broken rim, a field is filled as far as it bears.

import * as T from 'three';

const OK = 0x8fe08a, BAD = 0xff6a52, CALM = 0xd9b476;
/** What becomes slower or sadder beside the new building: it may stand there all the same, so neither red nor crossed out */
export const WORSE = 0xff9a3c;
const DRY = new T.Color(0xe0a63c), PLAIN = new T.Color(OK), LUSH = new T.Color(0x18d860), mixed = new T.Color();
/** Colour of a field by its fertility in permille: ochre when poor, bright green when rich. */
export const fertile = (n) => (n < 1000 ? mixed.copy(DRY).lerp(PLAIN, Math.max(0, Math.min(1, (n - 500) / 500))) : mixed.copy(PLAIN).lerp(LUSH, Math.min(1, (n - 1000) / 500))).getHex();
/** Fertility of the best ground there is, permille */
const BEST = 1300;
/** Share of a field that is drawn full: a rich one is full, a barren one empty. */
export const fillOf = (n) => Math.max(0, Math.min(1, n / BEST));
/** Height above the ground, and height of the glowing rim (m) */
const LIFT = 0.22, RIM = 1.7;
const vertex = `attribute float glow; attribute vec4 at; varying float g; varying vec4 p; void main() { g = glow; p = at; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// p: metres across and along, then the same as share −1 … 1 of the footprint; the rim has 2 there
const fragment = `uniform vec3 color; uniform float strength; uniform float bad; uniform float filled; uniform float thin; varying float g; varying vec4 p;
void main() {
  float stripe = smoothstep(0.42, 0.58, abs(fract((p.x + p.y) / 1.7) * 2.0 - 1.0)), floor_ = step(max(abs(p.z), abs(p.w)), 1.01), a = g;
  float arm = min(abs(p.z - p.w), abs(p.z + p.w)), cross_ = 1.0 - smoothstep(0.07, 0.12, arm);
  a = mix(a, floor_ > 0.5 ? max(a * (0.35 + 1.3 * stripe), 0.95 * cross_) : a * stripe, bad);
  // like a gauge, from the far side to the near one
  if (filled >= 0.0 && floor_ > 0.5) a = p.w * 0.5 + 0.5 < filled ? 0.62 : 0.1;
  // The cross is pale: whoever does not see red sees red as dark as grass
  gl_FragColor = vec4(mix(color, vec3(1.0, 0.93, 0.86), 0.8 * bad * floor_ * cross_), a * strength);
  // The fertility tint can match the grass. Trace a light line with a dark inner edge on the ground.
  if (filled >= 0.0 && floor_ > 0.5) {
    vec2 inset = (1.0 - abs(p.zw)) / max(fwidth(p.zw), vec2(0.0001));
    float edge = min(inset.x, inset.y);
    vec3 ink = mix(vec3(1.0, 0.97, 0.75), vec3(0.03, 0.12, 0.04), smoothstep(1.0, 1.8, edge));
    gl_FragColor = mix(vec4(ink, 0.94), gl_FragColor, smoothstep(2.0, 3.0, edge));
  }
  // Undecided: hardly a curtain, but a pale line on a dark one at its foot, a pixel and a half each unless far away. One of them shows on every ground
  // Settled in its favour: a second pair at the upper edge, two hoops instead of one, for whoever sees green as grass
  if (thin > 0.5) {
    float up = (0.95 - g) * 1.8, one = clamp(1.5 * fwidth(up), 0.13, 0.3); if (thin > 1.5 && up > 0.7) up -= 0.9;
    float dark = 1.0 - step(one, up), pale = step(up, 2.0 * one) - dark; if (up < -0.01) dark = pale = 0.0;
    gl_FragColor = mix(gl_FragColor, vec4(mix(vec3(0.05, 0.06, 0.07), vec3(1.0, 0.93, 0.76), pale), 0.75), dark + pale);
  }
}`;
const TAU = Math.PI * 2;
// Signs over houses: a dark disc with a plus or a minus, equally large on the screen from everywhere and never behind a roof
const signVertex = `attribute float good; uniform float size; varying float v; void main() { v = good; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = size; }`;
const signFragment = `uniform vec3 up; uniform vec3 down; varying float v;
void main() {
  vec2 q = abs(gl_PointCoord - 0.5) * 2.0; float r = length(q); if (r > 1.0) discard;
  float mark = max(step(q.x, 0.52) * step(q.y, 0.15), v > 0.5 ? step(q.y, 0.52) * step(q.x, 0.15) : 0.0);
  vec3 ink = v > 0.5 ? up : down;
  gl_FragColor = vec4(r > 0.86 ? ink : mix(vec3(0.07, 0.08, 0.1), vec3(1.0, 0.96, 0.9), mark), 0.96);
  #include <colorspace_fragment>
}`;
/** Diameter of a sign, CSS pixels */
export const SIGN = 30;

/** Vertices and triangles of a rectangle of w × d m around x, z, turned by a (radians), door at local +z. */
export function rectShape(x, z, w, d, a, ground, door = true) {
  const pos = [], glow = [], index = [], at = [], c = Math.cos(a), s = Math.sin(a);
  const put = (lx, lz, up, g, flat = false) => { const px = x + lx * c + lz * s, pz = z - lx * s + lz * c; pos.push(px, ground(px, pz) + LIFT + up, pz); glow.push(g); at.push(lx, lz, flat ? (2 * lx) / w : 2, flat ? (2 * lz) / d : 2); return glow.length - 1; };
  const nx = Math.max(1, Math.min(30, Math.ceil(w / 2))), nz = Math.max(1, Math.min(30, Math.ceil(d / 2)));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) put((i / nx - 0.5) * w, (j / nz - 0.5) * d, 0, 0.3, true);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; index.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
  // the rim: a curtain that fades upwards
  const around = [];
  for (let i = 0; i < nx; i++) around.push([(i / nx - 0.5) * w, -d / 2]);
  for (let j = 0; j < nz; j++) around.push([w / 2, (j / nz - 0.5) * d]);
  for (let i = nx; i > 0; i--) around.push([(i / nx - 0.5) * w, d / 2]);
  for (let j = nz; j > 0; j--) around.push([-w / 2, (j / nz - 0.5) * d]);
  curtain(around, put, index);
  if (door) {
    const k = Math.min(1.4, w / 3);
    index.push(put(-k, d / 2 + 0.6, 0.1, 0.95), put(0, d / 2 + 0.6 + k, 0.1, 0.95), put(k, d / 2 + 0.6, 0.1, 0.95));
  }
  return { pos, glow, index, at };
}
/** A thin circle. */
export function ringShape(x, z, r, ground) {
  const pos = [], glow = [], index = [], at = [], n = Math.max(24, Math.min(120, Math.round(r * 3)));
  const put = (lx, lz, up, g) => { pos.push(x + lx, ground(x + lx, z + lz) + LIFT + up, z + lz); glow.push(g); at.push(0, 0, 2, 2); return glow.length - 1; };
  curtain(Array.from({ length: n + 1 }, (_, i) => [Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r]), put, index);
  // Whole stripes on the way round, so that no seam shows
  const way = Math.max(1, Math.round((TAU * r) / 1.7)) * 1.7;
  for (let i = 0; i < glow.length; i++) at[i * 4] = (Math.floor(i / 2) / n) * way;
  return { pos, glow, index, at };
}
function curtain(around, put, index) {
  const first = around.map(([x, z]) => { const k = put(x, z, 0, 0.95); put(x, z, RIM, 0); return k; });
  first.forEach((a, i) => { const b = first[(i + 1) % first.length]; index.push(a, b, a + 1, b, b + 1, a + 1); });
}

export class Ghost {
  /** @param {{ scene?: any }} world @param {(x: number, z: number) => number} ground height in m */
  constructor(world, ground) {
    this.scene = world.scene;
    this.ground = ground;
    /** @type {Map<string, { mesh: any, key: string }>} */
    this.parts = new Map();
  }

  part(name) {
    let p = this.parts.get(name);
    if (!p) {
      const material = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { color: { value: new T.Color(OK) }, strength: { value: 1 }, bad: { value: 0 }, filled: { value: -1 }, thin: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide });
      const mesh = new T.Mesh(new T.BufferGeometry(), material);
      mesh.frustumCulled = false; mesh.renderOrder = 5;
      this.parts.set(name, p = { mesh, key: '' });
      this.scene?.add(mesh);
    }
    return p;
  }

  draw(name, key, tone, make, strength = 1, filled = -1, thin = 0) {
    const p = this.part(name), { mesh } = p, { uniforms } = mesh.material;
    mesh.visible = true;
    uniforms.color.value.set(tone === 'ok' ? OK : tone === 'bad' ? BAD : typeof tone === 'number' ? tone : CALM);
    uniforms.strength.value = strength; uniforms.bad.value = tone === 'bad' ? 1 : 0; uniforms.filled.value = tone === 'bad' ? -1 : filled; uniforms.thin.value = thin;
    if (p.key === key) return;
    p.key = key;
    const { pos, glow, index, at } = make();
    mesh.geometry.dispose();
    mesh.geometry = new T.BufferGeometry();
    mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    mesh.geometry.setAttribute('glow', new T.Float32BufferAttribute(glow, 1));
    mesh.geometry.setAttribute('at', new T.Float32BufferAttribute(at, 4));
    mesh.geometry.setIndex(index);
  }

  /** Footprint { x, z, w, d } in mm, rot in 1/4096 turn. @param {'ok'|'bad'|''|number} tone number: a colour of its own @param {number} [filled] 0 … 1, share of it that is bright */
  rect(name, { x, z, w, d, rot = 0 }, tone, door = false, filled = -1) {
    this.draw(name, `${x} ${z} ${w} ${d} ${rot} ${door}`, tone, () => rectShape(x / 1000, z / 1000, w / 1000, d / 1000, (rot * TAU) / 4096, this.ground, door), 1, filled);
  }
  /** Many footprints in one mesh. @param {{ x: number, z: number, w: number, d: number, rot?: number }[]} list */
  rects(name, list, tone, strength = 0.8) {
    if (!list.length) { this.hide(name); return; }
    this.draw(name, list.map((b) => `${b.x} ${b.z} ${b.w} ${b.d} ${b.rot}`).join('|'), tone, () => {
      const all = { pos: [], glow: [], index: [], at: [] };
      for (const { x, z, w, d, rot = 0 } of list) {
        const s = rectShape(x / 1000, z / 1000, w / 1000, d / 1000, (rot * TAU) / 4096, this.ground, false), from = all.glow.length;
        for (const v of s.pos) all.pos.push(v);
        for (const v of s.glow) all.glow.push(v);
        for (const v of s.at) all.at.push(v);
        for (const i of s.index) all.index.push(i + from);
      }
      return all;
    }, strength);
  }
  /** A plus or a minus over houses. @param {{ x: number, z: number, h: number, good: boolean }[]} list places in mm, h: height above the ground in m */
  signs(name, list, pixels = 1) {
    if (!list.length) { this.hide(name); return; }
    let p = this.parts.get(name);
    if (!p) {
      const material = new T.ShaderMaterial({ vertexShader: signVertex, fragmentShader: signFragment, transparent: true, depthTest: false, depthWrite: false, uniforms: { size: { value: SIGN }, up: { value: new T.Color(OK) }, down: { value: new T.Color(WORSE) } } });
      this.parts.set(name, p = { mesh: new T.Points(new T.BufferGeometry(), material), key: '' });
      p.mesh.frustumCulled = false; p.mesh.renderOrder = 6; this.scene?.add(p.mesh);
    }
    p.mesh.visible = true; p.mesh.material.uniforms.size.value = SIGN * pixels;
    const key = list.map((b) => `${b.x} ${b.z} ${b.good}`).join('|');
    if (p.key === key) return;
    p.key = key; p.mesh.geometry.dispose(); p.mesh.geometry = new T.BufferGeometry();
    p.mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(list.flatMap((b) => [b.x / 1000, this.ground(b.x / 1000, b.z / 1000) + b.h, b.z / 1000]), 3));
    p.mesh.geometry.setAttribute('good', new T.Float32BufferAttribute(list.map((b) => (b.good ? 1 : 0)), 1));
  }
  /** Circle, all in mm. @param {number} [thin] fine pale and dark lines on the curtain: 1 at its foot, nothing is decided yet; 2 also above, it will be done */
  ring(name, x, z, r, tone, strength = 0.7, thin = 0) { this.draw(name, `${x} ${z} ${r}`, tone, () => ringShape(x / 1000, z / 1000, r / 1000, this.ground), strength, -1, thin); }
  hide(name) { const p = this.parts.get(name); if (p) p.mesh.visible = false; }
  dispose() { for (const { mesh } of this.parts.values()) { this.scene?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } this.parts.clear(); }
}
