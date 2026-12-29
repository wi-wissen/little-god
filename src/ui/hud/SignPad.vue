<script>
/** Shows the line while a sign is drawn; it never takes the pointer. */
export default {
  name: 'SignPad',
  props: { engine: { type: Object, required: true } },
  mounted() {
    const draw = () => {
      this.raf = requestAnimationFrame(draw);
      this.$refs.line.setAttribute('points', (this.engine.tools.tool?.points ?? []).map((p) => `${p.x},${p.y}`).join(' '));
    };
    draw();
  },
  beforeUnmount() { cancelAnimationFrame(this.raf); },
};
</script>

<template><svg class="sign-pad" aria-hidden="true"><polyline ref="line" /></svg></template>
