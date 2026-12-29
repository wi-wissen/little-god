// Where cards and explanations may lie without hiding what they are about. Pure: rectangles { left, top, right, bottom } in pixels.

/** Free ground (px) that belongs to a place in the world: a table, a head, the middle of a town */
export const ROOM = 44;
const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Does the card lie over the place? @param {{ x: number, y: number }|null} at */
export const hides = (card, at, room = ROOM) => !!at && at.x > card.left - room && at.x < card.right + room && at.y > card.top - room && at.y < card.bottom + room;

/** So many of the oldest messages give way that the column ends above the card. @param {any[]} rows their rectangles from top to bottom @param {any} card or null */
export function tooMany(rows, card, m = 6) {
  // a card at the upper end pushes the column down itself
  if (!card || !rows.length || card.top < rows[0].top) return 0;
  const top = rows[0].top;
  // when the first k are gone the others move up by as much
  for (let k = 0; k < rows.length; k++) { const up = rows[k].top - top; if (!rows.slice(k).some((r) => meets({ left: r.left, right: r.right, top: r.top - up, bottom: r.bottom - up + m }, card))) return k; }
  return rows.length;
}

/** The point of the picture (px) where a place on the ground is seen, or null: behind the eye or outside.
 *  @param {any} engine rig, sim, canvas @param {{ x: number, z: number }|null} at metres */
export function seenAt(engine, at) {
  const { camera } = engine.rig, { left, top, width, height } = engine.canvas.getBoundingClientRect();
  if (!at) return null;
  const p = camera.position.clone().set(at.x, Math.max(0, engine.sim.terrain.heightAt(at.x * 1000, at.z * 1000) / 1000) + 1, at.z).project(camera);
  return p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1 ? null : { x: left + ((p.x + 1) / 2) * width, y: top + ((1 - p.y) / 2) * height };
}

/** An explanation of w × h beside its button r: above, below, left or right, but never over `keep`, the rectangles that matter more, in their order.
 *  @param {any} r @param {{ w: number, h: number }} view @returns {{ left: number, top: number }|null} null: there is no room for it */
export function tipPlace(r, w, h, view, keep = [], m = 8) {
  const fit = (v, size, all) => Math.max(m, Math.min(all - size - m, v)), x = fit(r.left + r.width / 2 - w / 2, w, view.w), y = fit((r.top + r.bottom) / 2 - h / 2, h, view.h);
  const spots = [{ left: x, top: r.top - h - m }, { left: x, top: r.bottom + m }, { left: r.left - w - m, top: y }, { left: r.left + r.width + m, top: y }].filter((s) => s.left >= m && s.top >= m && s.left + w <= view.w - m && s.top + h <= view.h - m);
  if (!spots.length) spots.push({ left: x, top: fit(r.bottom + m, h, view.h) });
  const free = (list) => spots.find((s) => !list.some((k) => meets({ ...s, right: s.left + w, bottom: s.top + h }, k)));
  for (let n = keep.length; n; n--) { const s = free(keep.slice(0, n)); if (s) return s; }
  return keep.length ? null : spots[0];
}

/** The largest part of the picture that a card leaves free below `top`. @param {{ w: number, h: number }} view @returns its middle in pixels */
export function freeMiddle(view, card, top = 0) {
  const parts = [{ left: 0, top, right: card.left, bottom: view.h }, { left: card.right, top, right: view.w, bottom: view.h }, { left: 0, top, right: view.w, bottom: card.top }, { left: 0, top: Math.max(top, card.bottom), right: view.w, bottom: view.h }];
  const size = (p) => Math.max(0, p.right - p.left) * Math.max(0, p.bottom - p.top), best = parts.reduce((a, b) => (size(b) > size(a) ? b : a));
  return { x: (best.left + best.right) / 2, y: (best.top + best.bottom) / 2 };
}

/** The camera flies so that a thing is seen at (nx, ny) of the picture instead of in its middle. @param {import('../game/CameraRig.js').CameraRig} rig
 *  @param {{ x: number, y: number, z: number }} at metres, the middle of the thing */
export function flyBeside(rig, at, nx, ny, dist) {
  const { x, y, z, dist: d, flat, low } = rig;
  let to = { x: at.x, z: at.z };
  for (let i = 0; i < 2; i++) { rig.lookAt(to.x, to.z, { dist, instant: true }); const p = rig.onPlane(nx, ny, at.y, dist * 4); to = { x: to.x + at.x - p.x, z: to.z + at.z - p.z }; }
  Object.assign(rig, { x, y, z, dist: d, flat, low });
  rig.lookAt(to.x, to.z, { dist });
}

/** Pixels between a label and the card of whoever speaks, and to the edge of the picture */
const GAP = 8;
/** Where a label goes (the middle of its lower edge) so that neither the card nor the bar with the stores (top: its lower edge) is in the way: straight to the closer side with room. @param {{ x: number, y: number }} at
 *  @param {{ w: number, h: number }} size of the label @param {{ w: number, h: number }} view @param {{ left: number, top: number, right: number, bottom: number }|null|undefined} card
 *  @param {boolean} keep it stays in the picture even when what it belongs to does not */
export function clearOf({ x, y }, size, view, card, keep = false, top = 0) {
  // whole words, also at the edge of a phone
  if (keep || (x >= 0 && x <= view.w)) x = Math.max(size.w / 2 + GAP, Math.min(view.w - size.w / 2 - GAP, x));
  if (keep) y = Math.max(top + size.h + GAP, Math.min(view.h - GAP, y));
  // too little room between bar and card: both are one
  if (card && card.top - size.h - GAP < top + GAP) card = { left: card.left, right: card.right, bottom: card.bottom, top: Math.min(card.top, 0) };
  if (!card || x + size.w / 2 <= card.left || x - size.w / 2 >= card.right || y <= card.top || y - size.h >= card.bottom) return { x, y };
  const above = card.top - GAP, below = card.bottom + GAP + size.h, up = above - size.h >= top, down = below <= view.h - GAP;
  return { x, y: up && (!down || y - above < below - y) ? above : down ? below : y };
}

/** Where a label for something outside the picture goes: from the middle of the picture straight towards it, up to the edge.
 *  @param {{ x: number, y: number }} way from the eye, x to the right, y upwards; also of what lies behind it @param {{ w: number, h: number }} size of the label
 *  @param {{ w: number, h: number }} view @param {number} top lower edge of the bar at the top @param {number} [bottom] room for the buttons below
 *  @returns {{ x: number, y: number, turn: number, ax: number, ay: number }} middle of the lower edge of the label; turn: degrees of the arrow, 0 points down, 90 to the left;
 *   ax, ay: where the arrow stands outside of the words, from the middle of the label */
export function edgeOf({ x, y }, size, view, top, bottom = 96) {
  const l = Math.hypot(x, y) || 1, dx = x / l, dy = -y / l || (x ? 0 : 1), mid = { x: view.w / 2, y: (top + view.h - bottom) / 2 };
  const rx = Math.max(1, view.w / 2 - size.w / 2 - ARROW), ry = Math.max(1, (view.h - bottom - top) / 2 - size.h / 2 - ARROW);
  const k = Math.min(rx / Math.max(1e-6, Math.abs(dx)), ry / Math.max(1e-6, Math.abs(dy)));
  const out = Math.min((size.w / 2 + ARROW / 2) / Math.max(1e-6, Math.abs(dx)), (size.h / 2 + ARROW / 2) / Math.max(1e-6, Math.abs(dy)));
  return { x: mid.x + dx * k, y: mid.y + dy * k + size.h / 2, turn: Math.round((Math.atan2(-dx, dy) * 180) / Math.PI) || 0, ax: Math.round(dx * out), ay: Math.round(dy * out) };
}
/** Room for the arrow around a label at the edge (px) */
const ARROW = 26;
/** Labels at the edge that would lie over each other stand one above the other, towards the middle of the picture. @param {{ x: number, y: number }} at @param {{ w: number, h: number }} size
 *  @param {{ x: number, y: number, w: number, h: number }[]} taken those that have their place @param {number} middle height of the middle of the picture */
export function stacked({ x, y }, { w, h }, taken, middle) {
  const way = y > middle ? -1 : 1;
  for (let i = 0; i < taken.length; i++) { const t = taken.find((o) => Math.abs(o.x - x) < (o.w + w) / 2 && y - h < o.y + ARROW && o.y - o.h < y + ARROW); if (!t) break; y = way < 0 ? t.y - t.h - ARROW - 1 : t.y + h + ARROW + 1; }
  return { x, y };
}
