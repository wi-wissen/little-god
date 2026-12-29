// SHA-256 (FIPS 180-4) as a plain function: the same on every computer and without waiting, unlike crypto.subtle, which also needs https.

const K = new Uint32Array(64), START = new Uint32Array(8);
// Fractional parts of the cube and square roots of the first primes
for (let n = 2, i = 0; i < 64; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
  if (!prime) continue;
  if (i < 8) START[i] = root(n, 2n);
  K[i++] = root(n, 3n);
}
/** First 32 bits behind the point of the root, in whole numbers: the platform's Math.pow may round in its own way */
function root(n, by) {
  const want = BigInt(n) << (32n * by);
  let lo = 0n, hi = 1n << 40n;
  while (hi - lo > 1n) { const mid = (lo + hi) >> 1n; let power = mid; for (let n = 1n; n < by; n++) power *= mid; if (power <= want) lo = mid; else hi = mid; }
  return Number(lo & 0xffffffffn);
}
const turn = (x, n) => (x >>> n) | (x << (32 - n));

/** @param {Uint8Array} bytes @returns {string} 64 hexadecimal digits */
export function sha256(bytes) {
  const size = ((bytes.length + 8) >> 6) + 1, all = new Uint8Array(size * 64), view = new DataView(all.buffer), h = START.slice(), w = new Uint32Array(64);
  all.set(bytes); all[bytes.length] = 0x80;
  view.setUint32(all.length - 8, Math.floor(bytes.length / 0x20000000)); view.setUint32(all.length - 4, (bytes.length << 3) >>> 0);
  for (let at = 0; at < all.length; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2]; w[i] = w[i - 16] + (turn(a, 7) ^ turn(a, 18) ^ (a >>> 3)) + w[i - 7] + (turn(b, 17) ^ turn(b, 19) ^ (b >>> 10)); }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const p = (k + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, q = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g; g = f; f = e; e = (d + p) | 0; d = c; c = b; b = a; a = (p + q) | 0;
    }
    [a, b, c, d, e, f, g, k].forEach((v, i) => { h[i] += v; });
  }
  return [...h].map((v) => v.toString(16).padStart(8, '0')).join('');
}
