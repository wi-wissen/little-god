// Fixed actors, light and face poses. Let the normal game choose and load
// the meshes, then take unscaled strips from the 3840 × 2160 projection.
import * as T from 'three';
import { CameraRig } from '../../../src/game/CameraRig.js';
import { createPeople } from '../../../src/render/views/people.js';
import { pickQuality } from '../../../src/render/quality.js';
import { Sim } from '../../../src/sim/sim.js';
import { addPerson, addTown } from '../../../src/sim/town.js';
import { YEAR } from '../../../src/sim/data/people.js';
import { DAY } from '../../../src/sim/fixed.js';

export async function setup() {
  const quality = pickQuality(new URLSearchParams('quality=high'));
  const renderer = new T.WebGLRenderer({ antialias: quality.antialias, preserveDrawingBuffer: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 16 / 9, 0.5, 2500);
  const sim = new Sim({ land: 'empty' }),
    town = addTown(sim, { god: 0, x: 256000, z: 256000 });
  const rig = new CameraRig(
    camera,
    () => sim.terrain,
    () => sim,
  );
  renderer.setClearColor(0xb8c3a8, 1);
  const sun = new T.DirectionalLight(0xffedd7, 2.1);
  sun.position.set(-4, 7, 4);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbbb, 1.8));
  const group = ['nuri', 'hromm'].map((named, i) =>
    Object.assign(addPerson(sim, town, 256000 + (2 * i - 1) * 680, 256000, { days: ([32, 40][i] * YEAR) / DAY, sex: i === 0 ? 1 : 0 }), {
      named,
      rot: 0,
      anim: 'stand',
    }),
  );
  const world = {};
  const view = createPeople({
    scene,
    camera,
    renderer,
    quality,
    sim,
    world,
    align: { at: () => 1 },
    hand: { x: 0, y: 90, z: 0, visible: false, holding: 0 },
  });
  const { near, far } = view.stats;
  view.stats.badges.add = () => {};
  near.stage.names = [];
  await far.ready;
  const y = sim.terrain.heightAt(256000, 256000) / 1000;
  let time = 0;
  function tick() {
    rig.update();
    time += 0.05;
    view.update({
      dt: 0.05,
      time,
      alpha: 1,
      sim,
      pos: (id) => {
        const p = sim.get(id);
        return p && { x: p.x / 1000, y, z: p.z / 1000 };
      },
    });
  }
  return async (d) => {
    const close = d <= 2,
      middle = d === 6,
      detail = close || middle;
    const shots = [],
      counts = [];
    for (const i of detail ? [0, 1] : [0]) {
      const target = detail ? group[i].x / 1000 : 256;
      rig.lookAt(target, 256, { dist: 8, instant: true });
      rig.zoomNow(d / 8, 0, 0);
      rig.x = target;
      rig.z = 256;
      rig.dist = d;
      rig.y = rig.base(target, 256);
      const n = () => near.stats.known.get(group[i].id);
      const level = close ? 0 : 1;
      const ready = () =>
        far.stats.faces &&
        (detail
          ? n()?.change.to === level && n().change.k === 1 && n().thing?.levels[level]?.ready
          : far.pools[0].count === 2 && far.stats.clothes !== false);
      for (let j = 0; j < 20; j++) tick();
      for (let j = 0; j < 1600 && (!ready() || near.stats.steps.jobs.length); j++) {
        await new Promise((r) => setTimeout(r, 12));
        tick();
      }
      for (let j = 0; j < 24; j++) tick();
      if (!ready() || near.stats.figures.stats.failed.size)
        throw Error('Load failed ' + [d, i, n()?.gap, n()?.change?.to, far.pools[0]?.count, ...near.stats.figures.stats.failed]);
      if (detail) {
        const { human: h, holder } = n().thing.levels[level];
        const saved = holder.position.clone(),
          size = holder.scale.clone();
        holder.position.set(0, 0, 0);
        holder.scale.setScalar(1);
        holder.updateMatrixWorld(true);
        h.pose(0, {
          face: i ? { ah: 0.5, smile: 0.38 } : { grin: 0.86, ah: 0.12, lid: 0.9 },
          look: new T.Vector3(i ? -0.31 : 0.34, h.height * 0.91, 3),
        });
        holder.position.copy(saved);
        holder.scale.copy(size);
        counts.push([n().who.person, h.triangles]);
      } else counts.push(['far', far.pools[0].count * 1000]);
      const [w, height, top] = close
        ? [902, 864, i ? 472 : 503]
        : middle
          ? [i ? 730 : 548, 1024, 315]
          : d === 20
            ? [526, 420, 782]
            : [526, 320, 915];
      renderer.setSize(w, height);
      camera.setViewOffset(3840, 2160, 1920 - w / 2, top, w, height);
      renderer.render(scene, camera);
      shots.push(renderer.domElement.toDataURL());
      camera.clearViewOffset();
    }
    return { shots, counts };
  };
}
