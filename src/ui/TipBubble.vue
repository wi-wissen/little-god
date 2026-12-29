<script>
import { tipPlace } from './clear.js';
import { tip } from './tip.js';

export default {
  name: 'TipBubble',
  data: () => ({ tip, w: 220, h: 60 }),
  computed: {
    place() {
      const { rect: r } = this.tip;
      if (!r) return {};
      // whoever speaks waits for an answer: the button must stay free, and the words if there is room
      const keep = ['.dialogue button', '.dialogue'].map((s) => document.querySelector(s)?.getBoundingClientRect()).filter((k) => k?.width), at = tipPlace(r, this.w, this.h, { w: innerWidth, h: innerHeight }, keep);
      return at ? { left: `${at.left}px`, top: `${at.top}px` } : { visibility: 'hidden' };
    },
  },
  updated() { const b = this.$refs.box; if (b && (b.offsetWidth !== this.w || b.offsetHeight !== this.h)) { this.w = b.offsetWidth; this.h = b.offsetHeight; } },
};
</script>

<template>
  <div v-if="tip.data" ref="box" class="tip" role="tooltip" :style="place">
    <b v-if="tip.data.title">{{ tip.data.title }}</b>
    <span v-if="tip.data.text">{{ tip.data.text }}</span>
    <small v-if="tip.data.note">{{ tip.data.note }}</small>
  </div>
</template>
