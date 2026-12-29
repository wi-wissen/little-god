// One wind for everything that moves in it: grass, trees, crops, flags, washing, smoke and the light that runs over the meadows.
// Direction and speed come from the simulation (sim.weather.wind, eased by views/weatherLook.js); nature.js calls blow() once per frame.
// Gusts are a fixed pattern of soft hills that travels with the wind. So a change of direction or speed never makes anything jump.
//
//   shader: put WIND_GLSL before main(), add windUniforms · windAt(place, phase) is the way of a tip that swings by 1 m, in world axes ·
//           windLocal(matrix, way) the same in the axes of the model · windGust(place) 0 … 1, the gust itself
//   others: carried(share) for particles

import { Vector2, Vector4 } from 'three';

/** The pattern repeats after so many metres, so that the way of the wind stays a small number */
export const SPAN = 512;
/** Speed (m/s) at which plants swing as they were drawn */
const USUAL = 4;
/** Waves per SPAN. Whole numbers, or the pattern would jump when the way starts again */
const WAVES = { gust: [13, 9, 15, 8], ripple: [47, 29, 53, 31] };

/** uWind: direction x, z · share of the light on gusts · seconds; uWindWay: metres the gusts have come; uSway: strength, 1 at 4 m/s; uBlow: m/s for smoke */
export const windUniforms = { uWind: { value: new Vector4(0.87, 0.49, 0.45, 0) }, uWindWay: { value: new Vector2() }, uSway: { value: 1 }, uBlow: { value: new Vector2(3.6, 1.6) } };

const f = (v) => v.toFixed(1), TURN = (Math.PI * 2) / SPAN;
const field = ([a, b, c, d]) => `0.5 + 0.25 * ( sin( q.x * ${f(a)} + 1.7 * sin( q.y * ${f(b)} ) ) + sin( q.y * ${f(c)} + 1.9 * sin( q.x * ${f(d)} + 2.0 ) ) )`;
/** Only the gusts, for the ground */
export const GUST_GLSL = `
uniform vec4 uWind;
uniform vec2 uWindWay;
uniform float uSway;
float windGust( vec2 p ) {
  vec2 q = ( p - uWindWay ) * ${TURN.toFixed(8)};
  return smoothstep( 0.22, 0.86, ${field(WAVES.gust)} );
}
float windRipple( vec2 p ) {
  vec2 q = ( p - uWindWay ) * ${TURN.toFixed(8)};
  return ${field(WAVES.ripple)};
}
`;
export const WIND_GLSL = `${GUST_GLSL}vec2 windAt( vec2 p, float phase ) {
  float gust = windGust( p ), t = uWind.w, a = phase + p.x * 0.21 + p.y * 0.17;
  float shake = sin( t * 1.7 + a ) + 0.45 * sin( t * 3.7 + a * 2.3 );
  return uSway * ( uWind.xy * ( 0.2 + 1.25 * gust * ( 0.6 + 0.4 * uSway ) + shake * ( 0.22 + 0.3 * gust ) ) + vec2( - uWind.y, uWind.x ) * 0.28 * sin( t * 2.3 + a * 1.7 ) );
}
vec2 windLocal( mat4 m, vec2 way ) {
  return vec2( dot( m[ 0 ].xz, way ), dot( m[ 2 ].xz, way ) ) / max( length( m[ 1 ].xyz ), 0.001 );
}
`;

const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The same gust as in the shader. @param {number} x metres @param {number} z @param {{ x: number, y: number }} [way] */
export function gustAt(x, z, way = windUniforms.uWindWay.value) {
  const u = (x - way.x) * TURN, v = (z - way.y) * TURN, [a, b, c, d] = WAVES.gust;
  return ss(0.22, 0.86, 0.5 + 0.25 * (Math.sin(u * a + 1.7 * Math.sin(v * b)) + Math.sin(v * c + 1.9 * Math.sin(u * d + 2))));
}

/** How strongly plants swing at a speed (m/s): they stir in every wind and bend in a storm. */
export const swayOf = (speed) => 0.6 + Math.min(2, speed / 10);

const wrap = (v) => ((v % SPAN) + SPAN) % SPAN;
/** One frame of wind. @param {{ x: number, z: number }|undefined} wind m/s @param {number} dt seconds @param {number} time seconds @param {boolean} [calm] reduced motion */
export function blow(wind, dt, time, calm = false) {
  const { uWind: { value: w }, uWindWay: { value: way }, uSway, uBlow: { value: b } } = windUniforms;
  w.w = time;
  if (wind) {
    const v = Math.hypot(wind.x, wind.z);
    if (v > 0.05) { w.x = wind.x / v; w.y = wind.z / v; }
    b.set(wind.x, wind.z); uSway.value = swayOf(v);
  }
  // Nothing rolls over the land for those who asked for a quiet picture
  if (calm) { uSway.value = 0.12; w.z = 0; return; }
  w.z = Math.min(1, 0.2 + b.length() / (USUAL * 4));
  way.set(wrap(way.x + b.x * dt), wrap(way.y + b.y * dt));
}

/** Speed of light things in the wind. @param {number} share of the speed of the wind @returns {{ vx: number, vz: number }} m/s */
export const carried = (share) => { const { x, y } = windUniforms.uBlow.value; return { vx: x * share, vz: y * share }; };
