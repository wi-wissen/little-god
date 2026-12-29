// Names of towns on the boards of their wells: text painted into a small texture, one plane per board.

import * as T from 'three';

const W = 512, H = 144, GOOD = new T.Color('#4b3320'), EVIL = new T.Color('#c9b48a');

function paint(text) {
  if (!globalThis.document) return null;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = W; c.height = H;
  let size = 96;
  do g.font = `600 ${size}px Georgia, 'Times New Roman', serif`; while (g.measureText(text).width > W - 24 && (size -= 4) > 20);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
  g.fillText(text, W / 2, H / 2 + size * 0.04);
  const map = new T.CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}

export function createPlaques(parent) {
  const plane = new T.PlaneGeometry(1, 1), signs = new Map();
  let stamp = 0;
  const drop = (id) => { const s = signs.get(id); parent.remove(s.mesh); s.mesh.material.alphaMap?.dispose(); s.mesh.material.dispose(); signs.delete(id); };
  return {
    signs,
    begin() { stamp++; },
    /** matrix: of the board, its front looks to +z; size: metres; form: 0 evil … 1 good */
    put(id, text, matrix, size, form) {
      let s = signs.get(id);
      if (s && s.text !== text) { drop(id); s = null; }
      if (!s) {
        const map = paint(text), material = new T.MeshLambertMaterial({ alphaMap: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        s = { text, mesh: new T.Mesh(plane, material) };
        s.mesh.matrixAutoUpdate = false; s.mesh.visible = !!map;
        parent.add(s.mesh); signs.set(id, s);
      }
      s.stamp = stamp;
      s.mesh.matrix.copy(matrix).scale(scale.set(size[0], Math.min(size[1], (size[0] * H) / W), 1));
      s.mesh.material.color.copy(EVIL).lerp(GOOD, form); s.mesh.material.emissive.copy(EVIL).multiplyScalar(0.35 * (1 - form));
    },
    end() { for (const [id, s] of signs) if (s.stamp !== stamp) drop(id); },
    dispose() { for (const id of [...signs.keys()]) drop(id); plane.dispose(); },
  };
}
const scale = new T.Vector3();
