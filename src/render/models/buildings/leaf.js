// Material of all leaves and blossoms at buildings: the pictures of public/textures/foliage, cut out by their alpha.
// Colours as in arch.js (color, aDark). Green cells keep half of their own hue, petals take the colour of the model, their hearts and stems do not.

import * as T from 'three';
import { withAlign } from '../../kit/index.js';
import { surfacesWanted } from '../surfaces.js';
import { coverShader } from '../../nature/cover.js';

const BASE = import.meta.env?.BASE_URL ? `${import.meta.env.BASE_URL}textures/foliage/` : `${import.meta.url.split('/src/')[0]}/public/textures/foliage/`;
/** Before the pictures are there only the hearts of the plants show. */
function empty(r, g, b) {
  const d = new Uint8Array(5 * 4 * 4); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) d.set([r, g, b, 255], (y * 5 + x) * 4);
  const t = new T.DataTexture(d, 5, 4); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}
const PICTURE = `vec4 leafGood = texture2D( map, vMapUv ), leafEvil = texture2D( uEvilMap, vMapUv );
vec2 leafPx = fwidth( vMapUv ) * vec2( 1280.0, 1024.0 );
diffuseColor.a = mix( leafEvil.a, leafGood.a, vAlign ) * ( 1.0 + 0.22 * max( 0.0, log2( max( leafPx.x, leafPx.y ) + 1e-4 ) ) );`; // small pictures get thin: a little more alpha far away

let material = null;
const depths = [];
export function leafMaterial() {
  if (material) return material;
  const evil = { value: empty(58, 54, 34) }, m = withAlign(new T.MeshStandardMaterial({ map: empty(110, 118, 54), alphaTest: 0.5, side: T.DoubleSide, vertexColors: true, roughness: 0.72 }));
  m.name = m.userData.id = 'leaf';
  const base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uEvilMap = evil;
    s.vertexShader = `attribute vec4 aDark; varying vec4 vDark;\n${s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvDark = aDark;')}`;
    s.fragmentShader = `uniform sampler2D uEvilMap; varying vec4 vDark;
vec3 leafTint( vec3 tint, vec3 pic, vec3 mean, bool petal ) {
  if ( petal ) { float hi = max( pic.r, max( pic.g, pic.b ) ), lo = min( pic.r, min( pic.g, pic.b ) ); return pic * mix( tint, vec3( 1.0 ), smoothstep( 0.5, 0.7, ( hi - lo ) / max( hi, 0.01 ) ) ); }
  const vec3 W = vec3( 0.3, 0.6, 0.1 ); float light = dot( pic, W ) / dot( mean, W ); // blossoming trees: leaves in the colour of the model
  return mix( tint * light, 0.5 * ( tint * pic / mean + pic * dot( tint, W ) / dot( mean, W ) ), smoothstep( 0.9, 1.1, tint.g / max( tint.r, 0.001 ) ) );
}
${s.fragmentShader
      .replace('#include <map_fragment>', PICTURE)
      .replace('#include <color_fragment>', `bool petal = vMapUv.x > 0.4 && vMapUv.y < 0.5;
diffuseColor.rgb *= mix( leafTint( vDark.rgb * ( petal ? 1.1 : 1.2 ), leafEvil.rgb, vec3( 0.088, 0.070, 0.024 ), petal ), leafTint( vColor.rgb * ( petal ? 1.0 : 1.15 ), leafGood.rgb, vec3( 0.242, 0.270, 0.056 ), petal ), vAlign );`)
      // The light is that of the whole crown, from either side of a leaf
      .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= mix( 0.95, 1.0, vAlign );')}`;
    coverShader(s);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|leaf`;
  if (surfacesWanted()) {
    const loader = new T.TextureLoader(), get = (k) => loader.loadAsync(`${BASE}${k}.webp`).then((t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });
    Promise.all([get('good'), get('evil')]).then(([a, b]) => { m.map.dispose(); m.map = a; evil.value = b; for (const d of depths) d.map = a; }).catch((e) => console.warn('Leaves not loaded, plain plants stay:', e.message));
  }
  return (material = m);
}
/**
 * Shadow of the leaves instead of that of whole cards: make(m) adds what the shadow material of the scene needs (state, batches).
 * A material of its own, because three decides once per material whether a shadow is cut out.
 * @param {(m: any) => any} [make]
 */
export function leafDepth(make = (m) => m) {
  const leaf = leafMaterial(), m = withAlign(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leaf.map, alphaTest: 0.5 }));
  depths.push(m); return make(m);
}
