// Dim air while ash falls: a warm grey veil over the picture (thick on the sky, thin on the land), nearer fog, weaker light. Sky and lights belong
// to views/sky.js, which sets them anew in every frame; only then they are changed here.

import * as T from 'three';
import { END, fxMaterial } from './shared.js';

const varyings = 'varying vec2 vScreen;';
const vertex = `
void main() {
  vScreen = position.xy;
  vec4 mvPosition = vec4( 0.0, 0.0, 0.0, 1.0 );
  gl_Position = vec4( position.xy, 0.0, 1.0 );
  #include <fog_vertex>
}`;
const fragment = `
uniform vec4 uLook; // height of the view direction, its change up the screen, strength, evil
void main() {
  float sky = smoothstep( - 0.1, 0.05, uLook.x + uLook.y * vScreen.y );
  float drift = texture2D( uNoise, vScreen * vec2( 0.16, 0.07 ) + vec2( uTime * 0.006, uTime * 0.002 ) ).r;
  float a = uLook.z * mix( 0.24, 0.8, sky ) * ( 0.8 + 0.4 * drift ), glow = 0.0;
  vec3 col = mix( vec3( 0.21, 0.175, 0.14 ), vec3( 0.1, 0.11, 0.135 ), uLook.w ) * mix( 0.12, 1.0, uDay ) * ( 0.85 + 0.3 * drift );
  ${END}
}`;
export const HAZE = { vertex, fragment, varyings, attributes: {} };

export class Haze {
  constructor(ctx, common) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.look = new T.Vector4();
    this.material = fxMaterial({ common, uniforms: { uLook: { value: this.look } }, ...HAZE, depthTest: false });
    this.mesh = new T.Mesh(g, this.material);
    Object.assign(this.mesh, { name: 'haze', frustumCulled: false, visible: false, renderOrder: 3.9 });
    ctx.scene.add(this.mesh);
    Object.assign(this, { ctx, dir: new T.Vector3(), tone: new T.Color(), wrote: new Map(), lamps: null });
  }
  /** @param {number} k 0 … 1 @param {number} evil @param {number} day */
  draw(k, evil, day) {
    const { ctx: { scene, camera }, look } = this;
    this.mesh.visible = k > 0.004;
    if (!this.mesh.visible) return;
    const up = camera.matrixWorld.elements[5];
    look.set(camera.getWorldDirection(this.dir).y, up * Math.tan((camera.fov * Math.PI) / 360), k, evil);
    if (scene.fog && this.fresh(scene.fog, 'far')) {
      scene.fog.near *= 1 - 0.72 * k; scene.fog.far *= 1 - 0.5 * k;
      scene.fog.color.lerp(this.tone.setRGB(0.36, 0.31, 0.26).lerp(new T.Color(0.2, 0.21, 0.25), evil).multiplyScalar(0.12 + 0.88 * day), 0.8 * k);
      this.wrote.set(scene.fog, scene.fog.far);
    }
    this.lamps ??= scene.children.filter((o) => o.isDirectionalLight || o.isHemisphereLight);
    for (const l of this.lamps) if (this.fresh(l, 'intensity')) { l.intensity *= 1 - (l.isDirectionalLight ? 0.55 : 0.12) * k; this.wrote.set(l, l.intensity); }
  }
  /** Has its owner set it since the last time? Else it would grow darker and darker. */
  fresh(o, key) { return this.wrote.get(o) !== o[key]; }
  clear() { this.lamps = null; this.wrote.clear(); }
  dispose() { this.ctx.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.material.dispose(); }
}
