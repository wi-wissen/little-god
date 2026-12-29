// Hand-made surfaces, drawn on canvases with a fixed seed. No image files. Created on first use (needs a DOM).

import * as T from 'three';
import { seeded } from './random.js';

/** Draw a repeating texture. @param {(g: CanvasRenderingContext2D, size: number, r: ReturnType<typeof seeded>) => void} draw */
export function tex(size, draw, { rep = 1, srgb = true, seed = 7 } = {}) {
  if (typeof document === 'undefined') return null; // models can be built in Node tests
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size, seeded(seed));
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(rep, rep);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}

const DRAW = {
  clay: [256, (g, s, { rnd, rr }) => {
    g.fillStyle = '#888'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < 0.5 ? '#fff2' : '#0002'; g.fillRect(rr(0, s), rr(0, s), rr(1, 4), rr(1, 3)); }
  }, { srgb: false }],
  tiles: [256, (g, s, { rr }) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
      const v = Math.round(rr(170, 255)), X = (x * s) / 12, Y = (y * s) / 8;
      g.fillStyle = `rgb(${v},${v - 8},${v - 14})`; g.fillRect(X, Y, s / 12 + 1, s / 8 + 1);
      g.fillStyle = '#0005'; g.fillRect(X, Y, 3, s / 8);
      g.fillStyle = '#0006'; g.fillRect(X, Y, s / 12, 4);
    }
  }, { rep: 0.7 }],
  plaster: [256, (g, s, { rnd, rr }) => {
    g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      const x = rr(0, s), y = rr(0, s), R = rr(14, 60), q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, rnd() < 0.5 ? '#c9a87a30' : '#ffffff50'); q.addColorStop(1, '#fff0');
      g.fillStyle = q; g.fillRect(0, 0, s, s);
    }
    g.fillStyle = '#9a7a5540';
    for (let i = 0; i < 22; i++) g.fillRect(rr(0, s), s - rr(6, 50), rr(5, 30), 60);
    for (let i = 0; i < 5; i++) { const x = rr(20, 230), y = rr(20, 200); for (let k = 0; k < 4; k++) { g.fillStyle = ['#b9734d', '#c98a62', '#a9633f'][k % 3]; g.fillRect(x + (k % 2) * 7, y + k * 7, rr(10, 22), 6); } }
    g.strokeStyle = '#6b523a55';
    for (let i = 0; i < 7; i++) { let x = rr(0, s), y = rr(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += rr(-10, 10), y += rr(2, 13)); g.stroke(); }
  }],
  ashlar: [256, (g, s, { rnd, rr }) => {
    g.fillStyle = '#b5a68e'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 6; y++) for (let x = -1; x < 4; x++) { const v = rr(222, 255) | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, (y * s) / 6 + 2, 60, s / 6 - 4); }
    for (let i = 0; i < 1600; i++) { g.fillStyle = rnd() < 0.5 ? '#fff3' : '#7a654a22'; g.fillRect(rr(0, s), rr(0, s), rr(1, 5), rr(1, 3)); }
  }],
  turf: [256, (g, s, { rr }) => {
    g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) { const x = rr(0, s), y = rr(0, s), v = rr(150, 255) | 0; g.strokeStyle = `rgba(${v},${v},${v - 20},.5)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y - rr(3, 9)); g.stroke(); }
  }],
  leaves: [128, (g, s, { rr }) => {
    for (let i = 0; i < 46; i++) {
      const v = rr(150, 255) | 0;
      g.save(); g.translate(rr(20, 108), rr(20, 108)); g.rotate(rr(0, 6.3));
      g.fillStyle = `rgb(${v},${v},${(v * 0.88) | 0})`; g.beginPath(); g.ellipse(0, 0, rr(8, 13), rr(3.5, 5.5), 0, 0, 6.3); g.fill();
      g.strokeStyle = '#0003'; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); g.restore();
    }
  }],
  ripple: [256, (g, s, { rnd, rr }) => {
    g.fillStyle = '#777'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) {
      const x = rr(0, s), y = rr(0, s), w = rr(10, 46);
      g.strokeStyle = rnd() < 0.5 ? '#fff3' : '#0003'; g.lineWidth = rr(1, 3);
      for (const o of [0, -s]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + w / 2, y - 5, x + o + w, y); g.stroke(); }
    }
  }, { srgb: false }],
  wood: [512, (g, s, { rr }) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 150; i++) { const y = rr(0, s); g.strokeStyle = `rgba(90,45,15,${rr(0.05, 0.3)})`; g.lineWidth = rr(0.6, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + rr(-9, 9), s * 0.7, y + rr(-9, 9), s, y); g.stroke(); }
  }],
};

const cache = {};
/** Shared textures by name: clay, tiles, plaster, ashlar, turf, leaves, ripple, wood. */
export const canvasTextures = () => new Proxy(cache, {
  get(o, name) { if (!(name in o) && typeof name === 'string' && DRAW[name]) o[name] = tex(...DRAW[name]); return o[name]; },
});
