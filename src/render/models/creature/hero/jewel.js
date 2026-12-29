// Jewellery that grows with the creature and sits firmly: things on the surface of the mane or the skin, carried by one bone.
import * as T from 'three';

/** Five round petals with a heart, one metre across, facing +z. */
export function blossomShape(petal = '#f0a3b4', edge = '#fbe3e2', heart = '#e8b13c') {
  const p = [], c = [], ix = [], a = new T.Color(petal), b = new T.Color(edge), h = new T.Color(heart), add = (x, y, z, k) => { p.push(x, y, z); c.push(k.r, k.g, k.b); return p.length / 3 - 1; };
  for (let i = 0; i < 5; i++) { const t = i / 5 * 2 * Math.PI, u = [Math.sin(t), Math.cos(t)], v = [u[1], -u[0]], at = (r, s, z, k) => add(u[0] * r + v[0] * s, u[1] * r + v[1] * s, z, k), r0 = at(0.04, 0, 0, a), l = [at(0.26, 0.2, 0.09, a), at(0.44, 0.17, 0.13, b), at(0.5, 0, 0.1, b), at(0.44, -0.17, 0.13, b), at(0.26, -0.2, 0.09, a)], m = at(0.3, 0, 0.03, a); ix.push(r0, m, l[0], l[0], m, l[1], l[1], m, l[2], l[2], m, l[3], l[3], m, l[4], l[4], m, r0); }
  const top = add(0, 0, 0.13, h), ring = Array.from({ length: 7 }, (_, i) => add(Math.sin(i / 7 * 6.2832) * 0.11, Math.cos(i / 7 * 6.2832) * 0.11, 0.05, h)); ring.forEach((x, i) => ix.push(top, ring[(i + 1) % 7], x));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/**
 * Blossoms of a good creature. places: { at: bone they sit beside, off: from there, look: direction they face, turn, size }; off in shares of the way from the head to that bone.
 * @param {{ bones: any, rig: any }} o @param {{ places: any[], bone?: string, size: (growth: number) => number, colours?: string[] }} how
 */
export function blossoms({ bones, rig }, { places, bone = 'head', size, colours }) {
  const mesh = new T.InstancedMesh(blossomShape(...(colours ?? [])), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide }), places.length), v = new T.Vector3(), n = new T.Vector3(), z = new T.Vector3(0, 0, 1), q = new T.Quaternion(), r = new T.Quaternion(), s = new T.Vector3(), m = new T.Matrix4(); let good = 1, big = 1; mesh.name = 'blossoms'; mesh.castShadow = true; mesh.frustumCulled = false; bones[bone].add(mesh);
  const put = () => { places.forEach((p, k) => { const a = rig.rest[p.at], far = a.distanceTo(rig.rest[bone]); q.setFromUnitVectors(z, n.set(...p.look).normalize()).multiply(r.setFromAxisAngle(z, p.turn ?? 0)); v.set(...p.off).multiplyScalar(far).add(a).sub(rig.rest[bone]); mesh.setMatrixAt(k, m.compose(v, q, s.setScalar(Math.max(1e-4, big * p.size * good)))); }); mesh.instanceMatrix.needsUpdate = true; mesh.visible = good > 0.02; };
  return { grow(g) { big = size(g); put(); }, align(a) { const t = Math.min(1, Math.max(0, (a - 0.55) / 0.35)); good = t * t * (3 - 2 * t); put(); }, detail(l) { mesh.visible = l < 3 && good > 0.02; } };
}
