// Browser side of far-review.mjs. Use the same Three.js module and workers as the game.
import * as T from 'three';
import { createPeople } from '../../src/render/views/people.js';
import { pickQuality } from '../../src/render/quality.js';
import { Sim } from '../../src/sim/sim.js';
import { addPerson, addTown } from '../../src/sim/town.js';
import { YEAR } from '../../src/sim/data/people.js';
import { DAY } from '../../src/sim/fixed.js';

export async function review(tier, mode, people) {
  const village = mode === 'village';
  const quality = pickQuality(new URLSearchParams('quality=' + tier)),
    renderer = new T.WebGLRenderer({ antialias: quality.antialias, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 16 / 9, 0.2, 400),
    sim = new Sim({ land: 'empty' }),
    town = addTown(sim, { god: 0, x: 256000, z: 256000, people: village ? people : undefined });
  const width = village ? 1580 : mode === 'zoom' ? 520 : 720,
    height = village ? 720 : mode === 'zoom' ? 440 : 400;
  renderer.setSize(width, height);
  const crop = () => camera.setViewOffset(1920, 1080, (1920 - width) / 2, (1080 - height) / 2, width, height);
  scene.background = new T.Color('#667068');
  const sun = new T.DirectionalLight(0xffedd7, 2.1);
  sun.position.set(-4, 7, 4);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbbb, 1.8));
  const group = [],
    add = (x, z, rot, years = 78, sex = 1, role = { named: 'oda' }) => {
      const p = addPerson(sim, town, 256000 + x * 1000, 256000 + z * 1000, { days: (years * YEAR) / DAY, sex });
      Object.assign(p, { ...role, rot: Math.round(((mode === 'walk' ? 0 : rot) * 2048) / Math.PI), anim: 'stand' });
      group.push(p);
    };
  if (village) {
    // Same positions, ages, jobs and camera across peoples, using their normal in-game casting.
    add(-2.2, 0, 0.28, 32, 1, {});
    add(-1.1, 0, -0.5, 32, 0, { job: 'soldier' });
    add(0, 0, 0.14, 9, 0, {});
    add(1.1, 0, 0.58, 81, 1, {});
    add(2.2, 0, 0.04, 32, 0, {});
  } else {
    add(-1.25, 0, -0.65);
    add(0, 0, 0.14);
    add(1.25, 0, 2.65);
  }
  const align = { at: () => 1 },
    view = createPeople({
      scene,
      camera,
      renderer,
      quality,
      sim,
      world: {},
      align,
      hand: { x: 0, y: 90, z: 0, visible: false, holding: 0 },
    });
  // Omit the floating campaign markers. Only people contribute to renderer.info.
  const { near, far } = view.stats;
  view.stats.badges.add = () => {};
  near.stage.names = [];
  await far.ready;
  const y = sim.terrain.heightAt(256000, 256000) / 1000;
  let time = 0, travelled = 0;
  function frame(d, dt = 0.05) {
    const a = village ? 0.09 : 0.32;
    camera.position.set(256, y + 0.8 + d * Math.sin(a), 256 + travelled + d * Math.cos(a));
    camera.lookAt(256, y + 0.8, 256 + travelled);
    camera.updateMatrixWorld();
    time += dt;
    view.update({
      dt,
      time,
      alpha: 1,
      sim,
      pos: (id) => {
        const p = sim.get(id);
        return p && { x: p.x / 1000, y, z: p.z / 1000 + travelled };
      },
    });
  }
  return async (d, good, zoom = false) => {
    align.at = () => good;
    if (d === 60 && group.length === 3) {
      for (let i = 3; i < 20; i++) add(((i % 5) - 2) * 1.25, -2 * Math.floor(i / 5) - 2, 0);
      sim.tick++;
    }
    if (zoom) {
      sim.tick++;
      if (mode === 'walk') {
        travelled += 1.1 / 30;
        for (const p of group) p.anim = 'walk';
      }
      frame(d, 1 / 30);
    } else {
      for (let i = 0; i < 32; i++) frame(d);
      for (let i = 0; i < 500 && (near.stats.steps.jobs.length || !far.stats.faces || (d === 10 && near.stats.middle < group.length)); i++) {
        await new Promise((r) => setTimeout(r, 10));
        frame(d, 0.02);
      }
      for (let i = 0; i < 25; i++) frame(d);
    }
    // The projection matrix sets LOD. Crop only after the people view has selected it.
    if (!far.stats.faces || !far.stats.ready || (!zoom && d === 10 && near.stats.middle !== group.length))
      throw new Error('People or face atlas failed to load');
    crop();
    renderer.render(scene, camera);
    camera.clearViewOffset();
    return {
      data: renderer.domElement.toDataURL(),
      metrics: { tier, good, d, middle: near.stats.middle, ...far.stats, ...renderer.info.render },
    };
  };
}
