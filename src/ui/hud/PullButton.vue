<script>
import { hideTip } from '../tip.js';

// A building in the menu: a tap starts placing it, or it is pulled straight into the world. While pulling, the events of
// the pointer are taken from the window, so that neither the world nor a vanished card gets in the way.

const START_PX = { mouse: 7, touch: 12 };

export default {
  name: 'PullButton',
  props: {
    engine: { type: Object, required: true }, type: { type: String, required: true },
    /** Tapping does nothing but tell why */
    locked: { type: Boolean, default: false },
    /** Locked, but a tap leads to the offer */
    forSale: { type: Boolean, default: false },
    /** It lies in a row that a finger scrolls sideways */
    inRow: { type: Boolean, default: false },
  },
  emits: ['pulling', 'chosen', 'refused'],
  created() { this.press = null; this.kind = ''; this.moved = false; },
  /** The wish may change while it is being pulled. */
  beforeUnmount() { if (this.press?.pulling) { this.engine.tools.stop(); this.$emit('pulling', false); } this.listen(false); },
  methods: {
    listen(on) {
      if (!on && !this.press) return;
      for (const t of ['pointermove', 'pointerup', 'pointercancel']) window[on ? 'addEventListener' : 'removeEventListener'](t, this.follow, true);
      if (!on) this.press = null;
    },
    down(e) {
      this.kind = e.pointerType; this.moved = false;
      if (this.locked || e.button > 0) return;
      this.listen(false);
      this.press = { id: e.pointerId, x: e.clientX, y: e.clientY, pulling: false };
      this.listen(true);
    },
    follow(e) {
      const p = this.press, { tools } = this.engine;
      if (!p || e.pointerId !== p.id) return;
      if (e.type === 'pointermove' && !p.pulling) {
        const dx = e.clientX - p.x, dy = e.clientY - p.y, touch = e.pointerType === 'touch';
        // a finger moving sideways scrolls the row; alone, a building can be pulled anywhere
        if (Math.hypot(dx, dy) < START_PX[touch ? 'touch' : 'mouse'] || (touch && this.inRow && Math.abs(dx) > Math.abs(dy))) return;
        p.pulling = this.moved = true;
        // what a long press has explained is in the way now
        hideTip();
        this.$emit('pulling', true);
        tools.place(this.type);
      }
      if (!p.pulling) { if (e.type !== 'pointermove') this.listen(false); return; }
      e.stopImmediatePropagation();
      if (e.type === 'pointermove') { tools.pull(e); return; }
      this.listen(false);
      if (e.type === 'pointercancel') tools.stop(); else tools.drop(e, document.elementFromPoint(e.clientX, e.clientY) === this.engine.canvas);
      this.$emit('pulling', false);
    },
    click() {
      if (this.moved) { this.moved = false; return; }
      if (this.locked) { this.$emit('refused', this.type); return; }
      // finger and keyboard: the outline waits in the middle of the picture
      this.engine.tools.place(this.type, { touch: this.kind !== 'mouse' });
      this.kind = '';
      this.$emit('chosen', this.type);
    },
  },
};
</script>

<template><button :aria-disabled="locked && !forSale" @pointerdown="down" @click="click" @dragstart.prevent><slot /></button></template>
