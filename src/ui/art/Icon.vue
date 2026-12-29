<script>
import { BODIES, STROKES } from './bodies.js';
import { ICONS } from './icons.js';

/** A sign of the interface: a solid body where there is one, otherwise the line drawing, strong for directions and with filled faces for buildings. */
export default {
  name: 'Icon',
  props: { name: { type: String, required: true } },
  computed: {
    body() { return BODIES[this.name] ?? ''; },
    d() { return ICONS[this.name] ?? ''; },
    kind() { return STROKES.has(this.name) ? 'mark' : 'house'; },
  },
};
</script>

<!-- the bodies are constants of this game, nothing from outside -->
<template>
  <svg v-if="body" :class="`icon body i-${name}`" viewBox="0 0 32 32" aria-hidden="true" v-html="body" />
  <svg v-else :class="`icon ${kind}`" viewBox="0 0 24 24" aria-hidden="true"><path :d="d" /></svg>
</template>
