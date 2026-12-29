// Arrows in the air: one draw call. They start with an event of the simulation and only show what it has already decided.

import * as T from 'three';

const MOST = 320, PACE = 42, WOOD = new T.Color('#8a6238'), GLOW = new T.Color('#ffb24a');
const m4 = new T.Matrix4(), q = new T.Quaternion(), dir = new T.Vector3(), at = new T.Vector3(), size = new T.Vector3(), AHEAD = new T.Vector3(0, 0, 1);

/** Shaft with head and feathers, 1 m along z, middle at the origin */
function shape() {
  const P = [], C = [], tri = (c, ...p) => { P.push(...p); for (let i = 0; i < 3; i++) C.push(...c); }, w = 0.016;
  for (let i = 0; i < 3; i++) { // three sides
    const a = (i * Math.PI * 2) / 3, b = a + (Math.PI * 2) / 3, A = [Math.sin(a) * w, Math.cos(a) * w], B = [Math.sin(b) * w, Math.cos(b) * w];
    tri([1, 1, 1], ...A, -0.5, ...B, -0.5, ...B, 0.42); tri([1, 1, 1], ...A, -0.5, ...B, 0.42, ...A, 0.42);
    tri([1.5, 1.6, 1.8], A[0] * 2.4, A[1] * 2.4, 0.4, B[0] * 2.4, B[1] * 2.4, 0.4, 0, 0, 0.56);
    const f = 0.07; tri([1.9, 1.75, 1.6], 0, 0, -0.24, 0, 0, -0.5, Math.sin(a) * f, Math.cos(a) * f, -0.5);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
}

export function createVolley(parent) {
  const mesh = new T.InstancedMesh(shape(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), MOST), list = [];
  mesh.setColorAt(0, WOOD); mesh.frustumCulled = false; mesh.visible = false; mesh.count = 0;
  parent.add(mesh);
  return {
    mesh, list,
    /** From … to in metres */
    shoot(x, y, z, tx, ty, tz, fire) {
      const way = Math.hypot(tx - x, tz - z);
      list.push({ x, y, z, dx: tx - x, dy: ty - y, dz: tz - z, up: Math.min(9, way * 0.13), t: 0, len: Math.min(1.1, Math.max(0.22, way / PACE)), fire, spark: 0 });
      if (list.length > MOST) list.shift();
    },
    /** @param {(x: number, y: number, z: number, burning: boolean) => void} landed @param {(x: number, y: number, z: number) => void} spark */
    update(dt, eye, landed, spark) {
      let n = 0, k = 0;
      for (const a of list) {
        a.t += dt / a.len;
        if (a.t >= 1) { landed(a.x + a.dx, a.y + a.dy, a.z + a.dz, a.fire); continue; }
        list[k++] = a;
        const { t } = a, y = a.y + a.dy * t + 4 * a.up * t * (1 - t);
        at.set(a.x + a.dx * t, y, a.z + a.dz * t); dir.set(a.dx, a.dy + 4 * a.up * (1 - 2 * t), a.dz).normalize();
        const s = Math.min(3.5, Math.max(1.1, at.distanceTo(eye) / 34));
        mesh.setMatrixAt(n, m4.compose(at, q.setFromUnitVectors(AHEAD, dir), size.set(s, s, 1.1 * Math.sqrt(s)))); mesh.setColorAt(n++, a.fire ? GLOW : WOOD);
        if (a.fire && (a.spark += dt) > 0.05) { a.spark = 0; spark(at.x, at.y, at.z); }
      }
      list.length = k;
      mesh.count = n; mesh.visible = n > 0;
      if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
    clear() { list.length = 0; },
    dispose() { parent.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); },
  };
}
