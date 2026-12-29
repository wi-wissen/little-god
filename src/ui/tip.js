// One explanation bubble for the whole UI: v-tip="'text'" or { title, text, note }. Mouse: hover. Keyboard: focus.
// What only comes to lie under a resting mouse explains nothing until the mouse moves.
// Finger: long press (the tap that follows is swallowed); with v-tip.tap, and on
// disabled buttons, a tap is enough. An open bubble closes with the next press. A value with `into` (function) tells a finger there instead of in a bubble.

import { reactive } from 'vue';
import { longPress } from '../game/longPress.js';
import { device } from './words.js';

const PRESS_MS = 420, SLOP = 10, REST = 3;
/** Where the mouse was last, and whether it has rested there while the page changed under it */
let mouse = null;
const rests = (e) => !!mouse && Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) <= REST;
export const tip = reactive({ data: null, rect: null, pinned: false });
let owner = null, bound = false;

export function hideTip() { owner = null; tip.data = null; tip.pinned = false; }
function show(el, pinned) {
  const { value } = el.$tip;
  if (!value) return;
  if (value.into && device.kind === 'touch') { value.into(value); return; }
  const { left, top, width, bottom } = el.getBoundingClientRect();
  owner = el;
  Object.assign(tip, { data: typeof value === 'string' ? { text: value } : value, rect: { left, top, width, bottom }, pinned });
}
// Named out here: as functions of bindOnce, which the build puts into `mounted`, they would hold on to the first button of all, and it to its game
const pressed = (e) => { if (tip.pinned && !(owner?.$tip.tap && owner.contains(e.target))) hideTip(); }, scrolled = () => { if (tip.data) hideTip(); };
const stays = (e) => { if (e.pointerType === 'mouse' && !(e.type === 'pointermove' && rests(e))) mouse = { x: e.clientX, y: e.clientY }; };
function bindOnce() {
  if (bound) return;
  bound = true;
  window.addEventListener('pointerdown', pressed, true);
  window.addEventListener('scroll', scrolled, true);
  // after the elements themselves have looked
  for (const type of ['pointermove', 'pointerdown', 'pointerup']) window.addEventListener(type, stays);
}

export const vTip = {
  mounted(el, { value, modifiers }) {
    bindOnce();
    const s = el.$tip = { value, tap: !!modifiers.tap, stop: null, fired: false, waits: false, x: 0, y: 0, off: [] };
    const on = (type, fn, capture = false) => { el.addEventListener(type, fn, capture); s.off.push(() => el.removeEventListener(type, fn, capture)); };
    const cancel = () => { s.stop?.(); s.stop = null; };
    on('pointerenter', (e) => { if (e.pointerType !== 'mouse' || tip.pinned) return; s.waits = rests(e); if (!s.waits) show(el, false); });
    on('pointerleave', () => { s.waits = false; if (owner === el && !tip.pinned) hideTip(); });
    on('focus', () => { if (el.matches(':focus-visible')) show(el, false); });
    on('blur', () => { if (owner === el) hideTip(); });
    on('pointerdown', (e) => {
      s.fired = false;
      if (e.pointerType === 'mouse') { if (!s.tap && !tip.pinned) hideTip(); return; }
      s.x = e.clientX; s.y = e.clientY;
      cancel();
      if (!s.tap) s.stop = longPress(PRESS_MS, () => { s.fired = true; show(el, true); });
    });
    on('pointermove', (e) => { if (s.waits && e.pointerType === 'mouse' && !e.buttons && !rests(e)) { s.waits = false; if (!tip.pinned) show(el, false); } if (s.stop && Math.hypot(e.clientX - s.x, e.clientY - s.y) > SLOP) cancel(); });
    on('pointerup', cancel); on('pointercancel', cancel);
    on('click', (e) => {
      if (s.fired) { s.fired = false; e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (s.tap || el.getAttribute('aria-disabled') === 'true') { if (owner === el && tip.pinned) hideTip(); else show(el, true); }
    }, true);
    on('contextmenu', (e) => e.preventDefault());
  },
  updated(el, { value }) { if (!el.$tip) return; el.$tip.value = value; if (owner === el && value) tip.data = typeof value === 'string' ? { text: value } : value; },
  beforeUnmount(el) { if (owner === el) hideTip(); el.$tip?.stop?.(); for (const f of el.$tip?.off ?? []) f(); },
  getSSRProps: () => ({}),
};
