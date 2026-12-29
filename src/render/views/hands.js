// The hands of the other gods in a game played together: a calm shimmer of light in the colour of the god with the faint outline of a
// hand in it, and greetings as a small sign over the hand or, without one, over the town. One draw call for all of them; nothing of it
// is part of the simulation. The places come some times per second (session.hands) and fade away when no news comes.

import * as T from 'three';
import { GREET_ART } from '../../net/greetArt.js';
import { GREETINGS } from '../../net/protocol.js';
import { townOf } from '../../sim/town.js';
import { Batch, commonUniforms, END, fxMaterial, PLACE, toneOf } from '../effects/shared.js';
import { clamp, ss } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';

/** Poses as numbers for the way over the net; 0 … 15 */
const POSE = ['open', 'grab', 'point', 'stroke', 'slap', 'pour', 'carry', 'cast'], CLOSED = new Set(['grab', 'pour', 'carry']);
export const poseNumber = (pose) => Math.max(0, POSE.indexOf(pose));
/** Seconds without news until a hand fades, and how long appearing and fading take */
const SILENT = 1.5, IN = 0.4, OUT = 0.8;
/** Seconds a greeting stays, and how high it stands over a hand (share of its size) and a town (m) */
const GREET = 4, OVER = 1.9, TOWN = 13;
/** Farther than this between two reports is no movement (m) */
const JUMP = 90;
/** Pictures in the atlas: the greetings, then the hands */
const COLS = 4, ROWS = 2, OPEN = GREETINGS.length, SHUT = OPEN + 1, CELL = 128;
const lerp = (a, b, k) => a + (b - a) * k;

/** Red: lines, green: their soft surroundings. */
function atlas() {
  if (typeof document === 'undefined') return new T.DataTexture(new Uint8Array(4), 1, 1);
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = COLS * CELL; c.height = ROWS * CELL;
  const layer = (paint) => { const l = document.createElement('canvas'), x = l.getContext('2d'); l.width = c.width; l.height = c.height; x.lineCap = x.lineJoin = 'round'; paint(x); return l; };
  const cell = (x, i, scale) => x.setTransform(scale, 0, 0, scale, (i % COLS + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL);
  const lines = layer((x) => {
    x.strokeStyle = '#f00';
    GREETINGS.forEach((k, i) => { cell(x, i, CELL / 36); x.translate(-12, -12); x.lineWidth = 1.9; x.stroke(new Path2D(GREET_ART[k])); });
    // Fingers and palm as thick strokes; what is inside is taken out again, so that the outline remains
    const hand = (i, fingers) => {
      for (const [mode, less] of [['source-over', 0], ['destination-out', 3.4]]) {
        cell(x, i, CELL / 128); x.globalCompositeOperation = mode;
        for (const [ax, ay, bx, by, w] of fingers) { x.lineWidth = w - less; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
      }
      x.globalCompositeOperation = 'source-over';
    };
    hand(OPEN, [[-10, 8, -19, -20, 10], [-3, 4, -6, -31, 10.5], [6, 4, 8, -30, 10.5], [14, 8, 21, -20, 9.5], [-12, 20, -31, 3, 11], [-3, 18, 5, 18, 32]]);
    hand(SHUT, [[-11, 4, -13, -9, 12], [-3, 2, -4, -13, 12], [6, 2, 6, -12, 12], [14, 5, 15, -7, 11], [-12, 18, -21, 5, 12], [-3, 16, 5, 16, 32]]);
  });
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'lighter';
  g.drawImage(lines, 0, 0);
  g.filter = 'blur(5px)'; // where it is missing the halo is just thinner
  const soft = layer((x) => { x.drawImage(lines, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0f0'; x.fillRect(0, 0, c.width, c.height); });
  g.drawImage(soft, 0, 0); g.drawImage(soft, 0, 0);
  const t = new T.CanvasTexture(c);
  t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 2;
  return t;
}

const SHADER = {
  attributes: { aAt: 4, aColour: 4, aHow: 2 }, // place and half size; colour and strength; picture, 1: sign
  varyings: 'varying vec2 vUv; varying vec4 vColour; varying float vSign; varying float vPic; varying float vSeed;',
  vertex: `
attribute vec4 aAt; attribute vec4 aColour; attribute vec2 aHow;
void main() {
  vUv = position.xy; vColour = aColour; vPic = aHow.x; vSign = aHow.y; vSeed = aColour.r * 7.0 + aColour.b * 3.0;
  vec3 right = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), up = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
  vec3 wp = aAt.xyz + ( right * position.x + up * position.y ) * aAt.w;
  ${PLACE}
}`,
  fragment: `
uniform sampler2D uAtlas; uniform float uCalm;
void main() {
  float r = length( vUv );
  if ( r > 1.0 ) discard;
  vec2 cell = vec2( mod( vPic, ${COLS}.0 ), ${ROWS - 1}.0 - floor( vPic / ${COLS}.0 ) );
  vec2 q = clamp( vUv * ( 0.5 + 0.4 * ( 1.0 - vSign ) ), -0.48, 0.48 ) + 0.5;
  vec4 pic = texture2D( uAtlas, ( cell + q ) / vec2( ${COLS}.0, ${ROWS}.0 ) );
  float edge = 1.0 - smoothstep( 0.55, 1.0, r );
  // light that drifts through itself
  float t = uTime * 0.05 * ( 1.0 - uCalm );
  float n = texture2D( uNoise, vUv * 0.16 + vec2( t, vSeed - t * 0.7 ) ).r * texture2D( uNoise, vUv * 0.23 - vec2( t * 0.8, vSeed ) ).r * 2.6;
  float veil = exp( - r * r * 3.0 ) * ( 0.3 + 0.55 * n ) * edge;
  float line = pic.r * ( 0.55 + 0.3 * n );
  float hand = veil + line + pic.g * 0.3;
  // the sign: a dark disc that keeps the lines readable over snow and sand
  float disc = 1.0 - smoothstep( 0.8, 0.86, r ), ring = smoothstep( 0.72, 0.78, r ) * disc;
  float sign = max( disc * 0.62, max( pic.r, ring ) );
  vec3 col = mix( vColour.rgb * ( 1.1 + 0.9 * line ), mix( vec3( 0.035, 0.03, 0.028 ), mix( vColour.rgb * 1.5, vec3( 1.0 ), 0.08 ), max( pic.r, ring * 0.9 ) ), vSign );
  float a = mix( hand, sign, vSign ) * vColour.a, glow = 0.25 * ( 1.0 - vSign );
  ${END}
}`,
};

export function createHands(ctx) {
  const calm = reducedMotion(), common = commonUniforms(), map = atlas(), tone = new T.Color();
  const batch = new Batch(ctx.scene, new T.PlaneGeometry(2, 2), SHADER.attributes, 16, fxMaterial({ common, ...SHADER, uniforms: { uAtlas: { value: map }, uCalm: { value: calm ? 1 : 0 } }, depthTest: false }), { order: 9, name: 'hands' });
  /** god → { x, y, z shown (m), from, to, t, gap (s): the way between two reports, at, seen: time of the last, show 0 … 1, pose } @type {Map<number, any>} */
  const hands = new Map();
  /** god → { key, t } @type {Map<number, any>} */
  const greets = new Map();
  const colour = (god) => tone.copy(toneOf(ctx.sim.gods[god]));
  const sizeAt = (x, y, z) => 2.5 * clamp((Math.hypot(ctx.camera.position.x - x, ctx.camera.position.y - y, ctx.camera.position.z - z) / 40) ** 0.75, 0.5, 4);

  function follow(net, dt) {
    const now = net.now?.() ?? performance.now();
    for (const [god, m] of net.hands ?? []) {
      if (god === ctx.god) continue;
      let h = hands.get(god);
      if (h?.at === m.at || (!h && now - m.at > SILENT * 1000)) continue;
      const to = { x: m.x / 1000, y: m.y / 1000, z: m.z / 1000 };
      if (!h) hands.set(god, h = { show: 0, at: -1e9 });
      const fresh = !h.show || Math.hypot(to.x - h.x, to.z - h.z) > JUMP;
      if (fresh) Object.assign(h, to);
      // on the way until the next report should be here; a little longer, so that a late one does not make it stop
      h.gap = clamp((m.at - h.at) / 1000, 0.08, 0.4) * 1.15;
      Object.assign(h, { from: fresh ? to : { x: h.px, y: h.py, z: h.pz }, to, t: 0, at: m.at, pose: POSE[m.p] ?? 'open' });
    }
    for (const [god, h] of hands) {
      const here = now - h.at < SILENT * 1000 && net.hands?.has(god);
      h.show = clamp(h.show + (here ? dt / IN : -dt / OUT), 0, 1);
      if (!h.show && !here) { hands.delete(god); continue; }
      h.t += dt;
      const k = Math.min(1, h.t / h.gap), ease = 1 - Math.exp(-dt * 14);
      h.px = lerp(h.from.x, h.to.x, k); h.py = lerp(h.from.y, h.to.y, k); h.pz = lerp(h.from.z, h.to.z, k);
      h.x += (h.px - h.x) * ease; h.y += (h.py - h.y) * ease; h.z += (h.pz - h.z) * ease;
    }
  }

  function signs(dt) {
    const { sim } = ctx, own = ctx.hand;
    for (const [god, g] of greets) {
      g.t += dt;
      if (g.t > GREET || !sim.gods[god]) { greets.delete(god); continue; }
      const h = god === ctx.god ? own.visible ? own.at ?? own : null : hands.get(god);
      if (h) { const s = sizeAt(h.x, h.y, h.z); g.x = h.x; g.y = h.y + s * OVER; g.z = h.z; } else {
        const town = townOf(sim, god);
        if (town) { g.x = town.x / 1000; g.z = town.z / 1000; g.y = sim.terrain.heightAt(town.x, town.z) / 1000 + TOWN; } else if (g.x === undefined) { greets.delete(god); continue; }
      }
      const born = calm ? 1 : ss(0, 0.3, g.t) * (1 + 0.18 * Math.sin(Math.min(1, g.t / 0.45) * Math.PI)), show = Math.min(ss(0, 0.2, g.t), 1 - ss(GREET - 0.7, GREET, g.t)), c = colour(god);
      batch.add(g.x, g.y + (calm ? 0 : Math.sin(g.t * 2.2) * 0.15), g.z, sizeAt(g.x, g.y, g.z) * 0.6 * born, c.r, c.g, c.b, show * 0.95, g.pic, 1);
    }
  }

  return {
    get stats() { return { hands, greets, batch }; },
    greet(god, key) { const pic = GREETINGS.indexOf(key); if (pic >= 0) greets.set(god, { pic, key, t: 0 }); },
    update({ dt, time }) {
      const { net } = ctx.world;
      if (!net) { if (hands.size || greets.size || batch.count) { hands.clear(); greets.clear(); batch.begin(); batch.end(); } return; }
      follow(net, dt);
      common.uTime.value = time % 3600;
      batch.begin();
      for (const [god, h] of hands) {
        if (!h.show) continue;
        const c = colour(god), s = sizeAt(h.x, h.y, h.z);
        batch.add(h.x, h.y + s * 0.45, h.z, s, c.r, c.g, c.b, h.show * h.show * (3 - 2 * h.show) * 0.85, CLOSED.has(h.pose) ? SHUT : OPEN, 0);
      }
      signs(dt);
      batch.end();
    },
    dispose() { batch.dispose(); map.dispose(); },
  };
}
