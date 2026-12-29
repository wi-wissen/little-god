import * as T from 'three';
import { doing } from '../../../src/render/models/folk/scene/doing.js';
export async function motion({ mode, renderer, thin, camera, near, group, rig, frame, sun, y }) {
  async function waitLevel(i, level) {
    const status = () => near.stats.known.get(group[i].id);
    const ready = () =>
      status()?.change.to === level && status()?.change.k === 1 && status()?.thing?.levels[level]?.ready && !near.stats.steps.jobs.length;
    for (let n = 0; n < 28; n++) frame(8);
    for (let n = 0; n < 1200 && !ready(); n++) {
      await new Promise((r) => setTimeout(r, 12));
      frame(8, 0.025);
    }
    for (let n = 0; n < 28; n++) frame(8);
    if (!ready()) throw Error('Missing ' + [i, level, status()?.change.to, status()?.change.k, status()?.gap]);
    return status();
  }
  rig.lookAt(256, 256, { dist: 8, instant: true });
  rig.zoomNow(0.25, 0, 0);
  rig.x = rig.z = 256;
  rig.dist = 2;
  rig.y = rig.base(256, 256);
  await waitLevel(1, 0);
  const cast = group.map((p) => near.stats.known.get(p.id));
  const figures = cast.map((n) => n.thing.levels.map((f) => f.human));
  const studio = new T.Scene();
  studio.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbbb, 1.8));
  renderer.setClearColor(0xb8c3a8, 1);
  const holders = figures.map((pair, i) =>
    pair.map((h, l) => {
      const holder = cast[i].thing.levels[l].holder;
      holder.position.set(256, y, 256);
      holder.scale.setScalar(cast[i].who.height / h.height);
      holder.quaternion.identity();
      holder.visible = false;
      cast[i].thing.levels[l].uniforms.uNear.value = 1;
      studio.add(holder);
      return holder;
    }),
  );
  // Person, distance, native pixel dimensions, horizontal bias, top, action.
  let rects = [
    [1, 2, 1070, 864, 188, 503, 'wave'],
    [2, 2, 734, 864, 0, 472, 'talk'],
    [0, 6, 400, 1024, 0, 315, 'walk'],
    [1, 6, 562, 1024, 0, 315, 'walk'],
    [2, 6, 842, 1024, 0, 315, 'walk'],
  ];
  const close = mode === 'detail';
  rects = rects.filter((row) => row[1] === (close ? 2 : 6));
  const output = document.createElement('canvas');
  output.width = 1804;
  output.height = close ? 864 : 1024;
  const ctx = output.getContext('2d', { alpha: false });
  const pose = (h, i, action, t) => {
    const p = doing(action, h, t + (action === 'walk' ? i * 0.26 : action === 'wave' ? 0.61 : 0), true);
    const z = p.pos?.[1] ?? 0;
    if (action === 'walk') p.look = new T.Vector3(0, h.height * 0.9, z + 5);
    else {
      p.look = new T.Vector3(0.84 * Math.sin(3.08 * t + i), h.height * 0.91, 2.4);
      if (action === 'talk') {
        delete p.mood;
        p.face = {
          smile: 0.28,
          ah: 0.56 * (0.5 - 0.5 * Math.cos(t * 9.24)),
          oh: 0.24 * (0.5 - 0.5 * Math.cos(t * 15.4)),
          blink: Math.exp(-((t - 0.85) ** 2) / 0.003),
        };
      }
    }
    // The IK solver takes targets in model space. Restore the stage transform afterwards.
    const holder = h.object.parent;
    const saved = holder.position.clone(),
      scale = holder.scale.clone();
    holder.position.set(0, 0, 0);
    holder.scale.setScalar(1);
    holder.updateMatrixWorld(true);
    h.pose(t + 2, p);
    holder.position.copy(saved);
    holder.scale.copy(scale);
    h.object.position.z -= z;
  };
  return async (t) => {
    const shots = {},
      metrics = [];
    for (const version of [0, 1]) {
      let left = 0;
      for (const [i, d, w, hh, dx, top, action] of rects) {
        const l = d === 2 ? version : 1,
          h = figures[i][l],
          holder = holders[i][l];
        rig.lookAt(256, 256, { dist: 8, instant: true });
        rig.zoomNow(d / 8, 0, 0);
        rig.x = rig.z = 256;
        rig.dist = d;
        rig.y = rig.base(256, 256);
        rig.update();
        holder.visible = true;
        if (!version || d === 2) pose(h, i, action, t);
        const backup = new Map();
        if (d === 6 && version)
          for (const mesh of h.meshes) {
            const g = mesh.geometry;
            if (backup.has(g) || !g.index) continue;
            const part = Object.keys(h.parts).find((k) => h.parts[k] === mesh) || 'eye';
            backup.set(g, g.index);
            g.setIndex(thin(g, part, cast[i].who.person, 'light'));
          }
        renderer.setSize(w, hh);
        camera.setViewOffset(3840, 2160, 1920 - w / 2 - dx, top, w, hh);
        renderer.render(studio, camera);
        ctx.drawImage(renderer.domElement, left, 0);
        left = (left + w) % 1804;
        metrics.push([renderer.info.render.triangles, h.triangles]);
        camera.clearViewOffset();
        for (const [g, index] of backup) g.setIndex(index);
        holder.visible = false;
      }
      shots[version] = output.toDataURL('image/webp', 0.97);
    }
    return { shots, metrics };
  };
}
