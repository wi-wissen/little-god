// Brings people of createHuman into the picture without a hitch: files are fetched and unpacked in a worker, pictures are decoded and made
// smaller beside the main thread, and everything else is done in small steps, a few milliseconds in every frame.

import * as T from 'three';
import { createHuman, vary } from '../models/folk/scene/human.js';
import { files } from '../models/folk/scene/pack.js';
import { textures } from '../models/folk/scene/stuff.js';
import { VARIANTS } from '../models/folk/scene/variants.js';
import { patch } from '../town/material.js';
import { NIGHT, SHOWS } from './cold.js';
import { lampLight, lampUniforms } from './lanterns.js';
import { DIALOGUE } from './levels.js';
import { wetLook } from './weather.js';

/** Edge of the pictures in pixels: the one or two closest, other full faces, middle level. One picture serves all who use it, in the best size asked for. */
export const PIXELS = {
  high: { head: [2048, 1024, 512], dress: [1024, 1024, 512], hair: [1024, 512, 512], loops: [512, 256, 256], mask: [512, 256, 256], hands: [256, 256, 128] },
  medium: { head: [1024, 1024, 512], dress: [1024, 512, 512], hair: [1024, 512, 256], loops: [512, 256, 128], mask: [256, 256, 128], hands: [128, 128, 64] },
  low: { head: [1024, 1024, 512], dress: [1024, 512, 512], hair: [512, 512, 256], loops: [256, 256, 128], mask: [256, 256, 128], hands: [128, 128, 64] },
};
/** Milliseconds per frame for loading */
export const BUDGET = 4;
/** Points of meshes that go to the graphics memory in one frame; those that move count twice */
const AT_ONCE = 9000;
/** Goodness of the ground: the cold dress is there below the first number (and goes above the second), the warm one above the third (goes below the fourth).
 *  The shader mixes both between BOTH (human.setAlignment). */
const DRESS = [0.82, 0.9, 0.15, 0.1], BOTH = [0.25, 0.75];

/** Work in small steps. A job is a generator; it yields after every step, or a promise to wait for. */
export class Steps {
  constructor(clock = () => performance.now()) { this.clock = clock; /** @type {{ work: Generator, wait: boolean }[]} */ this.jobs = []; this.stats = { steps: 0, longest: 0, frame: 0, worst: 0, slow: {} }; }
  add(work, first = false) { const job = { work, wait: false }; if (first) this.jobs.unshift(job); else this.jobs.push(job); return job; }
  /** The most important first, whatever was asked for before */
  sort(order) { const at = new Map(order.map((j, i) => [j, i])); this.jobs.sort((a, b) => (at.get(a) ?? 1e9) - (at.get(b) ?? 1e9)); }
  drop(job) { const i = this.jobs.indexOf(job); if (i >= 0) this.jobs.splice(i, 1); }
  run(budget = BUDGET) {
    const start = this.clock(); let now = start, last = 0;
    for (const job of [...this.jobs]) while (!job.wait && this.jobs.includes(job)) {
      // The next step is probably as long as the last one
      if (now > start && now - start + last > budget) { this.stats.frame = now - start; this.stats.worst = Math.max(this.stats.worst, now - start); return; }
      const { value, done } = job.work.next(), t = this.clock(); last = t - now; now = t; this.stats.steps++;
      const name = typeof value === 'string' ? value : value?.step ?? 'end'; this.stats.slow[name] = Math.max(this.stats.slow[name] ?? 0, last); this.stats.longest = Math.max(this.stats.longest, last);
      if (done) { this.drop(job); break; }
      if (value === 'frame') break;
      const p = value?.then ? value : value?.wait;
      if (p) { job.wait = true; const go = () => { job.wait = false; }; p.then(go, go); }
    }
    this.stats.frame = now - start; this.stats.worst = Math.max(this.stats.worst, now - start);
  }
}

/** Pictures of a person, from the look in its file */
export const picturesOf = (look) => [`skin_head_${look.painted}`, `mask_${look.painted}`, `folds_${look.painted}`, `skin_${look.skin}`, `hair_${look.painted}`, `loops_${look.painted}`, `dress_${look.dress ?? look.painted}`, `dress_${look.dress ?? look.painted}_cold`];
/** The pictures a person of these parts really shows: the bald have no hair picture, loops belong to loose hair and braids. */
export const shownPictures = (parts) => picturesOf(parts.extra.look).filter((n) => (n.startsWith('hair_') ? parts.mane : n.startsWith('loops_') ? parts.stray || parts.braid : true));
const COLOURS = /^(skin_head|hair|loops|dress)_/, coldOf = (name) => name.endsWith('_cold'), warmOf = (name) => name.startsWith('dress_') && !coldOf(name);
const KINDS = [[/^skin_head_/, 'head'], [/^dress_/, 'dress'], [/^hair_/, 'hair'], [/^loops_/, 'loops'], [/^(mask|folds)_/, 'mask'], [/^skin_/, 'hands']];
/** @param {number} rank 0 closest, 1 full face, 2 middle */
export const sizeOf = (name, rank, tier) => PIXELS[tier][KINDS.find(([r]) => r.test(name))[1]][rank];
const picked = (person, name) => (coldOf(name) ? person.cold : warmOf(name) ? person.warm : true);
const mega = (w, h = w) => (w * h * 4 * 4) / 3 / 1e6;
/** Most megabytes in the graphics memory for a tier, when everybody loaded is another person. shape: megabytes of geometry [near, middle], both: warm and cold dress (at the border of a kingdom) */
export function weigh(tier, limits, shape, both) {
  const all = picturesOf({ painted: 'x', skin: 'x' }).filter((n) => both || !coldOf(n)), of = (rank) => all.reduce((n, p) => n + mega(sizeOf(p, rank, tier)), 0), full = limits.near + limits.spare;
  return limits.close * of(0) + (full - limits.close) * of(1) + ((limits.persons ?? limits.loaded) - full) * of(2) + full * shape[0] + (limits.persons ?? limits.loaded) * shape[1];
}

// ---------------------------------------------------------------- shaders

const GRID = `${NIGHT}uniform float uWear;` + 'uniform float uNear;uniform vec3 uTintHair,uTintSkin;uniform vec4 uTintWool;\nfloat nearGrid(){ivec2 q=ivec2(gl_FragCoord.xy)&3;int a=q.x^q.y;return(float(((a&1)<<3)|((q.y&1)<<2)|(a&2)|((q.y&2)>>1))+.5)/16.;}\n';
/** Pixels of a share: 0 … 1 the lower part of the grid, −1 … 0 the upper part; the crowd draws the others (folk/shader.js folkGrid). */
const FADE = 'void main() {\nif(uNear>=0.?nearGrid()>=uNear:nearGrid()<1.+uNear)discard;';
const LUM = 'vec3(.3,.55,.15)', WARM = '(1.-uBad)';
const TINTS = [
  [/^human-painted-hair/, `diffuseColor.rgb*=mix(pow(uTintHair,vec3(${SHOWS.hair})),uTintHair,${WARM});`],
  [/^human-drawn-/, `diffuseColor.rgb*=mix(pow(uTintSkin,vec3(${SHOWS.skin})),uTintSkin,${WARM});`],
  // Wool takes another colour and keeps light, folds and stitches
  [/^human-dress/, `if(uBad>.001&&vTone.x<1.5)diffuseColor.rgb=mix(diffuseColor.rgb,nightWear(diffuseColor.rgb,step(.5,vTone.x),uWear),uBad);{float wl=dot(diffuseColor.rgb,${LUM});diffuseColor.rgb=mix(diffuseColor.rgb,uTintWool.rgb*wl,uTintWool.a*(1.-min(1.,abs(vTone.x-1.)))*${WARM});}`],
];
/** A long skirt of somebody who lies falls flat: uLie = way up in the space of the person (±1 along z), z of the ground, height of the hips, share. Leather keeps its form. */
const FLAT = `#include <skinning_vertex>
if(uLie.w>0.){float dn=uLie.w*smoothstep(uLie.z,uLie.z-.26,transformed.y)*(1.-(1.-min(1.,abs(tone.x-2.)))),up=(transformed.z-uLie.y)*uLie.x;
transformed.z=mix(transformed.z,uLie.y+uLie.x*(.012+.15*smoothstep(-.22,.5,up)),dn);transformed.x*=1.+.12*dn;
#ifndef FLAT_SHADED
vNormal=normalize(mix(vNormal,normalMatrix*(objectNormal*vec3(1.,1.,3.)),dn));
#endif
}`;
/** @param {any} f level of a person @param {any} pose options of human.pose */
export function flatten(f, pose) {
  const l = pose.lie, on = l && !pose.air && f.long ? (l.k ?? 1) * Math.sin(l.a) ** 4 : 0, [, hip, back] = f.human.joints.hips.at, way = l && l.a > 0 ? -1 : 1;
  if (l) f.uniforms.uLie.value.set(way, back - way * l.y, hip, on); else f.uniforms.uLie.value.w = 0;
  // The shadow is drawn without this: that of the standing skirt would lie on it
  for (const m of f.garments) m.castShadow = on < 0.5;
}
/** What flatten() needs of a figure. */
export function garmentsOf(f, parts) { f.garments = f.human.meshes.filter((m) => m.castShadow && /^human-dress/.test(m.material.customProgramCacheKey?.() ?? '')); f.long = isLong(parts); return f; }

/** @param {T.Material} m @param {object} u uniforms of the figure */
export function fading(m, u) {
  const key = m.customProgramCacheKey?.() ?? '', tint = TINTS.find(([r]) => r.test(key))?.[1];
  return patch(m, 'near', (s) => {
    Object.assign(s.uniforms, u); if (u.uLamp) lampLight(s, u); if (u.uWet) wetLook(s, key, u);
    if (key.startsWith('human-dress') && u.uLie) s.vertexShader = `uniform vec4 uLie;\n${s.vertexShader.replace('#include <skinning_vertex>', FLAT)}`;
    s.fragmentShader = GRID + s.fragmentShader.replace('void main() {', FADE);
    if (tint && s.fragmentShader.includes('uBad')) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `${tint}\n#include <color_fragment>`);
  });
}

// ---------------------------------------------------------------- files and pictures

// The ending and Mira keep the original two files. Names like 'boy-2' are
// characters of their own, so the new middle models live in a subdirectory.
export function modelFile(name, level, gameplay = false) {
  const ordinary = gameplay && !name.startsWith('mira-');
  if (ordinary && level === 1) return `mid/human-${name}.bin`;
  const reduced = ordinary ? level === 0 : level === 1;
  return `human-${name}${reduced ? '-1' : ''}.bin`;
}

/** @returns {{ get(name: string, level: number): Promise<any>, dispose(): void }} parts of a file, unpacked in a worker */
export function workerFiles(gameplay = false) {
  let worker = null; const waiting = new Map();
  const start = () => {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'people' });
    worker.onmessage = ({ data }) => { const job = waiting.get(data.key); waiting.delete(data.key); if (!job) return; if (data.error) job.fail(new Error(data.error)); else job.done(data); };
    worker.onerror = (e) => { for (const job of waiting.values()) job.fail(new Error(e.message ?? 'worker')); waiting.clear(); };
  };
  let n = 0;
  return {
    get(name, level) { if (!worker) start(); const key = ++n, url = new URL(`${files.base}${modelFile(name, level, gameplay)}`, document.baseURI).href; return new Promise((done, fail) => { waiting.set(key, { done, fail }); worker.postMessage({ key, url }); }).then(assemble); },
    dispose() { worker?.terminate(); worker = null; waiting.clear(); },
  };
}
function assemble({ parts, extra }) {
  const made = ([a, k]) => new T.BufferAttribute(a, k), out = {};
  for (const [name, { index, at, morph }] of parts) { const g = out[name] = new T.BufferGeometry(); g.setIndex(made(index)); for (const [k, a] of at) g.setAttribute(k, made(a)); for (const [k, l] of morph) { g.morphAttributes[k] = l.map(made); g.morphTargetsRelative = true; } }
  return Object.defineProperty(out, 'extra', { value: extra });
}
const hemOf = (skirt) => { const y = skirt.attributes.position; let hem = 9; for (let i = 0; i < y.count; i++) hem = Math.min(hem, y.getY(i)); return hem; };
const isLong = (parts) => !!parts.skirt && !!parts.extra?.height && hemOf(parts.skirt) <= (0.27 * parts.extra.height) / 1.68;
/** Knees push through a long skirt when somebody sits or crouches: below it nobody sees the legs, so they end above the boots. Changes the given parts. */
export function trim(parts) {
  if (!isLong(parts)) return parts; const g = parts.extra.height / 1.68, hem = hemOf(parts.skirt);
  for (const n of ['stockings', 'boots']) if (parts[n]) { const p = parts[n].attributes.position, ix = parts[n].index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (Math.min(p.getY(ix[i]), p.getY(ix[i + 1]), p.getY(ix[i + 2])) < hem + 0.12 * g) keep.push(ix[i], ix[i + 1], ix[i + 2]); parts[n].setIndex(new T.BufferAttribute(ix.constructor.from(keep), 1)); }
  return parts;
}
/** Decoded and made smaller by the browser, not by the main thread. */
export async function bitmap(name, size) {
  const r = await fetch(`${textures.base}${name}.webp`);
  if (!r.ok) throw new Error(`no picture ${name}`);
  return createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: size, resizeQuality: 'high' });
}

export const bytesOf = (g) => { let n = g.index.array.byteLength; for (const a of [...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat()]) n += a.array.byteLength; const M = g.morphAttributes; return n + (M.position ? g.attributes.position.count * M.position.length * 16 * (M.normal ? 2 : 1) : 0); };

/**
 * Loads and frees people. The speaker can have a third figure during a transition; the geometry of a file and the pictures are shared by all who use them.
 * @param {{ scene: T.Object3D, camera: T.Camera, world?: T.Object3D, renderer?: T.WebGLRenderer | null, tier: string, steps: Steps, gameplay?: boolean, source?: any, picture?: ((name: string, size: number) => Promise<any>) | null }} o
 */
export function createFigures({ scene, camera, world = scene, renderer, tier, steps, gameplay = false, source, picture }) {
  const own = source ?? workerFiles(gameplay), shapes = new Map(), pictures = new Map(), broken = new Set(), stats = { failed: broken, made: 0, gone: 0 };

  // -------- geometry
  function shape(name, level) {
    const key = `${name}-${level}`; let s = shapes.get(key);
    if (!s) { const other = VARIANTS[name]; s = { key, refs: 0, parts: null, bytes: 0, ready: null, primed: false }; s.ready = Promise.resolve(own.get(other?.from ?? name, level)).then((parts) => { s.parts = trim(other ? vary(parts, other) : parts); s.bytes = Object.values(s.parts).reduce((n, g) => n + bytesOf(g), 0); if (!s.refs) freeShape(s); }); s.ready.catch(() => {}); shapes.set(key, s); }
    s.refs++; return s;
  }
  function freeShape(s) { if (shapes.get(s.key) === s) shapes.delete(s.key); if (s.parts) for (const g of Object.values(s.parts)) g.dispose(); s.parts = null; }
  const leaveShape = (s) => { if (--s.refs <= 0) freeShape(s); };

  // -------- pictures: one texture for a name, its size follows the best level in use
  function useImage(p, image, size) { const old = p.texture.image; p.texture.dispose(); p.texture.image = image; p.texture.needsUpdate = true; p.size = size; p.mega = mega(image.width ?? size, image.height ?? size); if (old && old !== image) old.close?.(); if (renderer) { renderer.initTexture(p.texture); image.close?.(); } } // the graphics memory has it now; a lost context loads all again (index.js)
  function blank(p) { if (p.job) steps.drop(p.job); p.job = null; p.wish = p.size = p.mega = 0; p.texture.dispose(); p.texture.image?.close?.(); p.texture.image = null; p.texture.version = 0; }
  function openPicture(name) {
    let p = pictures.get(name);
    if (!p) {
      const texture = new T.Texture(); texture.flipY = false; texture.wrapS = texture.wrapT = T.RepeatWrapping; texture.anisotropy = tier === 'high' ? 8 : 2; if (COLOURS.test(name)) texture.colorSpace = T.SRGBColorSpace;
      p = { name, texture, size: 0, wish: 0, mega: 0, refs: 0, job: null }; pictures.set(name, p); textures.all.set(name, texture);
    }
    p.refs++; return p;
  }
  function closePicture(p) {
    if (--p.refs > 0) return;
    blank(p); pictures.delete(p.name); if (textures.all.get(p.name) === p.texture) textures.all.delete(p.name);
  }
  /** Bring a picture to a size, in the background. */
  function sizePicture(p, size) {
    if (!picture || p.wish === size) return; p.wish = size;
    if (p.job) steps.drop(p.job);
    p.job = steps.add((function* () { let image = null; yield { step: 'ask', wait: picture(p.name, size).then((x) => { if (pictures.get(p.name) === p && p.wish === size) image = x; else x.close?.(); }, () => { broken.add(p.name); }) }; if (image) { useImage(p, image, size); yield 'picture'; } p.job = null; }()));
  }

  // -------- one level of a person
  function* build(person, level, f) {
    const s = f.shape = shape(person.name, level); let failed = false;
    yield { step: 'ask', wait: s.ready.catch((e) => { failed = true; broken.add(`${person.name}-${level}`); console.warn(`[near] ${person.name} level ${level}: ${e.message}`); }) };
    if (failed || f.gone) { if (failed && !f.gone && level !== DIALOGUE) person.failed = true; return; }
    // The portrait may introduce another texture, e.g. loose hair on a soldier.
    person.pictures ??= [];
    if (picture) {
      for (const name of shownPictures(s.parts)) if (!person.pictures.some((p) => p.name === name)) person.pictures.push(openPicture(name));
      resize(person);
    }
    while (person.pictures.some((p) => picture && !p.size && picked(person, p.name) && !broken.has(p.name))) { yield 'frame'; if (f.gone) return; }
    const before = new Set(textures.all.keys()), human = f.human = createHuman(s.parts), holder = f.holder = new T.Group(), u = f.uniforms = { uNear: { value: 0 }, uTintHair: { value: new T.Color(1, 1, 1) }, uTintSkin: { value: new T.Color(1, 1, 1) }, uTintWool: { value: new T.Vector4(1, 1, 1, 0) }, uWear: { value: -1 }, uLie: { value: new T.Vector4(1, 0, 1, 0) }, ...(tier === 'low' ? {} : { ...lampUniforms(), uWet: { value: 0 } }) };
    // Pictures nobody announced come from the common loader and go with the person
    for (const n of textures.all.keys()) if (!before.has(n) && !pictures.has(n)) (person.others ??= new Set()).add(n);
    garmentsOf(f, s.parts); human.moveNames = s.parts.extra.moves;
    for (const m of new Set(human.meshes.map((o) => o.material))) fading(m, u);
    holder.add(human.object); holder.visible = false; scene.add(holder);
    yield 'person';
    // A second one of the same person: shape, pictures and programs are in the graphics memory already
    if (renderer && !s.primed) {
      const waits = []; for (const m of human.meshes) { waits.push(renderer.compileAsync(m, camera, world)); yield 'shader'; }
      yield { step: 'ready', wait: Promise.all(waits) }; if (f.gone) return;
      // A few meshes per frame are drawn without a pixel: their buffers are then in the graphics memory
      const shown = human.meshes.map((m) => m.visible), sets = []; let size = Infinity;
      for (const m of human.meshes) { const n = m.geometry.attributes.position.count * (m.geometry.morphAttributes.position ? 2 : 1); if (size + n > AT_ONCE) { sets.push([]); size = 0; } sets[sets.length - 1].push(m); size += n; m.visible = false; }
      holder.visible = true; f.priming = true;
      for (const set of sets) { for (const m of set) m.visible = true; yield 'frame'; yield 'draw'; if (f.gone) return; for (const m of set) m.visible = false; }
      human.meshes.forEach((m, i) => { m.visible = shown[i]; }); f.priming = false; holder.visible = false; s.primed = true;
    }
    f.ready = true; stats.made++;
  }
  function resize(person) {
    if (!people.has(person) || !picture) return;
    for (const p of person.pictures ?? []) { let rank = 3; for (const o of people) if (o.pictures?.includes(p) && picked(o, p.name)) rank = Math.min(rank, o.levels[0] ? (o.close ? 0 : 1) : 2); if (rank < 3) sizePicture(p, sizeOf(p.name, rank, tier)); else if (p.wish) blank(p); }
  }

  const people = new Set();
  return {
    stats, pictures, shapes, people,
    open(name) { const person = { name, levels: [null, null], pictures: null, cold: false, warm: true, close: false, failed: false, load: null }; people.add(person); return person; },
    /** Ask for a level. */
    want(person, level, first) {
      if (person.levels[level] || person.failed) return;
      const f = person.levels[level] = { level, human: null, holder: null, uniforms: null, ready: false, gone: false, priming: false, shape: null, job: null, bad: null };
      f.job = steps.add(build(person, level, f), first); resize(person);
    },
    /** One of the closest: with the largest pictures. */
    near(person, close) { if (person.close !== close) { person.close = close; resize(person); } },
    /** Goodness of the place: only the clothes that are seen there stay loaded. @returns {number} what can be shown already */
    chill(person, align) {
      const cold = align < DRESS[person.cold ? 1 : 0], warm = align > DRESS[person.warm ? 3 : 2];
      if (cold !== person.cold || warm !== person.warm) { person.cold = cold; person.warm = warm; resize(person); }
      const there = (is) => !picture || !person.pictures || person.pictures.every((p) => !is(p.name) || p.size > 0);
      return align < BOTH[1] && !there(coldOf) ? BOTH[1] : align > BOTH[0] && !there(warmOf) ? BOTH[0] : align;
    },
    /** Free one level. */
    leave(person, level) {
      const f = person.levels[level]; if (!f) return; person.levels[level] = null; f.gone = true; f.ready = false; steps.drop(f.job);
      if (f.human) { const kept = new Set(Object.values(f.shape.parts ?? {})); for (const m of f.human.meshes) { if (!kept.has(m.geometry)) m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); } f.human.meshes[0]?.skeleton?.dispose(); f.holder.removeFromParent(); }
      if (f.shape) leaveShape(f.shape); stats.gone++; resize(person);
    },
    close(person) {
      people.delete(person); for (const l of [0, 1, DIALOGUE]) this.leave(person, l);
      for (const p of person.pictures ?? []) closePicture(p); person.pictures = null;
      for (const n of person.others ?? []) if (![...people].some((o) => o.others?.has(n))) { textures.all.get(n)?.dispose(); textures.all.delete(n); }
    },
    /** Megabytes of geometry and pictures */
    memory() {
      let shape = 0, picture = 0; for (const s of shapes.values()) shape += s.bytes;
      for (const p of pictures.values()) picture += p.mega;
      return { people: people.size, shape: shape / 1e6, picture };
    },
    dispose() { for (const p of [...people]) this.close(p); own.dispose?.(); },
  };
}
