// What the view for developers shows: how long the last frames took and what they were spent on. Collecting costs next to nothing; the times of the single views
// and of the graphics card are only taken while somebody looks (`open`).

import { median } from './pace.js';

export const FRAMES = 240;
const KINDS = ['frame', 'sim', 'lay', 'draw', 'gpu', 'lag'];
/** So slowly the time of a view follows (share of a new value) */
const EASE = 0.05;

export class Meter {
  constructor() { this.open = false; this.rings = Object.fromEntries(KINDS.map((k) => [k, { data: new Float32Array(FRAMES), n: 0 }])); this.views = new Map(); this.moved = 0; }
  /** @param {string} kind one of KINDS @param {number} ms */
  add(kind, ms) { const r = this.rings[kind]; r.data[r.n++ % FRAMES] = ms; }
  view(name, ms) { const old = this.views.get(name); this.views.set(name, old === undefined ? ms : old + (ms - old) * EASE); }
  /** Oldest first. @returns {number[]} */
  list(kind) { const { data, n } = this.rings[kind]; return n <= FRAMES ? [...data.subarray(0, n)] : [...data.subarray(n % FRAMES), ...data.subarray(0, n % FRAMES)]; }
  /** mid: median, high: 95 of 100 are shorter, top: the longest; null: nothing yet */
  of(kind) {
    const l = this.list(kind).sort((a, b) => a - b); if (!l.length) return null;
    return { mid: median(l), high: l[Math.min(l.length - 1, Math.floor(l.length * 0.95))], top: l[l.length - 1] };
  }
  /** Pictures per second over the last frames */
  get fps() { const l = this.list('frame'), sum = l.reduce((a, b) => a + b, 0); return sum ? (l.length * 1000) / sum : 0; }
  /** The views that take longest. */
  slowest(n = 5) { return [...this.views].sort((a, b) => b[1] - a[1]).slice(0, n); }
  reset() { for (const r of Object.values(this.rings)) r.n = 0; this.views.clear(); }
}

const ms = (x) => (x === undefined ? '–' : x.toFixed(1)), part = (o) => (o ? `${ms(o.mid)} / ${ms(o.high)} / ${ms(o.top)}` : '–');
/** Everything as lines of text, to be sent to whoever works on the game. Nothing about the person, only machine and picture.
 *  @param {any} engine @param {any} [env] window @returns {[string, string][]} name (text dev.*) and value */
export function report(engine, env = globalThis) {
  const { meter, world, sim, rig, pace } = engine, { renderer, quality } = world, { render, memory, programs } = renderer.info, { canvas } = engine, count = (k) => sim.count(k);
  return [
    ['fps', meter.fps.toFixed(0)],
    ['frame', part(meter.of('frame'))], ['sim', part(meter.of('sim'))], ['lay', part(meter.of('lay'))], ['draw', part(meter.of('draw'))], ['gpu', part(meter.of('gpu'))], ['lag', part(meter.of('lag'))],
    ['slowest', meter.slowest().map(([k, v]) => `${k} ${ms(v)}`).join(', ') || '–'],
    ['quality', `${quality.tier}${quality.auto ? ' (auto)' : ''}, ${Math.round(pace.scale * 100)} %`],
    ['pixels', `${canvas.width}×${canvas.height} (${canvas.clientWidth}×${canvas.clientHeight}, ×${env.devicePixelRatio ?? 1})`],
    ['calls', `${render.calls} / ${render.triangles}`],
    ['memory', `${memory.geometries} / ${memory.textures} / ${programs?.length ?? 0}`],
    ['world', `${sim.land} / ${sim.tick}`], ['count', `${count('person')} / ${count('building')} / ${count('tree')}`],
    ['camera', `x ${rig.x.toFixed(0)}, z ${rig.z.toFixed(0)}, dist ${rig.dist.toFixed(0)}, yaw ${rig.yaw.toFixed(2)}, pitch ${rig.pitch.toFixed(2)}`],
    ['card', world.gpu || '–'], ['browser', env.navigator?.userAgent ?? '–'],
  ];
}
