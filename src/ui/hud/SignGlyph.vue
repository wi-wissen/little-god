<script>
import { SIGNS } from '../../game/signs.js';

/** The sign of a miracle as a small line. */
export default {
  name: 'SignGlyph',
  props: { miracle: { type: String, required: true } },
  computed: { sign() { return SIGNS[this.miracle]; }, line() { const { points, aspect: a } = this.sign; return points.map((p) => `${(p.x * 16 * a).toFixed(1)},${(p.y * 16).toFixed(1)}`).join(' '); } },
};
</script>

<template><svg v-if="sign" class="glyph" :viewBox="`-2 -2 ${16 * sign.aspect + 4} 20`" aria-hidden="true"><polyline :points="line" /></svg></template>
