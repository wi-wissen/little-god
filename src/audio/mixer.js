import clips from './clips.json';
import { audio, channels } from './bus.js';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const follow = (param, value, t, tau = .045) => param.setTargetAtTime(value, t, tau);

// Use a point between the camera and its focus. A bird's-eye view should still hear an impact under the hand.
export function perspective(rig, at, reach, obstructed = false) {
  if (!at) return { gain: 1, pan: 0, hz: 15500 };
  const x = at.x / 1000 - rig.x, z = at.z / 1000 - rig.z;
  const u = Math.cos(rig.yaw), v = Math.sin(rig.yaw);
  const d = Math.hypot(x, z, rig.dist * .52) / reach;
  return {
    gain: Math.max(0, 1 - d ** 2 / 9) / (1 + d * d) * (obstructed ? .64 : 1),
    pan: clamp((x * u - z * v) / Math.max(7, rig.dist * .72, Math.hypot(x,z)), -.94, .94),
    hz: Math.max(800, 15500 / (1 + 2.4 * d * d) * (obstructed ? .33 : 1)),
  };
}

export function nextIndex(n, previous, draw = Math.random()) {
  if (n <= 1) return 0;
  if (previous == null) return Math.floor(draw * n);
  return (previous + 1 + Math.floor(draw * (n - 1))) % n;
}

export class Mixer {
  constructor(ctx, rig, small) {
    this.ctx = ctx;
    this.rig = rig;
    this.limit = small ? 14 : 26;
    this.budget = (small ? 36 : 72) * 1024 ** 2;
    this.buffers = new Map();
    this.pending = new Map();
    this.retry = new Map();
    this.previous = new Map();
    this.until = new Map();
    this.active = new Set();
    this.loops = new Map();
    this.bytes = this.generation = 0;
    this.abort = new AbortController();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -7;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = .003;
    limiter.release.value = .18;
    this.master = ctx.createGain();
    this.master.connect(limiter).connect(ctx.destination);
    this.world = ctx.createGain();
    this.world.connect(this.master);
    this.groups = {};
    for (const k of channels) {
      const gain = ctx.createGain();
      gain.connect(['interface', 'music', 'dialogue'].includes(k) ? this.master : this.world);
      this.groups[k] = gain;
    }
    this.levels();
  }

  levels(paused = false, talking = false) {
    const t = this.ctx.currentTime;
    follow(this.master.gain, audio.volume, t, .015);
    follow(this.world.gain, paused ? 0 : 1, t);
    for (const k of channels) {
      const duck = k === 'nature' && t < this.duckUntil ? .36 : 1;
      const under = !talking || k === 'dialogue' || k === 'interface' ? 1 : k === 'music' ? .4 : .69;
      // Music lies behind the world: the pieces are louder than the short sounds
      follow(this.groups[k].gain, audio.levels[k] * duck * under * (k === 'music' ? .5 : 1), t);
    }
  }

  load(bank) {
    if (this.closed || this.retry.get(bank) > performance.now()) return;
    if (this.buffers.has(bank)) {
      const b = this.buffers.get(bank);
      this.buffers.delete(bank);
      this.buffers.set(bank, b);
      return b;
    }
    if (this.pending.has(bank)) return this.pending.get(bank);
    const task = fetch(`${import.meta.env.BASE_URL}audio/${bank}.mp3`, { signal: this.abort.signal })
      .then(r => { if (!r.ok) throw Error(String(r.status)); return r.arrayBuffer(); })
      .then(data => this.ctx.decodeAudioData(data))
      .then(b => {
        if (this.closed) return;
        this.buffers.set(bank, b);
        this.bytes += b.length * b.numberOfChannels * 4;
        for (const [k, old] of this.buffers) {
          if (this.bytes <= this.budget) break;
          if (k === bank || [...this.active].some(v => v.source.buffer === old)) continue;
          this.buffers.delete(k);
          this.bytes -= old.length * old.numberOfChannels * 4;
        }
        return b;
      }).catch(e => {
        if (!this.closed) {
          console.warn('[audio]', bank, e.message);
          this.retry.set(bank, performance.now() + 30000);
        }
      }).finally(() => this.pending.delete(bank));
    this.pending.set(bank, task);
    return task;
  }

  play(key, at, gain = .6, opts = {}) {
    const data = Object.hasOwn(clips, key) && clips[key];
    const { group = 'effects', reach = 42, gap = .14, tag = key, loop = false } = opts;
    const t = this.ctx.currentTime;
    if (!Number.isFinite(gain) || !data || this.closed || !audio.volume || !audio.levels[group] || this.ctx.state !== 'running') return;
    const pos = perspective(this.rig, at, reach, opts.blocked);
    if (gain * pos.gain < .008 || this.until.get(tag) > t) return;
    const existing = loop && this.loops.get(tag);
    if (existing) {
      existing.at = at;
      existing.reach = reach;
      existing.gain = gain;
      existing.seen = true;
      return;
    }
    const buffer = this.load(data.bank);
    if (!buffer) return;
    if (buffer.then) {
      // Continuous sources retry at the next scene update. Never replay a stale burst of queued events.
      if (loop) return;
      const gen = this.generation;
      this.until.set(tag, t + gap);
      buffer.then(b => {
        if (!b || this.generation !== gen || this.ctx.currentTime - t > .45 || this.until.get(tag) !== t + gap) return;
        this.until.delete(tag);
        this.play(key, at, gain, opts);
      }).catch(() => {});
      return;
    }
    const priority = opts.priority ?? (loop ? 2 : 1);
    if (this.active.size >= this.limit) {
      let victim;
      for (const v of this.active) if (v.priority < priority && (!victim || v.priority < victim.priority)) victim = v;
      if (!victim) return;
      this.stop(victim);
    }
    const idx = nextIndex(data.clips.length, this.previous.get(key));
    this.previous.set(key, idx);
    const [offset, duration] = data.clips[idx];
    const source = this.ctx.createBufferSource(), low = this.ctx.createBiquadFilter(), pan = this.ctx.createStereoPanner(), level = this.ctx.createGain();
    const v = { source, low, pan, level, gain, at, reach, priority, key, tag, loop, seen: true, blocked: opts.blocked };
    source.buffer = buffer;
    source.playbackRate.value = (opts.rate ?? 1) * (loop ? 1 : .965 + Math.random() * .07);
    low.type = 'lowpass';
    low.Q.value = -4;
    low.frequency.value = pos.hz;
    pan.pan.value = pos.pan;
    level.gain.value = loop ? 0 : pos.gain * gain;
    source.connect(low).connect(pan).connect(level).connect(this.groups[group]);
    source.onended = () => { this.active.delete(v); level.disconnect(); };
    if (loop) {
      source.loop = true;
      source.loopStart = offset;
      source.loopEnd = offset + duration;
      source.start(t, offset + Math.random() * duration);
      this.loops.set(tag, v);
    } else {
      this.until.set(tag, t + gap);
      source.start(t, offset, duration);
    }
    this.active.add(v);
    if (opts.duck) {
      this.duckUntil = t + .8;
      follow(this.groups.nature.gain, .36 * audio.levels.nature, t, .025);
    }
  }

  update() {
    const now = this.ctx.currentTime;
    for (const [k,t] of this.until) if (t + .5 <= now) this.until.delete(k);
    for (const v of this.active) {
      if (v.loop && !v.seen) { this.stop(v, .3); continue; }
      v.seen = false;
      const p = perspective(this.rig, v.at, v.reach, v.blocked);
      follow(v.level.gain, v.gain * p.gain, now, v.loop ? .26 : .04);
      follow(v.pan.pan, p.pan, now);
      follow(v.low.frequency, p.hz, now);
    }
  }

  stop(v, fade = .035) {
    this.active.delete(v);
    if (v.loop) this.loops.delete(v.tag);
    follow(v.level.gain, 0, this.ctx.currentTime, fade / 5);
    v.source.stop(this.ctx.currentTime + fade);
  }

  reset() {
    this.generation++;
    for (const v of this.active) this.stop(v);
    this.until.clear();
    this.duckUntil = 0;
  }

  close() {
    this.closed = true;
    this.abort.abort();
    this.reset();
    this.buffers.clear();
    this.ctx.close().catch(() => {});
  }
}
