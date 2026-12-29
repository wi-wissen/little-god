// Things of the scenes of the four peoples (villageActs.js), made of simple shapes. Unlike the tools of loads.js most say themselves where they
// are: `at`, in metres of the person's own space. createProp(kind) → group, placeProp(g, it, pose, person) after the pose is taken.

import * as T from 'three';
import { placeTool } from './loads.js';
import { createShawl } from './weather.js';
import { STACK, stoneOf, towerY } from './villageActs.js';

const { cos, max, min, PI, sin } = Math, TAU = 2 * PI, UP = new T.Vector3(0, 1, 0), A = new T.Vector3(), B = new T.Vector3(), M = new T.Matrix4();
export const PROPS = new Set(['loaves', 'wreath', 'ball', 'thread', 'skein', 'rope', 'kite', 'reel', 'fan', 'pots', 'tower', 'stone', 'shawl']);
const plain = (color, side = T.FrontSide) => new T.MeshStandardMaterial({ color, roughness: 0.85, side });
/** A bar of length 1 along +y from the origin, laid between two points */
const between = (o, a, b) => { A.set(...a); B.set(...b).sub(A); const l = B.length(); o.position.copy(A); o.quaternion.setFromUnitVectors(UP, B.divideScalar(l || 1)); o.scale.set(1, max(l, 1e-4), 1); };
const bar = (r, sides = 6) => new T.CylinderGeometry(r, r, 1, sides, 1).translate(0, 0.5, 0);
const STONES = ['#a99a86', '#8f8375', '#b7a78e', '#85796c', '#a5886a'];
const rock = (n) => { const { r, h } = stoneOf(n), b = new T.SphereGeometry(1, 14, 8), a = b.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + 0.07 * sin(x * 3 + n * 2) + 0.05 * sin(z * 4 + n); a.setXYZ(i, x * r * k, Math.sign(y) * Math.abs(y) ** 0.6 * h * 0.52, z * r * 0.85 * k); } b.computeVertexNormals(); return b; };

/** @param {string} kind one of PROPS @returns {T.Group} userData.set(it): the state of the moment */
export function createProp(kind) {
  if (kind === 'shawl') return createShawl();
  const g = new T.Group(), add = (geo, m, x = 0, y = 0, z = 0, to = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  if (kind === 'loaves') { const crust = plain('#c08a4a'), all = [0, 1, 2].map((i) => { const o = add(new T.SphereGeometry(0.054, 16, 10), crust); o.scale.set(1.15, 0.85, 1); o.rotation.y = i; return o; }); g.userData.set = (it) => all.forEach((o, i) => { o.position.set(...it.at[i]); o.rotation.x = it.at[i][1] * 5; }); }
  else if (kind === 'wreath') {
    const leaf = new T.SphereGeometry(1, 7, 5), greens = [plain('#5f7d3a'), plain('#7d944a')], bloom = [plain('#e8c45a'), plain('#f0e6d2'), plain('#c8553f')]; add(new T.TorusGeometry(0.1, 0.008, 6, 28).rotateX(PI / 2), plain('#5a4a2c'));
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, o = add(leaf, greens[i % 2], cos(a) * 0.104, i % 2 ? 0.009 : -0.005, sin(a) * 0.104); o.scale.set(0.011, 0.007, 0.03); o.rotation.set(i % 2 ? 0.5 : -0.35, -a + (i % 2 ? 0.45 : -0.45), 0); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; add(leaf, bloom[i % 3], cos(a) * 0.113, 0.012, sin(a) * 0.113).scale.setScalar(0.013); }
  } else if (kind === 'ball' || kind === 'skein') {
    const wool = plain('#b4543c'), light = plain('#c96b4e');
    if (kind === 'ball') { const turning = new T.Group(); g.add(turning); add(new T.SphereGeometry(0.046, 16, 12), wool, 0, 0, 0, turning); for (let i = 0; i < 7; i++) add(new T.TorusGeometry(0.0455, 0.0035, 5, 22), i % 2 ? wool : light, 0, 0, 0, turning).rotation.set(i * 0.9, i * 1.7, 0); g.userData.set = (it) => { turning.rotation.set(it.turn * 0.4, it.turn, 0); g.scale.setScalar(it.size); }; }
    // Between two hands: two sagging strands around them, one metre wide, made to fit by its owner
    else for (let i = 0; i < 8; i++) { const z = (i % 2 ? 1 : -1) * 0.03, low = 0.025 * (i >> 1), sag = 0.05 + low, c = new T.QuadraticBezierCurve3(new T.Vector3(-0.5, 0.012 - low * 0.35, z), new T.Vector3(0, -sag * 2 + 0.01, z * (1 + 0.3 * (i >> 1))), new T.Vector3(0.5, 0.012 - low * 0.35, z)); add(new T.TubeGeometry(c, 14, 0.0055, 5), i % 3 ? wool : light); }
  } else if (kind === 'thread') { const o = add(bar(0.0032, 4), plain('#d9c3a0')); o.castShadow = false; g.userData.set = (it) => between(o, it.from, it.to); }
  else if (kind === 'reel') { const wood = plain('#7a5533'); add(new T.CylinderGeometry(0.02, 0.02, 0.11, 10).rotateZ(PI / 2), plain('#d9c3a0')); for (const x of [-0.055, 0.055]) add(new T.CylinderGeometry(0.036, 0.036, 0.01, 14).rotateZ(PI / 2), wood, x); }
  else if (kind === 'rope') { // to the middle in one piece, behind the last hand it hangs down
    const hemp = plain('#bfa06a'), long = add(bar(0.018, 8), hemp), knot = add(new T.SphereGeometry(0.03, 12, 8), plain('#b03a2e')), tail = add(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [0.01, -0.09, -0.1], [0.03, -0.38, -0.14], [0.05, -0.88, -0.2], [0.18, -0.975, -0.34]].map((v) => new T.Vector3(...v))), 20, 0.018, 8), hemp);
    knot.scale.set(1, 1, 0.8); g.userData.set = (it) => { between(long, [0, it.y, it.from], [0, it.high, it.to]); tail.position.set(0, it.y, it.from); tail.scale.set(1, it.y, 1); knot.visible = it.knot > 0; knot.position.set(0, it.y + (it.high - it.y) * (it.knot - it.from) / (it.to - it.from), it.knot); };
  } else if (kind === 'kite') { // a swallow of paper: flat, tail of ribbons
    const shape = (l) => new T.ShapeGeometry(new T.Shape(l.map(([x, y]) => new T.Vector2(x, y)))), red = plain('#d9503f', T.DoubleSide), pale = plain('#f1e3c4', T.DoubleSide), blue = plain('#2f6f8f', T.DoubleSide), body = new T.Group(); g.add(body);
    add(shape([[0, 0.34], [0.09, 0.2], [0.52, 0.26], [0.4, 0.02], [0.1, 0.02], [0.07, -0.22], [0, -0.16], [-0.07, -0.22], [-0.1, 0.02], [-0.4, 0.02], [-0.52, 0.26], [-0.09, 0.2]]), red, 0, 0, 0, body); for (const z of [0.006, -0.006]) { add(shape([[0, 0.27], [0.05, 0.12], [0, -0.1], [-0.05, 0.12]]), pale, 0, 0, z, body); for (const q of [1, -1]) add(shape([[q * 0.16, 0.18], [q * 0.4, 0.2], [q * 0.33, 0.07], [q * 0.16, 0.07]]), pale, 0, 0, z, body); }
    const tails = [-1, 1].map((q) => add(new T.PlaneGeometry(0.035, 0.75, 1, 12).translate(0, -0.375, 0), q < 0 ? pale : blue, q * 0.06, -0.19, 0, body)), rest = tails.map((o) => o.geometry.attributes.position.array.slice());
    g.userData.set = (it) => { body.rotation.set(-0.45, 0, it.roll); tails.forEach((o, j) => { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = rest[j][i * 3 + 1]; a.setXYZ(i, rest[j][i * 3] + 0.09 * y * sin(y * 7 + it.time * 4 + j), y, 0.12 * y * sin(y * 6 + it.time * 5 + j * 2)); } a.needsUpdate = true; }); };
  } else if (kind === 'fan') { // origin in the fist, opens along +y, its face to where the fingers point
    const open = new T.Group(); open.rotation.y = PI / 2; g.add(open);
    const n = 9, half = 1.05, paper = new T.BufferGeometry(), pos = [], index = [], r = [0.07, 0.235], rib = plain('#5c3a24'); for (let i = 0; i <= n * 2; i++) { const a = -half + (i / (n * 2)) * half * 2; for (const k of r) pos.push((i % 2 ? 0.007 : -0.007) * (k / r[1]), cos(a) * k, sin(a) * k); if (i) { const v = i * 2; index.push(v - 2, v - 1, v, v, v - 1, v + 1); } }
    paper.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); paper.setIndex(index); paper.computeVertexNormals(); add(paper, plain('#d8574a', T.DoubleSide), 0, 0.02, 0, open);
    const edge = new T.TorusGeometry(r[1] - 0.012, 0.007, 4, 24, half * 2).rotateZ(PI / 2 - half).rotateY(PI / 2); add(edge, plain('#e8c45a'), 0, 0.02, 0, open); for (let i = 0; i <= n; i += 1) add(bar(0.0028, 4).scale(1, r[1], 1), rib, 0, 0.02, 0, open).rotation.x = -half + (i / n) * half * 2;
  } else if (kind === 'pots') { // upturned, of two sizes, a skin on each
    const clay = plain('#a8603a', T.DoubleSide), band = plain('#3b2a22'), skin = plain('#e2cfa8'); for (const [x, r] of [[0.135, 0.115], [-0.135, 0.13]]) { add(new T.LatheGeometry([[r * 0.62, 0], [r * 0.98, 0.1], [r * 1.12, 0.25], [r * 0.96, 0.42], [r, 0.49]].map(([a, y]) => new T.Vector2(a, y)), 26), clay, x); add(new T.CylinderGeometry(r, r, 0.012, 26), skin, x, 0.494); for (const y of [0.2, 0.44]) add(new T.TorusGeometry(y < 0.3 ? r * 1.1 : r * 0.985, 0.006, 5, 28).rotateX(PI / 2), band, x, y); }
  } else if (kind === 'stone') { const all = STONES.map((c, i) => add(rock(i), plain(c))); g.userData.set = (it) => all.forEach((o, i) => { o.visible = i === it.n; }); }
  else { // tower: `stones` of them stand; fall: seconds since it lost its balance, the block stays
    add(new T.CylinderGeometry(0.2, 0.23, STACK.top, 7), plain('#9c8b74'), 0, STACK.top / 2).rotation.y = 0.3;
    const all = STONES.map((c, i) => add(rock(i), plain(c))); g.userData.set = (it) => all.forEach((o, i) => {
      const { h } = stoneOf(i), y0 = towerY(i) + h / 2, a = 0.7 + i * 1.35, v = 0.25 + 0.17 * i, t = max(0, it.fall - 0.08 * (STACK.stones - 1 - i)), land = (0.2 + Math.sqrt(0.04 + 2 * 9.81 * (y0 - h / 2))) / 9.81, k = min(t, land), slide = 1 - Math.exp(-3 * max(0, t - land)); o.visible = i < it.stones;
      const way = i ? v * k + 0.1 * slide : 0; o.position.set(cos(a) * way * 1.1 + 0.008 * sin(i * 5), !i ? y0 : max(h / 2, y0 + 0.2 * k - 4.905 * k * k), sin(a) * way * 0.8); if (i && way > 0) { const d = Math.hypot(o.position.x, o.position.z); if (d < 0.24 && o.position.y < STACK.top) { o.position.x *= 0.24 / (d || 1); o.position.z *= 0.24 / (d || 1); } if (t >= land) { const e = max(d, 0.24 + stoneOf(i).r); o.position.x = cos(a) * e; o.position.z = sin(a) * e; } } o.rotation.set(0, i * 1.1 + (i ? 3 * way : 0), i ? 0.12 * sin(min(1, t * 3) * PI) : 0);
    });
  }
  return g;
}

/** The head as the pose has just turned it, in the space of the person */
function headOf(p) { M.identity(); const chain = []; for (let o = p.bones.head; o && o !== p.object; o = o.parent) chain.push(o); for (const o of chain.reverse()) { o.updateMatrix(); M.multiply(o.matrix); } return M; }
const BANDS = new WeakMap();
/** Where a wreath sits on this person: over the brow, outside of hair or bald skull, measured once. Metres from the joint of the head
 * @returns {{ at: number[], x: number, z: number }} middle and half widths */
export function bandOf(p) {
  let b = BANDS.get(p); if (b) return b;
  const J = p.joints.head.at, from = p.eyeY ?? J[1] + 0.05, y = p.height - (p.height - from) * 0.45, lo = [-0.06, -0.06], hi = [0.06, 0.06]; let first = true;
  for (const n of ['face', 'mane', 'tress', 'braid']) { const a = p.parts[n]?.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) if (Math.abs(a.getY(i) - y) < 0.013) { const v = [a.getX(i) - J[0], a.getZ(i) - J[2]]; if (first) { lo[0] = hi[0] = v[0]; lo[1] = hi[1] = v[1]; first = false; } for (const k of [0, 1]) { lo[k] = min(lo[k], v[k]); hi[k] = max(hi[k], v[k]); } } }
  b = { at: [(lo[0] + hi[0]) / 2, y - J[1], (lo[1] + hi[1]) / 2], x: (hi[0] - lo[0]) / 2, z: (hi[1] - lo[1]) / 2 }; BANDS.set(p, b); return b;
}
/** @param {T.Object3D} g from createProp @param {any} it from villageActs.js @param {any} o pose @param {any} p person */
export function placeProp(g, it, o, p) {
  const size = p.height / 1.68;
  if (it.kind === 'fan') return placeTool(g, it, o, p);
  g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1);
  if (it.kind === 'shawl') { g.userData.dress(p, it.colour, it.wet); g.userData.blow(it.wind, it.time); headOf(p).decompose(g.position, g.quaternion, g.scale); return g; }
  if (it.on === 'head') { const b = bandOf(p), k = 1 - (it.down ?? 1); headOf(p).decompose(g.position, g.quaternion, g.scale); g.position.add(A.set(b.at[0], b.at[1] + 0.07 * k, b.at[2] + 0.03 * k).applyQuaternion(g.quaternion)); g.rotateX(-0.12); g.scale.set(b.x / 0.1, 1.35, b.z / 0.1); }
  else if (it.kind === 'skein') { const { L, R } = o.hands; g.position.copy(L.p).add(R.p).multiplyScalar(0.5); A.copy(L.p).sub(R.p); const wide = A.length(); g.quaternion.setFromUnitVectors(B.set(1, 0, 0), A.normalize()); g.scale.set(wide * 1.12, size, size); g.position.y += 0.01; }
  else if (it.kind === 'tower') g.position.z = it.z;
  else if (it.at && !Array.isArray(it.at[0])) { g.position.set(...it.at); g.scale.setScalar(it.size ?? 1); }
  g.userData.set?.(it); return g;
}
