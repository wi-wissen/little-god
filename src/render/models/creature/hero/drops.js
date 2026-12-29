// Water that drips from the locks while the fur is wet: it swells at a tip, lets go and falls to the ground.
import * as T from 'three';

const G = 9.8, m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), clamp = (x) => Math.min(1, Math.max(0, x));
/** @param {{ hair: T.SkinnedMesh, per: number, locks: number, bones: T.Bone[], body: T.Object3D, count?: number, thread?: number, big?: number }} o per: points of a lock, the last ones are its tip; thread: every second one is drawn out to a thread, so many times as long; tip(n, o): places of a species without locks, in the world */
export function createDrops({ hair, per, locks, bones, body, count = 26, thread = 0, big = 1, tip: own }) {
  const g = new T.SphereGeometry(1, 6, 5), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) { const y = pos.getY(i); pos.setXYZ(i, pos.getX(i) * (1 - y * 0.8), y * 1.9, pos.getZ(i) * (1 - y * 0.8)); } g.computeVertexNormals();
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: '#dfe8ea', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.62 }), count), at = hair?.geometry.attributes; mesh.name = 'drops'; mesh.frustumCulled = false; mesh.visible = false; body.add(mesh);
  const drops = Array.from({ length: count }, (_, i) => ({ t: -(i * 0.618 % 1) * 2.6, n: i * 7 + 3, x: 0, y: 0, z: 0 })); let round = 0;
  /** Tip of lock n in metres of the figure, by the bone that leads it */
  function tip(n, o) { if (own) return own(n, o).applyMatrix4(m.copy(body.matrixWorld).invert()); const v = (n % locks) * per + per - 1, b = bones[at.skinIndex.getX(v)]; o.fromBufferAttribute(at.position, v); return o.applyMatrix4(m.multiplyMatrices(b.matrixWorld, hair.skeleton.boneInverses[at.skinIndex.getX(v)])).applyMatrix4(m.copy(body.matrixWorld).invert()); }
  return { mesh, update(dt, wet, size, shown) {
    const on = shown && wet > 0.35; mesh.visible = on; if (!on) return; const r = big * size * 0.0042 * (0.7 + 0.3 * wet), rate = 0.35 + 0.65 * wet;
    drops.forEach((d, i) => { d.t += dt * (d.t < 0 ? rate : 1); let k = 0; if (d.t < 0) { if (d.t > -0.9) { tip(d.n, p); p.y = Math.max(p.y, 0.02); d.x = p.x; d.y = p.y; d.z = p.z; k = clamp(1 + d.t / 0.9); } } else { p.set(d.x, d.y - G * 0.5 * d.t * d.t, d.z); k = 1; if (p.y < 0.02 || d.t > 3) { d.t = -1.1 - ((round = (round * 5 + 3) % 16) / 16) * 1.8; d.n += 11; k = 0; } } mesh.setMatrixAt(i, m.compose(p, q, thread && i % 2 ? s.set(r * k * 0.42, r * k * thread * (0.6 + 0.4 * (i % 5) / 4), r * k * 0.42) : s.setScalar(r * k))); }); mesh.instanceMatrix.needsUpdate = true;
  }, dispose() { mesh.dispose(); } };
}
