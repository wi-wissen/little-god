import * as russ from '/src/render/models/russFilm.js';
import * as flaum from '/src/render/models/flaumFilm.js';
import * as T from 'three';
import { createAdvisor } from '/src/render/models/advisors.js';
import { load } from '/src/render/models/folk/scene/pack.js';
import { STANCES, legsOf, posture } from '/src/render/near/advisorActs.js';
import { actor } from '/src/render/models/folk/scene/acting.js';
export async function setup(n) {
  const film = { flaum, russ }[n];
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 16 / 9, 0.05, 30);
  renderer.setClearColor(0, 0);
  const models = {};
  for (const key of ['old', 'new', 'full']) {
    const parts = await load('advisor-' + n),
      pics = {};
    for (let k of ['skin', 'folds', 'hair', 'loops', 'dress']) {
      let t = await new T.TextureLoader().loadAsync('/textures/advisors/' + n + '-' + k + '.webp');
      if (k !== 'folds') t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      pics[k] = t;
    }
    const baked = key === 'new' ? await load(n + '-film') : null;
    if (key === 'new' && !baked) throw new Error('Film mesh missing');
    const model = createAdvisor(n, parts, pics, { film: key === 'old' ? null : { ...film, baked } });
    models[key] = model;
    scene.add(model.object);
    model.object.visible = false;
  }
  return async (d) => {
    let shots = [],
      counts = [];
    for (const key of d === 1 ? ['old', 'new'] : d === 6 ? ['full'] : ['new']) {
      const m = models[key];
      m.object.visible = true;
      const draw = (mood, t, angle = 0) => {
        // Series 7 puts both costumes in the same gesture for a silhouette check.
        const poseName = d === 7 ? 'flaum' : n;
        const stance = STANCES[poseName][mood],
          p = posture(poseName)(stance, 1),
          f = actor(n === 'flaum' ? 3 : 8)(t, stance.mood, { hold: true, talk: 1 });
        if (n === 'russ') f.grin *= 0.79;
        const w = 1050,
          h = 1340;
        m.pose({
          lean: p.lean,
          tilt: p.tilt + f.tilt,
          look: [angle, f.nod],
          glance: p.glance,
          hands: p.hands,
          legs: legsOf(n, t),
          face: { ...f, blink: Math.max(f.blink, f.lids * (n === 'russ' ? 0.12 : 0.3)) },
          time: t,
          wind: n === 'russ' ? [0.03, 0.03, -0.08] : [-0.12, 0.03, -0.22],
        });
        renderer.setSize(w, h);
        camera.setViewOffset(3840, 2160, 1920 - w / 2, 1080 - h / 2, w, h);
        camera.position.set(0, 0.87, 5.13);

        const ctx = renderer.getContext(),
          pixels = new Uint8Array(4 * w * h);
        for (let j = 0; j < 12; j++) {
          renderer.render(scene, camera);
          ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, pixels);
          let lo = h,
            hi = 0;
          for (let i = 3; i < pixels.length; i += 4)
            if (pixels[i] > 10) {
              const y = (i / 4 / w) | 0;
              lo = Math.min(lo, y);
              hi = Math.max(hi, y);
            }
          const height = hi - lo + 1;
          if (height === 1080 || j === 11) {
            counts.push([key, mood, height, camera.position.z, m.triangles]);
            break;
          }
          if (j === 4 || j === 8) camera.position.y += 0.00057;
          camera.position.z *= 1 + (height / 1080 - 1) * (j > 2 ? 0.5 : 1);
        }
        shots.push(renderer.domElement.toDataURL());
      };
      if (d === 1 || d === 4 || d === 6) {
        draw('calm', 2.2, 0);
        draw('happy', 2.7, 0.1);
      }
      if (d === 7) draw('calm', 2.2);
      if (d === 5) {
        draw('against', 1.31, -0.15);
        draw('worried', 20.57, -0.6);
      }
      m.object.visible = false;
    }
    return { shots, counts };
  };
}
