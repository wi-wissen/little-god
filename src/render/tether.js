// A renderer hangs a `dispose` listener on every material, picture and shape it has drawn. Models and materials that are kept between two
// games (caches) would hold on to the renderer of every game before, with its programs and its canvas. So we remember where they hang and take them off.

import { EventDispatcher } from 'three';

const P = EventDispatcher.prototype, add = P.addEventListener;
/** @type {{ ref: WeakRef<any>, fn: any }[] | null} */
let list = null, tidyAt = 0;

/** From now on. One world at a time. */
export function watch() {
  list = []; tidyAt = 4096;
  P.addEventListener = function (type, fn) {
    add.call(this, type, fn);
    if (type !== 'dispose' || !list) return;
    list.push({ ref: new WeakRef(this), fn });
    // What is gone, or was disposed of in the meantime, need not be remembered
    if (list.length > tidyAt) { list = list.filter(({ ref, fn: f }) => ref.deref()?.hasEventListener('dispose', f)); tidyAt = Math.max(4096, list.length * 2); }
  };
}

/** @returns {number} how many were still hanging */
export function release() {
  let n = 0;
  for (const { ref, fn } of list ?? []) { const o = ref.deref(); if (o?.hasEventListener('dispose', fn)) { o.removeEventListener('dispose', fn); n++; } }
  list = null; P.addEventListener = add;
  return n;
}
