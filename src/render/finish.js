// Finish of the picture: shade in corners, light of the surroundings, glow of bright places, mood of the colours. Each part can be switched off on its
// own (quality.js, ?finish=0 or ?finish=shade,around,glow,tone); with none of them the world draws straight to the screen as before.

import * as T from 'three';
import { BRIGHT, LAST, PREPARE, SHADE, SMOOTH, SPREAD, VERT } from './finishShaders.js';
import { SkyCube } from './finishSky.js';
import { dayPhase, evilOf } from './dayTime.js';
import { ss } from './kit/random.js';
import { dayTick } from '../sim/readings.js';
import { candleGlow } from './models/buildings/arch.js';

export const PARTS = ['shade', 'around', 'glow', 'tone'];
/** What is wished: the parts of the level, or those of the address. @param {any} quality @param {string|null} [wish] @returns {any} null: none */
export function partsOf(quality, wish = new URLSearchParams(globalThis.location?.search).get('finish')) {
  if (!quality.finish) return null;
  const on = wish === null ? PARTS : wish.split(','), parts = Object.fromEntries(PARTS.map((k) => [k, on.includes(k) ? quality.finish[k] : 0]));
  return PARTS.some((k) => parts[k]) ? parts : null;
}

/** Share of the light of the open sky that comes from the picture of the surroundings. */
export const SHARE = 0.62;
/** Metres within which corners have shade; more pixels than this and the shade is drawn at half the size */
const REACH = 600, MOST = 2_600_000;
/** Seconds between two pictures of the surroundings, between two looks for new materials */
const EVERY = 0.4, LOOK = 1;
/** Alpha of thin things, see finishShaders.js */
export const THIN = 0.5;

/** Colour as it was drawn, and into the alpha who takes part in the shade; changes only how the graphics card mixes, no shader. @returns {boolean} changed */
export function markMaterial(m) {
  if (!m || m.userData.finish) return false;
  m.userData.finish = 1;
  const d = m.defines ?? {};
  if (m.userData.thin ?? (d.NATURE_NEAR || d.NATURE_TUFT || (d.NATURE_FADE && m.alphaTest) || m.customProgramCacheKey?.().includes('|crops'))) {
    const { blending } = m, own = blending === T.CustomBlending;
    Object.assign(m, { blending: T.CustomBlending, blendSrc: own ? m.blendSrc : T.OneFactor, blendDst: own ? m.blendDst : T.ZeroFactor, blendSrcAlpha: T.ConstantAlphaFactor, blendDstAlpha: T.ZeroFactor, blendAlpha: THIN });
  } else if (m.transparent && !m.premultipliedAlpha) {
    // Smoke, labels, water: what they cover is hidden, so its shade as well
    if (m.blending === T.NormalBlending) Object.assign(m, { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor });
    else if (m.blending !== T.CustomBlending || m.blendDst !== T.OneMinusSrcAlphaFactor) return false;
    Object.assign(m, { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor });
  } else return false;
  return true;
}

/**
 * Water on roofs, walls and shoulders: a thin smooth film that mirrors the surroundings and darkens what lies below. How wet it is stands in the alpha of the
 * picture of the surroundings. The ground and the plants have their own water. Changes a part of all shaders of three.js, once, before the first is compiled;
 * without a picture of the surroundings the part is empty.
 */
export const FILM = `
#if defined( STANDARD ) && defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM ) && ! defined( NATURE_SURFACE ) && ! defined( LAND_DETAIL )
{
  vec3 filmN = transformNormalByInverseViewMatrix( normal, viewMatrix );
  float filmAll = textureLod( envMap, vec3( 0.0, 1.0, 0.0 ), 0.0 ).a, filmWet = filmAll * smoothstep( 0.12, 0.62, filmN.y );
  // A low sun on wet wood would be white like snow: bright spots stay below a limit
  reflectedLight.directSpecular /= 1.0 + 3.5 * filmAll * max( reflectedLight.directSpecular.r, max( reflectedLight.directSpecular.g, reflectedLight.directSpecular.b ) );
  if ( filmWet > 0.01 ) {
    float filmEdge = 1.0 - clamp( dot( normal, geometryViewDir ), 0.0, 1.0 );
    vec3 filmR = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, normal ), viewMatrix );
    vec3 filmC = textureLod( envMap, envMapRotation * filmR, 0.6 ).rgb * envMapIntensity;
    reflectedLight.directDiffuse *= 1.0 - 0.1 * filmWet; reflectedLight.indirectDiffuse *= 1.0 - 0.1 * filmWet;
    reflectedLight.indirectSpecular += filmC * filmWet * ( 0.035 + 0.5 * pow( filmEdge, 4.0 ) ) * smoothstep( -0.05, 0.25, filmR.y );
  }
}
#endif
`;
export function wetSurfaces() {
  const C = /** @type {any} */ (T.ShaderChunk);
  if (!C.lights_fragment_end.includes('filmWet')) C.lights_fragment_end += FILM;
}

/** Candles in evil windows: from the golden evening until the morning. @param {number} p phase of the day */
export const candleAt = (p) => ss(0.66, 0.74, p) * (1 - ss(0.96, 1, p));

export class Finish {
  /** @param {T.WebGLRenderer} renderer @param {T.Scene} scene @param {any} parts see partsOf @param {boolean} smooth soft edges */
  constructor(renderer, scene, parts, smooth) {
    this.renderer = renderer; this.scene = scene; this.parts = parts;
    /** Only the light of the surroundings: the picture itself needs no second step */
    this.drawn = !!(parts.shade || parts.glow || parts.tone);
    this.looked = -1e9; this.painted = -1e9; this.key = ''; this.time = 0;
    if (parts.around) { wetSurfaces(); this.cube = new SkyCube(); this.light = { sky: new T.Color(), rim: new T.Color(), ground: new T.Color(), sun: new T.Color(), dir: new T.Vector3(), band: 0.4, wet: 0 }; }
    if (!this.drawn) return;
    this.targets = [];
    const rt = (o = {}) => { const t = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o }); this.targets.push(t); return t; }, near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
    const main = this.main = rt({ depthBuffer: true, samples: smooth ? 4 : 0 });
    main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    // The scene keeps its tone mapping and its colours, exactly as on the screen. RGBA8 by name: otherwise the storage differs with and without samples, and all is black
    /** @type {any} */ (main).isXRRenderTarget = true; main.texture.colorSpace = T.SRGBColorSpace; /** @type {any} */ (main.texture).internalFormat = 'RGBA8';
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.flat = new T.Scene(); this.flat.add(this.quad); this.eye = new T.Camera();
    const v = (value) => ({ value }), pic = (t) => v(t.texture);
    const U = this.U = { tScene: pic(main), tDepth: v(main.depthTexture), uNearFar: v(new T.Vector2()), uTan: v(new T.Vector2()), uPx: v(new T.Vector2()), uUp: v(new T.Vector3()), uReach: v(REACH), uFogFar: v(1000), uEvil: v(0), uNight: v(0), uGold: v(0), tNear: v(null), tShade: v(null), tGlow: v(null) };
    this.materials = [];
    const mat = (fragmentShader, uniforms = U, defines = {}) => { const m = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false }); this.materials.push(m); return m; };
    if (parts.shade) {
      this.near = rt(near); this.raw = rt(near); this.soft = rt(near); U.tNear.value = this.near.texture; U.tShade.value = this.soft.texture;
      this.prepare = mat(PREPARE); this.shade = mat(SHADE, U, { TAPS: parts.shade === 1 ? 14 : 9 }); this.smooth = mat(SMOOTH, { ...U, tShade: pic(this.raw) });
    }
    if (parts.glow) {
      this.small = rt(); this.g = [rt(), rt()]; U.tGlow.value = this.g[1].texture;
      this.bright = mat(BRIGHT, { ...U, tFrom: pic(main), uPx: v(new T.Vector2()) });
      this.across = mat(SPREAD, { tFrom: pic(this.small), uDir: v(new T.Vector2()) }); this.along = mat(SPREAD, { tFrom: pic(this.g[0]), uDir: v(new T.Vector2()) });
    }
    this.last = mat(LAST, U, { ...(parts.shade && { SHADE: '' }), ...(parts.glow && { GLOW: '' }), ...(parts.tone && { TONE: '' }) });
    renderer.info.autoReset = false; // the numbers are those of the whole picture
  }

  size() {
    const s = this.renderer.getDrawingBufferSize(new T.Vector2()), part = (n) => [Math.max(1, Math.ceil(s.x / n)), Math.max(1, Math.ceil(s.y / n))];
    if (s.x === this.main.width && s.y === this.main.height) return;
    this.main.setSize(s.x, s.y);
    if (this.near) { const [w, h] = part(this.parts.shade === 1 && s.x * s.y <= MOST ? 1 : 2); for (const t of [this.near, this.raw, this.soft]) t.setSize(w, h); this.U.uPx.value.set(1 / w, 1 / h); }
    if (this.g) {
      const [w, h] = part(4), [x, y] = part(8); this.small.setSize(w, h); for (const t of this.g) t.setSize(x, y);
      this.bright.uniforms.uPx.value.set(1 / s.x, 1 / s.y); this.across.uniforms.uDir.value.set(1 / x, 0); this.along.uniforms.uDir.value.set(0, 1 / y);
    }
  }

  /** Light of the surroundings follows time of day, weather and alignment. The lamp of the sky gives that share away. @param {any} world */
  surroundings(world) {
    const { cube, light: l, scene } = this, { hemi } = world.lamps ?? {}, m = world.mood;
    if (!cube || !hemi) return;
    const evil = evilOf(m.align), wet = Math.max(m.rain, world.weather?.wet ?? 0), open = 1 - Math.max(evil, world.weather?.deck ?? 0);
    // Without its strength, which changes smoothly every frame
    l.sky.copy(hemi.color); l.ground.copy(hemi.groundColor); l.rim.copy(hemi.color).lerp(scene.fog.color, 0.6).multiplyScalar(1.15 + 0.5 * evil);
    if (evil) l.sky.multiplyScalar(1 - 0.2 * evil); // the pale strip below the clouds is what wet roofs mirror
    l.sun.copy(m.sunColor).multiplyScalar(1.5 * m.glint * (0.25 + 0.75 * open)); l.dir.copy(m.sunDir); l.band = 0.45 - 0.15 * evil; l.wet = Math.round(wet * 20) / 20;
    const key = `${[l.sky, l.ground, l.rim, l.sun].map((c) => [c.r, c.g, c.b].map((n) => Math.round(n * 100))).join()},${l.dir.toArray().map((n) => Math.round(n * 25))},${l.wet}`;
    if (key !== this.key && Math.abs(this.time - this.painted) >= EVERY) { this.key = key; this.painted = this.time; cube.paint(l); }
    scene.environment = cube.texture; scene.environmentIntensity = (hemi.intensity * SHARE) / Math.PI;
    hemi.intensity *= 1 - SHARE;
  }

  /** Materials come with houses, people and animals. */
  look() {
    if (!this.near || this.time - this.looked < LOOK) return;
    this.looked = this.time;
    this.scene.traverse((o) => { const { material } = /** @type {any} */ (o); if (Array.isArray(material)) material.forEach(markMaterial); else if (material) markMaterial(material); });
  }

  /** Before the programs are compiled and before every picture. @param {any} world */
  prepareFrame(world) { this.time = world.time; this.look(); this.surroundings(world); if (this.parts.glow && world.sim) candleGlow.value = candleAt(world.staged ? world.staged.phase : dayPhase(dayTick(world.sim))); }

  /** The solid part of the picture so far, for the mirror of the sea (views/water.js): read from here. @param {() => void} copy */
  soFar(copy) {
    const { renderer: r, main } = this, { __webglFramebuffer: flat, __webglMultisampledFramebuffer: many } = /** @type {any} */ (r).properties.get(main), gl = r.getContext(), { state } = r;
    if (!many) return copy();
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, many); state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat);
    gl.blitFramebuffer(0, 0, main.width, main.height, 0, 0, main.width, main.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, flat); copy();
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, many); state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, many);
  }

  pass(material, target) { this.quad.material = material; this.renderer.setRenderTarget(target); this.renderer.render(this.flat, this.eye); }

  /** @param {any} camera @param {any} world */
  render(camera, world) {
    const { renderer: r, U } = this;
    if (!this.drawn) { r.render(this.scene, camera); return; }
    this.size(); r.info.reset();
    const t = Math.tan((camera.fov * Math.PI) / 360), m = world.mood;
    U.uNearFar.value.set(camera.near, camera.far); U.uTan.value.set(t * camera.aspect, t);
    U.uEvil.value = evilOf(m.align); U.uNight.value = m.night; U.uGold.value = m.shafts; U.uFogFar.value = /** @type {any} */ (this.scene.fog).far;
    r.setRenderTarget(this.main); r.render(this.scene, camera);
    U.uUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); U.uUp.value.z *= -1; // here z grows away from the eye
    if (this.near) { this.pass(this.prepare, this.near); this.pass(this.shade, this.raw); this.pass(this.smooth, this.soft); }
    if (this.g) { this.pass(this.bright, this.small); this.pass(this.across, this.g[0]); this.pass(this.along, this.g[1]); }
    this.pass(this.last, null);
  }

  /** The own programs, all at once. @returns {Promise<any>[]} */
  compile() { return (this.materials ?? []).map((m) => { const s = new T.Scene(); s.add(new T.Mesh(this.quad.geometry, m)); return this.renderer.compileAsync(s, this.eye); }); }

  dispose() { candleGlow.value = 0; this.cube?.dispose(); for (const t of this.targets ?? []) { t.depthTexture?.dispose(); t.dispose(); } for (const m of this.materials ?? []) m.dispose(); this.quad?.geometry.dispose(); }
}
