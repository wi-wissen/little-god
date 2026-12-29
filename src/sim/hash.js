// FNV-1a hash over the simulation state, to detect deviations.

export class Hasher {
  constructor() { this.h = 0x811c9dc5; }
  int(n) {
    // low and high part, so that values beyond 32 bit count completely
    for (let v = n | 0, k = 0; k < 4; k++, v >>>= 8) this.h = Math.imul(this.h ^ (v & 0xff), 0x01000193);
    if (n > 0x7fffffff || n < -0x80000000) this.int(Math.floor(n / 0x100000000));
    return this;
  }
  str(s) { for (let k = 0; k < s.length; k++) this.h = Math.imul(this.h ^ s.charCodeAt(k), 0x01000193); return this; }
  /** Any plain JSON value or typed array. Undefined members are skipped, as in JSON. */
  value(v) {
    if (typeof v === 'number') return this.int(v);
    if (typeof v === 'string') return this.str(v);
    if (typeof v === 'boolean') return this.int(v ? 1 : 2);
    if (v === null || v === undefined) return this.int(-7);
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { this.int(v.length); for (let i = 0; i < v.length; i++) this.value(v[i]); return this; }
    // The order of the members does not count: a field that was cleared and set again may stand elsewhere than after loading
    const h = this.h;
    let sum = 0;
    for (const k in v) if (v[k] !== undefined) { this.h = 0x811c9dc5; this.str(k); this.value(v[k]); sum = (sum + this.h) | 0; }
    this.h = h;
    return this.int(sum);
  }
  get value32() { return this.h >>> 0; }
}
