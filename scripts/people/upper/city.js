// Fixed city, actual game camera and actor selection, one 4K colour pass.
// Freezing the simulation also removes changes in population while loading.
import * as T from 'three';
import { CameraRig } from '../../../src/game/CameraRig.js';
import { createPeople } from '../../../src/render/views/people.js';
import { pickQuality } from '../../../src/render/quality.js';
import { Sim } from '../../../src/sim/sim.js';
import { loadMachine } from '../../../src/sim/scripting/machine.js';
export async function setup() {
  await loadMachine();
  const sim = new Sim({ land: 'city', seed: 1 });
  for (let i = 0; i < 700; i++) sim.step();
  const people = [...sim.all('person')].filter((p) => !p.door);
  const number = (p) => people.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5000).length;
  const centre = people.sort((a, b) => number(b) - number(a) || a.id - b.id)[0];
  const x = centre.x / 1000,
    z = centre.z / 1000;
  const camera = new T.PerspectiveCamera(40, 16 / 9, 0.5, 2500),
    scene = new T.Scene(),
    quality = pickQuality(new URLSearchParams('quality=high'));
  const renderer = new T.WebGLRenderer({ antialias: quality.antialias });
  renderer.setSize(3840, 2160);
  scene.add(new T.HemisphereLight(0xfffaff, 0xffdbbb, 1.8), new T.DirectionalLight(0xffedd7, 2.1));
  const rig = new CameraRig(
    camera,
    () => sim.terrain,
    () => sim,
  );
  const view = createPeople({
    scene,
    camera,
    renderer,
    quality,
    sim,
    world: {},
    align: { at: () => 1 },
    hand: { x: 0, y: 90, z: 0, visible: false, holding: 0 },
  });
  const { near, far } = view.stats;
  view.stats.badges.add = () => {};
  near.stage.names = [];
  await far.ready;
  let time = 0;
  function tick() {
    rig.update();
    time += 0.05;
    view.update({
      sim,
      dt: 0.05,
      time,
      alpha: 1,
      pos: (id) => {
        const p = sim.get(id);
        return p && { x: p.x / 1000, y: sim.terrain.heightAt(p.x, p.z) / 1000, z: p.z / 1000 };
      },
    });
  }
  return async (d) => {
    rig.lookAt(x, z, { dist: 8, instant: true });
    rig.zoomNow(d / 8, 0, 0);
    rig.x = x;
    rig.z = z;
    rig.dist = d;
    rig.y = rig.base(x, z);
    for (let i = 0; i < 30; i++) tick();
    for (let i = 0; i < 2400 && (near.stats.steps.jobs.length || !far.stats.faces || far.stats.clothes === false); i++) {
      await new Promise((r) => setTimeout(r, 10));
      tick();
    }
    for (let i = 0; i < 30; i++) tick();
    if (near.stats.steps.jobs.length || near.stats.figures.stats.failed.size || !far.stats.faces || far.stats.clothes === false)
      throw Error('Missing models or textures');
    renderer.render(scene, camera);
    const { triangles, calls } = renderer.info.render;
    return {
      shots: [],
      counts: { x, z, near: near.stats.near, middle: near.stats.middle, far: far.pools.map((p) => p.count), triangles, calls },
    };
  };
}
