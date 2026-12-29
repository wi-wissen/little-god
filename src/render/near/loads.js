// What near people have in their hands. Loads (basket, firewood, sack): the origin lies between the palms. Tools: the origin lies in the
// fist, +y leads along the shaft on the side of the thumb, +z where the fingers point: there is the edge. Simple shapes, metres of an adult.

import * as T from 'three';
import { createLantern, placeLantern } from './lanterns.js';
import { PROPS, createProp, placeProp } from './props.js';

const plain = (color, side = T.FrontSide) => new T.MeshStandardMaterial({ color, roughness: 0.85, side });
/** Tools; what is not here is a load */
export const TOOLS = new Set(['hammer', 'axe', 'pick', 'sickle', 'sword', 'bow', 'arrow', 'bread', 'stool', 'jug', 'mug', 'cloth', 'net', 'fish', 'anvil', 'sparks']);
/** Weapons a person may bring in its own file (arms in cast.js); the arrow on the string is always from here */
const ARMS = new Set(['sword', 'bow']);
/** What has to be drawn for a pose. @param {{ kind: string }[] | undefined} things @param {boolean} arms the person has its own */
export const needed = (things, arms) => (things ?? []).filter((it) => !arms || !ARMS.has(it.kind));
/** @param {string} kind log, sack, bundle, basket or one of TOOLS @returns {T.Group} */
export function createLoad(kind) {
  if (TOOLS.has(kind)) return tool(kind);
  if (kind === 'lantern') return createLantern(); if (PROPS.has(kind)) return createProp(kind);
  const g = new T.Group(), add = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  if (kind === 'log') {
    const bark = plain('#6d4a30'), cut = plain('#c49a63'), rope = plain('#c9b183');
    [[0, 0, 0.052], [0.085, 0.01, 0.045], [-0.08, 0.005, 0.043], [0.045, 0.082, 0.046], [-0.042, 0.078, 0.042]].forEach(([z, y, r], i) => { const long = 0.44 + 0.05 * (i % 3), o = add(new T.CylinderGeometry(r, r * 1.06, long, 12, 1), /** @type {any} */ ([bark, cut, cut]), 0.015 * (i - 2), y - 0.05, z); o.rotation.z = Math.PI / 2; });
    for (const x of [-0.12, 0.12]) { const o = add(new T.TorusGeometry(0.118, 0.007, 6, 24), rope, x, -0.018, 0); o.rotation.y = Math.PI / 2; }
  } else if (kind === 'sack') {
    const r = [[0, -0.13], [0.09, -0.13], [0.135, -0.08], [0.14, 0], [0.11, 0.08], [0.045, 0.125], [0.04, 0.14], [0.065, 0.165], [0.05, 0.18], [0, 0.17]];
    add(new T.LatheGeometry(r.map(([x, y]) => new T.Vector2(x, y)), 28), plain('#8a7048')); add(new T.TorusGeometry(0.045, 0.008, 6, 20).rotateX(Math.PI / 2), plain('#6b4a2c'), 0, 0.13, 0);
  } else {
    const weave = plain('#a87b45', T.DoubleSide), wall = [[0, -0.1], [0.1, -0.1], [0.125, -0.03], [0.14, 0.05], [0.15, 0.06], [0.138, 0.062], [0.12, 0]];
    add(new T.LatheGeometry(wall.map(([x, y]) => new T.Vector2(x, y)), 32), weave);
    for (let i = 0; i < 4; i++) add(new T.TorusGeometry(0.107 + i * 0.0105, 0.007, 6, 32).rotateX(Math.PI / 2), weave, 0, -0.08 + i * 0.038, 0);
    const bread = plain('#c98a45'), apple = plain('#b8402c');
    for (const [x, z, a] of [[-0.03, -0.03, 0.4], [0.05, 0.035, 1.9]]) { const o = add(new T.SphereGeometry(0.06, 16, 10), bread, x, 0.045, z); o.scale.set(1.25, 0.7, 0.8); o.rotation.y = a; }
    add(new T.SphereGeometry(0.034, 14, 10), apple, -0.05, 0.055, 0.06); add(new T.SphereGeometry(0.032, 14, 10), apple, 0.045, 0.055, -0.065);
  }
  return g;
}

const FRONT = new T.Vector3(0, 0, 1), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4();
/** Put a tool into the hand of a pose (or on the ground). @param {T.Object3D} g from createLoad @param {{ kind: string, hand?: 'L' | 'R', draw?: number }} it from doing.js @param {any} o pose @param {any} p person */
export function placeTool(g, it, o, p) {
  const size = p.height / 1.68;
  if (it.kind === 'lantern') return placeLantern(g, /** @type {any} */ (it), o, p); if (PROPS.has(it.kind) && it.kind !== 'fan') return placeProp(g, it, o, p);
  if (it.kind === 'stool') { g.position.set(0, 0, p.joints.hips.at[2] - 0.01); g.quaternion.identity(); g.scale.set(size, o.stool ?? 0.38, size); return g; }
  if (it.kind === 'anvil' || it.kind === 'sparks') { const a = it.kind === 'anvil'; g.position.set(-0.02 * size, a ? 0 : it.tall, it.z); g.quaternion.identity(); g.scale.set(size, a ? it.tall : size, size); g.userData.draw?.(it.draw ?? 0); return g; }
  if (it.kind === 'cloth' || it.kind === 'net') { // stretched between both hands, hanging down
    const { L, R } = o.hands; Y.set(0, 1, 0); X.copy(L.p).sub(R.p); const wide = X.length(); X.normalize(); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X);
    g.position.copy(L.p).add(R.p).multiplyScalar(0.5); g.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); g.scale.set(wide * (it.wide ?? 1.12), size * (it.long ?? 1), size); return g;
  }
  const h = o.hands[it.hand]; Z.copy(h.f).normalize(); X.copy(h.n).addScaledVector(Z, -h.n.dot(Z)).normalize();
  if (it.hand === 'R') Y.crossVectors(Z, X); else Y.crossVectors(X, Z);
  g.position.copy(h.p); if (h.hold?.kind === 'lay') g.position.addScaledVector(X, h.hold.r); g.quaternion.setFromRotationMatrix(M.makeBasis(X.crossVectors(Y, Z), Y, Z)); g.scale.setScalar(Math.max(size, 0.8));
  g.userData.draw?.(it.draw ?? 0); return g;
}

/** Hands at a load instead of somewhere near it: they lie on its surface. Changes the pose. @param {any} o options of `carry` and `hold` @param {any} p person @param {string} kind basket, log, sack */
export function clasp(o, p, kind) {
  const g = p.height / 1.68, k = sizeOfLoad(p), c = o.grip, lay = (q, at, f, n, r) => ({ ...o.hands[q], p: X.set(...at).multiplyScalar(k).add(c).clone(), f: new T.Vector3(...f).normalize(), n: new T.Vector3(...n).normalize(), hold: { kind: 'lay', r: r * k } });
  const below = (deep) => lay('L', [0.02, -deep, 0], [-0.75, 0.05, 0.65], [0, 1, 0], 1);
  if (kind === 'log') for (const [s, q] of /** @type {const} */ ([['L', 1], ['R', -1]])) { o.hands[s] = lay(s, [q * 0.172, -0.098, 0.005], [-q * 0.25, 0.05, 1], [0, 1, -0.05], 0.16); o.hands[s].pole = new T.Vector3(q, -0.6, -0.5); }
  else if (kind === 'sack') { o.hands.L = below(0.13); o.hands.R = { ...o.hands.R, p: X.set(0, 0.137, 0).multiplyScalar(k).add(c).clone(), f: new T.Vector3(-0.2, 0, 0.98), n: new T.Vector3(0.98, 0, 0.2), hold: { r: 0.041 * k }, pole: new T.Vector3(-1, -0.35, -0.5) }; }
  else { o.hands.L = below(0.1); o.hands.R = lay('R', [-0.131, -0.035, -0.01 * g], [0.12, 0.2, 1], [0.95, -0.28, 0.05], 0.13); }
  return o;
}
/** Loads are smaller in the arms of children. */
export const sizeOfLoad = (p) => Math.min(1, 0.4 + 0.6 * p.height / 1.68);

function tool(kind) {
  const g = new T.Group(), wood = plain('#8a6440'), iron = new T.MeshStandardMaterial({ color: '#8d9299', roughness: 0.42, metalness: 0.75, side: T.DoubleSide }), add = (geo, m, x = 0, y = 0, z = 0, to = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const shaft = (from, to, r = 0.013) => add(new T.CylinderGeometry(r, r * 1.12, to - from, 10), wood, 0, (from + to) / 2);
  /** Flat blade in the plane of shaft and edge, thicker in the middle */
  const blade = (points, thick) => { const sh = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y))), b = new T.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.5, bevelSize: thick * 0.5, bevelSegments: 1, curveSegments: 6 }); b.translate(0, 0, -thick / 2).rotateY(-Math.PI / 2); return b; };
  if (kind === 'hammer') { shaft(-0.07, 0.27); add(new T.BoxGeometry(0.048, 0.05, 0.12), iron, 0, 0.25, 0.01); add(new T.CylinderGeometry(0.029, 0.029, 0.03, 14).rotateX(Math.PI / 2), iron, 0, 0.25, 0.075); }
  else if (kind === 'axe') { shaft(-0.36, 0.4, 0.014); add(new T.BoxGeometry(0.036, 0.075, 0.06), iron, 0, 0.35, 0); add(blade([[0.02, 0.315], [0.09, 0.3], [0.165, 0.265], [0.178, 0.35], [0.165, 0.425], [0.09, 0.39], [0.02, 0.385]], 0.008), iron); }
  else if (kind === 'pick') { shaft(-0.36, 0.42, 0.015); add(new T.CylinderGeometry(0.03, 0.03, 0.06, 12), iron, 0, 0.39); const c = new T.QuadraticBezierCurve3(new T.Vector3(0, 0.3, -0.27), new T.Vector3(0, 0.48, 0), new T.Vector3(0, 0.3, 0.27)), t = new T.TubeGeometry(c, 20, 0.017, 8), a = t.attributes.position; for (let i = 0; i < a.count; i++) { const k = i % 9 < 9 ? Math.floor(i / 9) / 20 : 0, m = c.getPoint(k), w = 0.15 + 0.85 * Math.sin(Math.PI * Math.min(1, Math.max(0, k))) ** 0.6; a.setXYZ(i, m.x + (a.getX(i) - m.x) * w, m.y + (a.getY(i) - m.y) * w, m.z + (a.getZ(i) - m.z) * w); } t.computeVertexNormals(); add(t, iron); }
  else if (kind === 'sickle') { shaft(-0.06, 0.09, 0.015); const out = [], back = []; for (let i = 0; i <= 14; i++) { const a = -0.25 + (i / 14) * 3.5, w = 0.03 * Math.sin(Math.min(1, 1.15 - i / 14) * 1.5) + 0.002; out.push([0.115 - Math.cos(a) * 0.13, 0.13 + Math.sin(a) * 0.15]); back.unshift([0.115 - Math.cos(a) * (0.13 - w), 0.13 + Math.sin(a) * (0.15 - w)]); } add(blade([...out, ...back], 0.004), iron); }
  else if (kind === 'sword') { shaft(-0.07, 0.06, 0.014); add(new T.SphereGeometry(0.02, 12, 8), iron, 0, -0.085); add(new T.BoxGeometry(0.02, 0.02, 0.17), iron, 0, 0.068); add(blade([[-0.022, 0.07], [0.022, 0.07], [0.019, 0.7], [0, 0.78], [-0.019, 0.7]], 0.005), iron); }
  else if (kind === 'bow') {
    const c = new T.CatmullRomCurve3([[0.15, -0.62], [0.09, -0.5], [0.012, -0.22], [0, 0], [0.012, 0.22], [0.09, 0.5], [0.15, 0.62]].map(([x, y]) => new T.Vector3(x, y, 0))); add(new T.TubeGeometry(c, 40, 0.0115, 8), wood); add(new T.CylinderGeometry(0.0155, 0.0155, 0.11, 12), plain('#4f3524'));
    const cord = plain('#e6dcc0'), halves = [-1, 1].map((q) => add(new T.CylinderGeometry(0.0022, 0.0022, 1, 5), cord));
    g.userData.draw = (k) => halves.forEach((o, i) => { const y = (i ? 1 : -1) * 0.62, x = 0.15 + 0.45 * k; o.position.set((0.15 + x) / 2, y / 2, 0); o.scale.y = Math.hypot(x - 0.15, y); o.rotation.z = Math.atan2(0.15 - x, y) * -1; });
  } else if (kind === 'arrow') { const a = new T.Group(); g.add(a); add(new T.CylinderGeometry(0.004, 0.004, 0.72, 6).rotateZ(Math.PI / 2), wood, -0.36, 0.012, 0, a); add(new T.ConeGeometry(0.011, 0.045, 6).rotateZ(Math.PI / 2), iron, -0.74, 0.012, 0, a); for (const r of [0, 2.1, 4.2]) { const f = add(new T.PlaneGeometry(0.09, 0.022).translate(-0.07, 0.013, 0).rotateX(r), plain('#d8d0c0', T.DoubleSide), 0, 0.012, 0, a); f.castShadow = false; } g.userData.draw = (k) => { a.position.x = 0.15 + 0.45 * k; }; }
  else if (kind === 'jug' || kind === 'mug') { // the handle lies in the fist, the vessel stands beside it; the cup itself is held
    const jug = kind === 'jug', clay = plain(jug ? '#3f7a8c' : '#a8603a', T.DoubleSide), r = jug ? [[0, -0.1], [0.06, -0.1], [0.085, -0.03], [0.075, 0.04], [0.042, 0.09], [0.05, 0.125], [0.044, 0.125], [0.036, 0.09], [0.06, 0.02], [0, -0.08]] : [[0, -0.05], [0.036, -0.05], [0.043, -0.02], [0.041, 0.045], [0.044, 0.058], [0.039, 0.058], [0.036, -0.02], [0, -0.035]];
    clay.roughness = 0.4; add(new T.LatheGeometry(r.map(([x, y]) => new T.Vector2(x, y)), 28), clay, 0, jug ? -0.03 : 0, jug ? 0.128 : 0); if (jug) add(new T.TorusGeometry(0.05, 0.009, 8, 18).rotateY(Math.PI / 2).scale(1, 1.12, 1), clay, 0, 0, 0.05);
  } else if (kind === 'cloth') {
    const b = new T.PlaneGeometry(1, 0.62, 28, 12).translate(0, -0.3, 0), a = b.attributes.position, fall = (x, low) => 0.022 * Math.sin(x * 22) * low + 0.01 * Math.sin(x * 9 + 1);
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setXYZ(i, x, y - 0.03 * (1 - 4 * x * x), fall(x, -y / 0.6)); } b.computeVertexNormals(); add(b, plain('#a8455a', T.DoubleSide));
    const gold = plain('#e3b04b', T.DoubleSide); for (const y of [-0.5, -0.54]) for (const q of [0.003, -0.003]) { const t = new T.PlaneGeometry(1, 0.014, 28, 1).translate(0, y, 0), c = t.attributes.position; for (let i = 0; i < c.count; i++) { const x = c.getX(i); c.setZ(i, q + fall(x, -y / 0.6)); c.setY(i, c.getY(i) - 0.03 * (1 - 4 * x * x)); } t.computeVertexNormals(); add(t, gold); }
  } else if (kind === 'net') { // diamonds
    const points = [], at = (i, j) => new T.Vector3(i / 14 - 0.5, -0.42 * (j / 8) - 0.05 * Math.sin((i / 14) * Math.PI), (0.06 * Math.sin(i * 1.3 + j) + 0.1) * (j / 8));
    for (let j = 0; j < 8; j++) for (let i = j % 2; i <= 14; i += 2) for (const q of [-1, 1]) if (i + q >= 0 && i + q <= 14) points.push(at(i, j), at(i + q, j + 1));
    for (let i = 0; i < 14; i++) points.push(at(i, 0), at(i + 1, 0));
    // Flat cords, thick enough to be seen, and a cork at every fourth knot of the edge
    const place = [], index = [], way = new T.Vector3(), side = new T.Vector3(); for (let i = 0; i < points.length; i += 2) { const a = points[i], b = points[i + 1], top = i >= points.length - 28; way.copy(b).sub(a); side.set(-way.y, way.x, 0).setLength(top ? 0.0055 : 0.0032); const n = place.length / 3; for (const [p, q] of [[a, 1], [a, -1], [b, 1], [b, -1]]) place.push(p.x + side.x * q, p.y + side.y * q, p.z + (top ? 0.002 : 0)); index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }
    const cords = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(place, 3)); cords.setIndex(index); cords.computeVertexNormals(); add(cords, plain('#c9b88c', T.DoubleSide)); for (let i = 1; i < 14; i += 4) add(new T.SphereGeometry(0.02, 12, 8), plain('#b9854e'), i / 14 - 0.5, at(i, 0).y, 0).scale.set(1.6, 0.8, 0.8);
  } else if (kind === 'fish') {
    const skin = plain('#8fa3ad', T.DoubleSide); skin.roughness = 0.35; add(new T.SphereGeometry(0.1, 20, 12), skin, 0, 0.03, 0).scale.set(1.25, 0.42, 0.24); add(new T.ConeGeometry(0.05, 0.075, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.2), skin, 0.145, 0.03, 0); add(new T.ConeGeometry(0.03, 0.05, 4).scale(1.3, 1, 0.15), skin, -0.01, 0.075, 0);
    for (const z of [0.021, -0.021]) add(new T.SphereGeometry(0.007, 8, 6), plain('#16181a'), -0.092, 0.038, z);
  } else if (kind === 'sparks') { // draw: share of a second since the blow
    const glow = plain('#ffd08a'); glow.emissive.set('#ff9a30'); glow.emissiveIntensity = 3; const way = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, v = 0.7 + 0.5 * ((i * 0.618) % 1); return [Math.cos(a) * v, 1 + 0.9 * ((i * 0.38) % 1), Math.sin(a) * v]; }), all = way.map(() => add(new T.BoxGeometry(0.005, 0.005, 0.028), glow));
    const to = new T.Vector3(); g.userData.draw = (k) => all.forEach((o, i) => { const t = k, [x, y, z] = way[i]; o.visible = t < 0.42 + 0.02 * (i % 6); o.castShadow = false; if (!o.visible) return; o.position.set(x * t, y * t - 4.9 * t * t, z * t); o.quaternion.setFromUnitVectors(FRONT, to.set(x, y - 9.8 * t, z).normalize()); o.scale.setScalar(1 - t * 1.6); });
  } else if (kind === 'anvil') { // stump and iron, one metre high; its owner makes it fit
    add(new T.CylinderGeometry(0.17, 0.2, 0.78, 18), wood, 0, 0.39); const box = (w, h, d, x, y) => add(new T.BoxGeometry(w, h, d), iron, x, y); box(0.26, 0.05, 0.16, 0, 0.805); box(0.14, 0.09, 0.09, 0, 0.87); box(0.32, 0.075, 0.13, 0.02, 0.9625); add(new T.ConeGeometry(0.055, 0.17, 14).rotateZ(Math.PI / 2), iron, -0.225, 0.965);
    const hot = plain('#ff8a2a'); hot.emissive.set('#ff5a10'); hot.emissiveIntensity = 1.6; add(new T.BoxGeometry(0.2, 0.018, 0.03), hot, 0.03, 1.008);
  }
  else if (kind === 'bread') { const b = add(new T.SphereGeometry(0.058, 20, 12), plain('#c08a4a')); b.scale.set(0.8, 1.25, 0.72); }
  else { add(new T.CylinderGeometry(0.17, 0.165, 0.1, 24), wood, 0, 0.95); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, l = add(new T.CylinderGeometry(0.02, 0.016, 0.94, 8), wood, Math.cos(a) * 0.12, 0.46, Math.sin(a) * 0.12); l.rotation.set(Math.sin(a) * 0.06, 0, -Math.cos(a) * 0.06); } }
  return g;
}
