// The numbers of the first nine platoons, a small shield above each flag (views/army.js draws the flag itself).

import * as T from 'three';

/** Above the foot of the flag, and size, in metres at scale 1; the flag grows with the distance in the same way */
const UP = 5.75, SIZE = 1.05, PX = 64;

/** A shield with a digit, painted once. */
function paint(n) {
  const canvas = globalThis.document?.createElement('canvas'), c = canvas?.getContext('2d');
  if (!c) return null;
  canvas.width = canvas.height = PX;
  c.beginPath(); c.moveTo(8, 6); c.lineTo(56, 6); c.lineTo(56, 34); c.quadraticCurveTo(54, 52, 32, 61); c.quadraticCurveTo(10, 52, 8, 34); c.closePath();
  c.fillStyle = '#2b2521'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#d9b476'; c.stroke();
  c.fillStyle = '#f3e8d5'; c.font = 'bold 40px Figtree, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 32, 33);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export class FlagNumbers {
  /** @param {any} engine */
  constructor(engine) { this.engine = engine; /** @type {Map<number, any>} number → sprite */ this.sprites = new Map(); }

  sprite(n) {
    let s = this.sprites.get(n);
    if (!s) {
      s = new T.Sprite(new T.SpriteMaterial({ map: paint(n), depthWrite: false, toneMapped: false }));
      s.renderOrder = 6;
      this.sprites.set(n, s);
      this.engine.world.scene.add(s);
    }
    return s;
  }

  /** @param {Map<number, number>} numbers platoon → number */
  update(numbers) {
    if (!numbers.size && !this.sprites.size) return;
    const { sim, world, acc } = this.engine, seen = new Set(), eye = world.camera.position;
    for (const [id, n] of numbers) {
      const q = sim.get(id), p = q && world.pos(id, Math.min(1, (acc ?? 0) / 100));
      if (!p) continue;
      const a = (q.rot * Math.PI) / 2048, side = q.arm === 'catapult' ? 3 : 0, x = p.x + Math.cos(a) * side, z = p.z - Math.sin(a) * side;
      const s = this.sprite(n), k = Math.max(1, Math.min(3.4, Math.hypot(eye.x - x, eye.y - p.y, eye.z - z) / 50));
      s.position.set(x, p.y + UP * k, z);
      s.scale.setScalar(SIZE * k);
      s.visible = true;
      seen.add(n);
    }
    for (const [n, s] of this.sprites) if (!seen.has(n)) s.visible = false;
  }
  dispose() { for (const s of this.sprites.values()) { s.removeFromParent(); s.material.map?.dispose(); s.material.dispose(); } this.sprites.clear(); }
}
