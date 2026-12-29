// ALTCHA, second format: find the counter whose derived key begins with the wanted bytes. Pure, for the worker and for tests.

const bytes = (hex) => Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
const hexOf = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

/** @param {any} p parameters of the challenge @returns {(password: Uint8Array) => Promise<Uint8Array>} */
function deriver({ algorithm, cost, keyLength = 32, salt }) {
  const { subtle } = crypto, seed = bytes(salt), hash = String(algorithm).split('/').at(-1);
  if (!/^(PBKDF2\/)?SHA-(256|384|512)$/.test(algorithm)) throw new Error(`Unknown proof of work ${algorithm}`);
  if (algorithm.startsWith('PBKDF2/')) return async (password) => new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', salt: seed, iterations: cost, hash }, await subtle.importKey('raw', password, 'PBKDF2', false, ['deriveBits']), keyLength * 8));
  return async (password) => {
    let key = new Uint8Array([...seed, ...password]);
    for (let i = 0; i < Math.max(1, cost); i++) key = new Uint8Array(await subtle.digest(hash, key));
    return key.slice(0, keyLength);
  };
}

/** @param {{ parameters: any, signature?: string }} challenge @returns {Promise<string>} what the server wants to have, as one text */
export async function solve({ parameters, signature }) {
  const derive = deriver(parameters), want = parameters.keyPrefix, nonce = bytes(parameters.nonce), password = new Uint8Array(nonce.length + 4), view = new DataView(password.buffer), t0 = performance.now();
  password.set(nonce);
  for (let counter = 0; counter <= 0xffffffff; counter++) {
    view.setUint32(nonce.length, counter);
    const key = hexOf(await derive(password));
    if (key.startsWith(want)) return btoa(JSON.stringify({ challenge: { parameters, signature }, solution: { counter, derivedKey: key, time: Math.round(performance.now() - t0) } }));
  }
  throw new Error('No solution');
}
