// Prepares models of the town beside the picture: gets { id, job }, answers { id, done } or { id, error }. Used by prepare() in thinning.js.

import { prepared } from './pieces.js';

self.onmessage = ({ data: { id, job } }) => {
  try { const { buffers, ...done } = prepared(job); self.postMessage({ id, done }, /** @type {any} */ (buffers)); } catch (e) { self.postMessage({ id, error: String(/** @type {any} */ (e)?.stack ?? e) }); }
};
