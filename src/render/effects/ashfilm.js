// Ash that lies: a thin grey film on roofs, crops and ground, thicker near the towns, none where rain has washed a field. Added to the materials of
// land and town (only in lands where ash falls, so nothing is compiled twice elsewhere).

import * as T from 'three';
import { patch } from '../town/material.js';

const TOWNS = 6, WASHED = 12;
const list = (n) => ({ value: Array.from({ length: n }, () => new T.Vector4()) });
/** uFilm: how much lies 0 … 1; towns: x, z, radius; washed: x, z, radius */
export const filmUniforms = { uFilm: { value: 0 }, uFilmTone: { value: new T.Color(0.27, 0.255, 0.24) }, uFilmTowns: list(TOWNS), uFilmWashed: list(WASHED) };
export const FILM_HOOK = '#include <lights_physical_fragment>';

const HEAD = `
uniform float uFilm;
uniform vec3 uFilmTone;
uniform vec4 uFilmTowns[ ${TOWNS} ];
uniform vec4 uFilmWashed[ ${WASHED} ];
float filmHash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float filmNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( filmHash( i ), filmHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( filmHash( i + vec2( 0.0, 1.0 ) ), filmHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
`;
const BODY = `
if ( uFilm > 0.01 ) {
  // Up in the world, seen from the camera, and the place in the world
  float filmUp = smoothstep( 0.25, 0.8, dot( normal, normalize( viewMatrix[ 1 ].xyz ) ) );
  vec3 filmAt = cameraPosition - transpose( mat3( viewMatrix ) ) * vViewPosition;
  float filmNear = 0.45;
  for ( int i = 0; i < ${TOWNS}; i ++ ) if ( uFilmTowns[ i ].z > 0.0 ) filmNear = max( filmNear, 1.0 - 0.55 * smoothstep( 0.6, 1.3, distance( filmAt.xz, uFilmTowns[ i ].xy ) / uFilmTowns[ i ].z ) );
  for ( int i = 0; i < ${WASHED}; i ++ ) if ( uFilmWashed[ i ].z > 0.0 ) filmNear *= smoothstep( 0.8, 1.15, distance( filmAt.xz, uFilmWashed[ i ].xy ) / uFilmWashed[ i ].z );
  float filmPatch = filmNoise( filmAt.xz * 0.23 ) * 0.6 + filmNoise( filmAt.xz * 1.1 ) * 0.4;
  float film = uFilm * filmNear * filmUp * mix( 0.35, 0.82, smoothstep( 0.62 - 0.4 * uFilm, 0.8 - 0.35 * uFilm, filmPatch ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, uFilmTone * ( 0.8 + 0.4 * filmPatch ), film );
}
`;

/** @param {any} m material of the land or the town */
export function withFilm(m) {
  if (m.userData.ashFilm) return m;
  m.userData.ashFilm = true;
  patch(m, 'film', (s) => {
    Object.assign(s.uniforms, filmUniforms);
    s.fragmentShader = `${HEAD}${s.fragmentShader.replace(FILM_HOOK, () => `${BODY}\n${FILM_HOOK}`)}`;
  });
  m.needsUpdate = true;
  return m;
}
/** Buildings (town/material.js marks them) and the land (views/terrain.js) */
const wanted = (m) => m?.isMeshStandardMaterial && !m.userData.ashFilm && (m.userData.townState || m.customProgramCacheKey() === 'ground');
/** Finds materials that are new. @returns {number} how many */
export function coat(scene) {
  let n = 0;
  scene.traverse((o) => { const { material: m } = o; if (Array.isArray(m)) { for (const q of m) if (wanted(q)) { withFilm(q); n++; } } else if (wanted(m)) { withFilm(m); n++; } });
  return n;
}
const fill = (to, items) => to.value.forEach((v, i) => { const p = items[i]; v.set(p?.x ?? 0, p?.z ?? 0, p?.r ?? 0, 0); });
/** @param {number} lies 0 … 1 @param {{ x: number, z: number, r: number }[]} towns metres @param {{ x: number, z: number, r: number }[]} washed */
export function setFilm(lies, towns, washed) { filmUniforms.uFilm.value = lies; fill(filmUniforms.uFilmTowns, towns); fill(filmUniforms.uFilmWashed, washed); }
