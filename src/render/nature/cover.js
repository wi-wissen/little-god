// Fresh snow on everything that stands on the land: roofs, bushes, crops. The ground has its own in terrain.js.
// sky.js writes how much lies (weatherLook.js, white); without snow it is one comparison of a uniform per pixel.

/** 0 … 1 */
export const coverUniforms = { uCover: { value: 0 } };
const PLACE = '#include <lights_physical_fragment>';
/** Colour of what looks up; vAlign comes from withAlign: snow of the moor is wet and grey. */
const lay = (/** @type {number} */ share) => `if ( uCover > 0.0 ) diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.33, 0.32, 0.3 ), vec3( 0.78, 0.81, 0.81 ), vAlign ), uCover * ${share.toFixed(2)} * smoothstep( 0.3, 0.75, dot( normal, viewMatrix[ 1 ].xyz ) ) );`;

/** Add snow to a shader of three's standard material that knows its alignment. @param {any} s what onBeforeCompile gets @param {number} [share] less on thin things, or a field would vanish */
export function coverShader(s, share = 1) {
  if (!s.fragmentShader.includes(PLACE)) throw new Error(`Shader marker missing: ${PLACE}`);
  Object.assign(s.uniforms, coverUniforms);
  s.fragmentShader = `uniform float uCover;\n${s.fragmentShader.replace(PLACE, `${lay(share)}\n${PLACE}`)}`;
}
