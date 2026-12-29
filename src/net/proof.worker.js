import { solve } from './proofSolve.js';

self.onmessage = async ({ data }) => { try { self.postMessage({ pow: await solve(data) }); } catch (e) { self.postMessage({ error: String(e) }); } };
