// A watering can of copper, only for the head of the article on raising the creature. 1 high, the middle of its handle in the origin, the spout to +x.
import * as T from 'three';

export function wateringCan() {
  const copper = new T.MeshStandardMaterial({ color: '#c8713c', roughness: 0.34, metalness: 0.55, side: T.DoubleSide }), brass = new T.MeshStandardMaterial({ color: '#dba94a', roughness: 0.3, metalness: 0.6, side: T.DoubleSide }), g = new T.Group();
  const add = (geometry, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geometry, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, tube = (pts, r, m) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 28, r, 10), m);
  const belly = [[0, -1], [0.33, -1], [0.36, -0.97], [0.37, -0.8], [0.35, -0.55], [0.29, -0.38], [0.26, -0.34], [0.27, -0.31]];
  add(new T.LatheGeometry(belly.map(([x, y]) => new T.Vector2(x, y)), 40), copper); for (const [r, y] of [[0.372, -0.8], [0.268, -0.32], [0.352, -0.97]]) add(new T.TorusGeometry(r, 0.014, 8, 40).rotateX(Math.PI / 2), brass, 0, y);
  tube([[-0.24, -0.34, 0], [-0.2, -0.08, 0], [0, 0, 0], [0.2, -0.08, 0], [0.24, -0.34, 0]], 0.026, brass); tube([[-0.34, -0.5, 0], [-0.52, -0.52, 0], [-0.54, -0.74, 0], [-0.36, -0.84, 0]], 0.024, brass);
  tube([[0.33, -0.82, 0], [0.5, -0.74, 0], [0.62, -0.5, 0], [0.8, -0.3, 0]], 0.042, copper); const rose = add(new T.CylinderGeometry(0.12, 0.045, 0.13, 24), brass, 0.85, -0.25); rose.rotation.z = -0.85;
  return { object: g };
}
