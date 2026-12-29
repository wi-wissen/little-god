<script>
/** Ring to turn the outline with a finger: follow it round, or use the arrow keys. */
export default {
  name: 'RotateRing',
  props: { engine: { type: Object, required: true }, rot: { type: Number, required: true }, view: { type: Number, required: true } },
  created() { this.from = null; },
  computed: {
    degrees() { return Math.round((this.rot * 360) / 4096) % 360; },
    /** The mark shows where the front looks as seen by the player: 0 is towards the viewer, positive turns anticlockwise. */
    turn() { return `rotate(${-(this.view * 360) / 4096} 32 32)`; },
  },
  methods: {
    angle(e) { const r = this.$el.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); },
    down(e) { this.$el.setPointerCapture?.(e.pointerId); this.from = { a: this.angle(e), rot: this.rot }; },
    move(e) { if (this.from) this.engine.tools.setRot(this.from.rot - ((this.angle(e) - this.from.a) * 2048) / Math.PI); },
    up() { this.from = null; },
    key(e) {
      const by = { ArrowLeft: 128, ArrowUp: 128, ArrowRight: -128, ArrowDown: -128 }[e.key];
      if (by) { e.preventDefault(); e.stopPropagation(); this.engine.tools.turn(by); }
    },
  },
};
</script>

<template>
  <svg class="ring" viewBox="0 0 64 64" role="slider" tabindex="0" data-test="tool-ring" aria-valuemin="0" aria-valuemax="359" :aria-valuenow="degrees" :aria-label="$t('ui.turn')" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @keydown="key">
    <circle class="ring-track" cx="32" cy="32" r="24" />
    <g :transform="turn"><path class="ring-house" d="M23 24h18v15H23z" /><path class="ring-mark" d="M25 49l7 9 7-9z" /></g>
  </svg>
</template>
