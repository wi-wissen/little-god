// The studio of portraits.mjs, runs in the browser: head and shoulders of a finished person, with the shader and materials of the game.
// self.portrait({ model, evil, face, crown, seen, up }) → picture as data address.

import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MOODS } from '../../src/render/models/folk/scene/acting.js';
import { loadHuman } from '../../src/render/models/folk/scene/human.js';
import { files } from '../../src/render/models/folk/scene/pack.js';
import { textures } from '../../src/render/models/folk/scene/stuff.js';

textures.base = '/public/textures/folk/'; files.base = '/public/folk/';
const SIZE = 512, FINE = 3, FOV = 13, { atan2, cos, hypot, max, min, PI, sin, tan } = Math;
const canvas = document.createElement('canvas'), renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE * FINE, SIZE * FINE, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 0.1, 20), key = new T.DirectionalLight('#fff3e8', 2.9), fill = new T.DirectionalLight('#fff1ea', 0.75), rim = new T.DirectionalLight('#ffe6cc', 3.2), sky = new T.HemisphereLight('#e9e6ee', '#a08a80', 1.2);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.004; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -0.45, right: 0.45, top: 0.45, bottom: -0.45, near: 1, far: 9 });
scene.add(key, key.target, fill, fill.target, rim, rim.target, sky);

/** Quiet ground like the one behind the advisors: light warm grey, a little brighter where the key light comes from */
scene.background = (() => {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = c.getContext('2d'), r = g.createRadialGradient(170, 170, 40, 256, 256, 420);
  r.addColorStop(0, '#dccfca'); r.addColorStop(0.55, '#d1c4be'); r.addColorStop(1, '#c7b9b3'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  return Object.assign(new T.CanvasTexture(c), { colorSpace: T.SRGBColorSpace });
})();

const silver = new T.MeshStandardMaterial({ color: '#c9ccd4', metalness: 1, roughness: 0.27, side: T.DoubleSide, envMap: new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture, envMapIntensity: 0.75 });
/** A table spoon, bowl up, hollow forward: long, half width and length of the bowl in metres. */
function spoon(long, wide, bowl) {
  const N = 72, M = 28, at = [], ix = [], b = 1 - bowl / long;
  for (const side of [1, -1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const v = i / N, s = j / M * 2 - 1, t = max(0, (v - b) / (1 - b)), neck = T.MathUtils.smoothstep(v, b - 0.12, b + 0.03);
    // stem: narrow at the neck, broad and round at the end; bowl: an egg, broadest below the middle
    const stem = 0.003 + 0.0036 * (1 - T.MathUtils.smoothstep(v, 0, 0.35)) * min(1, (v * 22 + 0.05) ** 0.5), egg = wide * sin(PI * t ** 0.8) ** 0.62, w = max(stem * (1 - neck) + 0.0028 * neck * (1 - t), t > 0 && t < 1 ? egg : 0);
    const deep = 0.016 * (t > 0 ? sin(PI * t ** 0.85) : 0) * (1 - s * s), thick = (0.0011 + 0.0009 * (1 - neck)) * (1 - s ** 4);
    at.push(s * w, v * long, -deep + side * thick + 0.008 * sin(PI * v) * (1 - t));
    if (i < N && j < M) { const o = at.length / 3 - 1; ix.push(...(side > 0 ? [o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1] : [o, o + M + 1, o + 1, o + 1, o + M + 1, o + M + 2])); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setIndex(ix); g.computeVertexNormals(); return new T.Mesh(g, silver);
}
/** Eleven spoons in a circle on the hair of p, the tallest over the forehead, held by two bands. low: band above the eyes in metres, back: how much lower it lies behind */
function crown(p, { low = 0.09, back = 0.03 } = {}) {
  const o = new T.Group(), J = p.joints.head.at, H = p.parts.mane.geometry.attributes.position, F = p.parts.face.geometry.attributes.position, E = p.eyes[0].at, mid = -0.02;
  o.position.set(-J[0], -J[1], -J[2]); p.bones.head.add(o);
  const level = (a) => E[1] + low - back * (0.5 - 0.5 * cos(a));
  // how far hair or skin reach at this angle and height, evened out all round
  const reach = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 2 * PI; let r = 0.06; for (const P of [H, F]) for (let k = 0; k < P.count; k++) { const x = P.getX(k), z = P.getZ(k) - mid; if (Math.abs(P.getY(k) - level(a)) < 0.012 && cos(atan2(x, z) - a) > 0.99) r = max(r, hypot(x, z)); } return r; });
  const R = (a) => { let s = 0, n = 0; for (let d = -4; d <= 4; d++) { const w = 5 - Math.abs(d), i = ((Math.round(a / 2 / PI * 48) + d) % 48 + 48) % 48; s += reach[i] * w; n += w; } return s / n + 0.004; };
  const spot = (a, up, out) => new T.Vector3(sin(a) * (R(a) + out), level(a) + up, mid + cos(a) * (R(a) + out));
  for (const [up, r] of [[-0.004, 0.0034], [0.015, 0.0026]]) o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => spot(i / 48 * 2 * PI, up, 0)), true), 160, r, 10, true), silver));
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 2 * PI, k = 0.5 + 0.5 * cos(a), s = spoon(0.098 + 0.034 * k, 0.0185 + 0.0035 * k, 0.052 + 0.01 * k), hold = new T.Group();
    hold.position.copy(spot(a, -0.016, 0.004)); hold.rotation.set(0.17, a, 0, 'YXZ'); hold.add(s); o.add(hold);
  }
  o.traverse((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; });
}

/** Changes a picture of the person for the portrait only. change: pixels, canvas */
function repaint(m, change) {
  const im = m.map.image, c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), g = c.getContext('2d'); g.drawImage(im, 0, 0);
  change(g, c); const t = m.map.clone(); t.source = new T.Source(c); t.needsUpdate = true; m.map = t;
}
const pixels = (g, c, each) => { const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) each(d.data, i); g.putImageData(d, 0, 0); };
const MENDS = {
  /** Dark hair over bare places of the hair picture: [u, v, radius] each */
  hair(p, spots) { repaint(p.parts.mane.material, (g, c) => { for (const [u, v, r] of spots) { const x = u * c.width, y = (p.parts.mane.material.map.flipY ? 1 - v : v) * c.height, f = g.createRadialGradient(x, y, 0, x, y, r * c.width); f.addColorStop(0, '#4a2a1af2'); f.addColorStop(0.6, '#4a2a1ad0'); f.addColorStop(1, '#4a2a1a00'); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); } }); },
  /** Share of the blush that goes */
  blush(p, share) { const m = p.parts.face.material, b = m.userData.u.uBase.value.clone().convertLinearToSRGB(), n = (b.r * 0.3 + b.g * 0.5 + b.b * 0.2); repaint(m, (g, c) => pixels(g, c, (d, i) => { const l = (d[i] * 0.3 + d[i + 1] * 0.5 + d[i + 2] * 0.2) / n; d[i] += (l * b.r - d[i]) * share; d[i + 1] += (l * b.g - d[i + 1]) * share; d[i + 2] += (l * b.b - d[i + 2]) * share; })); },
  /** Plain linen on garments above a height */
  linen(p, { of, above, colour }) {
    repaint(p.parts[of[0]].material, (g, c) => { g.fillStyle = g.strokeStyle = colour; g.lineWidth = 3; g.globalAlpha = 0.9; for (const n of of) { const G = p.parts[n].geometry, P = G.attributes.position, uv = G.attributes.uv, X = G.index; for (let i = 0; i < X.count; i += 3) { const t = [0, 1, 2].map((k) => X.getX(i + k)); if (t.some((v) => P.getY(v) < above)) continue; g.beginPath(); for (const v of t) g.lineTo(uv.getX(v) * c.width, (p.parts[of[0]].material.map.flipY ? 1 - uv.getY(v) : uv.getY(v)) * c.height); g.closePath(); g.fill(); g.stroke(); } } });
  },
  /** Skin behind a gap of the neckline: middle and radii in metres */
  skin(p, { at, r }) { const J = p.joints.chest.at, o = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.MeshStandardMaterial({ color: p.parts.face.material.userData.u.uBase.value, roughness: 0.7 })); o.scale.set(...r); o.position.set(at[0] - J[0], at[1] - J[1], at[2] - J[2]); o.receiveShadow = true; p.bones.chest.add(o); }
};

/** @param {{ model: string, evil?: boolean, face?: string | object, crown?: object, seen?: number, up?: number, turn?: number, less?: string[], mend?: Record<string, any> }} o face: mood of acting.js or its shares; seen: metres of the picture's edge; up: share of the picture above the eyes; turn: of the face away from the viewer; less: parts left out; mend: see MENDS */
self.portrait = async ({ model, evil = false, face = 'calm', crown: worn, seen = 0.463, up = 0.465, turn = 0.3, less = [], mend = {} }) => {
  const p = await loadHuman(model); scene.add(p.object); p.setAlignment(evil ? 0 : 1); p.setRank?.(4); if (worn) crown(p, worn);
  const eye = p.eyes[0].at[1], d = seen / 2 / tan(FOV * PI / 360), f = { ...(typeof face === 'string' ? MOODS[face] : face) }, YAW = 0.5, h = YAW + (turn - YAW) / 0.78;
  f.lid = 1 - (f.lids ?? 0); cam.position.set(0, eye, d); const goal = cam.position.clone(), pose = () => p.pose(2.5, { yaw: YAW, face: f, look: goal, headLook: new T.Vector3(sin(h) * 4, eye, cos(h) * 4), hands: {}, plain: true });
  for (const n of less) if (p.parts[n]) p.parts[n].visible = false;
  pose(); const at = p.headAt(); cam.position.set(at.x - 0.026, at.y, at.z + d); goal.copy(cam.position); pose(); p.headAt(at);
  if (!f.grin && !f.ah && !f.oh) for (const n of ['maw', 'teeth']) if (p.parts[n]) p.parts[n].visible = false; // closed lips: else a tooth looks through
  const y = at.y - (0.5 - up) * seen; cam.position.set(at.x - 0.026, at.y, at.z + d); cam.setViewOffset(1, 1, 0, 0.5 - up, 1, 1); cam.updateProjectionMatrix();
  key.target.position.set(at.x, y, at.z); key.position.set(at.x - 3, y + 1.9, at.z + 2.7); rim.target.position.copy(key.target.position); fill.target.position.copy(key.target.position); fill.position.set(at.x - 3, y + 0.2, at.z + 1.8); // reaches the ears under the hair
  rim.position.set(at.x + 2.6, y + 1.9, at.z - 2.8);
  for (let i = 0; i < 400 && ![...textures.all.values()].every((x) => x.image?.width); i++) await new Promise((r) => setTimeout(r, 50));
  for (const k in mend) MENDS[k](p, mend[k]); renderer.render(scene, cam);
  // from three times the size, in two steps
  let from = canvas; for (const n of [SIZE * 1.5, SIZE]) { const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, n, n); from = c; }
  scene.remove(p.object); p.dispose(); return from.toDataURL('image/webp', 0.9);
};
