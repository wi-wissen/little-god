<script>
import { ICONS } from './icons.js';

/** Icon of the editor, looks like ui/art/Icon.vue */
export default { name: 'Glyph', props: { name: { type: String, required: true } }, computed: { d() { return ICONS[this.name] ?? ''; } } };
</script>

<template><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="d" /></svg></template>
