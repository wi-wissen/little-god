// Makes buildings beside the picture: gets { key, type, people, level, far, cards }, answers { key, model } or { key, error }. Used by buildingAsync() in index.js.

import { packed } from './index.js';

self.onmessage = ({ data }) => {
  try { const { model, buffers } = packed(data); self.postMessage({ key: data.key, model }, /** @type {any} */ (buffers)); } catch (e) { self.postMessage({ key: data.key, error: String(/** @type {any} */ (e)?.stack ?? e) }); }
};
