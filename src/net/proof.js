// A little work for the server before it opens a room or an account (ALTCHA on our own server, nobody else hears of it).
// It is done in a worker, so that nothing stutters.

import { solve } from './proofSolve.js';

const MOST_MS = 90_000;
const spawnSolver = () => { try { return new Worker(new URL('./proof.worker.js', import.meta.url), { type: 'module' }); } catch { return null; } };

/** @param {any} challenge of the server @param {{ spawn?: () => Worker|null, ms?: number }} [env] for tests @returns {Promise<string>} the solution */
export async function solveProof(challenge, { spawn = spawnSolver, ms = MOST_MS } = {}) {
  const worker = spawn();
  if (!worker) return solve(challenge);
  let timer;
  try {
    return await new Promise((ok, bad) => {
      timer = setTimeout(() => bad(new Error('The proof takes too long')), ms);
      worker.onmessage = ({ data }) => (data.pow ? ok(data.pow) : bad(new Error(data.error)));
      worker.onerror = () => bad(new Error('The proof failed'));
      worker.postMessage(challenge);
    });
  } finally { clearTimeout(timer); worker.terminate(); }
}
