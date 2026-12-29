// Thought bubbles: a cream cloud with a small painted picture per group of deeds, drawn on a canvas.

import * as T from 'three';

/** Picture for a thought (key of DEEDS, 'oops.*', 'held', 'wriggle', 'call', 'call.slow', 'no', 'hide', 'frantic', 'shield', 'numb', 'tantrum', 'afraid', 'lonely', 'faint'). */
export function groupOf(thought) {
  const [head, tail] = thought.split('.');
  if (head === 'eat' || head === 'throw' || head === 'attack') return { food: 'food', animal: 'animal', person: head === 'attack' ? 'fight' : 'person', rock: 'rock' }[tail] ?? 'fight';
  if (head === 'help') return { food: 'food', wood: 'wood', ore: 'ore', build: 'build', water: 'water' }[tail] ?? 'build';
  if (head === 'quirk') return { howl: 'moon', stalk: 'animal', inspect: 'explore', mimic: 'hand', chew: 'food' }[tail] ?? 'self';
  if (head === 'protect' || head === 'frantic' || head === 'shield') return 'fight';
  if (head === 'offer') return 'person';
  if (head === 'vice') return { hoard: 'sack', topple: 'fight', snatch: 'play' }[tail];
  return { oops: 'faint', sleep: 'moon', play: 'play', dance: 'dance', greet: 'greet', steal: 'sack', explore: 'explore', follow: 'hand', held: 'hand', tussle: 'hand', numb: 'cloud', tantrum: 'cloud', afraid: 'self', call: 'hand', wriggle: 'cloud', no: 'cloud', lonely: 'hand', hide: 'explore', faint: 'faint' }[head] ?? 'self';
}

/** Everything in a square of −1 … 1, y down. */
const line = (g, colour, w, ...pts) => { g.strokeStyle = colour; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const shape = (g, colour, ...pts) => { g.fillStyle = colour; g.beginPath(); pts.forEach((p, i) => (p.length > 2 ? g.quadraticCurveTo(p[0], p[1], p[2], p[3]) : i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
const disc = (g, colour, x, y, rx, ry = rx, a = 0) => { g.fillStyle = colour; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.3); g.fill(); };
const INK = '#5a3f2c';
const PICTURES = {
  food(g) { for (const [x, a] of [[-0.32, -0.3], [0.32, 0.3], [0, 0]]) { g.save(); g.translate(x * 0.4, 0.85); g.rotate(a); line(g, '#b98a35', 0.09, [0, 0], [0, -1.1]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) disc(g, i % 2 ? '#f0c040' : '#e2a92e', s * 0.13, -0.8 - i * 0.2, 0.1, 0.17, s * 0.5); disc(g, '#f0c040', 0, -1.62, 0.09, 0.17); g.restore(); } },
  animal(g) { for (const s of [-1, 1]) { disc(g, '#b77b52', s * 0.72, -0.12, 0.3, 0.15, s * 0.4); shape(g, '#f3e6c8', [s * 0.3, -0.5], [s * 0.75, -0.6, s * 0.62, -0.95], [s * 0.45, -0.72, s * 0.12, -0.6]); } shape(g, '#c98d60', [-0.52, -0.5], [0, -0.75, 0.52, -0.5], [0.55, 0.2, 0.32, 0.6], [0, 0.95, -0.32, 0.6], [-0.55, 0.2, -0.52, -0.5]); disc(g, '#f0c9b0', 0, 0.55, 0.38, 0.28); for (const s of [-1, 1]) { disc(g, INK, s * 0.24, -0.1, 0.08, 0.1); disc(g, INK, s * 0.14, 0.55, 0.05, 0.07); } },
  person(g) { disc(g, '#e6b48c', 0, -0.55, 0.27, 0.3); shape(g, INK, [-0.3, -0.55], [-0.3, -0.95, 0, -0.93], [0.3, -0.95, 0.3, -0.55], [0, -0.8, -0.3, -0.55]); shape(g, '#4f86b8', [-0.22, -0.18], [0, -0.28, 0.22, -0.18], [0.36, 0.3, 0.42, 0.85], [-0.42, 0.85], [-0.36, 0.3, -0.22, -0.18]); line(g, '#4f86b8', 0.15, [-0.22, -0.08], [-0.55, 0.3]); line(g, '#4f86b8', 0.15, [0.22, -0.08], [0.55, 0.3]); },
  rock(g) { shape(g, '#8f8a94', [-0.85, 0.55], [-0.7, -0.15], [-0.2, -0.6], [0.35, -0.5], [0.8, 0.05], [0.85, 0.55], [0.4, 0.75], [-0.5, 0.75]); shape(g, '#b7b2b8', [-0.7, -0.15], [-0.2, -0.6], [0.35, -0.5], [0, -0.05], [-0.4, 0.1]); line(g, '#6c6772', 0.06, [0, -0.05], [0.15, 0.4], [0.05, 0.7]); },
  moon(g) { g.fillStyle = '#f0c040'; g.beginPath(); g.arc(-0.05, 0.05, 0.72, 0.5, 5.2); g.arc(0.32, -0.2, 0.56, 4.75, 0.85, true); g.fill(); for (const [x, y, r] of [[0.45, -0.55, 0.12], [0.72, 0, 0.08], [0.5, 0.45, 0.1]]) shape(g, '#5f8fc4', [x, y - r * 1.6], [x + r * 0.4, y - r * 0.4], [x + r * 1.6, y], [x + r * 0.4, y + r * 0.4], [x, y + r * 1.6], [x - r * 0.4, y + r * 0.4], [x - r * 1.6, y], [x - r * 0.4, y - r * 0.4]); },
  play(g) { disc(g, '#ff5d73', 0, 0.05, 0.75); g.save(); g.beginPath(); g.arc(0, 0.05, 0.75, 0, 6.3); g.clip(); disc(g, '#ffd23f', -0.75, 0.05, 0.5, 0.9); disc(g, '#3fa7e0', 0.75, 0.05, 0.5, 0.9); g.restore(); disc(g, '#ffffff88', -0.25, -0.35, 0.16, 0.1, -0.6); },
  dance(g) { line(g, '#c7453a', 0.13, [-0.42, 0.5], [-0.42, -0.6], [0.5, -0.78], [0.5, 0.32]); line(g, '#c7453a', 0.2, [-0.42, -0.5], [0.5, -0.68]); disc(g, '#c7453a', -0.6, 0.52, 0.26, 0.19, -0.3); disc(g, '#c7453a', 0.32, 0.34, 0.26, 0.19, -0.3); },
  greet(g) { shape(g, '#ff5d73', [0, 0.8], [-1.25, -0.1, -0.62, -0.62], [-0.2, -0.85, 0, -0.38], [0.2, -0.85, 0.62, -0.62], [1.25, -0.1, 0, 0.8]); disc(g, '#ffffff77', -0.42, -0.36, 0.15, 0.1, -0.6); },
  wood(g) { for (const [x, y] of [[-0.42, 0.42], [0.42, 0.42], [0, -0.28]]) { disc(g, '#7a5236', x, y, 0.42); disc(g, '#e0b47c', x, y, 0.32); g.strokeStyle = '#b98650'; g.lineWidth = 0.05; for (const r of [0.2, 0.09]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.stroke(); } } },
  ore(g) { shape(g, '#8f8a94', [-0.85, 0.7], [-0.6, 0.1], [0, -0.1], [0.65, 0.15], [0.85, 0.7]); for (const [x, y, h, a, c] of [[-0.28, 0.2, 0.75, -0.35, '#e0a35a'], [0.08, 0.1, 1, 0.05, '#f2c078'], [0.42, 0.25, 0.65, 0.45, '#d08a45']]) { g.save(); g.translate(x, y); g.rotate(a); shape(g, c, [-0.16, 0], [-0.16, -h * 0.7], [0, -h], [0.16, -h * 0.7], [0.16, 0]); g.restore(); } },
  build(g) { line(g, '#b07a4a', 0.17, [-0.5, 0.75], [0.22, -0.25]); g.save(); g.translate(0.27, -0.36); g.rotate(0.62); shape(g, '#7d868f', [-0.55, -0.2], [0.4, -0.2], [0.62, 0], [0.4, 0.2], [-0.55, 0.2]); shape(g, '#a9b2ba', [-0.55, -0.2], [0.4, -0.2], [0.5, -0.08], [-0.55, -0.08]); g.restore(); },
  water(g) { shape(g, '#3fa7e0', [0, -0.9], [0.65, -0.05, 0.55, 0.38], [0.4, 0.85, 0, 0.85], [-0.4, 0.85, -0.55, 0.38], [-0.65, -0.05, 0, -0.9]); disc(g, '#ffffffaa', -0.24, 0.35, 0.09, 0.2, 0.3); },
  fight(g) { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.rotate(0.72); shape(g, '#c3cbd3', [-0.09, 0.35], [-0.09, -0.8], [0, -1.02], [0.09, -0.8], [0.09, 0.35]); line(g, '#d9a441', 0.13, [-0.28, 0.38], [0.28, 0.38]); line(g, INK, 0.14, [0, 0.45], [0, 0.78]); g.restore(); } },
  sack(g) { shape(g, '#d0ab73', [-0.25, -0.4], [-1.15, 0.6, -0.5, 0.8], [0, 0.95, 0.5, 0.8], [1.15, 0.6, 0.25, -0.4]); shape(g, '#b98d55', [-0.25, -0.4], [-0.5, -0.9], [0, -0.72], [0.5, -0.9], [0.25, -0.4]); line(g, '#c7453a', 0.1, [-0.27, -0.4], [0.27, -0.4]); },
  explore(g) { for (const [x, y, a] of [[-0.35, 0.4, -0.2], [0.35, -0.35, 0.25]]) { g.save(); g.translate(x, y); g.rotate(a); disc(g, INK, 0, 0.14, 0.25, 0.21); for (const [u, v] of [[-0.28, -0.12], [-0.1, -0.27], [0.1, -0.27], [0.28, -0.12]]) disc(g, INK, u, v, 0.08, 0.11); g.restore(); } },
  hand(g) { shape(g, '#e8b98f', [-0.4, 0.8], [-0.48, 0], [0.42, 0], [0.38, 0.8]); for (const [x, y] of [[-0.36, -0.55], [-0.11, -0.75], [0.14, -0.7], [0.36, -0.45]]) line(g, '#e8b98f', 0.2, [x, 0.1], [x, y]); line(g, '#e8b98f', 0.2, [0.32, 0.4], [0.68, 0]); line(g, '#ffd23f', 0.13, [-0.42, 0.8], [0.4, 0.8]); },
  self(g) { const p = []; for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 0.4 : 0.9; p.push([Math.sin(a) * r, 0.05 - Math.cos(a) * r]); } shape(g, '#ffd23f', ...p); disc(g, '#fff3c0', 0, 0.02, 0.2); },
  cloud(g) { for (const [x, y, r] of [[-0.4, -0.1, 0.36], [0.05, -0.32, 0.45], [0.48, -0.06, 0.34]]) disc(g, '#7f8a9c', x, y, r); shape(g, '#7f8a9c', [-0.62, 0.02], [0.66, 0.02], [0.6, 0.27], [-0.55, 0.27]); for (const x of [-0.4, 0, 0.4]) line(g, '#3fa7e0', 0.09, [x + 0.06, 0.46], [x - 0.08, 0.8]); },
  faint(g) { const p = []; for (let i = 0; i < 40; i++) { const a = i * 0.36, r = 0.06 + i * 0.019; p.push([Math.cos(a) * r, Math.sin(a) * r]); } line(g, '#8a6fb0', 0.11, ...p); },
};
export const GROUPS = Object.keys(PICTURES);

const SIZE = 192, cache = new Map();
/** @returns {T.Texture|null} null without a DOM */
export function bubbleTexture(group) {
  if (typeof document === 'undefined') return null;
  if (!cache.has(group)) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = SIZE; g.scale(SIZE / 2, SIZE / 2); g.translate(1, 1);
    const cloud = (grow, colour) => { for (const [x, y, r] of [[-0.42, -0.3, 0.36], [0, -0.45, 0.4], [0.42, -0.3, 0.36], [0.5, 0.02, 0.32], [0.18, 0.18, 0.36], [-0.22, 0.18, 0.36], [-0.52, 0.03, 0.32], [0, -0.12, 0.5], [-0.12, 0.66, 0.12], [-0.2, 0.86, 0.065]]) disc(g, colour, x, y, r + grow); };
    cloud(0.045, '#8a6a4acc'); cloud(0, '#fffaf0');
    g.translate(0, -0.13); g.scale(0.4, 0.4); PICTURES[group](g);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    cache.set(group, t);
  }
  return cache.get(group);
}
