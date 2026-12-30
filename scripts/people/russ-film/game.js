// Reproduce a settled line to the viewer using the camera scale in views/advisors.
// The centre of each crop is the anchor. No resampling or per-model fitting.
import * as T from 'three';
import * as russ from '/src/render/models/russFilm.js';
import * as flaum from '/src/render/models/flaumFilm.js';
import { createAdvisor } from '/src/render/models/advisors.js';
import { load, unpack } from '/src/render/models/folk/scene/pack.js';
import { STANCES, legsOf, posture, drift, facing, tall, NEARER } from '/src/render/near/advisorActs.js';
import { actor } from '/src/render/models/folk/scene/acting.js';
import { ss } from '/src/render/kit/random.js';

const W = 3840,
  H = 2160,
  w = 620,
  h = 680;
const speaking = tall(W, H) * (1 + NEARER);
export function speak(m, n, camera, time = 2.2, gesture = posture(n), animate = actor(n === 'flaum' ? 3 : 8), tone = 'calm', dt = 1, yaw = 0) {
  const slow = n === 'flaum',
    side = slow ? -1 : 1;
  const stance = STANCES[n][tone],
    p = gesture(stance, dt),
    face = animate(time, stance.mood, { hold: true, talk: 1 });
  if (!slow) face.grin *= 0.79;
  const beat = Math.sin(time * (slow ? 2.1 : 5.3)) * 0.02;
  const lift = (hand, amount) => ({ ...hand, p: [hand.p[0], hand.p[1] + beat * amount, hand.p[2]] });
  const turn = facing(-side) + yaw;
  m.pose({
    lean: p.lean + Math.sin(time * 1.6 + (slow ? 1 : 2)) * 0.012,
    tilt: p.tilt + face.tilt,
    look: [-turn, face.nod + beat * 1.5],
    glance: face.dart.map((x, i) => x + p.glance[i]),
    hands: { L: lift(p.hands.L, 0.6), R: lift(p.hands.R, 1) },
    legs: legsOf(n, time),
    face: { ...face, blink: Math.max(face.blink, (slow ? 0.3 : 0.12) * face.lids + 0.7 * ss(0.5, 0.95, face.lids)) },
    time,
    wind: [side * (slow ? 0.12 : 0.03), 0.03, slow ? -0.22 : -0.08],
  });
  const depth = Math.max(camera.near * 4, 0.8),
    unit = (2 * Math.tan((camera.fov * Math.PI) / 360) * depth) / H;
  const o = m.object,
    scale = (speaking * unit) / m.height;
  o.rotation.set(slow ? 0.12 : 0.04, turn, drift(n, time).roll, 'YXZ');
  o.scale.setScalar(scale);
  o.position.set(0, 0, -depth).sub(new T.Vector3(0, m.height * 0.5, 0).multiplyScalar(scale).applyQuaternion(o.quaternion));
}
export async function pictures(n, low) {
  const pics = {};
  for (const k of ['skin', 'folds', 'hair', 'loops', 'dress']) {
    const t = await new T.TextureLoader().loadAsync('/textures/advisors/' + n + '-' + k + (low ? '-1' : '') + '.webp');
    if (k !== 'folds') t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = low ? 4 : 8;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    pics[k] = t;
  }
  return pics;
}
export function setup() {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
  renderer.setSize(w, h);
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, W / H, 0.5, 2500);
  camera.setViewOffset(W, H, (W - w) / 2, (H - h) / 2, w, h);
  return async () => {
    const board = document.createElement('canvas');
    board.width = W;
    board.height = H;
    const ctx = board.getContext('2d', { alpha: false });
    ctx.fillStyle = '#b8c3a8';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = (s, x, y, sz, b = false) => {
      ctx.fillStyle = '#243a32';
      ctx.font = (b ? '600 ' : '') + sz + 'px "DejaVu Sans"';
      ctx.fillText(s, x, y);
    };
    ctx.fillStyle = '#81937e';
    ctx.fillRect(1919, 110, 2, 1835);
    ctx.fillRect(110, 1020, 3620, 2);
    ctx.fillRect(110, 1960, 3620, 2);
    const counts = [];
    for (const n of ['flaum', 'russ']) {
      const base = n === 'flaum' ? 0 : 1920;
      for (const low of [false, true]) {
        const y = low ? 1000 : 40,
          tier = low ? 'low' : 'high';
        label((n === 'flaum' ? 'Flaum' : 'Ruß') + '   ·   ' + (low ? 'Niedrig' : 'Hoch und Mittel'), base + 960, y + 123, 54, true);
        for (const [i, title] of ['Bisher', 'Neu reduziert', 'Filmversion'].entries()) {
          const light = low && i !== 2,
            x = base + 320 + 640 * i;
          const parts = await load('advisor-' + n + (light ? '-1' : ''));
          const pics = await pictures(n, light);
          const baked =
            i === 2
              ? await load(n + '-film')
              : i === 1
                ? unpack(await (await fetch('/scripts/people/work/' + n + '-' + tier + '/body.bin')).arrayBuffer())
                : null;
          if (i && !baked) throw Error('Missing costume');
          const m = createAdvisor(n, parts, pics, { light, film: i ? { ...{ flaum, russ }[n], baked, tier: i === 2 ? 'film' : tier } : null });
          speak(m, n, camera);
          scene.add(m.object);
          renderer.render(scene, camera);
          ctx.drawImage(renderer.domElement, x - w / 2, y + 495 - h / 2);
          label(title, x, y + 835, 40, true);
          label(m.triangles.toLocaleString('de-DE') + ' Dreiecke', x, y + 894, 32);
          counts.push([n, tier, title, m.triangles]);
          scene.remove(m.object);
          m.dispose();
          Object.values(pics).forEach((t) => t.dispose());
        }
      }
    }
    label('Sprechgröße im Spiel     ·     3.840 × 2.160     ·     Filmversion zum Vergleich in derselben Größe', 1920, 2058, 36);
    renderer.dispose();
    return { shots: [board.toDataURL('image/jpeg', 0.98)], counts };
  };
}
